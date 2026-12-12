import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  trackPose,
  shortest,
  validTrack,
} from "../src/rebuilt/motor-track-store.js";

const cross = [
  [0, 0, 0, 3.12, 0, 2],
  [1, 0, -2, -3.12, 0, 2],
];
assert.ok(
  Math.abs(Math.abs(trackPose(cross, 0.5).heading) - Math.PI) < 0.00001,
);
assert.ok(validTrack({ name: "春游", meters: 2, frames: cross }));
assert.ok(
  !validTrack({
    name: "春游",
    meters: 2,
    frames: [cross[0], [1, 0, 12, 0, 0, 2]],
  }),
);

const safari = process.env.PARK_ENGINE === "webkit";
const browser = safari
  ? await webkit.launch()
  : await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
const out = new URL("../output/playwright/motor-tracks/", import.meta.url);
await mkdir(out, { recursive: true });
const name = "穿过小桥的风";
async function play(touch) {
  const page = await browser.newPage({
    viewport: touch
      ? { width: 390, height: 790 }
      : { width: 1040, height: 700 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const click = (el) => (touch ? el.tap() : el.click());
  const button = (name) => page.getByRole("button", { name, exact: true });
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const roadLibrary = async () => {
    await click(page.locator("#playmenu"));
    await click(page.locator("[data-motor-trail]"));
    await click(page.locator("[data-track-library]"));
  };
  const stroke = async () => {
    if (touch && !safari) {
      const p = await page.locator('#pad [data-dir="right"]').boundingBox();
      const c = await page.context().newCDPSession(page);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: p.x + p.width / 2, y: p.y + p.height / 2 }],
      });
      await page.waitForTimeout(260);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await c.detach();
    } else if (touch) await click(page.locator('#pad [data-dir="right"]'));
    else {
      await page.keyboard.down("d");
      await page.waitForTimeout(290);
      await page.keyboard.up("d");
    }
  };
  const label = safari ? "webkit" : touch ? "touch" : "desktop";
  const waitElapsed = (seconds) =>
    page.waitForFunction(
      (n) => JSON.parse(render_game_to_text()).motorTracks.elapsed >= n,
      seconds,
      { timeout: 30000 },
    );
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    const original = (await state()).time;
    await roadLibrary();
    await click(button("记一条小路"));
    await waitElapsed(1.5);
    await stroke();
    await waitElapsed(2.3);
    await click(button("沿路停车"));
    const stopped = (await state()).outing.motor;
    await page.waitForTimeout(350);
    assert.deepEqual((await state()).outing.motor, stopped);
    await click(button("继续骑行"));
    await waitElapsed(5.2);
    await click(button("保存这条小路"));
    await page.getByLabel("小路名字").fill(name);
    await click(button("收好小路"));
    const saved = await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem(
          Object.keys(localStorage).find((k) =>
            k.startsWith("zoo-topia.motor-track."),
          ),
        ),
      ),
    );
    assert.ok(validTrack(saved));
    assert.equal(saved.name, name);
    assert.ok(saved.meters > 5);
    await page.screenshot({ path: new URL(label + "-map.jpg", out).pathname });
    const waiting = page.waitForEvent("download");
    await click(page.getByRole("link", { name: "保存路线图" }));
    const file = await waiting,
      png = await readFile(await file.path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 750]);
    await click(button("漫天飞雪"));
    await click(button("从起点回放"));
    await waitElapsed(0.45);
    const offset = (s) =>
      shortest(
        Math.atan2(
          s.camera.position[0] - s.camera.aim[0],
          s.camera.position[2] - s.camera.aim[2],
        ) - s.outing.motorHeading,
      );
    const assertPose = (s) => {
      const p = trackPose(saved.frames, s.motorTracks.elapsed);
      assert.ok(
        Math.hypot(s.outing.motor[0] - p.x, s.outing.motor[2] - p.z) < 0.012,
      );
      assert.ok(Math.abs(shortest(s.outing.motorHeading - p.heading)) < 0.002);
    };
    const first = await state();
    assert.equal(first.time, "snow");
    assertPose(first);
    assert.ok(Math.abs(offset(first)) < 0.016);
    await click(button("暂停回放"));
    const still = await state();
    await page.waitForTimeout(400);
    assert.equal(
      (await state()).motorTracks.elapsed,
      still.motorTracks.elapsed,
    );
    assertPose(still);
    if (!touch) {
      await page.mouse.move(460, 320);
      await page.mouse.down();
      await page.mouse.move(525, 320, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(120);
    }
    const selected = offset(await state());
    if (!touch) assert.ok(Math.abs(selected) > 0.2);
    await click(button("继续回放"));
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(220);
      const s = await state();
      assertPose(s);
      assert.ok(Math.abs(shortest(offset(s) - selected)) < 0.016);
    }
    await page.screenshot({ path: new URL(label + "-snow.jpg", out).pathname });
    await button("继续自己骑").waitFor({ timeout: 30000 });
    assertPose(await state());
    await click(button("继续自己骑"));
    assert.equal((await state()).time, original);
    await page.reload();
    await ready();
    await roadLibrary();
    await click(page.getByRole("button", { name: new RegExp(name) }));
    await click(button("秋日枫叶"));
    await click(button("从起点回放"));
    assert.equal((await state()).time, "autumn");
    await stroke();
    if (safari && (await state()).motorTracks.mode === "replay")
      await click(button("接手自己骑"));
    assert.equal((await state()).motorTracks.mode, "idle");
    assert.equal((await state()).time, original);
    await click(page.locator("#motor-tracks"));
    await click(button("记一条小路"));
    await waitElapsed(1.6);
    await page.reload();
    await ready();
    await roadLibrary();
    await click(page.getByRole("button", { name: /给小路起名字/ }));
    await page.getByLabel("小路名字").fill("从草稿回来");
    await click(button("收好小路"));
    assert.deepEqual(errors, []);
    console.log(
      label,
      saved.frames.length,
      "samples",
      saved.meters.toFixed(2),
      "m, front camera, pause, seasons, PNG, handover, draft and reload passed",
    );
  } finally {
    await page.close();
  }
}
try {
  for (const touch of safari ? [true] : [false, true]) await play(touch);
} finally {
  await browser.close();
}
