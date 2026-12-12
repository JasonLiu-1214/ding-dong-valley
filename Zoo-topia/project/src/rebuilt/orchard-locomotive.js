import * as T from "three";
import { bake, box, oval, lathe, ring, finish, piece } from "./craft.js";
const green = finish(0x24665a, 0.26, 0.39),
  red = finish(0xa73931, 0.27, 0.41),
  brass = finish(0xd2a45b, 0.67, 0.33),
  iron = finish(0x373b40, 0.55, 0.45),
  cream = 0xf3daaa,
  wood = 0xac724a;
function drum(g, mat, x, y, z, r, len, axis) {
  const o = piece(g, new T.CylinderGeometry(r, r, len, 20), mat, x, y, z);
  if (axis === "x") o.rotation.z = -Math.PI / 2;
  if (axis === "z") o.rotation.x = Math.PI / 2;
  return o;
}
function wheels(model, axles, r, drivers) {
  const g = new T.Group(),
    parts = [];
  for (const x of axles)
    for (const side of [-1, 1]) {
      const z = side * 0.59;
      const hub = new T.Group();
      drum(hub, iron, 0, 0, 0, r, 0.115, "z");
      drum(hub, drivers ? red : wood, 0, 0, side * 0.061, r * 0.81, 0.045, "z");
      for (let i = 0; i < 5; i++)
        box(
          hub,
          drivers ? brass : iron,
          0,
          0,
          side * 0.089,
          r * 1.55,
          0.033,
          0.014,
        ).rotation.z = (i * Math.PI) / 5;
      drum(hub, brass, 0, 0, side * 0.095, r * 0.2, 0.05, "z");
      const wheel = bake(hub);
      g.add(wheel);
      wheel.position.set(x, r + 0.1, z);
      parts.push(wheel);
    }
  model.add(g);
  const rods = [];
  if (drivers)
    for (const side of [-1, 1]) {
      const rod = new T.Group(),
        len = axles.at(-1) - axles[0];
      box(rod, brass, 0, 0, 0, len, 0.084, 0.06);
      for (const x of axles) drum(rod, iron, x, 0, 0, 0.078, 0.086, "z");
      const m = bake(rod);
      model.add(m);
      rods.push(m);
    }
  return (distance) => {
    const phase = -distance / r;
    for (const wheel of parts) wheel.rotation.z = phase;
    rods.forEach((m, i) => {
      const phi = phase + (i * Math.PI) / 2;
      m.position.set(
        0.17 * Math.cos(phi),
        r + 0.1 + 0.17 * Math.sin(phi),
        (i ? 1 : -1) * 0.74,
      );
    });
  };
}
export function locomotive() {
  const model = new T.Group(),
    g = new T.Group();
  box(g, red, 0, 0.64, 0, 3.65, 0.2, 1.4);
  box(g, iron, 0, 0.5, 0, 3.35, 0.2, 0.84);
  drum(g, green, 0.28, 1.21, 0, 0.48, 1.98, "x");
  for (const x of [-0.59, -0.04, 0.59, 1.13])
    drum(g, brass, x, 1.21, 0, 0.489, 0.051, "x");
  drum(g, iron, 1.34, 1.21, 0, 0.489, 0.33, "x");
  drum(g, brass, 1.528, 1.21, 0, 0.37, 0.04, "x");
  drum(g, iron, 1.555, 1.21, 0, 0.31, 0.04, "x");
  lathe(
    g,
    iron,
    1.0,
    1.57,
    0,
    [
      [0.19, 0],
      [0.14, 0.12],
      [0.15, 0.5],
      [0.23, 0.64],
      [0.24, 0.73],
      [0.17, 0.735],
    ],
    24,
  );
  oval(g, brass, -0.11, 1.69, 0, 0.21, 0.26, 0.21);
  drum(g, brass, 1.43, 1.74, 0, 0.157, 0.22, "x");
  drum(g, 0xffefb0, 1.55, 1.74, 0, 0.126, 0.025, "x");
  for (const side of [-1, 1]) {
    box(g, green, -1.12, 1.02, side * 0.59, 1.13, 0.52, 0.095);
    for (const x of [-1.67, -0.6])
      box(g, brass, x, 1.63, side * 0.6, 0.075, 1.15, 0.075);
    box(g, brass, -1.11, 1.96, side * 0.6, 1.12, 0.066, 0.063);
    box(g, iron, -1.2, 0.35, side * 0.75, 0.65, 0.08, 0.2);
  }
  box(g, green, -0.58, 1.03, 0, 0.13, 0.65, 1.12);
  drum(g, brass, -0.667, 1.42, 0.27, 0.128, 0.065, "x");
  drum(g, cream, -0.714, 1.42, 0.27, 0.103, 0.026, "x");
  box(g, iron, -0.735, 1.44, 0.28, 0.025, 0.087, 0.021).rotation.x = 0.55;
  box(g, red, -1.14, 2.2, 0, 1.49, 0.11, 1.59);
  box(g, brass, -1.14, 2.14, 0, 1.46, 0.041, 1.55);
  box(g, wood, -1.4, 0.9, 0, 0.39, 0.12, 0.92);
  for (const x of [-1.84, 1.84]) {
    box(g, red, x, 0.53, 0, 0.13, 0.27, 1.5);
    for (const z of [-0.48, 0.48])
      drum(g, iron, x + Math.sign(x) * 0.08, 0.53, z, 0.103, 0.13, "x");
  }
  model.add(bake(g));
  return { model, roll: wheels(model, [-0.78, 0, 0.78], 0.365, true) };
}
export function carriage(passenger) {
  const model = new T.Group(),
    g = new T.Group();
  box(g, iron, 0, 0.42, 0, 2.44, 0.18, 0.85);
  box(g, wood, 0, 0.62, 0, 2.68, 0.2, 1.4);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      box(
        g,
        passenger ? green : 0xc79458,
        0,
        0.82 + j * 0.17,
        side * 0.64,
        2.61,
        0.14,
        0.085,
      );
    for (const x of [-1.19, 0, 1.19])
      box(g, brass, x, 0.9, side * 0.7, 0.055, 0.51, 0.045);
    if (passenger)
      for (const x of [-1.2, 1.2])
        box(g, cream, x, 1.43, side * 0.63, 0.084, 1.5, 0.084);
  }
  if (passenger) {
    for (const x of [-0.65, 0.65]) {
      box(g, wood, x, 0.94, 0, 0.46, 0.12, 1.14);
      box(g, wood, x - 0.23, 1.18, 0, 0.075, 0.45, 1.14);
    }
    box(g, red, 0, 2.17, 0, 2.85, 0.13, 1.59);
    for (const x of [-1.21, 1.21]) box(g, cream, x, 1.93, 0, 0.08, 0.12, 1.36);
  } else
    for (const x of [-1.27, 1.27]) box(g, wood, x, 0.91, 0, 0.11, 0.42, 1.32);
  model.add(bake(g));
  return { model, roll: wheels(model, [-0.82, 0.82], 0.27, false) };
}
export function basket(pear) {
  const g = new T.Group();
  lathe(
    g,
    0xb88345,
    0,
    0.01,
    0,
    [
      [0.23, 0],
      [0.29, 0.095],
      [0.3, 0.27],
      [0.272, 0.29],
    ],
    14,
  );
  for (const y of [0.1, 0.22, 0.285])
    ring(g, 0xe2b46b, 0, y, 0, 0.287, 0.019, true);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      x = i ? 0.16 * Math.cos(a) : 0,
      z = i ? 0.16 * Math.sin(a) : 0,
      y = i ? 0.32 : 0.44;
    oval(
      g,
      pear ? 0xc6b848 : 0xc54935,
      x,
      y,
      z,
      0.135,
      pear ? 0.17 : 0.128,
      0.135,
    );
    if (pear) oval(g, 0xc6b848, x, y + 0.115, z, 0.08, 0.125, 0.076);
    box(
      g,
      wood,
      x,
      y + (pear ? 0.235 : 0.135),
      z,
      0.022,
      0.068,
      0.026,
    ).rotation.z = 0.24;
    oval(
      g,
      0x537b3e,
      x + 0.05,
      y + (pear ? 0.22 : 0.143),
      z,
      0.065,
      0.023,
      0.031,
    );
  }
  return bake(g);
}
