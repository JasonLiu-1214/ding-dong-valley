import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/park-rain/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function check(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 390, height: 780 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/Shader Error|VALIDATE_STATUS/.test(m.text()))
      errors.push(m.text().slice(0, 900));
  });
  const press = (b) => (touch ? b.tap() : b.click()),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    go = async (id) => {
      await press(p.locator("#map"));
      await press(p.locator('[data-place="' + id + '"]'));
    },
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const choice = async (sel) => {
    await press(p.locator("#time"));
    await press(p.locator(sel));
  };
  const shot = (n) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 93,
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await choice('[data-time="rain"]');
    assert.equal((await read()).rainUmbrella.open, false);
    await go("bridge");
    assert.deepEqual((await read()).rainUmbrella, {
      open: true,
      color: "mint",
    });
    assert.ok((await read()).seasonalTrail.pools > 0);
    await p.waitForTimeout(350);
    await shot("walk");
    await choice('[data-umbrella="peach"]');
    assert.deepEqual((await read()).rainUmbrella, {
      open: true,
      color: "peach",
    });
    await press(p.locator("#time"));
    assert.equal(
      await p.locator('[data-umbrella="peach"]').getAttribute("aria-pressed"),
      "true",
    );
    await press(p.locator('[data-umbrella="closed"]'));
    assert.equal((await read()).rainUmbrella.open, false);
    await choice('[data-umbrella="sky"]');
    await p.keyboard.down("w");
    await p.waitForTimeout(380);
    await p.keyboard.up("w");
    assert.ok((await read()).seasonalTrail.total > 0);
    await shot("pool");
    await go("castle");
    await press(p.locator("#act"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).zone === "house",
    );
    assert.equal((await read()).rainUmbrella.open, false);
    await go("motor");
    await press(p.locator("#act"));
    const ride = await read();
    assert.equal(ride.outing.id, "motor");
    assert.equal(ride.rainUmbrella.open, false);
    await p.waitForTimeout(850);
    await shot("motor");
    await p.reload();
    await ready();
    assert.equal((await read()).time, "rain");
    await go("garden");
    assert.deepEqual((await read()).rainUmbrella, { open: true, color: "sky" });
    await choice('[data-time="snow"]');
    assert.equal((await read()).rainUmbrella.open, false);
    assert.equal((await read()).seasonalTrail.pools, 0);
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await check(false);
  await check(true);
  console.log(
    "Drizzle, umbrella colors and closed state, puddles and step ripples, indoor and motorcycle stowage, reload and snow transition passed.",
  );
} finally {
  await browser.close();
}
