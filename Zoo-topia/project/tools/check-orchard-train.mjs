import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/orchard-train/", import.meta.url);
await mkdir(out, { recursive: true });
async function drive(touch) {
  const c = await browser.newContext({
    viewport: touch
      ? { width: 390, height: 780 }
      : { width: 1024, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const p = await c.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text());
  });
  const press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const state = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).orchardTrain);
  const waitStage = (s) =>
    p.waitForFunction(
      (s) => JSON.parse(render_game_to_text()).orchardTrain?.stage === s,
      s,
      { timeout: 60000 },
    );
  const menu = async (id) => {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="' + id + '"]'));
  };
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-" + n + ".jpg",
        out,
      ).pathname,
      quality: 93,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  // Distinct valid route that bends in the very first column.
  const alternate = [0, 0, 0, 0, 4, 1, 1, 1, 6, 0, 0, 0];
  try {
    if (touch)
      await c.addInitScript(
        (c) =>
          localStorage.setItem("zoo-topia.wood-rail.v1", JSON.stringify(c)),
        alternate,
      );
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (touch) {
      await menu("woodrail");
      await press(btn("坐我的小火车"));
    } else await menu("orchardtrain");
    await waitStage("red");
    assert.equal((await state()).authored, touch);
    await shot("platform");
    await press(btn("开往果园"));
    await press(btn("换车速"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).orchardTrain.distance > 4,
    );
    await press(btn("慢慢停车"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).orchardTrain.speed === 0,
    );
    const stopped = await state();
    await p.waitForTimeout(280);
    assert.equal((await state()).distance, stopped.distance);
    await press(btn("继续开车"));
    await press(btn("换车速"));
    await p.waitForFunction(() => {
      const t = JSON.parse(render_game_to_text()).orchardTrain;
      return Math.abs(t.cars[0].heading - t.cars[1].heading) > 0.2;
    });
    const turn = await state();
    assert.ok(turn.cars.every((c) => c.at.every(Number.isFinite)));
    await shot("curve", true);
    await press(btn("到车窗看看"));
    await shot("cab");
    assert.ok((await state()).cockpit);
    await press(btn("看整列火车"));
    await waitStage("orchard");
    assert.ok(await btn("送回红站").isDisabled());
    await press(btn("一篮梨"));
    await press(btn("一篮梨"));
    await press(btn("取回一篮"));
    await press(btn("一篮苹果"));
    await press(btn("一篮苹果"));
    assert.deepEqual((await state()).cargo, [1, 0, 0]);
    assert.equal((await state()).baskets, 3);
    await shot("cargo");
    await press(btn("送回红站"));
    await press(btn("换车速"));
    assert.equal((await state()).direction, -1);
    await press(btn("到车窗看看"));
    await shot("return");
    await press(btn("看整列火车"));
    await waitStage("unload");
    await press(btn("交付水果"));
    await waitStage("delivered");
    assert.equal((await state()).baskets, 0);
    assert.equal((await state()).unloaded, 3);
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "orchardtrain",
        ),
      ),
    );
    await press(btn("拍送货合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.orchard-train-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("回到搭轨桌"));
    await btn("试着发车").waitFor();
    const board = await p.evaluate(
      () => JSON.parse(render_game_to_text()).railway,
    );
    if (touch) assert.deepEqual(board.cells, alternate);
    else {
      assert.equal(board.connected, false);
      for (let i = 0; i < 5 && !(await btn("坐我的小火车").isVisible()); i++)
        await press(btn("帮我接"));
      await press(btn("坐我的小火车"));
      await waitStage("red");
      assert.ok((await state()).authored);
    }
    assert.deepEqual(errors, []);
    console.log(
      touch ? "Touch" : "Desktop",
      touch ? "authored first-column turn" : "sample and newly built route",
      turn.distance.toFixed(2),
      "m at curve; delivered, stamped, photographed.",
    );
  } finally {
    await c.close();
  }
}
try {
  if (!safari) await drive(false);
  await drive(true);
} finally {
  await browser.close();
}
