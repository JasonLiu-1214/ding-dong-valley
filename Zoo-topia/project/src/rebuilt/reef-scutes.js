import * as T from "three";
// Clip each scute to its neighbors, then fit the polygon to the curved shell.
function clip(outline, nx, nz, d) {
  const clipped = [];
  for (let j = 0; j < outline.length; j++) {
    const a = outline[j],
      b = outline[(j + 1) % outline.length],
      va = nx * a[0] + nz * a[1] - d,
      vb = nx * b[0] + nz * b[1] - d;
    if (va <= 0) clipped.push(a);
    if (va < 0 !== vb < 0) {
      const f = va / (va - vb);
      clipped.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
  }
  return clipped;
}
export function turtleShell() {
  const bound = Array.from({ length: 60 }, (_, i) => [
      0.98 * Math.cos((i * Math.PI) / 30),
      0.98 * Math.sin((i * Math.PI) / 30),
    ]),
    seeds = [];
  for (let i = -2; i <= 2; i++) seeds.push([0, i * 0.315]);
  for (const sign of [-1, 1])
    for (const z of [-0.56, -0.18, 0.19, 0.56])
      seeds.push([sign * (0.51 - 0.1 * Math.abs(z)), z]);
  for (let i = 0; i < 21; i++) {
    const a = (i * Math.PI * 2) / 21;
    seeds.push([0.914 * Math.cos(a), 0.914 * Math.sin(a)]);
  }
  const pos = [],
    colors = [],
    index = [],
    c = new T.Color(),
    palette = [0x8a8e58, 0x78864f, 0x85915d, 0x9c975c, 0x7d8658];
  seeds.forEach(([x, z], i) => {
    let poly = bound;
    seeds.forEach(([bx, bz], j) => {
      if (j !== i)
        poly = clip(
          poly,
          bx - x,
          bz - z,
          (bx * bx + bz * bz - x * x - z * z) * 0.5,
        );
    });
    const n = poly.length,
      base = pos.length / 3;
    c.setHex(palette[i % 5]);
    for (let layer = 0; layer <= 5; layer++)
      for (const [bx, bz] of poly) {
        const f = layer * 0.194,
          px = x + (bx - x) * f,
          pz = z + (bz - z) * f,
          norm = Math.sqrt(Math.max(0, 1 - px * px - pz * pz));
        pos.push(
          px * 0.54,
          0.052 + 0.312 * norm + 0.004 * Math.sin(f * 14),
          -0.03 + pz * 0.81,
        );
        const light = 0.91 + 0.09 * norm + 0.035 * Math.cos(layer * 2.1);
        colors.push(c.r * light, c.g * light, c.b * light);
      }
    for (let layer = 0; layer < 5; layer++)
      for (let j = 0; j < n; j++) {
        const a = base + layer * n + j,
          b = base + layer * n + ((j + 1) % n);
        index.push(a, a + n, b, b, a + n, b + n);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.63,
    }),
  );
}
