import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/morning-mist/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  const page = await browser.newPage({
      viewport: safari
        ? { width: 390, height: 800 }
        : { width: 960, height: 660 },
      isMobile: safari,
      hasTouch: safari,
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/Shader Error|VALIDATE_STATUS|GL_INVALID/.test(m.text()))
      errors.push(m.text());
  });
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const original = r.render.bind(r);
      r.render = (s, c) => {
        const requested = window.testMist,
          mesh = s.isScene && s.getObjectByName("清晨溪雾");
        if (!requested || !s.fog || !c.isPerspectiveCamera)
          return original(s, c);
        window.testMist = null;
        if (!mesh?.visible) {
          original(s, c);
          requested(null);
          return;
        }
        const gl = r.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        const before = new Uint8Array(w * h * 4),
          after = new Uint8Array(w * h * 4);
        const previous = r.getRenderTarget();
        r.setRenderTarget(null);
        mesh.visible = false;
        original(s, c);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, before);
        let draws = 0;
        const hook = mesh.onBeforeRender;
        mesh.onBeforeRender = () => {
          draws++;
        };
        mesh.visible = true;
        original(s, c);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, after);
        mesh.onBeforeRender = hook;
        r.setRenderTarget(previous);
        original(s, c);
        let count = 0,
          max = 0;
        for (let i = 0; i < before.length; i += 16) {
          let d = 0;
          for (let j = 0; j < 3; j++)
            d += Math.abs(before[i + j] - after[i + j]);
          if (d >= 6) count++;
          max = Math.max(max, d);
        }
        requested({
          banks: mesh.geometry.instanceCount,
          draws,
          changed: count / (before.length / 16),
          max,
          strength: mesh.material.uniforms.amount.value,
          clock: mesh.material.uniforms.clock.value,
        });
      };
    });
  });
  const go = async (l) => (safari ? l.tap() : l.click());
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await go(page.locator("#map"));
  await go(page.locator('[data-place="bridge"]'));
  const weather = async (k) => {
    await go(page.locator("#time"));
    await go(page.locator('[data-time="' + k + '"]'));
    await page.waitForTimeout(400);
  };
  const sample = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          window.testMist = resolve;
        }),
    );
  await weather("dawn");
  const a = await sample();
  assert.ok(
    a &&
      a.banks === 29 &&
      a.draws === 1 &&
      a.changed > 0.001 &&
      a.strength === 1,
    JSON.stringify(a),
  );
  await page.screenshot({
    path: new URL((safari ? "webkit" : "chrome") + "-bridge.jpg", out).pathname,
  });
  const b = await sample();
  assert.ok(b.clock > a.clock);
  await weather("day");
  assert.equal(await sample(), null);
  await weather("dawn");
  assert.ok((await sample()).changed > 0.001);
  assert.deepEqual(errors, []);
  console.log(safari ? "WebKit" : "Chrome", a);
} finally {
  await browser.close();
}
