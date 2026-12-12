import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
export const floatNames = ["锦鲤灯船", "云鹤灯船", "月兔灯船"];
export const paperColors = [
  { name: "柿子红", color: 0xe57855 },
  { name: "云水青", color: 0x83cfc0 },
  { name: "杏子金", color: 0xebc373 },
  { name: "藤萝紫", color: 0xc49ac9 },
];
const bamboo = finish(0xedc784, 0.27, 0.42),
  dark = 0x3f5c55,
  hullColor = 0x955b42;
let skinMap;
function paperMap() {
  if (skinMap) return skinMap;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d"),
    rng = seeded(4119);
  g.fillStyle = "#fff1d8";
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 950; i++) {
    g.strokeStyle = i % 2 ? "#a77d4e36" : "#fffffa6b";
    const x = rng() * 256,
      y = rng() * 128;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 2 + rng() * 9, y + rng() * 3 - 1.5);
    g.stroke();
  }
  for (let j = 0; j < 5; j++) {
    g.strokeStyle = "#ad6e4438";
    g.lineWidth = j % 2 ? 1 : 2;
    g.beginPath();
    g.moveTo(0, j * 32);
    g.lineTo(256, j * 32);
    g.stroke();
  }
  skinMap = new T.CanvasTexture(c);
  skinMap.colorSpace = T.SRGBColorSpace;
  skinMap.wrapS = skinMap.wrapT = T.RepeatWrapping;
  return skinMap;
}
const paperPalette = new Map();
function silk(hex) {
  if (paperPalette.has(hex)) return paperPalette.get(hex);
  const material = new T.MeshStandardMaterial({
    map: paperMap(),
    color: hex,
    emissive: hex,
    emissiveMap: paperMap(),
    emissiveIntensity: 0.74,
    roughness: 0.82,
    side: T.DoubleSide,
  });
  paperPalette.set(hex, material);
  return material;
}
function profile(g, coords, depth, mat, xyz, spin = 0) {
  const s = new T.Shape();
  coords.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const m = piece(
    g,
    new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.023,
      bevelThickness: 0.02,
      bevelSegments: 2,
    }),
    mat,
    ...xyz,
  );
  m.rotation.y = spin;
  return m;
}
function boatHull() {
  const g = new T.Group(),
    n = 32,
    verts = [],
    idx = [],
    side = [[], []];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      z = (u - 0.5) * 4.85,
      taper = Math.sin(Math.PI * u) ** 0.65,
      half = 0.103 + 0.7 * taper,
      edge = 0.51 + 0.43 * (1 - taper) ** 1.25;
    const row = [
      [-half, edge],
      [-half * 0.96, 0.26],
      [-half * 0.66, 0.015],
      [0, -0.14],
      [half * 0.66, 0.015],
      [half * 0.96, 0.26],
      [half, edge],
    ];
    for (const [x, y] of row) verts.push(x, y, z);
    for (let j = 0; j < 6 && i < n; j++) {
      const k = i * 7 + j;
      idx.push(k, k + 7, k + 1, k + 1, k + 7, k + 8);
    }
    if (i % 2 === 0)
      for (let j = 0; j < 2; j++) side[j].push([(j ? 1 : -1) * half, edge, z]);
    if (i < n)
      box(
        g,
        i % 4 ? 0xad7755 : 0xa06e4e,
        0,
        0.495,
        z + 0.05,
        half * 1.63,
        0.075,
        0.148,
      );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  for (const start of [0, 7 * n])
    for (let j = 1; j < 6; j++)
      if (start === 0) idx.push(start, start + j, start + j + 1);
      else idx.push(start, start + j + 1, start + j);
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const plank = finish(hullColor).clone();
  plank.side = T.DoubleSide;
  piece(g, geo, plank);
  for (const path of side) {
    wire(g, bamboo, path, 0.048);
    wire(
      g,
      dark,
      path.map(([x, y, z]) => [x * 0.98, y - 0.138, z]),
      0.039,
    );
  }
  for (const z of [-1.6, 1.45]) {
    box(g, dark, 0, 0.62, z, 1.06, 0.13, 0.24);
    for (const x of [-0.51, 0.51])
      lathe(
        g,
        bamboo,
        x,
        0.48,
        z,
        [
          [0.032, 0],
          [0.036, 0.37],
        ],
        10,
      );
  }
  for (const x of [-0.51, 0.51])
    for (const z of [-1.46, 1.38]) {
      wire(
        g,
        bamboo,
        [
          [x, 0.61, z],
          [x, 1.03, z],
          [x * 0.71, 1.13, z],
        ],
        0.022,
      );
      oval(g, silk(0xf4bf6a), x * 0.71, 0.997, z, 0.11, 0.134, 0.113);
      lathe(
        g,
        0xaa6244,
        x * 0.71,
        0.8,
        z,
        [
          [0.019, 0],
          [0.02, 0.09],
        ],
        8,
      );
    }
  return bake(g);
}
function fish(mat) {
  const g = new T.Group(),
    ivory = silk(0xf9dfac);
  oval(g, mat, 0, 1.44, 0.08, 0.53, 0.62, 1.17);
  oval(g, ivory, 0, 1.23, 0.47, 0.465, 0.32, 0.66);
  for (let j = 0; j < 9; j++) {
    const z = -0.9 + j * 0.232,
      sz = Math.sqrt(Math.max(0.02, 1 - ((z - 0.08) / 1.17) ** 2));
    const rib = ring(g, bamboo, 0, 1.44, z, 1, 0.019);
    rib.scale.set(0.532 * sz, 0.624 * sz, 0.76);
  }
  for (const side of [-1, 1]) {
    for (let row = -1; row <= 1; row++)
      for (let col = 0; col < 5; col++) {
        const z = -0.72 + col * 0.232 + (row === 0 ? 0.09 : 0),
          y = 1.49 + row * 0.19,
          path = [];
        for (let k = 0; k <= 5; k++) {
          const a = (Math.PI * k) / 5,
            yy = y + Math.cos(a) * 0.077,
            zz = z - 0.08 * Math.sin(a);
          const xx =
            0.532 *
            Math.sqrt(
              Math.max(
                0.001,
                1 - ((zz - 0.08) / 1.17) ** 2 - ((yy - 1.44) / 0.62) ** 2,
              ),
            );
          path.push([side * (xx + 0.008), yy, zz]);
        }
        wire(g, 0xe8b57e, path, 0.011);
      }
    oval(g, ivory, side * 0.34, 1.61, 0.89, 0.12, 0.138, 0.11);
    oval(g, 0x273d3f, side * 0.423, 1.63, 0.91, 0.069, 0.083, 0.072);
    oval(g, 0xfff2cb, side * 0.463, 1.66, 0.934, 0.026, 0.024, 0.024);
    wire(
      g,
      bamboo,
      [
        [side * 0.13, 1.36, 1.14],
        [side * 0.29, 1.31, 1.28],
        [side * 0.39, 1.35, 1.35],
      ],
      0.019,
    );
    const fin = profile(
      g,
      [
        [0, 0],
        [0.44, 0.17],
        [0.39, -0.1],
        [0.16, -0.27],
      ],
      0.047,
      mat,
      [side * 0.4, 1.41, 0.44],
    );
    fin.rotation.y = side > 0 ? 0.5 : Math.PI - 0.5;
  }
  profile(
    g,
    [
      [0, 0],
      [0.55, 0.46],
      [0.44, 0.05],
      [0.65, -0.28],
      [0.05, -0.22],
    ],
    0.055,
    mat,
    [-0.031, 1.53, -0.92],
    Math.PI / 2,
  );
  profile(
    g,
    [
      [0, 0],
      [0.18, 0.26],
      [0.76, 0.08],
      [0.83, -0.17],
    ],
    0.055,
    mat,
    [-0.025, 1.98, 0.21],
    Math.PI / 2,
  );
  ring(g, 0xc07b4d, 0, 1.38, 1.194, 0.112, 0.029);
  return bake(g);
}
function crane(mat) {
  const g = new T.Group(),
    ivory = silk(0xf4e4bd),
    ink = 0x3d4d52;
  oval(g, ivory, 0, 1.32, -0.12, 0.47, 0.44, 0.92);
  const path = [
    [0, 1.41, 0.43],
    [0, 1.58, 0.6],
    [0, 1.85, 0.69],
    [0, 2.09, 0.59],
    [0, 2.27, 0.61],
    [0, 2.38, 0.77],
  ];
  wire(g, ivory, path, 0.123);
  oval(g, ivory, 0, 2.38, 0.83, 0.174, 0.15, 0.22);
  oval(g, mat, 0, 2.49, 0.81, 0.123, 0.055, 0.146);
  const beak = piece(
    g,
    new T.ConeGeometry(0.079, 0.53, 12),
    bamboo,
    0,
    2.37,
    1.24,
  );
  beak.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    oval(g, ink, side * 0.146, 2.403, 0.91, 0.03, 0.034, 0.034);
    const wing = new T.Group();
    g.add(wing);
    wing.position.set(side * 0.3, 1.52, 0);
    wing.rotation.z = side * 0.56;
    for (let i = 0; i < 6; i++) {
      const x = side * (i * 0.12 + 0.13),
        z = 0.18 - i * 0.13;
      const feather = oval(
        wing,
        i < 3 ? ivory : mat,
        x,
        0.04 + i * 0.035,
        z,
        0.13,
        0.13,
        0.49 + i * 0.033,
      );
      feather.rotation.y = -side * (0.33 + i * 0.074);
      wire(
        wing,
        bamboo,
        [
          [x, 0.15 + i * 0.035, z + 0.25],
          [x + side * 0.1, 0.15 + i * 0.035, z - 0.12],
          [x + side * 0.2, 0.08 + i * 0.035, z - 0.39],
        ],
        0.013,
      );
    }
    wire(
      g,
      bamboo,
      [
        [side * 0.13, 0.53, -0.04],
        [side * 0.13, 0.87, -0.11],
        [side * 0.16, 1.14, 0.018],
      ],
      0.034,
    );
  }
  return bake(g);
}
function moonRabbit(mat) {
  const g = new T.Group(),
    shape = new T.Shape();
  shape.moveTo(0.34, 1.02);
  shape.bezierCurveTo(-1.04, 0.98, -1.21, -0.82, -0.11, -0.99);
  shape.bezierCurveTo(0.49, -1.1, 0.88, -0.72, 1, -0.35);
  shape.bezierCurveTo(0.5, -0.7, -0.23, -0.65, -0.42, -0.02);
  shape.bezierCurveTo(-0.61, 0.42, -0.11, 0.91, 0.34, 1.02);
  const m = piece(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: 0.15,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 3,
      curveSegments: 28,
    }),
    mat,
    -0.09,
    1.66,
    0,
  );
  m.rotation.y = Math.PI / 2;
  const ivory = silk(0xf5dfbe);
  oval(g, ivory, 0, 1.19, 0.24, 0.29, 0.35, 0.27);
  oval(g, ivory, 0, 1.66, 0.38, 0.32, 0.3, 0.3);
  for (const side of [-1, 1]) {
    const ear = oval(g, ivory, side * 0.134, 2.04, 0.33, 0.093, 0.32, 0.09);
    ear.rotation.z = -side * 0.21;
    oval(
      g,
      silk(0xe1a78b),
      side * 0.144,
      2.04,
      0.4,
      0.046,
      0.23,
      0.035,
    ).rotation.z = ear.rotation.z;
    oval(g, 0x4a3936, side * 0.177, 1.7, 0.615, 0.032, 0.048, 0.026);
  }
  oval(g, 0x9c655f, 0, 1.59, 0.66, 0.046, 0.03, 0.027);
  for (let j = 0; j < 7; j++) {
    const y = 0.84 + j * 0.239;
    const a = (j / 6) * Math.PI * 0.9;
    oval(g, 0xf8bf78, 0.1, y, 0.66 * Math.sin(a) + 0.13, 0.029, 0.029, 0.029);
  }
  return bake(g);
}
function pennant(index) {
  const g = new T.Group();
  lathe(
    g,
    bamboo,
    0,
    0.65,
    -1.72,
    [
      [0.034, 0],
      [0.028, 1.24],
    ],
    12,
  );
  const tints = [0xe7a663, 0x8dc6ce, 0xe7aa9d],
    badge = silk(tints[index]);
  profile(
    g,
    [
      [0, 0],
      [0.58, -0.07],
      [0.43, -0.22],
      [0.57, -0.31],
      [0, -0.28],
    ],
    0.02,
    badge,
    [0, 1.84, -1.73],
    0.57,
  );
  if (index === 0) ring(g, 0xf8dc9a, 0.19, 1.68, -1.81, 0.074, 0.017);
  else if (index === 1) box(g, 0xffe7b2, 0.2, 1.68, -1.81, 0.28, 0.042, 0.045);
  else oval(g, 0xfff0bd, 0.2, 1.68, -1.81, 0.066, 0.09, 0.042);
  return bake(g);
}
export function makeFestivalFloat(index) {
  const root = boatHull(),
    mat = silk(paperColors[index].color).clone(),
    figure = [fish, crane, moonRabbit][index](mat),
    flag = pennant(index);
  root.add(figure, flag);
  flag.visible = false;
  for (const z of [-0.63, 0.69])
    lathe(
      root,
      bamboo,
      0,
      0.52,
      z,
      [
        [0.041, 0],
        [0.045, 0.56],
      ],
      12,
    );
  const tint = (i) => {
    mat.color.setHex(paperColors[i].color);
    mat.emissive.copy(mat.color);
  };
  return { root, flag, figure, tint };
}
function lotusPetal() {
  const points = [],
    index = [],
    rows = 10,
    cols = 6;
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const h = r / rows,
        u = (c / cols) * 2 - 1,
        spread = Math.sin(h * Math.PI) ** 0.72;
      points.push(
        u * spread * 0.123,
        0.055 + h * h * 0.186 + (1 - u * u) * spread * 0.035,
        0.064 + 0.295 * h + u * u * 0.034 * spread,
      );
      if (r < rows && c < cols) {
        const i = r * (cols + 1) + c;
        index.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const uv = [];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) uv.push(c / cols, r / rows);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}
export function flowerLight() {
  const g = new T.Group(),
    rose = silk(0xed8e9e),
    inner = silk(0xffb9ab),
    petal = lotusPetal();
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 8; i++) {
      const m = piece(g, petal, k ? inner : rose);
      m.rotation.y = ((i + k * 0.5) * Math.PI) / 4;
      if (k) {
        m.scale.set(0.73, 1.34, 0.69);
        m.position.y = 0.021;
      }
    }
  oval(g, 0x718b69, 0, 0.042, 0, 0.32, 0.032, 0.31);
  lathe(
    g,
    0xdeab70,
    0,
    0.07,
    0,
    [
      [0.073, 0],
      [0.1, 0.041],
      [0.08, 0.063],
    ],
    16,
  );
  const fire = lathe(
    g,
    silk(0xffd37e),
    0,
    0.13,
    0,
    [
      [0.015, 0],
      [0.05, 0.041],
      [0.035, 0.095],
      [0.002, 0.174],
    ],
    18,
  );
  fire.rotation.z = 0.08;
  return bake(g);
}
