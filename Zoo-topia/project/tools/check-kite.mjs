import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/kite/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 393, height: 852 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const tap = (n) => (touch ? n.tap() : n.click());
  const state = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).kite);
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (touch) {
      await tap(page.locator("#map"));
      await tap(page.locator('[data-place="overlook"]'));
      await tap(page.locator("#extra"));
    } else {
      await tap(page.locator("#playmenu"));
      await tap(page.locator('[data-station="kite"]'));
    }
    assert.equal((await state()).caught, 0);
    if (!touch) {
      await page.keyboard.down("ArrowLeft");
      await page.waitForFunction(
        () => JSON.parse(render_game_to_text()).kite.x < -0.5,
      );
      await page.keyboard.up("ArrowLeft");
    }
    await page.screenshot({
      path: new URL(touch ? "kite-touch.jpg" : "kite.jpg", out).pathname,
    });
    for (const [i, id] of [1, 0, 2].entries()) {
      const [x, y] = (await state()).targets[id].screen;
      if (touch && i === 0) {
        const session = await page.context().newCDPSession(page);
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: x - 20, y: y + 35 }],
        });
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y }],
        });
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await page.waitForFunction(
        (n) => JSON.parse(render_game_to_text()).kite.caught >= n,
        i + 1,
        { timeout: 9000 },
      );
    }
    await tap(page.getByRole("button", { name: "再玩一次", exact: true }));
    assert.equal((await state()).caught, 0);
    await tap(page.getByRole("button", { name: "继续游园", exact: true }));
    assert.equal(await state(), null);
    await tap(page.locator("#journal"));
    assert.equal(
      await page
        .locator(".stamp.earned")
        .filter({ hasText: "山风送铃" })
        .count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      (touch ? "Touch" : "Desktop") +
        " kite: controls, all three chimes in player order, replay, exit, stamp.",
    );
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
} finally {
  await browser.close();
}
