import * as T from "three";
import {
  meadowSurface,
  stationBoard,
  contactShadow,
  tracksideGarden,
} from "./orchard-garden.js";
import { bake, box, oval, lathe, piece, finish } from "./craft.js";
import { makeFallingWeather } from "./falling-weather.js";
function beam(g, color, a, b, w, h) {
  const rail = box(
    g,
    color,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    a.distanceTo(b) + 0.015,
    h,
    w,
  );
  rail.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
}
function station(g, x, z, far) {
  const stone = 0xc2aa88,
    timber = 0x9b6241,
    roof = far ? 0x398080 : 0xb35040;
  box(g, stone, x, 0.24, z - 2.1, 9, 0.55, 2.0);
  for (let i = 0; i < 13; i++)
    box(g, 0xe9c996, x - 4.25 + i * 0.71, 0.535, z - 2.1, 0.68, 0.055, 1.99);
  const cx = x - 0.85;
  box(g, 0xf1d4a5, cx, 1.59, z - 3.45, 4.35, 2.3, 1.69);
  for (const k of [-1, 1]) {
    const slope = box(g, roof, cx, 2.94, z - 3.45 + k * 0.62, 4.89, 0.16, 1.52);
    slope.rotation.x = k * 0.3;
    for (let i = -10; i <= 10; i++) {
      const seam = box(
        g,
        roof,
        cx + i * 0.225,
        3.035,
        z - 3.45 + k * 0.62,
        0.038,
        0.045,
        1.48,
      );
      seam.rotation.x = k * 0.3;
    }
    box(g, 0x548385, cx + k * 1.44, 1.67, z - 2.585, 0.81, 0.85, 0.07);
    box(g, 0xffe7b6, cx + k * 1.44, 1.69, z - 2.54, 0.06, 0.83, 0.05);
    box(g, 0xffe7b6, cx + k * 1.44, 1.69, z - 2.54, 0.8, 0.064, 0.05);
  }
  box(g, timber, cx, 1.42, z - 2.57, 0.82, 1.73, 0.09);
  for (const dx of [-2.15, 2.15])
    box(g, timber, cx + dx, 1.43, z - 1.29, 0.11, 1.85, 0.11);
  box(g, roof, cx, 2.39, z - 1.86, 4.83, 0.13, 1.56).rotation.x = 0.12;
  stationBoard(g, x, z, far);
  const clock = lathe(
    g,
    0x544b42,
    cx,
    2.23,
    z - 1.08,
    [
      [0.24, 0],
      [0.24, 0.09],
    ],
    24,
  );
  clock.rotation.x = Math.PI / 2;
  oval(g, 0xffe5ad, cx, 2.23, z - 0.973, 0.205, 0.205, 0.027);
  box(g, 0x41463f, cx, 2.29, z - 0.933, 0.028, 0.14, 0.028);
  box(g, 0x41463f, cx + 0.055, 2.23, z - 0.933, 0.13, 0.026, 0.028);
  for (const dx of [2.05, 3.35]) {
    box(g, timber, x + dx, 0.86, z - 2.08, 0.19, 0.64, 0.23);
  }
  box(g, 0xd6a765, x + 2.7, 1.12, z - 2.08, 1.75, 0.12, 0.49);
}
const crownSphere = new T.SphereGeometry(1, 12, 8),
  fruitSphere = new T.SphereGeometry(1, 8, 6);
