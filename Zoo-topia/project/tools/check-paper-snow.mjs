import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import * as T from "three";
import { chromium, webkit } from "playwright";
import { snowFaces, foldPoses } from "../src/rebuilt/folded-paper.js";
import { onFace, fromFace, recipe } from "../src/rebuilt/paper-snow-pattern.js";
const faces = snowFaces();
for (const fold of [0, 0.14, 0.47, 0.82, 1]) {
  const q = [];
  const lift = foldPoses(faces, fold, (i, rot) => q.push(rot.clone()));
  for (let i = 1; i < 12; i++) {
    const hinge = faces[i].axis.clone(),
      prev = hinge.clone().applyQuaternion(q[i - 1]);
    assert.ok(prev.distanceTo(hinge.applyQuaternion(q[i])) < 1e-12);
    for (const v of [faces[i].b, faces[i].c])
      assert.ok(v.clone().applyQuaternion(q[i]).z + lift >= -1e-10);
  }
  if (fold === 1)
    for (let i = 0; i < 12; i++)
      assert.ok(
        faces[i].b.clone().applyQuaternion(q[i]).distanceTo(faces[0].b) < 1e-10,
      );
}
for (const a of [0, 0.35, 0.72, 1])
  for (const t of [0.19, 0.72, 1]) {
    const p = fromFace(...onFace(t, a));
    assert.ok(Math.abs(p[0] - t) < 1e-9 && Math.abs(p[1] - a) < 1e-9);
  }
assert.ok(!recipe({ paper: 0, cuts: [[19, 0.7, 1, 0.09]] }));
const out = new URL("../output/playwright/paper-snow/", import.meta.url);
await mkdir(out, { recursive: true });
const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function play(touch) {
  const ctx = await browser.newContext({
    viewport: touch ? { width: 375, height: 785 } : { width: 995, height: 675 },
    hasTouch: touch,
    isMobile: touch,
  });
  await ctx.addInitScript(() => {
    const scenes = [];
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
      if (detail.isScene) scenes.push(detail);
    });
    window.worldSnow = () => {
      const entries = [];
      for (const s of scenes)
        s.traverse((o) => {
          if (o.name === "飘落天气 · snow" && o.visible)
            entries.push(o.material.map.userData.snowPaper);
        });
      return entries;
    };
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      /shader error|VALIDATE_STATUS|fragment shader|vertex shader/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 500));
  });
  const click = (n) => (touch ? n.tap() : n.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true });
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text())),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    label = safari ? "webkit" : touch ? "touch" : "desktop";
  const enter = async () => {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-station="papersnow"]'));
    await btn("剪这里").waitFor();
  };
  const snap = (n) =>
    p.screenshot({ path: new URL(label + "-" + n + ".jpg", out).pathname });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await enter();
    await p.waitForTimeout(550);
    await snap("folded");
    await click(btn("圆孔"));
    if (!touch) await p.keyboard.press("ArrowRight");
    const s = (await state()).snowPaper,
      b = await p.locator("#park canvas").boundingBox(),
      x = b.x + ((s.screen[0] + 1) * b.width) / 2,
      y = b.y + ((1 - s.screen[1]) * b.height) / 2;
    if (touch) await p.touchscreen.tap(x, y);
    else await p.mouse.click(x, y);
    assert.equal((await state()).snowPaper.cuts.length, 1);
    await click(btn("三角"));
    await click(btn("剪这里"));
    await click(btn("月牙"));
    await click(btn("剪口 · 中"));
    await click(btn("剪这里"));
    await click(btn("撤回一剪"));
    assert.equal((await state()).snowPaper.cuts.length, 2);
    await click(btn("柳叶"));
    await click(btn("剪这里"));
    await click(btn("纸色 · 霜白"));
    const cuts = (await state()).snowPaper.cuts;
    await click(btn("慢慢展开"));
    await p.waitForFunction(() => {
      const s = JSON.parse(render_game_to_text()).snowPaper;
      return s.fold < 0.69 && s.fold > 0.1;
    });
    await snap("unfolding");
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).snowPaper.fold === 0,
    );
    await p.waitForTimeout(480);
    await snap("flat");
    if (!touch)
      await p.screenshot({
        path: new URL("cover.jpg", out).pathname,
        style: "body > :not(#park){visibility:hidden!important}",
      });
    await click(btn("收藏这朵雪花"));
    const pixels = await p.locator(".paper-proof canvas").evaluate((c) => {
      const k = c.getContext("2d"),
        d = k.getImageData(0, 0, c.width, c.height).data;
      let inside = 0,
        clear = 0;
      for (let i = 3; i < d.length; i += 4) {
        if (d[i] > 240) inside++;
        if (d[i] === 0) clear++;
      }
      return [d[3], d[(600 * c.width + 600) * 4 + 3], inside, clear];
    });
    assert.ok(
      pixels[0] === 0 &&
        pixels[1] > 240 &&
        pixels[2] > 250000 &&
        pixels[3] > 250000,
    );
    const waiting = p.waitForEvent("download");
    await click(p.getByRole("link", { name: "保存透明贴纸" }));
    const file = await waiting,
      buf = await readFile(await file.path());
    assert.deepEqual(
      [buf.readUInt32BE(16), buf.readUInt32BE(20)],
      [1200, 1200],
    );
    const name = "窗边的小叶子";
    await p.getByLabel("雪花名字").fill(name);
    await click(btn("收进雪花册"));
    await click(btn("让它飘进乐园"));
    await p.waitForFunction(
      (n) =>
        JSON.parse(render_game_to_text()).time === "snow" &&
        worldSnow().includes(n),
      name,
    );
    await snap("snow");
    await p.reload();
    await ready();
    await p.waitForFunction((n) => worldSnow().includes(n), name);
    await enter();
    assert.deepEqual((await state()).snowPaper.cuts, cuts);
    await click(btn("我的雪花册"));
    await click(btn(name));
    assert.equal((await state()).snowPaper.fold, 0);
    assert.deepEqual((await state()).snowPaper.cuts, cuts);
    await click(btn("我的雪花册"));
    await click(btn("恢复普通雪花"));
    assert.ok(!(await p.evaluate(() => worldSnow())).includes(name));
    await click(p.locator("#close"));
    await click(btn("继续游园"));
    await click(p.locator("#journal"));
    assert.equal(await p.locator('[data-stamp="papersnow"].earned').count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      label,
      "hinged folds, real paper hit, tools and undo, transparent PNG, named gallery, actual snow texture, reload and reset passed",
    );
  } finally {
    await ctx.close();
  }
}
try {
  for (const touch of safari ? [true] : [false, true]) await play(touch);
} finally {
  await browser.close();
}
