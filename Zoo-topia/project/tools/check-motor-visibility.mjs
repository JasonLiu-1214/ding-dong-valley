import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({ viewport: { width: 630, height: 470 } });
  // Observe the normal game renderer through Three's devtools hook. No test
  // camera or inspector is installed in the game distribution.
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: renderer }) => {
      if (!renderer.isWebGLRenderer) return;
      const render = renderer.render.bind(renderer);
      let scene, camera;
      renderer.render = (s, c) => {
        if (c.isPerspectiveCamera && s.isScene && s.fog) {
          scene = s;
          camera = c;
        }
        return render(s, c);
      };
      window.measureRider = () => {
        const state = JSON.parse(render_game_to_text()),
          motor = state.outing.motor,
          rider = state.position,
          actors = new Set();
        let bike, child;
        const at = (p, q) =>
          Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) < 0.002;
        for (const parent of scene.children) {
          if (parent.isGroup && at(parent.position, rider)) child = parent;
          for (const g of parent.children)
            if (g.isGroup && at(g.position, motor)) bike = g;
        }
        if (!bike || !child)
          throw Error("Could not locate both seated riders and motorcycle");
        bike.traverse((n) => actors.add(n));
        child.traverse((n) => actors.add(n));
        const target = renderer.getRenderTarget(),
          background = scene.background,
          hidden = [];
        const gl = renderer.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        const pixels = () => {
          const data = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
          return data;
        };
        try {
          renderer.setRenderTarget(null);
          render(scene, camera);
          const normal = pixels();
          scene.traverse((n) => {
            if (
              n.visible &&
              !actors.has(n) &&
              (n.isMesh || n.isSprite || n.isLine || n.isPoints)
            ) {
              n.visible = false;
              hidden.push(n);
            }
          });
          scene.background = background.clone().setRGB(1, 0, 1);
          render(scene, camera);
          const clear = pixels();
          let area = 0,
            visible = 0;
          for (let i = 0; i < clear.length; i += 12) {
            if (clear[i] > 225 && clear[i + 1] < 40 && clear[i + 2] > 225)
              continue;
            area++;
            if (
              Math.max(
                Math.abs(normal[i] - clear[i]),
                Math.abs(normal[i + 1] - clear[i + 1]),
                Math.abs(normal[i + 2] - clear[i + 2]),
              ) < 36
            )
              visible++;
          }
          return {
            fraction: visible / area,
            area,
            p: motor,
            angle:
              Math.atan2(
                state.camera.position[0] - state.camera.aim[0],
                state.camera.position[2] - state.camera.aim[2],
              ) - state.outing.motorHeading,
          };
        } finally {
          scene.background = background;
          hidden.forEach((n) => (n.visible = true));
          renderer.setRenderTarget(target);
        }
      };
    });
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await page.locator("#time").click();
  await page.locator('[data-time="day"]').click();
  await page.locator("#playmenu").click();
  await page.locator('[data-outing="motor"]').click();
  const boarding = await page.evaluate(() => measureRider());
  const boardingAngle = Math.atan2(Math.sin(boarding.angle), Math.cos(boarding.angle));
  assert.ok(Math.abs(boardingAngle - (3 * Math.PI) / 4) < 0.001);
  assert.ok(boarding.area > 900 && boarding.fraction > 0.86);

  // Keep the full-course visibility check on the front-facing preset.
  await page.keyboard.press("Home");
  await page.waitForFunction(() => {
    const { outing, camera } = JSON.parse(render_game_to_text());
    const [x, , z] = camera.position;
    const [aimX, , aimZ] = camera.aim;
    const angle = Math.atan2(x - aimX, z - aimZ) - outing.motorHeading;
    return Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < 0.001;
  });
  const frames = [];
  let start,
    prev,
    distance = 0;
  const began = Date.now();
  while (Date.now() - began < 75000) {
    const s = await page.evaluate(() => measureRider());
    start ??= s.p;
    if (prev) distance += Math.hypot(s.p[0] - prev[0], s.p[2] - prev[2]);
    prev = s.p;
    frames.push(s);
    if (distance > 70 && Math.hypot(s.p[0] - start[0], s.p[2] - start[2]) < 1)
      break;
    await page.waitForTimeout(190);
  }
  const sorted = frames.sort((a, b) => a.fraction - b.fraction);
  console.log(
    JSON.stringify({
      frames: frames.length,
      distance,
      worst: sorted.slice(0, 4),
      median: sorted[Math.floor(frames.length / 2)].fraction,
    }),
  );
  assert.ok(distance > 70 && frames.length > 60);
  for (const s of frames) {
    assert.ok(s.area > 900, "Rider too small to test");
    assert.ok(
      Math.abs(Math.atan2(Math.sin(s.angle), Math.cos(s.angle))) < 0.001,
    );
  }
  assert.ok(
    sorted[0].fraction > 0.86,
    "A foreground object hid the seated family",
  );
} finally {
  await browser.close();
}
