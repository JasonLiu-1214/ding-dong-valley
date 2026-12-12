import assert from "node:assert/strict";
import {mkdir, readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {restReminder} from "../src/guide-lines.js";

const output = new URL("../output/playwright/play-break/", import.meta.url);
await mkdir(output, {recursive:true});
const recordings = JSON.parse(await readFile(new URL("../src/guide-recordings.json", import.meta.url)));
assert.ok(recordings[restReminder]);
const browser = await chromium.launch({channel:"chrome"});
const key = "zootopia.play-session.v1";
const duration = 15 * 60 * 1000;
const familyPin = process.env.VITE_FAMILY_BREAK_PIN;
try {
  for (const touch of [false, true]) {
    const context = await browser.newContext({
      viewport:touch ? {width:390,height:808} : {width:1080,height:720},
      isMobile:touch, hasTouch:touch,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      window.restPlays = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.volume = 0;
        this.addEventListener("playing", () => window.restPlays.push(this.src.split("/").at(-1)), {once:true});
        return play.call(this);
      };
    });
    const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
    const ready = () => page.locator("#load").waitFor({state:"hidden",timeout:90000});
    const lock = page.locator("#play-break");
    const input = page.getByLabel("请家长输入密码，继续游玩");
    const submit = page.getByRole("button", {name:"开启下一轮 15 分钟",exact:true});
    try {
      await page.goto(process.env.PARK_URL || "http://127.0.0.1:5199/");
      await ready();
      await page.locator("#map").click();
      await page.locator('[data-place="starslide"]').click();
      await page.getByRole("button", {name:"登上滑梯",exact:true}).click();
      await page.waitForFunction(() => JSON.parse(render_game_to_text()).starSlide?.stage === "climb");
      await page.getByRole("button", {name:"爬上去",exact:true}).click();
      await page.clock.install();
      await page.clock.fastForward(duration - 10000);
      assert.equal((await state()).playBreak.locked, false, "No early lock");
      // A gameplay panel must not postpone the deadline or cover the lock.
      await page.locator("#map").click();
      await page.clock.fastForward(10000);
      await lock.waitFor();
      assert.equal(await page.locator("#play-break-message").innerText(), restReminder);
      await page.waitForFunction(file => window.restPlays.includes(file), recordings[restReminder]);
      const frozen = await state();
      await page.keyboard.press("Escape");
      await page.keyboard.press("e");
      await page.keyboard.press("ArrowUp");
      await page.clock.fastForward(1000);
      assert.deepEqual((await state()).starSlide, frozen.starSlide);
      assert.deepEqual((await state()).position, frozen.position);
      assert.equal((await state()).playBreak.locked, true);
      if (familyPin) {
        await input.fill(familyPin === "123456" ? "654321" : "123456");
        await submit.click();
        assert.match(await page.locator("[data-break-error]").innerText(), /密码不正确/);
        assert.equal((await state()).playBreak.locked, true);
      } else {
        assert.equal(await input.isHidden(), true);
      }
      await page.screenshot({path:fileURLToPath(new URL((touch?"touch":"desktop")+"-locked.png",output))});
      const bounds = await lock.boundingBox();
      const viewport = page.viewportSize();
      assert.ok(bounds.x >= 0 && bounds.x+bounds.width <= viewport.width+1);
      assert.ok(bounds.y >= 0 && bounds.y+bounds.height <= viewport.height+1);
      await page.reload();
      await ready();
      await lock.waitFor();
      assert.equal((await state()).playBreak.locked, true, "Reload cannot unlock");
      if (familyPin) await input.fill(familyPin);
      await submit.click();
      assert.equal((await state()).playBreak.locked, false);
      assert.ok((await state()).playBreak.remainingMs > duration-2000);
      const deadline = await page.evaluate(key=>Number(localStorage.getItem(key)),key);
      await page.reload();
      await ready();
      assert.equal(await page.evaluate(key=>Number(localStorage.getItem(key)),key), deadline, "Reload cannot restart timer");
      await page.clock.fastForward(duration);
      await lock.waitFor();
      assert.equal((await state()).playBreak.locked, true, "Every round has a limit");
      // New tabs also inherit an expired session.
      const other = await context.newPage();
      await other.clock.install({time:await page.evaluate(()=>Date.now())});
      await other.goto(process.env.PARK_URL || "http://127.0.0.1:5199/");
      await other.locator("#load").waitFor({state:"hidden",timeout:90000});
      await other.locator("#play-break").waitFor();
      if (familyPin) await input.fill(familyPin);
      await submit.click();
      await other.locator("#play-break").waitFor({state:"hidden"});
      await other.close();
      assert.deepEqual(errors, []);
      console.log((touch?"touch":"desktop")+": timer, reminder audio, pause, wrong/correct password, reload, repeated lock, shared tabs passed");
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
