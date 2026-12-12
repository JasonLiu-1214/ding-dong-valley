import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  sailCourses,
  sailForces,
  newSailingCourse,
} from "../src/rebuilt/sailing-course.js";
for (let i = 0; i < sailCourses.length; i++)
  for (const dt of [0.016, 0.1]) {
    const sim = newSailingCourse(i);
    sim.startTrip();
    let t = 0;
    while (t < 95 && sim.s.stage === "sailing") {
      sim.step(dt, t, i ? 4.6 : 6.8);
      t += dt;
    }
    assert.equal(sim.s.stage, "arrived");
    assert.equal(sim.s.leg, 4);
    assert.ok(sim.s.sailed > 70);
    if (i) assert.ok(sim.s.tacks > 0);
  }
assert.equal(sailForces(0, 0, 6, 0, 0.5).target, 0);
const beam = sailForces(Math.PI / 2, 0, 6, 1, 0.4);
assert.ok(beam.target > 4);
assert.ok(
  sailForces(Math.PI / 2, 0, 6, 1, beam.ideal).target >
    sailForces(Math.PI / 2, 0, 6, 1, 0.99).target,
);
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/sailing/", import.meta.url);
await mkdir(out, { recursive: true });
async function sail(touch) {
  const c = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const p = await c.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text());
  });
  const read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).sailing),
    press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const menu = async (id) => {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="' + id + '"]'));
  };
  const shot = (s, clean = false) =>
    p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-" + s + ".jpg",
        out,
      ).pathname,
      quality: 93,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (touch) {
      await menu("shellcove");
      await btn("上岸探险").waitFor({timeout:45000});
      await press(btn("去海湾扬帆"));
    } else await menu("sailboat");
    await btn("扬帆出港").waitFor();
    await press(btn(touch ? "迎风折线航线" : "海风铃航线"));
    await press(btn(touch ? "莓果帆" : "海青帆"));
    assert.equal((await read()).style, touch ? 2 : 1);
    await shot("quay");
    await press(btn("扬帆出港"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sailing.speed > 1.7,
    );
    await shot("sail", true);
    await press(btn("我来掌舵"));
    const initial = await read();
    if (touch) {
      const ctl = p.locator('#pad [data-dir="right"]');
      if (await ctl.count()) {
        const rect = await ctl.boundingBox();
        await p.touchscreen.tap(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
        );
      }
      await p.touchscreen.tap(310, 407);
    } else {
      await p.keyboard.down("ArrowRight");
      await p.waitForTimeout(550);
      await p.keyboard.up("ArrowRight");
    }
    await p.waitForTimeout(400);
    assert.ok(Math.abs((await read()).heading - initial.heading) > 0.025);
    await press(btn("放一点帆"));
    assert.equal((await read()).autoSheet, false);
    await press(btn("自动调帆"));
    assert.ok((await read()).autoSheet);
    await press(btn("坐到舵旁"));
    assert.ok((await read()).deck);
    await shot("helm");
    await press(btn("换一侧看"));
    await press(btn("换一侧看"));
    await press(btn("请水獭领航"));
    await press(btn("跟着船看"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sailing.leg > 0,
      null,
      { timeout: 60000 },
    );
    await shot("course");
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).sailing.stage === "arrived",
      null,
      { timeout: 120000 },
    );
    const finish = await read();
    assert.equal(finish.leg, 4);
    assert.ok(finish.track > 50);
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "sailboat",
        ),
      ),
    );
    await press(btn("拍返航合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.bay-sailing.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("我的航海图"));
    const d = p.waitForEvent("download");
    await press(p.locator(".sail-log a"));
    const png = await readFile(await (await d).path());
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 790);
    await shot("chart");
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await menu("sailboat");
    await btn("扬帆出港").waitFor();
    if (touch) await press(btn("迎风折线航线"));
    assert.ok(await btn("我的航海图").isVisible());
    assert.deepEqual(errors, []);
    console.log(
      touch ? "Touch" : "Desktop",
      finish.sailed.toFixed(1),
      "m",
      finish.tacks,
      "tacks, manually steered and trimmed, guided return, chart saved.",
    );
  } finally {
    await c.close();
  }
}
try {
  if (!safari) await sail(false);
  await sail(true);
} finally {
  await browser.close();
}
