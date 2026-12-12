import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const out = new URL("../output/playwright/snow-sled/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function ride(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  const read = () =>
    page.evaluate(() => JSON.parse(render_game_to_text()).snowSled);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const press = (b) => (touch ? b.tap() : b.click());
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const shot = (id, cover = false) =>
    page.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + id + ".jpg", out)
        .pathname,
      quality: 94,
      style: cover ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  const open = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="snowsled"]'));
    await btn("推雪橇出发").waitFor();
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="snowfriend"]'));
      await press(btn("雪谷双道雪橇"));
    } else await open();
    await btn("推雪橇出发").waitFor();
    await press(btn("蓝冰拱门"));
    assert.equal((await read()).route, 1);
    await press(btn("松铃小径"));
    await page.waitForTimeout(600);
    await shot("start");
    await press(btn("推雪橇出发"));
    if (!touch) {
      await page.keyboard.down("ArrowLeft");
      await page.waitForTimeout(450);
      await page.keyboard.up("ArrowLeft");
    } else {
      const c = await page.context().newCDPSession(page);
      for (const [type, px] of [
        ["touchStart", 210],
        ["touchMove", 102],
        ["touchEnd", 0],
      ])
        await c.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: px ? [{ x: px, y: 380 }] : [],
        });
      await c.detach();
    }
    assert.ok((await read()).wanted < -0.4);
    await press(btn("慢慢滑"));
    await page.waitForTimeout(900);
    assert.ok((await read()).speed < 2.2);
    await press(btn("恢复滑行"));
    await press(btn("帮我掌舵"));
    for (let i = 0; i < 2; i++) {
      if (i === 1) {
        await page.reload();
        await ready();
        await open();
        assert.deepEqual((await read()).saved, [3, -1]);
        assert.equal((await read()).route, 1);
        await press(btn("帮我掌舵"));
        await press(btn("推雪橇出发"));
      }
      await page.waitForFunction(
        () => JSON.parse(render_game_to_text()).snowSled.d > 27,
        null,
        { timeout: 28000 },
      );
      await shot("route" + i);
      if (!touch && i === 1) await shot("cover", true);
      await btn("拍雪谷合影").waitFor({ timeout: 48000 });
      assert.deepEqual((await read()).bells, [0, 1, 2]);
      await page.waitForTimeout(950);
      await press(btn("喝一口可可"));
      assert.equal((await read()).sips, 1);
      await page.waitForTimeout(780);
      await shot("lodge");
      if (!i) {
        await press(btn("再滑一趟"));
        assert.equal((await read()).stage, "ready");
      }
    }
    await press(btn("拍雪谷合影"));
    await page.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.snow-sled-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    assert.deepEqual((await read()).saved, [3, 3]);
    assert.ok(
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "snowsled",
        ),
      ),
    );
    await press(btn("继续游园"));
    assert.equal(await read(), null);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await ride(false);
  await ride(true);
  console.log(
    "Both snow runs, touch and keyboard steering, soft brake, six chimes, return, postcard and saved stamp passed.",
  );
} finally {
  await browser.close();
}
