import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { newMill, starter, plan, mask } from "../src/rebuilt/mill-water.js";
function mass(s) {
  return (
    s.intake -
    s.waste -
    s.delivered -
    [...s.buckets, ...s.water].reduce((a, b) => a + b, 0)
  );
}
for (const dt of [1 / 144, 1 / 60, 0.049]) {
  const m = newMill();
  for (let i = 0; i < Math.ceil(24 / dt); i++) m.step(dt);
  assert.ok(m.wet[1] > 0.15 && m.wet[0] === 0 && m.wet[2] === 0);
  assert.deepEqual([m.help(), m.help(), m.help()], [1, 10, -1]);
  assert.deepEqual(m.pieces.map(mask), plan().map(mask));
  m.setGate(2);
  for (let i = 0; i < Math.ceil(35 / dt); i++) m.step(dt);
  assert.ok(m.wet.every((n) => n > 0.14) && m.sprouts.every((n) => n === 1));
  assert.ok(Math.abs(mass(m.read())) < 1e-8);
  const speed = m.speed;
  m.setGate(0);
  m.step(0.02);
  assert.ok(m.speed > speed * 0.9);
  for (let i = 0; i < Math.ceil(35 / dt); i++) m.step(dt);
  assert.ok(m.speed < 0.03 && m.wet.every((n) => n < 0.02));
  assert.ok(Math.abs(mass(m.read())) < 1e-8);
}
const out = new URL("../output/playwright/mill-garden/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit";
const browser = await (safari ? webkit : chromium).launch(
  safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
);
async function play(touch) {
  const ctx = await browser.newContext({
    viewport: touch
      ? { width: 375, height: 785 }
      : { width: 1040, height: 675 },
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await ctx.newPage(),
    errors = [],
    label = safari ? "webkit" : touch ? "touch" : "desktop";
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (n) => (touch ? n.tap() : n.click()),
    btn = (name) => page.getByRole("button", { name, exact: true });
  const state = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).millGarden);
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const enter = async () => {
    await click(page.locator("#playmenu"));
    await click(page.locator('[data-station="millgarden"]'));
    await btn("转动水槽").waitFor();
  };
  const snap = (n) =>
    page.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await enter();
    await page.waitForTimeout(900);
    await snap("start");
    if (touch) {
      for (const [width, height] of [
        [320, 640],
        [740, 360],
        [375, 785],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(1150);
        const blocked = await page.evaluate(() => {
          const canvas = document.querySelector("#park canvas"),
            rect = canvas.getBoundingClientRect();
          return JSON.parse(render_game_to_text()).millGarden.screens.flatMap(
            ([x, y], i) => {
              const el = document.elementFromPoint(
                rect.x + (1 + x) * rect.width * 0.5,
                rect.y + (1 - y) * rect.height * 0.5,
              );
              return el === canvas ? [] : [i];
            },
          );
        });
        assert.deepEqual(
          blocked,
          [],
          width + " px: every wooden basin accepts a finger",
        );
      }
    }
    const init = await state(),
      b = await page.locator("#park canvas").boundingBox(),
      s = init.screens[1],
      x = b.x + (1 + s[0]) * b.width * 0.5,
      y = b.y + (1 - s[1]) * b.height * 0.5;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    assert.equal(
      (await state()).board[1][1],
      1,
      "rotate the actual wooden channel",
    );
    if (!touch) {
      await page.keyboard.press("ArrowDown");
      assert.equal((await state()).selection, 5);
      await page.keyboard.press("ArrowUp");
    }
    await click(btn("换水槽形状"));
    assert.equal((await state()).board[1][0], 2);
    await click(btn("帮我接一段"));
    await click(btn("帮我接一段"));
    assert.deepEqual((await state()).board.map(mask), plan().map(mask));
    await click(btn("闸门 · 小水"));
    await click(btn("走近水车"));
    await page.waitForTimeout(800);
    await snap("wheel");
    assert.equal((await state()).close, true);
    await click(btn("看整个花园"));
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).millGarden.complete,
      null,
      { timeout: 90000 },
    );
    const finished = await state();
    assert.ok(
      finished.wet.every((x) => x > 0.05) && Math.abs(mass(finished)) < 1e-8,
    );
    await snap("flowers");
    if (!touch)
      await page.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await click(btn("看看花圃"));
    await click(btn("下一块花圃"));
    assert.equal((await state()).flower, 1);
    await page.waitForTimeout(900);
    await snap("calendula");
    await click(btn("看整个花园"));
    await click(btn("拍花园明信片"));
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.mill-garden-photo.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await click(btn("我的水道图"));
    const file = page.waitForEvent("download");
    await click(page.getByRole("link", { name: "保存水道图" }));
    const buf = await readFile(await (await file).path());
    assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1120, 750]);
    await click(page.locator("#close"));
    await click(btn("闸门 · 大水"));
    await page.reload();
    await ready();
    await enter();
    const restored = await state();
    assert.equal(restored.gate, 0);
    assert.ok(restored.complete && restored.sprouts.every((n) => n === 1));
    assert.deepEqual(restored.board, finished.board);
    await click(btn("继续游园"));
    await click(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="millgarden"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      label,
      "actual flume turn, three gardens, wheel, saved water plan, postcard and restore passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const touch of safari ? [true] : [false, true]) await play(touch);
} finally {
  await browser.close();
}
