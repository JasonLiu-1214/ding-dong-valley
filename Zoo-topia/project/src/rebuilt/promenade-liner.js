import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import {helmStand,gangway} from "./harbour-bridge.js";
import { finishPromenade } from "./promenade-finishes.js";
import { halfBeam, lowerFloor, upperFloor } from "./promenade-walk.js";
const hull = 0x235b67,
  ivory = 0xf2e4c8,
  red = 0xb95f52,
  teak = 0xb8895b,
  brass = finish(0xe0ba75, 0.5, 0.33),
  navy = 0x355663;
function hullPanel(g, c, side, bottom, top, w0, w1) {
  const points = [],
    index = [];
  for (let i = 0; i <= 64; i++) {
    const z = -8.4 + (16.85 * i) / 64;
    for (const [y, w] of [
      [bottom, w0],
      [top, w1],
    ])
      points.push(side * halfBeam(z) * w, y, z);
    if (i) {
      const k = i * 2;
      if (side > 0) index.push(k - 2, k - 1, k, k, k - 1, k + 1);
      else index.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  piece(g, geo, c);
}
function rails(g, points, y, h = 0.73) {
  for (const [x, z] of points)
    box(g, ivory, x, y + h * 0.48, z, 0.045, h, 0.045);
  for (const [lift, color, radius] of [
    [h, teak, 0.052],
    [h * 0.56, ivory, 0.021],
    [h * 0.25, ivory, 0.018],
  ])
    wire(
      g,
      color,
      points.map(([x, z]) => [x, y + lift, z]),
      radius,
    );
}
function lifeRing(g, x, y, z) {
  const r = ring(g, ivory, x, y, z, 0.245, 0.061);
  r.rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const patch = piece(
      g,
      new T.TorusGeometry(0.245, 0.064, 8, 9, 0.38),
      red,
      x,
      y,
      z,
    );
    patch.rotation.order = "YXZ";
    patch.rotation.y = Math.PI / 2;
    patch.rotation.z = (i * Math.PI) / 2 - 0.19;
  }
}
function compass() {
  const g = new T.Group(),
    axis = new T.Group();
  lathe(
    g,
    navy,
    0,
    0,
    0,
    [
      [0.29, 0],
      [0.29, 0.07],
      [0.16, 0.1],
      [0.1, 0.66],
      [0.25, 0.77],
      [0.25, 0.85],
    ],
    24,
  );
  ring(g, brass, 0, 0.84, 0, 0.23, 0.033, true);
  const arm = new T.Group();
  lathe(
    arm,
    brass,
    0,
    0,
    0,
    [
      [0.075, -0.32],
      [0.098, -0.3],
      [0.095, 0.12],
      [0.135, 0.28],
      [0.135, 0.32],
    ],
    24,
  ).rotation.x = Math.PI / 2;
  oval(arm, 0x365c66, 0, 0, 0.32, 0.12, 0.12, 0.018);
  const lens = oval(arm, 0x89adc0, 0.026, 0.031, 0.335, 0.038, 0.028, 0.006);
  lens.castShadow = false;
  axis.position.y = 0.98;
  axis.rotation.order = "YXZ";
  axis.add(bake(arm));
  g.add(axis);
  return { root: g, axis };
}
function signalFlag() {
  const g = new T.Group(),
    p = new T.PlaneGeometry(0.89, 0.52, 16, 5);
  p.translate(0.445, -0.26, 0);
  const src = p.attributes.position.array.slice(),
    colors = [];
  for (let i = 0; i < src.length; i += 3) {
    const color = new T.Color(
      Math.abs(src[i] / 0.89 - 0.5) + Math.abs(src[i + 1] / 0.52 + 0.5) < 0.35
        ? 0xf8d794
        : 0xbe5b51,
    );
    colors.push(color.r, color.g, color.b);
  }
  p.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const flag = piece(
    g,
    p,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    0,
    0,
    0,
  );
  function wave(t) {
    const a = p.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = src[i * 3],
        y = src[i * 3 + 1];
      a.setXYZ(
        i,
        x,
        y + x * 0.035 * Math.cos(t * 2.3 + x * 3),
        x *
          (0.13 * Math.sin(t * 3.3 - x * 5) + 0.06 * Math.sin(t * 4.2 - x * 8)),
      );
    }
    a.needsUpdate = true;
  }
  return { root: g, flag, wave };
}
export function makePromenadeLiner(landing=false) {
  const root = new T.Group(),
    raw = new T.Group();
  for (const s of [-1, 1]) {
    for (const [color, a, b, c, d] of [
      [red, -1.05, -0.02, 0.57, 0.89],
      [hull, -0.02, 1.0, 0.89, 0.98],
      [ivory, 1, 1.07, 0.98, 0.984],
      [hull, 1.07, 1.29, 0.984, 1],
      [teak, 1.29, lowerFloor, 1, 1],
    ])
      hullPanel(raw, color, s, a, b, c, d);
    for (let z = -6.6; z <= 6.3; z += 0.87) {
      const x = s * halfBeam(z) * 0.96;
      const glass = oval(raw, navy, x, 0.78, z, 0.035, 0.118, 0.116);
      const rim = ring(raw, brass, x + s * 0.023, 0.78, z, 0.128, 0.022);
      rim.rotation.y = Math.PI / 2;
      glass.rotation.z = s * 0.05;
    }
    const edge = Array.from({ length: 23 }, (_, i) => {
      const z = -8.25 + (i * 16.51) / 22;
      return [s * (halfBeam(z) - 0.06), z];
    });
    if(landing&&s===1){rails(raw,[...edge.filter(p=>p[1]<-.58),[halfBeam(-.58)-.06,-.58]],lowerFloor);rails(raw,[[halfBeam(.58)-.06,.58],...edge.filter(p=>p[1]>.58)],lowerFloor);}
    else rails(raw, edge, lowerFloor);
    lifeRing(raw, s * 1.245, 2.36, -2.65);
  }
  for (const z of [-8.25, 8.26])
    rails(
      raw,
      [
        [-halfBeam(z) + 0.06, z],
        [halfBeam(z) - 0.06, z],
      ],
      lowerFloor,
    );
  finishPromenade(raw);
  box(raw, ivory, 0, 2.32, -1.39, 2.42, 1.96, 5.11);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -3.51 + i * 0.83;
      box(raw, brass, side * 1.215, 2.48, z, 0.039, 0.81, 0.71);
      box(raw, 0x688d9a, side * 1.243, 2.48, z, 0.024, 0.71, 0.61);
      box(raw, ivory, side * 1.258, 2.49, z, 0.024, 0.035, 0.62);
      box(raw, ivory, side * 1.261, 2.48, z, 0.026, 0.71, 0.03);
    }
    for (const z of [-3.9, 0.94])
      box(raw, ivory, side * 1.83, 2.42, z, 0.073, 2.07, 0.074);
  }
  box(raw, ivory, 0, upperFloor - 0.14, -1.34, 3.99, 0.23, 6.05);
  for (const s of [-1, 1])
    rails(
      raw,
      Array.from({ length: 8 }, (_, i) => [s * 1.94, -4.25 + i * 0.83]),
      upperFloor,
    );
  rails(
    raw,
    [
      [-1.94, -4.25],
      [-0.99, -4.25],
      [0, -4.25],
      [0.99, -4.25],
      [1.94, -4.25],
    ],
    upperFloor,
  );
  rails(
    raw,
    [
      [-1.94, 1.53],
      [-0.97, 1.53],
      [-0.04, 1.53],
      [0.53, 1.53],
    ],
    upperFloor,
  );
  rails(
    raw,
    [
      [1.74, 1.53],
      [1.94, 1.53],
    ],
    upperFloor,
  );
  for (let i = 0; i < 15; i++) {
    const y = lowerFloor + ((i + 1) * (upperFloor - lowerFloor)) / 15,
      z = 4.5 - (i + 0.5) * 0.2;
    box(raw, ivory, 1.13, y - 0.09, z, 1.19, 0.17, 0.208);
    box(raw, teak, 1.13, y - 0.019, z + 0.015, 1.22, 0.039, 0.215);
    if (i % 3 === 0)
      for (const s of [-1, 1])
        box(raw, ivory, 1.13 + s * 0.597, y + 0.3, z, 0.039, 0.64, 0.039);
  }
  for (const s of [-1, 1])
    wire(
      raw,
      teak,
      [
        [1.13 + s * 0.597, lowerFloor + 0.74, 4.49],
        [1.13 + s * 0.597, upperFloor + 0.74, 1.5],
      ],
      0.043,
    );
  lathe(
    raw,
    ivory,
    0,
    upperFloor,
    -2.22,
    [
      [0.54, 0],
      [0.54, 0.12],
      [0.44, 0.21],
      [0.44, 0.3],
    ],
    32,
  );
  lathe(
    raw,
    red,
    0,
    upperFloor + 0.28,
    -2.22,
    [
      [0.42, 0],
      [0.39, 0.89],
      [0.393, 1.16],
    ],
    32,
  );
  lathe(
    raw,
    navy,
    0,
    upperFloor + 1.36,
    -2.22,
    [
      [0.393, 0],
      [0.415, 0.07],
      [0.415, 0.2],
      [0.335, 0.2],
      [0.32, -0.09],
    ],
    32,
  );
  for (const s of [-1, 1]) {
    const points = [
      [s * 0.65, lowerFloor, -5.1],
      [s * 0.65, lowerFloor + 0.8, -5.1],
      [s * 0.47, lowerFloor + 1.29, -5.1],
      [0, lowerFloor + 1.42, -5.1],
    ];
    wire(raw, navy, points, 0.073);
  }
  const bell = new T.Group();
  lathe(
    bell,
    brass,
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.124, -0.045],
      [0.144, -0.19],
      [0.18, -0.29],
      [0.23, -0.34],
      [0.239, -0.38],
      [0.2, -0.38],
      [0.17, -0.33],
    ],
    32,
  );
  oval(bell, 0x654a35, 0, -0.38, 0, 0.046, 0.073, 0.046);
  wire(
    bell,
    0xd7c6ab,
    [
      [0, -0.38, 0],
      [-0.012, -0.58, 0.015],
      [0.021, -0.67, 0.012],
    ],
    0.017,
  );
  const bellMesh = bake(bell);
  bellMesh.position.set(0, lowerFloor + 1.41, -5.1);
  const poleZ = 7.19;
  lathe(
    raw,
    ivory,
    0,
    lowerFloor,
    poleZ,
    [
      [0.13, 0],
      [0.13, 0.095],
      [0.049, 0.13],
      [0.039, 3.46],
    ],
    20,
  );
  oval(raw, brass, 0, lowerFloor + 3.49, poleZ, 0.082, 0.09, 0.082);
  wire(
    raw,
    0xcdbb9e,
    [
      [0.044, lowerFloor + 0.54, poleZ],
      [0.06, lowerFloor + 3.42, poleZ],
      [0.13, lowerFloor + 0.5, poleZ],
    ],
    0.011,
  );
  const flag = signalFlag();
  flag.root.position.set(0.068, lowerFloor + 0.85, poleZ);
  const telescope = compass();
  telescope.root.position.set(-0.94, upperFloor, 1.39);
  const helm=helmStand();helm.root.position.set(.34,upperFloor,.10);root.add(helm.root);
  const ramp=landing?gangway():null;if(ramp){ramp.position.set(2.54,lowerFloor+.018,0);root.add(ramp);}
  root.add(bake(raw), bellMesh, flag.root, telescope.root);
  return { root, flag, helm,ramp,bell: bellMesh, telescope: telescope.axis };
}
