import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { gameHint } from "../src/stamp-guide.js";
import { playSteps, picturePath } from "../src/play-pictures.js";

const clips = JSON.parse(await readFile(new URL("../src/guide-recordings.json",import.meta.url)));
const sf = process.env.PARK_ENGINE === "webkit",
  br = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/game-previews/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const [w, h, remote] of sf
    ? [
        [390, 780, true],
        [390, 780, false],
      ]
    : [
        [342, 615, false],
        [667, 375, true],
        [960, 680, false],
      ]) {
    const touch = w < 900,
      ctx = await br.newContext({
        viewport: { width: w, height: h },
        isMobile: touch,
        hasTouch: touch,
      }),
      p = await ctx.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript((remote) => {
      window.previewAudio = [];
      if (remote) Object.defineProperty(window, "speechSynthesis", { value: undefined });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.src.includes("/audio/guide/")) window.previewAudio.push(this.src.split("/").at(-1));
        this.volume = 0;
        return play.call(this);
      };
    }, remote);
    try {
      const press = (l) => (touch ? l.tap() : l.click()),
        btn = (n) => p.getByRole("button", { name: n, exact: true }),
        open = () => press(p.locator("#playmenu"));
      await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
      await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await open();
      const mode = p.locator("[data-game-preview]"),
        preview = p.locator("#game-preview"),
        target = p.locator('[data-game-id="motorferry"]');
      const ids = await p
        .locator("[data-game-id]")
        .evaluateAll((ls) => ls.map((b) => b.dataset.gameId));
      assert.equal(ids.length, 50);
      assert.ok(ids.every((id) => gameHint(id).length > 8));
      for (const id of ids) {
        assert.ok(playSteps[id]?.length >= 2, id + " needs illustrated steps");
        for (const [picture, caption] of playSteps[id]) {
          assert.ok(caption && picture, id);
          const asset = picturePath(picture);
          if (asset) await readFile(new URL("../public" + asset, import.meta.url));
        }
      }
      await press(mode);
      await press(target);
      assert.equal(await preview.locator(".play-step:visible").count(), playSteps.motorferry.length);
      assert.match(await preview.innerText(), /两|前后绑带/);
      assert.equal(await mode.getAttribute("aria-pressed"), "true");
      assert.ok(await p.locator("[data-preview-read]").isVisible());
      assert.equal(await p.evaluate(() => window.previewAudio.at(-1)),clips["骑摩托坐渡轮。"+gameHint("motorferry")]);
      const start = await btn("就玩这个").boundingBox();
      assert.ok(
        start && start.y >= 0 && start.y + start.height <= h + 1,
        JSON.stringify([w, h, start]),
      );
      await p.screenshot({
        path: new URL((sf ? "webkit-" : "chrome-") + w + ".jpg", out).pathname,
      });
      await press(btn("动手做"));
      assert.ok(await btn("就玩这个").isHidden());
      await press(btn("收藏"));
      await press(btn("挑选收藏"));
      assert.equal(await mode.getAttribute("aria-pressed"), "false");
      await press(target);
      assert.equal(await target.getAttribute("aria-pressed"), "true");
      await press(btn("选好了"));
      await press(mode);
      await press(target);
      if (touch) await press(btn("就玩这个"));
      else {
        await btn("就玩这个").focus();
        await p.keyboard.press("Enter");
      }
      await btn("骑向渡轮").waitFor();
      assert.equal(await mode.count(), 0);
      await press(p.locator("#leave"));
      await open();
      assert.equal(await mode.count(), 1);
      assert.equal(await mode.getAttribute("aria-pressed"), "false");
      await press(p.locator('[data-game-id="squirrel"]'));
      await btn("选个藏果地").waitFor();
      assert.deepEqual(errors, []);
      console.log(
        JSON.stringify({
          engine: sf ? "webkit" : "chrome",
          viewport: [w, h],
          recordedVoice: true,
          previews: ids.length,
          launch: true,
        }),
      );
    } finally {
      await ctx.close();
    }
  }
} finally {
  await br.close();
}
