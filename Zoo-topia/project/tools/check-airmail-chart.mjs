import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const sf = process.env.PARK_ENGINE === "webkit",
  b = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/airmail-chart/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  const ctx = await b.newContext({
      viewport: sf ? { width: 390, height: 808 } : { width: 1050, height: 740 },
      isMobile: sf,
      hasTouch: sf,
    }),
    p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error|GL_INVALID|VALIDATE_STATUS/i.test(m.text()))
      errors.push(m.text());
  });
  const tap = (l) => (sf ? l.tap() : l.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    read = () => p.evaluate(() => JSON.parse(render_game_to_text()).seaplane),
    wait = (f, arg) => p.waitForFunction(f, arg, { timeout: 105000 });
  const tag = sf ? "webkit" : "desktop";
  const names = ["测风浮台", "红灯船", "双帆艇"];
  const coords = [
    [-31, -25],
    [-6, -16],
    [13, -36],
  ];
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  async function enter() {
    await tap(p.locator("#playmenu"));
    await tap(p.locator('[data-station="seaplane"]'));
    await btn("开始滑跑").waitFor();
  }
  await enter();
  for (const i of sf ? [2] : [2, 0, 1]) {
    await tap(btn(i === 0 ? "蓝莓面包房" : "松针邮屋"));
    await tap(btn("海湾飞行图"));
    const canvas = p.locator(".airmail-chart canvas");
    await canvas.waitFor();
    const box = await canvas.boundingBox();
    const [mx, mz] = coords[i];
    const pos = {
      x: ((493 + mx * 6.65) * box.width) / 1040,
      y: ((105 + (mz + 133) * 3.04) * box.height) / 800,
    };
    if (sf) await canvas.tap({ position: pos });
    else await canvas.click({ position: pos });
    assert.equal(
      await btn("飞过" + names[i]).getAttribute("aria-pressed"),
      "true",
    );
    await tap(btn("回到飞机"));
    assert.equal((await read()).landmarks.chosen, i);
    await tap(btn("请领航员帮忙"));
    await tap(btn("机腹观察镜"));
    await tap(btn("拍地标观察照"));
    assert.equal((await read()).landmarks.surveying, true);

    await wait(
      () => JSON.parse(render_game_to_text()).seaplane.landmarks.passed,
    );
    const near = await read();
    assert.ok(Math.hypot(near.x - mx, 35 - near.s - mz) < 9.5 && near.h > 2);
    const key = "zoo-topia.airmark-" + i + ".v1";
    await wait(
      (k) => localStorage.getItem(k)?.startsWith("data:image/jpeg"),
      key,
    );
    const jpg = await p.evaluate((k) => localStorage.getItem(k), key);
    await writeFile(
      new URL(tag + "-" + i + "-photo.jpg", out),
      Buffer.from(jpg.split(",")[1], "base64"),
    );
    await tap(btn("收起观察镜"));
    assert.equal((await read()).landmarks.surveying, false);
    await p.screenshot({ path: new URL(tag + "-" + i + ".jpg", out).pathname });
    await tap(btn("海湾飞行图"));
    assert.equal(await btn("飞过" + names[i]).count(), 0);
    const before = await read();
    await p.waitForTimeout(280);
    assert.equal((await read()).s, before.s);
    await tap(btn("回到飞机"));
    await wait(
      () => JSON.parse(render_game_to_text()).seaplane.stage === "arrived",
    );
    const end = await read();
    assert.ok(end.landmarks.samples > 95 && end.cargoDelivered);
    await tap(btn("海湾飞行图"));
    const dl = p.waitForEvent("download");
    await tap(p.getByRole("link", { name: "保存飞行图" }));
    await (await dl).saveAs(new URL(tag + "-" + i + "-map.png", out).pathname);
    await tap(btn("回到飞机"));
    console.log(
      tag,
      names[i],
      Math.round(near.h) + "m",
      end.landmarks.samples,
      "samples",
      end.landmarks.seen,
    );
    if (!sf && i !== 1) await tap(btn("再送一趟"));
  }
  await p.reload();
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await enter();
  const state = await read();
  assert.equal(state.landmarks.seen.length, sf ? 1 : 3);
  assert.equal(state.landmarks.chosen, null);
  assert.deepEqual(errors, []);
  await ctx.close();
} finally {
  await b.close();
}
