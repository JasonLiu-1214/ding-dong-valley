import * as T from "three";
import { bake, box, oval, lathe, ring, wire, piece, finish } from "./craft.js";
import { islands, shorePoint } from "./coastal-terrain.js";
const marks = [
  { name: "测风浮台", x: -31, z: -25, color: "#aa7337" },
  { name: "红灯船", x: -6, z: -16, color: "#ab5045" },
  { name: "双帆艇", x: 13, z: -36, color: "#397e86" },
];
const gold = 0xe8af47,
  cream = 0xf0e4c6,
  green = 0x386e65,
  iron = 0x465659,
  red = 0xb64e39;
function boatHull(g, len, color) {
  const stations = [
    [-1, 0.015, 0.14],
    [-0.88, 0.26, 0.08],
    [-0.62, 0.64, 0.02],
    [-0.27, 0.86, 0],
    [0.22, 0.89, 0],
    [0.66, 0.75, 0.016],
    [0.96, 0.53, 0.058],
    [1, 0.45, 0.073],
  ];
  const rings = stations.map(([z, w, rise]) =>
    [
      [-w, 0.52],
      [w, 0.52],
      [w * 0.97, 0.4],
      [w * 0.93, 0.3],
      [w * 0.91, 0.23],
      [w * 0.7, -0.11],
      [0, -0.38],
      [-w * 0.7, -0.11],
      [-w * 0.91, 0.23],
      [-w * 0.93, 0.3],
      [-w * 0.97, 0.4],
    ].map(([x, y]) => [x, y + rise, z * len]),
  );
  const faces = new Map();
  function triangle(c, ...pts) {
    if (!faces.has(c)) faces.set(c, []);
    faces.get(c).push(...pts.flat());
  }
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < rings[i].length; j++) {
      const k = (j + 1) % rings[i].length,
        prev = rings[i - 1],
        next = rings[i];
      const paint = j === 0 ? 0xc39763 : j === 3 || j === 8 ? cream : color;
      triangle(paint, prev[j], next[k], prev[k]);
      triangle(paint, prev[j], next[j], next[k]);
    }
  for (const i of [0, rings.length - 1]) {
    const r = rings[i],
      center = [0, 0.18, r[0][2]];
    for (let j = 0; j < r.length; j++) {
      const k = (j + 1) % r.length;
      triangle(color, center, i ? r[k] : r[j], i ? r[j] : r[k]);
    }
  }
  for (const [c, vertices] of faces) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    piece(g, geo, c);
  }
  for (const sign of [-1, 1])
    wire(
      g,
      cream,
      stations.map(([z, w, h]) => [sign * w, 0.54 + h, z * len]),
      0.032,
    );
  for (let i = -2; i <= 2; i++)
    wire(
      g,
      0x8b684a,
      [
        [i * 0.19, 0.535, -len * 0.58],
        [i * 0.19, 0.526, 0],
        [i * 0.19, 0.548, len * 0.63],
      ],
      0.009,
    );
}
function sailCloth(g, foot, head, clew, c, stripe) {
  const faces = [[], []],
    a = new T.Vector3(...foot),
    b = new T.Vector3(...head),
    d = new T.Vector3(...clew);
  function point(t, u) {
    const p = a.clone().lerp(d, u).lerp(b, t);
    p.x += 0.31 * Math.sin(Math.PI * u) * (1 - t) * (1 - 0.35 * t);
    return p.toArray();
  }
  for (let row = 0; row < 12; row++)
    for (let col = 0; col < 8; col++) {
      const t = row / 12,
        h = (row + 1) / 12,
        u = col / 8,
        v = (col + 1) / 8;
      const p = point(t, u),
        q = point(t, v),
        r = point(h, v),
        s = point(h, u);
      const face = faces[row === 8 || row === 10 ? 1 : 0];
      face.push(...p, ...q, ...r);
      if (row !== 11) face.push(...p, ...r, ...s);
    }
  faces.forEach((vertices, i) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    const mat = finish(i ? stripe : c).clone();
    mat.side = T.DoubleSide;
    piece(g, geo, mat);
  });
  wire(g, cream, [foot, head], 0.017);
  wire(g, cream, [head, clew], 0.015);
}
function model(index) {
  const g = new T.Group();
  if (index === 0) {
    lathe(
      g,
      gold,
      0,
      0,
      0,
      [
        [0.89, -0.45],
        [1.22, 0.1],
        [1.08, 0.53],
        [0.58, 0.63],
      ],
      32,
    );
    for (const [x, z] of [
      [-0.46, -0.3],
      [0.46, -0.3],
      [0, 0.47],
    ])
      wire(
        g,
        iron,
        [
          [x, 0.62, z],
          [x * 0.54, 2.1, z * 0.54],
          [0, 2.79, 0],
        ],
        0.041,
      );
    for (const y of [1.1, 1.64])
      ring(g, cream, 0, y, 0, 0.44 - (y - 1) * 0.17, 0.035, true);
    box(g, green, 0, 1.17, 0, 0.56, 0.4, 0.42);
    const panel = new T.Group();
    g.add(panel);
    panel.position.set(0.55, 0.9, 0);
    panel.rotation.z = -0.35;
    box(panel, cream, 0, 0, 0, 0.73, 0.062, 0.52);
    box(panel, 0x36566c, 0, 0.039, 0, 0.68, 0.018, 0.47);
    for (const x of [-0.2, 0, 0.2])
      box(panel, 0x85a8b0, x, 0.053, 0, 0.012, 0.009, 0.47);
    for (const z of [-0.1, 0.1])
      box(panel, 0x85a8b0, 0, 0.053, z, 0.68, 0.009, 0.012);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        x = Math.cos(a) * 0.86,
        z = Math.sin(a) * 0.86;
      box(g, cream, x, 0.51, z, 0.2, 0.12, 0.21).rotation.y = -a;
    }
    wire(
      g,
      iron,
      [
        [-0.49, 0.51, 0.56],
        [-0.59, 0.42, 0.77],
        [-0.63, 0.14, 0.85],
      ],
      0.04,
    );
  } else {
    const c = index === 1 ? red : green,
      len = index === 1 ? 2.26 : 1.95;
    boatHull(g, len, c);
    if (index === 1) {
      box(g, cream, 0, 0.97, 0.49, 1.05, 0.84, 1.09);
      box(g, red, 0, 1.44, 0.49, 1.18, 0.12, 1.19);
      for (const side of [-1, 1])
        for (const z of [0.22, 0.65])
          box(g, green, side * 0.536, 1.12, z, 0.035, 0.31, 0.29);
      lathe(
        g,
        red,
        0,
        0.51,
        -0.7,
        [
          [0.27, 0],
          [0.23, 1.02],
          [0.2, 2.17],
        ],
        20,
      );
      ring(g, cream, 0, 2.64, -0.7, 0.35, 0.055, true);
      lathe(
        g,
        cream,
        0,
        2.62,
        -0.7,
        [
          [0.29, 0],
          [0.29, 0.4],
          [0.36, 0.46],
          [0, 0.69],
        ],
        20,
      );
      for (const side of [-1, 1]) {
        wire(
          g,
          cream,
          [
            [side * 0.45, 0.78, -1.65],
            [side * 0.73, 0.8, -1.1],
            [side * 0.78, 0.8, 0],
            [side * 0.73, 0.8, 1.1],
            [side * 0.45, 0.79, 1.7],
          ],
          0.025,
        );
        for (const z of [-0.89, 0.87])
          ring(g, iron, side * 0.87, 0.34, z, 0.136, 0.046).rotation.y =
            Math.PI / 2;
      }
      box(g, iron, 0, 1.69, 0.78, 0.19, 0.44, 0.22);
      ring(g, red, 0, 0.63, 1.5, 0.19, 0.052, true);
      for (const x of [-0.73, 0.73])
        for (const z of [-1.1, 0, 1.1])
          wire(
            g,
            iron,
            [
              [x, 0.46, z],
              [x, 0.78, z],
            ],
            0.027,
          );
    } else {
      box(g, cream, 0, 2.38, 0, 0.074, 3.8, 0.074);
      sailCloth(
        g,
        [0, 1.01, 0.09],
        [0, 4.29, 0.09],
        [0.16, 1.09, 1.69],
        0xe8ab5e,
        0xf3d39a,
      );
      sailCloth(
        g,
        [0.15, 0.99, -1.69],
        [0, 3.84, -0.12],
        [0.19, 1.1, -0.21],
        0xe9e8cc,
        0x75a3a1,
      );
      wire(
        g,
        iron,
        [
          [0, 1.0, 0.04],
          [0.16, 1.06, 1.77],
        ],
        0.038,
      );
      box(g, 0x654e3d, 0, 0.562, 0.9, 0.78, 0.09, 0.91);
      box(g, 0x977854, 0, 0.597, 0.91, 0.59, 0.06, 0.72);
      for (const side of [-1, 1]) {
        box(g, cream, side * 0.34, 0.638, 0.9, 0.107, 0.08, 0.87);
        wire(
          g,
          cream,
          [
            [side * 0.45, 0.66, -1.3],
            [side * 0.77, 0.87, -0.51],
            [side * 0.8, 0.87, 0.61],
            [side * 0.53, 0.75, 1.52],
          ],
          0.016,
        );
        for (const z of [-0.51, 0.61])
          wire(
            g,
            iron,
            [
              [side * 0.77, 0.52, z],
              [side * 0.78, 0.86, z],
            ],
            0.018,
          );
        wire(
          g,
          iron,
          [
            [0, 3.73, 0],
            [side * 0.73, 0.56, 0.3],
          ],
          0.012,
        );
      }
      ring(g, red, 0.52, 0.59, -0.47, 0.13, 0.04, true);
      wire(
        g,
        iron,
        [
          [0, 4.1, 0],
          [0, 0.56, -1.79],
        ],
        0.018,
      );
    }
  }
  const root = bake(g);
  root.name = marks[index].name;
  root.position.set(marks[index].x, 0, marks[index].z);
  root.rotation.y = [0.25, -0.52, 0.58][index];
  return root;
}
function vane() {
  const g = new T.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3,
      x = 0.37 * Math.cos(a),
      z = 0.37 * Math.sin(a);
    wire(
      g,
      iron,
      [
        [0, 0, 0],
        [x, 0, z],
      ],
      0.024,
    );
    oval(g, gold, x, 0, z, 0.1, 0.07, 0.11);
  }
  return bake(g);
}
const key = (i) => "zoo-topia.airmail-landmark." + i + ".v1";
const top = 105,
  bottom = 715;
