import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 920, height: 660 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    let meter,
      buf,
      events = 0,
      peak = 0;
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof StereoPannerNode) {
        if (!meter) {
          meter = this.context.createAnalyser();
          meter.fftSize = 512;
          buf = new Float32Array(meter.fftSize);
        }
        connect.call(this, meter);
        events++;
      }
      return connect.call(this, dest, ...args);
    };
    setInterval(() => {
      if (!meter) return;
      meter.getFloatTimeDomainData(buf);
      let sq = 0;
      for (const x of buf) sq += x * x;
      peak = Math.max(peak, Math.sqrt(sq / buf.length));
    }, 12);
    window.foleyStats = () => ({ events, peak });
    window.clearFoleyPeak = () => {
      peak = 0;
    };
  });
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const weather = async (k) => {
    await p.locator("#time").click();
    await p.locator('[data-time="' + k + '"]').click();
  };
  await p.locator("#map").click();
  await p.locator('[data-place="bridge"]').click();
  await weather("dawn");
  await p.waitForFunction(
    () => foleyStats().events >= 3 && foleyStats().peak > 0.002,
    null,
    { timeout: 10000 },
  );
  const samples = { dawn: await p.evaluate(() => foleyStats()) };
  for (const key of ["autumn", "snow"]) {
    await weather(key);
    const count = (await p.evaluate(() => foleyStats())).events;
    await p.evaluate(() => clearFoleyPeak());
    await p.keyboard.down("w");
    try {
      await p.waitForFunction(
        (n) => foleyStats().events > n && foleyStats().peak > 0.001,
        count,
        { timeout: 10000 },
      );
    } finally {
      await p.keyboard.up("w");
    }
    samples[key] = await p.evaluate(() => foleyStats());
  }
  for (const key of ["rainbow", "fireflies"]) {
    await weather(key);
    const count = (await p.evaluate(() => foleyStats())).events;
    await p.evaluate(() => clearFoleyPeak());
    await p.waitForFunction(
      (n) => foleyStats().events > n && foleyStats().peak > 0.0002,
      count,
      { timeout: 10000 },
    );
    samples[key] = await p.evaluate(() => foleyStats());
  }
  await p.locator("#playmenu").click();
  await p.locator('[data-voyage="cruise"]').click();
  const before = await p.evaluate(() => foleyStats().events);
  await p.evaluate(() => clearFoleyPeak());
  await p.locator("#act").evaluate((b) => {
    b.click();
    b.click();
  });
  await p.waitForFunction(() => foleyStats().peak > 0.01);
  samples.horn = await p.evaluate(() => foleyStats());
  assert.equal(samples.horn.events - before, 5);
  await p.locator("#sound").click();
  await p.waitForTimeout(900);
  await p.locator("#act").click();
  await p.waitForTimeout(250);
  assert.equal(
    (await p.evaluate(() => foleyStats())).events,
    samples.horn.events,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Isolated live foley samples, muted horn and repeat-click cap passed.",
    samples,
  );
} finally {
  await browser.close();
}
