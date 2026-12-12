import * as T from "three";
import { box, lathe, oval, piece, wire } from "./craft.js";
import { shoreHeight } from "./coastal-terrain.js";
const cream = 0xefdfbc,
  trim = 0x356265,
  glass = new T.MeshStandardMaterial({
    color: 0x749a9f,
    emissive: 0xffbc69,
    emissiveIntensity: 0,
    roughness: 0.36,
  }),
  slate = 0x625956,
  stone = 0x918a77;
function gable(g, c, x, y, z, w, rise, depth) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(0, rise);
  s.lineTo(w / 2, 0);
  s.closePath();
  piece(
    g,
    new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }),
    c,
    x,
    y,
    z,
  );
}
function pane(g, x, y, z, w, h) {
  box(g, cream, x, y, z, w + 0.12, h + 0.13, 0.075);
  box(g, glass, x, y, z - 0.051, w, h, 0.053);
  box(g, cream, x, y, z - 0.082, 0.036, h, 0.037);
  box(g, cream, x, y, z - 0.08, w, 0.04, 0.04);
  box(g, trim, x, y - h / 2 - 0.06, z - 0.036, w + 0.21, 0.09, 0.19);
}
export function makeShoreVillage(g, island) {
  const bank = (x, z) => shoreHeight(island, x, z);
  const snow = { value: 0 };
  glass.name = "渔村的窗灯";
  const roofs = [0x776459, 0x6a726e, 0x885c50].map((c) => {
    const m = new T.MeshStandardMaterial({ color: c, roughness: 0.81 });
    m.name = "渔村坡屋顶";
    m.onBeforeCompile = (s) => {
      s.uniforms.roofSnow = snow;
      s.vertexShader =
        "varying vec3 roofAt; varying float roofFacing;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nroofAt=position;roofFacing=normal.y;",
        );
      s.fragmentShader =
        "varying vec3 roofAt;varying float roofFacing;uniform float roofSnow;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
         float snow=roofSnow*smoothstep(.25,.66,roofFacing+.06*sin(roofAt.x*9.1+roofAt.z*4.7));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.87,.87),snow*.97);`,
        );
    };
    return m;
  });
  for (let i = 0; i < 3; i++) {
    const x = -38 + i * 3.64,
      z = 44.2 + Math.sin(i) * 0.62;
    const y =
      Math.max(
        ...[-1.36, 0, 1.36].flatMap((dx) =>
          [-1.0, 0, 1.0].map((dz) => bank(x + dx, z + dz)),
        ),
      ) + 0.09;
    const wall = [0xc07b62, 0xe2bc86, 0x82a8a0][i],
      roof = roofs[i];
    const low =
      Math.min(
        ...[-1.36, 1.36].flatMap((dx) =>
          [-1.02, 1.02].map((dz) => bank(x + dx, z + dz)),
        ),
      ) - 0.1;
    box(g, stone, x, (low + y) / 2, z, 2.81, y - low, 2.06);
    box(g, cream, x, y + 0.08, z, 2.86, 0.17, 2.11);
    box(g, wall, x, y + 1.1, z, 2.69, 2.04, 1.95);
    // The shore-facing gable is filled from wall plate all the way to the ridge.
    gable(g, wall, x, y + 2.11, z - 0.98, 2.7, 0.91, 1.96);
    const angle = Math.atan2(0.94, 1.45);
    for (const sign of [-1, 1]) {
      box(g, roof, x + sign * 0.75, y + 2.58, z, 1.85, 0.13, 2.35).rotation.z =
        -sign * angle;
      box(g, cream, x + sign * 1.54, y + 2.04, z, 0.075, 0.14, 2.38);
      for (let dz = -0.99; dz < 1.1; dz += 0.33)
        box(
          g,
          slate,
          x + sign * 0.75,
          y + 2.655,
          z + dz,
          1.82,
          0.033,
          0.035,
        ).rotation.z = -sign * angle;
    }
    box(g, roof, x, y + 3.09, z, 0.14, 0.13, 2.35);
    box(g, 0x9f7964, x + 0.65, y + 2.9, z + 0.49, 0.34, 1.04, 0.34);
    box(g, cream, x + 0.65, y + 3.43, z + 0.49, 0.43, 0.1, 0.43);
    for (const dx of [-1.27, 1.27])
      box(g, cream, x + dx, y + 1.11, z - 1.0, 0.088, 1.97, 0.08);
    box(g, cream, x - 0.46, y + 0.7, z - 1.0, 0.68, 1.34, 0.07);
    box(g, trim, x - 0.46, y + 0.68, z - 1.05, 0.53, 1.24, 0.07);
    oval(g, 0xcfb278, x - 0.28, y + 0.66, z - 1.103, 0.035, 0.034, 0.019);
    pane(g, x + 0.65, y + 1.33, z - 1.0, 0.62, 0.62);
    pane(g, x, y + 2.48, z - 1.007, 0.35, 0.38);
    for (const sign of [-1, 1]) {
      box(g, cream, x + sign * 1.362, y + 1.38, z, 0.06, 0.82, 0.79);
      box(g, glass, x + sign * 1.406, y + 1.38, z, 0.04, 0.68, 0.64);
      box(g, cream, x + sign * 1.43, y + 1.38, z, 0.03, 0.68, 0.043);
    }
    const flowers = [0xce8276, 0xd2a655, 0xd5a1a6];
    box(g, trim, x + 0.65, y + 0.89, z - 1.115, 0.89, 0.16, 0.25);
    for (let j = 0; j < 7; j++) {
      const dx = 0.35 * Math.sin(j * 2.4);
      oval(g, 0x76865a, x + 0.65 + dx, y + 1.0, z - 1.15, 0.094, 0.075, 0.076);
      oval(
        g,
        flowers[i],
        x + 0.65 + dx,
        y + 1.07 + 0.026 * Math.cos(j),
        z - 1.18,
        0.058,
        0.057,
        0.05,
      );
    }
    // A stepped timber landing follows the hill from each front door.
    const foot = bank(x - 0.46, z - 2.53);
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6,
        h = T.MathUtils.lerp(y + 0.1, foot + 0.08, t),
        pz = z - 1.1 - k * 0.265;
      box(g, 0xb19a79, x - 0.46, h - 0.055, pz, 0.94, 0.11, 0.29);
      if (k % 2 === 0)
        for (const dx of [-0.38, 0.38]) {
          const base = bank(x - 0.46 + dx, pz) - 0.04;
          if (base < h)
            box(
              g,
              stone,
              x - 0.46 + dx,
              (base + h) / 2,
              pz,
              0.13,
              h - base,
              0.16,
            );
        }
    }
    const lineX = x - 1.04,
      sz = z - 1.05,
      ez = z - 2.55;
    for (const [pz, py] of [
      [sz, y],
      [ez, foot],
    ])
      box(g, trim, lineX, py + 0.42, pz, 0.06, 0.82, 0.06);
    wire(
      g,
      cream,
      [
        [lineX, y + 0.8, sz],
        [lineX, (y + foot) * 0.5 + 0.83, (sz + ez) / 2],
        [lineX, foot + 0.8, ez],
      ],
      0.039,
    );
  }
  // Two lobster pots, a capstan and a coil make the quay recognisable from the bow.
  const quayX = -30.3,
    quayZ = 39.05;
  for (const dx of [-0.5, 0.26]) {
    lathe(
      g,
      0x9a805b,
      quayX + dx,
      0.54,
      quayZ,
      [
        [0.29, 0],
        [0.32, 0.12],
        [0.28, 0.44],
        [0.13, 0.49],
      ],
      12,
    );
    for (const h of [0.12, 0.33])
      lathe(
        g,
        trim,
        quayX + dx,
        0.54 + h,
        quayZ,
        [
          [0.31, 0],
          [0.31, 0.035],
        ],
        12,
      );
  }
  let previousSky;
  return (sky) => {
    if (sky === previousSky) return;
    previousSky = sky;
    snow.value = sky === "snow" ? 1 : 0;
    glass.emissiveIntensity = [
      "night",
      "aurora",
      "meteors",
      "fireflies",
    ].includes(sky)
      ? 1.35
      : sky === "dusk"
        ? 0.65
        : sky === "dawn"
          ? 0.29
          : 0.035;
  };
}
