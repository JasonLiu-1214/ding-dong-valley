import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  newReefPilot,
  sandHeight,
  diveSpots,
  creaturePosition,
} from "../src/rebuilt/reef-pilot.js";
for (const dt of [0.012, 1 / 45, 0.049]) {
  const pilot = newReefPilot();
  pilot.ping();
  assert.equal(pilot.ping(), false);
  const echoes = [];
  for (let t = 0; t < 3; t += dt) {
    for (const e of pilot.step(dt)) if (e.type === "echo") echoes.push(e);
  }
  assert.ok(
    echoes.every((e) => e.range <= 27) &&
      echoes.some((e) => e.index === 0) &&
      !echoes.some((e) => e.index === 2),
  );
  for (const i of [0, 1, 2, -1]) {
    pilot.course(i);
    for (let t = 0; t < 40 && pilot.s.guide !== null; t += dt) pilot.step(dt);
    assert.equal(pilot.s.arrived, i);
    if (i >= 0) assert.ok(pilot.canWatch(i));
  }
  assert.ok(pilot.s.meters > 90);
  pilot.course(1);
  pilot.step(0.05, { x: 1 });
  assert.equal(pilot.s.guide, null);
  pilot.setDepth(50);
  pilot.throttle(2);
  for (let t = 0; t < 60; t += dt) {
    pilot.step(dt, { x: 0.35 });
    assert.ok(
      pilot.s.y >= sandHeight(pilot.s.x, pilot.s.z) + 1.0999 &&
        pilot.s.y <= -1.099,
    );
  }
}
const out = new URL("../output/playwright/reef-sub/", import.meta.url);
await mkdir(out, { recursive: true });
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function play(touch) {
  const ctx = await br.newContext({
    viewport: touch
      ? { width: 390, height: 800 }
      : { width: 1050, height: 700 },
    isMobile: touch,
    hasTouch: touch,
  });
  const p = await ctx.newPage(),
    errors = [],
    label = sf ? "webkit" : touch ? "touch" : "desktop";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      /shader error|VALIDATE_STATUS|fragment shader|vertex shader/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 350));
  });
  const click = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    state = () => p.evaluate(() => JSON.parse(render_game_to_text()).reefDive);
  const enter = async () => {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-station="reefsub"]'));
    await btn("发出声呐").waitFor();
  };
  const snap = (n) =>
    p.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    if (!touch) {
      await click(p.locator("#playmenu"));
      await click(p.locator('[data-station="promenade"]'));
      await click(btn("登上观察潜艇"));
      await btn("发出声呐").waitFor();
    } else await enter();
    await click(btn("螺旋桨 · 停桨"));
    if (!touch) {
      await p.keyboard.down("ArrowRight");
      await p.keyboard.down("ArrowDown");
      await p.waitForTimeout(480);
      await p.keyboard.up("ArrowRight");
      await p.keyboard.up("ArrowDown");
      assert.ok((await state()).depth > 1.8);
    }
    await click(btn("发出声呐"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).reefDive.echoes.includes(0),
      null,
      { timeout: 18000 },
    );
    await snap("sonar");
    await click(btn("坐进驾驶舱"));
    await p.waitForTimeout(680);
    await snap("cockpit");
    assert.ok((await state()).cockpit);
    await click(btn("看整艘潜艇"));
    for (const [i, q] of diveSpots.entries()) {
      await click(btn("潜航海图"));
      await click(btn("驶向" + q.name));
      await p.waitForFunction(
        (i) => JSON.parse(render_game_to_text()).reefDive.arrived === i,
        i,
        { timeout: 45000 },
      );
      assert.ok((await state()).near);
      await p.waitForTimeout(700);
      await snap("diving-" + i);
      await click(btn("打开观察窗"));
      await p.waitForTimeout(990);
      await snap(q.photo);
      assert.equal((await state()).watch, i);
      await click(btn("拍观察照"));
      await p.waitForFunction(
        (i) => JSON.parse(render_game_to_text()).reefDive.log.includes(i),
        i,
      );
      await click(btn("收起观察窗"));
      if (i === 0) {
        await click(btn("潜航海图"));
        await click(btn("去月光海湾"));
        assert.ok((await state()).night);
      }
      if (i === 1 && !touch) {
        await p.waitForTimeout(950);
        await p.screenshot({
          path: new URL("cover.jpg", out).pathname,
          style: "body > :not(#park){visibility:hidden!important}",
        });
      }
    }
    await click(btn("潜航海图"));
    assert.equal(await p.locator("[data-reef-stops] img").count(), 3);
    await snap("chart");
    await click(btn("我的海底观察卡"));
    const dl = p.waitForEvent("download");
    await click(p.getByRole("link", { name: "保存观察卡" }));
    const png = await readFile(await (await dl).path());
    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      [1260, 1320],
    );
    const records = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("zoo-topia.reef-sightings.v1")),
    );
    assert.ok(
      records.length === 3 &&
        records[0].night === false &&
        records[1].night === true &&
        records[2].depth > 7,
    );
    await click(btn("回到潜航海图"));
    await click(btn("回到接应船"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).reefDive.arrived === -1,
      null,
      { timeout: 50000 },
    );
    const s = await state();
    assert.ok(s.meters > 70 && Math.abs(s.y + 1.4) < 0.7);
    await click(btn("继续游园"));
    assert.equal(await p.locator(".reef-instrument").count(), 0);
    await p.reload();
    await ready();
    await enter();
    assert.deepEqual((await state()).log, [0, 1, 2]);
    await click(btn("继续游园"));
    await click(p.locator("#journal"));
    assert.equal(await p.locator('[data-stamp="reefsub"].earned').count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      label,
      s.meters.toFixed(1) + " m",
      "sonar returns, helm, three animals and saved observer photos, tender return and reload passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const t of sf ? [true] : [false, true]) await play(t);
} finally {
  await br.close();
}
