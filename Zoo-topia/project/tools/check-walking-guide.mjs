import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/walking-guide/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function test(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const press = (b) => (touch ? b.tap() : b.click()),
    btn = (name) => p.getByRole("button", { name, exact: true });
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  async function map(id, guide) {
    await press(p.locator("#map"));
    if (guide) await press(p.locator('[data-map-mode="guide"]'));
    await press(p.locator('[data-place="' + id + '"]'));
  }
  async function arrive() {
    await press(btn("跟着走"));
    await p.waitForFunction(
      () => !JSON.parse(render_game_to_text()).walkingGuide,
      null,
      { timeout: 70000 },
    );
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await map("castle", true);
    let s = await state();
    assert.equal(s.walkingGuide.id, "castle");
    assert.ok(Math.hypot(s.position[0] - 4, s.position[2] - 23) < 0.1);
    await press(btn("跟着走"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).walkingGuide?.traveled > 1.2,
    );
    await p.keyboard.down("a");
    await p.waitForTimeout(150);
    await p.keyboard.up("a");
    assert.equal((await state()).walkingGuide.following, false);
    await p.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    await arrive();
    s = await state();
    assert.ok(Math.hypot(s.position[0] - 2.82, s.position[2] - 10.25) < 1.5);
    assert.ok(await btn("打开城堡大门").isVisible());
    if (touch) {
      await map("pond", true);
      await arrive();
      await press(btn("进入观察舱"));
      await p.waitForFunction(() => JSON.parse(render_game_to_text()).activity === "pond");
      await press(btn("继续游园"));
      await map("snowfriend", true);
      await press(btn("结束引路"));
      assert.equal((await state()).walkingGuide, null);
    } else {
      await map("overlook", true);
      await arrive();
      const summit = (await state()).position;
      assert.ok(Math.hypot(summit[0] - 30, summit[2] + 26.4) < 1.5);
      assert.ok(summit[1] > 9);
      await map("motor", false);
      await press(btn("坐到爸爸后座"));
      await map("bridge", true);
      assert.equal((await state()).outing.id, null);
      assert.equal((await state()).walkingGuide.id, "bridge");
      await map("garden", false);
      assert.equal((await state()).walkingGuide, null);
    }
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([test(false), test(true)]);
  console.log(
    "Walking from the bridge, manual takeover, hill and creek routes, destination interactions, cancel and leaving a ride passed on desktop and touch.",
  );
} finally {
  await browser.close();
}
