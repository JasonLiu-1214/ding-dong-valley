import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const out = new URL("../output/playwright/rebuilt/", import.meta.url).pathname;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  args: ["--use-angle=metal", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const faults = [],
  requests = new Set();
p.on("pageerror", (e) => faults.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") faults.push(m.text());
});
p.on("response", (r) => {
  if (r.status() >= 400) faults.push(r.status() + " " + r.url());
  requests.add(new URL(r.url()).pathname);
});
await p.addInitScript(() => {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest === this.context.destination) {
      window.levelMeter = this.context.createAnalyser();
      connect.call(this, window.levelMeter);
    }
    return connect.call(this, dest, ...rest);
  };
  window.rms = () => {
    if (!window.levelMeter) return 0;
    const a = new Float32Array(window.levelMeter.fftSize);
    window.levelMeter.getFloatTimeDomainData(a);
    return Math.sqrt(a.reduce((n, x) => n + x * x, 0) / a.length);
  };
  window.addEventListener("DOMContentLoaded", () => {
    window.phrases = [];
    const label = document.querySelector("#status span");
    new MutationObserver(() => {
      const m = /^第 (\d+) 句 · 第 \d+ 拍 · (.+杯)$/.exec(label.textContent);
      if (m) window.phrases.push([Number(m[1]), m[2]]);
    }).observe(label, { childList: true, subtree: true, characterData: true });
  });
});
const status = (s) =>
  p.waitForFunction(
    (s) => document.querySelector("#status").textContent.includes(s),
    s,
    { timeout: 45000 },
  );
const getStamp = (id) =>
  p.waitForFunction(
    (id) =>
      JSON.parse(
        localStorage.getItem("zoo-topia.passport.v1") || "[]",
      ).includes(id),
    id,
  );
const start = async (id) => {
  await p.locator("#playmenu").click();
  await p.locator('[data-station="' + id + '"]').click();
};
const choice = (i) => p.locator('[data-choice="' + i + '"]').click();
const shot = async (name) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: out + name + ".jpg", quality: 90 });
};
const select = async (id) => {
  await p.locator("#time").click();
  await p.locator('[data-time="' + id + '"]').click();
};
const ready = () =>
  p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
try {
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await ready();
  for (const k of ["dusk", "day", "night"]) {
    await select(k);
    await shot(k);
  }
  await p.reload();
  await ready();
  assert.equal(await p.locator("#time span").innerText(), "夜晚");
  await p.locator("#sound").click();
  await p.waitForFunction(() => window.rms() > 0.002, null, { timeout: 25000 });
  await p.locator("#sound").click();
  await p.waitForTimeout(450);
  assert.ok(await p.evaluate(() => window.rms() < 0.001));
  await p.locator("#sound").click();
  await select("day");
  await p.waitForFunction(() =>
    document.querySelector("#sound").title.includes("石桥"),
  );
  await p.getByRole("button", { name: "从石桥出发" }).click();
  await p.locator("#portrait").click();
  await shot("rabbit");
  await p.getByRole("button", { name: "继续游园" }).click();
  await start("teatune");
  await p.waitForFunction(() =>
    document.querySelector("#sound").title.includes("午后"),
  );
  await status("轮到你啦");
  await shot("teacups");
  const names = ["桃花杯", "柳叶杯", "蓝铃杯", "金盏杯"];
  const first = await p.evaluate(() => window.phrases[0][1]);
  await choice((names.indexOf(first) + 1) % 4);
  await status("再听一次");
  for (let round = 1; round <= 3; round++) {
    await status("轮到你啦");
    const seq = await p.evaluate(
      (n) =>
        window.phrases
          .filter(([r]) => r === n)
          .map(([, v]) => v)
          .slice(-n - 1),
      round,
    );
    assert.equal(seq.length, round + 1);
    for (const name of seq) await choice(names.indexOf(name));
  }
  await getStamp("teatune");
  await start("regatta");
  await shot("regatta");
  await choice(3);
  await status("换条航道");
  for (const [i, lane] of [2, 0, 1].entries()) {
    await choice(lane);
    await choice(3);
    if (i < 2) await status("下一道花门");
  }
  await getStamp("regatta");
  await start("vitrail");
  await shot("glass");
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const b = p.locator('[data-choice="' + i + '"]');
      if (
        !(await b.count()) ||
        (await b.getAttribute("aria-pressed")) === "true"
      )
        break;
      await choice(i);
    }
  await getStamp("vitrail");
  await p.locator("#map").click();
  await p
    .locator("#sheetbody")
    .getByRole("button", { name: "旋转木马", exact: true })
    .click();
  await p.getByRole("button", { name: "骑旋转木马", exact: true }).click();
  await p.waitForFunction(() =>
    document.querySelector("#sound").title.includes("金木马"),
  );
  await p.reload();
  await ready();
  for (const id of ["teatune", "regatta", "vitrail"]) await getStamp(id);
  for (const id of ["meadow", "parlour", "roundabout", "lanterns"])
    assert.ok(requests.has("/audio/" + id + ".m4a"), id);
  assert.ok(![...requests].some((x) => /^\/(architecture|garden)\//.test(x)));
  assert.deepEqual(faults, []);
  console.log(
    "Verified three skies, saved time, four scene soundtracks, audible Web Audio and mute, rabbit portrait, all three new games, error recovery and persistent stamps.",
  );
} finally {
  if (faults.length) console.error(faults);
  await browser.close();
}
