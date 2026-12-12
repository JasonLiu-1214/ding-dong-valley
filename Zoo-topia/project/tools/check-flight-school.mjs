import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/flight-school/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function fly(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  const press = (node) => (touch ? node.tap() : node.click());
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const state = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).flightLesson);
  const play = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator("[data-flight-school]"));
  };
  const waitRound = (round, hold = false) =>
    page.waitForFunction(
      ([r, w]) => {
        const s = JSON.parse(render_game_to_text()).flightLesson;
        return s && s.round === r && (!w || s.waiting);
      },
      [round, hold],
      { timeout: 60000 },
    );
  const btn = (name) => page.getByRole("button", { name, exact: true });
  async function steer(axis, dir, target) {
    const key = {
      up: "ArrowUp",
      down: "ArrowDown",
      left: "ArrowLeft",
      right: "ArrowRight",
    }[dir];
    if (touch) {
      const r = await page.locator('[data-dir="' + dir + '"]').boundingBox();
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }],
      });
    } else await page.keyboard.down(key);
    try {
      await page.waitForFunction(
        ([axis, target]) =>
          Math.abs(
            JSON.parse(render_game_to_text()).flightLesson[axis] - target,
          ) < 0.45,
        [axis, target],
        { timeout: 6000 },
      );
    } finally {
      if (touch)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      else await page.keyboard.up(key);
    }
  }
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    await play();
    await waitRound(0, true);
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    const position = await page.evaluate(
      () => JSON.parse(render_game_to_text()).position,
    );
    await page.waitForTimeout(450);
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(render_game_to_text()).position),
      position,
    );
    const { target } = await state();
    await steer("x", target[0] > 0 ? "right" : "left", target[0]);
    await steer("y", target[1] > 0 ? "up" : "down", target[1]);
    await waitRound(1);
    for (const round of [1, 2]) {
      await waitRound(round, true);
      await press(btn("帮我对准"));
      await waitRound(round + 1);
    }
    await press(btn("回到机场"));
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('.stamp.earned[data-stamp="flightlesson"]').count(),
      1,
    );
    await page.reload();
    await ready();
    await press(page.locator("#journal"));
    await press(page.locator('[data-stamp="flightlesson"]'));
    await press(btn("去练习飞行"));
    await waitRound(0);
    await press(btn("回到机场"));
    assert.equal(await state(), null);
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-voyage="plane"]'));
    assert.equal(await state(), null);
    assert.ok(await btn("乘客视角").isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([fly(false), fly(true)]);
  console.log(
    "Desktop and touch pilots aligned their first ring, used two assists, earned a stamp, replayed and returned to sightseeing.",
  );
} finally {
  await browser.close();
}
