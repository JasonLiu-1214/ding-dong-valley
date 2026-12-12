import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1140, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Tap the actual exhaust voice in the game before the master/music mix.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect,
      setWave = OscillatorNode.prototype.setPeriodicWave;
    let master,
      osc,
      analyser,
      armed = false;
    OscillatorNode.prototype.setPeriodicWave = function (wave) {
      osc = this;
      armed = true;
      return setWave.call(this, wave);
    };
    AudioNode.prototype.connect = function (dest, ...ports) {
      if (dest === this.context.destination) master = this;
      if (armed && dest === master && this instanceof GainNode) {
        armed = false;
        analyser = this.context.createAnalyser();
        analyser.fftSize = 2048;
        connect.call(this, analyser);
        const stream = this.context.createMediaStreamDestination();
        connect.call(this, stream);
        if (!window.engineClip) {
          const recorder = new MediaRecorder(stream.stream, {
            mimeType: "audio/webm;codecs=opus",
          });
          const chunks = [];
          window.engineClip = new Promise((resolve) => {
            recorder.ondataavailable = (e) => chunks.push(e.data);
            recorder.onstop = async () => {
              const bytes = new Uint8Array(
                await new Blob(chunks).arrayBuffer(),
              );
              resolve(Array.from(bytes));
            };
          });
          recorder.start();
          window.finishClip = () => recorder.stop();
        }
      }
      return connect.call(this, dest, ...ports);
    };
    window.engineReading = () => {
      if (!analyser) return { rpm: 0, rms: 0 };
      const data = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(data);
      return {
        rpm: osc.frequency.value * 120,
        rms: Math.sqrt(data.reduce((v, x) => v + x * x, 0) / data.length),
      };
    };
  });
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
  await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const go = async (id) => {
    await page.locator("#map").click();
    await page.locator('[data-place="' + id + '"]').click();
  };
  const act = (name) => page.getByRole("button", { name, exact: true }).click();
  await go("motor");
  await act("坐到爸爸后座");
  await page.waitForFunction(
    () => engineReading().rpm > 3500 && engineReading().rms > 0.012,
  );
  const moving = await page.evaluate(() => engineReading());
  await page.waitForTimeout(1300);
  await act("沿路停车");
  await page.waitForFunction(
    () => engineReading().rpm < 1550 && engineReading().rms > 0.003,
  );
  const idle = await page.evaluate(() => engineReading());
  await page.waitForTimeout(1100);
  await act("继续骑行");
  await page.waitForFunction(() => engineReading().rpm > 3500);
  await page.waitForTimeout(1400);
  await page.evaluate(() => finishClip());
  await page.locator("#sound").click();
  await page.waitForFunction(() => engineReading().rms < 0.001);
  await page.locator("#sound").click();
  await page.waitForFunction(() => engineReading().rms > 0.012);
  await act("沿路停车");
  await act("下车走走");
  await page.waitForFunction(() => engineReading().rms < 0.001);
  await act("坐到爸爸后座");
  await page.waitForFunction(() => engineReading().rms > 0.012);
  await go("bicycle");
  await act("坐进自行车拖车");
  await page.waitForFunction(() => engineReading().rms < 0.001);
  assert.deepEqual(errors, []);
  const out = new URL("../output/playwright/family/", import.meta.url);
  await mkdir(out, { recursive: true });
  await writeFile(
    new URL("zx6r-engine.webm", out),
    Buffer.from(await page.evaluate(() => engineClip)),
  );
  console.log(
    "Engine audio verified at cruise and idle, during mute/unmute, dismount, restart and bicycle transition.",
    { moving, idle },
  );
} finally {
  await browser.close();
}
