import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { squirrelCache, nutSites } from "../src/rebuilt/squirrel-cache.js";
for (const dt of [1 / 60, 0.1]) {
  const s = squirrelCache({ winter: true, cached: [0, 0, 6], found: [4] });
  assert.ok(!s.s.winter && !s.s.found.length);
  const play = squirrelCache();
  let travel = 0,
    prev = [play.s.x, play.s.z];
  function finish() {
    for (
      let i = 0;
      i < 1500 && !["ready", "finished"].includes(play.s.phase);
      i++
    ) {
      play.step(dt);
      const next = [play.s.x, play.s.z],
        d = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
      assert.ok(d < 0.23);
      travel += d;
      prev = next;
    }
  }
  assert.ok(!play.snow());
  for (const i of [3, 1, 4]) {
    assert.ok(play.visit(i));
    assert.ok(!play.visit(0));
    finish();
    assert.ok(!play.visit(i));
  }
  assert.ok(play.snow());
  finish();
  assert.ok(play.snow() === false);
  assert.ok(play.visit(0));
  finish();
  assert.deepEqual(play.s.wrong, [0]);
  for (const i of [4, 3, 1]) {
    assert.ok(play.visit(i));
    finish();
  }
  assert.equal(play.s.phase, "finished");
  assert.deepEqual(play.s.found, [4, 3, 1]);
  assert.ok(travel > 12);
  assert.equal(squirrelCache(play.exportDraft()).s.phase, "finished");
}
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  ),
  out = new URL("../output/playwright/squirrel/", import.meta.url);
await mkdir(out, { recursive: true });
async function test(phone) {
  const ctx = await br.newContext({
      viewport: phone
        ? { width: 380, height: 790 }
        : { width: 1040, height: 700 },
      hasTouch: phone,
      isMobile: phone,
    }),
    p = await ctx.newPage(),
    errors = [],
    label = sf ? "webkit" : phone ? "touch" : "desktop";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && /shader|gl_invalid/i.test(m.text()))
      errors.push(m.text());
  });
  const st = () => p.evaluate(() => JSON.parse(render_game_to_text()).squirrel),
    tap = (l) => (phone ? l.tap() : l.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const snap = (n, clean = false) =>
    p.screenshot({
      path: new URL((clean ? "" : label + "-") + n + ".jpg", out).pathname,
      quality: 90,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  async function enter() {
    await tap(p.locator("#playmenu"));
    await tap(p.locator('[data-station="squirrel"]'));
    await btn("看整片林子").waitFor();
  }
  async function choose(n) {
    await tap(btn("藏果手记"));
    await tap(btn(nutSites[n].name));
  }
  async function idle() {
    await p.waitForFunction(
      () =>
        ["ready", "finished"].includes(
          JSON.parse(render_game_to_text()).squirrel?.phase,
        ),
      null,
      { timeout: 18000 },
    );
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (phone) await enter();
    else {
      await tap(p.locator("#map"));
      await tap(p.locator('[data-place="leafpress"]'));
      await tap(btn("红松鼠的藏果林"));
    }
    await btn("选个藏果地").waitFor();
    await p.waitForTimeout(700);
    await snap("autumn");
    if (!phone) await snap("cover", true);
    await tap(btn("拍松鼠观察照"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.squirrel-autumn-photo.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await choose(1);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).squirrel.holding,
    );
    await snap("carrying");
    await idle();
    assert.deepEqual((await st()).cached, [1]);
    await tap(p.locator("#leave"));
    await enter();
    assert.deepEqual((await st()).cached, [1]);
    for (const i of [3, 4]) {
      await choose(i);
      await idle();
    }
    await tap(btn("看整片林子"));
    await p.waitForTimeout(520);
    await snap("grove");
    await tap(btn("等到下雪"));
    await idle();
    assert.equal((await st()).snow, 1);
    await tap(btn("藏果手记"));
    const snowy = await p.locator(".nut-notebook img").getAttribute("src");
    await tap(btn("翻看秋日手记"));
    assert.notEqual(
      await p.locator(".nut-notebook img").getAttribute("src"),
      snowy,
    );
    await tap(btn("翻回雪地这页"));
    assert.equal(
      await p.locator(".nut-notebook img").getAttribute("src"),
      snowy,
    );
    await tap(btn(nutSites[0].name));
    await idle();
    assert.equal((await st()).found.length, 0);
    assert.ok((await st()).wrong.includes(0));
    await tap(btn("靠近松鼠"));
    await tap(btn("请松鼠带路"));
    await idle();
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await enter();
    assert.deepEqual((await st()).found, [1]);
    await choose(4);
    await idle();
    await choose(3);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).squirrel.phase === "eat",
    );
    await snap("winter");
    await idle();
    let s = await st();
    assert.deepEqual(s.found, [1, 4, 3]);
    assert.ok(s.feet > 10 && s.meters > 4);
    await tap(btn("拍松鼠观察照"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.squirrel-winter-photo.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await tap(btn("藏果手记"));
    await snap("map");
    const dl = p.waitForEvent("download");
    await tap(p.getByRole("link", { name: "保存藏果图" }));
    const f = await readFile(await (await dl).path());
    assert.deepEqual([f.readUInt32BE(16), f.readUInt32BE(20)], [1100, 760]);
    await tap(btn("看两季观察照"));
    await p.getByRole("link", { name: "保存两季观察卡" }).waitFor();
    await snap("portraits");
    const pairDownload = p.waitForEvent("download");
    await tap(p.getByRole("link", { name: "保存两季观察卡" }));
    const pair = await readFile(await (await pairDownload).path());
    assert.deepEqual(
      [pair.readUInt32BE(16), pair.readUInt32BE(20)],
      [1200, 850],
    );
    await tap(p.locator("#close"));
    await tap(p.locator("#leave"));
    await tap(p.locator("#journal"));
    assert.equal(await p.locator('[data-stamp="squirrel"].earned').count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      label,
      "3 autumn stores, wrong winter site, physical retrieval, pawprints, resume, both portraits, chart and stamp passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const p of sf ? [true] : [false, true]) await test(p);
} finally {
  await br.close();
}
