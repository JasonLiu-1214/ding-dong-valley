import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/butterfly-study/", import.meta.url);
await mkdir(out, { recursive: true });
async function observe(touch) {
  const size = touch
    ? { width: 390, height: 780 }
    : { width: 960, height: 680 };
  const c = await browser.newContext({
      viewport: size,
      hasTouch: touch,
      isMobile: touch,
    }),
    p = await c.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text());
  });
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const wait = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-" + n + ".jpg",
        out,
      ).pathname,
      quality: 94,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  const species = touch ? "黑凤蝶" : "帝王蝶",
    kind = touch ? "swallow" : "monarch";
  async function menu() {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="butterflies"]'));
    await btn("帝王蝶").waitFor();
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await wait();
    if (touch) {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="garden"]'));
      await press(btn("蝴蝶的玻璃花房"));
    } else await menu();
    await press(btn(species));
    await shot("house", true);
    const init = await state(),
      s = init.butterflies;
    const cam = new PerspectiveCamera(43, size.width / size.height, 0.075, 550);
    cam.position.fromArray(init.camera.position);
    cam.lookAt(new Vector3(...init.camera.aim));
    cam.updateMatrixWorld();
    const here = new Vector3(...s.exhibits[0]).project(cam),
      x = ((here.x + 1) * size.width) / 2,
      y = ((1 - here.y) * size.height) / 2;
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
    await btn("拍观察照").waitFor();
    assert.equal((await state()).butterflies.step, 0);
    for (let i = 0; i < 4; i++) {
      assert.equal((await state()).butterflies.step, i);
      await p.waitForTimeout(360);
      if (i === 0) {
        assert.equal((await state()).butterflies.softFocus, true);
        await press(btn("虚化背景"));
        assert.equal((await state()).butterflies.softFocus, false);
        await press(btn("虚化背景"));
      }
      if (i === 1) {
        await press(btn("定格观察"));
        assert.ok((await state()).butterflies.hold);
      }
      await shot(["egg", "larva", "pupa", "adult"][i], true);
      if (i === 3 && !touch) {
        const a = (await state()).butterflies.angle;
        await p.keyboard.press("ArrowRight");
        assert.notEqual((await state()).butterflies.angle, a);
      }
      await press(btn("拍观察照"));
      await p.waitForFunction(
        (i) => JSON.parse(render_game_to_text()).butterflies.photos[i],
        i,
      );
      if (i < 3) await press(btn("下一盆"));
    }
    await press(btn("打开观察册"));
    assert.equal(await p.locator(".wing-pages img").count(), 4);
    await press(btn("排成长照片"));
    await press(p.locator('[data-wing-sort-page="2"]'));
    assert.match(await p.locator(".wing-order").innerText(), /下一张.*卵/);
    for (let i = 0; i < 4; i++)
      await press(p.locator('[data-wing-sort-page="' + i + '"]'));
    await btn("去看花车").waitFor();
    await shot("notebook");
    assert.ok((await state()).butterflies.complete);
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "butterflies",
        ),
      ),
    );
    await press(btn("去看花车"));
    await btn("拍花车照").waitFor();
    assert.deepEqual((await state()).flowerCart.visitors, [kind]);
    await shot("visitor");
    await p.reload();
    await wait();
    await menu();
    await press(btn(species));
    assert.equal((await state()).butterflies.photos.filter(Boolean).length, 4);
    await press(btn("打开观察册"));
    await press(btn("去看花车"));
    assert.deepEqual((await state()).flowerCart.visitors, [kind]);
    assert.deepEqual(errors, []);
    console.log(
      species,
      "physical bench selection, four photographic records, chronological album and persistent flower-cart visitor passed",
    );
  } finally {
    await c.close();
  }
}
try {
  if (!safari) await observe(false);
  await observe(true);
} finally {
  await browser.close();
}
