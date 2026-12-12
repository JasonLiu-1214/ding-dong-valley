import * as T from "three";
import { bake, oval, wire } from "./craft.js";
const rings = [
  // Longitudinal station, half-width, half-height, spine height (metres).
  [-5.65, 0.22, 0.26, -0.13],
  [-4.75, 0.33, 0.47, -0.13],
  [-3.8, 0.49, 0.66, -0.13],
  [-2.9, 0.81, 0.89, -0.09],
  [-1.65, 1.18, 1.16, -0.01],
  [-0.4, 1.4, 1.31, 0.04],
  [1.0, 1.48, 1.25, 0.07],
  [2.1, 1.39, 1.08, 0.09],
  [3.15, 1.18, 0.85, 0.13],
  [4.05, 0.92, 0.63, 0.13],
  [4.84, 0.62, 0.43, 0.14],
  [5.27, 0.31, 0.26, 0.15],
  [5.46, 0.055, 0.06, 0.16],
];
function section(z) {
  let i = 0;
  while (i < rings.length - 2 && rings[i + 1][0] < z) i++;
  const a = rings[i],
    b = rings[i + 1],
    f = T.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map((k) => T.MathUtils.lerp(a[k], b[k], f));
}
function skin(z, angle) {
  const [w, h, y] = section(z),
    sn = Math.sin(angle),
    cs = Math.cos(angle);
  return [sn * w, y + cs * h, z];
}
function torso() {
  const pos = [],
    color = [],
    idx = [],
    dark = new T.Color(0x273f4c),
    light = new T.Color(0xc9d1c6),
    t = new T.Color();
  const rows = 81,
    cols = 48;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const z = T.MathUtils.lerp(rings[0][0], rings.at(-1)[0], j / rows),
        a = (i / cols) * Math.PI * 2,
        [x, y] = skin(z, a);
      pos.push(x, y, z);
      const side = Math.cos(a),
        mottle =
          0.5 +
          0.2 * Math.sin(z * 2 + x * 6) +
          0.17 * Math.sin(x * 12 - y * 6 + z * 2.9) +
          0.12 * Math.sin(z * 13.7 + x * 7.1);
      const white = T.MathUtils.smoothstep(-side + 0.17 * mottle, 0.48, 0.89);
      t.copy(dark)
        .lerp(light, white)
        .multiplyScalar(0.83 + 0.25 * mottle);
      color.push(t.r, t.g, t.b);
      if (j < rows && i < cols) {
        const n = j * (cols + 1) + i;
        idx.push(n, n + cols + 1, n + 1, n + 1, n + cols + 1, n + cols + 2);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.57,
      metalness: 0.075,
      side: T.DoubleSide,
    }),
  );
}
// Closed, cambered fins with pale ventral pigmentation and a scalloped trailing edge.
function foil(sections, dorsal = false) {
  const pos = [],
    colors = [],
    idx = [],
    c = new T.Color(),
    columns = 12;
  for (let j = 0; j < sections.length; j++) {
    const [x, y, z, chord, thickness] = sections[j];
    for (let i = 0; i < columns; i++) {
      const a = (i / columns) * 2 * Math.PI,
        cs = Math.cos(a),
        sn = Math.sin(a),
        offset = chord * cs;
      const bump = sn * thickness - 0.045 * cs * cs;
      pos.push(x + (dorsal ? bump : 0), y + (dorsal ? 0 : bump), z + offset);
      const blotch =
        Math.abs((Math.abs(x) - 1.53) * 1.8) + Math.abs((z + 0.56) * 2.7) <
        0.45;
      const darkEdge =
        Math.abs(cs) > 0.83 + 0.055 * Math.sin(x * 9) || Math.abs(x) > 2.46;
      c.setHex(
        dorsal || sn > -0.12
          ? 0x394e5c
          : blotch || darkEdge
            ? 0x45555b
            : 0xdde1d4,
      );
      colors.push(c.r, c.g, c.b);
      if (j < sections.length - 1) {
        const n = j * columns + i,
          next = j * columns + ((i + 1) % columns);
        idx.push(n, next, n + columns, next, next + columns, n + columns);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.45,
    }),
  );
}
export function makeHumpback() {
  const root = new T.Group(),
    detail = new T.Group(),
    tail = new T.Group();
  root.add(torso(), tail);
  tail.position.set(0, -0.13, -5.54);
  const fins = [];
  for (const s of [-1, 1]) {
    const flipper = foil([
      [0, 0, 0, 0.48, 0.19],
      [s * 0.66, -0.12, -0.05, 0.55, 0.17],
      [s * 1.4, -0.23, -0.26, 0.52, 0.14],
      [s * 2.14, -0.27, -0.54, 0.44, 0.105],
      [s * 2.73, -0.24, -0.92, 0.33, 0.08],
      [s * 3.21, -0.16, -1.31, 0.2, 0.047],
      [s * 3.53, -0.11, -1.58, 0.025, 0.015],
    ]);
    const shoulder = new T.Group();
    shoulder.position.set(s * 1.15, -0.29, 1.03);
    shoulder.add(flipper);
    root.add(shoulder);
    fins.push(shoulder);
    const blade = [];
    for (let i = 0; i <= 22; i++) {
      const u = i / 22,
        shape = Math.sin(Math.PI * u) ** 0.74,
        notch = 0.18 * Math.exp(-u * u * 300);
      blade.push([
        s * (0.035 + 2.67 * u),
        0.05 + 0.31 * u * u,
        -u * 0.87 + 0.12 * shape,
        0.095 +
          0.65 * shape +
          0.1 * (1 - u) -
          notch +
          0.035 * Math.sin(u * 53) * shape,
        0.02 + 0.12 * shape,
      ]);
    }
    tail.add(foil(blade));
    const [w, h, cy] = section(2.05);
    oval(detail, 0x2b353a, s * w * 0.977, cy + 0.1, 2.05, 0.072, 0.083, 0.145);
    oval(
      detail,
      0x111e26,
      s * (w + 0.02),
      cy + 0.106,
      2.06,
      0.034,
      0.056,
      0.085,
    );
    oval(
      detail,
      0xb6c5c4,
      s * (w + 0.049),
      cy + 0.13,
      2.092,
      0.012,
      0.014,
      0.023,
    );
    wire(
      detail,
      0x303b42,
      Array.from({ length: 14 }, (_, i) => {
        const u = i / 13,
          z = 2.24 + 3.1 * u,
          [w, h, cy] = section(z);
        return [s * w * (0.965 + 0.023 * Math.sin(u * 4)), cy - 0.18 * h, z];
      }),
      0.022,
    );
    for (let j = 0; j < 8; j++) {
      const z = 2.4 + j * 0.37,
        a = s * (0.81 + 0.055 * Math.sin(j * 2.2)),
        [x, y] = skin(z, a);
      oval(
        detail,
        0x586468,
        x,
        y + 0.015,
        z,
        0.085 + 0.022 * (j % 3),
        0.078,
        0.105,
      );
    }
    for (let j = 0; j < 6; j++)
      wire(
        detail,
        0x9daaa8,
        Array.from({ length: 14 }, (_, i) =>
          skin(
            0.3 + i * 0.345,
            s * (2.05 + j * 0.15 + 0.08 * Math.sin(i * 0.2)),
          ),
        ),
        0.015,
      );
    oval(
      detail,
      0x23373b,
      s * 0.14,
      section(3.0)[1] + section(3.0)[2] + 0.014,
      3.0,
      0.068,
      0.024,
      0.18,
    ).rotation.y = s * 0.23;
  }
  for (let i = 0; i < 7; i++) {
    const z = 3 + i * 0.32,
      [x, y] = skin(z, 0);
    oval(detail, 0x58656b, x, y + 0.019, z, 0.07, 0.065, 0.088);
  }
  root.add(
    foil(
      [
        [0, 0.7, -2.78, 0.63, 0.15],
        [0, 1.02, -2.89, 0.43, 0.11],
        [0, 1.25, -3.11, 0.24, 0.077],
        [0, 1.47, -3.23, 0.033, 0.022],
      ],
      true,
    ),
  );
  root.add(bake(detail));
  return { root, tail, fins };
}
