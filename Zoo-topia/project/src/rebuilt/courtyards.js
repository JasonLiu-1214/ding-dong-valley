import * as T from "three";
import { piece, lathe, ring, oval, box, wire, bake, finish } from "./craft.js";

const copper = finish("#ad8b57", 0.39, 0.45);
const tile = finish("#64988d", 0.1, 0.45);
const coping = finish("#d9b89b", 0, 0.77);
const ivory = finish("#f0d6b3", 0.11, 0.37);
const water = new T.MeshPhysicalMaterial({
  color: "#81bdb7",
  metalness: 0.08,
  roughness: 0.21,
  clearcoat: 1,
});
const spray = new T.MeshStandardMaterial({
  color: "#c2dfd4",
  emissive: "#89baa7",
  emissiveIntensity: 0.1,
  roughness: 0.24,
});

function ceramicRabbit(group, x, y, z, scale, angle) {
  const statue = new T.Group();
  statue.position.set(x, y, z);
  statue.scale.setScalar(scale);
  statue.rotation.y = angle;
  group.add(statue);
  oval(statue, tile, 0, 0.62, 0, 0.46, 0.58, 0.41);
  oval(statue, ivory, 0, 1.38, 0.06, 0.64, 0.64, 0.57);
  for (const side of [-1, 1]) {
    const ear = oval(statue, ivory, side * 0.31, 2.08, 0.03, 0.18, 0.5, 0.165);
    ear.rotation.z = -side * 0.16;
    const lining = oval(
      statue,
      "#d6a394",
      side * 0.32,
      2.11,
      0.167,
      0.093,
      0.36,
      0.04,
    );
    lining.rotation.z = -side * 0.16;
    oval(statue, "#473733", side * 0.23, 1.42, 0.56, 0.073, 0.105, 0.032);
    oval(
      statue,
      "#fff1d1",
      side * 0.23 - 0.018,
      1.46,
      0.593,
      0.02,
      0.026,
      0.01,
    );
    oval(statue, ivory, side * 0.29, 0.19, 0.22, 0.23, 0.19, 0.35);
    const paw = oval(statue, ivory, side * 0.42, 0.72, 0.18, 0.15, 0.28, 0.14);
    paw.rotation.z = side * 0.25;
  }
  oval(statue, "#bf897c", 0, 1.28, 0.625, 0.063, 0.041, 0.027);
  oval(statue, ivory, 0, 0.45, -0.39, 0.17, 0.17, 0.17);
}
export function fountainCourt() {
  const group = new T.Group();
  lathe(
    group,
    coping,
    0,
    0,
    0,
    [
      [0, 0],
      [3.48, 0],
      [3.5, 0.13],
      [3.36, 0.19],
      [3.32, 0.27],
      [3.15, 0.29],
      [3.15, 0.48],
      [3.08, 0.51],
      [2.88, 0.51],
      [2.78, 0.38],
    ],
    72,
  );
  for (const [r, y] of [
    [3.29, 0.27],
    [3.02, 0.52],
  ])
    ring(group, copper, 0, y, 0, r, 0.038, true);
  lathe(
    group,
    water,
    0,
    0.38,
    0,
    [
      [0, 0],
      [2.92, 0],
      [2.92, 0.012],
    ],
    72,
  );
  lathe(
    group,
    tile,
    0,
    0.37,
    0,
    [
      [0, 0],
      [0.94, 0.01],
      [0.97, 0.12],
      [0.81, 0.2],
      [0.69, 0.24],
      [0.66, 0.31],
      [0.54, 0.37],
      [0, 0.37],
    ],
    48,
  );
  ceramicRabbit(group, 0, 0.74, 0, 0.89, -0.14);
  ceramicRabbit(group, 1.56, 0.42, 0.54, 0.45, -0.53);
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * Math.PI) / 10,
      c = Math.cos(a),
      s = Math.sin(a),
      r = 2.44,
      h = i % 2 ? 0.9 : 0.76;
    const points = Array.from({ length: 7 }, (_, j) => {
      const t = j / 6,
        d = r - 0.95 * t;
      return [d * c, 0.41 + 4 * t * (1 - t) * h, d * s];
    });
    wire(group, spray, points, 0.018);
    oval(group, copper, r * c, 0.49, r * s, 0.09, 0.055, 0.09);
    ring(
      group,
      spray,
      (r - 0.96) * c,
      0.397,
      (r - 0.96) * s,
      0.18,
      0.012,
      true,
    );
  }
  return bake(group);
}
export function bunnyPavilion() {
  const group = new T.Group(),
    rose = finish("#cb8d8c", 0.06, 0.71),
    butter = finish("#dcb975", 0.06, 0.62);
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(side * 1.64, 0, -0.28);
    wing.rotation.y = side * 0.27;
    group.add(wing);
    const wall = lathe(
      wing,
      side < 0 ? rose : butter,
      0,
      0,
      0,
      [
        [0, 0],
        [1.41, 0.01],
        [1.5, 0.16],
        [1.39, 0.25],
        [1.37, 1.33],
        [1.56, 1.37],
        [1.58, 1.51],
        [1.46, 1.56],
        [1.36, 1.49],
        [0, 1.49],
      ],
      40,
    );
    wall.scale.z = 0.81;
    for (let j = 0; j < 5; j++) {
      const a = (j - 2) * 0.48;
      const o = oval(
        wing,
        tile,
        1.39 * Math.sin(a),
        0.76,
        1.135 * Math.cos(a),
        0.16,
        0.28,
        0.05,
      );
      o.rotation.y = a;
    }
    const parapet = ring(wing, coping, 0, 1.52, 0, 1.51, 0.069, true);
    parapet.scale.y = 0.81;
  }
  lathe(
    group,
    coping,
    0,
    0,
    0.41,
    [
      [0, 0],
      [1.13, 0],
      [1.13, 0.16],
      [0.97, 0.25],
      [0.91, 0.27],
      [0.91, 1.41],
      [0.97, 1.45],
      [1.05, 1.51],
    ],
    36,
  );
  oval(group, rose, 0, 1.64, 0.55, 1.14, 0.65, 0.87);
  for (const side of [-1, 1]) {
    const ear = oval(group, coping, side * 0.43, 2.42, 0.57, 0.25, 0.74, 0.2);
    ear.rotation.z = -side * 0.2;
    const inside = oval(
      group,
      rose,
      side * 0.43,
      2.45,
      0.74,
      0.14,
      0.54,
      0.056,
    );
    inside.rotation.z = -side * 0.2;
    oval(group, ivory, side * 0.41, 1.81, 1.27, 0.1, 0.09, 0.04);
  }
  const arch = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i * Math.PI) / 18;
    arch.push([0.49 * Math.cos(a), 0.66 + 0.49 * Math.sin(a), 1.32]);
  }
  box(group, "#4b5046", 0, 0.39, 1.279, 0.98, 0.7, 0.11);
  oval(group, "#4b5046", 0, 0.66, 1.28, 0.49, 0.49, 0.065);
  wire(
    group,
    copper,
    [[0.49, 0.03, 1.32], ...arch, [-0.49, 0.03, 1.32]],
    0.056,
  );
  lathe(
    group,
    coping,
    0,
    0,
    1.63,
    [
      [0, 0],
      [1.02, 0],
      [1.04, 0.09],
      [0.86, 0.15],
      [0, 0.15],
    ],
    48,
  );
  return bake(group);
}
