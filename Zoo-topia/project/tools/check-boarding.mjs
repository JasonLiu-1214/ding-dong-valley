import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const target = process.env.PARK_URL || "http://127.0.0.1:5198/";
const folder = new URL("../output/playwright/boarding/", import.meta.url)
  .pathname;
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--use-angle=metal", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1260, height: 846 } }),
  errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const state = () => p.evaluate(() => JSON.parse(window.render_game_to_text()));
const ready = () =>
  p.locator("#load").waitFor({ state: "hidden", timeout: 100000 });
const go = async (name) => {
  await p.locator("#map").click();
  await p
    .locator("#sheetbody")
    .getByRole("button", { name, exact: true })
    .click();
};
const action = (name) => p.getByRole("button", { name, exact: true }).click();
const waitStage = (stage) =>
  p.waitForFunction(
    (s) => JSON.parse(window.render_game_to_text()).ride?.stage === s,
    stage,
    { timeout: 40000 },
  );
try {
  await p.goto(target);
  await ready();
  for (const [id, name, mount] of [
    ["bus", "校园巴士", "乘坐校园巴士"],
    ["wheel", "星愿摩天轮", "坐摩天轮"],
    ["carousel", "旋转木马", "骑旋转木马"],
    ["coaster", "山谷小火车", "搭乘小火车"],
  ]) {
    await go(name);
    if (id === "bus") await p.locator("#extra").click();
    if (id === "bus") {
      const view = await state();
      await p.mouse.click(...view.switchInView);
      await p.waitForFunction(
        () => JSON.parse(window.render_game_to_text()).service.bus,
      );
    }
    if ((await state()).service[id]) await action("停止设施");
    const phase = (await state()).phases[id];
    await p.waitForTimeout(300);
    assert.equal((await state()).phases[id], phase, id + " stopped at station");
    await action(mount);
    await p.waitForFunction(
      () => JSON.parse(window.render_game_to_text()).ride?.door > 0.65,
      null,
      { timeout: 35000 },
    );
    await p.screenshot({ path: folder + id + "-entry.jpg", quality: 88 });
    await waitStage("stopped");
    let s = await state();
    assert.equal(s.ride.view, "seat");
    assert.ok(
      Math.hypot(...s.ride.seat.map((x, i) => x - s.position[i])) < 0.04,
      "rider actually occupies " + id + " seat",
    );
    if (id === "bus") {
      assert.equal(s.ride.index, 1);
      await action("按下报站铃");
    }
    await action("启动设施");
    await waitStage("moving");
    await p.waitForTimeout(900);
    await p.screenshot({ path: folder + id + "-seat.jpg", quality: 90 });
    await action("停止设施");
    s = await state();
    await p.waitForTimeout(450);
    assert.equal(
      (await state()).phases[id],
      s.phases[id],
      id + " ride did not stop",
    );
    await action("跟拍视角");
    assert.equal((await state()).ride.view, "follow");
    await action("乘客视角");
    assert.equal((await state()).ride.view, "seat");
    await action("回到站台");
    await waitStage("alight");
    await p
      .getByRole("button", { name: mount, exact: true })
      .waitFor({ timeout: 35000 });
    assert.equal((await state()).ride, null);
    console.log(
      "Passed powered station, door, passenger camera, stop, restart and alight:",
      id,
    );
  }
  await go("兔兔城堡");
  await action("推开城门");
  await p.waitForFunction(
    () => JSON.parse(window.render_game_to_text()).castleDoor > 0.9,
  );
  await p.screenshot({ path: folder + "castle-open.jpg", quality: 90 });
  await action("合上城门");
  await p.waitForFunction(
    () => JSON.parse(window.render_game_to_text()).castleDoor < 0.1,
  );
  await action("打开城堡大门");
  await p.waitForFunction(
    () => JSON.parse(window.render_game_to_text()).zone === "house",
  );
  await p.keyboard.down("ArrowRight");
  try {
    await p.getByRole("button", { name: "坐上沙发" }).waitFor();
  } finally {
    await p.keyboard.up("ArrowRight");
  }
  await action("坐上沙发");
  assert.equal((await state()).seated, true);
  await action("打开绘本电视");
  await action("下一页绘本");
  await action("下一页绘本");
  assert.equal((await state()).story, 2);
  await p.screenshot({ path: folder + "salon-story.jpg", quality: 90 });
  await action("关电视");
  assert.equal((await state()).story, -1);
  await action("站起来");
  const move = async (key) => {
    await p.keyboard.down(key);
    try {
      await p.waitForTimeout(1600);
    } finally {
      await p.keyboard.up(key);
    }
  };
  await p.keyboard.down("ArrowUp");
  await p.waitForFunction(() => JSON.parse(render_game_to_text()).position[2] < 1.05);
  await p.keyboard.up("ArrowUp");
  await move("ArrowRight");
  await p.keyboard.down("ArrowUp");
  try {
    await p
      .getByRole("button", { name: "熄灭壁炉" })
      .waitFor({ timeout: 12000 });
  } finally {
    await p.keyboard.up("ArrowUp");
  }
  await action("熄灭壁炉");
  assert.equal((await state()).fireplace, false);
  await action("点亮壁炉");
  assert.equal((await state()).fireplace, true);
  await p.setViewportSize({ width: 390, height: 844 });
  await go("校园巴士");
  await p.locator("#power").click();
  await p.screenshot({ path: folder + "mobile-bus-stop.jpg", quality: 89 });
  await p.locator("#journal").click();
  const [catalog] = await Promise.all([
    p.waitForEvent("popup"),
    p.getByRole("link", { name: "打开模型图册 ↗" }).click(),
  ]);
  await catalog.waitForLoadState();
  assert.equal(await catalog.title(), "Zoo Topia 动物乌托邦 · 模型图册");
  assert.ok((await catalog.locator("section img").count()) >= 25);
  await catalog.close();
  assert.deepEqual(errors, []);
  console.log(
    "Passed the castle door, sofa, projector, fireplace, physical switch, narrow-screen controls and model catalog.",
  );
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
