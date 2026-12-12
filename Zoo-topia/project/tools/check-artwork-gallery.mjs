import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
    acceptDownloads: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await ready();
  await page.locator("#journal").tap();
  assert.equal(await page.locator("[data-show-gallery]").count(), 0);
  // Exercise photos and rubbings written by earlier versions with the original keys.
  const jpeg = await page.evaluate(async () => {
    const img = new Image();
    img.src = "/rebuilt/game-covers/picnic.webp";
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 210;
    c.getContext("2d").drawImage(img, 0, 0);
    const jpg = c.toDataURL("image/jpeg");
    localStorage.setItem("zoo-topia.picnic-postcard.v1", jpg);
    localStorage.setItem(
      "zoo-topia.leaf-album.v1",
      JSON.stringify([{ kind: "maple", image: jpg }]),
    );
    localStorage.setItem(
      "zoo-topia.river-post.v1",
      JSON.stringify([
        {
          scene: "snow",
          marks: [
            { seal: "star", x: 75, y: 62 },
            { seal: "heart", x: 29, y: 33 },
          ],
        },
      ]),
    );
    return jpg;
  });
  await page.reload();
  await ready();
  await page.locator("#journal").tap();
  await page.locator("[data-show-gallery]").tap();
  const gallery = page.getByRole("dialog", { name: "我的作品" });
  await gallery.waitFor();
  assert.equal(await gallery.locator(".expand-art").count(), 3);
  for (const which of ["回信", "拓印", "野餐"]) {
    const selector =
      which === "回信"
        ? ".mail-album .expand-art"
        : which === "拓印"
          ? ".leaf-album .expand-art"
          : ".postcard .expand-art";
    await gallery.locator(selector).tap();
    const link = page.locator(".save-art[href]");
    await link.waitFor();
    const capture = page.waitForEvent("download");
    await link.tap();
    const download = await capture;
    assert.match(download.suggestedFilename(), /Zoo Topia 动物乌托邦.*\.jpg$/);
    const bytes = await readFile(await download.path());
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    if (which === "回信") {
      const size = await link.evaluate(async (a) => {
        const im = new Image();
        im.src = a.href;
        await im.decode();
        return [im.width, im.height];
      });
      assert.deepEqual(size, [960, 570]);
      assert.ok(bytes.length > 10000);
    } else {
      assert.equal(
        createHash("sha256").update(bytes).digest("hex"),
        createHash("sha256")
          .update(Buffer.from(jpeg.split(",")[1], "base64"))
          .digest("hex"),
      );
    }
    await page.locator("[data-back-gallery]").tap();
    assert.ok(
      await gallery
        .locator(selector)
        .evaluate((el) => el === document.activeElement),
    );
  }
  await page.locator("[data-back-journal]").tap();
  assert.ok(
    await page
      .locator("[data-show-gallery]")
      .evaluate((el) => el === document.activeElement),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Legacy art, all three JPEG downloads, full letter size and focus restoration passed.",
  );
} finally {
  await browser.close();
}
