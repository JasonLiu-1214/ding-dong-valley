import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { sandSculpt, pools, site } from "../src/rebuilt/sand-sculpt.js";
const volume = (a) => a.reduce((s, v) => s + v, 0);
for (const frame of [0.016, 0.073]) {
  const m = sandSculpt(),
    initial = volume(m.bed);
  m.checkpoint();
  m.stamp(0, 0.94, 1);
  assert.ok(m.highTower());
  m.restore();
  assert.equal(m.towers.length, 0);
  m.stamp(0, 0.94, 1);
  m.startTide();
  for (let t = 0; t < 34; t += frame) m.advance(frame);
  assert.deepEqual(m.touches, [false, false]);
  while (m.guide()) {}
  assert.ok(m.launchLeaf(frame < 0.05 ? 0 : 1));
  const cut = volume(m.bed);
  assert.ok(Math.abs(cut - initial) < 0.00005);
  m.startTide();
  const startWater = volume(m.tide.depth),
    startExchange = m.tide.exchange;
  for (let t = 0; t < 34; t += frame) m.advance(frame);
  assert.deepEqual(m.touches, [true, true]);
  assert.ok(m.highTower());
  assert.ok(m.leaf.meters > 2 && m.leaf.arrived === (frame < 0.05 ? 0 : 1));
  assert.ok(m.shifted > 0.0001);
  assert.ok(Math.abs(volume(m.bed) - initial) < 0.0002);
  assert.ok(
    Math.abs(
      volume(m.tide.depth) - startWater - (m.tide.exchange - startExchange),
    ) < 0.001,
  );
  for (let k = 0; k < m.bed.length; k++)
    assert.ok(
      m.tide.fresh[k] <= m.tide.depth[k] + 1e-6 && m.tide.depth[k] >= 0,
    );
  const copy = sandSculpt(m.serialise());
  assert.ok(copy.highTower());
  assert.equal(copy.towers.length, 1);
  for (let k = 0; k < copy.bed.length; k++)
    assert.ok(Math.abs(copy.bed[k] - m.bed[k]) < 0.00051);
}
const out = new URL("../output/playwright/sandcastle/", import.meta.url);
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
    }),
    p = await ctx.newPage(),
    errors = [],
    label = sf ? "webkit" : touch ? "touch" : "desktop";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      /THREE.WebGLProgram: Shader Error|GL_INVALID|VALIDATE_STATUS/.test(
        m.text(),
      )
    )
      errors.push(m.text());
  });
  const btn = (name) => p.getByRole("button", { name, exact: true }),
    click = (b) => (touch ? b.tap() : b.click()),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text()).sandcastle),
    snap = (n) =>
      p.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  const enter = async () => {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-station="sandcastle"]'));
    await btn("让海水涨潮").waitFor();
  };
  const point = async (q) => {
    const { width, height } = p.viewportSize();
    const x = (q[0] * 0.5 + 0.5) * width,
      y = (0.5 - 0.5 * q[1]) * height;
    assert.ok(
      await p.evaluate(
        ([a, b]) => document.elementFromPoint(a, b).tagName === "CANVAS",
        [x, y],
      ),
      q + " intercepted at " + x + "," + y,
    );
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
  };
  try {
    await p.goto(process.env.PARK_URL || "http://localhost:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await enter();
    await p.waitForTimeout(850);
    await snap("beach");
    await click(btn("倒扣沙桶"));
    let s = await read();
    await point(s.landmark);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sandcastle.highTower,
    );
    await click(btn("撤回上一步"));
    assert.equal((await read()).towers.length, 0);
    await point((await read()).landmark);
    await click(btn("印贝壳"));
    await point((await read()).pools[0]);
    await click(btn("挖水沟"));
    if (!touch) {
      const { width, height } = p.viewportSize();
      const [x, z] = (await read()).landmark;
      const a = (x * 0.5 + 0.5) * width,
        b = (0.5 - 0.5 * z) * height;
      const before = (await read()).brushes;
      await p.mouse.move(a - 70, b - 50);
      await p.mouse.down();
      await p.mouse.move(a + 80, b - 80, { steps: 16 });
      await p.mouse.up();
      assert.ok((await read()).brushes > before + 5);
    }
    for (let i = 0; i < 10; i++) await click(btn("帮我接一段水沟"));
    assert.equal((await read()).guided, 10);
    await click(btn("叶子船"));
    await click(btn("放在青贝池的水沟口"));
    await click(btn("让海水涨潮"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sandcastle.wet.every(Boolean),
      null,
      { timeout: 50000 },
    );
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sandcastle.awarded,
    );
    await snap("inlets");
    await click(btn("叶子船"));
    await click(btn("跟着叶船"));
    assert.ok((await read()).followLeaf);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sandcastle.leaf.arrived === 0,
      null,
      { timeout: 45000 },
    );
    assert.ok((await read()).leaf.meters > 2);
    await snap("leaf");
    await click(btn("继续玩沙"));
    await click(btn("走近沙堡"));
    await p.waitForTimeout(800);
    await snap("tower");
    if (!touch)
      await p.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await click(p.locator("#time"));
    await click(p.locator('[data-time="night"]'));
    assert.ok((await read()).night);
    await p.waitForTimeout(500);
    await snap("night-tide");
    await click(btn("我的沙堡图"));
    const dl = p.waitForEvent("download");
    await click(p.getByRole("link", { name: "保存沙堡图" }));
    const png = await readFile(await (await dl).path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1120, 820]);
    await click(btn("拍沙堡明信片"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.sandcastle-photo.v1")
        ?.startsWith("data:image/jpeg;base64,"),
    );
    await click(p.locator("#leave"));
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await enter();
    s = await read();
    assert.equal(s.guided, 10);
    assert.equal(s.towers.length, 1);
    assert.ok(s.highTower);
    if (touch && !sf) {
      for (const [w, h] of [
        [320, 640],
        [375, 785],
        [567, 320],
        [740, 360],
        [845, 390],
      ]) {
        await p.setViewportSize({ width: w, height: h });
        await p.waitForTimeout(900);
        const hits = await p.evaluate(() => {
          const s = JSON.parse(render_game_to_text()).sandcastle;
          return [...s.extents, ...s.pools, s.landmark].map(
            ([a, b]) =>
              document.elementFromPoint(
                (a * 0.5 + 0.5) * innerWidth,
                (0.5 - b * 0.5) * innerHeight,
              )?.tagName,
          );
        });
        assert.ok(
          hits.every((v) => v === "CANVAS"),
          w + "×" + h + ": " + hits,
        );
      }
      const cdp = await ctx.newCDPSession(p),
        [x, z] = (await read()).landmark,
        { width, height } = p.viewportSize();
      const a = (x * 0.5 + 0.5) * width,
        b = (0.5 - z * 0.5) * height,
        before = (await read()).brushes;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: a - 52, y: b }],
      });
      for (let i = 1; i <= 8; i++)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: a - 52 + i * 12, y: b + 3 }],
        });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await cdp.detach();
      assert.ok((await read()).brushes >= before + 5);
    }
    await click(p.locator("#leave"));
    await click(p.locator("#journal"));
    assert.equal(
      await p.locator('[data-stamp="sandcastle"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      label,
      "3D sand tools, undo, both tidal pools, dry tower, saved chart/photo, stamp and reentry passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const touch of sf ? [true] : [false, true]) await play(touch);
} finally {
  await br.close();
}
