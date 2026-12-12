import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/whale-watch/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 900));
  });
  const read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).whaleWatch),
    press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const enter = async () => {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="whalewatch"]'));
    await btn("开船出港").waitFor();
  };
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 94,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  const waitStage = (n) =>
    p.waitForFunction(
      (s) => JSON.parse(render_game_to_text()).whaleWatch?.stage === s,
      n,
      { timeout: 26000 },
    );
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(p.locator("#time"));
    await press(p.locator('[data-time="day"]'));
    await enter();
    await p.waitForTimeout(600);
    await shot("harbour");
    await press(btn("开船出港"));
    await waitStage("travel");
    await press(btn("到甲板看海"));
    await p.waitForTimeout(700);
    await shot("deck");
    for (const [idx, name] of ["雾角浮标", "弯月浮标", "灯塔浮标"].entries()) {
      if (idx) await press(btn(name));
      await waitStage("watch");
      const dock = (await read()).boat;
      await press(btn("举起望远镜"));
      assert.ok((await read()).scoped);
      await press(btn("拍下观察照"));
      assert.equal((await read()).seen[idx], false);
      await press(btn("帮我找鲸"));
      assert.ok((await read()).aligned);
      if (idx === 0 && !touch) {
        await p.keyboard.down("ArrowLeft");
        await p.waitForTimeout(760);
        await p.keyboard.up("ArrowLeft");
        let s = await read();
        assert.ok(!s.assisted && !s.aligned);
        await press(btn("帮我找鲸"));
      }
      if (idx === 0) {
        await p.waitForFunction(
          () => !JSON.parse(render_game_to_text()).whaleWatch.visible,
        );
        await press(btn("拍下观察照"));
        let s = await read();
        assert.ok(s.armed || s.seen[idx]);
        if (s.armed) {
          await press(btn("取消等候"));
          assert.equal((await read()).armed, false);
          await press(btn("拍下观察照"));
        }
      } else {
        await p.waitForFunction(
          () => JSON.parse(render_game_to_text()).whaleWatch.visible,
        );
        await press(btn("拍下观察照"));
      }
      await p.waitForFunction(
        (i) => JSON.parse(render_game_to_text()).whaleWatch.seen[i],
        idx,
        { timeout: 20000 },
      );
      let s = await read();
      assert.ok(s.range > 90);
      assert.ok(Math.hypot(s.boat[0] - dock[0], s.boat[2] - dock[2]) < 0.015);
      await shot("observation-" + idx);
      if (idx === 2 && !touch) await shot("cover", true);
      await press(btn("收起望远镜"));
      if (idx === 0) {
        await p.reload();
        await ready();
        await enter();
        assert.deepEqual((await read()).seen, [true, false, false]);
      }
    }
    await press(btn("返航"));
    await waitStage("harbour");
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "whalewatch",
        ),
      ),
    );
    await press(btn("翻开手记"));
    const imgs = p.locator(".whale-notes img");
    assert.equal(await imgs.count(), 3);
    assert.ok(
      await imgs.evaluateAll((arr) =>
        arr.every((im) => im.complete && im.naturalWidth === 560),
      ),
    );
    await shot("notes");
    await press(p.locator("#close"));
    await press(btn("继续游园"));
    assert.equal(await read(), null);
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Three real whale behaviors, binocular steering and assistance, delayed and manual shutter, photograph persistence, stand-off range, return and logbook passed.",
  );
} finally {
  await browser.close();
}
