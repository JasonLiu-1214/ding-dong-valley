import * as T from "three";
import { bake, finish, oval, wire, lathe, ring, piece, v } from "./craft.js";

const cream = 0xffe8b5,
  teal = 0x42857f,
  rose = 0xd67e78,
  gold = 0xe6b95d;
const lanes = [
  [-0.74, 4.73],
  [0.7, 3.45],
  [0.21, 5.78],
];
const bells = ["桃花铃", "金穗铃", "青叶铃"];
const clamp = T.MathUtils.clamp;

function silkWing() {
  const frame = new T.Group();
  const p = [
    [0, 0.93, 0.02],
    [-0.84, 0.19, -0.07],
    [0, -0.92, -0.04],
    [0.84, 0.19, -0.07],
  ];
  const vertices = [],
    colors = [],
    c = new T.Color();
  for (let i = 0; i < 4; i++) {
    const a = v(...p[i]),
      b = v(...p[(i + 1) % 4]);
    const add = (u, w) => {
      const point = a.clone().multiplyScalar(u).addScaledVector(b, w);
      point.z +=
        0.19 * (1 - u - w) +
        0.09 * Math.sin(Math.PI * u) * Math.sin(Math.PI * w);
      vertices.push(...point.toArray());
      c.setHex([teal, gold, rose, cream][i]).multiplyScalar(
        0.92 + 0.08 * Math.cos((u - w) * Math.PI * 3),
      );
      colors.push(c.r, c.g, c.b);
    };
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 5 - row; col++) {
        add(row / 5, col / 5);
        add((row + 1) / 5, col / 5);
        add(row / 5, (col + 1) / 5);
        if (col < 4 - row) {
          add((row + 1) / 5, col / 5);
          add((row + 1) / 5, (col + 1) / 5);
          add(row / 5, (col + 1) / 5);
        }
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
  });

  const bamboo = finish(0xac8352);
  wire(
    frame,
    bamboo,
    [
      [0, 0.94, 0.045],
      [0, 0.06, 0.22],
      [0, -0.95, 0],
    ],
    0.017,
  );
  wire(
    frame,
    bamboo,
    [
      [-0.84, 0.19, -0.045],
      [0, 0.21, 0.22],
      [0.84, 0.19, -0.045],
    ],
    0.018,
  );
  for (let i = 0; i < 4; i++) wire(frame, cream, [p[i], p[(i + 1) % 4]], 0.014);
  for (const x of [-0.27, 0.27]) {
    oval(frame, cream, x, 0.17, 0.14, 0.105, 0.112, 0.027);
    oval(frame, teal, x, 0.17, 0.164, 0.058, 0.061, 0.015);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const feather = oval(
        frame,
        cream,
        side * (0.15 + i * 0.12),
        -0.28 + i * 0.12,
        0.17 - i * 0.018,
        0.036,
        0.1,
        0.013,
      );
      feather.rotation.z = -side * 0.46;
    }
  }
  const bird = bake(frame);
  // The batched bamboo uses flat finishes. Keep the sail's vertex-dyed panels.
  piece(bird, geo, cloth);
  return bird;
}

function chime(color, index) {
  const root = new T.Group();
  ring(root, finish(color, 0.15), 0, 0, 0, 0.51, 0.051);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    oval(
      root,
      color,
      0.47 * Math.cos(a),
      0.47 * Math.sin(a),
      0.022,
      0.1,
      0.13,
      0.05,
    ).rotation.z = a;
  }
  lathe(
    root,
    gold,
    0,
    -0.66,
    0,
    [
      [0.12, 0],
      [0.09, 0.04],
      [0.07, 0.15],
      [0.025, 0.18],
    ],
    18,
  );
  oval(root, rose, 0, -0.67, 0, 0.044, 0.044, 0.044);
  wire(
    root,
    cream,
    [
      [0, -0.51, 0],
      [0.013, -0.55, 0],
      [0, -0.61, 0],
    ],
    0.014,
  );
  // A different paper streamer's length accompanies each chime's pitch.
  const ribbon = piece(
    root,
    new T.PlaneGeometry(0.065, 0.2 + 0.035 * index),
    finish(color),
    0,
    -0.79,
    0,
  );
  ribbon.rotation.z = 0.11;
  return bake(root);
}

function dynamicTrail(count, material, ribbon) {
  const geo = new T.BufferGeometry();
  const positions = new T.BufferAttribute(
    new Float32Array(count * (ribbon ? 2 : 1) * 3),
    3,
  );
  positions.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", positions);
  if (ribbon) {
    const indices = [];
    for (let i = 0; i < count - 1; i++) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    geo.setIndex(indices);
  }
  const node = ribbon ? new T.Mesh(geo, material) : new T.Line(geo, material);
  node.frustumCulled = false;
  return { node, positions, count };
}