function tree(pear) {
  const g = new T.Group();
  lathe(
    g,
    0x816448,
    0,
    0,
    0,
    [
      [0.23, 0],
      [0.17, 1.12],
      [0.12, 2.07],
    ],
    10,
  );
  const leaf = pear ? 0x729859 : 0x5d8b56;
  for (const [x, y, z, r] of [
    [-0.6, 2.35, 0.14, 0.96],
    [0.56, 2.4, 0.09, 0.9],
    [0.09, 2.72, -0.45, 1.06],
    [0.04, 3.2, 0.1, 0.91],
  ]) {
    piece(g, crownSphere, leaf, x, y, z).scale.set(r, r * 0.92, r);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4 + x * 3;
      piece(
        g,
        fruitSphere,
        pear ? 0xe2c354 : 0xdc634b,
        x + Math.cos(a) * r * 0.85,
        y - 0.23,
        z + Math.sin(a) * r * 0.9,
      ).scale.set(0.146, pear ? 0.185 : 0.137, 0.14);
    }
  }
  return bake(g);
}
export function orchardYard(line, backdrop, sky) {
  const scene = new T.Scene(),
    land = new T.Group(),
    rails = new T.Group();
  const season = backdrop(scene);
  const lawn = meadowSurface(),
    hills = finish(0x83a277).clone(),
    water = finish(0x69abad, 0.23, 0.32);
  for (const side of [-1, 1]) {
    box(land, lawn, side * 77, -0.79, 0, 149, 1.42, 214);
    box(land, 0xa7a37b, side * 2.66, -0.49, 0, 0.7, 0.79, 213);
  }
  box(land, water, 0, -0.8, 0, 5.22, 0.18, 210);
  for (let i = 0; i < 58; i++)
    box(
      land,
      0xa8d3c7,
      Math.sin(i * 7.7) * 1.95,
      -0.697,
      (i - 29) * 1.52,
      0.32 + (i % 3) * 0.15,
      0.008,
      0.049,
    );
  for (let i = 0; i < 24; i++) {
    const a = i * 2.399;
    oval(
      land,
      hills,
      Math.cos(a) * (56 + 6 * Math.sin(i)),
      0.1,
      Math.sin(a) * (56 + (i % 5)),
      14 + (i % 4),
      5 + (i % 6) * 1.2,
      13,
    );
  }
  const left = new T.Vector3(),
    right = new T.Vector3(),
    p = new T.Vector3(),
    prev = [new T.Vector3(), new T.Vector3()];
  const lo = -9,
    hi = line.length + 3,
    steps = Math.ceil((hi - lo) / 0.37);
  const trackSamples = [];
  for (let i = 0; i <= steps; i++) {
    const m = T.MathUtils.lerp(lo, hi, i / steps);
    line.at(m, p);
    line.at(m - 0.26, left);
    line.at(m + 0.26, right);
    const yaw = -Math.atan2(right.z - left.z, right.x - left.x),
      crossX = Math.sin(yaw),
      crossZ = Math.cos(yaw);
    trackSamples.push([p.x, p.z]);
    if (i % 2 === 0) {
      box(rails, 0x806345, p.x, 0.012, p.z, 0.23, 0.13, 1.69).rotation.y = yaw;
      if (Math.abs(p.x) < 2.95) {
        for (const side of [-1, 1]) {
          box(
            rails,
            0x836347,
            p.x + crossX * side * 0.6,
            -0.48,
            p.z + crossZ * side * 0.6,
            0.16,
            1.15,
            0.16,
          );
          box(
            rails,
            0x795a3e,
            p.x + crossX * side * 0.6,
            -0.12,
            p.z + crossZ * side * 0.6,
            0.84,
            0.22,
            0.21,
          ).rotation.y = yaw;
        }
      }
    }
    for (let j = 0; j < 2; j++) {
      const off = (j ? 1 : -1) * 0.59;
      right.set(p.x + crossX * off, 0.105, p.z + crossZ * off);
      if (i) beam(rails, 0x5b6561, prev[j], right, 0.089, 0.1);
      prev[j].copy(right);
    }
  }
  for (const [x, z, far] of [
    [line.points[0].x, line.points[0].z, false],
    [line.points.at(-1).x, line.points.at(-1).z, true],
  ])
    station(land, x, z, far);
  for (const [x, z] of [
    [line.points[0].x + 2.9, line.points[0].z],
    [line.points.at(-1).x - 4, line.points.at(-1).z],
  ]) {
    box(land, 0x655745, x, 1.04, z + 1.05, 0.1, 2.05, 0.1);
    box(land, 0x444f49, x, 1.94, z + 1.05, 0.29, 0.49, 0.27);
    oval(land, 0xa3d679, x - 0.16, 1.98, z + 1.05, 0.028, 0.109, 0.1);
  }
  scene.add(bake(land), bake(rails), tracksideGarden(line, trackSamples));
  for (let k = 0; k < 2; k++) {
    const base = tree(k),
      poses = [],
      dummy = new T.Object3D();
    for (let i = k; i < 160; i += 2) {
      const x = -47 + (i % 16) * 6.1 + Math.sin(i * 0.8),
        z = -34 + Math.floor(i / 16) * 6.3 + Math.sin(i * 1.9);
      if (
        Math.abs(x) < 4 ||
        trackSamples.some(
          ([tx, tz]) => Math.hypot(tx - x, tz - z) < (z > tz ? 8.5 : 6.5),
        )
      )
        continue;
      const scale = 0.79 + 0.38 * (0.5 + 0.5 * Math.sin(i * 5.84));
      dummy.position.set(x, -0.06, z);
      dummy.rotation.y = i * 1.45;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      poses.push(dummy.matrix.clone());
    }
    const shade = contactShadow(4.5, 3.5);
    shade.position.set(0.46, 0.018, 0.18);
    shade.updateMatrix();
    base.add(shade);
    for (const part of base.children) {
      if (!poses.length) continue;
      const inst = new T.InstancedMesh(
        part.geometry,
        part.material,
        poses.length,
      );
      poses.forEach((m, i) =>
        inst.setMatrixAt(i, dummy.matrix.multiplyMatrices(m, part.matrix)),
      );
      inst.computeBoundingSphere();
      scene.add(inst);
    }
  }
  const fall = makeFallingWeather(scene);
  let old;
  return {
    scene,
    update(t, anchor) {
      season(t);
      const key = sky();
      if (key !== old) {
        fall.select(key);
        lawn.color.setHex(
          key === "snow" ? 0xe5ece6 : key === "autumn" ? 0xbdab70 : 0x95ab70,
        );
        hills.color.setHex(key === "snow" ? 0xb9cfc9 : 0x83a277);
        old = key;
      }
      fall.shelter.set(anchor.x, 2.4, anchor.z, 0.83);
      fall.update(t, anchor, 23, 14);
    },
  };
}
