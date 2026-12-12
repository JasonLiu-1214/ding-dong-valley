import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/window-art/", import.meta.url);
await mkdir(out, { recursive: true });
async function play(phone) {
  const ctx = await browser.newContext({
    viewport: phone
      ? { width: 375, height: 750 }
      : { width: 1040, height: 690 },
    hasTouch: phone,
    isMobile: phone,
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (l) => (phone ? l.tap() : l.click()),
    btn = (name) => p.getByRole("button", { name, exact: true }),
    glass = p.locator(".glass-frame canvas"),
    name = safari ? "webkit" : phone ? "touch" : "desktop";
  const imageAt = async () =>
    glass.evaluate((c) => {
      const g = c.getContext("2d");
      return Array.from(
        g.getImageData(
          Math.floor(c.width * 0.5),
          Math.floor(c.height * 0.52),
          1,
          1,
        ).data,
      ).slice(0, 3);
    });
  const delta = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0);
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    assert.equal(await btn("在窗上画画").count(), 0);
    await tap(p.locator("#time"));
    await tap(p.locator('[data-time="' + (phone ? "snow" : "dawn") + '"]'));
    await tap(p.locator("#playmenu"));
    await tap(
      p.locator(
        '[data-station="' + (phone ? "sailplane" : "harbourpilot") + '"]',
      ),
    );
    await tap(btn(phone ? "坐进滑翔舱" : "坐进驾驶台"));
    await tap(btn("在窗上画画"));
    await glass.waitFor();
    const untouched = await imageAt(),
      digest = () => glass.evaluate((c) => c.toDataURL());
    const original = await digest(),
      r = await glass.boundingBox();
    assert.ok(r.width > 163 && r.height > 115);
    const x = r.x + r.width * 0.5,
      y = r.y + r.height * 0.52;
    await tap(btn("手套"));
    if (phone && !safari) {
      const cdp = await ctx.newCDPSession(p),
        send = (type, pts) =>
          cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
      await send("touchStart", [{ x: x - r.width * 0.15, y, id: 1 }]);
      for (let i = 0; i <= 12; i++)
        await send("touchMove", [
          { x: x + r.width * ((i / 12) * 0.3 - 0.15), y, id: 1 },
        ]);
      await send("touchEnd", []);
    } else if (phone) await p.touchscreen.tap(x, y);
    else {
      await p.mouse.move(x - r.width * 0.17, y);
      await p.mouse.down();
      await p.mouse.move(x + r.width * 0.17, y, { steps: 14 });
      await p.mouse.up();
    }
    await p.waitForTimeout(90);
    const clear = await imageAt();
    assert.ok(delta(clear, untouched) > 18, JSON.stringify([clear, untouched]));
    await tap(btn("撤回"));
    assert.equal(await digest(), original);
    await glass.focus();
    await p.keyboard.down("Space");
    for (let i = 0; i < 6; i++) await p.keyboard.press("ArrowLeft");
    await p.keyboard.up("Space");
    await p.waitForTimeout(65);
    const marked = await digest();
    assert.notEqual(marked, original);
    await tap(btn("呼一口气"));
    assert.notEqual(await digest(), marked);
    await tap(btn("撤回"));
    assert.equal(await digest(), marked);
    await tap(btn(phone ? "描一朵云" : "描一艘小船"));
    await p.screenshot({ path: new URL(name + "-drawing.jpg", out).pathname });
    await tap(btn("拍下窗画"));
    const title = phone ? "雪窗上的云" : "海上小船";
    await p.locator(".photo-name input").fill(title);
    await tap(btn("收进相册"));
    await p.locator(".roll-detail img").waitFor();
    const actual = await p
      .locator(".roll-detail img")
      .evaluate((i) => [i.naturalWidth, i.naturalHeight]);
    assert.ok(actual.every((n) => n > 200));
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await tap(p.locator("#journal"));
    await tap(btn("随拍相册"));
    await tap(p.getByRole("button", { name: title }));
    await p.locator(".roll-detail img").waitFor();
    assert.equal(
      await p.locator(".roll-detail img").getAttribute("alt"),
      title,
    );
    assert.deepEqual(errors, []);
    console.log(
      name,
      actual,
      "window drawing, glass removal and redeposit, reversible marks, keyboard, private album persistence",
      untouched,
      clear,
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const kind of safari ? [true] : [false, true]) await play(kind);
} finally {
  await browser.close();
}
