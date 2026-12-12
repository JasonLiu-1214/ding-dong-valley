import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const root = new URL("../output/playwright/", import.meta.url).pathname;
await mkdir(root, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--use-angle=metal", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1400, height: 940 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
try {
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await p.waitForLoadState("networkidle");
  for (const [id, label, steps, enter] of [
    ["castle", "兔兔城堡", 4],
    ["museum", "森林博物馆", 2],
    ["heart", "爱心灯台", 1],
    ["tree", "风铃树屋", 2],
    ["carousel", "旋转木马", 2],
    ["wheel", "星愿摩天轮", 2],
    ["house", "兔兔城堡", 1, "打开城堡大门"],
    ["museum-room", "森林博物馆", 2, "进入博物馆"],
  ]) {
    await p.locator("#map").click();
    await p
      .locator("#sheetbody")
      .getByRole("button", { name: label, exact: true })
      .click();
    if (enter)
      await p.getByRole("button", { name: enter, exact: true }).click();
    await p.locator("#lens").click();
    for (let i = 0; i < steps; i++) {
      if (i) await p.getByRole("button", { name: "下一处细节" }).click();
      await p.waitForTimeout(200);
      await p.screenshot({
        path: root + "look-" + id + "-" + (i + 1) + ".jpg",
        quality: 91,
      });
    }
    await p.getByRole("button", { name: "继续游园" }).click();
  }
  await p.locator("#overview").click();
  await p.getByRole("button", { name: "从石桥出发" }).click();
  await p.keyboard.down("ArrowUp");
  try {
    await p
      .getByRole("button", { name: "打开城堡大门" })
      .waitFor({ timeout: 45000 });
  } finally {
    await p.keyboard.up("ArrowUp");
  }
  await p.keyboard.press("e");
  await p.getByText("兔兔城堡 · 客厅",{exact:true}).waitFor();
  await p.getByRole("button", { name: "回到花园" }).click();
  assert.deepEqual(errors, []);
  console.log(
    "Passed: bridge-to-castle walk and door, eight exterior/interior locations, sixteen interactive detail views.",
  );
} finally {
  await browser.close();
}
