import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 820, height: 640 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await p.locator("#playmenu").click();
  await p.locator('[data-station="snowsled"]').click();
  await p.getByRole("button", { name: "推雪橇出发" }).click();
  await p.waitForFunction(
    () => JSON.parse(render_game_to_text()).snowSled.d > 3,
  );
  const pos = () =>
    p.evaluate(() => JSON.parse(render_game_to_text()).snowSled.d);
  await p.evaluate(() => {
    const gl = document.querySelector("#park canvas").getContext("webgl2");
    window.lossCheck = gl.getExtension("WEBGL_lose_context");
    lossCheck.loseContext();
  });
  await p.getByRole("dialog", { name: "正在恢复乐园画面…" }).waitFor();
  const stopped = await pos();
  await p.keyboard.press("Escape");
  await p.keyboard.press("p");
  await p.waitForTimeout(450);
  assert.equal(await pos(), stopped);
  assert.equal(await p.locator("#panel").evaluate((e) => e.open), false);
  await p.evaluate(() => lossCheck.restoreContext());
  await p.locator("#render-pause").waitFor({ state: "hidden", timeout: 20000 });
  await p.waitForFunction(
    (x) => JSON.parse(render_game_to_text()).snowSled.d > x + 0.5,
    stopped,
    { timeout: 20000 },
  );
  async function frameVariance() {
    return p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => {
            const c = document.createElement("canvas");
            c.width = 60;
            c.height = 40;
            const g = c.getContext("2d");
            g.drawImage(document.querySelector("#park canvas"), 0, 0, 60, 40);
            const d = g.getImageData(0, 0, 60, 40).data;
            let sum = 0,
              sq = 0;
            for (let i = 0; i < d.length; i += 4) {
              sum += d[i];
              sq += d[i] * d[i];
            }
            const n = d.length / 4;
            resolve(sq / n - (sum / n) ** 2);
          }),
        ),
    );
  }
  assert.ok((await frameVariance()) > 100);
  await p.getByRole("button", { name: "继续游园", exact: true }).click();
  await p.locator("#map").click();
  await p.evaluate(() => lossCheck.loseContext());
  await p.locator("#render-pause").waitFor();
  await p.waitForTimeout(300);
  await p.evaluate(() => lossCheck.restoreContext());
  await p.locator("#render-pause").waitFor({ state: "hidden" });
  assert.ok(await p.getByRole("dialog", { name: "乐园地图" }).isVisible());
  await p.locator('[data-place="castle"]').click();
  await p.waitForTimeout(400);
  assert.ok((await frameVariance()) > 100);
  assert.deepEqual(errors, []);
  console.log(
    "Real WebGL context loss and restoration paused a moving sled, protected modal focus, preserved travel position and rendered the restored ride and garden.",
  );
} finally {
  await browser.close();
}
