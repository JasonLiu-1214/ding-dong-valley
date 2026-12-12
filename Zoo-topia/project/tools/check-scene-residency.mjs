import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await b.newPage({ viewport: { width: 700, height: 510 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/Shader Error|INVALID_OPERATION|GL_INVALID/.test(m.text()))
      errors.push(m.text());
  });
  await p.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    const buffers = new Map();
    const gl = WebGL2RenderingContext.prototype,
      allocate = gl.bufferData,
      del = gl.deleteBuffer;
    const bindings = new Map([
      [gl.ARRAY_BUFFER, gl.ARRAY_BUFFER_BINDING],
      [gl.ELEMENT_ARRAY_BUFFER, gl.ELEMENT_ARRAY_BUFFER_BINDING],
      [gl.UNIFORM_BUFFER, gl.UNIFORM_BUFFER_BINDING],
    ]);
    gl.bufferData = function (target, source, usage, offset = 0, length) {
      const r = allocate.apply(this, arguments),
        binding = bindings.get(target);
      if (binding) {
        const key = this.getParameter(binding),
          stride = source?.BYTES_PER_ELEMENT ?? 1;
        if (key)
          buffers.set(
            key,
            typeof source === "number"
              ? source
              : length
                ? length * stride
                : (source?.byteLength ?? 0) - offset * stride,
          );
      }
      return r;
    };
    gl.deleteBuffer = function (h) {
      buffers.delete(h);
      return del.call(this, h);
    };
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: r }) => {
      if (!r.isWebGLRenderer) return;
      window.rinkGpu = () => ({
        bytes: [...buffers.values()].reduce((a, b) => a + b, 0),
        geometries: r.info.memory.geometries,
        textures: r.info.memory.textures,
        programs: r.info.programs.length,
      });
    });
  });
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const read = () => p.evaluate(() => rinkGpu()),
    samples = [["park", await read()]];
  for (const id of [
    "pond",
    "woodrail",
    "fireduet",
    "snowsled",
    "shellcove",
    "whalewatch",
    "beacon",
    "seaplane",
    "iceskate",
    "flotilla",
    "pond",
    "fireduet",
    "shellcove",
  ]) {
    await p.locator("#playmenu").click();
    await p.locator('[data-station="' + id + '"]').click();
    await p.locator("#panel").waitFor({ state: "hidden" });
    await p.locator("#leave").waitFor();
    await p.waitForTimeout(430);
    const sample = await read();
    samples.push([id, sample]);
    console.log(
      id,
      Math.round((sample.bytes / 1048576) * 10) / 10,
      sample.geometries,
      sample.textures,
      sample.programs,
    );
    await p.locator("#leave").click();
  }
  assert.deepEqual(errors, []);
  const start = samples[0][1],
    last = samples.at(-1)[1],
    peak = Math.max(...samples.map((s) => s[1].bytes));
  const samplesById = Object.fromEntries(samples);
  assert.ok(
    samplesById.shellcove.bytes - samplesById.seaplane.bytes > 3 * 1048576,
    "older excursions released their buffer stores",
  );
  assert.ok(
    samplesById.shellcove.geometries - samplesById.seaplane.geometries > 40,
    "older geometry was evicted",
  );
  console.log(
    "Driver buffer stores",
    JSON.stringify({
      initial: start.bytes,
      peak,
      final: last.bytes,
      geometries: last.geometries,
      textures: last.textures,
      programs: last.programs,
    }),
  );
} finally {
  await b.close();
}
