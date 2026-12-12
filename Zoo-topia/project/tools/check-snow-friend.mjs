import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/snow-friend/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const size = touch
    ? { width: 393, height: 852 }
    : { width: 980, height: 680 };
  const p = await browser.newPage({
    viewport: size,
    isMobile: touch,
    hasTouch: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const press = async (n) => (touch ? n.tap() : n.click());
  const act = (name) => press(p.getByRole("button", { name, exact: true }));
  const read = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).snowFriend);
  const waitStage = (stage) =>
    p.waitForFunction(
      (s) => JSON.parse(render_game_to_text()).snowFriend.stage === s,
      stage,
    );
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(p.locator("#time"));
    await press(p.locator('[data-time="snow"]'));
    if (touch) {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="snowfriend"]'));
      await act("堆个雪人");
    } else {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="snowfriend"]'));
    }
    assert.equal((await read()).stage, "body");
    if (touch) await p.touchscreen.tap(size.width * 0.74, size.height * 0.52);
    else await p.keyboard.down("ArrowRight");
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).snowFriend.distance > 0.65,
    );
    if (!touch) await p.keyboard.up("ArrowRight");
    for (const [stage, next] of [
      ["body", "head"],
      ["head", "dress"],
    ]) {
      for (let i = 0; i < 8 && (await read()).stage === stage; i++) {
        await act("帮我滚一段");
        await p.waitForTimeout(1300);
      }
      await waitStage(next);
    }
    await act("换帽子");
    await act("换围巾");
    assert.equal((await read()).hat, 1);
    assert.equal((await read()).scarf, 1);
    await p.screenshot({
      path: new URL(touch ? "snow-touch.jpg" : "snow.jpg", out).pathname,
    });
    await act("摆好雪人");
    assert.equal((await read()).stage, "done");
    await act("再玩一次");
    assert.equal((await read()).stage, "body");
    await act("继续游园");
    assert.equal(await read(), null);
    assert.deepEqual(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.snow-friend.v1")),
      ),
      { hat: 1, scarf: 1 },
    );
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="snowfriend"]'));
    assert.equal((await read()).saved, true);
    assert.equal((await read()).hat, 1);
    await act("继续游园");
    await press(p.locator("#journal"));
    assert.equal(
      await p.locator(".stamp.earned").filter({ hasText: "雪地朋友" }).count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      (touch ? "Touch" : "Desktop") +
        " built and styled a snow friend, replayed, cancelled, and verified saved artwork and stamp after reload.",
    );
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
} finally {
  await browser.close();
}
