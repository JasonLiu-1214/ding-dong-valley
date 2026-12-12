import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/itinerary/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 375, height: 720 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const button = (name) => page.getByRole("button", { name, exact: true }),
    press = (b) => (touch ? b.tap() : b.click()),
    read = () =>
      page.evaluate(() => JSON.parse(render_game_to_text()).itinerary);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const ready = () =>
      page.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    map = () => press(page.locator("#map"));
  const snap = (id) =>
    page.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + id + ".jpg", out)
        .pathname,
    });
  const choose = (id) => press(page.locator('[data-route-place="' + id + '"]'));
  const title = touch ? "小兔去兜风" : "云朵 & 小船 <小兔>";
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await map();
    await press(button("排路线"));
    assert.ok(await page.locator("[data-route-start]").isDisabled());
    await press(button("海陆空一日游"));
    assert.equal(await page.locator(".route-stops li").count(), 3);
    await press(page.locator('[data-remove="motor"]'));
    await choose("castle");
    await choose("bridge");
    await press(page.locator('[data-earlier="castle"]'));
    await press(page.locator('[data-earlier="castle"]'));
    await press(page.locator('[data-remove="bridge"]'));
    assert.deepEqual(
      await page.locator(".route-stops li>span").allTextContents(),
      ["兔兔城堡", "星河游轮码头", "云朵飞行场"],
    );
    await page.locator("#route-name").fill(title);
    await press(button("回地图"));
    await press(button("排路线"));
    assert.equal(await page.locator("#route-name").inputValue(), title);
    await snap("plan");
    await press(button("出发"));
    assert.equal((await read()).index, 0);
    await press(page.locator("[data-guide-follow]"));
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).itinerary?.index === 1,
      null,
      { timeout: 30000 },
    );
    await page.waitForFunction(
      () => !JSON.parse(render_game_to_text()).walkingGuide,
      null,
      { timeout: 10000 },
    );
    assert.equal((await read()).moving, false);
    // Playing at a destination does not start the next leg or prematurely issue the ticket.
    await page.reload();
    await ready();
    let trip = await read();
    assert.equal(trip.index, 1);
    assert.deepEqual(trip.stops, ["castle", "cruise", "plane"]);
    await map();
    await snap("next");
    await press(button("直接到站"));
    assert.equal((await read()).index, 2);
    await press(page.locator("#act"));
    assert.equal(
      await page.evaluate(() => JSON.parse(render_game_to_text()).voyage),
      "cruise",
    );
    assert.equal((await read()).moving, false);
    await map();
    await press(button("直接到站"));
    assert.equal(await read(), null);
    await press(page.locator("#journal"));
    await press(button("我的游园票"));
    assert.equal(await page.locator(".route-ticket h3").textContent(), title);
    assert.equal(await page.locator(".ticket-stations li").count(), 3);
    const wait = page.waitForEvent("download");
    await press(button("保存游园票"));
    const download = await wait;
    const file = new URL((touch ? "touch" : "desktop") + "-ticket.png", out)
      .pathname;
    await download.saveAs(file);
    const png = await readFile(file);
    assert.equal(png.readUInt32BE(16), 1360);
    assert.equal(png.readUInt32BE(20), 620);
    assert.ok(png.length > 80000);
    await snap("album");
    await page.reload();
    await ready();
    await press(page.locator("#journal"));
    await press(button("我的游园票"));
    assert.equal(await page.locator(".route-ticket").count(), 1);
    await press(button("去地图排路线"));
    await press(button("海陆空一日游"));
    await press(button("出发"));
    await page.locator("#walk-guide").waitFor();
    await map();
    await press(button("排路线"));
    await press(button("结束当前路线"));
    assert.equal(await read(), null);
    assert.equal(await page.locator("#walk-guide").isHidden(), true);
    await press(page.locator("[data-aerial]"));
    await map();
    await press(button("排路线"));
    for (const id of ["motor", "cruise", "plane"]) await choose(id);
    await choose("bridge");
    await press(button("出发"));
    assert.equal(await read(), null);
    assert.ok(await page.locator("#walk-guide").isHidden());
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  await visit(false);
  await visit(true);
  console.log(
    "Custom routes, reordering, walking to the first stop, mid-trip reload, cruise boarding, direct arrival, ticket album and PNG export passed.",
  );
} finally {
  await browser.close();
}
