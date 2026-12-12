import assert from "node:assert/strict";
import { chromium } from "playwright";
import { makeRenderQuality } from "../src/render-quality.js";
globalThis.devicePixelRatio = 2;
globalThis.innerWidth = 800;
globalThis.innerHeight = 600;
let ratio = 1.55,
  now = 0,
  samples = 0;
const renderer = {
  getContext: () => ({ getExtension: () => null }),
  domElement: new EventTarget(),
  setDrawingBufferSize: (w, h, r) => {
    ratio = r;
  },
  getPixelRatio: () => ratio,
};
const quality = makeRenderQuality(renderer, {
  samples: (n) => {
    samples = n;
  },
  resize() {},
});
function observe(frames, interval, cpu) {
  for (let i = 0; i < frames; i++) {
    now += interval;
    quality.prepare(false);
    quality.observe(interval, cpu, now);
  }
}
observe(250, 33.33, 3);
assert.equal(quality.read().tier, 0);
observe(250, 37, 21);
assert.equal(quality.read().tier, 2);
assert.equal(samples, 2);
quality.prepare(true);
assert.equal(ratio, 1.55);
assert.equal(samples, 0);
quality.prepare(false);
assert.ok(ratio < 1.1);
assert.equal(samples, 2);
observe(1800, 16.66, 4);
assert.equal(quality.read().tier, 0);
assert.equal(samples, 0);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 920, height: 660 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await page.locator("#playmenu").click();
  await page.locator('[data-outing="motor"]').click();
  for (const viewport of [
    { width: 390, height: 780 },
    { width: 1000, height: 640 },
  ]) {
    await page.setViewportSize(viewport);
    await page.waitForTimeout(350);
    const canvas = await page.locator("#park canvas").evaluate((c) => {
      const b = c.getBoundingClientRect();
      return {
        width: b.width,
        height: b.height,
        bw: c.width,
        bh: c.height,
        view: JSON.parse(render_game_to_text()),
      };
    });
    assert.equal(canvas.width, viewport.width);
    assert.equal(canvas.height, viewport.height);
    assert.ok(
      Math.abs(canvas.bw / viewport.width - canvas.view.renderQuality.ratio) <
        0.005,
    );
    const { position, aim } = canvas.view.camera;
    const a =
      Math.atan2(position[0] - aim[0], position[2] - aim[2]) -
      canvas.view.outing.motorHeading;
    assert.ok(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.02);
  }
  await page.keyboard.press("p");
  await page.locator(".photo-mat canvas").waitFor();
  assert.equal(
    await page.locator(".photo-mat canvas").evaluate((c) => c.width),
    1550,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Sustained pressure, capped displays, recovery, full-quality photos, both viewport orientations and motorcycle framing passed.",
  );
} finally {
  await browser.close();
}
