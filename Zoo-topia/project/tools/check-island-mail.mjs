import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
import {
  packMail,
  reachIsland,
  loadMail,
  deliverMail,
  receiptList,
  mailStops,
} from "../src/island-mail-store.js";

for (let route = 0; route < 2; route++) {
  const order = packMail(route, route + 1),
    id = order.id;
  assert.equal(packMail(1 - route, 0).id, id);
  assert.equal(loadMail(id).phase, "packed");
  assert.equal(reachIsland(id, 12, 77).phase, "packed");
  assert.equal(reachIsland(id, 28, 4).phase, "packed");
  assert.equal(deliverMail(id, route, 144).phase, "packed");
  assert.equal(reachIsland(id, 28, 77).phase, "island");
  assert.equal(loadMail(id).phase, "loaded");
  assert.equal(deliverMail(id, 1 - route, 180).phase, "loaded");
  assert.equal(deliverMail(id, route, 18).phase, "loaded");
  assert.equal(deliverMail(id, route, 167).air, 167);
  assert.equal(deliverMail(id, route, 206).air, 167);
  assert.equal(receiptList().length, route + 1);
}

const safari = process.env.PARK_ENGINE === "webkit",
  browser = await (safari ? webkit : chromium).launch(
    safari ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/island-mail/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const touch of safari ? [true] : [false, true]) {
    const tag = safari ? "webkit" : touch ? "touch" : "desktop",
      route = touch ? 0 : 1,
      seal = touch ? 2 : 1;
    const ctx = await browser.newContext({
      viewport: touch
        ? { width: 390, height: 808 }
        : { width: 1100, height: 760 },
      hasTouch: touch,
      isMobile: touch,
    });
    const p = await ctx.newPage(),
      errors = [];
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (
        /shader error|GL_INVALID|VALIDATE_STATUS|THREE.WebGLProgram/i.test(
          m.text(),
        )
      )
        errors.push(m.text());
    });
    const tap = (l) => (touch ? l.tap() : l.click()),
      btn = (name) => p.getByRole("button", { name, exact: true });
    const stage = (game, step) =>
      p.waitForFunction(
        ([g, s]) => JSON.parse(render_game_to_text())[g]?.stage === s,
        [game, step],
        { timeout: 90000 },
      );
    const read = (g) =>
      p.evaluate((k) => JSON.parse(render_game_to_text())[k], g);
    const snap = (n) =>
      p.screenshot({ path: new URL(tag + "-" + n + ".jpg", out).pathname });
    const ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    const ledger = async () => {
      await tap(p.locator("#journal"));
      await tap(p.locator("[data-mail-ledger]"));
      await p.locator(".mail-ledger").waitFor();
    };
    try {
      await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
      await ready();
      await tap(p.locator("#playmenu"));
      await tap(p.locator('[data-station="motorferry"]'));
      await stage("motorFerry", "quay");
      await tap(btn("带上岛邮袋"));
      await tap(p.locator('[data-mail-route="' + route + '"]'));
      await tap(p.locator('[data-mail-seal="' + seal + '"]'));
      await snap("packing");
      await tap(p.locator("[data-mail-pack]"));
      const order = (await read("motorFerry")).mail;
      assert.ok(order?.id);
      assert.equal(order.phase, "packed");
      assert.equal(order.seal, seal);
      await p.reload();
      await ready();
      await ledger();
      await tap(btn("回灯塔港骑车"));
      await stage("motorFerry", "quay");
      assert.equal((await read("motorFerry")).mail.id, order.id);
      for (const n of ["骑向渡轮", "请爸爸骑上船"]) await tap(btn(n));
      await stage("motorFerry", "parked");
      for (const n of ["扣好前轮绑带", "扣好后轮绑带", "收跳板，出港"])
        await tap(btn(n));
      await stage("motorFerry", "moored");
      for (const n of [
        "解开前轮绑带",
        "解开后轮绑带",
        "骑向枫叶岛",
        "请爸爸骑下船",
      ])
        await tap(btn(n));
      await stage("motorFerry", "arrived");
      assert.equal((await read("motorFerry")).mail.phase, "island");
      await p.reload();
      await ready();
      await ledger();
      await tap(btn("回枫叶岛换乘"));
      await stage("motorFerry", "arrived");
      await snap("handoff");
      await tap(btn("把邮袋交给水上飞机"));
      await stage("seaplane", "ready");
      assert.equal((await read("seaplane")).mail.id, order.id);
      await tap(btn(mailStops[1 - route]));
      assert.equal((await read("seaplane")).mail, null);
      await tap(btn(mailStops[route]));
      assert.equal((await read("seaplane")).mail.seal, seal);
      await p.reload();
      await ready();
      await ledger();
      await tap(btn("回水上邮机"));
      await stage("seaplane", "ready");
      await tap(btn("请领航员帮忙"));
      await stage("seaplane", "air");
      await snap("flight");
      await stage("seaplane", "arrived");
      const end = await read("seaplane");
      assert.ok(end.cargoDelivered && end.mail.flown > 120);
      assert.equal(end.mail.phase, "delivered");
      await tap(btn("岛邮投递簿"));
      const receipt = p.locator("[data-mail-print] canvas");
      assert.equal(await receipt.getAttribute("width"), "1240");
      assert.equal(await receipt.getAttribute("height"), "820");
      assert.ok(
        (await receipt.getAttribute("aria-label")).includes(mailStops[route]),
      );
      const download = p.waitForEvent("download");
      await tap(p.locator("[data-mail-print] a"));
      const file = await download;
      assert.ok(file.suggestedFilename().includes(mailStops[route]));
      const path = new URL(tag + "-receipt.png", out);
      await file.saveAs(path.pathname);
      assert.equal((await readFile(path)).readUInt32BE(16), 1240);
      await p.reload();
      await ready();
      await ledger();
      assert.equal(await p.locator("[data-mail-records] button").count(), 1);
      assert.deepEqual(errors, []);
      console.log(
        tag,
        mailStops[route],
        order.seal,
        Math.round(end.mail.flown),
        "m; all three checkpoints restored, receipt exported",
      );
    } catch (e) {
      await snap("failed").catch(() => {});
      console.error(
        await p
          .locator("button:visible")
          .allTextContents()
          .catch(() => []),
      );
      throw e;
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
