import * as T from "three";
import { bake, box, finish, oval, lathe, piece, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { specimens } from "./butterfly-specimens.js";
const fern = 0x698f62,
  base = 0xa67a53;
export const exhibits = [
  [-2.1, 0.99],
  [1.95, 0.99],
  [-2.1, -1.87],
  [1.95, -1.87],
];
const bough = finish(0x82735a),
  leafMat = finish(0x729a69).clone();
leafMat.side = T.DoubleSide;
const skinny = finish(0x7fa475).clone();
skinny.side = T.DoubleSide;
function milkLeaf(g, x, y, z, length, direction = 0) {
  const leaf = new T.Group(),
    s = new T.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.18, 0.19, -0.19, 0.63, 0, 1);
  s.bezierCurveTo(0.22, 0.62, 0.2, 0.21, 0, 0);
  const geom = new T.ShapeGeometry(s, 14),
    pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      u = pos.getY(i);
    pos.setXYZ(i, x, 0.15 * Math.sin(u * Math.PI) + Math.abs(x) * 0.3, u);
  }
  geom.computeVertexNormals();
  piece(leaf, geom, leafMat);
  wire(
    leaf,
    0xb0bf83,
    [
      [0, 0.008, 0],
      [0, 0.131, 0.33],
      [0, 0.146, 0.63],
      [0, 0.019, 0.97],
    ],
    0.012,
  );
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const u = 0.13 + i * 0.13;
      wire(
        leaf,
        0x93ad78,
        [
          [0, 0.15 * Math.sin(u * Math.PI) + 0.008, u],
          [
            side * 0.09,
            0.15 * Math.sin((u + 0.06) * Math.PI) + 0.037,
            u + 0.08,
          ],
          [
            side * (0.151 - 0.014 * i),
            0.15 * Math.sin((u + 0.12) * Math.PI) + 0.034,
            u + 0.13,
          ],
        ],
        0.0043,
      );
    }
  const o = bake(leaf);
  o.rotation.y = direction;
  o.scale.setScalar(length);
  o.position.set(x, y, z);
  g.add(o);
}
function fennelSpray(g, x, y, z, scale, angle = 0) {
  const spray = new T.Group();
  wire(
    spray,
    0x779858,
    [
      [0, 0, 0],
      [0.025, 0.14, 0.36],
      [0.055, 0.25, 0.73],
    ],
    0.013,
  );
  for (let side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const u = i * 0.09 + 0.05,
        w = 0.35 * (1 - u * 0.9);
      const a = new T.Vector3(0.06 * u, u * 0.35, u),
        b = new T.Vector3(a.x + side * w, a.y + 0.22 * w, u + 0.19);
      wire(
        spray,
        fern,
        [
          a.toArray(),
          [(a.x + b.x) / 2, a.y + 0.02, (a.z + b.z) / 2],
          b.toArray(),
        ],
        0.0083,
      );
      for (let j = 1; j <= 4; j++) {
        const f = j / 5,
          c = a.clone().lerp(b, f);
        for (const k of [-1, 1])
          wire(
            spray,
            fern,
            [
              c.toArray(),
              [c.x + side * w * 0.16, c.y + 0.018, c.z + k * 0.048 + 0.018],
              [c.x + side * w * 0.29, c.y + 0.035, c.z + k * 0.071 + 0.021],
            ],
            0.0044,
          );
      }
    }
  const node = bake(spray);
  g.add(node);
  node.position.set(x, y, z);
  node.scale.setScalar(scale);
  node.rotation.y = angle;
}
function pot(g, x, z, r) {
  lathe(
    g,
    0xb87d5b,
    x,
    0,
    z,
    [
      [r * 0.7, 0],
      [r * 0.74, 0.035],
      [r * 0.94, 0.39],
      [r, 0.404],
      [r, 0.488],
      [r * 0.86, 0.49],
    ],
    24,
  );
  oval(g, 0x66563e, x, 0.46, z, r * 0.9, 0.025, r * 0.9);
}
function nectarPlant(g) {
  const rng = seeded(611);
  for (let s = 0; s < 4; s++) {
    const x = s === 0 ? 0 : (s - 2) * 0.28,
      z = s === 0 ? 0 : -0.19 - rng() * 0.14,
      y = s === 0 ? 1.03 : 0.82 + rng() * 0.19;
    wire(
      g,
      fern,
      [
        [0, 0.4, -0.12],
        [x * 0.65, 0.7, z - 0.04],
        [x, y, z],
      ],
      0.017,
    );
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399,
        r = 0.058 * Math.sqrt(i),
        xx = x + Math.cos(a) * r,
        zz = z + Math.sin(a) * r;
      for (let j = 0; j < 5; j++)
        oval(
          g,
          i % 4 ? 0xbe83a4 : 0xd4a1b1,
          xx + Math.cos(j * 1.257) * 0.036,
          y + 0.036 * (1 - r) + 0.012 * (i % 2),
          zz + Math.sin(j * 1.257) * 0.036,
          0.036,
          0.022,
          0.041,
        );
      oval(
        g,
        0xe7bd7b,
        xx,
        y + 0.061 + 0.012 * (i % 2),
        zz,
        0.023,
        0.021,
        0.023,
      );
    }
  }
}
function display(kind, step) {
  const g = new T.Group();
  pot(g, 0, -0.15, 0.46);
  if (step < 2) {
    wire(
      g,
      fern,
      [
        [0, 0.42, -0.16],
        [-0.04, 0.73, -0.19],
        [0, 1.08, -0.1],
        [0.02, 1.56, -0.18],
      ],
      0.028,
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.62 + i * 0.21,
        ang = (i % 2 ? 1 : -1) * (1.1 + 0.38 * (i % 3));
      if (kind) fennelSpray(g, 0, y, -0.15, 0.67, ang);
      else milkLeaf(g, 0, y, -0.15, 0.51, ang);
    }
    if (kind) fennelSpray(g, 0, 1.06, -0.1, 1.06, 0);
    else milkLeaf(g, 0, 1.06, -0.1, 0.95, 0);
  } else if (step === 2) {
    wire(
      g,
      bough,
      [
        [0, 0.4, -0.15],
        [-0.2, 0.85, -0.23],
        [-0.3, 1.42, -0.21],
        [-0.17, 1.83, -0.14],
        [0.12, 1.97, 0.11],
        [0.43, 1.91, 0.12],
      ],
      0.047,
    );
    if (kind)
      wire(
        g,
        bough,
        [
          [-0.3, 1.42, -0.21],
          [-0.08, 1.52, -0.09],
          [0.06, 1.69, 0.1],
          [0.13, 1.84, 0.14],
        ],
        0.032,
      );
    milkLeaf(g, -0.2, 1.78, -0.16, 0.45, -1.7);
  } else nectarPlant(g);
  return bake(g);
}
function architecture() {
  const g = new T.Group(),
    metal = finish(0x4f7568, 0.32, 0.5),
    brick = 0xdfb598;
  box(g, 0xbfad87, 0, -0.14, 0, 28, 0.25, 22);
  for (let x = -7; x <= 7; x++)
    for (let z = -5; z <= 5; z++)
      box(
        g,
        (x + z) % 2 === 0 ? 0xcbbda0 : 0xc4b698,
        x * 0.94,
        -0.006,
        z * 0.93,
        0.924,
        0.04,
        0.912,
      );
  for (const x of [-5.3, 5.3]) box(g, brick, x, 0.31, -0.25, 0.38, 0.69, 9.55);
  for (let j = 0; j < 8; j++) {
    const z = -4.85 + j * 1.31,
      curve = [];
    for (let i = 0; i <= 22; i++) {
      const a = (i * Math.PI) / 22;
      curve.push([5.3 * Math.cos(a), 2.66 + 2.88 * Math.sin(a), z]);
    }
    wire(g, metal, curve, 0.052);
    for (const x of [-5.3, 5.3]) box(g, metal, x, 1.59, z, 0.088, 2.18, 0.088);
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i * Math.PI) / 8;
    box(
      g,
      metal,
      5.3 * Math.cos(a),
      2.66 + 2.88 * Math.sin(a),
      -0.28,
      0.045,
      0.057,
      9.34,
    );
  }
  const glass = new T.MeshBasicMaterial({
    color: 0xbee0d6,
    transparent: true,
    opacity: 0.12,
    side: T.DoubleSide,
    depthWrite: false,
  });
  for (const x of [-5.34, 5.34])
    box(g, glass, x, 1.57, -0.24, 0.025, 2.28, 9.45);
  for (const z of [-4.92, 4.45]) {
    box(g, glass, 0, 2.05, z, 10.63, 4.15, 0.015);
    for (let i = -4; i <= 4; i++)
      box(g, metal, i * 1.09, 2.1, z, 0.043, 4.2, 0.053);
  }
  for (const [x, z] of exhibits) {
    box(g, base, x, 0.655, z, 2.67, 0.13, 1.57);
    for (const dx of [-1.13, 1.13])
      for (const dz of [-0.61, 0.61])
        box(g, metal, x + dx, 0.32, z + dz, 0.098, 0.63, 0.098);
    box(g, 0xb3986f, x, 0.73, z, 1.72, 0.063, 1.3);
  }
  const rng = seeded(120);
  for (let i = 0; i < 54; i++) {
    const x = (rng() - 0.5) * 28,
      z = -5.2 - rng() * 7;
    const h = 1.8 + rng() * 2.9;
    box(g, 0x877155, x, h * 0.36, z, 0.13, h * 0.72, 0.13);
    const green = [0x70937a, 0x88a77c, 0x769c80][i % 3];
    oval(g, green, x, h * 0.8, z, h * 0.28, h * 0.3, h * 0.26);
  }
  return bake(g);
}
export function butterflyHouse() {
  const scene = new T.Scene(),
    room = architecture();
  scene.add(room);
  scene.background = new T.Color(0xd3e5d9);
  scene.fog = new T.FogExp2(0xd5e3ce, 0.03);
  scene.add(new T.HemisphereLight(0xfff6e4, 0xa0b6a2, 1.95));
  const light = new T.DirectionalLight(0xffe5b3, 2.05);
  light.position.set(-2.6, 5, 3);
  scene.add(light);
  const habitats = new Map(),
    focus = [],
    targets = [],
    points = [
      [0, 1.12, 0.27],
      [0, 1.21, 0.3],
      [0.13, 1.56, 0.12],
      [0, 1.19, 0.01],
    ];
  function show(kind) {
    for (const old of habitats.values()) old.root.visible = false;
    if (!habitats.has(kind)) {
      const root = new T.Group(),
        models = specimens(kind);
      models.forEach((spec, i) => {
        const [x, z] = exhibits[i],
          tray = display(kind, i);
        tray.position.set(x, 0.76, z);
        root.add(tray);
        const [dx, dy, dz] = points[i];
        spec.model.position.set(x + dx, 0.76 + dy, z + dz);
        if (i === 0 && !kind) spec.model.rotation.x = Math.PI;
        if (i === 1) {
          spec.model.scale.setScalar(0.7);
          spec.model.rotation.y = -1.4;
        }
        if (i === 2 && kind) spec.model.rotation.x = -0.21;
        if (i === 3) {
          spec.model.scale.setScalar(0.87);
          spec.model.rotation.y = 0.31;
        }
        root.add(spec.model);
      });
      habitats.set(kind, { root, models });
      scene.add(root);
    }
    const habitat = habitats.get(kind);
    habitat.root.visible = true;
    focus.length = targets.length = 0;
    habitat.models.forEach((spec, i) => {
      focus.push(spec.model.position);
      const [x, z] = exhibits[i];
      targets.push(
        new T.Box3(
          new T.Vector3(x - 1.3, 0.58, z - 0.82),
          new T.Vector3(x + 1.3, 3.12, z + 0.81),
        ),
      );
    });
    return habitat.models;
  }
  return { scene, show, focus, targets };
}
