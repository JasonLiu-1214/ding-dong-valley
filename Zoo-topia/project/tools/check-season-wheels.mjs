import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const sf = process.env.PARK_ENGINE === "webkit",
  b = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/season-wheels/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  const p = await b.newPage({
      viewport: sf ? { width: 390, height: 800 } : { width: 980, height: 680 },
      hasTouch: sf,
      isMobile: sf,
    }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/Shader Error|GL_INVALID|VALIDATE_STATUS/.test(m.text()))
      errors.push(m.text());
  });
  await p.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const original = r.render.bind(r);
      let scene, camera;
      r.render = (s, c) => {
        if (s.isScene && c.isPerspectiveCamera && s.fog) {
          scene = s;
          camera = c;
        }
        return original(s, c);
      };
      window.wheelInspection = () => {
        const m = scene.getObjectByName("雪路轮印"),
          g = m.geometry,
          n = g.instanceCount,
          end = g.getAttribute("ends"),
          meta = g.getAttribute("heightAndTime"),
          kind = g.getAttribute("tread");
        const widths = new Set(),
          paths = [[], []];
        let longest = 0;
        for (let i = 0; i < n; i++) {
          const len = Math.hypot(
            end.getZ(i) - end.getX(i),
            end.getW(i) - end.getY(i),
          );
          longest = Math.max(longest, len);
          widths.add(Math.round(meta.getW(i) * 100));
          paths[kind.getY(i)].push([
            end.getX(i),
            end.getY(i),
            end.getZ(i),
            end.getW(i),
          ]);
        }
        const target = r.getRenderTarget(),
          gl = r.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        function pixels() {
          const data = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
          return data;
        }
        try {
          r.setRenderTarget(null);
          m.visible = false;
          original(scene, camera);
          const before = pixels();
          m.visible = true;
          original(scene, camera);
          const after = pixels();
          let changed = 0;
          for (let i = 0; i < before.length; i += 4) {
            if (
              Math.abs(before[i] - after[i]) +
                Math.abs(before[i + 1] - after[i + 1]) +
                Math.abs(before[i + 2] - after[i + 2]) >
              7
            )
              changed++;
          }
          return { widths: [...widths].sort(), longest, changed, paths };
        } finally {
          m.visible = true;
          r.setRenderTarget(target);
        }
      };
    });
  });
  const press = (l) => (sf ? l.tap() : l.click()),
    btn = (name) => p.getByRole("button", { name, exact: true }),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  await p.goto(process.env.PARK_URL || "http://localhost:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const sky = async (k) => {
    await press(p.locator("#time"));
    await press(p.locator('[data-time="' + k + '"]'));
  };
  await sky("snow");
  for (const id of ["motor", "bicycle"]) {
    if (id === "motor") {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-outing="motor"]'));
    } else {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="bicycle"]'));
      await press(btn("坐进自行车拖车"));
    }
    await p.waitForFunction((id) => {
      const state = JSON.parse(render_game_to_text());
      return (
        state.seasonalTrail.wheels.vehicle === id &&
        state.seasonalTrail.wheels.total > 55
      );
    }, id);
    await press(btn("沿路停车"));
    await p.waitForFunction(
      () => Math.abs(JSON.parse(render_game_to_text()).outing.speed) < 0.003,
    );
    const ink = await p.evaluate(() => wheelInspection());
    assert.ok(
      ink.longest < 0.65 && ink.changed >= 4,
      JSON.stringify({ ...ink, paths: undefined }),
    );
    assert.deepEqual(ink.widths, id === "motor" ? [14, 19] : [9]);
    for (const path of ink.paths) {
      assert.ok(path.length > 12);
      for (let i = 1; i < path.length; i++)
        assert.ok(
          Math.hypot(path[i][0] - path[i - 1][2], path[i][1] - path[i - 1][3]) <
            0.01,
        );
    }
    await p.screenshot({
      path: new URL((sf ? "webkit" : "chrome") + "-" + id + ".jpg", out)
        .pathname,
    });
    const old = (await read()).seasonalTrail.wheels.total;
    await p.waitForTimeout(420);
    assert.equal((await read()).seasonalTrail.wheels.total, old);
    await press(btn("下车走走"));
    assert.equal((await read()).seasonalTrail.wheels.vehicle, null);
    await sky("autumn");
    if (id === "motor") {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-outing="motor"]'));
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).seasonalTrail.wheels.events > 5,
      );
      const leaves = (await read()).seasonalTrail;
      assert.equal(leaves.total, 2 * leaves.wheels.events);
      await press(btn("沿路停车"));
      await press(btn("下车走走"));
      await sky("snow");
    }
    console.log(
      sf ? "WebKit" : "Chrome",
      id,
      old + " segments",
      ink.changed + " visible pixels",
      ink.widths + " cm",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
