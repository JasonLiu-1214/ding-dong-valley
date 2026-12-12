import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const url = process.env.PARK_URL || "http://127.0.0.1:5198";
async function run(season) {
  const p = await b.newPage({ viewport: { width: 895, height: 650 } }),
    req = [];
  await p.addInitScript((name) => {
    if (name) localStorage.setItem("zoo.time.v2", name);
    const scenes = [];
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
      if (detail.isScene) scenes.push(detail);
    });
    window.panorama = () => {
      for (const sc of scenes)
        for (const m of sc.children) {
          const u = m.material?.uniforms;
          if (u?.panorama)
            return [
              u.panorama.value?.image?.src.split("/").at(-1) ?? null,
              u.photoMix.value,
            ];
        }
    };
  }, season);
  let unblock,
    arrived,
    interceptDay = true,
    failNight = true;
  const held = new Promise((r) => (unblock = r)),
    waiting = new Promise((r) => (arrived = r));
  await p.route("**/rebuilt/sky/*.webp", async (r) => {
    const n = new URL(r.request().url()).pathname.split("/").at(-1);
    req.push(n);
    if (n === "day.webp" && interceptDay) {
      interceptDay = false;
      arrived();
      await held;
    }
    if (n === "night.webp" && failNight) {
      failNight = false;
      await r.abort();
      return;
    }
    await r.continue();
  });
  const choose = async (k) => {
    await p.locator("#time").click();
    await p.locator('[data-time="' + k + '"]').click();
  };
  try {
    await p.goto(url);
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (season) {
      assert.deepEqual(req, []);
      assert.deepEqual(await p.evaluate(() => panorama()), [null, 0]);
      return;
    }
    await p.waitForFunction(() => panorama()?.[0] === "dusk.webp");
    assert.deepEqual(req, ["dusk.webp"]);
    await choose("day");
    await waiting;
    await choose("autumn");
    unblock();
    await p.waitForLoadState("networkidle");
    assert.deepEqual(await p.evaluate(() => panorama()), [null, 0]);
    await choose("day");
    await p.waitForFunction(() => panorama()[0] === "day.webp");
    assert.equal(req.filter((k) => k === "day.webp").length, 1);
    await choose("night");
    await p.waitForLoadState("networkidle");
    assert.deepEqual(await p.evaluate(() => panorama()), [null, 0]);
    await choose("dawn");
    await choose("night");
    await p.waitForFunction(
      () => panorama()[0] === "night.webp" && panorama()[1] === 1,
    );
    assert.deepEqual(req, [
      "dusk.webp",
      "day.webp",
      "night.webp",
      "night.webp",
    ]);
    console.log(
      "Default panorama only; deferred response, procedural sky, cache, failed-load retry and final selected texture passed.",
    );
  } finally {
    unblock();
    await p.close();
  }
}
try {
  await run("snow");
  await run(null);
} finally {
  await b.close();
}
