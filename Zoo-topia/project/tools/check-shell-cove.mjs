import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/shell-cove/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const size = touch
    ? { width: 390, height: 780 }
    : { width: 980, height: 680 };
  const p = await browser.newPage({
    viewport: size,
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 700));
  });
  const tap = (b) => (touch ? b.tap() : b.click()),
    btn = (name) => p.getByRole("button", { name, exact: true }),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const go = async () => {
    await tap(p.locator("#playmenu"));
    await tap(p.locator('[data-station="shellcove"]'));
  };
  const stage = (s) =>
    p.waitForFunction(
      (k) => JSON.parse(render_game_to_text()).shellCove?.stage === k,
      s,
      { timeout: 18000 },
    );
  async function ashore() {
    await stage("moored");
    await tap(btn("上岸探险"));
    await stage("shore");
  }
  async function chart(id) {
    await tap(btn("海湾地图"));
    await tap(p.locator('[data-cove-place="' + id + '"]'));
  }
  const near = (id) =>
    p.waitForFunction(
      (k) => JSON.parse(render_game_to_text()).shellCove?.near === k,
      id,
      { timeout: 25000 },
    );
  const screenshot = (k) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + k + ".jpg", out).pathname,
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    await tap(p.locator("#time"));
    await tap(p.locator('[data-time="day"]'));
    if (touch) {
      await tap(p.locator("#map"));
      await tap(p.locator('[data-place="shellport"]'));
      await tap(btn("乘船去贝壳湾"));
    } else await go();
    await stage("crossing");
    await p.waitForTimeout(1300);
    await screenshot("ferry");
    if (!touch)
      await p.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await ashore();
    const pos = (await read()).shellCove.position;
    await p.keyboard.down("w");
    await p.waitForTimeout(340);
    await p.keyboard.up("w");
    const moved = (await read()).shellCove.position;
    assert.ok(Math.hypot(pos[0] - moved[0], pos[2] - moved[2]) > 0.3);
    await tap(btn("海湾地图"));
    assert.ok(
      await p.locator(".cove-base").evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth >= 640;
      }),
    );
    await screenshot("chart");
    await tap(p.locator('[data-cove-place="fan"]'));
    await near("fan");
    await tap(btn("拾起扇贝"));
    assert.deepEqual((await read()).shellCove.pieces, ["fan"]);
    await tap(btn("回乐园码头"));
    assert.equal((await read()).shellCove, null);
    await p.reload();
    await ready();
    await go();
    await ashore();
    assert.deepEqual((await read()).shellCove.pieces, ["fan"]);
    for (const [id, name] of [
      ["star", "星纹贝"],
      ["spiral", "螺壳"],
    ]) {
      await chart(id);
      await near(id);
      await screenshot(id);
      await tap(btn("拾起" + name));
    }
    await chart("light");
    await near("light");
    await tap(btn("点亮灯塔"));
    assert.ok((await read()).shellCove.lit);
    await tap(p.locator("#time"));
    await tap(p.locator('[data-time="night"]'));
    await screenshot("beacon");
    await tap(btn("上灯塔看海"));
    await stage("balcony");
    await p.waitForTimeout(800);
    await screenshot("lookout");
    await tap(btn("拍灯塔明信片"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.shell-cove-postcard.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await tap(btn("回到海滩"));
    await tap(btn("回乐园码头"));
    const at = (await read()).position;
    assert.ok(Math.abs(at[0] + 12.5) < 0.1);
    await tap(p.locator("#journal"));
    assert.equal(await p.locator('[data-stamp="shellcove"].earned').count(), 1);
    assert.equal(
      await p.getByAltText("从点亮的海湾灯塔看潮水和沙滩").count(),
      1,
    );
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
  console.log(
    "Ferry arrival, gangway, free walking, bay chart, three shells, resumed collection, lighthouse, balcony photograph and return to the park passed.",
  );
} finally {
  await browser.close();
}
