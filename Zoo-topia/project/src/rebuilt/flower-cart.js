import * as T from "three";
import { makeButterfly } from "./valley.js";
import { butterflyKinds } from "./butterfly-records.js";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { wateringCan } from "./objects.js";
import { groundY } from "./garden-terrain.js";

export const flowerSite = [4.85, 14.9];
const site = flowerSite;
export const flowerYaw = 0.26;
export const flowerStop = [site[0] + 0.25, site[1] + 1.36];
const saveKey = "zoo-topia.flower-cart.v1";
export const seedNames = ["向日葵", "郁金香", "铃兰"];
const soilY = 0.83;
const cells = Array.from({ length: 6 }, (_, i) => [
  ((i % 3) - 1) * 0.68,
  (Math.floor(i / 3) - 0.5) * 0.7,
]);
const cellPoint = (i) => cells[i];
function readBeds() {
  try {
    const raw = JSON.parse(localStorage.getItem(saveKey));
    if (Array.isArray(raw) && raw.length === 6)
      return raw.map((n) => (Number.isInteger(n) && n >= 0 && n <= 6 ? n : 0));
  } catch {}
  return Array(6).fill(0);
}
function leaf(g, x, y, z, length, angle, roll, shade = 0x789c66) {
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(-0.28 * length, length * 0.48, 0, length);
  shape.quadraticCurveTo(0.34 * length, length * 0.53, 0, 0);
  const geo = new T.ShapeGeometry(shape, 8),
    pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setZ(
      i,
      Math.sin((pos.getY(i) / length) * Math.PI) * length * 0.18 +
        Math.abs(pos.getX(i)) * 0.22,
    );
  geo.computeVertexNormals();
  const mat = finish(shade);
  mat.side = T.DoubleSide;
  const o = piece(g, geo, mat, x, y, z);
  o.rotation.order = "YXZ";
  o.rotation.set(0.28, angle, roll);
}
function flower(type) {
  const g = new T.Group(),
    h = [0.81, 0.67, 0.69][type],
    stem = 0x638760;
  wire(
    g,
    stem,
    [
      [0, 0, 0],
      [-0.025, 0.22, 0.015],
      [0.02, 0.47, 0],
      [0, h, 0],
    ],
    0.022,
  );
  for (let j = 0; j < 3; j++)
    leaf(
      g,
      0.01,
      0.09 + 0.09 * j,
      0,
      type === 1 ? 0.47 : 0.3,
      j * 1.72 + 0.5,
      (j % 2 ? 1 : -1) * (0.66 + j * 0.07),
      j % 2 ? 0x638862 : 0x89a969,
    );
  if (type === 0) {
    const disk = new T.Group();
    disk.position.y = h;
    disk.rotation.x = -0.45;
    g.add(disk);
    for (let k = 0; k < 23; k++) {
      const a = (k * Math.PI * 2) / 23,
        r = k % 2 ? 0.151 : 0.139;
      oval(
        disk,
        k % 2 ? 0xedb443 : 0xf7cf61,
        Math.sin(a) * r,
        Math.cos(a) * r,
        k % 2 ? 0.002 : -0.016,
        0.043,
        0.103,
        0.022,
      ).rotation.z = -a;
    }
    oval(disk, 0x916839, 0, 0, 0.022, 0.112, 0.112, 0.058);
    for (let j = 0; j < 25; j++) {
      const a = j * 2.4,
        r = 0.091 * Math.sqrt((j + 0.5) / 25);
      oval(
        disk,
        j % 3 ? 0xb68544 : 0x735836,
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.077 - 0.026 * (r / 0.091) ** 2,
        0.011,
        0.012,
        0.008,
      );
    }
  } else if (type === 1) {
    for (let i = 0; i < 6; i++) {
      const n = 13,
        m = 9,
        positions = [],
        ix = [];
      for (let j = 0; j <= m; j++)
        for (let k = 0; k <= n; k++) {
          const v = j / m,
            u = (k / n) * 2 - 1,
            a = (i * Math.PI) / 3 + u * 0.86;
          const rad =
            (0.032 + 0.142 * Math.sin(v * 2.16)) *
            (1 - 0.18 * u * u) *
            (i % 2 ? 0.93 : 1.02);
          positions.push(
            Math.sin(a) * rad,
            h - 0.072 + v * (0.24 + 0.042 * Math.cos(u * 1.5)),
            Math.cos(a) * rad,
          );
          if (j < m && k < n) {
            const o = j * (n + 1) + k;
            ix.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1);
          }
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      const mat = finish(i % 2 ? 0xd88094 : 0xeb9eab);
      mat.side = T.DoubleSide;
      piece(g, geo, mat);
    }
  } else {
    wire(
      g,
      stem,
      [
        [0, h, 0],
        [0.078, h + 0.104, 0],
        [0.194, h + 0.092, 0],
        [0.245, h + 0.035, 0],
      ],
      0.014,
    );
    for (let i = 0; i < 4; i++) {
      const x = 0.055 + i * 0.058,
        y = h + 0.04 - Math.abs(i - 1.5) * 0.033,
        z = ((i % 2) - 0.5) * 0.063;
      wire(
        g,
        stem,
        [
          [x - 0.018, y + 0.06, 0],
          [x, y + 0.021, z],
          [x, y - 0.02, z],
        ],
        0.009,
      );
      lathe(
        g,
        0xf4edcd,
        x,
        y - 0.124,
        z,
        [
          [0.06, 0],
          [0.061, 0.022],
          [0.046, 0.035],
          [0.038, 0.079],
          [0.004, 0.103],
        ],
        16,
      );
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257;
        oval(
          g,
          0xf9f2dc,
          x + Math.cos(a) * 0.052,
          y - 0.124,
          z + Math.sin(a) * 0.052,
          0.018,
          0.017,
          0.013,
        );
      }
    }
  }
  return bake(g);
}
function makeCart() {
  const g = new T.Group(),
    body = 0x609188,
    trim = 0xd5b183,
    wood = 0x9f7857;
  box(g, body, 0, 0.56, 0, 2.27, 0.2, 1.48);
  box(g, trim, 0, 0.677, 0, 2.36, 0.065, 1.53);
  for (const x of [-0.89, 0.89])
    for (const z of [-0.56, 0.56]) {
      box(g, wood, x, 0.33, z, 0.095, 0.47, 0.095);
      const rim = ring(g, body, x, 0.177, z, 0.15, 0.03);
      for (let j = 0; j < 5; j++)
        box(g, trim, x, 0.177, z, 0.018, 0.28, 0.021).rotation.z =
          (j * Math.PI) / 5;
      oval(g, wood, x, 0.177, z, 0.046, 0.046, 0.042);
    }
  for (let i = 0; i < 6; i++) {
    const [x, z] = cellPoint(i),
      clay = i % 2 ? 0xbe8466 : 0xcf9572;
    lathe(
      g,
      clay,
      x,
      0.692,
      z,
      [
        [0.203, 0],
        [0.244, 0.065],
        [0.267, 0.119],
        [0.279, 0.128],
        [0.278, 0.158],
        [0.239, 0.158],
      ],
      28,
    );
    oval(g, 0x79604b, x, soilY - 0.01, z, 0.237, 0.036, 0.237);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        r = 0.19 * Math.sqrt((k + 0.5) / 9);
      oval(
        g,
        k % 2 ? 0x8f7456 : 0xa58b67,
        x + r * Math.cos(a),
        soilY + 0.021,
        z + r * Math.sin(a),
        0.013,
        0.008,
        0.015,
      );
    }
  }
  return bake(g);
}
function makeBee() {
  const body = new T.Group();
  oval(body, 0xe8b54e, 0, 0, 0, 0.073, 0.065, 0.116);
  oval(body, 0x685447, 0, 0.003, -0.023, 0.075, 0.064, 0.031);
  oval(body, 0x635341, 0, 0.016, 0.081, 0.056, 0.055, 0.051);
  for (const s of [-1, 1]) {
    oval(
      body,
      0xd8efe9,
      s * 0.063,
      0.067,
      -0.016,
      0.042,
      0.019,
      0.075,
    ).rotation.z = s * 0.38;
    oval(body, 0x493a30, s * 0.032, 0.032, 0.123, 0.013, 0.014, 0.009);
  }
  return bake(body);
}
export function makeFlowerCart(parent, { hint, refresh, tone, stamp, photo }) {
  const root = new T.Group();
  root.position.set(site[0], groundY(...site), site[1]);
  root.rotation.y = flowerYaw;
  root.name = "兔芽的小花车";
  parent.add(root);
  root.add(makeCart());
  const cursor = ring(
    root,
    finish(0xf4c967, 0.28, 0.31),
    0,
    soilY + 0.023,
    0,
    0.304,
    0.025,
    true,
  );
  const can = wateringCan();
  root.add(can);
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.018, 7, 5),
    new T.MeshBasicMaterial({ color: 0xa7e1e1 }),
    12,
  );
  drops.frustumCulled = false;
  root.add(drops);
  const visitors = new Map();
  function invite(kind) {
    if (visitors.has(kind)) return;
    const species = butterflyKinds[kind],
      b = makeButterfly(species.tint, species.id);
    b.scale.setScalar(0.34);
    b.visible = false;
    root.add(b);
    visitors.set(kind, b);
  }
  const bee = makeBee();
  root.add(bee);
  const marker = new T.Object3D(),
    templates = new Map();
  const sprout = new T.Group();
  for (const side of [-1, 1])
    leaf(
      sprout,
      0,
      0.014,
      0,
      0.186,
      0.33,
      side * 0.82,
      side < 0 ? 0xa5bd73 : 0x83a96d,
    );
  const seedling = bake(sprout);
  const plants = Array(6).fill(null),
    targets = [];
  const rayMat = new T.MeshBasicMaterial({ visible: false });
  for (let i = 0; i < 6; i++) {
    const [x, z] = cellPoint(i);
    const hit = piece(
      root,
      new T.CylinderGeometry(0.309, 0.309, 0.29, 12),
      rayMat,
      x,
      soilY + 0.058,
      z,
    );
    hit.userData.slot = i;
    hit.castShadow = false;
    targets.push(hit);
  }
  const beds = readBeds(),
    undoStack = [];
  let active = false,
    selected = 0,
    seed = 0,
    growing = null,
    t = 0;
  let blooming = [];
  function paint(i) {
    blooming = beds.flatMap((v, j) => (v >= 4 ? [j] : []));
    plants[i]?.removeFromParent();
    plants[i] = null;
    if (!beds[i]) return;
    const type = (beds[i] - 1) % 3;
    if (beds[i] >= 4 && !templates.has(type)) templates.set(type, flower(type));
    const plant = (beds[i] >= 4 ? templates.get(type) : seedling).clone();
    const [x, z] = cellPoint(i);
    plant.position.set(x, soilY + 0.023, z);
    root.add(plant);
    plants[i] = plant;
  }
  beds.forEach((_, i) => paint(i));
  function store() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(beds));
      return true;
    } catch {
      return false;
    }
  }
  function checkBloom() {
    if (new Set(beds.filter((v) => v >= 4)).size === 3) stamp("flowercart");
  }
  function actionGuide() {
    const n = beds[selected];
    if (!n) return {label: "种" + seedNames[seed], caption: "种下去", picture: "sow"};
    if (n <= 3) return {label: "给" + seedNames[n - 1] + "浇水", caption: "浇水", picture: "water"};
    if (n - 4 === seed) return {label: "选下一盆", caption: "下一盆", picture: "pot"};
    return {label: "换种" + seedNames[seed], caption: "换种花", picture: "sow"};
  }
  function announce() {
    const [x, z] = cellPoint(selected);
    cursor.position.set(x, soilY + 0.028, z);
    const n = beds[selected];
    hint(
      selected +
        1 +
        " 号花盆 · " +
        (!n
          ? "空花盆"
          : n <= 3
            ? seedNames[n - 1] + "发芽了"
            : seedNames[n - 4] + "开花了"),
    );
    refresh();
  }
  function select(i) {
    if (i !== selected) {
      selected = i;
      announce();
    }
  }
  function finishGrowth() {
    if (growing && plants[growing.i]) plants[growing.i].scale.setScalar(1);
    growing = null;
    can.visible = drops.visible = false;
  }
  function act() {
    if (!active) return;
    const old = beds[selected];
    if (old >= 4 && old - 4 === seed) {
      select((selected + 1) % 6);
      return;
    }
    finishGrowth();
    undoStack.push({ i: selected, value: old });
    if (undoStack.length > 24) undoStack.shift();
    beds[selected] = old > 0 && old <= 3 ? old + 3 : seed + 1;
    const saved = store();
    paint(selected);
    if (beds[selected] >= 4) {
      growing = { i: selected, time: 0 };
      plants[selected].scale.setScalar(0.16);
      can.visible = drops.visible = true;
      tone(659, 0, 0.32);
      tone(880, 0.13, 0.45);
      checkBloom();
    } else tone(522, 0, 0.24);
    announce();
    if (!saved) hint("花留在这里了，这次浏览器没能保存");
  }
  function undo() {
    const last = undoStack.pop();
    if (!last) return;
    finishGrowth();
    selected = last.i;
    beds[selected] = last.value;
    paint(selected);
    const saved = store();
    announce();
    if (!saved) hint("已撤一步，这次浏览器没能保存");
  }
  function update(dt) {
    t += dt;
    for (const [kind, b] of visitors) {
      const f = t * 0.61 + kind * 2.37,
        which = blooming.length
          ? blooming[(Math.floor(f / 6) + kind) % blooming.length]
          : kind + 1;
      const [x, z] = cellPoint(which);
      const flit = 0.5 + 0.5 * Math.sin(f);
      b.visible = true;
      b.userData.update(t + kind);
      b.position.set(
        x + Math.sin(f * 1.33) * (0.14 + 0.28 * flit),
        soilY + 0.95 + 0.28 * flit,
        z + 0.13 * Math.cos(f * 2.24),
      );
      b.rotation.set(0.12 * Math.cos(f), f * 0.73, 0);
    }
    if (growing) {
      growing.time += dt;
      const f = Math.min(1, growing.time / 1.25),
        [x, z] = cellPoint(growing.i);
      can.position.set(
        x - 0.49,
        soilY + 0.53 + Math.sin(f * Math.PI) * 0.08,
        z + 0.064,
      );
      can.rotation.z = -0.56 * Math.sin(Math.PI * f);
      for (let j = 0; j < drops.count; j++) {
        const phase = (f * 2.15 + j / drops.count) % 1;
        marker.position.set(
          x - 0.045 + 0.08 * Math.sin(j * 6) * phase,
          soilY + 0.67 * (1 - phase * phase),
          z + 0.045 * Math.cos(j * 3.7) * phase,
        );
        marker.scale.setScalar(Math.sin(f * Math.PI));
        marker.updateMatrix();
        drops.setMatrixAt(j, marker.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
      plants[growing.i].scale.setScalar(
        0.16 + 0.84 * T.MathUtils.smoothstep(f, 0.1, 1),
      );
      if (f >= 1) finishGrowth();
    }
    bee.visible = blooming.length > 0;
    if (bee.visible) {
      const u = t * 0.28,
        j = Math.floor(u) % blooming.length,
        blend = T.MathUtils.smoothstep(u % 1, 0.55, 1);
      const [x, z] = cellPoint(blooming[j]),
        [nx, nz] = cellPoint(blooming[(j + 1) % blooming.length]);
      bee.position.set(
        x + (nx - x) * blend + 0.14 * Math.sin(t * 3.4),
        soilY +
          0.89 +
          0.075 * Math.cos(t * 3.17) +
          0.22 * Math.sin(Math.PI * blend),
        z + (nz - z) * blend + 0.135 * Math.cos(t * 3.4),
      );
      bee.rotation.set(
        0,
        Math.atan2(
          0.14 * Math.cos(t * 3.4) + (nx - x) * blend,
          -0.135 * Math.sin(t * 3.4) + (nz - z) * blend,
        ),
        0.15 * Math.sin(t * 8),
      );
    }
  }
  function stop() {
    active = false;
    cursor.visible = bee.visible = false;
    for (const b of visitors.values()) b.visible = false;
    finishGrowth();
  }
  stop();
  return {
    invite,
    start() {
      for (const [i, k] of butterflyKinds.entries()) {
        try {
          if (
            localStorage.getItem("zoo-topia.butterfly-notes." + k.id) ===
            "complete"
          )
            invite(i);
        } catch {}
      }
      active = true;
      cursor.visible = true;
      selected = Math.max(0, beds.indexOf(0));
      announce();
      checkBloom();
    },
    stop,
    update,
    act,
    undo,
    actionGuide,
    choose(i) {
      seed = i;
      announce();
    },
    get seed() {
      return seed;
    },
    get canUndo() {
      return undoStack.length > 0;
    },
    get hasFlowers() {
      return beds.some((v) => v >= 4);
    },
    snap() {
      if (blooming.length) {
        finishGrowth();
        photo("flowercart");
      }
    },
    key(k) {
      if (k === "e" || k === " ") {
        act();
        return;
      }
      if (k === "z") {
        undo();
        return;
      }
      const col = selected % 3,
        row = Math.floor(selected / 3);
      if (k === "arrowright" || k === "arrowleft")
        select(
          row * 3 +
            T.MathUtils.clamp(col + (k === "arrowright" ? 1 : -1), 0, 2),
        );
      if (k === "arrowdown" || k === "arrowup")
        select(
          T.MathUtils.clamp(row + (k === "arrowdown" ? 1 : -1), 0, 1) * 3 + col,
        );
    },
    hit(ray) {
      const h = ray.intersectObjects(targets, false)[0];
      if (h) select(h.object.userData.slot);
    },
    camera(pos, aim, aspect) {
      const w = 1.1 * Math.max(1, 0.91 / aspect);
      aim.copy(root.position);
      aim.y += 1.16;
      pos.copy(root.position);
      pos.x += Math.sin(flowerYaw) * 2.24 * w;
      pos.z += Math.cos(flowerYaw) * 2.24 * w;
      pos.y += 0.99 + 2.25 * w;
    },
    read() {
      return {
        beds: [...beds],
        selected,
        seed,
        growing: growing?.i ?? null,
        visitors: [...visitors.keys()].map((i) => butterflyKinds[i].id),
      };
    },
  };
}
