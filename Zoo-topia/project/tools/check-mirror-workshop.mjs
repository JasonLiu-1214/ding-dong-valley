import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { mirrorChamber, validGlass } from "../src/rebuilt/mirror-glass.js";
const optics = mirrorChamber();
for (const n of [4, 6, 8]) {
  optics.segments(n);
  for (let i = 0; i < 120; i++) {
    optics.rotate(0.07);
    optics.update(0.016);
  }
  const g = optics.snapshot(),
    a = Math.PI / n;
  assert.ok(validGlass(g));
  for (const p of g.pieces) {
    assert.ok(Math.abs(p.x) < p.y * Math.tan(a) + 0.003);
    assert.ok(Math.hypot(p.x, p.y) + p.r <= 0.9701);
  }
}
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/mirror-workshop/", import.meta.url);
await mkdir(out, { recursive: true });
async function create(touch) {
  const size = touch
    ? { width: 390, height: 780 }
    : { width: 980, height: 680 };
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
  const read = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const menu = async () => {
    await press(p.locator("#playmenu"));
    await press(p.locator('[data-station="mirrors"]'));
    await btn("看看筒里").waitFor();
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
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await menu();
    assert.equal((await read()).zone, "museum");
    await shot("bench", true);
    await press(btn("8瓣"));
    await press(btn("看看筒里"));
    await press(btn("放雪晶"));
    await press(btn("放枫叶"));
    await press(btn("轻轻摇"));
    await p.waitForTimeout(370);
    await press(btn("定住花纹"));
    const a = (await read()).mirrorStudio;
    assert.equal(a.glass.count, 8);
    assert.equal(a.glass.pieces.length, 7);
    await shot("glass", true);
    if (touch) await p.touchscreen.tap(size.width * 0.53, size.height * 0.48);
    else await p.mouse.click(size.width * 0.53, size.height * 0.48);
    assert.equal((await read()).mirrorStudio.glass.pieces.length, 8);
    await press(btn("取出一片"));
    if (!touch) {
      await p.keyboard.press("ArrowRight");
      assert.notEqual((await read()).mirrorStudio.glass.angle, a.glass.angle);
    }
    await press(btn("收藏这朵花窗"));
    const title = touch ? "掌心雪花" : "枫叶与雪晶";
    await p.getByRole("textbox", { name: "花窗名字" }).fill(title);
    await press(btn("收进作品册"));
    const d = p.waitForEvent("download");
    await press(p.getByText("保存图片", { exact: true }));
    const png = await readFile(await (await d).path());
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 1200);
    const recipe = await p.evaluate(() =>
      JSON.parse(
        localStorage.getItem(
          Object.keys(localStorage).find((k) =>
            k.startsWith("zoo-topia.mirror-art."),
          ),
        ),
      ),
    );
    await press(btn("挂到展台"));
    assert.equal((await read()).mirrorStudio.display, title);
    await p.waitForTimeout(400);
    await shot("exhibit");
    await press(btn("看看彩光"));
    await p.waitForTimeout(340);
    await shot("floor", true);
    assert.equal((await read()).mirrorStudio.stage, "light");
    await press(btn("拍展览合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.museum-glass.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(p.locator("#leave"));
    await btn("看看万花筒").waitFor();
    await press(btn("看看万花筒"));
    assert.equal((await read()).mirrorStudio.stage, "bench");
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await menu();
    assert.equal((await read()).mirrorStudio.display, title);
    await press(btn("我的万花窗"));
    await press(btn(title));
    await press(btn("用这幅接着做"));
    const restored = (await read()).mirrorStudio;
    assert.ok(restored.held);
    assert.deepEqual(restored.glass, recipe.glass);
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "mirrors",
        ),
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      touch ? "Touch" : "Desktop",
      "eight mirrored sectors, tactile placement, PNG, named artwork, museum display and exact editable reload passed.",
    );
  } finally {
    await c.close();
  }
}
try {
  if (!safari) await create(false);
  await create(true);
} finally {
  await browser.close();
}
