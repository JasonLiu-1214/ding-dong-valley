import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { PerspectiveCamera, Vector3 } from "three";
import { chromium } from "playwright";
import {
  createLock,
  lockLevels,
  lockTick,
  toggleGate,
  turnValve,
  sailLock,
  lockNext,
} from "../src/rebuilt/lock-operation.js";
for (const dir of [0, 1]) {
  const s = createLock(dir);
  assert.ok(toggleGate(s, 1 - dir));
  assert.ok(sailLock(s));
  for (let i = 0; i < 1400 && s.stage !== "arrived"; i++) {
    if (i % 12 === 0) lockNext(s);
    lockTick(s, 1 / 60);
    assert.ok(!(s.gate[0] > 0 && s.gate[1] > 0));
    if (s.valve >= 0) assert.deepEqual(s.gate, [0, 0]);
  }
  assert.equal(s.stage, "arrived");
  assert.equal(s.level, lockLevels[1 - dir]);
}
const output = new URL("../output/playwright/canal-lock/", import.meta.url);
await mkdir(output, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function passage(touch) {
  const size = touch
      ? { width: 390, height: 780 }
      : { width: 980, height: 680 },
    p = await b.newPage({ viewport: size, hasTouch: touch, isMobile: touch });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  const press = (el) => (touch ? el.tap() : el.click()),
    btn = (name) => p.getByRole("button", { name, exact: true });
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const read = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).canalLock);
  const stage = (name) =>
    p.waitForFunction(
      (n) => JSON.parse(render_game_to_text()).canalLock?.stage === n,
      name,
      { timeout: 10000 },
    );
  const gate = (which, value) =>
    p.waitForFunction(
      ([i, v]) => JSON.parse(render_game_to_text()).canalLock.gate[i] === v,
      [which, value],
    );
  const capture = (k, pure = false) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + k + ".jpg", output)
        .pathname,
      quality: 94,
      style: pure ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(p.locator("#time"));
    await press(p.locator('[data-time="day"]'));
    await press(p.locator("#map"));
    await press(p.locator('[data-place="locktable"]'));
    await p.waitForTimeout(400);
    await capture("model");
    await press(btn("游轮过船闸"));
    await stage("outside");
    await p.waitForTimeout(650);
    await capture("approach");
    await press(btn("上游闸门"));
    assert.equal((await read()).target[1], 0);
    if (touch) await press(btn("下游闸门"));
    else {
      const q = await p.evaluate(
          () => JSON.parse(render_game_to_text()).camera,
        ),
        cam = new PerspectiveCamera(43, size.width / size.height, 0.075, 550);
      cam.position.fromArray(q.position);
      cam.lookAt(new Vector3(...q.aim));
      cam.updateMatrixWorld();
      const h = new Vector3(...(await read()).spots[0]).project(cam),
        x = ((h.x + 1) * size.width) / 2,
        y = ((1 - h.y) * size.height) / 2;
      assert.equal(
        await p.evaluate(
          ([a, b]) => document.elementFromPoint(a, b)?.tagName,
          [x, y],
        ),
        "CANVAS",
      );
      await p.mouse.click(x, y);
    }
    await gate(0, 1);
    await press(btn("开船进闸"));
    await stage("entering");
    await press(btn("下游闸门"));
    assert.equal((await read()).target[0], 1);
    await stage("inside");
    await press(btn("注水阀"));
    assert.equal((await read()).valve, -1);
    await press(btn("下游闸门"));
    await gate(0, 0);
    await press(btn("注水阀"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).canalLock.level > 0.54,
    );
    await press(btn("注水阀"));
    const held = (await read()).level;
    await p.waitForTimeout(320);
    assert.equal((await read()).level, held);
    assert.ok(held > 0.5 && held < 1.55);
    assert.ok(Math.abs((await read()).boatY - held) < 0.02);
    await capture("waterline");
    if (!touch) await capture("cover", true);
    const shoreCamera = await p.evaluate(
      () => JSON.parse(render_game_to_text()).camera.position,
    );
    await press(btn("上船看看"));
    assert.ok((await read()).aboard);
    await p.waitForTimeout(950);
    const eye = await p.evaluate(
      () => JSON.parse(render_game_to_text()).camera.position,
    );
    assert.ok(Math.hypot(...eye.map((v, i) => v - shoreCamera[i])) > 4);
    await capture("deck");
    await press(btn("回到岸边"));
    await press(btn("注水阀"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).canalLock.level === 1.6,
    );
    await press(btn("上游闸门"));
    await gate(1, 1);
    await press(btn("开船出闸"));
    await stage("arrived");
    assert.deepEqual((await read()).book, [0]);
    await capture("upper");
    await press(btn("拍船闸合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.canal-lock-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    if (touch) {
      await press(btn("返航"));
    } else {
      await p.reload();
      await ready();
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="canallock"]'));
      await stage("outside");
      assert.deepEqual((await read()).book, [0]);
    }
    assert.equal((await read()).from, 1);
    for (let i = 0; i < 70; i++) {
      if ((await read()).stage === "arrived") break;
      await press(btn("帮我一步"));
      await p.waitForTimeout(200);
    }
    await stage("arrived");
    assert.equal((await read()).level, 0.12);
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "canallock",
        ),
      ),
    );
    await press(btn("继续游园"));
    assert.equal(await read(), null);
    assert.ok(await btn("游轮过船闸").isEnabled());
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await passage(false);
  await passage(true);
  console.log(
    "Both lock directions, gate interlocks, chamber and boat levels, physical picking, passenger view, assisted operation, album and saved stamp passed.",
  );
} finally {
  await b.close();
}
