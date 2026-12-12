import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { Vector3 } from "three";
import { stroke, motif } from "../src/rebuilt/sky-pattern.js";
import { makeFlightLine } from "../src/rebuilt/sky-show.js";
const long = Array.from({ length: 3300 }, (_, i) => [
    i / 3299,
    0.5 + 0.3 * Math.sin(i * 0.26),
  ]),
  sample = stroke(0, long);
assert.ok(sample.points.length <= 360);
assert.equal(sample.points.at(-1)[0], 1);
assert.equal(stroke(1, [[null, 0.4]]), null);
const zigzag = stroke(
  2,
  Array.from({ length: 360 }, (_, i) => [i % 2, (i % 5) / 4]),
);
const dense = makeFlightLine(Array.from({ length: 48 }, () => zigzag));
assert.ok(dense.born.length < 22500);
assert.ok(dense.length > 10000);
const test = makeFlightLine([motif("star", 0, 0), stroke(1, [[0.51, 0.6]])]),
  p0 = new Vector3();
assert.ok(
  test.length > 30 &&
    test.puffs.length === test.born.length * 3 &&
    test.born.every((n, i) => i === 0 || n > test.born[i - 1]),
);
for (let d = 0; d < test.length; d += 0.11) {
  assert.ok(test.locate(d, p0).toArray().every(Number.isFinite));
}
const out = new URL("../output/playwright/skywriting/", import.meta.url);
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const page = await b.newPage({
    viewport: touch ? { width: 375, height: 740 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 999));
  });
  const btn = (n) => page.getByRole("button", { name: n, exact: true }),
    press = (e) => (touch ? e.tap() : e.click()),
    read = () =>
      page.evaluate(() => JSON.parse(render_game_to_text()).skywriting);
  const shot = (k, clean = false) =>
    page.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + k + ".jpg", out).pathname,
      quality: 94,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const open = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="skywriter"]'));
    await page.locator(".sky-pencil canvas").waitFor();
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await open();
    const pad = page.locator(".sky-pencil canvas");
    assert.ok(await btn("让飞机来画").isDisabled());
    await press(btn("爱心"));
    await press(btn("葡萄紫"));
    await press(btn("星星"));
    await press(btn("撤一笔"));
    assert.equal((await read()).strokes, 1);
    await press(btn("松石绿"));
    const box = await pad.boundingBox(),
      at = (x, y) => ({ x: box.x + box.width * x, y: box.y + box.height * y });
    const coords = [
      [0.18, 0.7],
      [0.25, 0.59],
      [0.32, 0.64],
      [0.37, 0.55],
      [0.46, 0.62],
      [0.56, 0.53],
      [0.63, 0.6],
      [0.73, 0.53],
      [0.82, 0.63],
    ].map(([x, y]) => at(x, y));
    if (touch) {
      const c = await page.context().newCDPSession(page);
      for (const [i, p] of coords.entries())
        await c.send("Input.dispatchTouchEvent", {
          type: i ? "touchMove" : "touchStart",
          touchPoints: [p],
        });
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await c.detach();
    } else {
      await page.mouse.move(coords[0].x, coords[0].y);
      await page.mouse.down();
      for (const p of coords.slice(1))
        await page.mouse.move(p.x, p.y, { steps: 3 });
      await page.mouse.up();
    }
    await press(btn("葡萄紫"));
    await press(btn("星星"));
    if (!touch) {
      await pad.focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("Space");
    }
    const strokes = (await read()).strokes;
    assert.equal(strokes, touch ? 3 : 4);
    await shot("design");
    await page.reload();
    await ready();
    await open();
    assert.equal((await read()).strokes, strokes);
    await press(btn("让飞机来画"));
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).skywriting?.puffs > 28,
    );
    const before = await read();
    await press(btn("跟着飞机"));
    await page.waitForTimeout(600);
    assert.ok((await read()).follow);
    await shot("following");
    await press(btn("看整幅画"));
    await press(btn("加快飞行"));
    assert.ok((await read()).fast);
    await btn("拍云画明信片").waitFor({ timeout: 40000 });
    const done = await read();
    assert.ok(done.puffs > before.puffs + 100);
    assert.equal(done.stage, "finished");
    await page.waitForTimeout(700);
    await shot("finished");
    if (!touch) await shot("cover", true);
    await press(btn("拍云画明信片"));
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.skywriting-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    assert.ok(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "skywriter",
        ),
      ),
    );
    await press(btn("改画路线"));
    await press(btn("撤一笔"));
    await press(page.locator("#close"));
    assert.equal((await read()).strokes, strokes - 1);
    await press(btn("继续游园"));
    assert.equal(await read(), null);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Touch and mouse drawing, keyboard pencil, multi-color stencils, undo, saved strokes, continuous aerial flight, growing contrail and postcard passed.",
  );
} finally {
  await b.close();
}
