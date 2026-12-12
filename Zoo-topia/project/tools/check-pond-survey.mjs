import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/pond-survey/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const habitats = ["水草丛", "沉木旁", "卵石滩"],
  animals = ["fish", "shrimp", "turtle"];
async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().includes("Shader Error"))
      errors.push(msg.text());
  });
  const press = (b) => (touch ? b.tap() : b.click());
  const open = async () => {
    await press(page.locator("#playmenu"));
    await press(page.locator('[data-station="pond"]'));
  };
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const options = page.locator("#gamekeys button");
  const saved = (kind) =>
    page.waitForFunction(
      (k) =>
        localStorage
          .getItem("zoo-topia.pond-" + k + "-postcard.v1")
          ?.startsWith("data:image/jpeg;base64,"),
      kind,
      { timeout: 6000 },
    );
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="pond"]'));
      await press(page.getByRole("button", { name: "进入观察舱" }));
    } else await open();
    for (let i = 0; i < 3; i++) {
      if (i === 1) {
        await page.reload();
        await ready();
        await open();
        assert.equal(await options.nth(i).getAttribute("aria-pressed"), "true");
      }
      if (touch) await press(options.nth(i));
      else await page.keyboard.press(String(i + 1));
      assert.equal(
        await options.nth(i).getAttribute("aria-label"),
        habitats[i],
      );
      await page.waitForTimeout(1250);
      await page.screenshot({
        path: new URL(
          (touch ? "touch-" : "desktop-") + animals[i] + ".jpg",
          out,
        ).pathname,
      });
      if (!touch && i === 0)
        await page.screenshot({
          path: new URL("cover.jpg", out).pathname,
          style: "body > :not(#park){visibility:hidden!important}",
        });
      if (i === 1 && !touch) await page.mouse.click(490, 340);
      else if (touch) await press(page.locator("#act"));
      else await page.keyboard.press("e");
      await saved(animals[i]);
    }
    await press(page.locator("#leave"));
    await press(page.locator("#journal"));
    assert.equal(await page.locator('[data-stamp="pond"].earned').count(), 1);
    for (const name of [
      "金鱼在水草丛里摆尾",
      "沉木旁伸着长须的河虾",
      "小龟在卵石滩上划水",
    ])
      assert.equal(await page.getByAltText(name).count(), 1);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Three underwater habitats, animal picking, resume, photographs and stamp passed on desktop and touch.",
  );
} finally {
  await browser.close();
}
