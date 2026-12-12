import * as T from "three";
import { seeded } from "./sculpt.js";
import { gardenBatches, plantLibrary, broadleaf } from "./garden-flora.js";
import { gardenTexture } from "./garden-terrain.js";
import { box, piece } from "./craft.js";

export function sawnWood(color) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 320;
  const ctx = c.getContext("2d"),
    rng = seeded(2805);
  ctx.fillStyle = "#dac69f";
  ctx.fillRect(0, 0, 160, 320);
  for (let i = 0; i < 570; i++) {
    const x = rng() * 160,
      y = rng() * 360 - 50,
      h = 7 + rng() * 140,
      bend = (rng() - 0.5) * 7;
    ctx.strokeStyle = i % 3 ? "rgba(91,56,31,.16)" : "rgba(255,234,191,.36)";
    ctx.lineWidth = 0.4 + rng() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + bend,
      y + h * 0.35,
      x - bend,
      y + h * 0.58,
      x + 0.4,
      y + h,
    );
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: tex, color, roughness: 0.83 });
}
export function grove(scene, frame, rng) {
  const batch = gardenBatches(scene),
    lib = plantLibrary(batch, { value: 0 });
  for (let i = 0; i < 26; i++) {
    const x = (rng() - 0.5) * 28,
      z = -5.4 - rng() * 12;
    broadleaf(batch, lib, x, z, 2.8 + rng() * 3.8, rng, i > 10, 0);
  }
  for (let i = 0; i < 130; i++) {
    const x = (rng() - 0.5) * 17,
      z = (rng() - 0.5) * 10;
    if (x > -5.9 && x < 4.9 && z > -2.42 && z < 2.42) continue;
    const sc = 0.21 + rng() * 0.38,
      a = rng() * 6;
    batch.at(lib.grass, x, 0.018, z, sc * 1.55, sc, sc * 1.55, 0xb6c79a, a);
    if (i % 3 === 0) {
      batch.at(lib.meadow, x, 0.028, z, sc, sc, sc, 0x9eb68b, a);
      batch.at(
        lib.petals,
        x,
        0.028,
        z,
        sc,
        sc,
        sc,
        i % 2 ? 0xe8c88b : 0xe3dbe8,
        a,
      );
    }
  }
  batch.flush();
  const stone = new T.MeshStandardMaterial({
    color: 0xc1baa5,
    map: gardenTexture("stone"),
    roughness: 0.9,
  });
  // The millrace brings the stream out from underneath a little tiled pump house.
  const x = -4.08,
    z = -1.97;
  box(frame, stone, x, 1.45, z, 1.72, 2.8, 1.22);
  for (const a of [-1, 1]) {
    const slope = box(frame, 0x627e72, x + a * 0.46, 3.02, z, 1.07, 0.11, 1.68);
    slope.rotation.z = -a * 0.38;
    for (let j = 0; j < 6; j++)
      box(
        frame,
        0x507364,
        x + a * (0.09 + j * 0.15),
        3.17 - j * 0.059,
        z,
        0.039,
        0.065,
        1.68,
      );
  }
  for (const side of [-0.76, 0.76])
    box(frame, 0x70563f, x + side, 1.5, z + 0.63, 0.096, 2.9, 0.09);
  for (const y of [0.75, 1.81, 2.68])
    box(frame, 0x886345, x, y, z + 0.63, 1.6, 0.092, 0.082);
  for (const xx of [-0.48, 0.51]) {
    box(frame, 0x3f6058, x + xx, 2.26, z + 0.651, 0.3, 0.52, 0.068);
    for (const v of [-0.1, 0, 0.1])
      box(frame, 0x8a9c81, x + xx + v, 2.26, z + 0.698, 0.025, 0.48, 0.03);
  }
}
export function bedTag(frame, text, x, z) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#386458";
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = "#decc9c";
  g.lineWidth = 3;
  g.strokeRect(7, 7, 242, 82);
  g.font = "bold 53px system-ui";
  g.fillStyle = "#fff2ce";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 49);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 6;
  const o = piece(
    frame,
    new T.PlaneGeometry(0.55, 0.208),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
    x,
    0.65,
    z,
  );
  o.rotation.y = 0.5;
  o.rotation.x = -0.32;
  box(frame, 0x89704e, x, 0.35, z, 0.048, 0.62, 0.044);
}
export function ripplingWater() {
  const time = { value: 0 },
    material = new T.MeshStandardMaterial({
      color: 0x54a9a3,
      roughness: 0.26,
      metalness: 0.1,
    });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.millTime = time;
    shader.vertexShader =
      "varying vec3 millPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n millPos=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 millPos;uniform float millTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n float r=sin(millPos.x*27.+millPos.z*19.+millPos.y*16.-millTime*4.6 + sin(millPos.z*23.+millTime)*1.1); diffuseColor.rgb*=.92+.08*r; diffuseColor.rgb+=vec3(.12,.16,.14)*smoothstep(.92,1.,r)*(.45+.5*sin(millPos.x*18.+millPos.z*28.+millTime));",
      );
  };
  return { material, time };
}
