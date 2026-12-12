import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { flowerSite, flowerYaw } from "../src/rebuilt/flower-cart.js";
import { groundY } from "../src/rebuilt/garden-terrain.js";
const out = new URL("../output/playwright/flower-cart/", import.meta.url);
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function visit(touch) {
  const viewport = touch
    ? { width: 390, height: 780 }
    : { width: 980, height: 680 };
  const p = await b.newPage({ viewport, hasTouch: touch, isMobile: touch });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 450));
  });
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const press = (el) => (touch ? el.tap() : el.click());
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  async function start() {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="flowercart"]'));
    await p.waitForFunction(() => JSON.parse(render_game_to_text()).flowerCart);
  }
  async function pick(i) {
    await p.waitForFunction(([x, z]) => {
      const a = JSON.parse(render_game_to_text()).camera.aim;
      return Math.abs(a[0] - x) + Math.abs(a[2] - z) < 0.02;
    }, flowerSite);
    const s = await read(),
      cam = new PerspectiveCamera(
        43,
        viewport.width / viewport.height,
        0.075,
        550,
      );
    cam.position.fromArray(s.camera.position);
    cam.lookAt(new Vector3(...s.camera.aim));
    cam.updateMatrixWorld();
    const localX = ((i % 3) - 1) * 0.68,
      localZ = (Math.floor(i / 3) - 0.5) * 0.7;
    const center = new Vector3(
      flowerSite[0] +
        Math.cos(flowerYaw) * localX +
        Math.sin(flowerYaw) * localZ,
      groundY(...flowerSite) + 0.9,
      flowerSite[1] -
        Math.sin(flowerYaw) * localX +
        Math.cos(flowerYaw) * localZ,
    ).project(cam);
    const x = ((center.x + 1) * viewport.width) / 2,
      y = ((1 - center.y) * viewport.height) / 2;
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
    assert.equal(
      (await read()).flowerCart.selected,
      i,
      "target " +
        i +
        " " +
        JSON.stringify(
          await p.evaluate(
            ([x, y]) => [
              x,
              y,
              document.elementFromPoint(x, y)?.outerHTML.slice(0, 100),
            ],
            [x, y],
          ),
        ),
    );
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(p.locator("#time"));
    await press(p.locator('[data-time="spring"]'));
    await p.waitForTimeout(370);
    await press(p.locator("#map"));
    await press(p.locator('[data-place="bridge"]'));
    await p.screenshot({
      path: new URL(touch ? "lane-touch.jpg" : "lane.jpg", out).pathname,
    });
    if (touch) {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="flowercart"]'));
      await press(btn("种一车花"));
    } else await start();
    assert.ok(await btn("拍花车照").isDisabled());
    await press(btn("种向日葵"));
    await press(btn("给向日葵浇水"));
    await p.waitForTimeout(300);
    await p.screenshot({
      path: new URL(touch ? "water-touch.jpg" : "water.jpg", out).pathname,
    });
    await press(btn("撤一步"));
    assert.equal((await read()).flowerCart.beds[0], 1);
    await press(btn("给向日葵浇水"));
    if (touch) await pick(1);
    else await p.keyboard.press("ArrowRight");
    await press(btn("郁金香"));
    await press(btn("种郁金香"));
    await press(btn("给郁金香浇水"));
    await p.reload();
    await ready();
    await start();
    assert.deepEqual((await read()).flowerCart.beds, [4, 5, 0, 0, 0, 0]);
    await pick(5);
    await press(btn("铃兰"));
    await press(btn("种铃兰"));
    await press(btn("给铃兰浇水"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).flowerCart?.growing === null,
    );
    await press(btn("向日葵"));
    await press(btn("换种向日葵"));
    await press(btn("撤一步"));
    assert.equal((await read()).flowerCart.beds[5], 6);
    await pick(4);
    await press(btn("铃兰"));
    await press(btn("种铃兰"));
    await press(btn("给铃兰浇水"));
    await pick(3);
    await press(btn("郁金香"));
    await press(btn("种郁金香"));
    await press(btn("给郁金香浇水"));
    await pick(2);
    await press(btn("向日葵"));
    await press(btn("种向日葵"));
    await press(btn("给向日葵浇水"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).flowerCart?.growing === null,
    );
    await p.screenshot({
      path: new URL(touch ? "garden-touch.jpg" : "garden.jpg", out).pathname,
    });
    if (!touch)
      await p.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await press(btn("拍花车照"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.flower-cart-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("继续游园"));
    await press(p.locator("#journal"));
    assert.equal(
      await p.locator('[data-stamp="flowercart"].earned').count(),
      1,
    );
    assert.ok(await p.getByAltText("亲手种植的六盆小花").isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await visit(false);
  await visit(true);
  console.log(
    "Spring blossoms, six pots, all three flowers, touch picking, watering, replanting, undo, reload, postcard and stamp passed.",
  );
} finally {
  await b.close();
}
