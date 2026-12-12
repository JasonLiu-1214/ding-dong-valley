import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {entryLine, firstStep, secondStep, panelLines} from "../src/guide-lines.js";
import {gameHint} from "../src/stamp-guide.js";

const clips = JSON.parse(await readFile(new URL("../src/guide-recordings.json",import.meta.url)));
const browser = await chromium.launch({channel:"chrome",args:["--use-angle=metal"]});
const url = process.env.PARK_URL || "http://127.0.0.1:5198/";
async function run(width, height, touch) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window,"speechSynthesis",{value:undefined});
    window.guidePlays = [];
    window.guideRequests = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function() {
      if (this.src.includes("/audio/guide/")) {
        window.guideRequests.push(this);
        this.addEventListener("playing", () => window.guidePlays.push(this.src.split("/").at(-1)),{once:true});
        this.volume = 0;
      }
      return play.call(this);
    };
  });
  const click = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const hear = async text => {
    assert.ok(clips[text],text);
    await page.waitForFunction(file => window.guidePlays.at(-1) === file, clips[text], {timeout:15000});
  };
  const ready = () => page.locator("#load").waitFor({state:"hidden",timeout:90000});
  try {
    await page.goto(url);
    await ready();
    assert.match(await page.locator("#first-visit").innerText(), /1\/2/);
    const bar = await page.locator("#first-visit").boundingBox();
    assert.ok(bar.height <= 45 && bar.width < width && bar.x >= 0);
    await click("[data-tour-hear]");
    await hear(firstStep);
    await click("#playmenu");
    assert.match(await page.locator("#panel #first-visit").innerText(), /2\/2/);
    await hear(secondStep);
    await click('[data-game-id="pond"]');
    await hear(entryLine("pond"));
    assert.ok(await page.locator("#first-visit").isHidden());
    await click("#speak-hint");
    await hear("水草丛 · 找找金鱼");
    await click("#speak-hint");
    assert.equal(await page.locator("#speak-hint").getAttribute("aria-pressed"),"false");
    await click("#leave");
    if (!touch) {
      await click("#playmenu");
      await click("[data-picnic-trip]");
      await hear(entryLine("picnic"));
      await click("#overview");
      await click("#act");
      await page.evaluate(() => window.guideRequests.length = 0);
      for (const key of ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"]) {
        await page.keyboard.down(key);
        await page.waitForTimeout(1900);
        await page.keyboard.up(key);
      }
      const spoken = await page.evaluate(() =>
        window.guideRequests.map(audio => audio.src.split("/").at(-1)),
      );
      assert.ok(!spoken.includes(clips["方向键移动 · 拖动环顾 · E 互动"]));
      assert.ok(!spoken.includes(clips["点一下，轻轻跳一下。"]));
      assert.ok(!spoken.includes(clips[entryLine("picnic")]));
    }
    await page.reload();
    await ready();
    assert.ok(await page.locator("#first-visit").isHidden());
    await click("#journal");
    await hear(panelLines["游园手册"]);
    await click('[data-stamp="pond"]');
    await hear("溪底观察员。"+gameHint("pond"));
    await click("[data-guide-back]");
    await click("[data-restart-tour]");
    await click("[data-tour-close]");
    await page.reload();
    await ready();
    assert.ok(await page.locator("#first-visit").isHidden());
    await click("#map");
    assert.equal(await page.evaluate(() => window.guideRequests.length), 0);
    await click("#speak-panel");
    await hear(panelLines["乐园地图"]);
    await click("#close");
    await page.waitForFunction(() => window.guideRequests.every(audio => audio.paused));
    assert.deepEqual(errors,[]);
    console.log(width + "px: two steps, recorded playback, dismissal, settings and replay passed.");
  } finally {
    await page.close();
  }
}
try {
  await run(390,780,true);
  await run(1000,720,false);
} finally { await browser.close(); }
