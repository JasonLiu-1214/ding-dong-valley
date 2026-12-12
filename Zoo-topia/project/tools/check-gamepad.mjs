import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 970, height: 690 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const device = {
      index: 0,
      mapping: "standard",
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
    };
    window.testPad = device;
    Object.defineProperty(navigator, "getGamepads", {
      value: () => (device.connected ? [device] : []),
    });
  });
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  const press = async (index) => {
    await p.evaluate((i) => {
      testPad.buttons[i].pressed = true;
    }, index);
    await p.waitForTimeout(80);
    await p.evaluate((i) => {
      testPad.buttons[i].pressed = false;
    }, index);
    await p.waitForTimeout(80);
  };
  const axis = (i, value) =>
    p.evaluate(
      ([i, value]) => {
        testPad.axes[i] = value;
      },
      [i, value],
    );
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await p.bringToFront();
  await p.waitForTimeout(140);
  await press(0);
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).mode === "walk",
  );
  const initial = (await state()).position;
  await axis(1, -0.13);
  await axis(2, 0.15);
  await p.waitForTimeout(250);
  assert.deepEqual((await state()).position, initial);
  await axis(1, -0.82);
  await p.waitForTimeout(480);
  await axis(1, 0);
  await axis(2, 0);
  const end = (await state()).position;
  assert.ok(Math.hypot(end[0] - initial[0], end[2] - initial[2]) > 0.45);
  await press(9);
  await p.getByRole("dialog", { name: "游园游戏" }).waitFor();
  // Navigate the actual focus tree without clicks or keyboard events.
  await press(13);
  const first = await p.evaluate(() => document.activeElement.textContent);
  await press(15);
  assert.notEqual(
    await p.evaluate(() => document.activeElement.textContent),
    first,
  );
  for (
    let i = 0;
    i < 16 &&
    (await p.evaluate(() => document.activeElement.dataset.gameFilter)) !==
      "去兜风";
    i++
  )
    await press(15);
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.gameFilter),
    "去兜风",
  );
  const rides=await p.locator('.game-card[data-game-group="去兜风"]').count();
  assert.ok(rides>1);
  await press(0);
  assert.equal(await p.locator(".game-card:visible").count(),rides);
  assert.equal(await p.locator('.game-card:visible:not([data-game-group="去兜风"])').count(),0);
  await press(1);
  await p.locator("#panel").waitFor({ state: "hidden" });
  await press(3);
  await p.getByRole("dialog", { name: "乐园地图" }).waitFor();
  await press(1);
  await press(8);
  await p.getByRole("dialog", { name: "游园手册" }).waitFor();
  await press(1);
  await p.locator("#playmenu").click();
  await p.locator('[data-outing="motor"]').click();
  const view = () =>
    p.evaluate(() => {
      const { outing, camera } = JSON.parse(render_game_to_text()),
        a = camera.aim,
        q = camera.position;
      const d = Math.atan2(q[0] - a[0], q[2] - a[2]) - outing.motorHeading;
      return Math.atan2(Math.sin(d), Math.cos(d));
    });
  await axis(2, 0.85);
  await p.waitForTimeout(450);
  await axis(2, 0);
  const angle = await view();
  assert.ok(Math.abs(angle) > 0.22);
  await p.waitForTimeout(400);
  assert.ok(Math.abs((await view()) - angle) < 0.002);
  await press(11);
  assert.ok(Math.abs(await view()) < 0.01);
  await axis(0, 0.9);
  await p.waitForTimeout(360);
  await axis(0, 0);
  assert.equal((await state()).outing.manual, true);
  await press(1);
  assert.equal((await state()).outing.paused, true);
  await press(1);
  assert.equal((await state()).outing.id, null);
  await axis(1, -0.9);
  await p.waitForTimeout(200);
  await p.evaluate(() => {
    testPad.connected = false;
    window.dispatchEvent(new Event("gamepaddisconnected"));
  });
  const stopped = (await state()).position;
  await p.waitForTimeout(200);
  assert.deepEqual((await state()).position, stopped);
  assert.deepEqual(errors, []);
  console.log(
    "Virtual standard gamepad passed menu navigation, walking, dead zones, ride steering, camera reset and disconnect.",
  );
} finally {
  await browser.close();
}
