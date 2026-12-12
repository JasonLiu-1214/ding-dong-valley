import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { PerspectiveCamera, Vector3 } from "three";
import { chromium } from "playwright";
import {
  findThrow,
  folds,
  pads,
  predict,
  ground,
  winds,
} from "../src/rebuilt/paper-flight.js";
for (const f of folds)
  for (const [i, pad] of pads.entries()) {
    const w = winds[i],
      shot = findThrow(f, w, pad),
      p = predict(shot.yaw, shot.power, f, w);
    assert.ok(p.landed && Math.hypot(p.x - pad.x, p.z - pad.z) < pad.r * 0.3);
  }
const out = new URL("../output/playwright/paper-glider/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function fly(touch) {
  const size = touch
      ? { width: 390, height: 780 }
      : { width: 980, height: 680 },
    page = await browser.newPage({
      viewport: size,
      hasTouch: touch,
      isMobile: touch,
    });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 650));
  });
  const press = (el) => (touch ? el.tap() : el.click()),
    btn = (name) => page.getByRole("button", { name, exact: true });
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const state = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).paperFlight);
  const stage = (k) =>
    page.waitForFunction(
      (r) => JSON.parse(render_game_to_text()).paperFlight?.stage === r,
      k,
      { timeout: 22000 },
    );
  const shot = (k) =>
    page.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + k + ".jpg", out).pathname,
    });
  async function open() {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="paperglider"]'));
    await stage("ready");
  }
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(page.locator("#time"));
    await press(page.locator('[data-time="day"]'));
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="plane"]'));
      await press(btn("纸飞机试飞场"));
      await stage("ready");
    } else await open();
    const before = await state();
    if (touch) {
      const cdp = await page.context().newCDPSession(page);
      const x = size.width * 0.45,
        y = size.height * 0.54;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + 52, y: y - 62 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await cdp.detach();
    } else {
      await page.keyboard.down("ArrowRight");
      await page.keyboard.down("ArrowUp");
      await page.waitForTimeout(310);
      await page.keyboard.up("ArrowRight");
      await page.keyboard.up("ArrowUp");
    }
    const adjusted = await state();
    assert.ok(
      adjusted.angle > before.angle + 0.05 &&
        adjusted.power > before.power + 0.04,
    );
    await press(btn("放飞纸飞机"));
    await stage("flying");
    await press(btn("收回纸飞机"));
    await stage("ready");
    assert.equal((await state()).visited.length, 0);
    for (let i = 0; i < 3; i++) {
      if (i === 1) {
        await page.reload();
        await ready();
        await open();
        assert.deepEqual((await state()).visited, [0]);
      }
      await press(btn(folds[i].name));
      if (i === 1 && !touch) {
        // Tap the painted center on the real terrain rather than the assist button.
        await page.waitForTimeout(650);
        const camState = await page.evaluate(
          () => JSON.parse(render_game_to_text()).camera,
        );
        const cam = new PerspectiveCamera(
          43,
          size.width / size.height,
          0.075,
          550,
        );
        cam.position.fromArray(camState.position);
        cam.lookAt(new Vector3(...camState.aim));
        cam.updateMatrixWorld();
        const pad = pads[i],
          q = new Vector3(pad.x, ground(pad.x, pad.z) + 0.01, pad.z).project(
            cam,
          );
        const x = (q.x + 1) * size.width * 0.5,
          y = (1 - q.y) * size.height * 0.5;
        assert.equal(
          await page.evaluate(
            ([a, b]) => document.elementFromPoint(a, b)?.tagName,
            [x, y],
          ),
          "CANVAS",
        );
        await page.mouse.click(x, y);
      } else await press(btn("帮我瞄准"));
      if (i === 0) {
        await shot("workbench");
        if (!touch)
          await page.screenshot({
            path: new URL("cover.jpg", out).pathname,
            style: "body > :not(#park){visibility:hidden!important}",
          });
      }
      const launch = await state(),
        expected = predict(launch.angle, launch.power, folds[i], launch.wind);
      await press(btn("放飞纸飞机"));
      await stage("flying");
      if (i === 1) {
        await page.waitForTimeout(1600);
        await shot("flight");
      }
      await stage("landed");
      const landed = await state();
      assert.equal(
        landed.landing,
        i,
        JSON.stringify([i, expected, launch, landed]),
      );
      assert.ok(
        Math.abs(landed.meters - Math.hypot(expected.x, expected.z)) < 0.02,
      );
      if (i === 2) {
        await page.waitForTimeout(720);
        await shot("landing");
        await press(btn("拍试飞照"));
        await page.waitForFunction(() =>
          localStorage
            .getItem("zoo-topia.paper-flight-postcard.v1")
            ?.startsWith("data:image/jpeg"),
        );
      } else await press(btn("回试飞台"));
    }
    await press(btn("继续游园"));
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="paperglider"].earned').count(),
      1,
    );
    assert.ok(await page.getByAltText("停在草地上的折纸飞机").isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([fly(false), fly(true)]);
  console.log(
    "Three folds and three winds, manual launch adjustment, terrain picking, recall, saved landings, replay, photo and passport passed.",
  );
} finally {
  await browser.close();
}
