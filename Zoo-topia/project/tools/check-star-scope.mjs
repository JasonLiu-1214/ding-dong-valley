import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
const out = new URL("../output/playwright/star-scope/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const size = touch
    ? { width: 390, height: 780 }
    : { width: 980, height: 680 };
  const page = await browser.newPage({
    viewport: size,
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  const press = (b) => (touch ? b.tap() : b.click());
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const read = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const go = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="stargaze"]'));
  };
  const look = (yaw, pitch) =>
    page.waitForFunction(
      ([y, p]) => {
        const s = JSON.parse(render_game_to_text()).starScope;
        return Math.abs(s.yaw - y) < 0.042 && Math.abs(s.elevation - p) < 0.042;
      },
      [yaw, pitch],
    );
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    const previous = (await read()).time;
    await go();
    assert.equal((await read()).time, "aurora");
    await press(btn("认一认"));
    assert.deepEqual((await read()).starScope.found, []);
    if (touch) {
      await press(btn("带我找"));
      await look(-0.57, 0.4);
      await page.touchscreen.tap(size.width / 2, size.height / 2);
    } else {
      await page.keyboard.down("ArrowLeft");
      await page.waitForFunction(
        () => JSON.parse(render_game_to_text()).starScope.yaw < -0.54,
      );
      await page.keyboard.up("ArrowLeft");
      await page.keyboard.down("ArrowUp");
      await page.waitForFunction(
        () => JSON.parse(render_game_to_text()).starScope.elevation > 0.385,
      );
      await page.keyboard.up("ArrowUp");
      await page.keyboard.press("e");
    }
    assert.deepEqual((await read()).starScope.found, ["dipper"]);
    await press(btn("继续游园"));
    assert.equal((await read()).time, previous);
    await page.reload();
    await ready();
    await go();
    assert.deepEqual((await read()).starScope.found, ["dipper"]);
    await press(btn("带我找"));
    await look(0, 0.63);
    await page.waitForFunction(
      () => Math.abs(JSON.parse(render_game_to_text()).starScope.yaw) < 0.0006,
    );
    // Check the actual five bright points. Tracking the telescope orientation alone
    // cannot catch a tree or arch that obscures the stars.
    const { camera: view } = await read();
    const cam = new PerspectiveCamera(43, size.width / size.height, 0.075, 550);
    const eye = new Vector3(...view.position);
    cam.position.copy(eye);
    cam.lookAt(new Vector3(...view.aim));
    cam.updateMatrixWorld();
    const sin = Math.sin(0.63),
      cos = Math.cos(0.63);
    const pixels = [
      [-0.87, 0.45],
      [-0.43, -0.35],
      [-0.06, 0.18],
      [0.4, -0.42],
      [0.86, 0.33],
    ].map(([x, y]) => {
      const p = eye
        .clone()
        .add(
          new Vector3(
            -11 * x,
            80 * sin + 11 * y * cos,
            80 * cos - 11 * y * sin,
          ),
        )
        .project(cam);
      return [((p.x + 1) * size.width) / 2, ((1 - p.y) * size.height) / 2];
    });
    const shot = (await page.screenshot()).toString("base64");
    const visible = await page.evaluate(
      async ({ pixels, shot }) => {
        const im = new Image();
        im.src = "data:image/png;base64," + shot;
        await im.decode();
        const buf = document.createElement("canvas");
        buf.width = innerWidth;
        buf.height = innerHeight;
        const ctx = buf.getContext("2d");
        ctx.drawImage(im, 0, 0, buf.width, buf.height);
        return pixels.filter(([x, y]) => {
          const { data } = ctx.getImageData(
            Math.round(x) - 6,
            Math.round(y) - 6,
            13,
            13,
          );
          for (let i = 0; i < data.length; i += 4)
            if (Math.min(data[i], data[i + 1], data[i + 2]) > 172) return true;
          return false;
        }).length;
      },
      { pixels, shot },
    );
    assert.equal(visible, 5);
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    if (!touch)
      await page.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await press(btn("认一认"));
    await press(btn("带我找"));
    await look(0.59, 0.43);
    await press(btn("认一认"));
    assert.equal((await read()).starScope.found.length, 3);
    assert.ok(await btn("再玩一次").isVisible());
    await press(btn("继续游园"));
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="stargaze"].earned').count(),
      1,
    );
    await press(page.locator("#close"));
    await go();
    await press(page.locator("#time"));
    await press(page.locator('[data-time="rainbow"]'));
    assert.equal((await read()).starScope, null);
    assert.equal((await read()).time, "rainbow");
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
  console.log(
    "Aurora finder, manual telescope steering, star tapping, assistance, resume, stamp and returning to the previous sky passed.",
  );
} finally {
  await browser.close();
}
