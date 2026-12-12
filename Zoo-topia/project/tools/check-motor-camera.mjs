import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const readCamera = () => {
  const state = JSON.parse(render_game_to_text());
  const { position, aim, zoom, passenger } = state.camera;
  const heading = state.outing.motorHeading;
  const angle =
    Math.atan2(position[0] - aim[0], position[2] - aim[2]) - heading;
  return {
    angle: Math.atan2(Math.sin(angle), Math.cos(angle)),
    zoom,
    passenger,
  };
};
async function play(touch) {
  const boardingAngle = (3 * Math.PI) / 4;
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 900, height: 620 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await page.locator("#playmenu").click();
    await page.evaluate(() => {
      window.boardingAngle = null;
      document.addEventListener(
        "click",
        (e) => {
          if (!e.target.closest('[data-outing="motor"]')) return;
          const state = JSON.parse(render_game_to_text()),
            a = state.camera.aim,
            p = state.camera.position;
          const delta =
            Math.atan2(p[0] - a[0], p[2] - a[2]) - state.outing.motorHeading;
          window.boardingAngle = Math.atan2(Math.sin(delta), Math.cos(delta));
        },
        { once: true },
      );
    });
    await page.locator('[data-outing="motor"]').click();
    assert.ok(
      Math.abs((await page.evaluate(() => window.boardingAngle)) - boardingAngle) < 0.01,
    );
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).outing.id === "motor",
    );
    assert.ok(Math.abs((await page.evaluate(readCamera)).angle - boardingAngle) < 0.01);
    if (!touch) {
      await page.mouse.move(460, 260);
      await page.mouse.down();
      await page.mouse.move(530, 260, { steps: 4 });
      await page.mouse.up();
      await page.mouse.wheel(0, -180);
      await page.waitForTimeout(120);
      const chosen = await page.evaluate(readCamera);
      assert.ok(Math.abs(chosen.angle - (boardingAngle - 0.42)) < 0.01);
      assert.ok(chosen.zoom < 5);
      // Start anywhere on the closed route. Complete the lap only when the moving bike returns.
      const lap = await page.evaluate(
        (expected) =>
          new Promise((resolve, reject) => {
            let start,
              prev,
              distance = 0,
              maxAngleError = 0,
              maxVerticalStep = 0,
              maxTurnRate = 0, maxTurnStep = 0, tightest = null,
              frames = 0;
            const deadline = performance.now() + 90000;
            function sample(now) {
              const { outing, camera } = JSON.parse(render_game_to_text());
              const [x, , z] = outing.motor;
              const p = camera.position,
                a = camera.aim;
              const relative =
                Math.atan2(p[0] - a[0], p[2] - a[2]) -
                outing.motorHeading -
                expected;
              maxAngleError = Math.max(
                maxAngleError,
                Math.abs(Math.atan2(Math.sin(relative), Math.cos(relative))),
              );
              if (!start) start = [x, z];
              const bearing = Math.atan2(p[0]-a[0],p[2]-a[2]);
              if (prev) {
                const rotation=Math.abs(Math.atan2(Math.sin(bearing-prev.bearing),Math.cos(bearing-prev.bearing)));
                const dt=(now-prev.now)/1000;
                if(dt>.002 && rotation/dt>maxTurnRate){maxTurnRate=rotation/dt;tightest=[x,z];}
                maxTurnStep=Math.max(maxTurnStep,rotation);
                distance += Math.hypot(x - prev.x, z - prev.z);
                maxVerticalStep = Math.max(
                  maxVerticalStep,
                  Math.abs(p[1] - prev.y),
                );
              }
              prev = { x, z, y: p[1], bearing, now };
              frames++;
              if (distance > 65 && Math.hypot(x - start[0], z - start[1]) < 0.7)
                return resolve({
                  frames,
                  distance,
                  maxAngleError,
                  maxVerticalStep, maxTurnRate, maxTurnStep, tightest,
                });
              if (performance.now() > deadline)
                return reject(
                  new Error("Ride did not return to the starting point"),
                );
              requestAnimationFrame(sample);
            }
            requestAnimationFrame(sample);
          }),
        chosen.angle,
      );
      assert.ok(lap.maxAngleError < 0.01, JSON.stringify(lap));
      assert.ok(lap.maxVerticalStep < 0.5, JSON.stringify(lap));
      assert.ok(lap.maxTurnRate<1.18 && lap.maxTurnStep<.14, JSON.stringify(lap));
      await page.keyboard.press("Home");
      console.log("Full motorcycle circuit", lap);
    } else {
      const cdp = await page.context().newCDPSession(page);
      const setTouches = (type, coords) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: coords.map(([id, x, y]) => ({ id, x, y })),
        });
      await setTouches("touchStart", [[1, 145, 380]]);
      await setTouches("touchStart", [
        [1, 145, 380],
        [2, 245, 380],
      ]);
      await setTouches("touchMove", [
        [1, 100, 380],
        [2, 290, 380],
      ]);
      await setTouches("touchEnd", [[2,290,380]]);
      await page.waitForTimeout(140);
      const close = await page.evaluate(readCamera);
      assert.ok(close.zoom < 3.2 && Math.abs(close.angle - boardingAngle) < 0.01);
      await setTouches("touchMove", [[1,160,380]]);
      await page.waitForTimeout(100);
      assert.ok(
        Math.abs((await page.evaluate(readCamera)).angle - (boardingAngle - 0.36)) < 0.025,
      );
      await setTouches("touchEnd", []);
      await setTouches("touchStart", [[1, 132, 380]]);
      await setTouches("touchMove", [[1, 192, 380]]);
      await setTouches("touchEnd", []);
      await page.waitForTimeout(140);
      assert.ok(Math.abs((await page.evaluate(readCamera)).angle - close.angle) > 0.25);
      await page.getByRole("button", { name: "视角回正" }).tap();
    }
    await page.waitForTimeout(120);
    const reset = await page.evaluate(readCamera);
    assert.ok(Math.abs(reset.angle) < 0.01 && reset.zoom === 5.15);
    await page.getByRole("button", { name: "乘客视角" }).click();
    assert.ok((await page.evaluate(readCamera)).passenger);
    await page.getByRole("button", { name: "跟拍视角" }).click();
    await page.getByRole("button", { name: "沿路停车" }).click();
    await page.getByRole("button", { name: "下车走走" }).click();
    assert.equal(await page.locator("#recenter-motor").isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Motorcycle orbit, pinch, recenter, view switch and dismount passed.",
  );
} finally {
  await browser.close();
}
