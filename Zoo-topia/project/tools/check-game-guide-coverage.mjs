import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { entryLine } from "../src/guide-lines.js";

const files = JSON.parse(readFileSync(new URL("../src/guide-recordings.json", import.meta.url)));
const browser = await chromium.launch({channel:"chrome",args:["--use-angle=metal"]});
const failures = [];
try {
  const page = await browser.newPage({viewport:{width:800,height:700}});
  await page.addInitScript(() => {
    window.guideAudio = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/guide/")) {
        this.volume = 0;
        this.addEventListener("playing", () => window.guideAudio.push(this.src.split("/").pop()), {once:true});
      }
      return play.call(this);
    };
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await page.locator("#load").waitFor({state:"hidden",timeout:90000});
  await page.locator("#playmenu").click();
  const ids = await page.locator("[data-game-id]").evaluateAll(cards => cards.map(card=>card.dataset.gameId));
  for (const id of ids) {
    const expected = files[entryLine(id)];
    assert.ok(expected, id);
    await page.evaluate(() => window.guideAudio.length = 0);
    await page.locator('[data-game-id="'+id+'"]').click();
    try {
      await page.waitForFunction(file=>window.guideAudio.includes(file), expected, {timeout:6000});
    } catch {
      failures.push({id, played:await page.evaluate(()=>window.guideAudio)});
    }
    if (await page.locator("#panel").isVisible()) await page.locator("#close").click();
    await page.locator("#playmenu").click();
  }
  assert.deepEqual(failures, []);
  console.log(ids.length + " game launches played their Vivi instruction.");
} finally { await browser.close(); }
