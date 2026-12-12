import * as T from "three";
import { bake, box, oval, wire } from "./craft.js";
export const shellPaints = [
  ["jade", "青苹果", "#789c69", "#e9d785"],
  ["coral", "珊瑚橘", "#c96652", "#ffda95"],
  ["blue", "湖水蓝", "#497f98", "#d1e8d3"],
  ["lilac", "丁香紫", "#86789e", "#eed3b0"],
];
export const helmetMarks = [
  ["star", "流星"],
  ["sprout", "嫩芽"],
  ["petal", "小花"],
  ["plain", "素色"],
];
const key = "zoo-topia.riding-helmet.v1",
  tau = 2 * Math.PI;
export function helmetDesign(input) {
  return {
    paint: shellPaints.some(([id]) => id === input?.paint)
      ? input.paint
      : "jade",
    mark: helmetMarks.some(([id]) => id === input?.mark) ? input.mark : "star",
    visor: input?.visor !== false,
  };
}
export function readHelmet() {
  try {
    return helmetDesign(JSON.parse(localStorage.getItem(key)));
  } catch {
    return helmetDesign();
  }
}
export function saveHelmet(design) {
  try {
    localStorage.setItem(key, JSON.stringify(helmetDesign(design)));
    return true;
  } catch {
    return false;
  }
}
function point(u, v, extra = 0) {
  const a = (u - 0.5) * tau,
    front = Math.cos(a);
  const opening = T.MathUtils.smoothstep(front, 0.14, 0.84);
  const limit = 2.13 - opening * 0.91,
    theta = 0.001 + v * limit,
    s = Math.sin(theta);
  return new T.Vector3(
    (0.269 + extra) * s * Math.sin(a),
    0.201 + (0.238 + extra) * Math.cos(theta),
    (0.253 + extra) * s * Math.cos(a) - 0.004,
  );
}
function surface() {
  const pos = [],
    uv = [],
    idx = [],
    rows = 38,
    cols = 96;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows,
        p = point(u, v);
      pos.push(...p.toArray());
      uv.push(u, 1 - v);
      if (i === cols || j === rows) continue;
      const mid = point((i + 0.5) / cols, (j + 0.5) / rows);
      // Openings at the bases of the two articulated ears run through the shell.
      if (
        mid.y > 0.315 &&
        [-0.126, 0.094].some(
          (x) =>
            ((mid.x - x) / 0.065) ** 2 + ((mid.z + 0.009) / 0.083) ** 2 < 1,
        )
      )
        continue;
      const n = j * (cols + 1) + i;
      idx.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function emblem(g, type, x, y, r, highlight) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.fillStyle = highlight;
  g.strokeStyle = highlight;
  g.lineWidth = 0.115;
  g.lineCap = "round";
  if (type === "star") {
    for (const [a, b] of [
      [-0.95, 0.27],
      [-0.76, 0.53],
    ]) {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(a + 0.48, b - 0.14);
      g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 5,
        l = i % 2 ? 0.28 : 0.7;
      const x = 0.16 + l * Math.cos(a),
        y = l * Math.sin(a);
      if (!i) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  if (type === "sprout") {
    g.beginPath();
    g.moveTo(-0.02, 0.69);
    g.quadraticCurveTo(0.15, 0.15, 0.04, -0.19);
    g.stroke();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.02, 0.18);
      g.bezierCurveTo(s * 0.64, 0.11, s * 0.81, -0.22, s * 0.79, -0.58);
      g.bezierCurveTo(s * 0.35, -0.54, s * 0.06, -0.33, 0.02, 0.18);
      g.fill();
    }
  }
  if (type === "petal") {
    for (let i = 0; i < 5; i++) {
      g.save();
      g.rotate((i * tau) / 5);
      g.beginPath();
      g.ellipse(0, -0.39, 0.26, 0.38, 0, 0, tau);
      g.fill();
      g.restore();
    }
    g.fillStyle = "#c78358";
    g.beginPath();
    g.arc(0, 0, 0.205, 0, tau);
    g.fill();
  }
  g.restore();
}
function printPaint(canvas, style) {
  const [, , base, trim] = shellPaints.find(([id]) => id === style.paint),
    g = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  // Two narrow pinstripes follow the shell over the brow and down the back.
  for (const center of [0, 0.5, 1]) {
    g.fillStyle = trim;
    g.fillRect((center - 0.022) * w, 0, 0.044 * w, h);
    for (const s of [-1, 1]) {
      g.fillStyle = "#e7d9b4";
      g.fillRect((center + s * 0.036) * w, 0, 0.005 * w, h);
    }
  }
  for (const side of [0.22, 0.78])
    emblem(g, style.mark, w * side, h * 0.66, h * 0.175, trim);
}
let shellGeometry;
export function makeRidingHelmet() {
  const group = new T.Group(),
    fixed = new T.Group();
  group.name = "兔芽的骑行头盔";
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 320;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  const lacquer = new T.MeshPhysicalMaterial({
    map,
    clearcoat: 0.66,
    clearcoatRoughness: 0.3,
    roughness: 0.43,
    metalness: 0.05,
    side: T.DoubleSide,
  });
  const shell = new T.Mesh((shellGeometry ??= surface()), lacquer);
  shell.castShadow = shell.receiveShadow = true;
  group.add(shell);
  const border = Array.from({ length: 97 }, (_, i) =>
    point(i / 96, 1).toArray(),
  );
  wire(fixed, 0x4d4c48, border, 0.0085);
  for (const x of [-0.126, 0.094]) {
    const rr = Array.from({ length: 30 }, (_, i) => {
      const a = (i / 29) * tau,
        px = x + 0.065 * Math.cos(a),
        pz = -0.009 + 0.083 * Math.sin(a);
      return [
        px,
        0.201 +
          0.238 *
            Math.sqrt(
              Math.max(
                0.01,
                1 - (px / 0.269) ** 2 - ((pz + 0.004) / 0.253) ** 2,
              ),
            ) +
          0.001,
        pz,
      ];
    });
    wire(fixed, 0x52564e, rr, 0.005);
  }
  for (const s of [-1, 1]) {
    wire(
      fixed,
      0x645443,
      [
        [s * 0.237, 0.154, -0.068],
        [s * 0.227, 0.098, -0.016],
        [s * 0.146, 0.018, 0.087],
        [s * 0.06, -0.004, 0.139],
        [0, -0.01, 0.143],
      ],
      0.0105,
    );
    oval(fixed, 0x485454, s * 0.257, 0.191, 0.037, 0.014, 0.033, 0.033);
    oval(fixed, 0xc9b486, s * 0.268, 0.191, 0.037, 0.008, 0.016, 0.016);
  }
  box(fixed, 0xa77a53, 0.12, 0.012, 0.102, 0.042, 0.022, 0.029).rotation.z =
    0.34;
  group.add(bake(fixed));
  const visor = new T.Group();
  visor.position.set(0, 0.191, 0.037);
  group.add(visor);
  const geo = new T.BufferGeometry(),
    pos = [],
    idx = [],
    edge = [],
    width = 56;
  for (let j = 0; j <= 6; j++)
    for (let i = 0; i <= width; i++) {
      const a = (i / width - 0.5) * 2.97,
        c = Math.cos(a),
        r = 0.278 - (0.009 * j) / 6;
      const x = r * Math.sin(a),
        z = (0.253 + 0.039 * c) * c - 0.017,
        y = 0.129 * c + 0.005 - (j / 6) * (0.039 + 0.143 * c);
      pos.push(x, y, z);
      if (j === 6) edge.push([x, y, z]);
      if (j < 6 && i < width) {
        const n = j * (width + 1) + i;
        idx.push(n, n + width + 1, n + 1, n + 1, n + width + 1, n + width + 2);
      }
    }
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const glass = new T.Mesh(
    geo,
    new T.MeshPhysicalMaterial({
      color: 0xb2d6dd,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      roughness: 0.12,
      metalness: 0.17,
      side: T.DoubleSide,
    }),
  );
  visor.add(glass);
  wire(visor, 0xa8c7c8, edge, 0.0028);
  let current = null;
  function apply(value) {
    const next = helmetDesign(value);
    if (
      !current ||
      current.paint !== next.paint ||
      current.mark !== next.mark
    ) {
      printPaint(canvas, next);
      map.needsUpdate = true;
    }
    visor.rotation.x = next.visor ? 0 : -0.91;
    current = next;
  }
  return { group, apply };
}
