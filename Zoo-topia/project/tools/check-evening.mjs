import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const dir = new URL("../output/playwright/evening/", import.meta.url);
await mkdir(dir, { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const travel = async (id) => {
    await page.locator("#map").click();
    await page
      .locator('#sheetbody [data-place="' + id + '"]')
      .last()
      .click();
  };
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const shot = (name) =>
    page.screenshot({
      path: new URL(name + ".jpg", dir).pathname,
      quality: 91,
      style:
        "header,footer,#location,#controls,#status,#pad,#message{visibility:hidden!important}",
    });
  await travel("balloons");
  await page.getByRole("button", { name: "放飞气球" }).click();
  await page.waitForTimeout(850);
  assert.equal((await state()).balloons, 1);
  await shot("release");
  await page.locator("#time").click();
  await page.locator('[data-time="day"]').click();
  await travel("overlook");
  await page.getByRole("button", { name: "看落日" }).click();
  await page.waitForTimeout(750);
  await shot("sun");
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).sunset > 23,
    null,
    { timeout: 95000 },
  );
  await shot("afterglow");
  await page.getByRole("button", { name: "结束观景" }).click();
  assert.equal((await state()).time, "day");
  assert.equal((await state()).sunset, null);
  assert.deepEqual(errors, []);
  console.log(
    "Verified balloon release, moving sunset, return to daytime and clean WebGL console.",
  );
} finally {
  await browser.close();
}
