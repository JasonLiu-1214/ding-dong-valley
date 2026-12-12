import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/paper-melody/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"],
});
async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
    acceptDownloads: true,
  });
  await page.addInitScript(() => {
    window.playedStrips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (
        this.buffer?.sampleRate === 22050 &&
        this.buffer.numberOfChannels === 1
      )
        window.playedStrips.push(this.buffer.length);
      return start.apply(this, args);
    };
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const btn = (n) => page.getByRole("button", { name: n, exact: true }),
    press = (b) => (touch ? b.tap() : b.click()),
    ready = () =>
      page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const go = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator("[data-paper-studio]"));
    await page.getByRole("dialog",{name:"纸带八音盒"}).waitFor();
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    await go();
    assert.ok(await btn("装进音乐盒").isDisabled());
    assert.equal(await page.locator(".paper-score button").count(), 40);
    if (!touch) {
      const start = btn("第1拍，哆");
      await start.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Space");
      assert.equal(await btn("第2拍，哆").getAttribute("aria-pressed"), "true");
      await press(btn("撤一笔"));
      assert.ok(await btn("听一遍").isDisabled());
    }
    for (const [beat, note] of [
      [1, "哆"],
      [2, "咪"],
      [3, "嗦"],
      [4, "啦"],
      [5, "嗦"],
      [6, "咪"],
      [7, "来"],
      [8, "哆"],
      [1, "嗦"],
    ])
      await press(btn("第" + beat + "拍，" + note));
    await page.getByLabel("曲名", { exact: true }).fill("花园的脚步");
    await page.getByLabel("速度", { exact: true }).selectOption("132");
    await press(page.locator("#close"));
    await press(btn("编一卷纸带"));
    assert.equal(
      await page.getByLabel("曲名", { exact: true }).inputValue(),
      "花园的脚步",
    );
    if (await btn("打开声音").isVisible()) await press(btn("打开声音"));
    await press(btn("听一遍"));
    await page.waitForFunction(
      () => document.querySelectorAll(".beat-number.sounding").length === 1,
    );
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    if (!touch)
      await page
        .locator(".paper-reel")
        .screenshot({ path: new URL("cover.png", out).pathname });
    await press(btn("停下来"));
    async function exportMelody() {
      const download = page.waitForEvent("download");
      await press(btn("保存乐曲"));
      const file = await download;
      assert.equal(file.suggestedFilename(), "Zoo Topia 动物乌托邦-花园的脚步.wav");
      const bytes = await readFile(await file.path());
      assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
      assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
      assert.equal(bytes.readUInt32LE(24), 22050);
      assert.equal(bytes.length, 44 + bytes.readUInt32LE(40));
      let energy = 0;
      for (let i = 44; i < bytes.length; i += 2)
        energy += Math.abs(bytes.readInt16LE(i));
      assert.ok(energy > 1000000);
      return bytes;
    }
    const bell = await exportMelody();
    await page.getByLabel("音色", { exact: true }).selectOption("wood");
    const wood = await exportMelody();
    assert.ok(wood.length < bell.length);
    await press(btn("装进音乐盒"));
    assert.ok(
      (
        await page.locator(".paper-studio [role=status]").textContent()
      ).includes("装好了"),
    );
    await press(page.locator("#close"));
    await press(btn("转动音乐盒"));
    assert.ok(
      (await page.locator("#message").innerText()).includes("花园的脚步"),
    );
    const samples = (wood.length - 44) / 2;
    await page.waitForFunction((n) => window.playedStrips.includes(n), samples);
    await page.reload();
    await ready();
    await press(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="composer"].earned').count(),
      1,
    );
    await press(page.locator("#close"));
    await go();
    assert.equal(
      await page.locator('.paper-score [aria-pressed="true"]').count(),
      9,
    );
    assert.equal(
      await page.getByLabel("音色", { exact: true }).inputValue(),
      "wood",
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Eight-beat composition, chords, keyboard, draft, undo, two WAV exports, actual installed music-box playback and stamp passed.",
  );
} finally {
  await browser.close();
}
