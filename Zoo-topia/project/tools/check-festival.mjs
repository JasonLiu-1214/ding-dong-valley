import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const out = new URL("../output/playwright/festival-flotilla/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function play(touch) {
  const ctx = await browser.newContext({
    viewport: touch
      ? { width: 390, height: 780 }
      : { width: 1000, height: 710 },
    hasTouch: touch,
    isMobile: touch,
  });
  await ctx.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const draw = r.render.bind(r);
      r.render = (s, c) => {
        if (c.isPerspectiveCamera && s.getObjectByName("月兔灯船")) {
          window.fleetScene = s;
          window.fleetCamera = c;
        }
        return draw(s, c);
      };
    });
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error/.test(m.text())) errors.push(m.text());
  });
  const press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    fleet = () => p.evaluate(() => JSON.parse(render_game_to_text()).flotilla);
  const ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    enter = async () => {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="flotilla"]'));
      await btn("花船出港").waitFor();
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
    await ready();
    await enter();
    assert.deepEqual((await fleet()).flags, [false, false, false]);
    await shot("koi");
    await shot("cover", true);
    await press(btn("云鹤灯船"));
    assert.equal((await fleet()).boat, 1);
    await shot("crane");
    await press(btn("月兔灯船"));
    await press(btn("灯纸 · 杏子金"));
    assert.equal((await fleet()).colors[2], 3);
    await shot("rabbit");
    await press(btn("花船出港"));
    const origin = (await fleet()).position;
    await p.waitForFunction(
      (o) =>
        Math.abs(
          JSON.parse(render_game_to_text()).flotilla.position[0] - o[0],
        ) > 1.1,
      origin,
    );
    const [px, py] = await p.evaluate(() => {
      const boat = fleetScene.getObjectByName("月兔灯船");
      // Choose visible water on the camera side of the hull.
      const target = boat.position
        .clone()
        .addScaledVector(
          fleetCamera.position.clone().sub(boat.position).setY(0).normalize(),
          2.1,
        );
      target.y = 0.12;
      target.project(fleetCamera);
      return [
        ((target.x + 1) * innerWidth) / 2,
        ((1 - target.y) * innerHeight) / 2,
      ];
    });
    if (touch) await p.touchscreen.tap(px, py);
    else await p.mouse.click(px, py);
    assert.equal((await fleet()).count, 1, "placing a lotus directly on water");
    for (let i = 0; i < 2; i++) await press(btn("放一盏荷花灯"));
    assert.equal((await fleet()).visible, 3);
    assert.ok(
      await p.evaluate(() =>
        localStorage.getItem("zoo-topia.passport.stamp.flotilla"),
      ),
    );
    await press(btn("上船看看"));
    assert.ok((await fleet()).onboard);
    await shot("aboard");
    await press(btn("放一盏荷花灯"));
    await press(btn("回到岸边看"));
    await press(btn("拍灯会明信片"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.flotilla-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await shot("lotuses");
    if (!touch) {
      for (let i = 0; i < 10; i++) await p.keyboard.press("e");
      assert.equal((await fleet()).visible, 12);
      assert.equal((await fleet()).count, 14);
    }
    await press(btn("回码头换船"));
    await press(btn("船会请柬"));
    await press(p.locator('[data-invite="beacon"]'));
    await press(btn("挂起我的灯语"));
    await press(btn("到海上认灯"));
    await press(p.locator("#journal"));
    await press(btn("回到星灯船会"));
    await btn("花船出港").waitFor();
    assert.deepEqual((await fleet()).flags, [false, false, true]);
    assert.equal((await fleet()).boat, 2);
    await p.evaluate(() => {
      localStorage.setItem("zoo-topia.passport.stamp.seaplane", "1");
      localStorage.setItem(
        "zoo-topia.roadcrown-postcard.v1",
        localStorage.getItem("zoo-topia.flotilla-postcard.v1"),
      );
    });
    await p.reload();
    await ready();
    await enter();
    assert.deepEqual((await fleet()).flags, [true, true, true]);
    assert.equal((await fleet()).colors[2], 3);
    assert.deepEqual(errors, []);
    await press(btn("继续游园"));
  } finally {
    await ctx.close();
  }
}
try {
  if (!safari) await play(false);
  await play(true);
  console.log(
    "Festival boats, tint, invitation round trip, flags, continuous sailing, on-deck view, lotus pool, album and reload passed.",
  );
} finally {
  await browser.close();
}
