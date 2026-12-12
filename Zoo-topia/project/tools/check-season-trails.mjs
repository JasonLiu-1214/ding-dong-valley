import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/season-trails/", import.meta.url);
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
  page.on("console", (msg) => {
    if (msg.text().includes("Shader Error")) errors.push(msg.text());
  });
  const press = (b) => (touch ? b.tap() : b.click());
  const read = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).seasonalTrail);
  async function travel(place) {
    await press(page.locator("#map"));
    await press(page.locator('[data-place="' + place + '"]'));
  }
  async function sky(k) {
    await press(page.locator("#time"));
    await press(page.locator('[data-time="' + k + '"]'));
  }
  async function move(ms) {
    if (!touch) {
      await page.keyboard.down("w");
      await page.waitForTimeout(ms);
      await page.keyboard.up("w");
      return;
    }
    const b = await page.locator('[data-dir="up"]').boundingBox();
    assert.ok(b);
    const c = await page.context().newCDPSession(page);
    await c.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    });
    await page.waitForTimeout(ms);
    await c.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await c.detach();
  }
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await travel("snowfriend");
    await sky("snow");
    await move(1400);
    const steps = await read();
    assert.ok(steps.visible && steps.total >= 3);
    await page.waitForTimeout(280);
    assert.equal((await read()).total, steps.total);
    await page.screenshot({
      path: new URL(touch ? "snow-touch.jpg" : "snow.jpg", out).pathname,
    });
    if (!touch) {
      await page.keyboard.press("Space");
      await page.waitForFunction(
        (n) => JSON.parse(render_game_to_text()).seasonalTrail.total >= n + 2,
        steps.total,
      );
    }
    await sky("autumn");
    assert.equal((await read()).total, 0);
    await move(720);
    assert.ok((await read()).total >= 3);
    await page.screenshot({
      path: new URL(touch ? "autumn-touch.jpg" : "autumn.jpg", out).pathname,
    });
    await page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).seasonalTrail.visible,
      null,
      { timeout: 12000 },
    );
    await travel("bridge");
    await sky("rainbow");
    assert.ok((await read()).pools > 0);
    await move(275);
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).seasonalTrail.total > 0,
      null,
      { timeout: 3000 },
    );
    await page.screenshot({
      path: new URL(touch ? "rain-touch.jpg" : "rain.jpg", out).pathname,
    });
    await sky("day");
    const day = await read();
    assert.ok(!day.visible && day.pools === 0 && day.total === 0);
    await move(380);
    assert.equal((await read()).total, 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Snow boot prints, double landing, autumn leaf bursts, puddle ripples, expiration and weather switches passed on desktop and touch.",
  );
} finally {
  await browser.close();
}
