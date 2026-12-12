import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
const out = new URL("../output/playwright/wood-rail/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function visit(touch) {
  const size = touch
    ? { width: 390, height: 780 }
    : { width: 980, height: 680 };
  const page = await browser.newPage({
    viewport: size,
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const press = (el) => (touch ? el.tap() : el.click());
  const btn = (name) => page.getByRole("button", { name, exact: true });
  async function pick(i) {
    const { camera: c } = await state(),
      cam = new PerspectiveCamera(43, size.width / size.height, 0.1, 220);
    cam.position.fromArray(c.position);
    cam.lookAt(new Vector3(...c.aim));
    cam.updateMatrixWorld();
    const p = new Vector3((i % 4) - 1.5, 0.052, Math.floor(i / 4) - 1).project(
      cam,
    );
    const x = ((p.x + 1) * size.width) / 2,
      y = ((1 - p.y) * size.height) / 2;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    assert.equal((await state()).railway.selected, i);
  }
  const done = () =>
    page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).railway.running,
      null,
      { timeout: 22000 },
    );
  const menu = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="woodrail"]'));
    await btn('试着发车').waitFor();
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="coaster"]'));
      await press(btn("木轨小火车"));
    } else await menu();
    await press(btn("试着发车"));
    assert.ok(await btn("帮我接").isDisabled());
    await done();
    assert.equal((await state()).railway.selected, 9);
    assert.equal(
      await page.evaluate(() =>
        localStorage.getItem("zoo-topia.wood-rail-postcard.v1"),
      ),
      null,
    );
    await press(btn("转一下"));
    assert.equal((await state()).railway.cells[9], 6);
    await press(btn("撤一步"));
    assert.equal((await state()).railway.cells[9], 5);
    await press(btn("帮我接"));
    await page.reload();
    await ready();
    await menu();
    assert.equal((await state()).railway.cells[9], 6);
    if (!touch) {
      await page.keyboard.press("ArrowLeft");
      assert.equal((await state()).railway.selected, 4);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("1");
    } else {
      // Build a different working route by hand.
      await pick(8);
      await press(btn("弯轨"));
      for (let i = 0; i < 3; i++) await press(btn("转一下"));
      await pick(4);
      await press(btn("弯轨"));
      await press(btn("转一下"));
      await pick(5);
      await press(btn("直轨"));
    }
    assert.ok((await state()).railway.connected);
    await press(btn("试着发车"));
    await press(btn("召回小火车"));
    await press(btn("试着发车"));
    await page.waitForTimeout(1800);
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    if (!touch)
      await page.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await done();
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.wood-rail-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    assert.ok((await state()).railway.train[0] > 2.3);
    await press(btn("继续游园"));
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="woodrail"].earned').count(),
      1,
    );
    assert.equal(
      await page.getByAltText("小火车沿着我搭的木轨抵达果园").count(),
      1,
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Broken rail feedback, keyboard edits, assist, undo, two working routes, recall, persistence and arrival postcard passed.",
  );
} finally {
  await browser.close();
}
