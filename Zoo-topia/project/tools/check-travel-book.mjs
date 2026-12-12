import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { chromium,webkit } from "playwright";
const out = new URL("../output/playwright/travel-books/", import.meta.url);
await mkdir(out, { recursive: true });
const useWebkit=process.env.PARK_ENGINE==="webkit";
const browser = useWebkit?await webkit.launch():await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const ctx = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 935, height: 650 },
    hasTouch: touch,
    isMobile: touch,
  });
  await ctx.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const draw = r.render.bind(r);
      r.render = (s, c) => {
        if (s.fog && c.isPerspectiveCamera) {
          window.lastPark = s;
          window.lastView = c;
        }
        return draw(s, c);
      };
    });
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const btn = (n) => p.getByRole("button", { name: n, exact: true }),
    press = (b) => (touch ? b.tap() : b.click()),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const open = async () => {
    await press(p.locator("#journal"));
    await press(btn("我的游园绘本"));
  };
  const snapshot = (n) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 92,
    });
  const title = "枫叶和小兔",
    first = "第一站是石桥。",
    second = "灯塔说 <你好> & 再见。";
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(p.locator("#time"));
    await press(p.locator('[data-time="autumn"]'));
    await open();
    await p.locator("[data-title]").fill(title);
    await press(btn("枫糖红"));
    await press(btn("选一张作封面"));
    await press(btn("现在拍一张"));
    await p.locator(".photo-name input").fill("石桥上的枫叶");
    await press(btn("收进相册"));
    await p.getByRole("textbox", { name: "这一页的故事" }).fill(first);
    await press(btn("加一页"));
    await press(btn("现在拍一张"));
    await p.locator(".photo-name input").fill("换个角度");
    await press(btn("方形"));
    await press(btn("收进相册"));
    await p.getByRole("textbox", { name: "这一页的故事" }).fill(second);
    await press(btn("往前移"));
    assert.equal(
      await p.getByRole("textbox", { name: "这一页的故事" }).inputValue(),
      second,
    );
    await press(btn("取出这页"));
    assert.equal(await p.locator(".book-strip button").count(), 1);
    await press(btn("撤销"));
    assert.equal(await p.locator(".book-strip button").count(), 2);
    await snapshot("edit");
    await press(btn("回书架"));
    await p.locator(".book-spine").waitFor();
    await p.reload();
    await ready();
    await open();
    await press(p.locator(".book-spine").first());
    assert.equal(await p.locator("[data-title]").inputValue(), title);
    assert.equal(
      await p.getByRole("textbox", { name: "这一页的故事" }).inputValue(),
      second,
    );
    await press(btn("装订成书"));
    await p.locator(".book-front").waitFor();
    await snapshot("cover");
    assert.ok(
      await p.evaluate(() =>
        JSON.parse(localStorage.getItem("zoo-topia.passport.v1")).includes(
          "bookmaker",
        ),
      ),
    );
    if (touch) await press(btn("下一页"));
    else await p.keyboard.press("ArrowRight");
    assert.equal(await p.locator(".bound-page p").innerText(), second);
    await snapshot("page");
    const dl = p.waitForEvent("download");
    await press(btn("下载离线绘本"));
    const f = await dl;
    assert.equal(f.suggestedFilename(), title + ".html");
    const file = new URL((touch ? "touch" : "desktop") + "-offline.html", out);
    await f.saveAs(file.pathname);
    const html = await readFile(file, "utf8");
    assert.ok(html.slice(0,130).includes('<meta charset="utf-8"'));
    assert.ok(html.includes("data:image/jpeg;base64,"));
    assert.ok(!html.includes("<你好>"));
    assert.ok(!html.includes("<script"));
    const offline = await browser.newContext({ offline: true });
    const q = await offline.newPage();
    await q.goto(pathToFileURL(file.pathname).href);
    assert.equal(await q.locator("section").count(), 3);
    assert.equal(await q.locator("figcaption").first().innerText(), second);
    assert.ok(
      await q.locator("img").evaluateAll(async (arr) => {
        await Promise.all(arr.map((im) => im.decode()));
        return arr.every((im) => im.naturalWidth > 150);
      }),
    );
    await q.locator("#p0 a").click();
    assert.ok(q.url().endsWith("#p1"));
    if (!touch)
      await q.pdf({
        path: new URL("printed.pdf", out).pathname,
        preferCSSPageSize: true,
        printBackground: true,
      });
    await offline.close();
    await press(btn("复制到编辑台"));
    await p.locator("[data-title]").fill("第二册");
    await press(btn("回书架"));
    await p.waitForFunction(
      () => document.querySelectorAll(".book-spine").length === 2,
    );
    await press(
      p
        .locator(".book-spine")
        .filter({ has: p.getByText(title, { exact: true }) }),
    );
    await press(btn("去客厅放映"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).bookTV?.close,
    );
    const tv = () => p.evaluate(() => JSON.parse(render_game_to_text()).bookTV);
    assert.deepEqual(await tv(), { title, page: 0, total: 2, close: true });
    await p.waitForTimeout(350);
    await snapshot("tv");
    const bounds = await p.evaluate(() => {
      let screen;
      lastPark.traverseVisible((o) => {
        if (o.material?.userData?.salonTV) screen = o;
      });
      const points = screen.geometry.attributes.position;
      const xy = [];
      for (let i = 0; i < points.count; i++) {
        const v = screen.position.clone().fromBufferAttribute(points, i);
        screen.localToWorld(v);
        v.project(lastView);
        xy.push([v.x, v.y]);
      }
      return [
        Math.min(...xy.map((p) => p[0])),
        Math.max(...xy.map((p) => p[0])),
        Math.min(...xy.map((p) => p[1])),
        Math.max(...xy.map((p) => p[1])),
      ];
    });
    assert.ok(
      bounds[0] > -1 &&
        bounds[1] < 1 &&
        bounds[2] > -1 &&
        bounds[3] < 1 &&
        bounds[1] - bounds[0] > 1.35,
      JSON.stringify(bounds),
    );
    await press(btn("下一页绘本"));
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).bookTV.page === 1,
    );
    await press(btn("看客厅"));
    assert.equal((await tv()).close, false);
    await press(btn("关电视"));
    assert.equal(await tv(), null);
    await press(btn("打开绘本电视"));
    assert.equal(
      await p.evaluate(() => JSON.parse(render_game_to_text()).story),
      0,
    );
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
try {
  if(!useWebkit)await play(false);
  await play(true);
  console.log(
    "Real camera pages, offline local images, draft recovery, order and undo, two cover bindings, safe captions, flip controls, standalone HTML, print and independent copies passed.",
  );
} finally {
  await browser.close();
}
