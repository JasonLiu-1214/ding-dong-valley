import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const out = new URL("../output/playwright/family/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1140, height: 820 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  const map = async (id) => {
    await p.locator("#map").click();
    await p
      .locator('#sheetbody [data-place="' + id + '"]')
      .last()
      .click();
  };
  const act = (name) => p.getByRole("button", { name, exact: true }).click();
  const shot = async (name) => {
    await p.waitForTimeout(300);
    await p.screenshot({
      path: new URL(name + ".jpg", out).pathname,
      quality: 92,
      style:
        "header,footer,#location,#pad,#message,#controls{visibility:hidden!important}",
    });
  };
  for (const [id, action] of [
    ["motor", "坐到爸爸后座"],
    ["bicycle", "坐进自行车拖车"],
  ]) {
    if (id === "motor") {
      await map("castle");
      await p.keyboard.down("d");
      try {
        await p
          .getByRole("button", { name: action, exact: true })
          .waitFor({ timeout: 12000 });
      } finally {
        await p.keyboard.up("d");
      }
    } else await map(id);
    await act(action);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).outing.speed > 1.8,
    );
    const a = await state();
    assert.equal(a.outing.id, id);
    await shot(id);
    await act("乘客视角");
    await shot(id + "-seat");
    await act("跟拍视角");
    const b = await state();
    assert.ok(
      Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]) >
        0.3,
    );
    if (id === "bicycle") {
      assert.ok(b.outing.crank > a.outing.crank);
      assert.ok(b.outing.hitchGap < 0.02);
    }
    if (id === "bicycle")
      assert.ok(
        Math.hypot(
          b.outing.bike[0] - b.outing.trailer[0],
          b.outing.bike[2] - b.outing.trailer[2],
        ) > 1.45,
      );
    await act("沿路停车");
    await act("下车走走");
    assert.equal((await state()).outing.id, null);
    await act(action);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).outing.speed > 0.7,
    );
  }
  await map("rowboat");
  await act("登船划桨");
  const a = await state();
  await p.keyboard.down("w");
  await p.waitForFunction(
    (q) => JSON.parse(render_game_to_text()).outing.boat[0] > q + 1,
    a.outing.boat[0],
  );
  await p.keyboard.up("w");
  await p.keyboard.down("d");
  await p.waitForFunction(
    (start) =>
      Math.abs(JSON.parse(render_game_to_text()).outing.boatHeading - start) >
      0.17,
    a.outing.boatHeading,
  );
  await p.keyboard.up("d");
  await shot("rowboat");
  await act("划回码头");
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).outing.id === null,
  );
  await p.getByRole("button", { name: "登船划桨" }).waitFor();
  await p.close();
  const mobile = await browser.newPage({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await mobile.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await mobile.locator("#map").tap();
  await mobile.locator('[data-place="rowboat"]').tap();
  await mobile.getByRole("button", { name: "登船划桨" }).tap();
  const session = await mobile.context().newCDPSession(mobile);
  const pad = await mobile.locator('#pad [data-dir="up"]').boundingBox();
  assert.ok(pad);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 }],
  });
  await mobile.waitForFunction(
    () => JSON.parse(render_game_to_text()).outing.boat[0] > 16.55,
  );
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await mobile.getByRole("button", { name: "划回码头" }).tap();
  await mobile.getByRole("button", { name: "登船划桨" }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Verified both family rides, passenger cameras, trailer articulation, stopping, reboarding, keyboard and touch paddling, and returning to the dock.",
  );
} finally {
  await browser.close();
}
