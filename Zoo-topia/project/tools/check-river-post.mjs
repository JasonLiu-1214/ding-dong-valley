import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/river-post/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const key = "zoo-topia.river-post.v1";
async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 700 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const press = (node) => (touch ? node.tap() : node.click());
  const button = (name) => page.getByRole("button", { name, exact: true });
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const open = async () => {
    await press(page.locator("#playmenu"));
    await press(button("河岸邮局"));
  };
  const count = () => page.locator("[data-ink-pad] .ink-seal").count();
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await ready();
    if (touch) {
      await press(page.locator("#map"));
      await press(page.locator('[data-place="cruise"]'));
      await press(button("河岸邮局"));
    } else await open();
    assert.equal(await button("坐船送信").isDisabled(), true);
    await press(button("冬日雪人"));
    await press(button("叶子"));
    const pad = page.locator("[data-ink-pad]");
    const box = await pad.boundingBox();
    if (touch)
      await page.touchscreen.tap(
        box.x + box.width * 0.2,
        box.y + box.height * 0.7,
      );
    else {
      await pad.focus();
      await page.keyboard.press("Space");
    }
    const stampAt = async (x, y) => {
      const [cx, cy] = await pad.evaluate(
        (el, [x, y]) => {
          const r = el.getBoundingClientRect();
          return [
            r.left + el.clientLeft + el.clientWidth * x,
            r.top + el.clientTop + el.clientHeight * y,
          ];
        },
        [x, y],
      );
      if (touch) await page.touchscreen.tap(cx, cy);
      else await page.mouse.click(cx, cy);
    };
    for (const [x, y] of [
      [0.32, 0.76],
      [0.42, 0.72],
      [0.51, 0.79],
      [0.66, 0.82],
      [0.81, 0.82],
      [0.21, 0.79],
    ])
      await stampAt(x, y);
    assert.equal(await count(), 6);
    await press(button("撤回一枚"));
    assert.equal(await count(), 5);
    await press(button("爱心"));
    await stampAt(0.75, 0.38);
    await page.screenshot({
      path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
    });
    await press(button("坐船送信"));
    await press(button("回到码头"));
    assert.equal(
      await page.evaluate((k) => localStorage.getItem(k), key),
      null,
    );
    await page.reload();
    await ready();
    await open();
    assert.equal(await count(), 6);
    assert.equal(await button("冬日雪人").getAttribute("aria-pressed"), "true");
    await press(button("坐船送信"));
    await page
      .getByRole("dialog", { name: "小兔的回信" })
      .waitFor({ timeout: 60000 });
    const reply = page.locator(".mail-reply");
    assert.match(await reply.innerText(), /松果/);
    const saved = await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      key,
    );
    assert.equal(saved.length, 1);
    assert.equal(saved[0].scene, "snow");
    assert.equal(saved[0].marks.length, 6);
    assert.ok(
      Math.abs(saved[0].marks[5].x - 75) < 1 &&
        saved[0].marks[5].seal === "heart",
    );
    await press(button("收好回信"));
    await page.reload();
    await ready();
    await press(page.locator("#journal"));
    assert.equal(await page.locator(".mail-album .ink-seal").count(), 6);
    assert.equal(
      await page
        .locator(".stamp.earned")
        .filter({ hasText: "河岸小邮差" })
        .count(),
      1,
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
  console.log(
    "Both river post offices passed choice, placement, undo, cancellation, delivery and persisted reply checks.",
  );
} finally {
  await browser.close();
}
