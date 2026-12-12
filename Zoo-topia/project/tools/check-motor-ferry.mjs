import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  ferryTrip,
  roadHeight,
  deckY,
  pierY,
} from "../src/rebuilt/ferry-crossing.js";
for (const dt of [1 / 60, 0.093]) {
  const trip = ferryTrip(),
    s = trip.s;
  const until = (stage, axes) => {
    for (let n = 0; n < 60 / dt && s.stage !== stage; n++) trip.step(dt, axes);
    assert.equal(s.stage, stage);
  };
  assert.equal(trip.tie("front"), false);
  trip.act();
  trip.guide();
  trip.step(dt, { x: 1 });
  assert.equal(s.guide, false);
  for (let i = 0; i < 20 / dt; i++) trip.step(dt, { x: 1, y: 1 });
  assert.equal(s.stage, "boarding");
  assert.equal(s.side, 1.32);
  assert.equal(trip.act(), false);
  trip.guide();
  until("parked");
  assert.equal(trip.act(), false);
  trip.tie("rear");
  assert.equal(trip.act(), false);
  trip.tie("front");
  trip.act();
  until("sailing");
  assert.equal(s.rampA, 0);
  assert.equal(s.rampB, 0);
  assert.equal(trip.tie("front"), false);
  until("moored");
  assert.equal(s.waterDistance, 77);
  assert.equal(s.rampB, 1);
  assert.equal(trip.act(), false);
  trip.tie("rear");
  trip.tie("front");
  trip.act();
  trip.guide();
  until("arrived");
  assert.ok(s.ridingDistance > 27.9);
  assert.equal(roadHeight(0), deckY);
  assert.equal(roadHeight(10), pierY);
}
const sf = process.env.PARK_ENGINE === "webkit",
  browser = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/motor-ferry/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const touch of sf ? [true] : [false, true]) {
    const ctx = await browser.newContext({
        viewport: touch
          ? { width: 390, height: 808 }
          : { width: 1100, height: 760 },
        hasTouch: touch,
        isMobile: touch,
      }),
      p = await ctx.newPage(),
      errors = [],
      tag = sf ? "webkit" : touch ? "touch" : "desktop";
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (
        /shader error|GL_INVALID|VALIDATE_STATUS|THREE.WebGLProgram/i.test(
          m.text(),
        )
      )
        errors.push(m.text());
    });
    const tap = (l) => (touch ? l.tap() : l.click()),
      button = (name) => p.getByRole("button", { name, exact: true }),
      read = () =>
        p.evaluate(() => JSON.parse(render_game_to_text()).motorFerry),
      snap = (id) =>
        p.screenshot({ path: new URL(tag + "-" + id + ".jpg", out).pathname }),
      reached = (stage) =>
        p.waitForFunction(
          (st) => JSON.parse(render_game_to_text()).motorFerry?.stage === st,
          stage,
          { timeout: 70000 },
        );
    try {
      await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
      await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await tap(p.locator("#playmenu"));
      await tap(p.locator('[data-station="motorferry"]'));
      await reached("quay");
      await snap("quay");
      const front = await p.evaluate(() => {
        const s = JSON.parse(render_game_to_text());
        return [s.camera.position, s.camera.aim, s.ridingHelmet.equipped];
      });
      assert.ok(front[0][0] > front[1][0] + 2);
      assert.ok(front[2]);
      await tap(button("骑向渡轮"));
      if (!touch) {
        await p.keyboard.down("ArrowUp");
        await p.waitForFunction(
          () => JSON.parse(render_game_to_text()).motorFerry.along > -11,
        );
        await p.keyboard.up("ArrowUp");
        await p.mouse.move(510, 360);
        await p.mouse.down();
        await p.mouse.move(550, 352, { steps: 5 });
        await p.mouse.up();
        assert.ok(
          Math.abs(
            await p.evaluate(() => {
              const c = JSON.parse(render_game_to_text()).camera;
              return c.position[2] - c.aim[2];
            }),
          ) > 0.5,
        );
      }
      await tap(button("请爸爸骑上船"));
      await reached("parked");
      assert.ok(await button("收跳板，出港").isDisabled());
      await tap(button("扣好后轮绑带"));
      assert.ok(await button("收跳板，出港").isDisabled());
      await tap(button("扣好前轮绑带"));
      await tap(button("看整艘渡轮"));
      await tap(button("收跳板，出港"));
      await reached("sailing");
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).motorFerry.progress > 0.27,
      );
      const crossed = await read();
      assert.ok(
        crossed.front &&
          crossed.rear &&
          crossed.rampA === 0 &&
          crossed.rampB === 0,
      );
      assert.ok(crossed.unseat > 0.99);
      assert.equal(crossed.watching,false);
      await snap("sea");
      if (!touch) {
        await p.addStyleTag({
          content:
            "body > :not(canvas):not(#app), #app > :not(canvas){visibility:hidden!important} canvas{visibility:visible!important}",
        });
        await p
          .locator("canvas")
          .first()
          .screenshot({ path: new URL("cover.png", out).pathname });
        await p.evaluate(() =>
          [...document.querySelectorAll("style")].at(-1).remove(),
        );
      }
      await tap(button("拍过海明信片"));
      await p.waitForFunction(
        () => !!localStorage.getItem("zoo-topia.motor-ferry-photo.v1"),
      );
      await tap(button("船头看海豚"));
      await tap(button("拍海豚跃浪"));
      await p.waitForFunction(
        () =>
          localStorage
            .getItem("zoo-topia.ferry-dolphin-photo.v1")
            ?.startsWith("data:image/jpeg;base64,"),
        null,
        { timeout: 13000 },
      );
      assert.equal((await read()).watching, true);
      const jpg = await p.evaluate(() =>
        localStorage.getItem("zoo-topia.ferry-dolphin-photo.v1"),
      );
      await (
        await import("node:fs/promises")
      ).writeFile(
        new URL(tag + "-dolphin.jpg", out),
        Buffer.from(jpg.split(",")[1], "base64"),
      );
      await tap(button("回到渡轮"));
      await reached("moored");
      assert.ok(await button("骑向枫叶岛").isDisabled());
      await tap(button("解开前轮绑带"));
      await tap(button("解开后轮绑带"));
      await tap(button("骑向枫叶岛"));
      await tap(button("请爸爸骑下船"));
      await reached("arrived");
      const done = await read();
      assert.equal(done.waterDistance, 77);
      assert.ok(done.ridingDistance > 27.9);
      await snap("island");
      assert.equal(done.front || done.rear, false);
      await tap(button("再坐一次渡轮"));
      await reached("quay");
      await tap(p.locator("#leave"));
      assert.equal(await read(), null);
      assert.deepEqual(errors, []);
      console.log(
        tag,
        JSON.stringify({
          sea: done.waterDistance,
          road: done.ridingDistance,
          ramp: done.rampB,
          photo: true,
          restored: true,
        }),
      );
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
