import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { webkit } from "playwright";
const browser = await webkit.launch();
const out = new URL("../output/playwright/webkit-tour/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 1.5,
    hasTouch: true,
    isMobile: true,
  });
  const errors = [],
    shaders = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error"))
      shaders.push(m.text().slice(0, 1100));
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 120000 });
  const go = async (s) => {
    await p.locator("#playmenu").tap();
    await p.locator(s).tap();
  };
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await ready();
  await p.locator("#time").tap();
  await p.locator('[data-time="snow"]').tap();
  await go('[data-outing="motor"]');
  const center = async () =>
    p.evaluate(() => {
      const s = JSON.parse(render_game_to_text()),
        c = s.camera;
      const a =
        Math.atan2(c.position[0] - c.aim[0], c.position[2] - c.aim[2]) -
        s.outing.motorHeading;
      return Math.atan2(Math.sin(a), Math.cos(a));
    });
  await p.waitForTimeout(800);
  assert.ok(Math.abs(await center()) < 0.02);
  await p.screenshot({ path: new URL("winter-ride.jpg", out).pathname });
  await btn("游园相机").tap();
  await btn("横幅").tap();
  await btn("收进相册").tap();
  const pic = p.locator(".roll-detail img");
  await pic.waitFor();
  const dim = await pic.evaluate(async (im) => {
    await im.decode();
    return [im.naturalWidth, im.naturalHeight];
  });
  assert.ok(Math.abs(dim[0] / dim[1] - 1.5) < 0.005);
  await btn("继续游园").tap();
  await go('[data-station="pond"]');
  await p.waitForTimeout(1000);
  await btn("拍观察照").tap();
  await p.waitForFunction(() =>
    localStorage
      .getItem("zoo-topia.pond-fish-postcard.v1")
      ?.startsWith("data:image/jpeg"),
  );
  await p.screenshot({ path: new URL("underwater.jpg", out).pathname });
  await btn("继续游园").tap();
  await go('[data-station="woodrail"]');
  await btn("帮我接").tap();
  await btn("帮我接").tap();
  await btn("试着发车").tap();
  await p.waitForFunction(
    () => localStorage.getItem("zoo-topia.wood-rail-postcard.v1"),
    null,
    { timeout: 40000 },
  );
  await p.reload();
  await ready();
  await p.locator("#journal").tap();
  assert.ok(await p.locator('[data-stamp="woodrail"].earned').count());
  await btn("随拍相册").tap();
  await p.locator(".roll-grid button").first().waitFor();
  assert.equal(await p.locator(".roll-grid button").count(), 1);
  await p.locator("#close").tap();
  await p.locator("#time").tap();
  await p.locator("#park-minutes").fill("365");
  await p.locator("[data-clock-hold]").tap();
  const read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  assert.deepEqual((await read()).parkClock, { minute: 365, running: false });
  await go('[data-station="canallock"]');
  await btn("下游闸门").tap();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).canalLock?.gate[0] === 1,
  );
  await btn("开船进闸").tap();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).canalLock?.stage === "inside",
  );
  await btn("上船看看").tap();
  assert.ok((await read()).canalLock.aboard);
  await btn("继续游园").tap();
  await go('[data-station="skywriter"]');
  await btn("爱心").tap();
  await btn("让飞机来画").tap();
  await btn("加快飞行").tap();
  await btn("拍云画明信片").waitFor({ timeout: 55000 });
  await btn("拍云画明信片").tap();
  await p.waitForFunction(() =>
    localStorage
      .getItem("zoo-topia.skywriting-postcard.v1")
      ?.startsWith("data:image/jpeg"),
  );
  await btn("继续游园").tap();
  await go('[data-station="fireduet"]');
  await btn("月牙鼓").tap();
  assert.equal((await read()).fireflyDuet.beat, 1);
  await btn("花瓣铃").tap();
  assert.equal((await read()).fireflyDuet.beat, 2);
  await p.screenshot({ path: new URL("duet.jpg", out).pathname });
  await btn("继续游园").tap();
  await go('[data-station="whalewatch"]');
  await btn("开船出港").tap();
  await btn("举起望远镜").tap({ timeout: 35000 });
  await btn("帮我找鲸").tap();
  await btn("拍下观察照").tap();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).whaleWatch?.seen[0],
    null,
    { timeout: 30000 },
  );
  await btn("继续游园").tap();
  await go("[data-helmet-studio]");
  const preview = p.locator(".helmet-preview canvas");
  await preview.waitFor();
  const previewImage = () => preview.evaluate((c) => c.toDataURL());
  const before = await previewImage();
  await btn("珊瑚橘").tap();
  await p.waitForFunction(
    (old) =>
      document.querySelector(".helmet-preview canvas").toDataURL() !== old,
    before,
  );
  await btn("戴好去骑车").tap();
  assert.equal((await read()).ridingHelmet.paint, "coral");
  assert.deepEqual(errors, []);
  assert.deepEqual(shaders, []);
  console.log(
    "WebKit portrait snow, motorcycle framing, camera crops and album, pond JPEG and wooden railway persistence, day clock, canal lock, flight postcard and cooperative instruments, whale watching and helmet painting passed.",
  );
} finally {
  await browser.close();
}
