import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/motor-roadbook/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function tour(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (el) => (touch ? el.tap() : el.click()),
    btn = (name) => page.getByRole("button", { name, exact: true });
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const entered = async (first) => {
    if (touch) {
      await click(page.locator("#journal"));
      await click(btn("骑行路书"));
    } else {
      await click(page.locator("#playmenu"));
      await click(page.locator("[data-motor-trail]"));
    }
    assert.equal(
      await page.locator(".roadbook-strip img").count(),
      first ? 0 : 1,
    );
    await click(btn(first ? "从城堡出发" : "继续收集"));
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await click(page.locator("#time"));
    await click(page.locator('[data-time="dawn"]'));
    await entered(true);
    for (const [i, [id, name]] of [
      ["roadcrown", "城堡皇冠"],
      ["roadbell", "林间双铃"],
      ["roadwheel", "山谷风轮"],
    ].entries()) {
      if (i === 1) {
        await page.reload();
        await ready();
        await entered(false);
      }
      await page.waitForFunction(
        (k) => {
          const b = JSON.parse(render_game_to_text()).roadbook;
          return b?.settled && b.next === k;
        },
        id,
        { timeout: 45000 },
      );
      const s = await state();
      assert.ok(s.outing.paused && s.outing.id === "motor");
      await page.waitForTimeout(650);
      const a = await state();
      assert.ok(
        Math.hypot(
          a.position[0] - s.position[0],
          a.position[2] - s.position[2],
        ) < 0.2,
      );
      if (i === 1) {
        await click(btn("调整载具镜头"));
        await page.locator("[data-view-angle]").fill("15");
        await click(btn("继续骑行"));
      }
      await page.screenshot({
        path: new URL((touch ? "touch-" : "desktop-") + id + ".jpg", out)
          .pathname,
      });
      if (i === 0 && !touch)
        await page.screenshot({
          path: new URL("cover.jpg", out).pathname,
          style: "body > :not(#park){visibility:hidden!important}",
        });
      await click(btn("拍下" + name));
      await page.waitForFunction(
        (k) =>
          localStorage
            .getItem("zoo-topia." + k + "-postcard.v1")
            ?.startsWith("data:image/jpeg"),
        id,
      );
    }
    assert.ok((await state()).roadbook.done);
    await click(btn("翻开骑行路书"));
    assert.equal(await page.locator(".roadbook-strip img").count(), 3);
    await page.screenshot({
      path: new URL(touch ? "book-touch.jpg" : "book.jpg", out).pathname,
    });
    const waiting = page.waitForEvent("download");
    await click(btn("保存骑行路书"));
    const d = await waiting;
    assert.equal(d.suggestedFilename(), "Zoo Topia 动物乌托邦-和爸爸的骑行路书.png");
    const buffer = await readFile(await d.path());
    assert.equal(buffer.readUInt32BE(16), 1560);
    assert.ok(buffer.readUInt32BE(20) > 580 && buffer.readUInt32BE(20) < 1390);
    if (!touch) await d.saveAs(new URL("trip.png", out).pathname);
    await click(page.locator("#close"));
    await click(btn("下车走走"));
    assert.equal((await state()).roadbook, null);
    await click(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="motortrail"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([tour(false), tour(true)]);
  console.log(
    "Three scenic stops, chosen camera, partial resume, photos, earned travel book, downloadable triptych and dismount passed.",
  );
} finally {
  await browser.close();
}
