import * as T from "three";
import { bake, finish, lathe, oval, piece, wire } from "./craft.js";
import { makeButterfly } from "./valley.js";
import { butterflyKinds } from "./butterfly-records.js";

function ovum(swallow) {
  const g = new T.Group(),
    h = swallow ? 0.086 : 0.115,
    r = swallow ? 0.078 : 0.067;
  oval(g, swallow ? 0xe2c467 : 0xe8ddb2, 0, h, 0, r, h, r);
  if (!swallow) {
    for (let i = 0; i < 17; i++) {
      const a = (i * Math.PI * 2) / 17,
        coords = [];
      for (let j = 0; j <= 9; j++) {
        const b = (j / 9) * 2.7 + 0.2;
        coords.push([
          r * Math.sin(b) * Math.cos(a),
          h + h * Math.cos(b),
          r * Math.sin(b) * Math.sin(a),
        ]);
      }
      wire(g, 0xf6e9c4, coords, 0.0021);
    }
  }
  return { model: bake(g) };
}
function caterpillar(swallow) {
  const g = new T.Group(),
    sections = [];
  for (let i = 0; i < 12; i++) {
    const part = new T.Group(),
      u = i / 11,
      r = 0.088 + 0.028 * Math.sin(Math.PI * u),
      x = (i - 5.5) * 0.105;
    const base = swallow ? 0x94ae56 : 0xf2df93;
    const layers = [
      [-0.065, 0.77],
      [-0.05, 0.94],
      [-0.035, 0.99],
      [-0.012, 1.0],
      [0.008, 1.0],
      [0.035, 0.97],
      [0.062, 0.79],
    ];
    const bands = [
      base,
      swallow ? base : 0xfff2cf,
      swallow ? base : 0xfff2cf,
      0x3d3c32,
      0x3d3c32,
      base,
    ];
    for (let j = 0; j < bands.length; j++) {
      const [x0, r0] = layers[j],
        [x1, r1] = layers[j + 1];
      const band = piece(
        part,
        new T.CylinderGeometry(r * r1, r * r0, x1 - x0, 18, 1, true),
        bands[j],
        (x0 + x1) * 0.5,
        0,
        0,
      );
      band.rotation.z = -Math.PI / 2;
    }
    if (i === 0 || i === 11) {
      const side = i === 0 ? -1 : 1;
      oval(
        part,
        swallow ? 0x829c59 : 0x484438,
        side * 0.058,
        0,
        0,
        0.06,
        r * 0.83,
        r * 0.83,
      );
      if (i === 0)
        for (const z of [-1, 1])
          oval(
            part,
            0x3d3b35,
            -0.095,
            0.023,
            z * r * 0.55,
            0.009,
            0.009,
            0.006,
          );
    }
    for (const side of [-1, 1]) {
      if (swallow)
        for (const ang of [0.35, 1.12])
          oval(
            part,
            0xe9be57,
            0.013,
            r * Math.sin(ang),
            side * r * Math.cos(ang),
            0.016,
            0.016,
            0.014,
          );
      if (i < 3 || (i >= 6 && i <= 9))
        oval(
          part,
          swallow ? 0x829851 : 0x655146,
          -0.013,
          -r * 0.75,
          side * r * 0.65,
          0.022,
          0.043,
          0.023,
        );
    }
    if (!swallow && (i === 1 || i === 10))
      for (const side of [-1, 1])
        wire(
          part,
          0x463c32,
          [
            [0, 0.078, side * 0.051],
            [0.016, 0.15, side * 0.078],
            [i === 1 ? -0.04 : 0.046, 0.253, side * 0.14],
          ],
          0.009,
        );
    const m = bake(part);
    m.position.x = x;
    g.add(m);
    sections.push(m);
  }
  return {
    model: g,
    animate(t) {
      sections.forEach((s, i) => {
        s.position.y = 0.118 + 0.022 * Math.sin(t * 3.2 - i * 0.63);
        s.position.z = 0.026 * Math.sin(t * 1.8 - i * 0.4);
        s.rotation.z = 0.044 * Math.cos(t * 3.2 - i * 0.63);
      });
    },
  };
}
function chrysalis(swallow) {
  const g = new T.Group(),
    base = swallow ? 0x91a361 : 0x8abb8a;
  lathe(
    g,
    base,
    0,
    0,
    0,
    swallow
      ? [
          [0.015, -0.36],
          [0.086, -0.24],
          [0.115, -0.13],
          [0.138, 0.05],
          [0.096, 0.21],
          [0.061, 0.28],
          [0.018, 0.36],
        ]
      : [
          [0.016, -0.34],
          [0.092, -0.3],
          [0.16, -0.18],
          [0.178, 0.02],
          [0.143, 0.15],
          [0.082, 0.23],
          [0.038, 0.31],
          [0.013, 0.35],
        ],
    26,
  );
  if (swallow) {
    for (const side of [-1, 1])
      oval(g, base, 0.055 * side, 0.26, 0, 0.047, 0.098, 0.051).rotation.z =
        -side * 0.3;
    wire(
      g,
      0xe7dcc0,
      [
        [-0.09, 0.15, -0.14],
        [-0.13, 0.095, 0.007],
        [0, 0.084, 0.126],
        [0.125, 0.1, 0.024],
        [0.1, 0.16, -0.14],
      ],
      0.0065,
    );
    for (let i = 0; i < 5; i++)
      wire(
        g,
        0x74875b,
        [
          [i * 0.018 - 0.055, -0.22, 0.057],
          [i * 0.028 - 0.068, -0.04, 0.131],
          [i * 0.023 - 0.061, 0.14, 0.105],
        ],
        0.004,
      );
  } else {
    for (let i = 0; i < 19; i++) {
      const a = (i * Math.PI * 2) / 19;
      oval(
        g,
        finish(0xe7c363, 0.52, 0.37),
        0.146 * Math.cos(a),
        0.143 + 0.011 * Math.sin(a),
        0.146 * Math.sin(a),
        0.01,
        0.008,
        0.01,
      );
    }
    oval(g, 0x4a4139, 0, 0.36, 0, 0.025, 0.039, 0.024);
  }
  return { model: bake(g) };
}
export function specimens(kind) {
  const info = butterflyKinds[kind],
    adult = makeButterfly(info.tint, info.id);
  return [
    ovum(kind === 1),
    caterpillar(kind === 1),
    chrysalis(kind === 1),
    {
      model: adult,
      animate(t) {
        adult.userData.update(t * 0.28);
      },
    },
  ];
}
