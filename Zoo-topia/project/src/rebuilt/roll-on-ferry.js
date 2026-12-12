import * as T from "three";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import {
  halfDeck,
  rampLength,
  deckY,
  pierY,
  terminals,
  laneZ,
} from "./ferry-crossing.js";
const navy = 0x244c59,
  white = 0xf3e6cb,
  aqua = 0x338e8a,
  red = 0xc46448,
  gold = 0xf5b754,
  iron = 0x404b4b,
  glass = 0x49828a;
function plate(g, words, x, y, z, w, h, angle, bg = navy) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 160;
  const p = c.getContext("2d");
  p.fillStyle = "#" + bg.toString(16).padStart(6, "0");
  p.fillRect(0, 0, 768, 160);
  p.strokeStyle = "#efdfa6";
  p.lineWidth = 4;
  p.strokeRect(8, 8, 752, 144);
  p.fillStyle = "#fff5cf";
  p.font = "600 77px system-ui";
  p.textAlign = "center";
  p.textBaseline = "middle";
  p.fillText(words, 384, 85, 730);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  piece(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    x,
    y,
    z,
  ).rotation.y = angle;
}
function rail(g, x, y, start, end) {
  for (let z = start; z <= end + 0.01; z += (end - start) / 5)
    box(g, white, x, y + 0.48, z, 0.044, 0.96, 0.044);
  for (const h of [0.43, 0.91])
    box(
      g,
      white,
      x,
      y + h,
      (start + end) / 2,
      0.054,
      0.054,
      end - start + 0.05,
    );
}
function dock(scene, i) {
  const end = i ? 1 : -1,
    g = new T.Group(),
    start = halfDeck + rampLength - 0.05,
    depart = i ? "枫叶岛" : "灯塔港";
  for (let j = 0; j < 49; j++)
    box(
      g,
      j % 3 ? 0xb49570 : 0xc6ab83,
      0,
      pierY - 0.08,
      end * (start + j * 0.3 + 0.15),
      5.8,
      0.16,
      0.294,
    );
  for (const x of [-2.65, 2.65]) {
    box(g, navy, x, 0.43, end * (start + 7.35), 0.24, 0.47, 14.7);
    for (let j = 0; j < 6; j++)
      lathe(
        g,
        iron,
        x,
        -0.7,
        end * (start + j * 2.65 + 0.35),
        [
          [0.13, 0],
          [0.13, 1.68],
        ],
        12,
      );
    rail(
      g,
      x,
      pierY,
      Math.min(end * (start + 0.5), end * (start + 13.8)),
      Math.max(end * (start + 0.5), end * (start + 13.8)),
    );
    box(
      g,
      gold,
      x * 0.74,
      pierY + 0.012,
      end * (start + 7.3),
      0.082,
      0.025,
      14.6,
    );
  }
  for (const x of [-2.57, 2.57])
    box(g, aqua, x, 2.84, end * (start + 10.0), 0.15, 4.3, 0.15);
  box(g, navy, 0, 4.65, end * (start + 10), 5.4, 0.86, 0.16);
  for (const sign of [-1, 1])
    plate(
      g,
      depart,
      0,
      4.65,
      end * (start + 10) + sign * 0.083,
      4.8,
      0.74,
      sign < 0 ? Math.PI : 0,
    );
  // A sheltered waiting platform beside the road leaves the motorcycle lane open.
  const z = end * (start + 6.3),
    sx = 5.06;
  box(g, 0xa88c6b, sx, pierY - 0.1, z, 4.6, 0.2, 6.4);
  for (const dx of [-1.85, 1.85])
    for (const dz of [-2.57, 2.57]) {
      box(g, aqua, sx + dx, 2.04, z + dz, 0.15, 2.49, 0.15);
      lathe(
        g,
        iron,
        sx + dx,
        -0.6,
        z + dz,
        [
          [0.135, 0],
          [0.145, 1.44],
        ],
        12,
      );
    }
  for (const d of [-1, 1]) {
    box(
      g,
      i ? red : aqua,
      sx + d * 1.26,
      3.54,
      z,
      2.82,
      0.16,
      6.36,
    ).rotation.z = -d * 0.22;
    box(g, white, sx + d * 2.59, 3.19, z, 0.12, 0.22, 6.4);
    for (let k = -3; k <= 3; k++)
      box(
        g,
        i ? 0xd68b65 : 0x51a396,
        sx + d * 1.27,
        3.65,
        z + k * 0.85,
        2.75,
        0.058,
        0.054,
      ).rotation.z = -d * 0.22;
  }
  for (const dz of [-1.58, 1.4]) {
    box(g, 0xb99364, sx, 0.8 + 0.51, z + dz, 2.95, 0.12, 0.48);
    box(g, 0xc8a176, sx, 1.59, z + dz + 0.2, 2.93, 0.47, 0.07);
    for (const dx of [-1.23, 1.23])
      box(g, navy, sx + dx, 1.06, z + dz, 0.13, 0.51, 0.39);
  }
  for (const x of [-2.03, 2.03]) {
    const sign = end * (start + 0.76);
    lathe(
      g,
      aqua,
      x,
      pierY,
      sign,
      [
        [0.14, 0],
        [0.106, 0.1],
        [0.069, 1.43],
        [0.135, 1.45],
        [0.13, 1.49],
      ],
      16,
    );
    oval(g, 0xffce6d, x, 2.39, sign, 0.14, 0.18, 0.14);
  }
  const main = bake(g);
  main.position.set(terminals[i], 0, laneZ);
  main.rotation.y = Math.PI / 2;
  scene.add(main);
}
function ramp(end) {
  const pivot = new T.Group(),
    g = new T.Group();
  pivot.position.set(0, deckY, end * halfDeck);
  const r = Math.hypot(rampLength, deckY - pierY),
    z = end * r * 0.5;
  box(g, 0x778e8c, 0, -0.073, z, 4.3, 0.146, r);
  for (let k = 0; k < 16; k++)
    box(g, 0xaeb6a6, 0, 0.014, (end * (k + 0.5) * r) / 16, 4.03, 0.023, 0.042);
  for (const x of [-2.02, 2.02]) {
    box(g, gold, x, 0.08, z, 0.11, 0.16, r);
    box(g, iron, x, 0.012, end * 0.075, 0.34, 0.18, 0.15);
  }
  pivot.add(bake(g));
  return pivot;
}
function hull(g) {
  const outline = new T.Shape();
  outline.moveTo(-1.91, -5.29);
  outline.lineTo(1.91, -5.29);
  outline.quadraticCurveTo(2.65, -4.82, 2.65, -3.65);
  outline.lineTo(2.65, 3.65);
  outline.quadraticCurveTo(2.65, 4.82, 1.91, 5.29);
  outline.lineTo(-1.91, 5.29);
  outline.quadraticCurveTo(-2.65, 4.82, -2.65, 3.65);
  outline.lineTo(-2.65, -3.65);
  outline.quadraticCurveTo(-2.65, -4.82, -1.91, -5.29);
  for (const [y, h, c, s] of [
    [0.13, 0.7, navy, 1],
    [0.72, 0.1, white, 1.006],
    [0.92, 0.21, aqua, 1],
    [1.019, 0.067, 0x819b97, 0.997],
  ]) {
    const geo = new T.ExtrudeGeometry(outline, {
      depth: h,
      steps: 1,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 2,
      curveSegments: 8,
    });
    const o = piece(g, geo, c, 0, y - h / 2, 0);
    o.rotation.x = -Math.PI / 2;
    o.scale.set(s, s, 1);
  }
}
export function ferryModel(scene) {
  dock(scene, 0);
  dock(scene, 1);
  const root = new T.Group(),
    g = new T.Group();
  root.rotation.y = Math.PI / 2;
  scene.add(root);
  hull(g);
  for (const x of [-1.51, 1.51]) {
    box(g, white, x, deckY + 0.013, 0, 0.075, 0.02, 10.46);
    for (let i = -5; i <= 5; i++)
      box(g, gold, x * 0.32, deckY + 0.019, i * 0.91, 0.055, 0.022, 0.46);
  }
  for (const x of [-2.38, 2.38]) {
    rail(g, x, deckY, -3.95, 3.95);
    for (const z of [-3.6, -1.9, 1.8, 3.6]) {
      const tyre = ring(g, iron, x * 1.109, 0.61, z, 0.27, 0.082);
      tyre.rotation.y = Math.PI / 2;
      wire(
        g,
        white,
        [
          [x, 1.19, z - 0.1],
          [x * 1.096, 0.85, z],
          [x, 1.19, z + 0.1],
        ],
        0.02,
      );
    }
    for (const z of [-4.13, 4.13])
      lathe(
        g,
        iron,
        x * 0.92,
        deckY,
        z,
        [
          [0.12, 0],
          [0.11, 0.23],
          [0.17, 0.245],
          [0.16, 0.3],
        ],
        16,
      );
  }
  for (const z of [-4.7, 4.7])
    for (const x of [-2.03, 2.03]) {
      box(g, navy, x, 1.37, z, 0.19, 0.61, 0.32);
      oval(g, gold, x, 1.7, z, 0.092, 0.082, 0.092);
      ring(g, white, x, 1.13, z, 0.17, 0.025, true);
      ring(g, white, x, 1.16, z, 0.16, 0.021, true);
    }
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const x = side * 2.09;
      wire(
        g,
        iron,
        [
          [x, 1.13, end * 4.3],
          [x, 1.55, end * 4.7],
          [x, 1.18, end * 5.22],
        ],
        0.057,
      );
      oval(g, gold, x, 1.54, end * 4.7, 0.063, 0.06, 0.063);
    }
  // The pilot cabin sits alongside the vehicle lane. Both ends keep full clearance.
  box(g, white, -1.99, 1.93, 0.22, 0.97, 1.71, 3.93);
  box(g, aqua, -1.99, 2.96, 0.22, 1.07, 0.4, 4.07);
  for (let n = 0; n < 5; n++)
    for (const x of [-1.498, -2.485]) {
      box(g, navy, x, 2.39, -1.28 + n * 0.74, 0.043, 0.73, 0.68);
      box(
        g,
        glass,
        x + (x < -2 ? -0.025 : 0.025),
        2.39,
        -1.28 + n * 0.74,
        0.042,
        0.61,
        0.57,
      );
      box(
        g,
        white,
        x + (x < -2 ? -0.05 : 0.05),
        2.39,
        -1.28 + n * 0.74,
        0.02,
        0.61,
        0.021,
      );
    }
  for (const z of [-1.53, 1.89]) {
    box(g, navy, -1.486, 1.64, z, 0.035, 1.01, 0.34);
    box(g, aqua, -1.458, 1.62, z, 0.033, 0.89, 0.28);
    box(g, gold, -1.43, 1.64, z + 0.083, 0.036, 0.032, 0.07);
  }
  for (const z of [-1.76, 2.2]) box(g, glass, -1.99, 2.4, z, 0.82, 0.63, 0.05);
  box(g, white, -1.99, 3.21, 0.22, 1.24, 0.13, 4.2);
  plate(g, "双岬号", -1.445, 1.66, 0.25, 1.73, 0.35, Math.PI / 2);
  plate(g, "双岬号", -2.484, 1.77, 0.22, 1.8, 0.4, -Math.PI / 2);
  lathe(
    g,
    red,
    -2,
    3.22,
    -1.24,
    [
      [0.23, 0],
      [0.21, 0.68],
      [0.26, 0.69],
      [0.25, 0.79],
    ],
    22,
  );
  lathe(
    g,
    white,
    -2.01,
    3.22,
    0.97,
    [
      [0.069, 0],
      [0.041, 1.03],
    ],
    12,
  );
  box(g, navy, -2.01, 4.19, 0.97, 0.82, 0.046, 0.055);
  oval(g, gold, -2.01, 4.32, 0.97, 0.096, 0.14, 0.096);
  for (const z of [-1.25, 1.15]) {
    const life = ring(g, 0xde6845, -1.47, 1.9, z, 0.155, 0.042);
    life.rotation.y = Math.PI / 2;
  }
  box(g, 0xab8660, 1.95, 1.47, 0.18, 0.54, 0.12, 2.65);
  box(g, 0xc29e71, 1.68, 1.74, 0.18, 0.09, 0.51, 2.63);
  for (const z of [-0.84, 1.2]) box(g, navy, 1.92, 1.24, z, 0.34, 0.33, 0.09);
  for (const z of [-1.21, 1.21])
    for (const x of [-0.69, 0.69])
      ring(g, iron, x, deckY + 0.043, z, 0.079, 0.018, true);
  const aft = ramp(-1),
    fore = ramp(1);
  root.add(bake(g), aft, fore);
  const straps = [-1, 1].map((end) => {
    const belt = new T.Group();
    for (const side of [-1, 1]) {
      wire(
        belt,
        gold,
        [
          [side * 0.69, 0.04, end * 1.21],
          [side * 0.4, 0.41, end * 0.89],
          [side * 0.16, 0.63, end * 0.54],
        ],
        0.029,
      );
      box(belt, iron, side * 0.44, 0.36, end * 0.94, 0.096, 0.1, 0.07);
    }
    const batched = bake(belt);
    batched.position.y = deckY;
    root.add(batched);
    return batched;
  });
  function move(s) {
    root.position.set(s.shipX, 0, laneZ);
    const open = Math.atan2(deckY - pierY, rampLength),
      raised = -Math.PI * 0.47;
    aft.rotation.x = -(raised + (open - raised) * s.rampA);
    fore.rotation.x = raised + (open - raised) * s.rampB;
    straps[0].visible = s.rear;
    straps[1].visible = s.front;
    for (const belt of straps) belt.position.x = s.side * 0.52;
  }
  return { root, move };
}
