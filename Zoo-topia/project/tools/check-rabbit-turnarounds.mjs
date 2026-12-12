// Start Vite first. This loads the same actors and GLBs as the park, then
// photographs their bind pose from the three orthographic design directions.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const dir = new URL("../output/playwright/rabbit-family/", import.meta.url);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 866 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route("**/family-orthos", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0"><canvas id="sheet" width="1200" height="866"></canvas></body>',
    }),
  );
  await page.goto(
    (process.env.PARK_DEV_URL || "http://127.0.0.1:5198") + "/family-orthos",
  );
  for (const [role, name] of [
    ["child", "兔芽"],
    ["mother", "兔妈妈"],
    ["father", "兔爸爸"],
  ]) {
    const stats = await page.evaluate(
      async ({ role, name }) => {
        const { T } = await import("/src/rebuilt/landmark-craft.js");
        const { makeHeroRabbit, plushMapsReady } = await import(
          "/src/hero-rabbit.js"
        );
        await plushMapsReady;
        const renderer = new T.WebGLRenderer({
          antialias: true,
          preserveDrawingBuffer: true,
        });
        renderer.setSize(400, 400, false);
        renderer.setPixelRatio(1);
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        const scene = new T.Scene();
        scene.background = new T.Color(0xffffff);
        scene.add(new T.HemisphereLight(0xfff5e6, 0xffe5ce, 1.7));
        const light = new T.DirectionalLight(0xfff4e7, 1.65);
        light.position.set(-3, 5, 4);
        scene.add(light);
        const edge = new T.DirectionalLight(0xffeed9, 0.6);
        edge.position.set(2, 3, -3);
        scene.add(edge);
        const toy = makeHeroRabbit({ character: role });
        scene.add(toy);
        // Undo the idle breathing offset for an exact comparison to the painted T-pose.
        for (const n of [
          "head",
          "earL",
          "earR",
          "arm0",
          "arm1",
          "elbow0",
          "elbow1",
          "hip0",
          "hip1",
          "knee0",
          "knee1",
        ]) {
          toy.getObjectByName(n).rotation.set(0, 0, 0);
        }
        toy
          .getObjectsByProperty("name", "跗")
          .forEach((n) => n.rotation.set(0, 0, 0));
        toy.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(toy, true),
          size = box.getSize(new T.Vector3()),
          mid = box.getCenter(new T.Vector3());
        const half = size.y * 0.54;
        const camera = new T.OrthographicCamera(
          -half,
          half,
          half,
          -half,
          0.02,
          20,
        );
        const canvas = document.getElementById("sheet"),
          ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 1200, 866);
        const art = new Image();
        art.src = "/design/rabbit-family/" + role + ".png";
        await art.decode();
        const centers = {
          child: [320, 886, 1455],
          mother: [259, 751, 1264],
          father: [348, 874, 1417],
        }[role];
        const widths = (art.naturalWidth / 3) * 0.86,
          labels = ["正面", "侧面", "背面"];
        ctx.font = '19px -apple-system,"PingFang SC",sans-serif';
        ctx.fillStyle = "#52473f";
        ctx.fillText(name + "  ·  二维设定", 22, 28);
        ctx.fillText("Three.js 模型", 22, 458);
        for (let i = 0; i < 3; i++) {
          const imgH = 381,
            imgW = (widths * imgH) / art.naturalHeight;
          ctx.drawImage(
            art,
            centers[i] - widths / 2,
            0,
            widths,
            art.naturalHeight,
            200 + i * 400 - imgW / 2,
            44,
            imgW,
            imgH,
          );
          const a = [0, Math.PI / 2, Math.PI][i];
          camera.position
            .copy(mid)
            .add(new T.Vector3(Math.sin(a) * 4, 0, Math.cos(a) * 4));
          camera.lookAt(mid);
          renderer.render(scene, camera);
          ctx.drawImage(renderer.domElement, 400 * i, 466, 400, 400);
          ctx.fillStyle = "#655a50";
          if (i > 0) ctx.fillText(labels[i], i * 400 + 181, 28);
          else ctx.fillText(labels[i], 236, 28);
        }
        const skins = [];
        toy.traverse((o) => {
          if (o.isSkinnedMesh) skins.push(o);
        });
        const sample = skins
          .map((s) => s.geometry.attributes.position.count)
          .reduce((a, b) => a + b, 0);
        const ears = toy.getObjectByName("earR"),
          lid = toy.getObjectByName("lid0");
        toy.userData.update(3.99, 0, false);
        const closed = lid.scale.y;
        toy.userData.update(4.3, 1, false);
        const data = {
          limbs: skins.length,
          vertices: sample,
          ear: ears.rotation.z,
          closed,
          open: lid.scale.y,
        };
        renderer.dispose();
        renderer.forceContextLoss();
        return data;
      },
      { role, name },
    );
    assert.equal(stats.limbs, 4);
    assert.ok(stats.vertices > 8000);
    assert.ok(
      stats.open > 0.95 && stats.closed < 0.2 && Math.abs(stats.ear) > 0.0001,
    );
    await page
      .locator("#sheet")
      .screenshot({
        path: new URL(role + "-comparison.jpg", dir).pathname,
        quality: 94,
      });
    console.log(role, stats);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
