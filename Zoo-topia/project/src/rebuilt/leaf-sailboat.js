import * as T from "three";
import { bake, box, piece, wire } from "./craft.js";
// A bark sliver, a twig mast and a veined leaf. The hull bottom rides just
// below the simulated surface, with the bow pointing along local +Z.
export function leafSailboat() {
  const root = new T.Group(),
    g = new T.Group(),
    p = [],
    idx = [],
    rows = 11,
    cols = 10;
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k <= cols; k++) {
      const u = (k / cols) * 2 - 1,
        v = j / rows,
        l = Math.sin(Math.PI * v) ** 0.73,
        w = 0.079 * (0.08 + 0.92 * l),
        n = p.length / 3;
      p.push(
        u * w,
        -0.031 * (1 - u * u) * l + 0.012 * (1 - l),
        -0.13 + v * 0.3,
      );
      if (j < rows && k < cols)
        idx.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2);
    }
  const hull = new T.BufferGeometry();
  hull.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();
  piece(
    g,
    hull,
    new T.MeshStandardMaterial({
      color: 0x985f39,
      roughness: 0.94,
      side: T.DoubleSide,
    }),
  );
  for (const side of [-1, 1]) {
    const rim = [];
    for (let k = 0; k <= 8; k++) {
      const f = k / 8,
        l = Math.sin(Math.PI * f) ** 0.73;
      rim.push([
        side * 0.079 * (0.08 + 0.92 * l),
        0.012 * (1 - l) + 0.004,
        -0.13 + f * 0.3,
      ]);
    }
    wire(g, 0xc49361, rim, 0.007);
  }
  box(g, 0xbe956b, 0, -0.002, -0.017, 0.132, 0.012, 0.022);
  const mast = [
    [0, -0.012, -0.016],
    [0.005, 0.13, -0.012],
    [0.017, 0.26, -0.02],
  ];
  wire(g, 0x98744b, mast, 0.0066);
  const points = [],
    tris = [],
    colors = [],
    dark = new T.Color(0x698548),
    gold = new T.Color(0xbac156),
    tint = new T.Color();
  function leaf(u, v) {
    const w =
      Math.pow(Math.sin(Math.PI * v), 0.77) *
      0.096 *
      (0.98 + 0.025 * Math.cos(v * 54));
    return [
      0.005 + u * w + 0.014 * v,
      0.045 + 0.194 * v,
      -0.012 +
        0.011 * Math.sin(v * 4) +
        0.029 * (1 - u * u) * Math.sin(Math.PI * v) +
        0.02 * u,
    ];
  }
  for (let j = 0; j <= 18; j++)
    for (let i = 0; i <= 8; i++) {
      const u = i / 4 - 1,
        v = j / 18,
        n = points.length / 3;
      points.push(...leaf(u, v));
      tint.copy(dark).lerp(gold, 0.2 + 0.54 * v + 0.19 * Math.abs(u));
      colors.push(tint.r, tint.g, tint.b);
      if (j < 18 && i < 8) tris.push(n, n + 9, n + 1, n + 1, n + 9, n + 10);
    }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geom.setIndex(tris);
  geom.computeVertexNormals();
  piece(
    g,
    geom,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.81,
    }),
  );
  wire(
    g,
    0xdaca85,
    Array.from({ length: 8 }, (_, i) => {
      const p = leaf(0, i / 7);
      p[2] += 0.002;
      return p;
    }),
    0.0019,
  );
  for (const side of [-1, 1])
    for (const v of [0.17, 0.34, 0.52, 0.7])
      wire(
        g,
        0xb0bb73,
        [
          [0, v],
          [side * 0.43, v + 0.075],
          [side * 0.82, v + 0.125],
        ].map(([x, y]) => {
          const p = leaf(x, y);
          p[2] += 0.002;
          return p;
        }),
        0.0011,
      );
  wire(
    g,
    0xb86e55,
    [
      [0.013, 0.234, -0.02],
      [-0.012, 0.231, -0.013],
      [0.002, 0.232, 0.01],
      [0.018, 0.239, -0.01],
    ],
    0.003,
  );
  root.add(bake(g));
  root.visible = false;
  return root;
}
