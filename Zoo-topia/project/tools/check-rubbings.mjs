import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const out = new URL("../output/playwright/leaf-studio/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
const url = process.env.PARK_URL || "http://127.0.0.1:5199/";

async function visit(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 393, height: 852 } : { width: 980, height: 720 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const press = locator => touch ? locator.tap() : locator.click();
  const button = name => page.getByRole("button", { name, exact: typeof name === "string" });
  const read = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const ready = () => page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  async function start() {
    await press(page.locator("#playmenu"));
    await press(page.locator("[data-leaf-studio]"));
    await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).activity === "leafpress");
  }

  // The camera bearing at the entrance stays fixed while the rabbit moves.
  async function walkTo([x, z]) {
    for (const [axis, goal, negative, positive] of [[0, x, "a", "d"], [2, z, "w", "s"]]) {
      const start = (await read()).position[axis];
      if (Math.abs(start - goal) < .25) continue;
      const sign = Math.sign(goal - start);
      const key = sign < 0 ? negative : positive;
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(({axis, goal, sign, tolerance}) =>
          (JSON.parse(window.render_game_to_text()).position[axis] - goal) * sign >= -tolerance,
          { axis, goal, sign, tolerance: axis === 2 ? .67 : .22 }, {timeout: 14000});
      } catch (error) {
        throw new Error(`Walking toward ${x},${z} stopped at ${(await read()).position}`, {cause:error});
      } finally {
        await page.keyboard.up(key);
      }
    }
  }

  async function returnToTable() {
    const before = (await read()).position;
    await press(button("回拓印桌"));
    await press(button("跟着走"));
    try {
      await button("做树叶拓印").waitFor({timeout: 25000});
    } catch (error) {
      const {position, walkingGuide} = await read();
      throw new Error(`Return to table from ${before} stopped at ${position} with ${JSON.stringify(walkingGuide)}`, {cause:error});
    }
    assert.notDeepEqual((await read()).position, before);
  }

  try {
    await page.goto(url);
    await ready();
    await start();
    assert.equal(await page.locator("#panel").evaluate(panel => panel.open), false);
    const initial = await read();
    assert.equal(initial.woodlandLeaves.length, 30);
    assert.equal(initial.woodlandLeaves.filter(leaf => leaf.collected).length, 0);
    assert.equal(await button(/拾起/).isVisible(), false);
    await press(button("叶袋 0/30"));
    assert.equal(await page.locator(".leaf-card[data-unknown]").count(), 30);
    await press(button("回小径"));

    const maple = initial.woodlandLeaves[0];
    await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).woodlandLeaves?.[0].screen);
    await page.screenshot({path: new URL(touch ? "woodland-touch.jpg" : "woodland.jpg", out).pathname});
    if (touch) {
      const [x, y] = (await read()).woodlandLeaves[0].screen;
      await page.touchscreen.tap(x, y);
      await button("拾起枫叶").waitFor({timeout: 15000});
      await page.waitForFunction(([x, z]) => {
        const [px, , pz] = JSON.parse(window.render_game_to_text()).position;
        return Math.hypot(px - x, pz - z) < .3;
      }, maple.position);
      assert.ok(Math.abs((await read()).position[2] - initial.position[2]) > 1);
      await press(button("拾起枫叶"));
    } else {
      await walkTo(maple.position);
      await button("拾起枫叶").waitFor();
      await page.screenshot({path: new URL("woodland-pickup.jpg", out).pathname});
      await page.keyboard.press("e");
    }
    await button("叶袋 1/30").waitFor();
    assert.equal((await read()).woodlandLeaves[0].collected, true);
    assert.equal((await read()).woodlandLeaves[0].screen, null);

    if (!touch) {
      const leaves = initial.woodlandLeaves;
      for (const site of leaves.slice(1, 10)) {
        await walkTo(site.position);
        await button(/拾起/).waitFor();
        await page.keyboard.press("e");
        assert.equal((await read()).woodlandLeaves.find(leaf => leaf.id === site.id).collected, true, site.id);
      }
      await returnToTable();
      console.log("Woodland tree leaves found and north path back to the table passed.");
      for (const site of [...leaves.slice(20), ...leaves.slice(10, 20).reverse()]) {
        await walkTo(site.position);
        await button(/拾起/).waitFor();
        await page.keyboard.press("e");
        assert.equal((await read()).woodlandLeaves.find(leaf => leaf.id === site.id).collected, true, site.id);
      }
      await button("叶袋 30/30").waitFor();
    }
    await returnToTable();
    await press(button("做树叶拓印"));
    const picker = page.getByRole("combobox", {name: "选择已发现的叶子"});
    assert.equal(await picker.locator("option").count(), touch ? 1 : 30);
    await picker.selectOption("maple");
    const canvas = page.locator(".rubbing canvas");
    const blank = await canvas.evaluate(el => el.toDataURL());
    if (touch) {
      const rect = await canvas.boundingBox();
      const session = await page.context().newCDPSession(page);
      const point = (x, y) => [{x: rect.x + x * rect.width, y: rect.y + y * rect.height}];
      await session.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: point(.34, .44)});
      await session.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: point(.69, .54)});
      await session.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
    } else {
      await canvas.focus();
      await page.keyboard.press("Space");
    }
    const mark = await canvas.evaluate(el => el.toDataURL());
    assert.notEqual(mark, blank);
    await press(page.locator("#close"));
    await press(button("做树叶拓印"));
    assert.equal(await canvas.evaluate(el => el.toDataURL()), mark);

    const keep = button("收入手册");
    await press(keep);
    if (!touch) {
      const ids = await picker.locator("option").evaluateAll(options => options.map(o => o.value));
      for (const id of ids.filter(id => id !== "maple")) {
        await picker.selectOption(id);
        await press(button("拓一笔"));
        await press(keep);
        assert.equal(await keep.isDisabled(), true);
      }
      await press(page.locator("[data-leaf-bag]"));
      assert.match(await page.locator(".leaf-bag-header b").innerText(), /已收集 30\/30 · 已拓印 30/);
    } else {
      // Prints from before the discovery key still unlock their specimens.
      await page.evaluate(() => localStorage.removeItem("zoo-topia.leaf-discoveries.v1"));
    }
    await page.reload();
    await ready();
    await start();
    await press(button(touch ? "叶袋 1/30" : "叶袋 30/30"));
    assert.equal(await page.locator(".leaf-card[data-printed]").count(), touch ? 1 : 30);
    await press(button("回小径"));
    await press(page.locator("#journal"));
    assert.equal(await page.locator(".leaf-album img").count(), touch ? 1 : 30);
    assert.equal(await page.locator(".stamp.earned").filter({hasText:"树叶收藏家"}).count(), touch ? 0 : 1);
    assert.deepEqual(errors, []);
    console.log(touch ? "Touch scene pickup, walk back, rubbing and legacy album passed." :
      "All 30 leaves collected on foot, rubbed, saved, and restored after reload.");
  } finally {
    await page.close();
  }
}
try {
  await Promise.all([visit(false), visit(true)]);
} finally {
  await browser.close();
}
