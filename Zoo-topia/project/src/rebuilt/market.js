import * as T from "three";
import { fountainCourt, bunnyPavilion } from "./courtyards.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  v,
  finish,
  piece,
  lathe,
  ring,
  wire,
  oval,
  box,
  heart,
  bake,
} from "./craft.js";
const gold = finish("#c99c50", 0.59, 0.35),
  bronze = finish("#89774e", 0.48, 0.47),
  green = finish("#44827c", 0.12, 0.46),
  deep = finish("#265956", 0.12, 0.61),
  warm = new T.MeshStandardMaterial({
    color: 0xe4ad70,
    emissive: 0xffb245,
    emissiveIntensity: 0.22,
  });
function pane(g, x, y, z, w, h) {
  const sh = new T.Shape();
  sh.moveTo(-w / 2, 0);
  sh.lineTo(w / 2, 0);
  sh.lineTo(w / 2, h - w / 2);
  sh.absarc(0, h - w / 2, w / 2, 0, Math.PI);
  sh.closePath();
  piece(
    g,
    new T.ExtrudeGeometry(sh, {
      depth: 0.04,
      bevelEnabled: false,
      curveSegments: 12,
    }),
    warm,
    x,
    y,
    z,
  );
  wire(
    g,
    deep,
    sh.getPoints(22).map((p) => [x + p.x, y + p.y, z + 0.05]),
    0.049,
  );
  box(g, gold, x, y + h * 0.48, z + 0.05, 0.029, h * 0.95, 0.035);
  box(g, gold, x, y + h * 0.49, z + 0.05, w * 0.89, 0.033, 0.034);
}
function lantern(g, x, y, z, s) {
  const o = new T.Group();
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  g.add(o);
  lathe(
    o,
    bronze,
    0,
    0,
    0,
    [
      [0, -0.3],
      [0.22, -0.29],
      [0.185, -0.22],
      [0.08, -0.17],
    ],
    8,
  );
  lathe(
    o,
    warm,
    0,
    0,
    0,
    [
      [0.16, -0.23],
      [0.22, 0.12],
      [0.145, 0.24],
    ],
    8,
  );
  lathe(
    o,
    deep,
    0,
    0,
    0,
    [
      [0.24, 0.14],
      [0.225, 0.18],
      [0.055, 0.33],
      [0, 0.35],
    ],
    8,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.35;
    wire(
      o,
      gold,
      [
        [0.16 * Math.cos(a), -0.24, 0.16 * Math.sin(a)],
        [0.216 * Math.cos(a), 0.14, 0.216 * Math.sin(a)],
      ],
      0.011,
    );
  }
  ring(o, gold, 0, 0.37, 0, 0.05, 0.01);
}
function roof(g, x, y, z, r, h, color) {
  const profile = [];
  const rows = 9;
  for (let j = 0; j < rows; j++) {
    const t = j / rows,
      rt = r * (1 - t) ** 0.68;
    profile.push([rt + 0.035, t * h], [rt - 0.035, t * h + 0.073]);
  }
  profile.push([0.055, h]);
  lathe(g, color, x, y, z, profile, 48);
  for (let j = 0; j < rows - 1; j++) {
    const f = j / rows;
    ring(
      g,
      j === 0 ? gold : deep,
      x,
      y + h * f + 0.01,
      z,
      r * (1 - f) ** 0.68 + 0.01,
      0.018,
      true,
    );
  }
  oval(g, gold, x, y + h + 0.085, z, 0.09, 0.16, 0.09);
}
function cottage(style) {
  const g = new T.Group(),
    body = finish(["#dba68a", "#e4ba94", "#cf9788"][style % 3], 0, 0.83);
  const crown = [green, finish("#ae715d"), finish("#628f92")][style % 3];
  piece(g, new RoundedBoxGeometry(2.8, 2.2, 2.19, 5, 0.25), body, 0, 1.15, 0);
  box(g, bronze, 0, 0.15, 0, 2.86, 0.19, 2.23);
  roof(g, -0.62, 2.15, 0, 1.57, 1.82, crown);
  roof(g, 0.91, 1.95, -0.17, 1.02, 1.29, crown);
  pane(g, -0.63, 0.31, 1.09, 0.78, 1.47);
  pane(g, 0.74, 0.61, 1.09, 0.7, 0.98);
  wire(
    g,
    gold,
    [
      [-1.3, 2.07, 0.83],
      [-0.76, 2.17, 1.16],
      [-0.2, 2.07, 1.12],
      [0.34, 2.01, 1.11],
      [1.23, 1.97, 0.93],
    ],
    0.035,
  );
  box(g, deep, 0.74, 0.55, 1.19, 0.88, 0.12, 0.21);
  for (let i = 0; i < 7; i++) {
    const x = 0.45 + i * 0.1;
    oval(g, "#5b8051", x, 0.67, 1.21, 0.08, 0.1, 0.06);
    oval(g, i % 2 ? "#c88588" : "#e8ba76", x, 0.74, 1.23, 0.052, 0.052, 0.045);
  }
  for (const s of [-1, 1]) lantern(g, s * 1.15, 1.57, 1.19, 0.49);
  const dorm = new T.Group();
  dorm.position.set(-0.63, 2.34, 0.73);
  g.add(dorm);
  oval(dorm, body, 0, 0.12, 0, 0.54, 0.54, 0.42);
  roof(dorm, 0, 0.36, 0.05, 0.61, 0.7, crown);
  pane(dorm, 0, -0.03, 0.37, 0.32, 0.43);
  return bake(g);
}
function clockKiosk() {
  const g = new T.Group();
  lathe(
    g,
    finish("#ae8661"),
    0,
    0,
    0,
    [
      [0, 0.04],
      [0.97, 0.04],
      [1.06, 0.2],
      [0.9, 0.34],
      [0.72, 0.58],
      [0.61, 2.6],
      [0.84, 2.72],
      [0.8, 3.02],
      [0.88, 3.15],
    ],
    8,
  );
  for (let i = 0; i < 4; i++) {
    const f = new T.Group();
    f.rotation.y = (i * Math.PI) / 2;
    g.add(f);
    oval(f, gold, 0, 2.81, 0.77, 0.43, 0.48, 0.075);
    oval(f, "#f1dcac", 0, 2.83, 0.842, 0.36, 0.39, 0.019);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      oval(
        f,
        bronze,
        0.31 * Math.sin(a),
        2.83 + 0.33 * Math.cos(a),
        0.872,
        0.018,
        0.032,
        0.013,
      );
    }
    wire(
      f,
      deep,
      [
        [0, 3.07, 0.883],
        [0, 2.83, 0.883],
        [0.19, 2.77, 0.883],
      ],
      0.018,
    );
    pane(f, 0, 0.79, 0.74, 0.49, 0.94);
  }
  roof(g, 0, 3.2, 0, 1.01, 1.47, green);
  return bake(g);
}
function wishSwitch() {
  const g = new T.Group(),
    shape = new T.Shape();
  shape.moveTo(-0.52, 0.03);
  shape.bezierCurveTo(-0.37, 0.44, -0.72, 0.87, -0.65, 1.37);
  shape.bezierCurveTo(-0.56, 1.99, 0.59, 1.99, 0.65, 1.36);
  shape.bezierCurveTo(0.69, 0.88, 0.38, 0.42, 0.52, 0.03);
  shape.closePath();
  const base = lathe(
    g,
    gold,
    0,
    0,
    0,
    [
      [0, 0],
      [0.72, 0],
      [0.79, 0.08],
      [0.67, 0.15],
      [0, 0.17],
    ],
    48,
  );
  base.scale.z = 0.7;
  piece(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    }),
    green,
    0,
    0.07,
    -0.21,
  );
  wire(
    g,
    gold,
    shape.getPoints(58).map((p) => [p.x, p.y + 0.07, 0.204]),
    0.027,
  );
  for (const [r, t, z] of [
    [0.44, 0.044, 0.23],
    [0.38, 0.045, 0.272],
    [0.315, 0.028, 0.315],
  ])
    ring(g, gold, 0, 1.22, z, r, t);
  heart(g, finish("#b86166", 0.16, 0.36), 0, 1.23, 0.305, 0.31);
  heart(g, gold, 0, 1.77, 0.22, 0.098);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      oval(
        g,
        gold,
        s * (0.44 - 0.08 * Math.sin(i)),
        0.37 + i * 0.19,
        0.2,
        0.026,
        0.028,
        0.018,
      );
    wire(
      g,
      gold,
      [
        [0, 0.31, 0.21],
        [s * 0.11, 0.45, 0.21],
        [s * 0.24, 0.52, 0.21],
        [s * 0.26, 0.43, 0.21],
        [s * 0.2, 0.41, 0.21],
      ],
      0.017,
    );
  }
  return bake(g);
}
export function makeMarket(groundY) {
  const group = new T.Group(),
    solids = [];
  const place = (obj, x, z, ang = 0, scale = 1, r = 0) => {
    obj.position.set(x, groundY(x, z), z);
    obj.rotation.y = ang;
    obj.scale.setScalar(scale);
    group.add(obj);
    if (r) solids.push([x, z, r * scale]);
    return obj;
  };
  [
    [-21.6, 8.0, 0.32, 1.35],
    [-26.1, 9.9, -0.48, 1.34],
    [-18.1, 6.4, 0.58, 1.14],
    [-28.6, 15.9, 1.9, 1.1],
    [-27, 24.2, 2.6, 1.52],
    [-22.6, 28.0, -0.72, 1.22],
    [-31, -15, 0.4, 1.1],
    [36, -19, -0.7, 0.94],
  ].forEach(([x, z, a, s], i) => place(cottage(i), x, z, a, s, 1.55));
  place(clockKiosk(), -20, 13.6, -0.25, 1.05, 0.88);
  place(fountainCourt(), 25.5, 12.7, -0.16, 1.1, 3.1);
  place(bunnyPavilion(), -18.0, 23.4, 0.34, 1.35, 2.6);
  const heartNode = place(wishSwitch(), 14, 8.6, -0.07, 1.04);
  const stars = new T.Group();
  group.add(stars);
  const pts = [];
  for (let i = 0; i < 121; i++) {
    const a = (i * Math.PI) / 60;
    pts.push(
      v(
        18 + 5.0 * Math.sin(a) ** 3,
        groundY(18, 4) +
          6.3 +
          0.257 *
            (13 * Math.cos(a) -
              5 * Math.cos(2 * a) -
              2 * Math.cos(3 * a) -
              Math.cos(4 * a)),
        2.3 + 0.44 * Math.cos(a),
      ),
    );
  }
  const path = new T.CatmullRomCurve3(pts),
    filament = new T.MeshBasicMaterial({
      color: new T.Color(2.1, 1.07, 0.3),
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
  piece(stars, new T.TubeGeometry(path, 135, 0.017, 5), filament);
  const specks = new T.InstancedMesh(
      new T.OctahedronGeometry(0.061, 0),
      filament,
      120,
    ),
    m = new T.Object3D();
  for (let i = 0; i < 120; i++) {
    m.position.copy(path.getPointAt(i / 120));
    m.position.y += 0.06 * Math.sin(i * 2.1);
    m.scale.setScalar(i % 5 ? 1 : 1.8);
    m.scale.y *= 1.55;
    m.rotation.z = i * 0.8;
    m.updateMatrix();
    specks.setMatrixAt(i, m.matrix);
  }
  stars.add(specks);
  let night = 0.35,
    triggered = false;
  const setLightLevel = (level) => {
    night = level;
    warm.emissiveIntensity = 0.16 + 2.7 * level;
    stars.visible = triggered || level > 0.85;
  };
  group.userData.setLightLevel = setLightLevel;
  setLightLevel(0.35);
  return {
    group,
    solids,
    heart: heartNode,
    lightShow() {
      triggered = true;
      stars.visible = true;
    },
    update(t) {
      if (stars.visible)
        filament.opacity = 0.78 + 0.16 * Math.sin(t * 1.6) + night * 0.05;
    },
  };
}
export { cottage, clockKiosk, wishSwitch };
