import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const sf = process.env.PARK_ENGINE === "webkit",
  browser = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
async function check(touch) {
  const p = await browser.newPage({
      viewport: touch
        ? { width: 375, height: 785 }
        : { width: 980, height: 680 },
      isMobile: touch,
      hasTouch: touch,
    }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (n) => (touch ? n.tap() : n.click()),
    btn = (n) => p.getByRole("button", { name: n, exact: true }),
    s = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  const lens = () => click(btn("调整载具镜头")),
    ready = () =>
      p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const board = async () => {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-outing="motor"]'));
    await btn("调整载具镜头").waitFor();
  };
  const angle = (st) =>
    Math.atan2(
      Math.sin(
        Math.atan2(
          st.camera.position[0] - st.camera.aim[0],
          st.camera.position[2] - st.camera.aim[2],
        ) - st.outing.motorHeading,
      ),
      Math.cos(
        Math.atan2(
          st.camera.position[0] - st.camera.aim[0],
          st.camera.position[2] - st.camera.aim[2],
        ) - st.outing.motorHeading,
      ),
    );
  let cdp;
  async function drag(dx) {
    const x = touch ? 110 : 410,
      y = touch ? 370 : 310;
    if (cdp) {
      for (const [type, coords] of [
        ["touchStart", [[x, y]]],
        ["touchMove", [[x + dx, y]]],
        ["touchEnd", []],
      ])
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: coords.map(([x, y]) => ({ x, y })),
        });
    } else if (touch) {
      await p.locator("#park canvas").evaluate(
        (el, [x, y, dx]) => {
          for (const [type, off] of [
            ["pointerdown", 0],
            ["pointermove", dx],
            ["pointerup", dx],
          ])
            el.dispatchEvent(
              new PointerEvent(type, {
                pointerType: "touch",
                pointerId: 42,
                clientX: x + off,
                clientY: y,
                bubbles: true,
              }),
            );
        },
        [x, y, dx],
      );
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx, y, { steps: 4 });
      await p.mouse.up();
    }
  }
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await ready();
    await board();
    if (touch && !sf) cdp = await p.context().newCDPSession(p);
    // WebKit's simulated touchscreen supports taps but no native multi-point gesture.
    if (!sf) {
      const initialAngle = angle(await s());
      if (touch) {
        await drag(3);
        assert.ok(Math.abs(angle(await s()) - initialAngle) < 0.001);
      }
      await drag(67);
      await p.waitForTimeout(110);
      assert.ok(Math.abs(angle(await s()) - initialAngle) > 0.3);
    }
    await lens();
    await click(btn("左侧"));
    await click(btn("锁定镜头"));
    await click(btn("慢速观景"));
    await click(btn("继续骑行"));
    await p.waitForTimeout(1600);
    let curr = await s();
    assert.ok(
      curr.camera.locked &&
        curr.outing.slowRide &&
        curr.outing.speed > 1.8 &&
        curr.outing.speed < 2.26,
    );
    if (!sf) {
      await drag(98);
      await p.mouse.wheel(0, -290);
      if (cdp) {
        const send = (type, points) =>
          cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: points.map(([id, x, y]) => ({ id, x, y })),
          });
        await send("touchStart", [
          [1, 80, 350],
          [2, 185, 350],
        ]);
        await send("touchMove", [
          [1, 40, 350],
          [2, 220, 350],
        ]);
        await send("touchEnd", []);
      }
    }
    await p.waitForTimeout(220);
    const frozen = await s();
    assert.ok(Math.abs(angle(frozen) - Math.PI / 2) < 0.003);
    assert.equal(frozen.camera.zoom, curr.camera.zoom);
    await lens();
    await click(btn("车头"));
    await p.locator("[data-view-distance]").fill("3.8");
    await click(btn("继续骑行"));
    await p.waitForTimeout(150);
    assert.ok(Math.abs(angle(await s())) < 0.002);
    assert.equal((await s()).camera.zoom, 3.8);
    await p.reload();
    await ready();
    await board();
    curr = await s();
    assert.ok(curr.camera.locked && curr.outing.slowRide);
    await lens();
    assert.equal(await btn("锁定镜头").getAttribute("aria-pressed"), "true");
    await click(btn("锁定镜头"));
    await click(btn("慢速观景"));
    await click(btn("继续骑行"));
    await p.waitForTimeout(1750);
    curr = await s();
    assert.ok(curr.outing.speed > 4.15 && !curr.camera.locked);
    if (!sf) {
      await drag(78);
      await p.waitForTimeout(120);
      assert.ok(Math.abs(angle(await s()) - angle(curr)) > 0.35);
    }
    assert.deepEqual(errors, []);
    console.log(
      sf ? "webkit" : touch ? "touch" : "desktop",
      "locked framing, explicit adjustments and slow or regular motorcycle speed across reloads passed",
    );
  } finally {
    await p.close();
  }
}
try {
  for (const touch of sf ? [true] : [false, true]) await check(touch);
} finally {
  await browser.close();
}
