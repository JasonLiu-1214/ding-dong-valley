import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/seaplane/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 700));
  });
  const read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).seaplane),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    press = (b) => (touch ? b.tap() : b.click());
  const step = (s) =>
    p.waitForFunction(
      (n) => JSON.parse(render_game_to_text()).seaplane?.stage === n,
      s,
      { timeout: 48000 },
    );
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 93,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(p.locator("#time"));
    await press(p.locator('[data-time="day"]'));
    if (touch) {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="airmailpier"]'));
      await press(btn("水上飞机送邮包"));
    } else {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="seaplane"]'));
    }
    await step("ready");
    const destination = touch ? "松针邮屋" : "蓝莓面包房";
    await press(btn(destination));
    await p.waitForTimeout(500);
    await shot("dock");
    if (!touch) await shot("cover", true);
    await press(btn("开始滑跑"));
    await step("taxi");
    assert.equal((await read()).power, 2);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).seaplane.readyToLift,
    );
    await press(btn("抬起机头"));
    await step("air");
    await press(btn("收小油门"));
    assert.equal((await read()).power, 1);
    await press(btn("加大油门"));
    assert.equal((await read()).power, 2);
    if (!touch) {
      await p.keyboard.down("ArrowRight");
      await p.keyboard.down("ArrowUp");
      await p.waitForTimeout(1300);
      await p.keyboard.up("ArrowRight");
      await p.keyboard.up("ArrowUp");
      const state = await read();
      assert.ok(
        state.x > -16 && state.h > 1 && state.bank < -0.12,
        JSON.stringify(state),
      );
    } else {
      const right = p.locator('[data-dir="right"]');
      const box = await right.boundingBox();
      assert.ok(box);
      const session = await p.context().newCDPSession(p);
      const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [pt],
      });
      await p.waitForTimeout(240);
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    await press(btn("进驾驶舱"));
    assert.ok((await read()).cockpit);
    await p.waitForTimeout(400);
    await shot("cockpit");
    await press(btn("回到跟拍"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).seaplane.s > 79,
    );
    await shot("flying");
    if (!touch) {
      await step("again");
      assert.equal((await read()).loops, 1);
      await shot("turn");
      await step("air");
      await press(btn("请领航员帮忙"));
      assert.ok((await read()).assisted);
    } else {
      await press(btn("准备降落"));
      assert.ok((await read()).descend);
      await step("water");
    }
    await step("arrived");
    const end = await read();
    assert.ok(end.cargoDelivered && end.h === 0);
    assert.ok(Math.abs(end.x - (touch ? -17 : 11)) < 2);
    await p.waitForTimeout(400);
    await shot("delivery");
    await press(btn("拍送达合影"));
    const key = "zoo-topia.air-post-" + (touch ? "west" : "east") + ".v1";
    await p.waitForFunction(
      (k) => localStorage.getItem(k)?.startsWith("data:image/jpeg"),
      key,
    );
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "seaplane",
        ),
      ),
    );
    await press(btn("再送一趟"));
    await step("ready");
    await press(btn("请领航员帮忙"));
    await step("air");
    await press(btn("我来驾驶"));
    assert.equal((await read()).assisted, false);
    await press(btn("继续游园"));
    assert.equal(await read(), null);
    assert.deepEqual(errors, []);
  } catch (err) {
    console.error("Flight state", await read());
    throw err;
  } finally {
    await p.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Both water mail routes, real manual controls, throttle, float takeoff, cockpit, voluntary assistance, missed approach, second landing, cargo and postcard passed.",
  );
} finally {
  await browser.close();
}
