import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";

const coral = 0xc85a3c,
  butter = 0xffe5af,
  black = 0x39474a,
  teal = 0x37766e,
  alloy = finish(0xb3bdb5, 0.42, 0.39);
function loft(group, rows, contour, material) {
  const coords = [],
    indices = [];
  for (const [z, base, w, h] of rows)
    for (const [cx, cy] of contour) coords.push(w * cx, base + h * cy, z);
  const count = contour.length;
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < count; i++) {
      const a = j * count + i,
        b = j * count + ((i + 1) % count);
      indices.push(a, b, a + count, b, b + count, a + count);
    }
  for (let i = 1; i < count - 1; i++) {
    const last = (rows.length - 1) * count;
    indices.push(0, i + 1, i, last, last + i, last + i + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return piece(group, g, material);
}
const round = Array.from({ length: 32 }, (_, i) => [
  Math.cos((i * Math.PI) / 16),
  Math.sin((i * Math.PI) / 16),
]);
function wing(g, span, depth, x, y, z, c) {
  const s = new T.Shape();
  s.moveTo(-span * 0.87, -depth * 0.55);
  s.quadraticCurveTo(-span, -depth * 0.5, -span, -depth * 0.12);
  s.quadraticCurveTo(-span, depth * 0.33, -span * 0.9, depth * 0.43);
  s.lineTo(-span * 0.29, depth * 0.56);
  s.lineTo(span * 0.29, depth * 0.56);
  s.lineTo(span * 0.9, depth * 0.43);
  s.quadraticCurveTo(span, depth * 0.33, span, -depth * 0.12);
  s.quadraticCurveTo(span, -depth * 0.5, span * 0.87, -depth * 0.55);
  s.closePath();
  const w = piece(
    g,
    new T.ExtrudeGeometry(s, {
      depth: 0.045,
      bevelThickness: 0.065,
      bevelSize: 0.056,
      bevelSegments: 3,
      curveSegments: 8,
    }),
    c,
    x,
    y,
    z,
  );
  w.rotation.x = Math.PI / 2;
  return w;
}
export function makeFloatplane() {
  const body = new T.Group();
  loft(
    body,
    [
      [-1.83, 1.44, 0.27, 0.29],
      [-1.62, 1.45, 0.52, 0.48],
      [-0.92, 1.45, 0.58, 0.49],
      [-0.38, 1.43, 0.61, 0.48],
      [0.56, 1.4, 0.56, 0.45],
      [1.32, 1.44, 0.39, 0.35],
      [2.39, 1.51, 0.18, 0.21],
      [2.95, 1.57, 0.07, 0.11],
    ],
    round,
    butter,
  );
  loft(
    body,
    [
      [-1.91, 1.47, 0.28, 0.32],
      [-1.78, 1.46, 0.55, 0.49],
      [-1.48, 1.45, 0.55, 0.49],
    ],
    round,
    coral,
  );
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    oval(
      body,
      black,
      0.398 * Math.cos(a),
      1.47 + 0.36 * Math.sin(a),
      -1.83,
      0.095,
      0.1,
      0.05,
    );
  }
  for (const sign of [-1, 1]) {
    const f = new T.Group();
    f.position.x = sign * 0.94;
    body.add(f);
    const hull = [
      [-1, 0.21],
      [-1, 0.58],
      [-0.8, 0.86],
      [0.8, 0.86],
      [1, 0.58],
      [1, 0.21],
      [0.63, -0.32],
      [0, -0.68],
      [-0.63, -0.32],
    ].reverse();
    loft(
      f,
      [
        [-2.12, 0.22, 0.035, 0.1],
        [-1.93, 0.16, 0.14, 0.19],
        [-1.36, 0.12, 0.275, 0.24],
        [-0.55, 0.13, 0.31, 0.27],
        [0.23, 0.14, 0.31, 0.29],
        [0.29, 0.184, 0.31, 0.22],
        [1.15, 0.2, 0.23, 0.19],
        [1.86, 0.23, 0.1, 0.11],
      ],
      hull,
      alloy,
    );
    wire(
      f,
      teal,
      [
        [0, 0.27, -1.91],
        [0, 0.352, -1.22],
        [0, 0.377, 0.16],
        [0, 0.39, 1.32],
      ],
      0.021,
    );
    for (const z of [-0.8, 0.72]) {
      wire(
        body,
        alloy,
        [
          [sign * 0.37, 1.13, z],
          [sign * 0.91, 0.33, z * 0.98],
        ],
        0.055,
      );
      box(f, black, 0, 0.36, z, 0.29, 0.033, 0.29);
    }
    wire(
      body,
      alloy,
      [
        [sign * 0.42, 1.09, -0.86],
        [sign * 0.94, 0.34, 0.71],
      ],
      0.036,
    );
    wire(
      body,
      black,
      [
        [sign * 0.49, 1.41, 0.64],
        [sign * 0.52, 2.33, 0.59],
        [sign * 0.51, 2.33, -0.27],
        [sign * 0.46, 1.88, -0.71],
      ],
      0.036,
    );
    wire(
      body,
      coral,
      [
        [sign * 0.58, 1.48, -0.91],
        [sign * 0.595, 1.41, -0.18],
        [sign * 0.52, 1.42, 0.65],
        [sign * 0.18, 1.52, 2.38],
      ],
      0.052,
    );
    wire(
      body,
      teal,
      [
        [sign * 0.51, 1.3, -0.03],
        [sign * 2.28, 2.36, -0.38],
      ],
      0.056,
    );
    wire(
      body,
      teal,
      [
        [sign * 0.47, 1.29, 0.36],
        [sign * 2.21, 2.36, 0.24],
      ],
      0.047,
    );
    box(body, butter, sign * 0.48, 2.08, 0.56, 0.065, 0.48, 0.08);
  }
  const glass = new T.MeshPhysicalMaterial({
    color: 0xa1cdce,
    roughness: 0.24,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const windscreen = box(body, glass, 0, 2.073, -0.51, 0.94, 0.52, 0.035);
  windscreen.rotation.x = 0.67;
  wire(
    body,
    alloy,
    [
      [-0.51, 1.86, -0.71],
      [-0.45, 2.32, -0.32],
      [0.45, 2.32, -0.32],
      [0.51, 1.86, -0.71],
    ],
    0.042,
  );
  box(body, black, 0, 1.84, -0.61, 0.87, 0.15, 0.22);
  for (let i = -1; i <= 1; i++) {
    const d = ring(body, butter, i * 0.2, 1.87, -0.472, 0.071, 0.009);
    oval(body, black, d.position.x, d.position.y, -0.475, 0.064, 0.064, 0.014);
  }
  box(body, teal, 0, 1.79, 0.18, 0.65, 0.13, 0.5);
  // A glazed centre section gives the pilot a skylight between the two spars.
  for (const side of [-1, 1]) {
    wing(body, 1.53, 1.06, side * 1.89, 2.45, -0.01, coral);
    box(body, butter, side * 2.67, 2.521, -0.03, 0.15, 0.012, 0.88);
    box(body, butter, side * 2.88, 2.521, -0.03, 0.063, 0.012, 0.84);
    wire(
      body,
      0xa64834,
      [
        [side * 0.74, 2.521, 0.34],
        [side * 2.96, 2.521, 0.31],
      ],
      0.009,
    );
  }
  box(body, glass, 0, 2.43, -0.025, 0.84, 0.04, 0.86);
  for (const z of [-0.44, 0.42])
    box(body, coral, 0, 2.45, z, 1.42, 0.084, 0.13);
  wing(body, 1.18, 0.56, 0, 1.59, 2.34, butter);

  const rudder = oval(body, coral, 0, 1.93, 2.5, 0.073, 0.6, 0.34);
  rudder.rotation.x = 0.23;
  const g = bake(body),
    prop = new T.Group();
  g.add(prop);
  prop.position.set(0, 1.46, -1.98);
  for (const sign of [-1, 1]) {
    const blade = oval(prop, black, 0, sign * 0.42, 0, 0.115, 0.46, 0.037);
    blade.rotation.z = 0.16;
    oval(prop, butter, -sign * 0.11, sign * 0.77, -0.007, 0.071, 0.095, 0.04);
  }
  oval(prop, alloy, 0, 0, -0.05, 0.19, 0.19, 0.22);
  const needles = Array.from({ length: 3 }, (_, i) => {
    const a = new T.Group();
    a.position.set((i - 1) * 0.2, 1.87, -0.445);
    box(a, i === 1 ? coral : butter, 0, 0.025, 0, 0.009, 0.055, 0.008);
    oval(a, alloy, 0, 0, 0.006, 0.012, 0.012, 0.01);
    g.add(a);
    return a;
  });
  const mark = document.createElement("canvas");
  mark.width = 256;
  mark.height = 128;
  const ink = mark.getContext("2d");
  ink.strokeStyle = "#fff3cf";
  ink.lineWidth = 7;
  ink.strokeRect(18, 22, 92, 72);
  ink.beginPath();
  ink.moveTo(20, 25);
  ink.lineTo(64, 62);
  ink.lineTo(107, 25);
  ink.stroke();
  ink.fillStyle = "#fff3cf";
  ink.font = "bold 78px sans-serif";
  ink.fillText("07", 124, 88);
  const texture = new T.CanvasTexture(mark);
  texture.colorSpace = T.SRGBColorSpace;
  const paint = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const decal = piece(g, new T.PlaneGeometry(1.15, 0.57), paint, 1.7, 2.525, 0);
  decal.rotation.x = -Math.PI / 2;
  decal.castShadow = false;
  return { root: g, prop, needles };
}

export function makeWaterAerodrome() {
  const g = new T.Group();
  for (let i = 0; i < 30; i++)
    box(
      g,
      i % 5 ? 0xb28c66 : 0xa78261,
      -23,
      0.52,
      29 + i * 0.44,
      4.15,
      0.2,
      0.41,
    );
  for (const x of [-24.7, -21.3])
    for (const z of [29.3, 33, 37, 41.5])
      lathe(
        g,
        0x68594c,
        x,
        -1.2,
        z,
        [
          [0.12, 0],
          [0.13, 2.14],
        ],
        12,
      );
  box(g, 0xe8d8ae, -26.4, 1.91, 38, 5.5, 2.9, 5.1);
  for (const sign of [-1, 1]) {
    const roof = box(g, teal, -26.4 + sign * 1.5, 3.72, 38, 3.26, 0.19, 5.75);
    roof.rotation.z = -sign * 0.24;
  }
  box(g, teal, -23.62, 1.83, 38, 0.1, 2.04, 2.46);
  for (const z of [37.34, 38.66])
    box(g, 0x94b9b0, -23.55, 2.16, z, 0.11, 0.72, 0.79);
  const mast = new T.Group();
  mast.position.set(-21.65, 0.6, 30.3);
  g.add(mast);
  lathe(
    mast,
    alloy,
    0,
    0,
    0,
    [
      [0.076, 0],
      [0.045, 5.28],
    ],
    14,
  );
  const sock = new T.Group();
  for (let i = 0; i < 5; i++) {
    const segment = piece(
      sock,
      new T.CylinderGeometry(
        0.3 - i * 0.04,
        0.34 - i * 0.04,
        0.29,
        18,
        1,
        true,
      ),
      i % 2 ? butter : coral,
      0.135 + i * 0.286,
      -i * 0.055,
      0,
    );
    segment.rotation.z = -Math.PI / 2 - 0.17;
  }
  return { dock: bake(g), sock };
}
