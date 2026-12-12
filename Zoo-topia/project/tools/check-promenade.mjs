import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  deckPath,
  deckStations,
  walkStep,
} from "../src/rebuilt/promenade-walk.js";

for (const from of deckStations)
  for (const to of deckStations) {
    let p = { ...from };
    for (const q of deckPath(p, to)) {
      p = walkStep(p, q.x - p.x, q.z - p.z);
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.01);
      assert.equal(p.level, q.level);
    }
    assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.18);
  }
const edge = walkStep({ x: 0, z: 6, level: 0 }, 15, 0);
assert.ok(edge.x < 2);
const upper = walkStep({ x: -1, z: 1, level: 1 }, 0, 8);
assert.equal(upper.level, 1);
assert.ok(upper.z <= 1.501);
const out = new URL("../output/playwright/promenade/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit",
  browser = safari
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
async function walk(touch) {
  const page = await browser.newPage({
    viewport: touch
      ? { width: 390, height: 800 }
      : { width: 1080, height: 690 },
    hasTouch: touch,
    isMobile: touch,
  });
  const label = safari ? "webkit" : touch ? "touch" : "desktop";
  await page.addInitScript(()=>{
    window.__THREE_DEVTOOLS__=new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe",({detail:r})=>{
      if(!r.isWebGLRenderer)return;
      const render=r.render.bind(r);
      r.render=(s,c)=>{if(!window.harbourLamp&&s.fog&&s.isScene){
        const lamp=s.getObjectByName("海湾灯塔信号");if(lamp)window.harbourLamp=lamp;
      }return render(s,c);};
    });
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (el) => (touch ? el.tap() : el.click()),
    btn = (n) => page.getByRole("button", { name: n, exact: true });
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()));
  const scene = async () => (await state()).promenade;
  const ready = () =>
    page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const enter = async () => {
    await click(page.locator("#playmenu"));
    await click(page.locator('[data-station="promenade"]'));
    await btn("出港航行").waitFor();
  };
  const arrive = (i) =>
    page.waitForFunction(
      (i) => {
        const s = JSON.parse(render_game_to_text()).promenade;
        return s.near === i && !s.guided;
      },
      i,
      { timeout: 25000 },
    );
  const snap = async (n) =>
    page.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  try {
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await enter();
    await page.waitForTimeout(550);
    await snap("ship");
    if (!touch)
      await page.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await click(btn("出港航行"));
    await click(btn("到甲板散步"));
    const old = (await scene()).deck;
    if (touch && !safari) {
      const c = await page.context().newCDPSession(page);
      const b = await page.locator('#pad [data-dir="left"]').boundingBox();
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
      });
      await page.waitForTimeout(330);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await c.detach();
    } else {
      await page.keyboard.down("a");
      await page.waitForTimeout(330);
      await page.keyboard.up("a");
    }
    assert.ok(Math.abs((await scene()).deck.x - old.x) > 0.2);
    await click(btn("去船头"));
    await arrive(0);
    await click(btn("升起信号旗"));
    await page.waitForFunction(
      () => JSON.parse(render_game_to_text()).promenade.flag > 0.85,
    );
    await snap("flag");
    await click(btn("去船尾"));
    await arrive(1);
    await click(btn("摇响船钟"));
    assert.ok((await scene()).bellTime < 0.8);
    await snap("bell");
    await click(btn("上观景台"));
    await arrive(2);
    assert.ok((await scene()).deck.height > 3.5);
    await click(btn("用望远镜看灯塔"));
    await page.waitForTimeout(460);
    const inspect = await state();
    assert.deepEqual(inspect.promenade.visited, [0, 1, 2]);
    const lamp=await page.evaluate(()=>harbourLamp.getWorldPosition(harbourLamp.position.clone()).toArray());
    assert.ok(
      Math.hypot(...inspect.camera.aim.map((v, i) => v - lamp[i])) <
        0.08,
    );
    await snap("lighthouse");
    await click(btn("找伴船的海鸟"));
    await page.waitForTimeout(330);
    const bird = await state();
    assert.ok(bird.promenade.birdView);
    assert.ok(
      Math.hypot(...bird.camera.aim.map((v, i) => v - bird.promenade.bird[i])) <
        0.01,
    );
    await snap("birds");
    await click(btn("转向灯塔"));
    await click(btn("拉远一点"));
    await click(btn("拍甲板明信片"));
    await page.waitForFunction(
      () =>
        localStorage
          .getItem("zoo-topia.promenade-photo.v1")
          ?.startsWith("data:image/jpeg"),
      null,
      { timeout: 10000 },
    );
    await click(btn("收起望远镜"));
    await click(btn("驶回码头"));
    await click(btn("看整艘船"));
    await btn("出港航行").waitFor({ timeout: 35000 });
    assert.equal((await scene()).stage, "dock");
    await click(btn("继续游园"));
    assert.equal((await state()).promenade, null);
    await page.reload();
    await ready();
    await enter();
    assert.equal((await scene()).visited.length, 3);
    await click(btn("继续游园"));
    await click(page.locator("#journal"));
    assert.equal(
      await page.locator('[data-stamp="promenade"].earned').count(),
      1,
    );
    assert.deepEqual(errors, []);
    console.log(
      label,
      "upper and lower decks, ship bell, signal halyard, harbour and seabird optics, manual walking, approach, docking, stamp and photo passed",
    );
  } finally {
    await page.close();
  }
}
try {
  for (const touch of safari ? [true] : [false, true]) await walk(touch);
} finally {
  await browser.close();
}
