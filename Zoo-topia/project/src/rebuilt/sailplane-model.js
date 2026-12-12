import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
const cream = 0xf3ede1,
  blue = 0x427a91,
  orange = 0xd7834b,
  metal = finish(0xb2b9ac, 0.54, 0.38),
  rubber = 0x41494a;
const white = new T.Color(cream),
  stripe = new T.Color(blue),
  tip = new T.Color(orange);
function geometry(p, ix, c) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  if (c) g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function body(g) {
  // Cross-sections narrow aft into the boom. The deck below the glazed hood
  // leaves the tandem seating and the instruments visible.
  const stations = [
    [-1.73, 0.021, 0.311, 0.063],
    [-1.58, 0.082, 0.291, 0.103],
    [-1.3, 0.093, 0.269, 0.095],
    [-1.02, 0.109, 0.251, 0.092],
    [-0.75, 0.136, 0.237, 0.106],
    [-0.49, 0.185, 0.21, 0.14],
    [-0.27, 0.236, 0.183, 0.164],
    [0, 0.262, 0.17, 0.165],
    [0.27, 0.276, 0.163, 0.152],
    [0.51, 0.271, 0.162, 0.148],
    [0.76, 0.252, 0.166, 0.15],
    [0.97, 0.221, 0.174, 0.155],
    [1.17, 0.167, 0.184, 0.145],
    [1.34, 0.103, 0.187, 0.101],
    [1.443, 0.042, 0.185, 0.048],
    [1.47, 0.004, 0.182, 0.005],
  ];
  const n = 44,
    p = [],
    idx = [],
    colors = [],
    c = new T.Color();
  for (const [j, [z, r, y, h]] of stations.entries())
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        sy = Math.sin(a),
        k = p.length / 3;
      p.push(Math.cos(a) * r, y + sy * h, z);
      c.copy(
        sy < -0.1 && sy > -0.42
          ? stripe
          : sy <= -0.42 && sy > -0.55
            ? tip
            : white,
      );
      colors.push(c.r, c.g, c.b);
      if (j < stations.length - 1 && i < n)
        idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
  piece(
    g,
    geometry(p, idx, colors),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.46,
      side: T.DoubleSide,
    }),
  );
}
const stations = [
  [0.19, 0.345, 0.78, 0.03],
  [0.45, 0.367, 0.75, 0.032],
  [0.86, 0.394, 0.692, 0.031],
  [1.28, 0.421, 0.627, 0.03],
  [1.6, 0.447, 0.579, 0.024],
  [1.87, 0.47, 0.514, 0.016],
  [2.18, 0.479, 0.464, 0.002],
  [2.51, 0.495, 0.386, -0.033],
  [2.82, 0.519, 0.306, -0.068],
  [3.12, 0.543, 0.213, -0.113],
  [3.28, 0.563, 0.093, -0.157],
  [3.33, 0.574, 0.018, -0.177],
];
function profile(u) {
  return (
    5 *
    0.14 *
    (0.2969 * Math.sqrt(Math.max(0, u)) -
      0.126 * u -
      0.3516 * u * u +
      0.2843 * u ** 3 -
      0.1036 * u ** 4)
  );
}
function wingPart(stops, side, u0, u1, ox = 0, oy = 0, oz = 0) {
  const p = [],
    ix = [],
    colors = [],
    steps = 12,
    cols = 2 * steps + 1;
  for (const [j, [span, y, chord, z]] of stops.entries())
    for (let i = 0; i < cols; i++) {
      const f = i <= steps ? i / steps : (2 * steps - i) / steps,
        u = u0 + (u1 - u0) * f,
        upper = i <= steps,
        camber = 0.026 * chord * Math.sin(Math.PI * u);
      p.push(
        side * span - ox,
        y + camber + (upper ? 1 : -1) * profile(u) * chord - oy,
        z + (0.39 - u) * chord - oz,
      );
      const c = span > 3.09 ? tip : span > 2.81 && span < 3.1 ? stripe : white;
      colors.push(c.r, c.g, c.b);
      const k = j * cols + i;
      if (j < stops.length - 1 && i < cols - 1) {
        const tris = [k, k + 1, k + cols, k + 1, k + cols + 1, k + cols];
        if (side === 1) tris.reverse();
        ix.push(...tris);
      }
    }
  return geometry(p, ix, colors);
}
function wingLettering(group) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const pen = c.getContext("2d");
  pen.font = "bold 103px system-ui";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillStyle = "#2d5f78";
  pen.fillText("TY · 02", 256, 64, 500);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  // Drape the registration on the curved upper skin of the starboard wing.
  const pos = [],
    uv = [],
    indices = [];
  for (let j = 0; j <= 5; j++)
    for (let i = 0; i <= 12; i++) {
      const x = 1.64 + (i / 12) * 0.84,
        k = stations.findIndex((q) => q[0] >= x);
      const a = stations[k - 1],
        b = stations[k],
        t = (x - a[0]) / (b[0] - a[0]);
      const y = T.MathUtils.lerp(a[1], b[1], t),
        chord = T.MathUtils.lerp(a[2], b[2], t);
      const z = T.MathUtils.lerp(a[3], b[3], t),
        u = 0.28 + (0.4 * j) / 5;
      pos.push(
        x,
        y + (0.026 * Math.sin(Math.PI * u) + profile(u)) * chord + 0.003,
        z + (0.39 - u) * chord,
      );
      uv.push(i / 12, 1 - j / 5);
      if (i < 12 && j < 5) {
        const n = j * 13 + i;
        indices.push(n, n + 1, n + 13, n + 1, n + 14, n + 13);
      }
    }
  const geo = geometry(pos, indices);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const ink = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  group.add(new T.Mesh(geo, ink));
}
function silhouette(g, c, points, thick, zAxis = false) {
  const shape = new T.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.009,
    bevelThickness: 0.012,
    curveSegments: 12,
  });
  if (zAxis) geo.rotateY(-Math.PI / 2);
  else geo.rotateX(Math.PI / 2);
  return piece(g, geo, c);
}
function canopy() {
  const p = [],
    idx = [],
    steps = 26,
    slices = 30;
  function at(u, a) {
    const rad = Math.sin(Math.PI * u) ** 0.59,
      z = -0.47 + u * 1.56;
    return [
      Math.cos(a) * 0.251 * rad,
      0.3 + (0.052 + 0.324 * rad) * Math.sin(a) + 0.035 * Math.sin(Math.PI * u),
      z,
    ];
  }
  for (let j = 0; j <= slices; j++)
    for (let i = 0; i <= steps; i++) {
      const k = p.length / 3;
      p.push(...at(j / slices, (i / steps) * Math.PI));
      if (j < slices && i < steps)
        idx.push(k, k + 1, k + steps + 1, k + 1, k + steps + 2, k + steps + 1);
    }
  const glass = new T.Mesh(
    geometry(p, idx),
    new T.MeshPhysicalMaterial({
      color: 0xc5e1df,
      transparent: true,
      opacity: 0.18,
      roughness: 0.12,
      metalness: 0.15,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  glass.material.forceSinglePass = true;
  const frame = new T.Group();
  for (const u of [0.03, 0.395, 0.94])
    wire(
      frame,
      cream,
      Array.from({ length: 15 }, (_, i) => at(u, (i * Math.PI) / 14)),
      0.01,
    );
  for (const a of [0, Math.PI])
    wire(
      frame,
      blue,
      Array.from({ length: 17 }, (_, i) => at(i / 16, a)),
      0.012,
    );
  return { glass, frame: bake(frame) };
}
function instrument(g, x, y, z, label) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d");
  p.fillStyle = "#253536";
  p.fillRect(0, 0, 128, 128);
  p.strokeStyle = "#e7e2c9";
  p.lineWidth = 2;
  p.save();
  p.translate(64, 64);
  for (let i = -10; i <= 10; i++) {
    p.save();
    p.rotate(i * 0.229);
    p.beginPath();
    p.moveTo(0, -54);
    p.lineTo(0, i % 5 === 0 ? -38 : -45);
    p.stroke();
    p.restore();
  }
  p.restore();
  p.fillStyle = "#e3d7ae";
  p.font = "bold 20px system-ui";
  p.textAlign = "center";
  p.fillText(label, 64, 95);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const face = new T.Group();
  face.position.set(x, y, z);
  face.rotation.y = Math.PI;
  g.add(face);
  piece(
    face,
    new T.CircleGeometry(0.065, 30),
    new T.MeshBasicMaterial({ map }),
  );
  ring(face, metal, 0, 0, 0, 0.066, 0.0063);
  const needle = new T.Group();
  needle.position.z = 0.006;
  box(needle, 0xe8a76a, 0, 0.025, 0, 0.004, 0.049, 0.005);
  oval(needle, metal, 0, 0, 0.003, 0.007, 0.007, 0.003);
  face.add(needle);
  return needle;
}
export function makeSailplane() {
  const root = new T.Group(),
    raw = new T.Group(),
    varios = new T.Group(),
    controls = [],
    brakes = [];
  body(raw);
  wingLettering(root);
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
    side: T.DoubleSide,
  });
  for (const side of [-1, 1]) {
    piece(raw, wingPart(stations.slice(0, 5), side, 0, 1), paint);
    piece(raw, wingPart(stations.slice(4), side, 0, 0.74), paint);
    const aileron = new T.Group(),
      [x, y, ch, z] = stations[4];
    aileron.position.set(side * x, y, z - 0.35 * ch);
    piece(
      aileron,
      wingPart(stations.slice(4), side, 0.744, 1, side * x, y, z - 0.35 * ch),
      paint,
    );
    controls.push(aileron);
    root.add(aileron);
    const spoiler = new T.Group();
    spoiler.position.set(side * 1.11, 0.422, 0.044);
    box(spoiler, orange, 0, 0.065, 0, 0.64, 0.125, 0.025);
    box(spoiler, cream, 0, 0.128, 0, 0.648, 0.015, 0.036);
    root.add(spoiler);
    brakes.push(spoiler);
    box(raw, 0x657c81, side * 1.11, 0.439, 0.044, 0.66, 0.014, 0.047);
  }
  const fin = silhouette(
    raw,
    cream,
    [
      [-1.69, 0.3],
      [-1.56, 0.83],
      [-1.43, 0.94],
      [-1.33, 0.92],
      [-1.38, 0.49],
      [-1.06, 0.32],
    ],
    0.049,
    true,
  );
  fin.position.x = 0.026;
  const rudder = new T.Group();
  rudder.position.set(0, 0.37, -1.56);
  const flap = silhouette(
    rudder,
    blue,
    [
      [-0.16, -0.035],
      [-0.083, 0.51],
      [0.06, 0.53],
      [0.058, 0.014],
    ],
    0.029,
    true,
  );
  flap.position.x = 0.015;
  root.add(rudder);
  const stabilizer = silhouette(
    raw,
    cream,
    [
      [-0.96, -1.58],
      [-0.88, -1.34],
      [-0.16, -1.18],
      [0.16, -1.18],
      [0.88, -1.34],
      [0.96, -1.58],
    ],
    0.025,
  );
  stabilizer.position.y = 0.886;
  const elevator = new T.Group();
  elevator.position.set(0, 0.877, -1.57);
  silhouette(
    elevator,
    cream,
    [
      [-0.94, -0.006],
      [-0.86, -0.106],
      [-0.05, -0.143],
      [0.05, -0.143],
      [0.86, -0.106],
      [0.94, -0.006],
    ],
    0.019,
  );
  root.add(elevator);
  const wheel = new T.Group();
  wheel.position.set(0, -0.016, 0.05);
  const tyre = ring(wheel, rubber, 0, 0, 0, 0.124, 0.032);
  tyre.rotation.y = Math.PI / 2;
  oval(wheel, metal, 0, 0, 0, 0.036, 0.11, 0.11);
  for (const side of [-1, 1])
    wire(
      raw,
      metal,
      [
        [side * 0.056, 0.099, 0.11],
        [side * 0.048, -0.03, 0.04],
      ],
      0.012,
    );
  root.add(wheel);
  oval(raw, 0x797e70, 0, 0.156, -1.55, 0.037, 0.027, 0.12);
  for (const [i, z] of [
    [0, 0.42],
    [1, -0.07],
  ]) {
    oval(raw, 0x62777b, 0, 0.254, z, 0.186, 0.055, 0.161);
    const back = oval(
      raw,
      i ? 0x62777b : 0x81958c,
      0,
      0.358,
      z - 0.11,
      0.172,
      0.16,
      0.065,
    );
    back.rotation.x = 0.16;
    wire(
      raw,
      rubber,
      [
        [0.015, 0.29, z + 0.13],
        [0.012, 0.37, z + 0.117],
        [0.016, 0.411, z + 0.102],
      ],
      0.01,
    );
  }
  const hood = box(raw, 0x4e666a, 0, 0.414, 0.764, 0.405, 0.169, 0.077);
  hood.rotation.x = -0.13;
  const pointers = [
    instrument(varios, -0.109, 0.429, 0.715, "升降"),
    instrument(varios, 0.109, 0.429, 0.715, "空速"),
  ];
  const hoodGlass = canopy();
  root.add(bake(raw), hoodGlass.glass, hoodGlass.frame, varios);
  return {
    root,
    update(s) {
      for (const [i, a] of controls.entries())
        a.rotation.x = (i ? 1 : -1) * s.bank * 0.34;
      for (const o of brakes) {
        o.position.y = 0.3 + s.brake * 0.15;
        o.visible = s.brake > 0.02;
      }
      elevator.rotation.x = s.gamma * 1.2;
      rudder.rotation.y = -s.turn * 0.15;
      wheel.rotation.x = s.wheel;
      pointers[0].rotation.z = -Math.max(-1.75, Math.min(1.75, s.climb * 0.39));
      pointers[1].rotation.z = 1.31 - (s.v / 9.5) * 2.62;
    },
  };
}
