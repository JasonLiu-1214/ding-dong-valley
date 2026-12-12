import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await b.newPage({ viewport: { width: 900, height: 640 } }),
    requests = [],
    errors = [];
  const salon = /\/salon-shell(?:-[\w-]+)?\.js/,
    museum = /\/museum-atrium(?:-[\w-]+)?\.js/;
  p.on("request", (r) => {
    if (salon.test(r.url()) || museum.test(r.url())) requests.push(r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  const read = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const ready = () =>
    p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const pick = async (sel) => {
    await p.locator("#playmenu").click();
    await p.locator(sel).click();
  };
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await ready();
  assert.deepEqual(requests, []);
  let release;
  const delayed = new Promise((r) => (release = r));
  await p.route(salon, async (route) => {
    await delayed;
    await route.continue();
  });
  await pick("[data-paper-studio]");
  await p.locator(".station-loading").waitFor();
  await p.locator("#close").click();
  const arrived = p.waitForResponse((r) => salon.test(r.url()) && r.ok());
  release();
  await arrived;
  await p.waitForTimeout(350);
  assert.equal((await read()).zone, "out");
  assert.equal(await p.locator("#panel").evaluate((e) => e.open), false);
  await pick("[data-paper-studio]");
  await p.getByRole("dialog", { name: "纸带八音盒" }).waitFor();
  assert.equal((await read()).zone, "house");
  assert.equal(requests.filter((u) => salon.test(u)).length, 1);
  await p.locator("#close").click();
  await p.locator("#map").click();
  await p.locator('[data-place="museum"]').click();
  await p.route(museum, (r) => r.abort());
  await p.locator("#act").click();
  await btn("重新加载乐园").waitFor();
  assert.equal((await read()).zone, "out");
  await p.unroute(museum);
  await btn("重新加载乐园").click();
  await ready();
  await pick('[data-station="vitrail"]');
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).activity === "vitrail",
  );
  assert.equal((await read()).zone, "museum");
  await p.locator("#leave").click();
  await p.locator("#map").click();
  await p.locator('[data-place="castle"]').click();
  await p.locator("#act").click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).zone === "house",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Interiors stayed off initial load. Canceled composition, cached entry, failed/recovered museum, stained glass and castle doorstep all passed.",
  );
} finally {
  await b.close();
}
