import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/game-shelf/", import.meta.url);
await mkdir(out, { recursive: true });
async function test(touch) {
  const ctx = await browser.newContext({
    viewport: touch ? { width: 360, height: 720 } : { width: 940, height: 650 },
    hasTouch: touch,
    isMobile: touch,
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const press = (l) => (touch ? l.tap() : l.click()),
    btn = (pg, label) => pg.getByRole("button", { name: label, exact: true }),
    tiles = (pg) => pg.locator(".game-card:visible"),
    ready = (pg) =>
      pg.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const url = process.env.PARK_URL || "http://127.0.0.1:5198";
  try {
    await p.goto(url);
    await ready(p);
    await press(p.locator("#playmenu"));
    const rides = await p.locator('.game-card[data-game-group="去兜风"]').count();
    await press(btn(p, "找游戏"));
    const input = p.getByRole("searchbox", { name: "搜索游戏" });
    assert.ok(await input.evaluate((e) => e === document.activeElement));
    await input.fill("下雪");
    assert.deepEqual(
      (await tiles(p).allTextContents()).sort(),
      ["雪谷双道雪橇", "雪地朋友", "四季山谷缆车", "松铃冰刀画","红松鼠的藏果林"].sort(),
    );
    await press(btn(p, "去兜风"));
    assert.equal(await tiles(p).count(), 2);
    await input.fill("海浪铅笔");
    await p.getByText("没有找到，换个词试试").waitFor();
    if (touch) await press(btn(p, "收起"));
    else await p.keyboard.press("Escape");
    assert.ok(await p.locator("dialog[open]").count());
    assert.equal(await tiles(p).count(), rides);
    await press(btn(p, "收藏"));
    assert.equal(await tiles(p).count(), 0);
    await press(btn(p, "挑选收藏"));
    await press(btn(p, "四季山谷缆车"));
    await press(btn(p, "海湾星灯船会"));
    assert.equal(
      await btn(p, "海湾星灯船会").getAttribute("aria-pressed"),
      "true",
    );
    await press(btn(p, "选好了"));
    assert.equal(await tiles(p).count(), 2);
    await p.screenshot({
      path: new URL(
        (safari ? "webkit" : touch ? "touch" : "desktop") + "-stars.jpg",
        out,
      ).pathname,
    });
    if (!touch) {
      const other = await ctx.newPage();
      await other.goto(url);
      await ready(other);
      await press(other.locator("#playmenu"));
      await press(btn(other, "收藏"));
      await press(btn(other, "挑选收藏"));
      await press(btn(other, "雪谷双道雪橇"));
      await p.waitForFunction(
        () =>
          document.querySelectorAll(".game-card:not([hidden])").length === 3,
      );
      await other.close();
    }
    await p.reload();
    await ready(p);
    await press(p.locator("#playmenu"));
    await press(btn(p, "收藏"));
    assert.equal(await tiles(p).count(), touch ? 2 : 3);
    await press(btn(p, "挑选收藏"));
    await press(btn(p, "海湾星灯船会"));
    await press(btn(p, "选好了"));
    assert.equal(await btn(p, "海湾星灯船会").count(), 0);
    await press(btn(p, "四季山谷缆车"));
    await btn(p, "发车去枫岭站").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
try {
  if (!safari) await test(false);
  await test(true);
  console.log(
    "Name and seasonal search, filters, empty states, keyboard dismissal, editable favorites, cross-tab refresh, persistence and launch passed.",
  );
} finally {
  await browser.close();
}
