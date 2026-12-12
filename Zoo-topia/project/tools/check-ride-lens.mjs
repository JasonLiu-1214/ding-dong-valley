import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const out = new URL("../output/playwright/ride-lens/", import.meta.url);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
async function play(touch) {
  const p = await browser.newPage({
    viewport: touch
      ? { width: 375, height: 740 }
      : { width: 1000, height: 700 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (el) => (touch ? el.tap() : el.click()),
    btn = (name) => p.getByRole("button", { name, exact: true });
  const read = () => p.evaluate(() => JSON.parse(render_game_to_text()));
  const angle = (s) =>
    Math.atan2(
      Math.sin(
        Math.atan2(
          s.camera.position[0] - s.camera.aim[0],
          s.camera.position[2] - s.camera.aim[2],
        ) - s.outing.motorHeading,
      ),
      Math.cos(
        Math.atan2(
          s.camera.position[0] - s.camera.aim[0],
          s.camera.position[2] - s.camera.aim[2],
        ) - s.outing.motorHeading,
      ),
    );
  try {
    await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    for (const [id, title, front, seat, back] of [
      ["motor", "摩托镜头", "车头", "后座", "继续骑行"],
      ["cruise", "游轮镜头", "船头", "甲板", "继续航行"],
      ["plane", "飞机镜头", "机头", "座舱", "继续飞行"],
    ]) {
      await click(p.locator("#playmenu"));
      await click(
        p.locator(
          id === "motor"
            ? '[data-outing="motor"]'
            : '[data-voyage="' + id + '"]',
        ),
      );
      await p.waitForTimeout(420);
      if (id === "motor")
        assert.ok(Math.abs(angle(await read()) - (3 * Math.PI) / 4) < 0.01);
      if (touch) await click(btn("调整载具镜头"));
      else await p.keyboard.press("v");
      const panel = p.getByRole("dialog", { name: title });
      await panel.waitFor();
      const preview = panel.locator("canvas");
      await p.waitForFunction(() => {
        const c = document.querySelector(".ride-view canvas");
        if (!c || c.width < 300) return false;
        const a = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let hi = 0,
          lo = 255;
        for (let i = 0; i < a.length; i += 404) {
          hi = Math.max(hi, a[i]);
          lo = Math.min(lo, a[i]);
        }
        return hi - lo > 38;
      });
      const stopped = (await read()).position,
        initial = await preview.evaluate((c) => c.toDataURL());
      await click(btn(id === "motor" ? "右侧" : "左侧"));
      await p.waitForTimeout(320);
      assert.notEqual(await preview.evaluate((c) => c.toDataURL()), initial);
      if (id === "motor")
        assert.ok(Math.abs(angle(await read()) + Math.PI / 2) < 0.02);
      await panel.locator("[data-view-angle]").fill("34");
      await panel.locator("[data-view-height]").fill("17");
      await panel.locator("[data-view-distance]").fill("4.2");
      await click(btn(seat));
      assert.ok(await panel.locator("[data-distance]").isHidden());
      if (id === "motor") assert.ok((await read()).camera.passenger);
      await click(btn(front));
      assert.equal(await panel.locator("[data-view-angle]").inputValue(), "0");
      assert.equal(
        await panel.locator("[data-view-height]").inputValue(),
        "17",
      );
      assert.equal(
        await panel.locator("[data-view-distance]").inputValue(),
        "4.2",
      );
      await panel.locator("[data-view-angle]").fill("-29");
      if (id === "motor")
        await p.screenshot({
          path: new URL(touch ? "touch.jpg" : "desktop.jpg", out).pathname,
        });
      assert.deepEqual((await read()).position, stopped);
      await click(btn(back));
      await panel.waitFor({ state: "hidden" });
      if (id === "motor") {
        await p.waitForTimeout(550);
        assert.ok(Math.abs(angle(await read()) + (29 * Math.PI) / 180) < 0.01);
        await click(btn("乘客视角"));
        await click(btn("跟拍视角"));
        await p.waitForTimeout(180);
        assert.ok(Math.abs(angle(await read()) + (29 * Math.PI) / 180) < 0.01);
        await click(btn("视角回正"));
        await p.waitForTimeout(120);
        assert.ok(Math.abs(angle(await read())) < 0.01);
        await click(btn("沿路停车"));
        await click(btn("下车走走"));
      } else await click(btn(id === "plane" ? "回到机场" : "回到码头"));
      assert.ok(await btn("调整载具镜头").isHidden());
    }
    const startRide = async (kind) => {
      await click(p.locator("#playmenu"));
      await click(
        p.locator(
          kind === "motor"
            ? '[data-outing="motor"]'
            : '[data-voyage="' + kind + '"]',
        ),
      );
      await click(btn("调整载具镜头"));
    };
    await startRide("motor");
    await p.locator("[data-view-angle]").fill("51");
    await p.locator("[data-view-height]").fill("19");
    await click(btn("后座"));
    await p.locator("[data-view-angle]").fill("-28");
    await click(btn("下次用这个机位"));
    assert.ok(await btn("下次用这个机位").isDisabled());
    await p.reload();
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await startRide("cruise");
    assert.ok(await btn("取消记忆").isHidden());
    await click(btn("继续航行"));
    await click(btn("回到码头"));
    await startRide("motor");
    assert.equal(await btn("后座").getAttribute("aria-pressed"), "true");
    assert.equal(await p.locator("[data-view-angle]").inputValue(), "-28");
    await click(btn("继续骑行"));
    await click(btn("跟拍视角"));
    await click(btn("调整载具镜头"));
    assert.equal(await p.locator("[data-view-angle]").inputValue(), "51");
    assert.equal(await p.locator("[data-view-height]").inputValue(), "19");
    await click(btn("后座"));
    await click(btn("取消记忆"));
    await click(btn("继续骑行"));
    if (touch) await click(btn("视角回正"));
    else await p.keyboard.press("Home");
    await p.waitForTimeout(130);
    assert.ok(
      !(await read()).camera.passenger && Math.abs(angle(await read())) < 0.02,
    );
    await click(btn("沿路停车"));
    await click(btn("下车走走"));
    await p.evaluate(() =>
      localStorage.setItem(
        "zoo-topia.ride-lens.motor.v1",
        '{"seat":false,"follow":{"yaw":"wrong","pitch":0,"zoom":0}}',
      ),
    );
    await startRide("motor");
    assert.equal(await p.locator("[data-view-angle]").inputValue(), "135");
    assert.ok(await btn("取消记忆").isHidden());
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
try {
  await Promise.all([play(false), play(true)]);
  console.log(
    "Live camera preview, four bearings, seat, sliders, pause, preserved frame and default forward reset on motorcycle, cruiser and plane passed.",
  );
} finally {
  await browser.close();
}
