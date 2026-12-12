import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const output = new URL("../output/playwright/", import.meta.url).pathname;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--use-angle=metal", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 860 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
const base = process.env.PARK_URL || "http://127.0.0.1:5198/";
const btn = (name) => page.getByRole("button", { name, exact: true });
const press = async (name) => {
  await btn(name).click({ timeout: 12000 });
};
const shot = async (file) => {
  await page.screenshot({ path: output + file + ".jpg", quality: 90 });
};
const map = async (name) => {
  await page.locator("#map").click();
  await page
    .locator("#sheetbody")
    .getByRole("button", { name, exact: true })
    .click();
  await page.waitForTimeout(160);
};
const clickN = async (name, n) => {
  for (let i = 0; i < n; i++) await press(name);
};
const has = async (id) => {
  const earned = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("zoo-topia.passport.v1") || "[]"),
  );
  assert.ok(earned.includes(id), id + " stamp missing");
};
try {
  await page.goto(base);
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await page.waitForLoadState("networkidle");
  await shot("park");
  await press("从石桥出发");
  await shot("bridge");
  await page.keyboard.down("ArrowUp");
  await page.waitForTimeout(650);
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("Space");
  await map("兔兔城堡");
  await press("打开城堡大门");
  await page.waitForFunction(() => JSON.parse(render_game_to_text()).zone === "house");
  await page.keyboard.down("w");
  await page.waitForFunction(() => JSON.parse(render_game_to_text()).position[2] < 1.4);
  await page.keyboard.up("w");
  await page.keyboard.down("d");
  try {
    await btn("转动音乐盒").waitFor({ timeout: 14000 });
  } finally {
    await page.keyboard.up("d");
  }
  await press("转动音乐盒");
  await has("music");
  await shot("sitting-room");
  await press("回到花园");
  await map("蝴蝶花径");
  await press("寻找蝴蝶");
  await clickN("轻轻招手", 3);
  await has("garden");
  await map("浇花小圃");
  await press("给花浇水");
  await clickN("浇水", 3);
  await has("water");
  await map("胡萝卜菜园");
  await press("去拔胡萝卜");
  await clickN("拔起来", 3);
  await has("harvest");
  await map("溪边野餐");
  await press("分享胡萝卜");
  await has("feed");
  await map("爱心灯台");
  await press("点亮爱心");
  await has("heart");
  await map("纸船码头");
  await press("放一只纸船");
  await has("boat");
  await map("风铃树屋");
  await press("登上树屋");
  for (const n of [4, 5, 4]) {
    await clickN("向上走", n);
    await press("摇风铃");
  }
  await has("tree");
  await shot("treehouse");
  await press("回到树下");
  for (const [name, action, id] of [
    ["旋转木马", "骑旋转木马", "carousel"],
    ["山谷小火车", "搭乘小火车", "coaster"],
  ]) {
    await map(name);
    await press(action);
    await btn("回到站台").waitFor({ timeout: 35000 });
    await page.waitForTimeout(750);
    await shot(id);
    await press("回到站台");
    await btn(action).waitFor({ timeout: 45000 });
    await has(id);
  }
  await map("星愿摩天轮");
  await press("坐摩天轮");
  await btn("回到站台").waitFor({ timeout: 35000 });
  const until = Date.now() + 130000;
  while (
    Date.now() < until &&
    !(await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem("zoo-topia.passport.v1") || "[]",
      ).includes("wheel"),
    ))
  ) {
    await press("拍下山顶星");
    await page.waitForTimeout(700);
  }
  await has("wheel");
  await shot("wheel");
  await press("回到站台");
  await btn("坐摩天轮").waitFor({ timeout: 45000 });
  await map("森林博物馆");
  await press("进入博物馆");
  await press("拼出兔子星座");
  await clickN("点亮星星", 3);
  await has("museum");
  await shot("museum");
  await press("回到花园");
  await page.locator("#journal").click();
  assert.equal(await page.locator(".stamp.earned").count(), 12);
  await page.locator(".postcard img").evaluate(async (img) => {
    await img.decode();
    if (img.naturalWidth !== 560) throw Error("Postcard capture is missing");
  });
  await shot("passport");
  await press("关闭");
  await page.reload();
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  assert.equal(await page.locator("#count").innerText(), "12");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await shot("mobile");
  await page.locator("#map").click();
  assert.ok(await page.locator("#panel").isVisible());
  await mapMobile();
  assert.deepEqual(errors, []);
  console.log(
    "Passed: twelve stamps, both interiors, three rides, exploration, mobile map, saved progress, zero failed resources or runtime errors.",
  );
} finally {
  await browser.close();
}
async function mapMobile() {
  await page
    .locator("#sheetbody")
    .getByRole("button", { name: "纸船码头", exact: true })
    .click();
  await press("放一只纸船");
}
