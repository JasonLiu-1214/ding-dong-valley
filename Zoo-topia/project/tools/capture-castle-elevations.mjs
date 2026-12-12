import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const folder = new URL("../output/playwright/castle-rebuild/", import.meta.url);
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 768, height: 512 },
    deviceScaleFactor: 1,
  });
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  await page.route("**/match-elevation", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0"></body>',
    }),
  );
  await page.goto(
    (process.env.PARK_URL || "http://127.0.0.1:5198") + "/match-elevation",
  );
  await page.evaluate(async () => {
    const { T } = await import("/src/rebuilt/landmark-craft.js");
    const { makeCastle } = await import("/src/rebuilt/rabbit-palace.js");
    const r = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    r.setSize(768, 512);
    document.body.appendChild(r.domElement);
    r.toneMapping = T.ACESFilmicToneMapping;
    const s = new T.Scene();
    s.background = new T.Color("#f6efe2");
    s.add(new T.HemisphereLight(0xfff4de, 0x978a72, 1.95));
    const sun = new T.DirectionalLight(0xffebcf, 2.12);
    s.add(sun);
    s.add(makeCastle());
    window.renderElevation = ([angle, origin, scale]) => {
      const c = new T.OrthographicCamera(
        -origin / scale,
        (768 - origin) / scale,
        459 / scale,
        -53 / scale,
        0.05,
        100,
      );
      c.position.set(31 * Math.sin(angle), 0, 31 * Math.cos(angle));
      c.lookAt(0, 0, 0);
      sun.position.set(
        15 * Math.sin(angle) - 11 * Math.cos(angle),
        17,
        15 * Math.cos(angle) + 11 * Math.sin(angle),
      );
      r.render(s, c);
    };
  });
  await page.waitForLoadState("networkidle");
  for (const [label, parameters] of Object.entries({
    front: [0, 400.5, 34.91],
    back: [Math.PI, 348, 35.1],
    west: [-Math.PI / 2, 408, 35.5],
    east: [Math.PI / 2, 346, 35.5],
  })) {
    await page.evaluate((params) => window.renderElevation(params), parameters);
    await page.screenshot({ path: new URL(label + ".png", folder).pathname });
  }
  if (failures.length) throw new Error(failures.join("\n"));
} finally {
  await browser.close();
}
