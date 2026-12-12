import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const out = new URL("../output/playwright/game-picker/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});

async function play(touch) {
  const viewport = touch
    ? { width: 375, height: 720 }
    : { width: 1080, height: 720 };
  const page = await browser.newPage({
    viewport,
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = (node) => (touch ? node.tap() : node.click());
  const game = (name) => page.getByRole("button", { name, exact: true });
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await press(page.locator("#playmenu"));
    const dialog = page.getByRole("dialog", { name: "游园游戏" });
    await dialog.waitFor();
    const cards = dialog.locator(".game-card:visible");
    assert.equal(await cards.count(), 50);
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".game-card img")].every(
        (image) => image.complete && image.naturalWidth > 0,
      ),
    );
    const scroll = dialog.locator("#game-cards");
    assert.ok(
      await scroll.evaluate(
        (el) =>
          el.clientWidth >= el.scrollWidth && el.clientHeight < el.scrollHeight,
      ),
    );
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    await cards.last().scrollIntoViewIfNeeded();
    assert.ok(await scroll.evaluate((el) => el.scrollTop > 0));
    await press(game("去兜风"));
    assert.equal(await cards.count(), 20);
    assert.equal(await game("去兜风").getAttribute("aria-pressed"), "true");
    assert.equal(await scroll.evaluate((el) => el.scrollTop), 0);
    await press(game("玩挑战"));
    assert.equal(await cards.count(), 15);
    await press(game("动手做"));
    assert.equal(await cards.count(), 15);
    const tileGame = game("拼一扇花窗");
    if (touch) await press(tileGame);
    else {
      await tileGame.focus();
      await page.keyboard.press("Enter");
    }
    await dialog.waitFor({ state: "hidden" });
    await page.waitForFunction(
      () =>
        document.querySelector("#location span").textContent === "拼一扇花窗",
    );
    await press(page.locator("#leave"));
    await press(page.locator("#playmenu"));
    assert.equal(await cards.count(), 50);
    await press(game("去兜风"));
    await press(game("登上星河游轮"));
    await page.waitForFunction(() =>
      document.querySelector("#act").textContent.includes("汽笛"),
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "All 50 covers, scrolling, filters, keyboard and touch launches passed.",
  );
} finally {
  await browser.close();
}
