import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, webkit } from "playwright";
const sf = process.env.PARK_ENGINE === "webkit",
  b = await (sf ? webkit : chromium).launch(
    sf ? {} : { channel: "chrome", args: ["--use-angle=metal"] },
  );
const out = new URL("../output/playwright/mist-optics/", import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const touch of sf ? [true] : [false, true]) {
    const c = await b.newContext({
        viewport: touch
          ? { width: 390, height: 796 }
          : { width: 1040, height: 695 },
        hasTouch: touch,
        isMobile: touch,
      }),
      p = await c.newPage(),
      err = [],
      tag = sf ? "webkit" : touch ? "touch" : "desktop";
    p.on("pageerror", (e) => err.push(e.message));
    p.on("console", (m) => {
      if (
        /Shader Error|GL_INVALID|VALIDATE_STATUS|THREE.WebGLProgram/i.test(
          m.text(),
        )
      )
        err.push(m.text());
    });
    await p.addInitScript(() => {
      window.__THREE_DEVTOOLS__ = new EventTarget();
      __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
        if (!r.isWebGLRenderer) return;
        const render = r.render.bind(r);
        r.render = (s, c) => {
          if (s.fog && c.isPerspectiveCamera) {
            window.opticalWorld = s;
            window.opticalEye = c;
          }
          return render(s, c);
        };
      });
    });
    const press = (l) => (touch ? l.tap() : l.click()),
      btn = (name) => p.getByRole("button", { name, exact: true }),
      state = () => p.evaluate(() => JSON.parse(render_game_to_text()));
    async function capture(key) {
      const data = await p.evaluate((k) => localStorage.getItem(k), key);
      assert.ok(data?.startsWith("data:image/jpeg;base64,"));
      await writeFile(
        new URL(tag + "-" + key.split(".")[1] + ".jpg", out),
        Buffer.from(data.split(",")[1], "base64"),
      );
    }
    try {
      await p.goto(process.env.PARK_URL || "http://localhost:5198");
      await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await press(p.locator("#map"));
      await press(p.locator('[data-place="overlook"]'));
      await press(p.locator("#time"));
      await press(p.locator('[data-time="dawn"]'));
      await press(btn("找清晨的雾虹"));
      assert.equal((await state()).mistWatch, "fogbow");
      await press(btn("拍清晨雾虹"));
      assert.equal(
        await p.evaluate(() =>
          localStorage.getItem("zoo-topia.fogbow-photo.v1"),
        ),
        null,
      );
      await press(btn("背对太阳"));
      await p.waitForTimeout(130);
      const angle = await p.evaluate(() => {
        const s = JSON.parse(render_game_to_text()),
          su = opticalWorld.children.find((o) => o.material?.uniforms?.fogbow)
            .material.uniforms;
        const dir = opticalEye.getWorldDirection(opticalEye.position.clone());
        return [Math.acos(-dir.dot(su.sunDir.value)), su.fogbow.value];
      });
      assert.ok(
        Math.abs(angle[0] - (0.695 - 0.19)) < 0.008 && angle[1] === 1,
        JSON.stringify(angle),
      );
      await press(btn("拍清晨雾虹"));
      await p.waitForFunction(() =>
        localStorage.getItem("zoo-topia.fogbow-photo.v1"),
      );
      await capture("zoo-topia.fogbow-photo.v1");
      await press(btn("结束观景"));
      await press(p.locator("#journal"));
      await press(p.locator("[data-mist-book]"));
      await press(btn("吊篮光环"));
      assert.equal(await p.locator(".mist-actions a").count(), 0);
      await press(btn("坐气球找光环"));
      const normal = await state();
      assert.equal(normal.mistWatch, "cloudglory");
      assert.equal(normal.balloonRide.target, 3);
      await press(btn("拍云上光环"));
      assert.equal(
        await p.evaluate(() =>
          localStorage.getItem("zoo-topia.cloud-glory-photo.v1"),
        ),
        null,
      );
      await p.waitForFunction(
        () => JSON.parse(render_game_to_text()).balloonRide.seen.includes(3),
        null,
        { timeout: 45000 },
      );
      if (!touch) {
        await p.mouse.move(525, 357);
        await p.mouse.down();
        await p.mouse.move(789, 365, { steps: 4 });
        await p.mouse.up();
        await press(btn("拍云上光环"));
        assert.equal(
          await p.evaluate(() =>
            localStorage.getItem("zoo-topia.cloud-glory-photo.v1"),
          ),
          null,
        );
      }
      await press(btn("找吊篮的影子"));
      await p.waitForTimeout(175);
      await press(btn("拍云上光环"));
      await p.waitForFunction(() =>
        localStorage.getItem("zoo-topia.cloud-glory-photo.v1"),
      );
      await capture("zoo-topia.cloud-glory-photo.v1");
      const ring = await p.evaluate(() => {
        const o = opticalWorld.getObjectByName("吊篮下的晨雾"),
          dir = opticalEye.getWorldDirection(opticalEye.position.clone());
        return {
          visible: o.visible,
          alignment: -dir.dot(o.material.uniforms.sun.value),
          height: o.material.uniforms.basket.value.y,
          cloud: o.position.y,
        };
      });
      assert.ok(
        ring.visible && ring.alignment > 0.999 && ring.height - ring.cloud > 10,
      );
      await press(p.locator("#journal"));
      await press(p.locator("[data-mist-book]"));
      await press(btn("山顶雾虹"));
      const magnifier = p.locator(".mist-view canvas"),
        pixels = () => magnifier.evaluate((c) => c.toDataURL());
      const middle = await pixels();
      await magnifier.press("ArrowRight");
      assert.notEqual(await pixels(), middle);
      await press(btn("吊篮光环"));
      const save = p.getByRole("link", { name: "保存双景观察卡" });
      await save.waitFor();
      const download = p.waitForEvent("download");
      await press(save);
      await (
        await download
      ).saveAs(new URL(tag + "-fieldbook.png", out).pathname);
      await press(btn("回到手册"));
      await press(p.locator("#close"));
      await press(btn("回到吊篮"));
      assert.equal((await state()).mistWatch, null);
      await press(p.locator("#time"));
      await press(p.locator('[data-time="day"]'));
      await p.waitForTimeout(150);
      assert.ok(await p.locator("#balloon-glory").isHidden());
      assert.equal(
        await p.evaluate(
          () => opticalWorld.getObjectByName("吊篮下的晨雾").visible,
        ),
        false,
      );
      assert.deepEqual(err, []);
      console.log(
        tag,
        JSON.stringify({
          bowDegrees: ((angle[0] + 0.19) * 180) / Math.PI,
          ...ring,
        }),
      );
    } finally {
      await c.close();
    }
  }
} finally {
  await b.close();
}
