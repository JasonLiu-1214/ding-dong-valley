import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/lantern-room/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const ctx = await browser.newContext({
    viewport: touch ? { width: 390, height: 780 } : { width: 930, height: 650 },
    hasTouch: touch,
    isMobile: touch,
  });
  await ctx.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      const draw = r.render.bind(r);
      r.render = (s, c) => {
        if (s.isScene && s.fog && c.isPerspectiveCamera) {
          window.testCoast = s;
          window.testCamera = c;
        }
        return draw(s, c);
      };
    });
  });
  const p = await ctx.newPage(),
    errors = [];
  p.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (/Shader Error/.test(m.text())) errors.push(m.text());
  });
  const press = (b) => (touch ? b.tap() : b.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    read = () =>
      p.evaluate(() => JSON.parse(render_game_to_text()).lanternRoom);
  const ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 }),
    enter = async (id) => {
      await press(p.locator("#playmenu"));
      await press(p.locator('[data-station="' + id + '"]'));
    };
  const slot = (i) => p.locator('[data-lamp-slot="' + i + '"]');
  const shot = (n, clean = false) =>
    p.screenshot({
      path: new URL((touch ? "touch-" : "desktop-") + n + ".jpg", out).pathname,
      quality: 95,
      style: clean ? "body > :not(#park){visibility:hidden!important}" : "",
    });
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await press(p.locator("#time"));
    await press(p.locator('[data-time="dusk"]'));
    await enter("beacon");
    await slot(0).waitFor();
    await press(slot(0));
    await press(slot(3));
    assert.equal((await read()).mask, 0);
    assert.ok(await btn("挂起我的灯语").isDisabled());
    if (!touch) {
      const [px, py] = await p.evaluate(() => {
        let obj;
        testCoast.traverse((o) => {
          if (o.userData.windowNumber === 1 && o.children.length) obj = o;
        });
        const v = obj
          .getWorldPosition(obj.position.clone())
          .project(testCamera);
        return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
      });
      await p.mouse.click(px, py);
      await p.keyboard.press("6");
    } else {
      await press(slot(1));
      await press(slot(5));
    }
    assert.equal((await read()).mask, 34);
    await press(btn("灯色 · 蜂蜜金"));
    assert.equal((await read()).glass, 1);
    await p.waitForFunction(
      () => JSON.parse(render_game_to_text()).lanternRoom.level > 0.78,
    );
    await shot("lens");
    if (!touch) await shot("cover", true);
    await press(btn("挂起我的灯语"));
    await press(btn("到海上认灯"));
    assert.equal((await read()).stage, "water");
    await p.waitForFunction(
      () => testCoast.getObjectByName("海湾灯塔信号")?.userData.strength > 0.74,
    );
    await shot("beacon");
    await press(btn("拍灯塔合影"));
    await p.waitForFunction(() =>
      localStorage
        .getItem("zoo-topia.lighthouse-signal.v1")
        ?.startsWith("data:image/jpeg"),
    );
    await press(btn("回到灯室"));
    await press(slot(2));
    await press(btn("继续游园"));
    await p.reload();
    await ready();
    await enter("beacon");
    await slot(0).waitFor();
    assert.equal((await read()).mask, 34);
    assert.equal((await read()).glass, 1);
    for (const id of ["whalewatch", "seaplane"]) {
      await enter(id);
      await p.waitForFunction(
        () =>
          !JSON.parse(render_game_to_text()).lanternRoom &&
          testCoast.getObjectByName("海湾灯塔信号")?.userData.signalMask === 34,
      );
      assert.equal(
        await p.evaluate(
          () => testCoast.getObjectByName("海湾灯塔信号").userData.signalGlass,
        ),
        1,
      );
    }
    if (!touch) {
      await p.evaluate(() =>
        localStorage.setItem(
          "zoo-topia.shell-cove.v1",
          JSON.stringify({ pieces: ["fan", "spiral", "star"], lit: true }),
        ),
      );
      await enter("shellcove");
      await press(btn("上岸探险"));
      await press(btn("海湾地图"));
      await press(p.locator('[data-cove-place="light"]'));
      await press(btn("上灯塔看海"));
      await press(btn("打开灯室"));
      await slot(0).waitFor();
      await press(btn("回灯塔露台"));
      assert.equal(await read(), null);
      assert.equal(
        await p.evaluate(
          () => JSON.parse(render_game_to_text()).shellCove.stage,
        ),
        "balcony",
      );
      await press(btn("打开灯室"));
      await slot(0).waitFor();
      await enter("whalewatch");
      await btn("开船出港").waitFor();
      assert.equal(await read(), null);
    }
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
try {
  await play(false);
  await play(true);
  console.log(
    "Physical shutter hit, keyboard and touch, six-beat signal, colour retention, personalized lamp on two voyages, saved postcard, balcony return and scene travel passed.",
  );
} finally {
  await browser.close();
}
