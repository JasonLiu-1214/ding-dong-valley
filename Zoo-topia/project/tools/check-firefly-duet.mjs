import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { instrumentSample, songs } from "../src/rebuilt/firefly-score.js";
assert.notEqual(instrumentSample(0, 0).length, instrumentSample(1, 0).length);
for (const side of [0, 1])
  for (let n = 0; n < 5; n++)
    assert.ok(instrumentSample(side, n).every((x) => Math.abs(x) < 1));
const out = new URL("../output/playwright/firefly-duet/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal", "--autoplay-policy=no-user-gesture-required"],
});
async function play(touch) {
  const p = await browser.newPage({
    viewport: touch ? { width: 375, height: 740 } : { width: 980, height: 680 },
    hasTouch: touch,
    isMobile: touch,
  });
  await p.addInitScript(() => {
    window.duetBuffers = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      if (this.buffer?.sampleRate === 22050)
        duetBuffers.push(this.buffer.length);
      return start.apply(this, a);
    };
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text().slice(0, 700));
  });
  const ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    tap = (b) => (touch ? b.tap() : b.click()),
    state = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).fireflyDuet);
  const enter = async () => {
    await tap(p.locator("#playmenu"));
    await tap(p.locator('[data-station="fireduet"]'));
    await btn("月牙鼓").waitFor();
  };
  const shot = (name, clean = false) =>
    p.screenshot({
      path: new URL((touch ? "touch" : "desktop") + "-" + name + ".jpg", out)
        .pathname,
      quality: 94,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  const hit = (side) =>
    touch
      ? tap(btn(side ? "花瓣铃" : "月牙鼓"))
      : p.keyboard.press(side ? "l" : "a");
  let cdp;
  async function chord() {
    if (!touch) {
      await p.keyboard.down("a");
      await p.keyboard.press("l");
      await p.keyboard.up("a");
      return;
    }
    const points = await Promise.all(
      ["月牙鼓", "花瓣铃"].map(async (n, id) => {
        const b = await btn(n).boundingBox();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: id + 1 };
      }),
    );
    cdp ??= await p.context().newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points,
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await enter();
    await hit(1);
    assert.equal((await state()).beat, 0);
    for (const [i, m] of songs[0].beats.entries()) {
      if (m === 3) await chord();
      else await hit(m === 1 ? 0 : 1);
      assert.equal((await state()).beat, i + 1);
    }
    assert.equal((await state()).stage, "done");
    assert.equal((await state()).notes, 10);
    assert.equal(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "fireduet",
        ),
      ),
      true,
    );
    await p.waitForTimeout(550);
    const camera=await p.evaluate(()=>JSON.parse(render_game_to_text()).camera), size=p.viewportSize();
    const projection=new PerspectiveCamera(camera.fov||43,size.width/size.height,.05,400);
    projection.position.fromArray(camera.position);projection.lookAt(...camera.aim);projection.updateMatrixWorld();
    for(const x of [-2.28,2.28])assert.ok(Math.abs(new Vector3(x,1.15,.3).project(projection).x)<.94);
    await shot("concert");
    if (!touch) await shot("cover", true);
    assert.ok((await p.evaluate(() => new Set(duetBuffers).size)) >= 2);
    await tap(btn("重听上次合奏"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).fireflyDuet.replayIndex > 0,
    );
    await tap(btn("停止重听"));
    assert.equal((await state()).stage, "done");
    await tap(btn("换首曲子"));
    await tap(btn("溪边的雨点"));
    await tap(btn("请小兔敲鼓"));
    for (const [i, m] of songs[1].beats.entries()) {
      if (m & 2) await hit(1);
      await p.waitForFunction(
        (i) => JSON.parse(render_game_to_text()).fireflyDuet.beat >= i + 1,
        i,
        { timeout: 6000 },
      );
    }
    await tap(btn("换首曲子"));
    await tap(btn("即兴敲一曲"));
    await hit(1);
    await p.waitForTimeout(220);
    await chord();
    await tap(btn("录好了"));
    let record = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("zoo-topia.firefly-duet.v1")),
    );
    assert.equal(record.song, -1);
    assert.equal(record.events.length, 3);
    assert.ok(record.events[1][0] > 0.15);
    await p.reload();
    await ready();
    await enter();
    assert.equal((await state()).recorded, 3);
    await tap(btn("重听上次合奏"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).fireflyDuet.stage === "playing",
    );
    await tap(btn("继续游园"));
    assert.equal(await state(), null);
    assert.deepEqual(errors, []);
  } finally {
    await cdp?.detach();
    await p.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Two keyboard hands and simultaneous multitouch, distinct PCM instruments, partner drums, improvisation, saved timing, replay and stamp passed.",
  );
} finally {
  await browser.close();
}
