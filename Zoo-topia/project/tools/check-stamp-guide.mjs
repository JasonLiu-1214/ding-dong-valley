import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 400, height: 780 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const saved = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("zoo-topia.passport.v1") || "[]"),
    );
  const open = () => page.locator("#journal").tap();
  const select = (id) => page.locator('[data-stamp="' + id + '"]').tap();
  const go = () => page.locator("[data-guide-go]").tap();
  const primed = async (ids) => {
    await page.evaluate(
      (ids) =>
        localStorage.setItem("zoo-topia.passport.v1", JSON.stringify(ids)),
      ids,
    );
    await page.reload();
    await ready();
    await open();
  };
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await ready();
  await open();
  const ids = await page
    .locator("[data-stamp]")
    .evaluateAll((bs) => bs.map((b) => b.dataset.stamp));
  assert.equal(ids.length, 60);
  for (const id of ids) {
    await select(id);
    assert.ok(await page.locator(".stamp-guide p").isVisible());
    assert.ok(await page.locator("[data-guide-go]").innerText());
    await page.locator("[data-guide-back]").tap();
    assert.equal(
      await page.evaluate(() => document.activeElement.dataset.stamp),
      id,
    );
  }
  assert.deepEqual(await saved(), []);
  await select("museum");
  assert.match(await page.locator("[data-guide-go]").innerText(), /先去树屋/);
  await go();
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).activity === "tree",
  );
  await primed(["tree", "wheel"]);
  await select("museum");
  assert.match(await page.locator("[data-guide-go]").innerText(), /菜园/);
  await go();
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).activity === "harvest",
  );
  await primed(["tree", "wheel", "harvest"]);
  await select("feed");
  await go();
  assert.ok(await page.getByRole("button", { name: "分享胡萝卜" }).isVisible());
  assert.ok(!(await saved()).includes("feed"));
  await page.getByRole("button", { name: "分享胡萝卜" }).tap();
  await open();
  await select("museum");
  await go();
  await page.waitForFunction(
    () => JSON.parse(render_game_to_text()).activity === "museum",
  );
  await open();
  await select("music");
  await go();
  await page.getByRole("button", { name: "转动音乐盒" }).waitFor();
  await open();
  await select("screen");
  await go();
  assert.ok(
    await page.getByRole("button", { name: "打开绘本电视" }).isVisible(),
  );
  await open();
  await select("riverpost");
  await go();
  assert.ok(await page.getByRole("dialog", { name: "河岸邮局" }).isVisible());
  assert.deepEqual(errors, []);
  console.log(
    "All 60 stamp guides, focus return, prerequisite routes and indoor activities passed.",
  );
} finally {
  await browser.close();
}
