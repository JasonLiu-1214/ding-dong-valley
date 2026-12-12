import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/riding-helmet/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 375, height: 740 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      /Shader Error|readRenderTargetPixels|Framebuffer is incomplete/.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 700));
  });
  const btn = (n) => p.getByRole("button", { name: n, exact: true }),
    press = (b) => (touch ? b.tap() : b.click()),
    state = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const open = async () => {
    await press(p.locator("#playmenu"));
    await press(p.locator("[data-helmet-studio]"));
    await p.locator(".helmet-preview canvas").waitFor();
  };
  const image = () =>
    p
      .locator(".helmet-preview canvas")
      .evaluate((c) => c.toDataURL("image/png"));
  const snap = (n) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 94,
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await open();
    const cv = p.locator(".helmet-preview canvas");
    await p.waitForFunction(
      () => document.querySelector(".helmet-preview canvas").width > 300,
    );
    const first = await image();
    await press(btn("珊瑚橘"));
    await press(btn("小花"));
    await press(btn("抬起镜片"));
    await p.waitForTimeout(110);
    const second = await image();
    assert.notEqual(first, second);
    if (!touch)
      await writeFile(
        new URL("cover.png", out),
        Buffer.from(second.split(",")[1], "base64"),
      );
    await press(btn("向右转"));
    await p.waitForTimeout(130);
    assert.notEqual(second, await image());
    await snap("bench");
    await press(btn("看全身"));
    await p.waitForTimeout(90);
    await snap("whole");
    await press(btn("保存涂装"));
    assert.match(await p.locator(".helmet-status").innerText(), /保存/);
    await press(btn("戴好去骑车"));
    assert.equal((await state()).outing.id, "motor");
    assert.deepEqual((await state()).ridingHelmet, {
      equipped: true,
      paint: "coral",
      mark: "petal",
      visor: false,
    });
    await p.waitForTimeout(420);
    await snap("ride");
    await open();
    await press(btn("湖水蓝"));
    await press(p.locator("#close"));
    assert.equal((await state()).ridingHelmet.paint, "coral");
    await press(p.locator("#map"));
    await press(p.locator('[data-place="bridge"]'));
    assert.equal((await state()).ridingHelmet.equipped, false);
    await p.reload();
    await ready();
    await open();
    assert.equal(await btn("珊瑚橘").getAttribute("aria-pressed"), "true");
    assert.equal(await btn("小花").getAttribute("aria-pressed"), "true");
    if (!touch) {
      await cv.focus();
      const a = await image();
      await p.keyboard.press("ArrowLeft");
      await p.waitForTimeout(90);
      assert.notEqual(a, await image());
    }
    await press(p.locator("#close"));
    await press(p.locator("#map"));
    await press(p.locator('[data-place="motor"]'));
    await press(btn("骑行头盔工坊"));
    await cv.waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "RGB helmet preview, rotation, visor, shell and decals, save and cancel, real motorcycle use, dismount and persisted fitting-room choices passed.",
  );
} finally {
  await browser.close();
}
