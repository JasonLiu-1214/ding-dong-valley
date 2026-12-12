import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const out = new URL("../output/playwright/castle-route/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const mobile of process.env.PORTRAIT_ONLY ? [true] : [false, true]) {
    const p = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 808 }
          : { width: 960, height: 680 },
        hasTouch: mobile,
        isMobile: mobile,
      }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const press = async (locator) => (mobile ? locator.tap() : locator.click()),
      btn = (name) => p.getByRole("button", { name, exact: true });
    let touchSession;
    async function drag(from, to) {
      if (mobile) {
        for (const [type, x] of [
          ["touchStart", from],
          ["touchMove", to],
          ["touchEnd", to],
        ]) {
          await touchSession.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: type === "touchEnd" ? [] : [{ x, y: 330, id: 1 }],
          });
        }
      } else {
        await p.mouse.move(from, 330);
        await p.mouse.down();
        await p.mouse.move(to, 330, { steps: 4 });
        await p.mouse.up();
      }
      await p.waitForTimeout(150);
    }
    const state = () => p.evaluate(() => JSON.parse(render_game_to_text()));
    const shot = (name) =>
      p.screenshot({
        path: new URL((mobile ? "touch-" : "desktop-") + name + ".jpg", out)
          .pathname,
      });
    async function walk(points, exitZone) {
      await p.evaluate(
        async ({ points, mobile, exitZone }) => {
          const held = new Set();
          function change(k, down) {
            document.dispatchEvent(
              new KeyboardEvent(down ? "keydown" : "keyup", {
                key: k,
                bubbles: true,
              }),
            );
          }
          try {
            for (const [x, z] of points) {
              const end = performance.now() + 6800;
              for (;;) {
                const s = JSON.parse(render_game_to_text());
                if (s.zone === exitZone) return;
                const dx = x - s.position[0],
                  dz = z - s.position[2];
                if (Math.hypot(dx, dz) < 0.13) break;
                if (performance.now() > end)
                  throw Error(
                    "Blocked walking toward " + [x, z] + " from " + s.position,
                  );
                const needed = new Set();
                if (Math.abs(dx) > 0.075) needed.add(dx > 0 ? "d" : "a");
                if (Math.abs(dz) > 0.075) needed.add(dz > 0 ? "s" : "w");
                if (
                  mobile &&
                  [...new Set([...held, ...needed])].some(
                    (k) => held.has(k) !== needed.has(k),
                  )
                ) {
                  await window.roomPad([...needed]);
                  held.clear();
                  for (const k of needed) held.add(k);
                }
                for (const k of held)
                  if (!needed.has(k)) {
                    change(k, false);
                    held.delete(k);
                  }
                for (const k of needed)
                  if (!held.has(k)) {
                    change(k, true);
                    held.add(k);
                  }
                await new Promise(requestAnimationFrame);
              }
            }
          } finally {
            if (mobile) await window.roomPad([]);
            else for (const k of held) change(k, false);
          }
        },
        { points, mobile, exitZone },
      );
    }
    try {
      if (mobile) {
        const cdp = await p.context().newCDPSession(p);
        touchSession = cdp;
        let previous = "";
        await p.exposeFunction("roomPad", async (keys) => {
          if (previous)
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchEnd",
              touchPoints: [],
            });
          previous = keys.join("");
          if (!previous) return;
          const points = [];
          for (const [i, k] of keys.entries()) {
            const d = { w: "up", s: "down", a: "left", d: "right" }[k],
              r = await p.locator('[data-dir="' + d + '"]').boundingBox();
            points.push({
              x: r.x + r.width / 2,
              y: r.y + r.height / 2,
              id: i + 1,
            });
          }
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: points,
          });
        });
      }
      await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
      await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await press(p.locator("#map"));
      await press(p.locator('[data-place="castle"]'));
      await walk([[2.82, 9.12]], "house");
      await btn("眼睛视角").waitFor();
      await shot("entry");
      await walk([
        [-3.05, 1.58],
        [1.95, 1.58],
      ]);
      await press(btn("坐上沙发"));
      await press(btn("站起来"));
      await walk([
        [2.2, 1.02],
        [6.21, 1.02],
        [6.21, -2.28],
      ]);
      await press(btn("熄灭壁炉"));
      await press(btn("点亮壁炉"));
      const spiral = Array.from({ length: 19 }, (_, i) => {
        const a = 2.09 + (i * 2.16) / 18;
        return [6.7 + 1.4 * Math.cos(a), -7.52 + 1.4 * Math.sin(a)];
      });
      await walk([[5.85, -5.46], ...spiral, [6.75, -8.88], [8.37, -8.94]]);
      assert.ok((await state()).position[1] > 2.56);
      await shot("landing-follow");
      await press(btn("眼睛视角"));
      await p.waitForTimeout(150);
      await shot("landing-eye");
      const before = (await state()).camera;
      await drag(mobile ? 160 : 480, mobile ? 200 : 520);
      assert.notDeepEqual((await state()).camera.aim, before.aim);
      await drag(mobile ? 200 : 520, mobile ? 160 : 480);
      await press(btn("房间俯视"));
      await p.waitForTimeout(180);
      await shot("landing-plan");
      assert.ok(
        (await state()).camera.position[1] > (await state()).position[1] + 5,
      );
      const start = (await state()).position;
      const view = p.viewportSize(),
        tx = view.width / 2 + 44,
        ty = view.height / 2;
      if (mobile) await p.touchscreen.tap(tx, ty);
      else await p.mouse.click(tx, ty);
      await p.waitForFunction(
        ([x, z]) => {
          const pos = JSON.parse(render_game_to_text()).position;
          return Math.hypot(pos[0] - x, pos[2] - z) > 0.23;
        },
        [start[0], start[2]],
        { timeout: 4000 },
      );
      await press(btn("跟随视角"));
      await walk([[9.6, -8.88], [12.85, -8.88], [13.88, -9.37]]);
      await press(btn("切换床头灯"));
      await p.locator("#message").getByText("床头灯熄了，晚安").waitFor();
      await press(btn("切换床头灯"));
      await p.locator("#message").getByText("床头灯亮了").waitFor();
      await shot("bedroom");
      await walk([[12.9, -9.13], [12.9, -12.9], [12.9, -16.3]]);
      await press(btn("转动飞鸟音乐盒"));
      await p.locator("#message").getByText("小鸟转起来，唱了一句旋律").waitFor();
      await shot("bird-room");
      await walk([[12.9, -9.02], [12.9, -4.72], [12.9, -1.52]]);
      await press(btn("转动彩窗灯"));
      await p.locator("#message").getByText("嫩叶绿照上墙了").waitFor();
      // Turn toward the projection wall, then restore the original walking axes.
      const drags = mobile ? 2 : 1;
      const from = mobile ? 58 : 180, to = from + 524 / drags;
      for (let i=0;i<drags;i++) await drag(from,to);
      await shot("lantern-room");
      for (let i=0;i<drags;i++) await drag(to,from);
      await walk([
        [12.9, -8.89],
        [6.75, -8.88],
        ...spiral.reverse(),
        [5.85, -5.46],
        [3.4, -3.7],
        [-3.1, -3.35],
        [-3.4, 1.6],
      ]);
      assert.ok((await state()).position[1] < 0.1);
      await walk([[-4.65, 3.82], [-5.3, 3.34]], "out");
      assert.equal((await state()).zone, "out");
      await press(p.locator("#map"));
      await press(p.locator('[data-place="tree"]'));
      await press(btn("登上树屋"));
      for (const steps of [4, 5, 4]) {
        for (let i=0;i<steps;i++) await press(btn("向上走"));
        await press(btn("摇风铃"));
      }
      await press(btn("进入树冠观星屋"));
      await p.waitForFunction(() => JSON.parse(render_game_to_text()).zone === "treeTop");
      await press(btn("转动星图"));
      await p.locator("#message").getByText("找到了小兔星座").waitFor();
      await shot("tree-cabin");
      const beforeCabinWalk=(await state()).position;
      if(mobile) await p.evaluate(()=>window.roomPad(["w"]));
      else await p.keyboard.down("w");
      try {
        await p.waitForFunction(([x,y,z])=>{
          const pos=JSON.parse(render_game_to_text()).position;
          return Math.abs(pos[1]-y)<.04 && Math.hypot(pos[0]-x,pos[2]-z)>.44;
        },beforeCabinWalk);
      } finally {
        if(mobile) await p.evaluate(()=>window.roomPad([]));
        else await p.keyboard.up("w");
      }
      await press(btn("沿栈道下楼"));
      await p.waitForFunction(() => {
        const state=JSON.parse(render_game_to_text());
        return state.zone==="out" && !state.treeJourney && state.position[1]<1;
      }, null, { timeout: 18000 });
      await btn("登上树屋").waitFor();
      assert.deepEqual(errors, []);
      console.log(
        mobile ? "portrait" : "desktop",
        "castle stairs, bedroom, both hanging rooms, and canopy cabin round trips passed",
      );
    } catch (e) {
      await shot("failure");
      throw e;
    } finally {
      await p.close();
    }
  }
} finally {
  await browser.close();
}
