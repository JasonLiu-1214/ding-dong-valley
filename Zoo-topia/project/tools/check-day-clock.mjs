import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { clockTime } from "../src/rebuilt/day-clock.js";
assert.equal(clockTime(1439.99), "23:59");
assert.equal(clockTime(1440), "00:00");
const out = new URL("../output/playwright/day-clock/", import.meta.url);
await mkdir(out, { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const p = await b.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 800));
  });
  const go = (e) => (touch ? e.tap() : e.click()),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  async function set(moving, minute) {
    await go(p.locator("#time"));
    await p.locator("#park-minutes").fill(String(minute));
    await go(p.locator(moving ? "[data-clock-play]" : "[data-clock-hold]"));
  }
  const brightness = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => {
            const c = document.createElement("canvas");
            c.width = 70;
            c.height = 48;
            const g = c.getContext("2d");
            g.drawImage(document.querySelector("#park canvas"), 0, 0, 70, 48);
            const a = g.getImageData(0, 0, 70, 48).data;
            let sum = 0;
            for (let i = 0; i < a.length; i += 4)
              sum += a[i] * 0.21 + a[i + 1] * 0.72 + a[i + 2] * 0.07;
            resolve(sum / (a.length / 4));
          }),
        ),
    );
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    const levels = [];
    for (const [minute, k] of [
      [360, "dawn"],
      [735, "day"],
      [1090, "dusk"],
      [0, "night"],
    ]) {
      await set(false, minute);
      const st = await read();
      assert.equal(st.time, k);
      assert.deepEqual(st.parkClock, { minute, running: false });
      await p.waitForTimeout(190);
      levels.push(await brightness());
      await p.screenshot({
        path: new URL((touch ? "touch-" : "desktop-") + k + ".jpg", out)
          .pathname,
      });
    }
    assert.ok(levels[1] > levels[3] + 16, JSON.stringify(levels));
    await set(true, 1435);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).parkClock.minute < 12,
      null,
      { timeout: 10000 },
    );
    await go(p.locator("#map"));
    const frozen = (await read()).parkClock.minute;
    await p.waitForTimeout(300);
    assert.equal((await read()).parkClock.minute, frozen);
    await go(p.locator("#close"));
    await set(true, 1050);
    await p.reload();
    await ready();
    let state = await read();
    assert.ok(
      state.parkClock.running &&
        state.parkClock.minute >= 1050 &&
        state.parkClock.minute < 1070,
    );
    await go(p.locator("#playmenu"));
    await go(p.locator('[data-station="stargaze"]'));
    state = await read();
    assert.equal(state.time, "aurora");
    assert.equal(state.parkClock, null);
    await go(p.getByRole("button", { name: "继续游园", exact: true }));
    assert.ok((await read()).parkClock.running);
    await go(p.locator("#time"));
    await go(p.locator('[data-time="snow"]'));
    assert.equal((await read()).parkClock, null);
    await p.reload();
    await ready();
    assert.equal((await read()).time, "snow");
    assert.equal((await read()).parkClock, null);
    assert.deepEqual(errors, []);
    console.log(
      touch ? "Touch" : "Desktop",
      "clock dawn/day/dusk/night scene luminance",
      levels.map(Math.round),
    );
  } finally {
    await p.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Clock level, real framebuffer, paused dialogs, midnight rollover, saved flow, temporary star sky and manual weather restoration passed.",
  );
} finally {
  await b.close();
}
