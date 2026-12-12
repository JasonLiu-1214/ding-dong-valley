import * as T from "three";
import { groundY } from "./garden-terrain.js";
import { bake, box, finish, lathe, wire } from "./craft.js";

// Coordinates along the line are measured from the creek terminus towards the ridge.
const bottom = [40, 13],
  top = [32, -30.5];
export const lineLength = Math.hypot(top[0] - bottom[0], top[1] - bottom[1]);
export const lineHeading = Math.atan2(top[0] - bottom[0], top[1] - bottom[1]),
  laneSpacing = 1.67;
const sin = Math.sin(lineHeading),
  cos = Math.cos(lineHeading),
  deckRise = 0.62,
  wheelHeight = 3.57;
const points = [
  [0, groundY(...bottom) + deckRise + wheelHeight],
  [0.34, 11.22],
  [0.74, 18.25],
  [1, groundY(...top) + deckRise + wheelHeight],
];
export function worldOnLine(out, x, y, z) {
  return out.set(
    bottom[0] + x * cos + z * sin,
    y,
    bottom[1] - x * sin + z * cos,
  );
}
export function cableHeight(u) {
  const j = u <= points[1][0] ? 0 : u <= points[2][0] ? 1 : 2;
  const [a, y] = points[j],
    [b, h] = points[j + 1],
    f = T.MathUtils.clamp((u - a) / (b - a), 0, 1);
  return y + (h - y) * f - [0.36, 0.54, 0.31][j] * 4 * f * (1 - f);
}
export function carFloor(u) {
  return cableHeight(u) - wheelHeight;
}
export const cableStops = [0, 1].map((u) => {
  const p = worldOnLine(
    new T.Vector3(),
    0,
    0,
    u * lineLength + (u ? 2.98 : -2.98),
  );
  return [p.x, p.z];
});
const paint = finish(0x527d78, 0.37, 0.52),
  trim = finish(0xdeb574, 0.32, 0.42),
  steel = finish(0x677774, 0.43, 0.44);
const ray = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0);
function beam(g, a, b, r, color = steel) {
  const d = ray.fromArray(b).sub(new T.Vector3(...a)),
    length = d.length();
  const m = lathe(
    g,
    color,
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5,
    (a[2] + b[2]) * 0.5,
    [
      [r, -length * 0.5],
      [r, length * 0.5],
    ],
    10,
  );
  m.quaternion.setFromUnitVectors(axis, d.normalize());
}
function platform(g, u) {
  const end = u ? 1 : -1,
    along = u * lineLength,
    y = carFloor(u),
    timber = 0xa78060;
  for (let i = -7; i <= 7; i++)
    box(
      g,
      i % 3 ? 0xc4a37e : 0xb99a79,
      0,
      y - 0.062,
      along + i * 0.235,
      1.43,
      0.12,
      0.223,
    );
  for (const x of [-0.56, 0.56]) {
    for (const j of [-1.2, 1.2])
      beam(g, [x, y - 1.5, along + j], [x, y - 0.1, along + j], 0.076, timber);
    for (const j of [-1.38, 1.38])
      beam(g, [x, y, along + j], [x, y + 2.53, along + j], 0.059, paint);
  }
  for (const side of [-1, 1]) {
    const roof = box(
      g,
      0x587c73,
      side * 0.55,
      y + 2.55,
      along,
      1.19,
      0.11,
      3.59,
    );
    roof.rotation.z = -side * 0.18;
    for (let i = 0; i < 14; i++)
      wire(
        g,
        0x75958b,
        [
          [0, y + 2.71, along - 1.63 + i * 0.25],
          [0.6 * side, y + 2.61, along - 1.63 + i * 0.25],
          [1.12 * side, y + 2.49, along - 1.63 + i * 0.25],
        ],
        0.017,
      );
  }
  for (let j = 0; j < 5; j++)
    box(
      g,
      j % 2 ? 0xc8ad8a : 0xbda07f,
      0,
      y - 0.12 - j * 0.107,
      along + end * (1.88 + j * 0.23),
      1.47,
      0.155,
      0.244,
    );
  for (const x of [-0.68, 0.68]) {
    beam(
      g,
      [x, y + 0.69, along + end * 1.54],
      [x, y + 0.15, along + end * 2.93],
      0.031,
      trim,
    );
  }
  for (const side of [-1, 1]) {
    const x = side * laneSpacing;
    beam(
      g,
      [x, y - 0.98, along + end * 1.51],
      [x, y + wheelHeight + 0.23, along + end * 1.51],
      0.105,
      paint,
    );
    beam(
      g,
      [x, y + wheelHeight + 0.04, along + end * 1.51],
      [x, y + wheelHeight + 0.04, along - end * 0.53],
      0.059,
      steel,
    );
  }
}
export function makeCableRoute(parent) {
  const root = new T.Group();
  root.name = "四季山谷索道";
  root.position.set(bottom[0], 0, bottom[1]);
  root.rotation.y = lineHeading;
  const g = new T.Group();
  for (const u of [0, 1]) platform(g, u);
  for (const [u, h] of points.slice(1, -1)) {
    const z = lineLength * u,
      at = worldOnLine(new T.Vector3(), 0, 0, z),
      base = groundY(at.x, at.z);
    box(g, 0xa49e88, 0, base + 0.12, z, 1.3, 0.48, 1.62);
    for (const j of [-1, 1]) {
      beam(
        g,
        [j * 0.44, base + 0.27, z - 0.46],
        [j * 0.17, h - 0.48, z - 0.2],
        0.092,
        paint,
      );
      beam(
        g,
        [j * 0.44, base + 0.27, z + 0.46],
        [j * 0.17, h - 0.48, z + 0.2],
        0.092,
        paint,
      );
    }
    const rows = Math.max(2, Math.floor((h - base) / 1.94));
    for (let i = 0; i < rows; i++) {
      const f = i / rows,
        next = (i + 1) / rows,
        y = base + 0.32 + (h - base - 0.9) * f,
        y2 = base + 0.32 + (h - base - 0.9) * next,
        r = 0.449 - 0.27 * f,
        r2 = 0.449 - 0.27 * next;
      for (const side of [-1, 1])
        beam(
          g,
          [side * r, y, z - 0.4 + 0.2 * f],
          [-side * r2, y2, z - 0.4 + 0.2 * next],
          0.035,
          steel,
        );
    }
    box(g, paint, 0, h - 0.46, z, laneSpacing * 2 + 0.7, 0.22, 0.67);
    for (const side of [-1, 1]) {
      box(g, trim, side * laneSpacing, h - 0.2, z, 0.29, 0.25, 1.15);
      for (const dz of [-0.43, 0, 0.43])
        box(g, steel, side * laneSpacing, h - 0.063, z + dz, 0.28, 0.094, 0.19);
    }
  }
  for (const side of [-1, 1]) {
    for (const rail of [-0.105, 0.105]) {
      // Separate spans meet exactly at each saddle.
      for (let i = 0; i < points.length - 1; i++) {
        const path = [];
        for (let j = 0; j <= 14; j++) {
          const f = points[i][0] + ((points[i + 1][0] - points[i][0]) * j) / 14;
          path.push([
            side * laneSpacing + rail,
            cableHeight(f),
            f * lineLength,
          ]);
        }
        wire(g, steel, path, 0.022);
      }
    }
  }
  root.add(bake(g));
  parent.add(root);
  return root;
}
