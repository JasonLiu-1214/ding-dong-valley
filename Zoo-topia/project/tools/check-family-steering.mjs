import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch
        ? { width: 393, height: 852 }
        : { width: 1100, height: 780 },
      hasTouch: touch,
      isMobile: touch,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const cdp = await page.context().newCDPSession(page);
    async function hold(key, dir, until, param) {
      if (touch) {
        const pad = await page
          .locator('[data-dir="' + dir + '"]')
          .boundingBox();
        assert.ok(pad);
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [
            { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 },
          ],
        });
      } else await page.keyboard.down(key);
      try {
        await page.waitForFunction(until, param, { timeout: 12000 });
      } finally {
        if (touch)
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        else await page.keyboard.up(key);
      }
    }
    const state = () =>
      page.evaluate(() => JSON.parse(render_game_to_text()).outing);
    for (const [id, board] of [
      ["motor", "坐到爸爸后座"],
      ["bicycle", "坐进自行车拖车"],
    ]) {
      await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
      await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await page.locator("#map").click();
      await page
        .locator('[data-place="' + id + '"]')
        .last()
        .click();
      const act = (name) =>
        page.getByRole("button", { name, exact: true }).click();
      await act(board);
      const key = id === "motor" ? "motorHeading" : "bikeHeading";
      const headingChange = ([key, start, sign]) => {
        const o = JSON.parse(render_game_to_text()).outing,
          delta = o[key] - start;
        return (
          o.manual && Math.atan2(Math.sin(delta), Math.cos(delta)) * sign > 0.18
        );
      };
      await hold("ArrowLeft", "left", headingChange, [
        key,
        (await state())[key],
        1,
      ]);
      await hold("d", "right", headingChange, [key, (await state())[key], -1]);
      const positionKey = id === "motor" ? "motor" : "bike",
        start = (await state())[positionKey];
      await hold(
        "w",
        "up",
        ([key, x, z, minimum]) => {
          const o = JSON.parse(render_game_to_text()).outing;
          return (
            o.speed > minimum && Math.hypot(o[key][0] - x, o[key][2] - z) > 0.6
          );
        },
        [positionKey, start[0], start[2], id === "motor" ? 4.65 : 2.9],
      );
      if (id === "motor") {
        await page.evaluate(() => {
          window.motorTurnTrace = {
            peak: 0,
            samples: 0,
            wheelAngle: 0,
            frontError: 0,
            active: true,
          };
          let last;
          function observe() {
            const t = window.motorTurnTrace;
            if (!t.active) return;
            const { outing: o, camera: c } = JSON.parse(render_game_to_text()),
              [x, , z] = o.motor,
              h = o.motorHeading;
            if (last && o.speed > 3.7 && Math.abs(o.steering) > 0.1) {
              const d = Math.hypot(x - last.x, z - last.z);
              if (d > 0.001) {
                const a = h - last.h,
                  delta = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
                t.peak = Math.max(t.peak, (delta * o.speed) / d);
                t.samples++;
                t.wheelAngle = Math.max(t.wheelAngle, Math.abs(o.steering));
                const az =
                  Math.atan2(
                    c.position[0] - c.aim[0],
                    c.position[2] - c.aim[2],
                  ) - h;
                t.frontError = Math.max(
                  t.frontError,
                  Math.abs(Math.atan2(Math.sin(az), Math.cos(az))),
                );
              }
            }
            last = { x, z, h };
            requestAnimationFrame(observe);
          }
          requestAnimationFrame(observe);
        });
        await hold(
          "ArrowLeft",
          "left",
          () =>
            window.motorTurnTrace.samples >= 15 &&
            window.motorTurnTrace.peak > 1.08,
        );
        const trace = await page.evaluate(() => {
          window.motorTurnTrace.active = false;
          return window.motorTurnTrace;
        });
        assert.ok(
          trace.peak > 1.08 && trace.peak < 1.31,
          JSON.stringify(trace),
        );
        assert.ok(trace.frontError < 0.002, JSON.stringify(trace));
        console.log(
          "Moving front-camera manual turn",
          touch ? "touch" : "keyboard",
          trace,
        );
      }
      await hold(
        "ArrowDown",
        "down",
        () => JSON.parse(render_game_to_text()).outing.speed < -0.4,
      );
      if (id === "bicycle") assert.ok((await state()).hitchGap < 0.025);
      await act("沿路停车");
      await act("下车走走");
      await act(board);
      assert.equal((await state()).manual, true);
      console.log(
        (touch ? "Touch" : "Keyboard") +
          " " +
          id +
          " passed both turns, acceleration, reverse and remount.",
      );
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
