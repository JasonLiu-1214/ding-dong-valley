import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/park-camera/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const url = process.env.PARK_URL || "http://127.0.0.1:5198/";
async function visit(touch, blocked = false) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    isMobile: touch,
    hasTouch: touch,
    acceptDownloads: true,
  });
  if (blocked)
    await page.addInitScript(() => {
      Object.defineProperty(window, "indexedDB", {
        value: {
          open() {
            throw new DOMException("Storage disabled", "SecurityError");
          },
        },
      });
    });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = (b) => (touch ? b.tap() : b.click());
  const btn = (n) => page.getByRole("button", { name: n, exact: true });
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const roll = async () => {
    await press(page.locator("#journal"));
    await press(btn("随拍相册"));
  };
  try {
    await page.goto(url);
    await ready();
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-outing="motor"]'));
    if (touch) await press(btn("游园相机"));
    else await page.keyboard.press("p");
    const preview = page.locator(".photo-mat canvas");
    await preview.waitFor();
    const paused = await state();
    await press(btn("方形"));
    await preview.focus();
    const before = await preview.evaluate((c) => c.toDataURL("image/jpeg"));
    const zoom = page.getByRole("slider");
    await zoom.focus();
    await page.keyboard.press("End");
    await preview.focus();
    await page.keyboard.press("ArrowRight");
    assert.notEqual(
      await preview.evaluate((c) => c.toDataURL("image/jpeg")),
      before,
    );
    assert.deepEqual((await state()).position, paused.position);
    const name = blocked ? "暂存的照片" : "枫叶与小摩托";
    await page.locator(".photo-name input").fill(name);
    await page.screenshot({
      path: new URL(
        blocked ? "blocked-composer.jpg" : touch ? "touch.jpg" : "desktop.jpg",
        out,
      ).pathname,
    });
    await press(btn("收进相册"));
    const link = page.locator(
      blocked ? "[data-local]:visible" : ".roll-detail a[href]",
    );
    await link.waitFor();
    const dl = page.waitForEvent("download");
    await press(link);
    const f = await dl;
    const data = await readFile(await f.path());
    assert.equal(f.suggestedFilename(), "Zoo Topia 动物乌托邦-" + name + ".jpg");
    assert.equal(data.readUInt16BE(0), 0xffd8);
    if (blocked) {
      assert.ok(
        (await page.locator(".photo-message").textContent()).includes(
          "先保存图片",
        ),
      );
      return;
    }
    const size = await page.locator(".roll-detail img").evaluate(async (im) => {
      await im.decode();
      return [im.naturalWidth, im.naturalHeight];
    });
    assert.equal(size[0], size[1]);
    assert.ok(size[0] >= 360);
    await press(btn("继续游园"));
    assert.equal((await state()).outing.id, "motor");
    await page.reload();
    await ready();
    await roll();
    await press(btn(name));
    const reloaded = await page
      .locator(".roll-detail a")
      .evaluate(async (a) =>
        Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer())),
      );
    assert.ok(data.equals(Buffer.from(reloaded)));
    await press(btn("移出相册"));
    await btn("撤销").waitFor();
    assert.equal(await page.locator(".roll-grid button").count(), 0);
    await press(btn("撤销"));
    await btn(name).waitFor();
    await press(btn(name));
    await press(btn("回相册"));
    if (!touch) {
      // Fill a second page with independent fixtures; the first shot must stay accessible.
      await page.evaluate(async () => {
        const db = await new Promise((res) => {
          const q = indexedDB.open("zoo-topia.photo-album", 1);
          q.onsuccess = () => res(q.result);
        });
        await new Promise((res, rej) => {
          const tx = db.transaction("photos", "readwrite"),
            store = tx.objectStore("photos");
          const get = store.get(1);
          get.onsuccess = () => {
            for (let i = 0; i < 12; i++) {
              const { id, ...m } = get.result;
              store.add({ ...m, title: "测试相册" + i });
            }
          };
          tx.oncomplete = res;
          tx.onabort = rej;
        });
        db.close();
      });
      await press(btn("回手册"));
      await press(btn("随拍相册"));
      await btn("下一页").waitFor();
      assert.equal(await page.locator(".roll-grid button").count(), 12);
      await press(btn("下一页"));
      await btn(name).waitFor();
      await press(btn("上一页"));
      await btn("下一页").waitFor();
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  await visit(false, true);
  console.log(
    "Frozen ride, crops, naming, native downloads, album reopen, pagination, undo and storage fallback passed.",
  );
} finally {
  await browser.close();
}