const X = (x) => 493 + x * 6.65,
  Y = (z) => top + (z + 133) * 3.04;
function chart(c, s, routes, points, chosen, seen, passed) {
  c.width = 1040;
  c.height = 800;
  const g = c.getContext("2d");
  g.fillStyle = "#f6efda";
  g.fillRect(0, 0, 1040, 800);
  const ink = (str, x, y, n, color = "#31584e", weight = 550) => {
    g.fillStyle = color;
    g.font = weight + " " + n + "px system-ui";
    g.fillText(str, x, y);
  };
  ink("海湾飞行图", 38, 67, 45, "#2a5146", 700);
  ink(routes[s.route].name + "航线", 720, 64, 29);

  g.save();
  g.beginPath();
  g.rect(30, top, 980, bottom - top);
  g.clip();
  g.fillStyle = "#c9e2dc";
  g.fillRect(30, top, 980, bottom - top);
  g.strokeStyle = "#add0c6";
  g.lineWidth = 1;
  for (let x = -80; x <= 80; x += 10) {
    g.beginPath();
    g.moveTo(X(x), top);
    g.lineTo(X(x), bottom);
    g.stroke();
  }
  for (let z = -150; z <= 70; z += 10) {
    g.beginPath();
    g.moveTo(30, Y(z));
    g.lineTo(1010, Y(z));
    g.stroke();
  }
  for (const isle of islands)
    for (const [r, fill] of [
      [1, "#d1cda2"],
      [0.86, "#9bb493"],
      [0.61, "#81a587"],
    ]) {
      g.fillStyle = fill;
      g.beginPath();
      for (let i = 0; i < 64; i++) {
        const [x, z] = shorePoint(isle, r, (i * Math.PI) / 32);
        i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z));
      }
      g.closePath();
      g.fill();
    }
  for (const route of routes) {
    g.fillStyle = "#91ac87";
    g.beginPath();
    g.ellipse(
      X(route.x + 11),
      Y(-116),
      7.4 * 6.65,
      7.1 * 3.04,
      0,
      0,
      2 * Math.PI,
    );
    g.fill();
    g.fillStyle = "#987a57";
    g.fillRect(X(route.x + 3), Y(-117), 29, 23);
  }
  const destination = routes[s.route],
    m = marks[chosen];
  g.strokeStyle = "#598379";
  g.lineWidth = 3;
  g.setLineDash([10, 9]);
  g.beginPath();
  g.moveTo(X(-17), Y(35));
  if (m) g.lineTo(X(m.x), Y(m.z));
  g.lineTo(X(destination.x), Y(-114));
  g.stroke();
  g.setLineDash([]);
  for (const [i, route] of routes.entries()) {
    g.textAlign = i ? "left" : "right";
    ink(
      route.name,
      X(route.x) + (i ? 37 : -12),
      Y(-114) - 19,
      26,
      i === s.route ? "#244d40" : "#61796b",
      650,
    );
  }
  g.textAlign = "left";
  ink("水上栈桥", X(-17) + 17, Y(35) + 25, 25);
  for (const [i, m] of marks.entries()) {
    const x = X(m.x),
      y = Y(m.z);
    g.fillStyle = m.color;
    g.strokeStyle = chosen === i ? "#fff9dd" : "#526d63";
    g.lineWidth = chosen === i ? 5 : 2;
    g.beginPath();
    g.arc(x, y, 10, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    ink(
      m.name + (seen.has(i) ? " ✓" : ""),
      x + 14,
      y + (i === 2 ? -14 : 30),
      24,
    );
  }
  g.strokeStyle = "#b95837";
  g.lineWidth = 4;
  g.lineJoin = "round";
  g.beginPath();
  points.forEach(([x, z], i) =>
    i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
  );
  g.lineTo(X(s.x), Y(s.z));
  g.stroke();
  g.save();
  g.translate(X(s.x), Y(s.z));
  g.rotate(s.heading);
  g.fillStyle = "#35516a";
  g.strokeStyle = "#fff1ce";
  g.lineWidth = 2;
  g.beginPath();
  for (const [i, [x, y]] of [
    [0, -16],
    [4, -3],
    [14, 3],
    [14, 7],
    [3, 4],
    [3, 9],
    [7, 13],
    [0, 11],
    [-7, 13],
    [-3, 9],
    [-3, 4],
    [-14, 7],
    [-14, 3],
    [-4, -3],
  ].entries())
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  g.restore();
  ink(
    passed
      ? "已飞过" + m.name
      : m
        ? "顺路看看" + m.name
        : "水上栈桥 → " + destination.name,
    36,
    771,
    30,
  );
  g.strokeStyle = "#598379";
  g.lineWidth = 3;
  g.setLineDash([9, 6]);
  g.beginPath();
  g.moveTo(485, 741);
  g.lineTo(534, 741);
  g.stroke();
  g.setLineDash([]);
  ink("计划", 548, 749, 22);
  g.strokeStyle = "#b95837";
  g.beginPath();
  g.moveTo(485, 772);
  g.lineTo(534, 772);
  g.stroke();
  ink("飞过", 548, 780, 22);
  ink("已认出 " + seen.size + " / 3", 793, 769, 26);
}
export function airmailLandmarks(scene, showPanel, closePanel) {
  const models = marks.map((_, i) => model(i)),
    spinner = vane(),
    seen = new Set();
  models.forEach((m) => scene.add(m));
  spinner.position.y = 2.85;
  models[0].add(spinner);
  for (let i = 0; i < marks.length; i++)
    try {
      if (localStorage.getItem(key(i)) === "1") seen.add(i);
    } catch {}
  let chosen = null,
    passed = false,
    points = [],
    gap = 1,
    lastX = -17,
    lastZ = 35;
  function reset() {
    chosen = null;
    passed = false;
    points = [[-17, 35]];
    lastX = -17;
    lastZ = 35;
    gap = 1;
  }
  function update(t, stage, p) {
    spinner.rotation.y = -t * 2.7;
    models.forEach((m, i) => {
      m.position.y = 0.065 * Math.sin(t * 1.2 + i);
      m.rotation.z = 0.025 * Math.sin(t + 2 * i);
    });
    if (stage === "ready" || stage === "arrived") return;
    if (Math.hypot(p.x - lastX, p.z - lastZ) >= gap) {
      points.push([p.x, p.z]);
      lastX = p.x;
      lastZ = p.z;
      if (points.length >= 640) {
        points = points.filter((_, i) => i % 2 === 0);
        gap *= 2;
      }
    }
    const m = marks[chosen];
    if (
      !m ||
      passed ||
      stage !== "air" ||
      p.y < 2 ||
      Math.hypot(p.x - m.x, p.z - m.z) > 7.1
    )
      return;
    passed = true;
    seen.add(chosen);
    try {
      localStorage.setItem(key(chosen), "1");
    } catch {}
    return m.name;
  }
  function open(s, routes) {
    showPanel(
      "海湾飞行图",
      '<div class="flight-chart airmail-chart"><canvas aria-label="海湾地标、计划邮路与本次实际航迹"></canvas><div class="flight-chart-stops"></div><div class="track-actions"><button data-air-return>回到飞机</button><a class="save-art" download="海湾飞行图.png">保存飞行图</a></div></div>',
    );
    const root = document.querySelector(".airmail-chart"),
      canvas = root.querySelector("canvas"),
      tools = root.querySelector(".flight-chart-stops"),
      link = root.querySelector("a");
    function paint() {
      chart(canvas, s, routes, points, chosen, seen, passed);
      link.href = canvas.toDataURL("image/png");
      tools
        .querySelectorAll("button")
        .forEach((b, i) =>
          b.setAttribute("aria-pressed", String(chosen === i)),
        );
    }
    function choose(i) {
      chosen = chosen === i ? null : i;
      paint();
    }
    if (s.stage === "ready") {
      canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const near = marks.map((m) =>
          Math.hypot(
            e.clientX - rect.left - (X(m.x) * rect.width) / canvas.width,
            e.clientY - rect.top - (Y(m.z) * rect.height) / canvas.height,
          ),
        );
        const nearest = Math.min(...near);
        if (nearest <= 24) choose(near.indexOf(nearest));
      };
      marks.forEach((m, i) => {
        const b = document.createElement("button");
        b.textContent = "飞过" + m.name;
        b.onclick = () => choose(i);
        tools.append(b);
      });
    }
    root.querySelector("[data-air-return]").onclick = closePanel;
    paint();
  }
  return {
    reset,
    update,
    open,
    get selected() {
      return marks[chosen];
    },
    get photo() {
      return chosen === null ? null : "airmark" + chosen;
    },
    get target() {
      return passed ? null : marks[chosen];
    },
    read: () => ({ chosen, passed, seen: [...seen], samples: points.length }),
  };
}
