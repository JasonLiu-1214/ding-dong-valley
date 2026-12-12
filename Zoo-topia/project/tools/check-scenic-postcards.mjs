import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/scenic-postcards/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function view(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const press = (n) => (touch ? n.tap() : n.click());
  const button = (name) => page.getByRole("button", { name, exact: true });
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    await press(page.locator("#map"));
    await press(page.locator('[data-place="overlook"]'));
    for (const [key, action] of [
      ["rainbow", "看雨后彩虹"],
      ["aurora","看山间极光"],
      ["fireflies", "看山间萤火"],
    ]) {
      await press(page.locator("#time"));
      assert.equal(await page.locator(".skytimes [data-time]").count(), 12);
      const before = (await state()).position;
      await press(page.locator('[data-time="' + key + '"]'));
      assert.equal((await state()).time, key);
      assert.deepEqual((await state()).position, before);
      await press(button(action));
      await page.waitForTimeout(600);
      await page.screenshot({
        path: new URL(key + (touch ? "-touch" : "") + ".jpg", out).pathname,
      });
      await press(button("拍风景明信片"));
      await page.waitForFunction(
        (k) =>
          localStorage
            .getItem("zoo-topia." + k + "-postcard.v1")
            ?.startsWith("data:image/jpeg"),
        key,
      );
      await press(button("结束观景"));
      assert.equal((await state()).time, key);
    }
    await page.reload();
    await ready();
    assert.equal((await state()).time, "fireflies");
    await press(page.locator("#journal"));
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll(".postcard img")].length === 3 &&
        [...document.querySelectorAll(".postcard img")].every(
          (img) => img.complete && img.naturalWidth === 560,
        ),
    );
    assert.ok(await page.getByAltText("掠过山顶夜空的极光").isVisible());
    assert.ok(await page.getByAltText("雨后越过山顶的彩虹").isVisible());
    assert.ok(await page.getByAltText("在山间草坡飞舞的萤火虫").isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([view(false), view(true)]);
  console.log(
    "Three lookout scenes, explicit camera entry, weather persistence and three distinct saved postcards passed on desktop and touch.",
  );
} finally {
  await browser.close();
}
