import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/water-reflections/", import.meta.url);
await mkdir(out, { recursive: true });
const p = await br.newPage({
    viewport: { width: 860, height: 580 },
    hasTouch: sf,
  }),
  errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error" && /shader|GL_INVALID/i.test(m.text()))
    errors.push(m.text());
});
await p.addInitScript(() => {
  window.__THREE_DEVTOOLS__ = new EventTarget();
  __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
    if (!r?.isWebGLRenderer) return;
    const draw = r.render.bind(r);
    r.render = (s, c) => {
      draw(s, c);
      const shader = s.children[0]?.material,
        water = shader?.uniforms?.waterOn;
      if (!window.waterCheck || !water || !water.value) return;
      const finish = window.waterCheck;
      window.waterCheck = null;
      const gl = r.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      const pixels = () => {
        let bytes = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        return bytes;
      };
      const reflected = pixels();
      water.value = 0;
      draw(s, c);
      const plain = pixels();
      water.value = 1;
      const original = shader.fragmentShader;
      shader.fragmentShader = original.replace(
        "if(waterOn>.5 && waterPixel(surfaceSample.a))color=reflectSurface(color,point);",
        "gl_FragColor=vec4(vec3(waterPixel(surfaceSample.a)?1.:0.),1.);return;",
      );
      shader.needsUpdate = true;
      draw(s, c);
      const mark = pixels();
      shader.fragmentShader = original;
      shader.needsUpdate = true;
      draw(s, c);
      let changed = 0,
        waterPixels = 0,
        leaks = 0,
        peak = 0,
        strong = 0;
      for (let i = 0; i < reflected.length; i += 4) {
        const on = mark[i] > 128;
        if (on) waterPixels++;
        const d =
          Math.abs(reflected[i] - plain[i]) +
          Math.abs(reflected[i + 1] - plain[i + 1]) +
          Math.abs(reflected[i + 2] - plain[i + 2]);
        peak = Math.max(peak, d);
        if (d > 5) {
          changed++;
          if (!on) leaks++;
        }
        if (d > 40) strong++;
      }
      finish({ changed, waterPixels, leaks, peak, strong, total: w * h });
    };
  });
});
const button = (n) => p.getByRole("button", { name: n, exact: true }),
  press = (l) => (sf ? l.tap() : l.click());
async function sample(id) {
  await p.waitForTimeout(300);
  let sample = await p.evaluate(
    () => new Promise((done) => (window.waterCheck = done)),
  );
  const name = (sf ? "webkit-" : "chrome-") + id;
  await p.screenshot({ path: new URL(name + ".jpg", out).pathname });
  console.log(name, sample);
  assert.equal(sample.leaks, 0);
  assert.ok(
    sample.waterPixels > 150 && sample.changed > 35 && sample.peak > 19,
    JSON.stringify(sample),
  );
}
try {
  await p.goto(process.env.PARK_URL || "http://localhost:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await press(p.locator("#time"));
  await press(p.locator('[data-time="autumn"]'));
  await press(p.locator("#playmenu"));
  await press(p.locator('[data-voyage="cruise"]'));
  await button("鸣笛")
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  await sample("river");
  await press(p.locator("#playmenu"));
  await press(p.locator('[data-station="harbourpilot"]'));
  await button("坐进驾驶台").waitFor();
  await sample("harbour");
  await press(p.locator("#time"));
  await press(p.locator('[data-time="dawn"]'));
  await sample("harbour-dawn");
  assert.deepEqual(errors, []);
} finally {
  await br.close();
}
