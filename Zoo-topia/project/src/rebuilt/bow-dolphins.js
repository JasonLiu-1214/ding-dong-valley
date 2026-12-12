import * as T from "three";
import { dolphinSplash } from "./dolphin-splash.js";
import { bake, oval, piece } from "./craft.js";
const back = 0x354b55,
  fin = 0x415963,
  blue = 0x8b9fa5,
  buff = 0xe0bd78,
  belly = 0xe5e4d2;
const sections = [
  [-1.28, 0.015, 0.02, 0.005],
  [-1.1, 0.067, 0.073, -0.03],
  [-0.83, 0.103, 0.129, -0.02],
  [-0.53, 0.159, 0.21, 0.015],
  [-0.24, 0.219, 0.28, 0.04],
  [0.06, 0.255, 0.284, 0.043],
  [0.37, 0.249, 0.267, 0.034],
  [0.62, 0.203, 0.208, 0.036],
  [0.76, 0.158, 0.166, 0.038],
  [0.83, 0.12, 0.108, 0.014],
  [0.89, 0.093, 0.058, -0.002],
  [1.13, 0.058, 0.038, 0.002],
  [1.18, 0.013, 0.017, 0.009],
];
function blade(g, points, thickness, c) {
  const vertices = [],
    indices = [];
  const center = points.reduce(
    (s, p) => s.map((v, i) => v + p[i] / points.length),
    [0, 0, 0],
  );
  for (const p of points) vertices.push(...p);
  vertices.push(
    ...center.map((v, i) => v + thickness[i]),
    ...center.map((v, i) => v - thickness[i]),
  );
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    indices.push(i, j, points.length, j, i, points.length + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    color: c,
    side: T.DoubleSide,
    roughness: 0.48,
  });
  piece(g, geo, material);
}
function animal() {
  const g = new T.Group(),
    skin = new T.Group(),
    pos = [],
    col = [],
    idx = [],
    steps = 48;
  const dark = new T.Color(back),
    pale = new T.Color(belly),
    tawny = new T.Color(buff),
    slate = new T.Color(blue),
    temp = new T.Color();
  const profiles = new T.CatmullRomCurve3(
    sections.map(([z, w, h]) => new T.Vector3(z, w, h)),
  );
  for (let j = 0; j <= 88; j++) {
    const v = profiles.getPoint(j / 88),
      z = v.x,
      at = Math.min(
        sections.length - 2,
        Math.floor((j / 88) * (sections.length - 1)),
      ),
      u = (j / 88) * (sections.length - 1) - at,
      mid = T.MathUtils.lerp(sections[at][3], sections[at + 1][3], u);
    for (let k = 0; k <= steps; k++) {
      const a = (k / steps) * Math.PI * 2,
        y = Math.cos(a),
        x = Math.sin(a);
      pos.push(x * v.y, mid + y * v.z, z);
      const saddle = 0.4 - 0.58 * Math.exp(-((z + 0.035) ** 2) / 0.063);
      temp.copy(slate).lerp(tawny, T.MathUtils.smoothstep(z, -0.12, 0.12));
      temp.lerp(pale, 1 - T.MathUtils.smoothstep(y, -0.69, -0.42));
      temp.lerp(dark, T.MathUtils.smoothstep(y, saddle - 0.1, saddle + 0.03));
      if (z > 0.81)
        temp.lerp(
          dark,
          (1 - T.MathUtils.smoothstep(y, -0.19, 0.1) * 0.26) *
            T.MathUtils.smoothstep(z, 0.81, 0.91),
        );
      col.push(temp.r, temp.g, temp.b);
      if (j < 88 && k < steps) {
        const n = j * (steps + 1) + k;
        idx.push(n, n + 1, n + steps + 1, n + 1, n + steps + 2, n + steps + 1);
      }
    }
  }
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  body.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  body.setIndex(idx);
  body.computeVertexNormals();
  piece(
    skin,
    body,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.39,
    }),
  );
  blade(
    skin,
    [
      [0, 0.24, -0.42],
      [0, 0.35, -0.25],
      [0, 0.54, -0.31],
      [0, 0.64, -0.38],
      [0, 0.61, -0.21],
      [0, 0.47, -0.072],
      [0, 0.29, 0.075],
    ],
    [0.047, 0, 0],
    fin,
  );
  for (const k of [-1, 1]) {
    blade(
      skin,
      [
        [k * 0.16, -0.085, 0.43],
        [k * 0.29, -0.12, 0.3],
        [k * 0.49, -0.19, 0.13],
        [k * 0.54, -0.255, -0.055],
        [k * 0.44, -0.233, -0.037],
        [k * 0.22, -0.135, 0.1],
      ],
      [0, 0.025, 0],
      fin,
    );
    oval(skin, back, k * 0.191, 0.048, 0.62, 0.016, 0.044, 0.074);
    oval(skin, 0x171e22, k * 0.202, 0.053, 0.637, 0.015, 0.022, 0.024);
  }
  oval(skin, back, 0, 0.229, 0.643, 0.039, 0.009, 0.019);
  const main = bake(skin),
    tail = new T.Group();
  for (const k of [-1, 1])
    blade(
      tail,
      [
        [0, 0.01, 0.08],
        [k * 0.18, 0.012, 0.029],
        [k * 0.41, 0.018, -0.13],
        [k * 0.49, 0.001, -0.26],
        [k * 0.38, 0.004, -0.22],
        [k * 0.2, 0.004, -0.19],
        [0, 0.01, -0.2],
      ],
      [0, 0.03, 0],
      fin,
    );
  const flukes = bake(tail);
  flukes.position.z = -1.16;
  g.add(main, flukes);
  return { g, flukes };
}
export function bowDolphins(parent) {
  const sample = new T.Vector3(),
    lead = animal(),
    following = lead.g.clone(),
    pod = new T.Group();
  following.scale.setScalar(0.85);
  parent.add(pod);
  pod.add(lead.g, following);
  const splash = dolphinSplash(pod),
    previous = [null, null];
  let high = false;
  function update(s, night) {
    pod.visible = s.stage === "sailing";
    if (!pod.visible) {
      if (previous[0] !== null) {
        splash.clear();
        previous.fill(null);
      }
      high = false;
      return;
    }
    const t = s.elapsed,
      envelope = Math.min(1, t / 2, (23 - t) / 2);
    for (const [i, g] of [lead.g, following].entries()) {
      const a = t * (i ? 1.83 : 2.13) + i * 2.2,
        breach = Math.sin(a);
      g.position.set(
        5.65 + i * 2.0 + 0.36 * Math.sin(t * 0.54 + i),
        -0.57 + (1.17 * breach + 0.32) * envelope,
        6.2 - i * 1.38 + 0.75 * Math.cos(a),
      );
      g.rotation.set(
        -0.36 * Math.cos(a),
        0.12 * Math.sin(t * 0.7 + i),
        0.16 * Math.sin(a + i),
        "YXZ",
      );
      g.children[1].rotation.x = 0.27 * Math.sin(a * 1.52);
      const y = g.position.y;
      if (previous[i] !== null && previous[i] > -0.06 !== y > -0.06)
        splash.emit(t, g.position.x, s.shipX + g.position.z - 0.43);
      previous[i] = y;
    }
    splash.update(s, night);
    high = lead.g.position.y > 0.36;
  }
  function framed(camera) {
    if (!high || !pod.visible) return false;
    lead.g.getWorldPosition(sample).project(camera);
    return (
      sample.z > 0 &&
      sample.z < 1 &&
      Math.abs(sample.x) < 0.7 &&
      Math.abs(sample.y) < 0.65
    );
  }
  return {
    update,
    framed,
    get high() {
      return high;
    },
    lead: lead.g,
  };
}
