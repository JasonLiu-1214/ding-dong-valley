import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { Vector3 } from "three";
import { meteorField, meteorRadiant } from "../src/rebuilt/meteor-field.js";
const f = meteorField(),
  a = new Vector3(),
  b = new Vector3();
let skySamples = 0;
for (let i = 0; i < 1200; i++) {
  f.update(i / 41);
  f.heads.forEach((h, k) => {
    if (!h.w) return;
    a.set(h.x, h.y, h.z);
    const tail = f.tails[k];
    b.set(tail.x, tail.y, tail.z);
    assert.ok(a.dot(meteorRadiant) <= b.dot(meteorRadiant) + 1e-7);
    assert.ok(Math.abs(a.cross(b).normalize().dot(meteorRadiant)) < 0.00001);
    skySamples++;
  });
}
assert.ok(skySamples > 500);
const safari = process.env.PARK_ENGINE === "webkit",
  br = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/meteor-night/", import.meta.url);
await mkdir(out, { recursive: true });
async function look(phone) {
  const ctx = await br.newContext({
      viewport: phone
        ? { width: 390, height: 810 }
        : { width: 1040, height: 690 },
      hasTouch: phone,
      isMobile: phone,
    }),
    p = await ctx.newPage(),
    errors = [],
    label = safari ? "webkit" : phone ? "touch" : "desktop";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && /shader|gl_invalid/i.test(m.text()))
      errors.push(m.text());
  });
  const state = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).meteorWatch),
    press = (l) => (phone ? l.tap() : l.click()),
    btn = (name) => p.getByRole("button", { name, exact: true });
  await p.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      const result = original.apply(this, args);
      if (
        this.globalCompositeOperation === "lighten" &&
        args[0]?.parentElement?.id === "park"
      ) {
        if (!window.firstSky)
          window.firstSky = this.getImageData(
            0,
            0,
            this.canvas.width,
            this.canvas.height,
          );
        window.meteorPlate = this;
      }
      return result;
    };
    window.plateDelta = () => {
      const c = window.meteorPlate,
        first = window.firstSky.data,
        now = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
      let changed = 0,
        peak = 0;
      for (let i = 0; i < first.length; i += 4) {
        const d =
          now[i] +
          now[i + 1] +
          now[i + 2] -
          first[i] -
          first[i + 1] -
          first[i + 2];
        if (d > 105) changed++;
        peak = Math.max(peak, d);
      }
      return { changed, peak, width: c.canvas.width, height: c.canvas.height };
    };
  });
  try {
    await p.goto(process.env.PARK_URL || "http://localhost:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(p.locator("#map"));
    await press(p.locator('[data-place="overlook"]'));
    await press(p.locator("#time"));
    await press(p.locator('[data-time="meteors"]'));
    await press(btn("在山顶看流星"));
    await press(btn("找辐射点"));
    assert.ok((await state()).marked);
    await p.locator("#meteor-radiant").waitFor();
    await press(btn("曝光六秒"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).meteorWatch.frames >= 4,
    );
    await press(p.locator("#journal"));
    const paused = (await state()).frames;
    await p.waitForTimeout(350);
    assert.equal((await state()).frames, paused);
    await press(p.locator("#close"));
    await p.waitForFunction(
      () =>
        localStorage
          .getItem("zoo-topia.meteors-postcard.v1")
          ?.startsWith("data:image/jpeg"),
      null,
      { timeout: 22000 },
    );
    const s = await state();
    assert.ok(!s.exposing && s.frames > 22);
    const delta = await p.evaluate(() => plateDelta());
    assert.ok(delta.changed > 35 && delta.peak > 160, JSON.stringify(delta));
    await p.screenshot({
      path: new URL(label + "-overlook.jpg", out).pathname,
    });
    const jpg = await p.evaluate(
      () => localStorage.getItem("zoo-topia.meteors-postcard.v1").split(",")[1],
    );
    await writeFile(
      new URL(label + "-plate.jpg", out),
      Buffer.from(jpg, "base64"),
    );
    await press(btn("曝光六秒"));
    await press(btn("结束观景"));
    assert.equal(await state(), null);
    assert.ok(!(await p.locator("#meteor-radiant").isVisible()));
    await press(p.locator("#journal"));
    await p.getByAltText("在山顶架起相机，六秒里划过天空的流星轨迹").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      label,
      s.frames,
      "distinct rendered samples",
      delta,
      "radiant arcs, pause, cancel and journal passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const phone of safari ? [true] : [false, true]) await look(phone);
} finally {
  await br.close();
}
