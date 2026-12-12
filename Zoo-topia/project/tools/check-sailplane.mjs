import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  soaringPilot,
  currents,
  fields,
  valleyY,
} from "../src/rebuilt/soaring-valley.js";
for (const dt of [1 / 60, 0.087])
  for (const sky of ["dawn", "autumn", "snow"])
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const p = soaringPilot(),
          s = p.s;
        assert.equal(p.release(), false);
        p.winch();
        assert.equal(p.release(), false);
        while (s.stage === "tow") p.step(dt, {}, sky);
        const towHeight = s.y;
        assert.ok(s.v > 7 && towHeight > 12);
        p.thermal(i);
        for (let t = 0; t < 70 && !s.marks.includes(i); t += dt)
          p.step(dt, {}, sky);
        assert.ok(
          s.marks.includes(i) &&
            s.y > towHeight &&
            Math.abs(s.laps[i]) >= Math.PI * 2 - 0.025,
          JSON.stringify([dt, sky, i, j, s]),
        );
        p.land(j);
        for (let t = 0; t < 110 && s.stage !== "rest"; t += dt) {
          p.step(dt, {}, sky);
          assert.ok(s.y >= valleyY(s.x, s.z) + 0.16);
        }
        assert.equal(s.stage, "rest");
        assert.equal(s.landed, j, JSON.stringify(s));
        assert.ok(s.arrivalSpeed > 4 && s.meters > 112);
      }
const manual = soaringPilot();
manual.winch();
while (manual.s.y - valleyY(manual.s.x, manual.s.z) < 3) manual.step(0.04);
assert.ok(manual.release());
manual.thermal(0);
manual.step(0.04, { x: 1 });
assert.equal(manual.s.target, null);
manual.setBrake();
for (let k = 0; k < 19; k++) manual.step(0.04);
assert.ok(manual.s.brake > 0.89 && manual.s.climb < 0);
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/sailplane/", import.meta.url);
await mkdir(out, { recursive: true });
async function play(touch) {
  const ctx = await br.newContext({
      viewport: touch
        ? { width: 390, height: 800 }
        : { width: 1050, height: 700 },
      hasTouch: touch,
      isMobile: touch,
    }),
    p = await ctx.newPage(),
    errors = [],
    label = sf ? "webkit" : touch ? "touch" : "desktop";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      /shader error|GL_INVALID|VALIDATE_STATUS|THREE.WebGLProgram/i.test(
        m.text(),
      )
    )
      errors.push(m.text());
  });
  const read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).soaring),
    press = (l) => (touch ? l.tap() : l.click()),
    button = (n) => p.getByRole("button", { name: n, exact: true }),
    snap = (n) =>
      p.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  const enter = async () => {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="sailplane"]'));
    await button("牵引起飞").waitFor();
  };
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (touch) await enter();
    else {
      await press(p.locator("#playmenu"));
      await press(p.locator("[data-weather-flight]"));
      await press(button("气象飞行图"));
      await press(button("去滑翔机库"));
      await button("牵引起飞").waitFor();
    }
    await p.waitForTimeout(850);
    await snap("field");
    await press(button("坐进滑翔舱"));
    await p.waitForTimeout(500);
    assert.ok((await read()).bridge);
    await snap("cockpit");
    await press(button("看整架滑翔机"));
    await press(button("牵引起飞"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).soaring.agl > 10,
    );
    await snap("tow");
    await press(button("松开牵引绳"));
    assert.equal((await read()).stage, "flight");
    await press(button("展开减速板"));
    await p.waitForTimeout(360);
    assert.ok((await read()).brake > 0.3);
    await press(button("收回减速板"));
    await press(button("向阳草甸盘旋"));
    await press(button("自己掌杆"));
    assert.equal((await read()).target, null);
    if (!touch) {
      await p.keyboard.down("ArrowRight");
      await p.waitForTimeout(390);
      await p.keyboard.up("ArrowRight");
      assert.ok((await read()).bank > 0.2);
    }
    await press(button("滑翔航图"));
    await press(button("去枫林山脊盘旋"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).soaring.marks.includes(1),
      null,
      { timeout: 65000 },
    );
    await snap("lift");
    if (!touch)
      await p.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await press(button("滑翔航图"));
    await press(button("降落在枫林草坪"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).soaring.stage === "rest",
      null,
      { timeout: 125000 },
    );
    let s = await read();
    assert.equal(s.landed, 1);
    assert.ok(s.saved && s.last.points > 40 && s.meters > 125);
    await snap("landing");
    await press(button("滑翔航图"));
    await snap("chart");
    const dl = p.waitForEvent("download");
    await press(p.getByRole("link", { name: "保存滑翔图" }));
    const png = await readFile(await (await dl).path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 870]);
    await press(button("拍滑翔明信片"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.sailplane-photo.v1")
        ?.startsWith("data:image/jpeg;base64,"),
    );
    const previousDial = await p
      .locator(".soaring-vario canvas")
      .evaluate((c) => c.toDataURL());
    await press(button("回到机库再飞"));
    assert.equal((await read()).stage, "parked");
    await press(button("牵引起飞"));
    await p.waitForFunction(
      (old) => {
        const s = JSON.parse(render_game_to_text()).soaring;
        return (
          s.stage === "tow" &&
          s.agl < 5 &&
          document.querySelector(".soaring-vario canvas").toDataURL() !== old
        );
      },
      previousDial,
      { timeout: 6000 },
    );
    await press(p.locator("#leave"));
    assert.equal(await p.locator(".soaring-vario").count(), 0);
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await enter();
    assert.equal((await read()).last.landed, 1);
    await press(p.locator("#leave"));
    await press(p.locator("#journal"));
    assert.equal(await p.locator('[data-stamp="sailplane"].earned').count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      label,
      Math.round(s.meters) + " m",
      "peak " +
        s.maxHeight.toFixed(1) +
        " m, released tow, took over, gained a full ridge turn, landed, saved chart and photo",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const t of sf ? [true] : [false, true]) await play(t);
} finally {
  await br.close();
}