export function makeKiteMeadow(parent, avatar, onBell) {
  const root = new T.Group();
  parent.add(root);
  root.visible = false;
  const kite = silkWing();
  root.add(kite);
  const hoops = [rose, gold, teal].map((color, i) => chime(color, i));
  root.add(...hoops);
  const string = dynamicTrail(
    19,
    new T.LineBasicMaterial({ color: 0xf6e6b3 }),
    false,
  );
  const tail = dynamicTrail(
    19,
    new T.MeshBasicMaterial({ color: rose, side: T.DoubleSide }),
    true,
  );
  root.add(string.node, tail.node);
  root.rotation.y = 2.28;
  let horizontal = 0,
    vertical = 3.8,
    goalX = 0,
    goalY = 3.8,
    range = 3,
    time = 0,
    bank = 0;
  const chimed = new Set();
  const scratch = v(),
    plane = new T.Plane(),
    normal = v(),
    hit = v();
  function layout(aspect) {
    range = clamp(aspect * 2.86, 1.03, 3.85);
    hoops.forEach((h, i) =>
      h.position.set(lanes[i][0] * range, lanes[i][1], -6),
    );
  }
  function updateTrail() {
    for (let i = 0; i < string.count; i++) {
      const f = i / (string.count - 1),
        curve = Math.sin(Math.PI * f);
      string.positions.setXYZ(
        i,
        0.22 * (1 - f) +
          kite.position.x * f +
          0.075 * curve * Math.sin(time * 2 + f * 3),
        1.0 * (1 - f) + kite.position.y * f - 0.44 * curve,
        -0.12 * (1 - f) - 6 * f,
      );
    }
    string.positions.needsUpdate = true;
    for (let i = 0; i < tail.count; i++) {
      const f = i / (tail.count - 1);
      const x =
        kite.position.x +
        Math.sin(kite.rotation.z) * 0.87 +
        f * (0.21 * Math.sin(time * 2.6 - f * 6) - 0.42 * bank);
      const y = kite.position.y - 0.87 * Math.cos(kite.rotation.z) - f * 1.15;
      const z = -6 + 0.14 * Math.sin(f * 5 - time) * f;
      const width = 0.051 * (1 - f * 0.67);
      tail.positions.setXYZ(i * 2, x - width, y, z);
      tail.positions.setXYZ(i * 2 + 1, x + width, y, z + 0.018);
    }
    tail.positions.needsUpdate = true;
  }
  return {
    start(aspect) {
      root.position.copy(avatar.position);
      root.visible = true;
      root.updateMatrixWorld(true);
      avatar.rotation.y = root.rotation.y + Math.PI;
      layout(aspect);
      time = 0;
      horizontal = goalX = 0;
      vertical = goalY = 3.8;
      bank = 0;
      chimed.clear();
      hoops.forEach((h) => {
        h.visible = true;
        h.scale.setScalar(1);
      });
      kite.position.set(0, vertical, -6);
      kite.rotation.set(0, 0, 0);
      updateTrail();
      normal.set(0, 0, 1).applyQuaternion(root.quaternion);
      plane.setFromNormalAndCoplanarPoint(
        normal,
        root.localToWorld(scratch.set(0, 0, -6)),
      );
    },
    stop() {
      root.visible = false;
    },
    aim(ray) {
      if (!ray.intersectPlane(plane, hit)) return;
      root.worldToLocal(hit);
      goalX = clamp(hit.x / range, -1, 1);
      goalY = clamp(hit.y, 2.5, 6.25);
    },
    update(dt, input, aspect) {
      time += dt;
      layout(aspect);
      goalX = clamp(goalX + input.x * dt * 1.13, -1, 1);
      goalY = clamp(goalY + input.y * dt * 2.6, 2.5, 6.25);
      const prev = horizontal;
      horizontal = T.MathUtils.damp(horizontal, goalX, 5.5, dt);
      vertical = T.MathUtils.damp(vertical, goalY, 4.3, dt);
      bank = T.MathUtils.damp(
        bank,
        clamp((horizontal - prev) / dt, -1, 1),
        6,
        dt,
      );
      kite.position.set(
        horizontal * range + 0.055 * Math.sin(time * 1.75),
        vertical + 0.075 * Math.sin(time * 1.9),
        -6,
      );
      kite.rotation.set(
        0.075 * Math.cos(time * 1.52),
        bank * 0.2,
        0.07 * Math.sin(time * 1.6) - bank * 0.34,
      );
      updateTrail();
      hoops.forEach((h, i) => {
        h.rotation.z = 0.065 * Math.sin(time * 1.5 + i);
        if (chimed.has(i)) return;
        if (
          Math.hypot(
            kite.position.x - h.position.x,
            kite.position.y - h.position.y,
          ) > 0.5
        )
          return;
        chimed.add(i);
        h.visible = false;
        onBell(i, chimed.size, h.getWorldPosition(scratch), bells[i]);
      });
    },
    camera(pos, aim, aspect) {
      const distance = Math.max(10.5, 5 / aspect);
      root.localToWorld(aim.set(0, 3.8, -6));
      root.localToWorld(pos.set(0, 3.2, -6 + distance));
    },
    read(camera) {
      return {
        caught: chimed.size,
        x: horizontal,
        y: vertical,
        targets: hoops.map((h, i) => {
          h.getWorldPosition(scratch).project(camera);
          return {
            name: bells[i],
            caught: chimed.has(i),
            screen: [
              (scratch.x * 0.5 + 0.5) * innerWidth,
              (0.5 - scratch.y * 0.5) * innerHeight,
            ],
          };
        }),
      };
    },
  };
}
