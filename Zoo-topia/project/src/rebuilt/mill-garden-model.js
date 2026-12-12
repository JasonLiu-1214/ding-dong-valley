import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { gardenTexture } from "./garden-terrain.js";
import { seeded } from "./sculpt.js";
import { sawnWood, grove, bedTag, ripplingWater } from "./mill-finishes.js";
import { beds, elevation, mask } from "./mill-water.js";

const timber = sawnWood(0xbd9571),
  edge = sawnWood(0xe6bf8c),
  green = 0x426f60,
  brass = finish(0xb39454, 0.51, 0.38);
const ripples = ripplingWater(),
  water = ripples.material;
const step = 1.48,
  quarter = Math.PI / 2;
export function center(i) {
  return [
    ((i % 4) - 1.5) * step,
    0.8 + elevation(i),
    (Math.floor(i / 4) - 1) * step,
  ];
}
function wildflower(kind) {
  const g = new T.Group(),
    color = [0xfff3db, 0xffac35, 0x8e83ce][kind];
  wire(
    g,
    green,
    [
      [0, 0, 0],
      [0.028, 0.24, 0],
      [-0.034, 0.51, 0.018],
      [0.045, 0.72, -0.012],
    ],
    0.017,
  );
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    oval(
      g,
      i % 2 ? 0x569160 : 0x75a365,
      s * 0.066,
      0.16 + i * 0.09,
      0.008,
      0.043,
      0.16,
      0.028,
    ).rotation.z = -s * 0.64;
  }
  if (kind === 1) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      oval(
        g,
        color,
        0.045 + Math.sin(a) * 0.084,
        0.72 + Math.cos(a) * 0.084,
        -0.003,
        0.031,
        0.091,
        0.034,
      ).rotation.z = -a;
    }
    oval(g, 0x9a642b, 0.045, 0.72, 0.009, 0.059, 0.057, 0.046);
  } else
    for (let i = 0; i < (kind ? 3 : 4); i++) {
      const s = i % 2 ? 1 : -1,
        x = s * (0.12 + i * 0.013),
        h = 0.51 + i * 0.082;
      wire(
        g,
        green,
        [
          [0, h - 0.073, 0],
          [x * 0.65, h + 0.044, 0],
          [x, h, 0.01],
        ],
        0.009,
      );
      lathe(
        g,
        color,
        x,
        h - 0.12,
        0.01,
        [
          [0.084, 0],
          [0.061, 0.06],
          [0.048, 0.098],
          [0.016, 0.12],
        ],
        12,
      );
      for (let j = 0; j < 6; j++)
        oval(
          g,
          color,
          x + Math.cos((j * Math.PI) / 3) * 0.068,
          h - 0.12,
          0.01 + Math.sin((j * Math.PI) / 3) * 0.068,
          0.022,
          0.034,
          0.021,
        );
    }
  return bake(g);
}
function buildWheel(scene, frame) {
  const cx = -4.56,
    cy = 1.42,
    cz = 0.05;
  for (const z of [-0.48, 0.49]) {
    for (const s of [-1, 1])
      box(
        frame,
        green,
        cx + s * 0.36,
        0.74,
        cz + z,
        0.16,
        1.65,
        0.17,
      ).rotation.z = s * 0.4;
    box(frame, edge, cx, 1.43, cz + z, 0.6, 0.16, 0.22);
    ring(frame, brass, cx, cy, cz + z + 0.13, 0.116, 0.032);
  }
  const wheel = new T.Group(),
    timbers = new T.Group(),
    fills = [];
  for (const z of [-0.25, 0.25]) {
    ring(timbers, timber, 0, 0, z, 1.0, 0.087);
    ring(timbers, brass, 0, 0, z, 1.035, 0.026);
    for (let i = 0; i < 8; i++)
      box(timbers, edge, 0, 0, z, 0.083, 1.92, 0.093).rotation.z =
        (i * Math.PI) / 8;
  }
  for (let i = 0; i < 16; i++) {
    const holder = new T.Group();
    holder.rotation.z = (-i * Math.PI) / 8;
    timbers.add(holder);
    box(holder, timber, 0, 0.99, 0, 0.28, 0.042, 0.5);
    box(holder, edge, -0.125, 1.055, 0, 0.031, 0.17, 0.49);
    for (const z of [-0.229, 0.229])
      box(holder, edge, 0, 1.042, z, 0.262, 0.098, 0.045);
    const pivot = new T.Group();
    pivot.rotation.z = holder.rotation.z;
    wheel.add(pivot);
    fills.push(box(pivot, water, 0, 1.044, 0, 0.194, 0.016, 0.405));
  }
  const hub = lathe(
    timbers,
    brass,
    0,
    0,
    0,
    [
      [0.12, -0.71],
      [0.15, -0.67],
      [0.15, 0.67],
      [0.12, 0.71],
    ],
    24,
  );
  hub.rotation.x = quarter;
  wheel.add(bake(timbers));
  wheel.position.set(cx, cy, cz);
  scene.add(wheel);
  // Upper millrace projects beyond the stone tower directly over the buckets.
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++)
      box(
        frame,
        i % 2 ? 0xa6a089 : 0x999980,
        cx + 1.15 * j - 0.7,
        0.33 + i * 0.49,
        -1.73,
        0.98,
        0.47,
        1.04,
      );
  box(frame, timber, cx + 0.49, 2.82, -1.05, 0.5, 0.1, 1.99);
  for (const x of [-0.25, 0.25])
    box(frame, edge, cx + 0.49 + x, 2.92, -1.05, 0.068, 0.24, 2.02);
  const feeder = box(scene, water, cx + 0.49, 2.891, -1.07, 0.39, 0.025, 2);
  const jet = box(scene, water, cx + 0.49, 2.625, -0.011, 0.36, 0.5, 0.066);
  // An enclosed catch basin and sloping discharge are visible beneath the millrace.
  box(frame, green, cx, 0.2, cz, 2.29, 0.12, 0.82);
  for (const z of [-0.41, 0.41])
    box(frame, timber, cx, 0.31, cz + z, 2.31, 0.25, 0.09);
  wire(
    frame,
    green,
    [
      [cx + 0.7, 0.36, 0.0],
      [cx + 1.06, 0.45, 0.0],
      [cx + 1.16, 1.36, 0],
      [cx + 1.42, 1.4, 0],
      [cx + 1.58, 1.31, 0],
    ],
    0.102,
  );
  const piston = lathe(
    scene,
    brass,
    cx + 0.95,
    0.0,
    cz + 0.61,
    [
      [0.052, 0],
      [0.052, 0.54],
    ],
    12,
  );
  lathe(
    frame,
    green,
    cx + 0.95,
    0.39,
    cz + 0.61,
    [
      [0.112, 0],
      [0.112, 0.3],
      [0.14, 0.31],
      [0.14, 0.38],
    ],
    16,
  );
  wire(
    frame,
    green,
    [
      [cx + 0.95, 0.48, cz + 0.61],
      [cx + 1.16, 0.48, 0.42],
      [cx + 1.16, 0.54, 0],
    ],
    0.084,
  );
  const crank = new T.Group();
  box(crank, green, 0.13, 0, 0, 0.39, 0.075, 0.06);
  oval(crank, brass, 0.26, 0, 0.04, 0.07, 0.07, 0.055);
  crank.position.set(cx, cy, cz + 0.64);
  scene.add(crank);
  const rod = box(scene, edge, 0, 0, cz + 0.67, 1, 0.065, 0.049);
  const tail = box(scene, water, -2.99, 1.304, 0, 0.14, 0.1, 0.125);
  return {
    update(m) {
      wheel.rotation.z = crank.rotation.z = -m.angle;
      const pinX = cx + 0.26 * Math.cos(m.angle),
        pinY = cy - 0.26 * Math.sin(m.angle),
        axisX = cx + 0.95,
        dy = Math.sqrt(1.32 ** 2 - (axisX - pinX) ** 2),
        endY = pinY - dy;
      piston.position.y = endY - 0.47;
      rod.position.x = (pinX + axisX) * 0.5;
      rod.position.y = (pinY + endY) * 0.5;
      rod.scale.x = 1.32;
      rod.rotation.z = Math.atan2(-dy, axisX - pinX);
      for (let i = 0; i < 16; i++) {
        fills[i].visible = m.bucket[i] > 0.012;
        fills[i].position.y = 1.02 + 0.15 * m.bucket[i];
      }
      jet.visible = feeder.visible = m.gate > 0;
      jet.scale.x = m.gate === 2 ? 0.38 : 0.24;
      tail.visible = m.tail > 0.02;
    },
  };
}
function landscaping(scene, frame) {
  const rng = seeded(518);
  const floor = piece(
    frame,
    new T.PlaneGeometry(115, 100),
    new T.MeshLambertMaterial({
      map: gardenTexture("meadow-floor", 22, 18),
      color: 0xd4dbb1,
    }),
    0,
    -0.038,
    0,
  );
  floor.rotation.x = -quarter;
  grove(scene, frame, rng);
  const rock = new T.IcosahedronGeometry(1, 1),
    stones = new T.MeshStandardMaterial({
      map: gardenTexture("stone"),
      color: 0xc6c1ab,
      roughness: 0.92,
    });
  for (let i = 0; i < 52; i++) {
    const x = (rng() - 0.5) * 20,
      z = (rng() - 0.5) * 13;
    if (Math.abs(x) < 5.5 && Math.abs(z) < 2.53) continue;
    const s = 0.12 + rng() * 0.39,
      m = piece(frame, rock, stones, x, 0, z);
    m.scale.set(1.65 * s, 0.63 * s, s);
    m.rotation.y = rng() * 6;
  }
  for (let i = 0; i < 18; i++) {
    const x = -7 + i * 0.77;
    box(frame, 0xa28766, x, 0.54, -3.62, 0.115, 1.05, 0.14);
  }
  for (const h of [0.36, 0.76])
    box(frame, edge, -0.45, h, -3.62, 13.2, 0.095, 0.08);
  // A gravel bed makes the turquoise water readable through every turn of the flume.
  const gravel = new T.MeshStandardMaterial({
    map: gardenTexture("stone", 5, 3),
    color: 0xc4b8a0,
    roughness: 0.93,
  });
  box(frame, gravel, 0, 0.019, 0, 6.57, 0.096, 4.55);
}
export function makeMillGardenModel() {
  const scene = new T.Scene(),
    frame = new T.Group(),
    tiles = [],
    flowers = [],
    bedStreams = [];
  scene.background = new T.Color(0xd9dfcc);
  scene.fog = new T.FogExp2(0xd8dfcc, 0.019);
  scene.add(new T.HemisphereLight(0xfff2dc, 0xa2aa8b, 1.85));
  const sun = new T.DirectionalLight(0xffe7be, 2.55);
  sun.position.set(-4, 7, 5);
  scene.add(sun);
  const fill = new T.DirectionalLight(0xd5eef5, 0.82);
  fill.position.set(3, 3, -4);
  scene.add(fill);
  landscaping(scene, frame);
  const wheel = buildWheel(scene, frame);
  const template = new T.Group();
  box(template, timber, 0, 0, -0.49, 0.426, 0.07, 0.52);
  for (const s of [-1, 1]) {
    box(template, edge, s * 0.203, 0.05, -0.48, 0.056, 0.138, 0.55);
    box(template, brass, s * 0.204, 0.119, -0.615, 0.06, 0.014, 0.041);
  }
  const armTemplate = bake(template),
    hitMat = new T.MeshBasicMaterial({ visible: false }),
    disk = new T.CylinderGeometry(0.53, 0.53, 0.1, 16);
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = center(i),
      post = y - 0.09;
    box(frame, green, x, post * 0.5, z, 0.25, post, 0.24);
    box(frame, edge, x, y - 0.12, z, 0.64, 0.13, 0.64);
    lathe(
      frame,
      timber,
      x,
      y - 0.09,
      z,
      [
        [0, 0],
        [0.335, 0],
        [0.37, 0.074],
        [0.356, 0.108],
        [0, 0.108],
      ],
      16,
    );
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) * quarter;
      oval(
        frame,
        brass,
        x + 0.338 * Math.sin(a),
        y + 0.08,
        z + 0.338 * Math.cos(a),
        0.053,
        0.047,
        0.053,
      );
    }
    const tile = new T.Group();
    tile.position.set(x, y, z);
    scene.add(tile);
    const pool = lathe(
      tile,
      water,
      0,
      0.027,
      0,
      [
        [0, 0],
        [0.304, 0],
        [0.304, 0.016],
        [0, 0.016],
      ],
      24,
    );
    const arms = [],
      cuts = [],
      spills = [],
      glints = [];
    for (let k = 0; k < 4; k++) {
      const a = new T.Group();
      a.rotation.y = -k * quarter;
      tile.add(a);
      arms.push(a);
      const nc = (i % 4) + [0, 1, 0, -1][k],
        nr = Math.floor(i / 4) + [-1, 0, 1, 0][k];
      if (nc >= 0 && nc < 4 && nr >= 0 && nr < 3)
        a.rotateX(Math.atan((elevation(nr * 4 + nc) - elevation(i)) / step));
      a.add(armTemplate.clone());
      cuts.push(box(a, water, 0, 0.047, -0.49, 0.325, 0.016, 0.54));
      glints.push(box(a, 0xb4e2cd, 0, 0.064, -0.48, 0.115, 0.006, 0.027));
      spills.push(box(a, water, 0, -y * 0.45, -0.745, 0.15, y * 0.9, 0.047));
    }
    const hit = piece(scene, disk, hitMat, x, y + 0.07, z);
    hit.userData.tile = i;
    tiles.push({ pool, arms, cuts, glints, spills, hit });
  }
  for (let r = 0; r < 3; r++) {
    const x = 3.73,
      z = (r - 1) * step;
    box(frame, timber, x, 0.23, z, 1.18, 0.41, 0.99);
    box(frame, 0x755d49, x, 0.449, z, 1.09, 0.054, 0.9);
    for (const offset of [-0.5, 0.5])
      box(frame, edge, x, 0.477, z + offset, 1.26, 0.1, 0.083);
    for (const offset of [-0.6, 0.6])
      box(frame, edge, x + offset, 0.477, z, 0.08, 0.1, 1.04);
    const cluster = new T.Group(),
      plant = wildflower(r);
    for (let n = 0; n < 7; n++) {
      const b = plant.clone(),
        a = n * 2.4,
        dist = 0.115 * Math.sqrt(n);
      b.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
      b.rotation.y = 0.36 * Math.sin(a);
      b.scale.setScalar(0.85 + 0.1 * Math.cos(a));
      cluster.add(b);
    }
    const model = bake(cluster);
    model.position.set(x, 0.46, z);
    flowers.push(model);
    scene.add(model);
    bedTag(frame, beds[r], x + 0.46, z + 0.46);
    const stream = new T.Group();
    box(stream, water, 3.04, 0.78, z, 0.66, 0.025, 0.29);
    box(stream, water, 3.351, 0.64, z, 0.056, 0.27, 0.22);
    scene.add(stream);
    bedStreams.push(stream);
    box(frame, timber, 3.02, 0.74, z, 0.65, 0.06, 0.39);
    for (const s of [-1, 1])
      box(frame, edge, 3.02, 0.79, z + s * 0.193, 0.65, 0.11, 0.046);
  }
  scene.add(bake(frame));
  const mark = ring(scene, 0xc48c3e, 0, 0, 0, 0.439, 0.027, true),
    targets = tiles.map((t) => t.hit);
  function update(m, selection, time) {
    ripples.time.value = time;
    wheel.update(m);
    for (let r = 0; r < 3; r++) {
      const f = flowers[r],
        p = m.sprouts[r];
      bedStreams[r].visible = m.wet[r] > 0.022;
      f.scale.set(0.35 + 0.65 * p, 0.13 + 0.87 * p, 0.35 + 0.65 * p);
      f.rotation.z = 0.032 * Math.sin(time * 1.6 + r) * p;
    }
    for (let i = 0; i < 12; i++) {
      const t = tiles[i],
        open = mask(m.pieces[i]);
      t.pool.visible = m.water[i] > 0.006;
      for (let k = 0; k < 4; k++) {
        const isOpen = !!(open & (1 << k));
        t.arms[k].visible = isOpen;
        if (!isOpen) continue;
        const c = (i % 4) + [0, 1, 0, -1][k],
          r = Math.floor(i / 4) + [-1, 0, 1, 0][k],
          j = c >= 0 && c < 4 && r >= 0 && r < 3 ? r * 4 + c : -1;
        const connected = j >= 0 && !!(mask(m.pieces[j]) & (1 << (k + 2) % 4)),
          out = m.outlets[i * 4 + k],
          inflow = connected ? m.outlets[j * 4 + ((k + 2) % 4)] : 0;
        const active =
          Math.max(out, inflow) > 0.018 ||
          (i === 4 && k === 3 && m.tail > 0.025);
        t.cuts[k].visible = active;
        t.glints[k].visible = active;
        t.glints[k].position.z =
          -0.22 -
          0.49 *
            T.MathUtils.euclideanModulo(
              time *
                (0.56 + Math.max(out, inflow) * 0.35) *
                (inflow > out ? -1 : 1) +
                i +
                0.5,
              1,
            );
        t.spills[k].visible =
          out > 0.025 && !connected && !(i % 4 === 3 && k === 1);
        t.spills[k].scale.x = Math.min(0.25, 0.04 + out * 0.36);
      }
    }
    const [x, y, z] = center(selection);
    mark.position.set(x, y + 0.136, z);
  }
  return { scene, targets, update };
}
