import * as T from "three";
import {
  v,
  finish,
  piece,
  lathe,
  ring,
  wire,
  oval,
  box,
  bake,
} from "./craft.js";
const brass = finish("#bf9957", 0.51, 0.38),
  teal = finish("#4c8f85", 0.14, 0.57);
export function carrot() {
  const g = new T.Group();
  lathe(g, "#ed8938", 0, 0, 0, [
    [0.012, 0.03],
    [0.075, 0.16],
    [0.148, 0.35],
    [0.177, 0.48],
    [0.154, 0.55],
    [0.06, 0.585],
    [0, 0.582],
  ]);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    for (let j = 0; j < 4; j++) {
      const t = (j + 1) / 5,
        s = Math.sin(a),
        c = Math.cos(a);
      const l = oval(
        g,
        i % 2 ? "#539047" : "#749c42",
        s * t * 0.14,
        0.56 + t * 0.27,
        c * t * 0.14,
        0.047,
        0.13,
        0.018,
      );
      l.rotation.set(c * 0.46, a, s * 0.58 + t * 0.19);
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.22 + i * 0.1;
    wire(
      g,
      "#b86d35",
      [
        [-0.06, y, 0.09],
        [0, y + 0.01, 0.112 + i * 0.009],
        [0.052, y + 0.018, 0.108],
      ],
      0.007,
    );
  }
  return bake(g);
}
export function flower(color) {
  const g = new T.Group();
  wire(
    g,
    "#597842",
    [
      [0, 0, 0],
      [0.04, 0.35, 0.02],
      [-0.03, 0.71, 0.025],
      [0.04, 0.88, 0],
    ],
    0.018,
  );
  for (let j = 0; j < 2; j++) {
    const f = oval(
      g,
      "#63854e",
      j ? 0.12 : -0.09,
      0.27 + j * 0.21,
      0,
      0.14,
      0.047,
      0.045,
    );
    f.rotation.z = j ? 0.53 : -0.64;
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const fl = oval(
      g,
      color,
      0.04 + 0.108 * Math.cos(a),
      0.88 + 0.108 * Math.sin(a),
      0.018,
      0.075,
      0.14,
      0.04,
    );
    fl.rotation.z = a - Math.PI / 2;
  }
  oval(g, "#d8a53c", 0.04, 0.88, 0.075, 0.081, 0.079, 0.04);
  return bake(g);
}
export function star(color = "#ffd17b") {
  const g = new T.Group(),
    s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.204 : 0.436;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(0, r);
  }
  s.closePath();
  const mat = finish(color, 0.27, 0.36);
  mat.emissive.set(color);
  mat.emissiveIntensity = 0.32;
  piece(
    g,
    new T.ExtrudeGeometry(s, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.026,
      bevelSegments: 3,
    }),
    mat,
  );
  return g;
}
export function chime(color) {
  const g = new T.Group();
  lathe(
    g,
    brass,
    0,
    0,
    0,
    [
      [0, 0.27],
      [0.073, 0.25],
      [0.11, 0.17],
      [0.136, 0.09],
      [0.152, -0.1],
      [0.21, -0.18],
      [0.22, -0.205],
      [0.203, -0.23],
    ],
    28,
  );
  ring(g, color, 0, -0.126, 0, 0.16, 0.012, true);
  oval(g, "#785036", 0, -0.225, 0, 0.045, 0.062, 0.045);
  ring(g, brass, 0, 0.29, 0, 0.038, 0.009);
  wire(
    g,
    "#78674d",
    [
      [0, 0.31, 0],
      [0.018, 0.5, 0],
      [0, 0.68, 0],
    ],
    0.009,
  );
  return bake(g);
}
export function wateringCan() {
  const g = new T.Group();
  lathe(
    g,
    teal,
    0,
    0,
    0,
    [
      [0, 0.04],
      [0.17, 0.04],
      [0.225, 0.09],
      [0.215, 0.3],
      [0.158, 0.44],
      [0.13, 0.45],
      [0.126, 0.422],
    ],
    28,
  );
  ring(g, brass, 0, 0.044, 0, 0.17, 0.017, true);
  wire(
    g,
    brass,
    [
      [-0.09, 0.43, 0],
      [-0.31, 0.55, 0],
      [-0.44, 0.37, 0],
      [-0.26, 0.15, 0],
      [-0.2, 0.15, 0],
    ],
    0.025,
  );
  wire(
    g,
    teal,
    [
      [0.16, 0.14, 0],
      [0.27, 0.24, 0],
      [0.39, 0.36, 0],
      [0.54, 0.53, 0],
    ],
    0.041,
  );
  oval(g, brass, 0.54, 0.53, 0, 0.091, 0.046, 0.078);
  return bake(g);
}
export function paperBoat() {
  const g = new T.Group(),
    pts = [],
    cols = [];
  const colors = ["#ffedd2", "#e1bb88", "#f5d8ac", "#ffdfab", "#eee2c9"];
  const bow = [0.79, 0.28, 0],
    stern = [-0.79, 0.28, 0],
    keel = [0, -0.09, 0],
    port = [0, 0.18, 0.29],
    starboard = [0, 0.18, -0.29],
    spine = [0, 0.59, 0];
  let n = 0;
  for (const tri of [
    [bow, keel, port],
    [stern, port, keel],
    [keel, bow, starboard],
    [keel, starboard, stern],
    [port, bow, spine],
    [port, spine, stern],
    [starboard, spine, bow],
    [stern, spine, starboard],
  ]) {
    pts.push(...tri.flat());
    const c = new T.Color(colors[n++ % 5]);
    for (let j = 0; j < 3; j++) cols.push(c.r, c.g, c.b);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  piece(
    g,
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.8,
    }),
  );
  return g;
}
export function markerRing() {
  const g = new T.Group();
  ring(g, "#ffe394", 0, 0.03, 0, 0.49, 0.022, true);
  return g;
}
export function musicCase() {
  const g = new T.Group();
  lathe(
    g,
    "#aa7765",
    0,
    0,
    0,
    [
      [0, 0.03],
      [0.42, 0.03],
      [0.52, 0.08],
      [0.47, 0.12],
      [0.47, 0.35],
      [0.51, 0.4],
      [0.43, 0.46],
      [0.39, 0.5],
      [0, 0.5],
    ],
    40,
  );
  for (const h of [0.087, 0.14, 0.389, 0.466])
    ring(g, brass, 0, h, 0, h > 0.41 ? 0.43 : 0.478, 0.014, true);
  for (let i = 0; i < 14; i++) {
    const a = (i * 2 * Math.PI) / 14;
    oval(
      g,
      i % 2 ? "#e6bc83" : "#93b1a0",
      0.47 * Math.sin(a),
      0.265,
      0.47 * Math.cos(a),
      0.033,
      0.057,
      0.033,
    );
  }
  return bake(g);
}
