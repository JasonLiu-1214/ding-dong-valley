import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bake, box, finish, lathe, oval, piece, wire } from "./craft.js";

import {
  cols,
  rows,
  entryRow,
  exitRow,
  saveKey,
  solution,
  ports,
  dir,
  labels,
  xAt,
  zAt,
  readTrack,
  sample,
  trace,
} from "./rail-layout.js";
function round(g, color, x, y, z, w, h, d, r = 0.055) {
  return piece(g, new RoundedBoxGeometry(w, h, d, 3, r), color, x, y, z);
}
const maple = finish(0xecc185).clone();
maple.onBeforeCompile = (shader) => {
  shader.vertexShader =
    "varying vec2 grain;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ngrain=uv;",
    );
  shader.fragmentShader =
    "varying vec2 grain;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
    float band=grain.y*36.+1.8*sin(grain.x*2.8+grain.y*3.5);
    diffuseColor.rgb*=.96+.035*sin(band)+.025*sin(band*2.35+grain.x*7.);`,
    );
};
function trackModel(code) {
  const g = new T.Group(),
    edges = ports[code],
    nodes = [];
  for (let i = 0; i <= 20; i++) {
    const [x, z] = sample(edges[0], edges[1], i / 20);
    nodes.push(new T.Vector3(x, 0.045, z));
  }
  // Molded maple bed with two recessed wheel grooves.
  function ribbon(width, height, color, offset = 0) {
    const vertices = [],
      uvs = [],
      indices = [];
    nodes.forEach((p, i) => {
      const tangent = nodes[Math.min(i + 1, 20)]
        .clone()
        .sub(nodes[Math.max(i - 1, 0)])
        .normalize();
      for (const q of [-1, 1]) {
        uvs.push(i / 20, (q + 1) / 2);
        const lateral = offset + (q * width) / 2;
        vertices.push(
          p.x - tangent.z * lateral,
          height,
          p.z + tangent.x * lateral,
        );
      }
      if (i) {
        const j = 2 * i;
        indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = color === 0xecc185 ? maple : finish(color);
    piece(g, geo, mat);
  }
  ribbon(0.42, 0.067, 0xa97542);
  ribbon(0.386, 0.076, 0xecc185);
  for (const offset of [-0.106, 0.106]) {
    ribbon(0.044, 0.078, 0x795b43, offset);
    ribbon(0.013, 0.079, 0xc99d64, offset - 0.012);
  }
  return bake(g);
}
function fir(g, x, z, h) {
  lathe(
    g,
    0x977751,
    x,
    0.034,
    z,
    [
      [0.055, 0],
      [0.046, h * 0.45],
    ],
    8,
  );
  for (const [y, r] of [
    [0.21, 0.3],
    [0.43, 0.245],
    [0.63, 0.18],
  ])
    lathe(
      g,
      y === 0.43 ? 0x5e9b84 : 0x457d6c,
      x,
      h * y,
      z,
      [
        [r * h, 0],
        [0.012, h * (1 - y)],
      ],
      10,
    );
}
function workshop() {
  const sc = new T.Scene();
  sc.background = new T.Color(0xa4beb4);

  sc.add(new T.HemisphereLight(0xfff1d8, 0x9eb8ad, 2.1));
  const sun = new T.DirectionalLight(0xffe8bb, 2.6);
  sun.position.set(-4, 8, 5);
  sc.add(sun);
  const g = new T.Group();
  round(g, 0xceb799, 0, -0.54, 0, 200, 0.6, 170, 0.1);
  round(g, 0x936849, 0, -0.19, 0, 7.06, 0.31, 4.95, 0.16);
  round(g, 0xd0a472, 0, -0.085, 0, 7.03, 0.16, 4.94, 0.1);
  round(g, 0x83aa88, 0, -0.015, 0, 6.84, 0.09, 4.76, 0.08);
  for (let i = 0; i < 12; i++) {
    const c = i % cols,
      r = Math.floor(i / cols);
    round(
      g,
      (c + r) % 2 ? 0xb6c89b : 0xaabf95,
      xAt(c),
      0.02,
      zAt(r),
      0.98,
      0.053,
      0.98,
      0.045,
    );
    for (const j of [-1, 1])
      oval(
        g,
        0x899b78,
        xAt(c) + j * 0.4,
        0.054,
        zAt(r) + 0.4,
        0.018,
        0.008,
        0.018,
      );
  }
  // The depot and orchard platforms sit alongside the rails.
  for (const [x, z, roof] of [
    [xAt(-1), zAt(entryRow), 0xa85148],
    [xAt(cols), zAt(exitRow), 0x497d81],
  ]) {
    const side = x < 0 ? -1 : 1;
    round(g, 0xe1bd86, x, 0.075, z - 0.43, 0.91, 0.1, 0.52);
    for (const dx of [-0.33, 0.33])
      box(g, 0xae8052, x + dx, 0.32, z - 0.56, 0.065, 0.5, 0.065);
    round(g, roof, x, 0.61, z - 0.52, 0.98, 0.13, 0.49);
    round(g, 0xf3dbab, x, 0.45, z - 0.51, 0.66, 0.1, 0.07, 0.024);
    round(g, roof, x + side * 0.53, 0.17, z, 0.085, 0.26, 0.42, 0.02);
    g.add(trackModel(1));
    g.children.at(-1).position.set(x, 0, z);
  }
  for (const [x, z, h] of [
    [-2.8, -1.3, 0.7],
    [-2.42, -1.62, 0.88],
    [-1.98, -1.86, 0.62],
    [-2.95, -0.79, 0.61],
    [2.7, -1.56, 0.84],
    [2.99, -1.18, 0.65],
    [-0.43, -1.91, 0.54],
  ])
    fir(g, x, z, h);
  for (const [x, z, h] of [
    [2.61, 1.36, 0.62],
    [2.98, 0.98, 0.53],
    [1.96, 1.81, 0.58],
  ]) {
    lathe(
      g,
      0x916b4c,
      x,
      0.04,
      z,
      [
        [0.054, 0],
        [0.047, h * 0.6],
      ],
      9,
    );
    oval(g, 0x76975b, x, h * 0.78, z, h * 0.37, h * 0.38, h * 0.34);
    for (const [dx, dy, dz] of [
      [-0.14, 0.02, 0.1],
      [0.11, 0.06, 0.13],
      [0, 0.15, -0.12],
    ])
      oval(g, 0xd48558, x + dx, h * 0.78 + dy, z + dz, 0.052, 0.054, 0.048);
  }
  sc.add(bake(g));
  return sc;
}
function makeEngine() {
  const g = new T.Group(),
    green = finish(0x2b7773, 0.12, 0.37),
    red = finish(0xb55746, 0.12, 0.41),
    brass = finish(0xd8ac64, 0.4, 0.34);
  round(g, red, 0, 0.145, 0, 0.55, 0.1, 0.25, 0.037);
  lathe(
    g,
    green,
    0.06,
    0.25,
    0,
    [
      [0.103, -0.15],
      [0.112, -0.13],
      [0.112, 0.16],
      [0.09, 0.18],
    ],
    18,
  ).rotation.z = -Math.PI / 2;
  round(g, green, -0.147, 0.28, 0, 0.19, 0.25, 0.23, 0.028);
  for (const side of [-1, 1])
    box(g, 0xf3cf8e, -0.145, 0.33, side * 0.121, 0.105, 0.083, 0.013);
  round(g, red, -0.147, 0.425, 0, 0.265, 0.056, 0.32, 0.023);
  lathe(
    g,
    brass,
    0.14,
    0.33,
    0,
    [
      [0.032, 0],
      [0.038, 0.08],
      [0.057, 0.1],
      [0.052, 0.125],
    ],
    12,
  );
  oval(g, 0xffe4a6, 0.247, 0.263, 0, 0.025, 0.045, 0.046);
  for (const side of [-1, 1])
    for (const x of [-0.17, 0, 0.17]) {
      const w = lathe(
        g,
        0x413e37,
        x,
        0.115,
        side * 0.13,
        [
          [0.065, -0.02],
          [0.072, -0.017],
          [0.072, 0.017],
          [0.065, 0.02],
        ],
        16,
      );
      w.rotation.x = Math.PI / 2;
      oval(g, brass, x, 0.116, side * 0.157, 0.024, 0.024, 0.009);
    }
  return bake(g);
}
function fruitWagon() {
  const g = new T.Group();
  round(g, 0x9c6240, 0, 0.17, 0, 0.37, 0.1, 0.23, 0.025);
  for (const side of [-1, 1]) {
    round(g, 0xd2a669, 0, 0.24, side * 0.117, 0.39, 0.11, 0.032, 0.015);
    round(g, 0xb98c58, side * 0.175, 0.24, 0, 0.029, 0.11, 0.23, 0.012);
    for (const x of [-0.11, 0.11]) {
      const wheel = lathe(
        g,
        0x45443a,
        x,
        0.116,
        side * 0.128,
        [
          [0.057, -0.014],
          [0.064, -0.01],
          [0.064, 0.01],
          [0.057, 0.014],
        ],
        14,
      );
      wheel.rotation.x = Math.PI / 2;
    }
  }
  for (const [x, y, z] of [
    [-0.1, 0.29, -0.05],
    [0.02, 0.29, -0.04],
    [0.1, 0.29, 0.06],
    [-0.075, 0.29, 0.06],
    [0.007, 0.37, 0.008],
  ]) {
    oval(g, 0xcc6443, x, y, z, 0.068, 0.063, 0.064);
    oval(g, 0x638254, x + 0.013, y + 0.056, z, 0.028, 0.012, 0.014);
  }
  return bake(g);
}
export function makeWoodRail({ hint, refresh, arrive, tone }) {
  const scene = workshop(),
    prototypes = ports.map((_, i) => (i ? trackModel(i) : null)),
    rails = new T.Group();
  scene.add(rails);
  const engine = makeEngine();
  const wagon = fruitWagon();
  scene.add(engine, wagon);
  const vapor = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xfff2d7,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
    4,
  );
  const puff = new T.Object3D();
  engine.add(vapor);
  vapor.visible = false;
  let portrait = false;
  const frame = new T.Group(),
    gold = finish(0xe3a945, 0.25, 0.4);
  for (const a of [-1, 1]) {
    box(frame, gold, a * 0.472, 0.092, 0, 0.031, 0.024, 0.97);
    box(frame, gold, 0, 0.092, a * 0.472, 0.97, 0.024, 0.031);
  }
  const cursor = bake(frame);
  scene.add(cursor);
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -0.052),
    worldPoint = new T.Vector3();
  let cells = readTrack(),
    selected = 9,
    run = null,
    history = [];
  let connected = false;
  function draw() {
    connected = trace(cells).broken === null;
    rails.clear();
    cells.forEach((v, i) => {
      if (!v) return;
      const r = prototypes[v].clone();
      r.position.set(xAt(i % cols), 0, zAt(Math.floor(i / cols)));
      rails.add(r);
    });
  }
  function select(i, announce = true) {
    selected = i;
    cursor.position.set(xAt(i % cols), 0, zAt(Math.floor(i / cols)));
    if (announce)
      hint(
        Math.floor(i / cols) +
          1 +
          " 行 " +
          ((i % cols) + 1) +
          " 格 · " +
          labels[cells[i]],
      );
  }
  function home() {
    engine.position.set(xAt(-1), 0.04, zAt(entryRow));
    engine.rotation.y = 0;
    wagon.position.set(xAt(-1) - 0.46, 0.04, zAt(entryRow));
    wagon.rotation.y = 0;
    vapor.visible = false;
  }
  function change(code) {
    if (run || cells[selected] === code) return;
    history.push(cells.slice());
    if (history.length > 40) history.shift();
    cells[selected] = code;
    save();
    draw();
    select(selected);
    tone(440, 0, 0.32);
    refresh();
  }
  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(cells));
    } catch {
      hint("浏览器没有存下木轨，这次还可以继续搭");
    }
  }
  function undo() {
    if (run || !history.length) return;
    cells = history.pop();
    save();
    draw();
    select(selected);
    refresh();
  }
  function assist() {
    if (run) return;
    const step = solution.find(([i, v]) => cells[i] !== v);
    if (!step || trace(cells).broken === null) {
      hint("两站已经连通，可以发车啦");
      return;
    }
    select(step[0], false);
    change(step[1]);
    hint("接好一段了，试车看看");
  }
  function rotate() {
    const v = cells[selected];
    if (!v) {
      hint("选一段直轨或弯轨放在这里");
      return;
    }
    change(v <= 2 ? 3 - v : 3 + ((v - 2) % 4));
  }
  function start() {
    run = null;
    home();
    draw();
    select(trace(cells).broken ?? 9, false);
    hint("把红站接到果园 · 点格子选轨道");
    refresh();
  }
  function dispatch() {
    if (run) {
      run = null;
      home();
      hint("小火车回到了红站");
      refresh();
      return;
    }
    const { path, broken } = trace(cells),
      dist = [0];
    for (let i = 1; i < path.length; i++)
      dist.push(
        dist[i - 1] +
          Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]),
      );
    run = { path, broken, dist, progress: 0, segment: 1, wagonSegment: 1 };
    home();
    tone(622, 0, 0.22);
    tone(784, 0.13, 0.3);
    hint("小火车出发啦");
    refresh();
  }
  function update(dt) {
    if (!run) return;
    const r = run;
    r.progress = Math.min(r.dist.at(-1), r.progress + dt * 1.05);
    function pose(model, distance, segment) {
      while (segment < r.path.length - 1 && r.dist[segment] < distance)
        segment++;
      const from = r.path[segment - 1],
        to = r.path[segment];
      const f =
        (distance - r.dist[segment - 1]) /
        (r.dist[segment] - r.dist[segment - 1]);
      model.position.set(
        from[0] + (to[0] - from[0]) * f,
        0.041,
        from[1] + (to[1] - from[1]) * f,
      );
      model.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
      return segment;
    }
    r.segment = pose(engine, r.progress, r.segment);
    r.wagonSegment = pose(wagon, r.progress - 0.46, r.wagonSegment);
    vapor.visible = true;
    for (let i = 0; i < 4; i++) {
      const f = (r.progress * 1.5 + i / 4) % 1;
      puff.position.set(
        0.14 - 0.25 * f,
        0.45 + f * 0.41,
        Math.sin(f * 5 + i) * 0.026,
      );
      puff.scale.setScalar(0.069 * Math.sin(Math.PI * f));
      puff.updateMatrix();
      vapor.setMatrixAt(i, puff.matrix);
    }
    vapor.instanceMatrix.needsUpdate = true;
    if (r.progress === r.dist.at(-1)) {
      vapor.visible = false;
      run = null;
      if (r.broken === null) {
        arrive();
        hint("小火车到果园啦！还可以搭一条新路线");
      } else {
        select(r.broken, false);
        hint("车停下了 · 看看金框里的轨道");
      }
      refresh();
    }
  }
  function hit(ray) {
    if (run || !ray.ray.intersectPlane(plane, worldPoint)) return;
    const c = Math.floor(worldPoint.x + cols / 2),
      r = Math.floor(worldPoint.z + rows / 2);
    if (c >= 0 && c < cols && r >= 0 && r < rows) select(r * cols + c);
  }
  function key(k) {
    if (k === "e" || k === " ") {
      dispatch();
      return;
    }
    if (run) return;
    const n = ["arrowup", "arrowright", "arrowdown", "arrowleft"].indexOf(k);
    if (n >= 0) {
      const [dx, dz] = dir[(n + (portrait ? 1 : 0)) % 4];
      select(
        T.MathUtils.clamp(Math.floor(selected / cols) + dz, 0, rows - 1) *
          cols +
          T.MathUtils.clamp((selected % cols) + dx, 0, cols - 1),
      );
    }
  }
  return {
    scene,
    start,
    update,
    hit,
    key,
    undo,
    dispatch,
    choices: [
      ["转一下", rotate],
      ["直轨", () => change(1)],
      ["弯轨", () => change(3)],
      ["拿走", () => change(0)],
      ["帮我接", assist],
    ],
    get layout() {
      return cells.slice();
    },
    get connected() {
      return connected;
    },
    get running() {
      return !!run;
    },
    get canUndo() {
      return history.length > 0 && !run;
    },
    camera(pos, aim, aspect) {
      portrait = aspect < 0.8;
      const d = Math.max(1, (portrait ? 0.94 : 1.32) / aspect);
      aim.set(0, 0.03, 0);
      if (portrait) pos.set(-3.55 * d, 5.75 * d, 0.09 * d);
      else pos.set(0.12 * d, 5.5 * d, 3.65 * d);
    },
    read() {
      return {
        cells: [...cells],
        selected,
        running: !!run,
        train: engine.position.toArray(),
        connected,
      };
    },
  };
}
