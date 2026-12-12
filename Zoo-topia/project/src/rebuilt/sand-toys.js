import * as T from "three";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { pools, site, halfX, halfZ } from "./sand-sculpt.js";
const wood = 0xa67e54,
  ivory = 0xf1deb3,
  coral = 0xc77757,
  teal = 0x568a83,
  brass = 0xc6a36a;
function pennant(g, x, y, z, color, size = 0.31) {
  const points = [
      0, 0, 0, 0.47, 0, 0.04, 0.34, -0.1, 0.023, 0.47, -0.17, 0.04, 0, -0.17, 0,
    ],
    v = new T.BufferGeometry();
  v.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  v.setIndex([0, 1, 2, 0, 2, 4, 2, 3, 4]);
  v.computeVertexNormals();
  const o = piece(
    g,
    v,
    new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
    x,
    y,
    z,
  );
  o.scale.setScalar(size / 0.47);
  return o;
}
function scallop(g, x, y, z, color, scale) {
  const shell = new T.Group(),
    points = [],
    idx = [];
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 40; i++) {
      const a = -1.09 + (2.18 * i) / 40,
        t = j / 8,
        r = t * (0.93 + 0.07 * Math.cos((10 * a * Math.PI) / 2.18)),
        k = points.length / 3;
      points.push(
        Math.sin(a) * r,
        0.26 * Math.sin(t * Math.PI) * (0.79 + 0.21 * Math.cos(a * 27)) +
          0.047 * r * Math.cos(a * 27),
        Math.cos(a) * r,
      );
      if (j < 8 && i < 40) idx.push(k, k + 41, k + 1, k + 1, k + 41, k + 42);
    }
  const v = new T.BufferGeometry();
  v.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  v.setIndex(idx);
  v.computeVertexNormals();
  piece(shell, v, new T.MeshStandardMaterial({ color, side: T.DoubleSide }));
  for (const s of [-1, 1])
    oval(shell, color, s * 0.115, 0.0, 0.055, 0.16, 0.041, 0.12);
  shell.position.set(x, y, z);
  shell.scale.setScalar(scale);
  g.add(shell);
  return shell;
}
function pail() {
  const g = new T.Group();
  lathe(
    g,
    coral,
    0,
    0,
    0,
    [
      [0.01, 0],
      [0.155, 0],
      [0.21, 0.33],
      [0.23, 0.34],
      [0.23, 0.364],
      [0.209, 0.367],
      [0.195, 0.335],
      [0.144, 0.023],
      [0.01, 0.023],
    ],
    36,
  );
  for (const h of [0.08, 0.25])
    ring(g, ivory, 0, h, 0, 0.153 + h * 0.166, 0.009, true);
  wire(
    g,
    brass,
    [
      [-0.207, 0.28, 0],
      [-0.222, 0.43, 0],
      [-0.128, 0.554, 0],
      [0, 0.586, 0],
      [0.128, 0.554, 0],
      [0.222, 0.43, 0],
      [0.207, 0.28, 0],
    ],
    0.014,
  );
  for (const x of [-0.21, 0.21])
    oval(g, brass, x, 0.28, 0, 0.023, 0.022, 0.023);
  return bake(g);
}
function spade(rake = false) {
  const g = new T.Group();
  box(g, wood, 0, 0.27, 0, 0.046, 0.5, 0.041);
  if (rake) {
    box(g, teal, 0, 0.02, 0, 0.31, 0.05, 0.06);
    for (let k = -2; k <= 2; k++)
      box(g, teal, k * 0.062, -0.057, 0.007, 0.027, 0.12, 0.033);
  } else {
    const blade = new T.Shape();
    blade.moveTo(-0.111, 0.09);
    blade.lineTo(0.111, 0.09);
    blade.quadraticCurveTo(0.1, -0.067, 0, -0.14);
    blade.quadraticCurveTo(-0.1, -0.067, -0.111, 0.09);
    piece(
      g,
      new T.ExtrudeGeometry(blade, {
        depth: 0.023,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelThickness: 0.009,
        bevelSize: 0.008,
      }),
      teal,
    );
  }
  wire(
    g,
    coral,
    [
      [-0.065, 0.55, 0],
      [-0.095, 0.607, 0],
      [0, 0.627, 0],
      [0.095, 0.607, 0],
      [0.058, 0.55, 0],
      [0, 0.515, 0],
      [-0.065, 0.55, 0],
    ],
    0.017,
  );
  return bake(g);
}
function umbrella(g, x, y, z) {
  lathe(
    g,
    wood,
    x,
    y,
    z,
    [
      [0.045, 0],
      [0.036, 2.0],
      [0, 2.04],
    ],
    18,
  );
  for (let i = 0; i < 12; i++) {
    const v = new T.BufferGeometry(),
      p = [],
      ind = [];
    for (let j = 0; j <= 3; j++)
      for (let k = 0; k <= 4; k++) {
        const t = k / 4,
          a = ((i + t) * Math.PI) / 6,
          r = [0.015, 0.45, 0.88, 1.03][j],
          h =
            [2.05, 1.98, 1.84, 1.65][j] -
            (j === 3 ? 0.08 * Math.sin(t * Math.PI) : 0),
          n = p.length / 3;
        p.push(x + r * Math.cos(a), y + h, z + r * Math.sin(a));
        if (j < 3 && k < 4) ind.push(n, n + 1, n + 5, n + 1, n + 6, n + 5);
      }
    v.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    v.setIndex(ind);
    v.computeVertexNormals();
    piece(
      g,
      v,
      new T.MeshStandardMaterial({
        color: i % 2 ? ivory : teal,
        side: T.DoubleSide,
      }),
    );
  }
  oval(g, brass, x, y + 2.09, z, 0.07, 0.06, 0.07);
}
function towerTop(color) {
  const g = new T.Group(),
    sand = 0xcda66d;
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const merlon = box(
      g,
      sand,
      Math.sin(a) * 0.206,
      0.028,
      Math.cos(a) * 0.206,
      0.078,
      0.093,
      0.059,
    );
    merlon.rotation.y = a;
  }
  lathe(
    g,
    sand,
    0,
    -0.021,
    0,
    [
      [0.224, 0],
      [0.239, 0.03],
      [0.233, 0.053],
      [0.184, 0.055],
      [0.18, 0.022],
    ],
    40,
  );
  lathe(
    g,
    wood,
    0,
    0,
    0,
    [
      [0.012, 0],
      [0.009, 0.36],
      [0, 0.367],
    ],
    12,
  );
  pennant(g, 0, 0.35, 0, color, 0.165);
  return bake(g);
}
export function sandToys(scene, height) {
  const decor = new T.Group(),
    rng = seeded(857825);
  umbrella(decor, -4.03, height(-4.03, 2.48), 2.48);
  const mat = box(
    decor,
    0xcc9782,
    -3.91,
    height(-3.91, 2.26) + 0.022,
    2.26,
    1.12,
    0.035,
    1.62,
  );
  mat.rotation.y = 0.12;
  for (let i = -3; i <= 3; i++)
    box(
      decor,
      ivory,
      -3.91 + 0.1 * i,
      height(-3.91, 2.26) + 0.049,
      2.26 - 0.011 * i,
      0.026,
      0.006,
      1.54,
    ).rotation.y = 0.12;
  const p = pail();
  p.position.set(-2.71, height(-2.71, 2.61) + 0.01, 2.61);
  p.rotation.z = 0.14;
  decor.add(p);
  const shovel = spade();
  shovel.position.set(-2.24, height(-2.24, 2.76) + 0.15, 2.76);
  shovel.rotation.set(0.18, 0, -0.33);
  decor.add(shovel);
  for (let i = 0; i < 82; i++) {
    const x = (rng() - 0.5) * 19,
      z = -2.5 + rng() * 9;
    if (Math.abs(x) < halfX + 0.35 && Math.abs(z) < halfZ + 0.28) continue;
    const y = height(x, z);
    if (y < 0.06) continue;
    if (i % 6 === 0)
      scallop(
        decor,
        x,
        y + 0.015,
        z,
        [0xd89b7f, 0xcca375, 0xd4bd9c][i % 3],
        0.096 + rng() * 0.083,
      ).rotation.y = rng() * 6;
    else if (i % 3 === 0 && z > 2) {
      for (let j = 0; j < 7; j++) {
        const a = rng() * 6,
          r = 0.055 + rng() * 0.11,
          h = 0.16 + rng() * 0.29;
        wire(
          decor,
          [0x87936b, 0xa4a578, 0xa9a575][j % 3],
          [
            [x, y, z],
            [
              x + Math.sin(a) * r * 0.59,
              y + h * 0.66,
              z + Math.cos(a) * r * 0.59,
            ],
            [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r],
          ],
          0.012,
        );
      }
    } else
      oval(
        decor,
        [0x9b9d8d, 0xb5a68e, 0xb7b9a7, 0xc7bbae][i % 4],
        x,
        y + 0.017,
        z,
        0.066 + rng() * 0.11,
        0.035 + rng() * 0.049,
        0.075 + rng() * 0.13,
      );
  }
  const poles = pools.map(([x, z], i) => {
    const g = new T.Group();
    lathe(
      g,
      wood,
      0,
      0,
      0,
      [
        [0.026, 0],
        [0.026, 0.48],
        [0.019, 0.51],
        [0, 0.51],
      ],
      12,
    );
    const shell = scallop(g, 0, 0.36, 0.013, i ? 0xcb8b6c : 0x82ab9a, 0.16);
    shell.rotation.x = -Math.PI / 2 + 0.1;
    const float = ring(g, i ? coral : teal, 0, 0, 0, 0.099, 0.026, true);
    g.position.set(x + 0.28, height(x + 0.28, z), z + 0.13);
    scene.add(g);
    return { g, float, x, z };
  });
  scene.add(bake(decor));
  const tools = [spade(), pail(), new T.Group(), spade(true)];
  scallop(tools[2], 0, 0, 0, 0xe6bca4, 0.25);
  tools.forEach((o) => scene.add(o));
  const reticle = new T.Mesh(
    new T.RingGeometry(0.156, 0.17, 44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xffe6a6,
      depthWrite: false,
      transparent: true,
      opacity: 0.85,
    }),
  );
  reticle.renderOrder = 4;
  scene.add(reticle);
  const tops = [towerTop(teal), towerTop(coral)],
    castles = new T.Group();
  scene.add(castles);
  let rev = -1;
  function update(m, tool, x, z, pulse, overview, t) {
    for (const [i, object] of tools.entries()) {
      object.visible = !overview && i === tool;
      if (object.visible) {
        const y = m.bed[site(x, z)];
        object.position.set(x + 0.14, y + 0.07 + 0.26 * (1 - pulse), z + 0.08);
        object.rotation.set(
          i === 1 ? Math.PI * (0.18 + 0.75 * pulse) : 0.2,
          0.4,
          i === 0 ? -0.38 + 0.36 * pulse : -0.18,
        );
      }
    }
    reticle.visible = !overview;
    reticle.position.set(x, m.bed[site(x, z)] + 0.028, z);
    for (const { g, float, x: px, z: pz } of poles) {
      const k = site(px, pz);
      float.position.y =
        Math.max(0.045, m.bed[k] + m.tide.depth[k] - g.position.y) +
        0.011 * Math.sin(t * 3.1);
    }
    if (m.revision !== rev) {
      rev = m.revision;
      for (const o of castles.children) o.visible = false;
      let visible = 0;
      for (const [i, [px, pz]] of m.towers.entries()) {
        const k = site(px, pz);
        if (m.bed[k] < m.base[k] + 0.12) continue;
        const o = castles.children[visible] ?? tops[visible % 2].clone();
        visible++;
        if (!o.parent) castles.add(o);
        o.visible = true;
        o.position.set(px, m.bed[k], pz);
      }
    }
  }
  return {
    update,
    reset() {
      rev = -1;
    },
  };
}
