import { islands, shoreHeight } from "../src/rebuilt/coastal-terrain.js";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const out = new URL("../output/playwright/coastal-seasons/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit";
const browser = await (safari ? webkit : chromium).launch(
  safari
    ? {}
    : {
        channel: "chrome",
        args: ["--use-angle=metal"],
      },
);
const page = await browser.newPage({ viewport: { width: 900, height: 630 } });
try {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /Shader|THREE|WebGL/.test(m.text()))
      errors.push(m.text());
  });
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const draw = r.render.bind(r);
      r.render = (s, c) => {
        if (s.isScene && s.fog && c.isPerspectiveCamera) {
          window.observedBay = s;
          window.checkFloatingLeaf = () => {
            const leaf = s.getObjectByName("枫梢到海面的漂叶"),
              sea = s.children.find((o) => o.material?.uniforms?.rain);
            const target = r.getRenderTarget(),
              g = leaf.geometry.attributes,
              t = sea.material.uniforms.time.value;
            let i = 0,
              p = 0;
            for (; i < g.drift.count; i++) {
              p = (g.drift.getX(i) + t * 0.032 * g.drift.getY(i)) % 1;
              if (p > 0.44 && p < 0.68) break;
            }
            if (i === g.drift.count) throw Error("no leaf on water");
            const f = (p - 0.31) / 0.69,
              a = g.drift.getW(i),
              across = Math.sin(f * 5 + a) * f * 2.8;
            const x =
              g.shoreAt.getX(i) + Math.cos(a) * f * 15 - Math.sin(a) * across;
            const z =
              g.shoreAt.getY(i) + Math.sin(a) * f * 15 + Math.cos(a) * across;
            const eye = c.clone();
            eye.position.set(x + 1.6, 1.7, z + 2);
            eye.lookAt(x, 0.075, z);
            eye.updateMatrixWorld();
            const gl = r.getContext(),
              w = gl.drawingBufferWidth,
              h = gl.drawingBufferHeight;
            const sample = () => {
              const bytes = new Uint8Array(w * h * 4);
              gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
              return bytes;
            };
            r.setRenderTarget(null);
            let changed = 0,
              image;
            try {
              leaf.visible = false;
              draw(s, eye);
              const without = sample();
              leaf.visible = true;
              draw(s, eye);
              const withLeaves = sample();
              for (let j = 0; j < without.length; j += 4)
                if (
                  Math.abs(without[j] - withLeaves[j]) +
                    Math.abs(without[j + 1] - withLeaves[j + 1]) +
                    Math.abs(without[j + 2] - withLeaves[j + 2]) >
                  24
                )
                  changed++;
              image = r.domElement.toDataURL("image/jpeg", 0.88);
            } finally {
              leaf.visible = true;
              r.setRenderTarget(target);
            }
            return { changed, image, count: g.drift.count };
          };
        }
        return draw(s, c);
      };
    });
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const inspect = () =>
    page.evaluate(() => {
      const foliage = [],
        particles = [],
        water = [];
      let drift = 0;
      let fogBanks = 0,
        lamps = 0,
        branches = 0,
        snowyBranches = 0,
        leafCover = 0;
      const wallBases = [null, null, null],
        paints = [0xc07b62, 0xe2bc86, 0x82a8a0];
      observedBay.traverseVisible((o) => {
        if (o.name === "枫梢到海面的漂叶") {
          const g = o.geometry;
          drift = g.instanceCount;
          if (
            g.attributes.shoreAt.count !== drift ||
            g.attributes.branchAt.count !== drift
          )
            throw Error("missing maple sources");
        }
        if (o.name === "海岛树干与分枝") branches += o.count;
        if (o.name === "近岸枝上积雪" && o.material.visible)
          snowyBranches += o.count;
        if (o.name === "近岸枫梢" && o.material.visible) leafCover += o.count;
        if (o.material?.name === "渔村的窗灯")
          lamps = o.material.emissiveIntensity;
        if (o.isMesh && !o.isInstancedMesh && o.material?.color) {
          const i = paints.indexOf(o.material.color.getHex());
          if (i >= 0) {
            const a = o.geometry.attributes.position;
            let base = Infinity;
            for (let j = 0; j < a.count; j++) base = Math.min(base, a.getY(j));
            wallBases[i] = base;
          }
        }
        if (o.isInstancedMesh) foliage.push(o.material.color.getHex());
        if (o.name.startsWith("飘落天气"))
          particles.push([o.name, o.geometry.instanceCount]);
        if (o.isMesh && o.material.uniforms?.rain)
          water.push(o.material.uniforms.rain.value);
        if (o.name === "清晨海雾") fogBanks += o.geometry.instanceCount;
      });
      return {
        foliage,
        particles,
        water,
        fogBanks,
        drift,
        lamps,
        branches,
        snowyBranches,
        leafCover,
        wallBases,
        fog: observedBay.fog.density,
      };
    });
  const choose = async (k) => {
    await page.locator("#time").click();
    await page.locator('[data-time="' + k + '"]').click();
    await page.waitForTimeout(220);
  };
  const snap = (n) =>
    page.screenshot({
      path: new URL((safari ? "webkit-" : "") + n + ".jpg", out).pathname,
      quality: 92,
    });
  for (const id of ["whalewatch", "seaplane"]) {
    await page.locator("#playmenu").click();
    await page.locator('[data-station="' + id + '"]').click();
    await page
      .getByRole("button", {
        name: id === "whalewatch" ? "开船出港" : "开始滑跑",
        exact: true,
      })
      .waitFor();
    await choose("day");
    const day = await inspect();
    assert.ok(day.foliage.length >= 6);
    assert.ok(
      day.leafCover > 80 && day.branches > 350 && day.snowyBranches === 0,
    );
    for (const [i, base] of day.wallBases.entries()) {
      const x = -38 + i * 3.64,
        z = 44.2 + Math.sin(i) * 0.62;
      const hill = Math.max(
        ...[-1.36, 0, 1.36].flatMap((dx) =>
          [-1, 0, 1].map((dz) => shoreHeight(islands[8], x + dx, z + dz)),
        ),
      );
      assert.ok(
        base - hill > 0.09 && base - hill < 0.38,
        JSON.stringify({ base, hill }),
      );
    }
    assert.deepEqual(day.particles, []);
    assert.deepEqual(day.water, [0]);
    await snap(id + "-day");
    await choose("autumn");
    const autumn = await inspect();
    assert.notDeepEqual(autumn.foliage, day.foliage);
    assert.ok(autumn.drift > 66 && day.drift === 0);
    await snap(id + "-autumn");
    if (id === "seaplane") {
      const close = await page.evaluate(() => checkFloatingLeaf());
      assert.ok(close.changed > 50, String(close.changed));
      await writeFile(
        new URL((safari ? "webkit-" : "") + "floating-maple.jpg", out),
        Buffer.from(close.image.split(",")[1], "base64"),
      );
      console.log(
        close.count +
          " source-anchored leaves in one draw; " +
          close.changed +
          " visible leaf pixels above the water",
      );
    }
    await choose("snow");
    const snow = await inspect();
    assert.equal(snow.drift, 0);
    assert.deepEqual(snow.particles, [["飘落天气 · snow", 720]]);
    assert.notDeepEqual(snow.foliage, autumn.foliage);
    assert.ok(snow.snowyBranches > 70 && snow.leafCover === 0);
    await snap(id + "-snow");
    await choose("rain");
    const rain = await inspect();
    assert.deepEqual(rain.particles, [["飘落天气 · rain", 720]]);
    assert.deepEqual(rain.water, [1]);
    await snap(id + "-rain");
    await choose("dawn");
    const dawn = await inspect();
    assert.ok(dawn.fogBanks >= 5 && dawn.fog > day.fog);
    assert.deepEqual(dawn.particles, []);
    await snap(id + "-dawn");
    await choose("meteors");
    assert.ok((await inspect()).lamps > day.lamps + 1);
    await choose("day");
    const restored = await inspect();
    assert.deepEqual(restored, day);
    await page.getByRole("button", { name: "继续游园", exact: true }).click();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Two sea outings changed live across five skies, GPU snow and rain, surface ripples, maple canopies, morning sea fog and restoration passed.",
  );
} finally {
  await browser.close();
}
