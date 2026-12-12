import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { makeAirspace } from "../src/rebuilt/weather-airspace.js";
for (const dt of [0.017, 0.093]) {
  const sim = makeAirspace(
    () => 0,
    [{ min: { x: 0, z: -5 }, max: { x: 8, z: 5, y: 24 } }],
  );
  sim.launch();
  sim.guide(0);
  for (let t = 0; t < 130; t += dt) {
    const s = sim.read();
    if (s.stage === "air") assert.ok(s.h + 0.001 >= sim.clearance(s.x, s.z));
    const event = sim.step(dt);
    if (event.collected !== null) {
      const n = [0, 1, 2].find((i) => !sim.read().sampled.includes(i));
      if (n !== undefined) sim.guide(n);
      else break;
    }
  }
  assert.equal(sim.read().sampled.length, 3);
  assert.ok(sim.returnHome());
  for (let t = 0; t < 35; t += dt) sim.step(dt);
  assert.equal(sim.read().stage, "landed");
  const free = makeAirspace(() => 0);
  free.launch();
  for (let t = 0; t < 120; t += dt) {
    free.step(dt, { x: 0, y: 1 });
    const p = free.read();
    assert.ok(Math.abs(p.x) < 70 && Math.abs(p.z) < 65 && p.h <= 47.01);
  }
}
const out = new URL("../output/playwright/weather-flight/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function fly(touch) {
  const page = await browser.newPage({
      viewport: touch
        ? { width: 375, height: 780 }
        : { width: 1030, height: 682 },
      hasTouch: touch,
      isMobile: touch,
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      /shader error|VALIDATE_STATUS|fragment shader|vertex shader/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 500));
  });
  const click = (el) => (touch ? el.tap() : el.click()),
    btn = (s) => page.getByRole("button", { name: s, exact: true }),
    state = () => page.evaluate(() => JSON.parse(render_game_to_text())),
    label = safari ? "webkit" : touch ? "touch" : "desktop";
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const enter = async () => {
    await click(page.locator("#playmenu"));
    await click(page.locator("[data-weather-flight]"));
    await btn("滑跑起飞").waitFor();
  };
  const photo = async (id) =>
    page.screenshot({ path: new URL(label + "-" + id + ".jpg", out).pathname });
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await enter();
    await photo("airport");
    await click(btn("滑跑起飞"));
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).weatherFlight.stage === "air",
      null,
      { timeout: 20000 },
    );
    const original = (await state()).weatherFlight;
    if (touch && !safari) {
      const c = await page.context().newCDPSession(page),
        b = await page.locator('#pad [data-dir="right"]').boundingBox();
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
      });
      await page.waitForTimeout(420);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await c.detach();
    } else {
      await page.keyboard.down("d");
      await page.waitForTimeout(420);
      await page.keyboard.up("d");
    }
    const now = (await state()).weatherFlight;
    assert.ok(Math.abs(now.heading - original.heading) > 0.12);
    await click(btn("气象飞行图"));
    await click(btn("飞往晨雾谷"));
    await btn("我来驾驶").waitFor();
    await page.waitForFunction(
      () => {
        const s = JSON.parse(render_game_to_text()).weatherFlight;
        return s.nearest === 0 && s.range < 12;
      },
      null,
      { timeout: 39000 },
    );
    await photo("mist");
    if (!touch)
      await page.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).weatherFlight.sampled.includes(0),
      null,
      { timeout: 18000 },
    );
    await click(btn("调整载具镜头"));
    await click(btn("座舱"));
    await click(btn("继续飞行"));
    await page.waitForFunction(
      () => {
        const s = JSON.parse(render_game_to_text()).weatherFlight;
        return s.nearest === 1 && s.range < 12;
      },
      null,
      { timeout: 34000 },
    );
    await photo("maple");
    await click(btn("气象飞行图"));
    await click(btn("拍飞行明信片"));
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.weather-flight-photo.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await page.waitForFunction(
      () =>
        JSON.parse(render_game_to_text()).weatherFlight.sampled.length === 3,
      null,
      { timeout: 44000 },
    );
    await click(btn("自动返航"));
    await btn("再飞一次").waitFor({ timeout: 35000 });
    const landed = (await state()).weatherFlight;
    assert.ok(landed.meters > 130);
    assert.ok(
      Math.abs(landed.x + 9) < 0.001 && Math.abs(landed.z - 32.5) < 0.001,
    );
    await click(btn("气象飞行图"));
    await photo("chart");
    const dl = page.waitForEvent("download");
    await click(page.getByRole("link", { name: "保存飞行图" }));
    const file = await dl,
      png = await readFile(await file.path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1160, 790]);
    await click(page.locator("#close"));
    await click(btn("离开航班"));
    assert.equal((await state()).weatherFlight, null);
    await page.reload();
    await ready();
    await enter();
    assert.deepEqual((await state()).weatherFlight.sampled.sort(), [0, 1, 2]);
    await click(btn("离开航班"));
    await click(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="weatherflight"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      label,
      landed.meters.toFixed(1),
      "m: manual bank, climate samples, cockpit, protected altitude, smooth return, chart PNG, photos, stamp and reload passed",
    );
  } finally {
    await page.close();
  }
}
try {
  for (const t of safari ? [true] : [false, true]) await fly(t);
} finally {
  await browser.close();
}
