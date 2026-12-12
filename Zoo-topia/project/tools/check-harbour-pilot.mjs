import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { newHarbourPilot, piers } from "../src/rebuilt/harbour-pilot.js";
for (const dt of [1 / 60, 0.1]) {
  const p = newHarbourPilot();
  for (const target of [1, 2, 0, 2, 1, 0]) {
    const last = p.s.meters,
      from = p.s.at;
    assert.ok(p.start(target));
    assert.equal(p.tie(), false);
    for (let t = 0; t < 95 && !p.canTie(); t += dt) {
      p.step(dt);
      assert.ok(!p.overlaps());
    }
    assert.ok(p.canTie(), from + " to " + target);
    assert.ok(p.s.meters - last > 25 && p.ready().gap < 1.36);
    assert.ok(p.tie());
    for (let t = 0; t < 5; t += dt) p.step(dt);
    assert.equal(p.s.at, target);
    assert.equal(p.s.gangway, 1);
    assert.equal(p.s.rope, 1);
  }
}
const manual = newHarbourPilot();
manual.start(1);
while (manual.s.stage !== "sailing") manual.step(0.04);
manual.engine(0);
for (let i = 0; i < 35; i++) manual.step(0.04);
assert.ok(manual.s.speed < -0.5 && !manual.s.guided);
for (let i = 0; i < 500; i++) {
  if (i % 15 === 0) manual.nudge(-1);
  manual.step(0.04);
  assert.ok(!manual.overlaps());
}
const out = new URL("../output/playwright/harbour-pilot/", import.meta.url);
await mkdir(out, { recursive: true });
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function run(touch) {
  const ctx = await br.newContext({
    viewport: touch
      ? { width: 390, height: 800 }
      : { width: 1050, height: 700 },
    isMobile: touch,
    hasTouch: touch,
  });
  const p = await ctx.newPage(),
    label = sf ? "webkit" : touch ? "touch" : "desktop",
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && /shader error|VALIDATE_STATUS/i.test(m.text()))
      errors.push(m.text());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true }),
    click = (b) => (touch ? b.tap() : b.click()),
    read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).harbourCaptain);
  const go = async (id) => {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-station="' + id + '"]'));
  };
  const snap = (n) =>
    p.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  try {
    await p.goto(process.env.PARK_URL || "http://localhost:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (!touch) {
      await go("promenade");
      await click(btn("去驾驶台"));
    } else await go("harbourpilot");
    await btn("坐进驾驶台").waitFor();
    await p.waitForTimeout(800);
    await snap("quay");
    assert.equal((await read()).guestOnboard, true);
    await click(btn("坐进驾驶台"));
    await p.waitForTimeout(400);
    await snap("wheelhouse");
    assert.ok((await read()).bridge);
    await click(btn("鸣船笛"));
    await click(btn("看整艘游轮"));
    for (const i of [1, 2]) {
      await click(btn("靠泊航图"));
      await click(btn("开往" + piers[i].name));
      await btn("我来掌舵").waitFor();
      await click(btn("系好缆绳"));
      assert.equal((await read()).stage, "sailing");
      if (i === 1) {
        await click(btn("我来掌舵"));
        await click(btn("向左侧推"));
        await p.waitForTimeout(400);
        assert.equal((await read()).guided, false);
        await click(btn("请领航员带路"));
      }
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).harbourCaptain.ready,
        null,
        { timeout: 120000 },
      );
      const aligned = await read();
      assert.ok(!aligned.contact && Math.abs(aligned.fit.angle) < 0.13);
      await click(btn("系好缆绳"));
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).harbourCaptain.transfer > 0,
        null,
        { timeout: 15000 },
      );
      await snap("gangway-" + i);
      await p.waitForFunction(() => {
        const s = JSON.parse(render_game_to_text()).harbourCaptain;
        return s.stage === "moored" && !s.transfer && s.guestOnboard;
      });
      const stopped = await read();
      assert.ok(
        stopped.record.points.length > 45 &&
          stopped.record.tie.speed < 0.53 &&
          stopped.gangway === 1,
      );
      if (i === 1 && !touch)
        await p.screenshot({
          path: new URL("cover.jpg", out).pathname,
          style: "body > :not(#park){visibility:hidden!important}",
        });
    }
    await click(btn("靠泊航图"));
    await snap("chart");
    const download = p.waitForEvent("download");
    await click(p.getByRole("link", { name: "保存航图" }));
    const png = await readFile(await (await download).path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1120, 740]);
    await click(btn("拍靠泊纪念照"));
    await p.waitForFunction(()=>localStorage.getItem("zoo-topia.harbour-berth.v1")?.startsWith("data:image/jpeg;base64,"));
    const meters = (await read()).meters;
    await click(p.locator("#leave"));
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await go("harbourpilot");
    await btn("靠泊航图").waitFor();
    assert.deepEqual((await read()).visits, [1, 2]);
    assert.equal((await read()).record.to, 2);
    await click(p.locator("#leave"));
    await click(p.locator("#journal"));
    assert.equal(
      await p.locator('[data-stamp="harbourpilot"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      label,
      meters.toFixed(1) +
        " m, 2 moorings, gangway passengers, chart export, stamp and reload passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const t of sf ? [true] : [false, true]) await run(t);
} finally {
  await br.close();
}
