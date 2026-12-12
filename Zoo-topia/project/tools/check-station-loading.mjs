import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const page = await browser.newPage();
const base = process.env.PARK_URL || "http://127.0.0.1:5198/";
const requests = [];
const errors = [];
const chunk = /\/(shell-cove|wood-rail|pond-survey|paper-glider|snow-sled|canal-lock|skywriting)(?:-[\w-]+)?\.js(?:\?|$)/;
page.on("request", (request) => {
  if (chunk.test(request.url())) requests.push(request.url());
});
page.on("pageerror", (error) => errors.push(error.message));
const ready = () =>
  page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
async function choose(id) {
  await page.locator("#playmenu").click();
  await page.locator('[data-station="' + id + '"]').click();
}
try {
  await page.goto(base);
  await ready();
  assert.equal(requests.length, 0);
  let resume;
  const delayed = new Promise((resolve) => (resume = resolve));
  await page.route(/\/shell-cove(?:-[\w-]+)?\.js/, async (route) => {
    await delayed;
    await route.continue();
  });
  await choose("shellcove");
  await page
    .getByRole("status", { name: "" })
    .filter({ hasText: "正在打开玩法" })
    .waitFor();
  await page.locator("#close").click();
  const arrived = page.waitForResponse(
    (r) => r.url().includes("/shell-cove") && r.ok(),
  );
  resume();
  await arrived;
  await choose("woodrail");
  await page.getByRole("button", { name: "试着发车", exact: true }).waitFor();
  assert.equal(
    await page.evaluate(() => JSON.parse(render_game_to_text()).shellCove),
    null,
  );
  await page.getByRole("button", { name: "继续游园", exact: true }).click();
  await choose("shellcove");
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).shellCove?.stage === "crossing",
  );
  assert.equal(requests.filter((x) => x.includes("/shell-cove")).length, 1);
  await page.getByRole("button", { name: "回乐园码头", exact: true }).click();
  const target = /\/pond-survey(?:-[\w-]+)?\.js/;
  await page.route(target, (r) => r.abort());
  await choose("pond");
  await page.getByRole("button", { name: "重新加载乐园" }).waitFor();
  await page.unroute(target);
  await page.getByRole("button", { name: "重新加载乐园" }).click();
  await ready();
  await choose("pond");
  await page.getByRole("button", { name: "拍观察照", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Optional worlds stayed outside startup. Canceled, cached, failed and recovered entries passed.",
  );
} finally {
  await browser.close();
}
