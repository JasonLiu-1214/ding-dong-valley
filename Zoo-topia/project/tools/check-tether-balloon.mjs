import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/tether-balloon/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = (node) => (touch ? node.tap() : node.click());
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const read = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const play = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-voyage="balloonride"]'));
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="balloons"]'));
      await press(btn("去坐热气球"));
    } else await play();
    await press(btn("落回草地"));
    await page.waitForFunction(() => !JSON.parse(render_game_to_text()).voyage);
    const start = (await read()).position;
    await page.keyboard.down("w");
    await page.waitForTimeout(300);
    await page.keyboard.up("w");
    const moved = (await read()).position;
    assert.ok(Math.hypot(moved[0] - start[0], moved[2] - start[2]) > 0.2);
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="balloonride"].earned').count(),
      0,
    );
    await press(page.locator("#close"));
    await play();
    for (const level of [2, 1, 3]) {
      if (touch)
        await press(page.locator("#balloon-levels button").nth(level - 1));
      else await page.keyboard.press(String(level));
      await page.waitForFunction(
        (n) => JSON.parse(render_game_to_text()).balloonRide?.seen.includes(n),
        level,
        { timeout: 30000 },
      );
      assert.equal(
        await page.locator("#balloon-levels button.visited").count(),
        (await read()).balloonRide.seen.length,
      );
    }
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    await press(btn("吊篮视角"));
    await press(btn("拍高空明信片"));
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.balloon-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("看热气球"));
    await press(btn("落回草地"));
    assert.ok(
      await page.locator("#balloon-levels button").first().isDisabled(),
    );
    await page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).voyage,
      null,
      { timeout: 30000 },
    );
    assert.equal(await page.locator("#balloon-levels").isVisible(), false);
    await page.reload();
    await ready();
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="balloonride"].earned').count(),
      1,
    );
    assert.ok(await page.getByAltText("从热气球吊篮看乐园").isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Both balloon rides passed reboarding, height changes, walking from the landing pad, photos, landing and persistent stamps.",
  );
} finally {
  await browser.close();
}
