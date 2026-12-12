import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/picnic/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 680 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await page.locator("#playmenu").click();
  await page.locator("[data-picnic-trip]").click();
  await click("给花浇水");
  for (let i = 0; i < 3; i++) await click("浇水");
  await click("下一站 · 拔萝卜");
  await click("去拔胡萝卜");
  for (let i = 0; i < 3; i++) await click("拔起来");
  await page.reload();
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await page.locator("#journal").click();
  assert.equal(await page.locator(".picnic-route li.done").count(), 2);
  await page.locator("[data-picnic-next]").click();
  await click("分享胡萝卜");
  await click("合拍野餐明信片");
  await click("换个姿势");
  await page.waitForTimeout(400);
  await click("按下快门");
  await page.waitForFunction(() =>
    localStorage
      .getItem("zoo-topia.picnic-postcard.v1")
      ?.startsWith("data:image/jpeg"),
  );
  await page.screenshot({ path: new URL("picnic.jpg", out).pathname });
  await click("继续游园");
  await page.locator("#journal").click();
  assert.equal(
    await page.locator(".stamp.earned").filter({ hasText: "野餐合影" }).count(),
    1,
  );
  assert.ok(await page.locator("img[alt*=溪边野餐合影]").isVisible());
  assert.equal(await page.locator("[data-picnic-stop]").count(), 0);
  await page.locator("[data-picnic-next]").click();
  await click("继续游园");
  await page.locator("#journal").click();
  await page.locator("[data-picnic-stop]").click();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("zoo-topia.picnic-route.v1"),
    ),
    null,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed picnic route from a fresh save, resume after reload, group portrait, retake, album and route dismissal.",
  );
} finally {
  await browser.close();
}
