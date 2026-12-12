import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const out = new URL("../output/playwright/season-tram/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function run(touch) {
  const ctx = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 960, height: 700 },
    isMobile: touch,
    hasTouch: touch,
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
  const b = (n) => p.getByRole("button", { name: n, exact: true }),
    press = (el) => (touch ? el.tap() : el.click()),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    waitStage = (stage) =>
      p.waitForFunction(
        (s) => JSON.parse(render_game_to_text()).seasonTram?.stage === s,
        stage,
        { timeout: 90000 },
      );
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-" + n + ".jpg",
        out,
      ).pathname,
      quality: 93,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(p.locator("#time"));
    await press(p.locator('[data-time="dusk"]'));
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="cablecar"]'));
    await waitStage("platform");
    assert.ok(await b("拍空中明信片").isDisabled());
    let s = (await read()).seasonTram;
    assert.equal(s.u, 0);
    const low = s.seat,
      high = s.counter;
    await press(b("秋日枫林"));
    await shot("station");
    await press(b("发车去枫岭站"));
    await waitStage("travel");
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).seasonTram.u > 0.33,
      null,
      { timeout: 45000 },
    );
    await press(b("停下看风景"));
    s = (await read()).seasonTram;
    assert.equal(s.stage, "paused");
    assert.equal(s.door, 0);
    assert.ok(s.seat[1] > low[1] + 3);
    await shot("cars");
    if (!touch) await shot("cover", true);
    async function dragView(dx,dy) {
      const area = await p.locator("#park canvas").boundingBox();
      const x = Math.round(area.x + area.width*.43), y = Math.round(area.y + area.height*.42);
      if (touch && !safari) {
        const session = await ctx.newCDPSession(p);
        try {
          for (const [type, points] of [
            ["touchStart", [{x,y}]], ["touchMove", [{x:x+dx,y:y+dy}]], ["touchEnd", []],
          ]) await session.send("Input.dispatchTouchEvent", {type,touchPoints:points});
        } finally {
          await session.detach();
        }
      } else {
        await p.mouse.move(x,y); await p.mouse.down();
        await p.mouse.move(x+dx,y+dy,{steps:4}); await p.mouse.up();
      }
    }
    const moved = (key, before) => p.waitForFunction(([k,b]) =>
      Math.hypot(...JSON.parse(render_game_to_text()).camera[k].map((x,i)=>x-b[i])) > .65,
      [key,before],{timeout:6000});
    await p.waitForTimeout(450);
    const outside = (await read()).camera.position;
    await dragView(95,38);
    await moved("position",outside);
    await press(b("切到车内"));
    await p.waitForTimeout(450);
    const inside = (await read()).camera;
    await dragView(-90,35);
    await moved("aim",inside.aim);
    assert.ok(Math.hypot(...(await read()).camera.position.map((x,i)=>x-inside.position[i])) < .08);
    await shot("fall-window");
    const stop = s.u;
    for (const [label, key, name] of [
      ["秋日枫林", "tram-fall", "fall"],
      ["清晨雾海", "tram-dawn", "dawn"],
      ["冬日飘雪", "tram-snow", "snow"],
    ]) {
      await press(b(label));
      await press(b("拍空中明信片"));
      await p.waitForFunction(
        (k) =>
          localStorage
            .getItem("zoo-topia." + k + ".v1")
            ?.startsWith("data:image/jpeg"),
        key,
      );
      assert.equal((await read()).seasonTram.u, stop);
      await shot(name);
    }
    if (touch) await press(b("切到车外"));
    else await p.keyboard.press("v");
    assert.equal((await read()).seasonTram.windowView,false);
    await press(b("继续行驶"));
    await waitStage("platform");
    s = (await read()).seasonTram;
    assert.equal(s.u, 1);
    assert.equal(s.trips, 1);
    assert.equal(s.door, 1);
    assert.ok(Math.abs(s.seat[1] - high[1]) < 0.01);
    assert.ok(
      await p.evaluate(() =>
        localStorage.getItem("zoo-topia.passport.stamp.cablecar"),
      ),
    );
    await press(b("继续游园"));
    await b("坐缆车下山").waitFor();
    assert.equal(await p.locator("#time span").innerText(), "黄昏");
    await press(b("坐缆车下山"));
    await waitStage("platform");
    assert.equal((await read()).seasonTram.u, 1);
    await press(b("发车去溪畔站"));
    await waitStage("travel");
    if (!touch) {
      await waitStage("platform");
      assert.equal((await read()).seasonTram.u, 0);
    }
    await press(b("继续游园"));
    await b(touch ? "坐缆车下山" : "坐缆车上山").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
try {
  if (!safari) await run(false);
  await run(true);
  console.log(
    "Exterior orbit, seated free look, camera switching, tram docks, opposite track, opening doors, both directions, midair pause, three seasonal postcards, window view, exit point and original sky passed.",
  );
} finally {
  await browser.close();
}
