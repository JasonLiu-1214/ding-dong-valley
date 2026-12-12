import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/ice-dance/", import.meta.url);
await mkdir(out, { recursive: true });
async function skate(touch) {
  const c = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 940, height: 680 },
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
    if (/Shader Error/.test(m.text())) errors.push(m.text());
  });
  const read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).iceDance),
    press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const overview = btn("俯视冰场");
  const wait = async () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    enter = async () => {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="iceskate"]'));
      await btn("出发滑冰").waitFor();
    };
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-" + n + ".jpg",
        out,
      ).pathname,
      quality: 94,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await wait();
    await enter();
    assert.equal((await read()).blades, 2);
    await shot("ice");
    await press(overview);
    await p.waitForFunction(() => {
      const { camera, iceDance } = JSON.parse(render_game_to_text());
      return iceDance.wide &&
        Math.hypot(camera.position[0] - camera.aim[0], camera.position[2] - camera.aim[2]) < 0.01 &&
        camera.position[1] > 20;
    });
    await shot("overview");
    await press(overview);
    assert.equal((await read()).wide, false);
    await press(btn("出发滑冰"));
    assert.ok(await btn("收进冰刀画").isDisabled());
    const before = await read();
    if (touch) {
      await p.touchscreen.tap(265, 390);
    } else {
      await p.keyboard.down("ArrowRight");
      await p.waitForTimeout(910);
      await p.keyboard.up("ArrowRight");
    }
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).iceDance.distance > 0.9,
    );
    await press(btn("慢慢停下"));
    await p.waitForTimeout(600);
    const a = await read();
    assert.ok(a.trail >= 8 && Math.hypot(a.x - before.x, a.z - before.z) > 0.7);
    await shot("glide");
    if (!touch) await shot("cover", true);
    await press(btn("收进冰刀画"));
    assert.ok(await btn("收进冰刀画").isDisabled());
    await press(btn("我的冰刀画"));
    const download = p.waitForEvent("download");
    await press(btn("保存冰刀画"));
    const d = await download,
      bytes = await readFile(await d.path());
    assert.ok(d.suggestedFilename().endsWith(".png"));
    assert.equal(bytes.readUInt32BE(16), 1200);
    assert.equal(bytes.readUInt32BE(20), 850);
    await press(btn("回放这段冰舞"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).iceDance.stage === "replayEnd",
    );
    const played = await read();
    assert.ok(Math.hypot(a.x - played.x, a.z - played.z) < 0.22);
    await press(btn("回到冰场"));
    await press(overview);
    assert.equal((await read()).wide, false);
    await press(btn(touch ? "双环八字" : "冰上圆环"));
    await press(btn("请企鹅领滑"));
    await press(overview);
    assert.equal(await overview.getAttribute("aria-pressed"), "true");
    assert.equal((await read()).assisted, true);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).iceDance.round >= 3,
    );
    await shot("follow");
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).iceDance.done,
      null,
      { timeout: 75000 },
    );
    assert.equal((await read()).round, 12);
    assert.ok(
      await p.evaluate(() =>
        localStorage.getItem("zoo-topia.passport.stamp.iceskate"),
      ),
    );
    await press(btn("收进冰刀画"));
    assert.equal((await read()).wide, true);
    await shot("completed");
    await press(btn("拍冰场合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.ice-skating.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("继续游园"));
    await p.reload();
    await wait();
    await enter();
    await press(btn("我的冰刀画"));
    assert.equal(await p.locator(".ice-pages article").count(), 2);
    await shot("album");
    await press(p.locator(".ice-pages article button").first());
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).iceDance.stage === "replay",
    );
    await press(btn("回到冰场"));
    await press(btn("继续游园"));
    assert.deepEqual(errors, []);
  } finally {
    await c.close();
  }
}
try {
  if (!safari) await skate(false);
  await skate(true);
  console.log(
    "Manual and touch glide, real blade trails, penguin-guided circle and figure eight, reversible exit, recorded replay, persistence, PNG art, photo and stamp passed.",
  );
} finally {
  await browser.close();
}
