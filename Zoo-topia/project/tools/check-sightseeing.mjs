import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const output = new URL("../output/playwright/sightseeing/", import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 680 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  const read = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const travel = async (id) => {
    await page.locator("#map").click();
    await page.locator('[data-place="' + id + '"]').click();
  };
  const weather = async (id) => {
    await page.locator("#time").click();
    await page.locator('[data-time="' + id + '"]').click();
    assert.equal((await read()).time, id);
  };
  const shot = async (name) => {
    await page.screenshot({
      path: new URL(name + ".jpg", output).pathname,
      quality: 86,
    });
  };
  const arrival = () =>
    page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).voyage,
      null,
      { timeout: 180000 },
    );
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  for (const key of ["dawn", "autumn", "snow"]) {
    await weather(key);
    await shot(key);
  }
  await page.reload();
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  assert.equal((await read()).time, "snow");
  await travel("cruise");
  const start = (await read()).position;
  await button("登上星河游轮").click();
  await weather("autumn");
  await button("拉响汽笛").click();
  await shot("cruise");
  await button("乘客视角").click();
  await button("跟拍视角").click();
  await arrival();
  const opposite = (await read()).position;
  assert.ok(Math.abs(opposite[0] - start[0]) > 12);
  await button("登上星河游轮").click();
  await button("乘客视角").click();
  await page.waitForFunction((bankX) => {
    const state = JSON.parse(render_game_to_text());
    return state.voyage === "cruise" && state.position[0] < bankX - 3 &&
      state.camera.aim[0] < state.camera.position[0] - 3;
  }, opposite[0], { timeout: 15000 });
  await arrival();
  assert.ok(Math.abs((await read()).position[0] - start[0]) < 0.1);
  await weather("dawn");
  await page.locator("#playmenu").click();
  await page.locator('[data-voyage="plane"]').click();
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).position[1] > 13,
    null,
    { timeout: 90000 },
  );
  await shot("plane");
  await button("乘客视角").click();
  await button("拍航拍明信片").click();
  await page.waitForFunction(() =>
    localStorage
      .getItem("zoo-topia.air-postcard.v1")
      ?.startsWith("data:image/jpeg"),
  );
  await arrival();
  await page.locator("#journal").click();
  assert.equal(
    await page.locator(".stamp.earned").filter({ hasText: "星河船票" }).count(),
    1,
  );
  assert.equal(
    await page.locator(".stamp.earned").filter({ hasText: "云端飞行" }).count(),
    1,
  );
  assert.equal(
    await page.locator("figure img[alt='从双翼飞机拍下的乐园']").count(),
    1,
  );
  await page.locator("#close").click();
  await travel("plane");
  await button("乘坐双翼飞机").click();
  await button("回到机场").click();
  assert.equal((await read()).voyage, null);
  assert.deepEqual(errors, []);
  console.log(
    "Verified seasonal skies menu, seasonal renders and saved selection, both cruise berths, scenic flight, cameras, postcard, stamps and early exit.",
  );
} finally {
  await browser.close();
}
