import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const out = new URL("../output/playwright/cloud-hunt/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const page = await browser.newPage({
    viewport: touch
      ? { width: 393, height: 852 }
      : { width: 1080, height: 720 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = async (node) => (touch ? node.tap() : node.click());
  const playGame = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator("[data-cloud-hunt]"));
  };
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await playGame();
    const choices = page.locator("#cloud-picks");
    const seen = new Set();
    for (let round = 1; round <= 3; round++) {
      await choices.waitFor({ timeout: 90000 });
      const text = await page.locator("#status").innerText();
      assert.ok(text.includes(round + " / 3"));
      const animal = ["云兔", "鲸鱼", "云蜗牛"].find((s) => text.includes(s));
      const name = animal === "鲸鱼" ? "云鲸" : animal;
      assert.ok(name && !seen.has(name));
      seen.add(name);
      const pick = choices.getByRole("button", { name: new RegExp(name) });
      await pick.waitFor();
      if (round === 1) {
        await page.waitForTimeout(800);
        await page.screenshot({
          path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
        });
        const wrong = choices.locator("button").filter({ visible: true });
        for (const node of await wrong.all()) {
          if (!(await node.getAttribute("aria-label")).includes(name)) {
            await press(node);
            break;
          }
        }
        assert.ok(await choices.isVisible());
        assert.ok(await page.locator("#message.show").isVisible());
      }
      if (!touch && round === 2)
        await page.keyboard.press(await pick.innerText());
      else if (round === 3) {
        await page.waitForTimeout(650);
        const r = await pick.boundingBox();
        const point = [r.x + r.width / 2, r.y - 24];
        if (touch) await page.touchscreen.tap(...point);
        else await page.mouse.click(...point);
      } else await press(pick);
      await choices.waitFor({ state: "hidden" });
    }
    await press(page.locator("#leave"));
    await press(page.locator("#journal"));
    assert.equal(
      await page
        .locator(".stamp.earned")
        .filter({ hasText: "云朵收藏" })
        .count(),
      1,
    );
    await page.reload();
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(page.locator("#journal"));
    assert.equal(
      await page
        .locator(".stamp.earned")
        .filter({ hasText: "云朵收藏" })
        .count(),
      1,
    );
    await press(page.locator("#close"));
    await playGame();
    await press(page.locator("#leave"));
    assert.ok(!(await choices.isVisible()));
    assert.deepEqual(errors, []);
    console.log(
      (touch ? "Touch" : "Desktop") +
        " found three different cloud animals, retried a miss, earned the stamp, reloaded and exited a fresh flight.",
    );
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
} finally {
  await browser.close();
}
