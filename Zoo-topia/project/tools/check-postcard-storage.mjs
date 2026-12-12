import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const context=await browser.newContext();
const p = await context.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const base = process.env.PARK_URL || "http://127.0.0.1:5198/";
const ready = (page) =>
  page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
const btn = (page, name) => page.getByRole("button", { name, exact: true });
try {
  await p.goto(base);
  await ready(p);
  await p.locator("#playmenu").click();
  await p.locator('[data-voyage="plane"]').click();
  await btn(p, "拍航拍明信片").click();
  const plane = "zoo-topia.air-postcard.v1",
    fish = "zoo-topia.pond-fish-postcard.v1";
  await p.waitForFunction(
    (k) => localStorage.getItem(k)?.startsWith("data:image/jpeg"),
    plane,
  );
  const original = await p.evaluate((k) => localStorage.getItem(k), plane);
  const other = await p.context().newPage();
  await other.goto(base);
  await ready(other);
  await other.locator("#journal").click();
  await p.bringToFront();
  await btn(p, "回到机场").click();
  // Fill this isolated browser profile's real storage area to the origin limit.
  const fill = await p.evaluate(() => {
    let lo = 0,
      hi = 8 * 1024 * 1024;
    while (hi - lo > 1) {
      const m = (lo + hi) >>> 1;
      try {
        localStorage.setItem("test-padding", "x".repeat(m));
        lo = m;
      } catch {
        hi = m;
      }
    }
    return lo;
  });
  assert.ok(fill > 2e6);
  await p.locator("#playmenu").click();
  await p.locator('[data-station="pond"]').click();
  await btn(p, "拍观察照").waitFor();
  await p.waitForTimeout(1600);
  await btn(p, "拍观察照").click();
  await p.waitForFunction((k) => localStorage.getItem(k) === null, plane);
  const records = await p.evaluate(
    async ([a, b]) => {
      const db = await new Promise((res, rej) => {
        const q = indexedDB.open("zoo-topia.postcard-shelf", 1);
        q.onsuccess = () => res(q.result);
        q.onerror = () => rej(q.error);
      });
      const s = db.transaction("pictures").objectStore("pictures");
      const result = await Promise.all(
        [a, b].map(
          (k) =>
            new Promise((res) => {
              const q = s.get(k);
              q.onsuccess = () => res(q.result);
            }),
        ),
      );
      db.close();
      return result;
    },
    [plane, fish],
  );
  assert.equal(records[0], original);
  assert.ok(records[1].startsWith("data:image/jpeg"));
  assert.notEqual(records[1], original);
  await other.bringToFront();
  await other.waitForFunction(() =>
    [...document.querySelectorAll("#sheetbody img")].some(
      (im) => im.alt === "金鱼在水草丛里摆尾" && im.naturalWidth > 0,
    ),
  );
  await other.close();
  await p.reload();
  await ready(p);
  await p.locator("#journal").click();
  await p.getByAltText("金鱼在水草丛里摆尾").waitFor();
  assert.equal(
    await p.getByAltText("金鱼在水草丛里摆尾").getAttribute("src"),
    records[1],
  );
  assert.ok(
    await p
      .locator("#sheetbody img")
      .evaluateAll((imgs, v) => imgs.some((i) => i.src === v), original),
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("test-padding").length),
    fill,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Real full storage, transactional overflow, unaltered legacy JPEG, cross-tab journal and both photos after reload passed.",
  );
} finally {
  await browser.close();
}
