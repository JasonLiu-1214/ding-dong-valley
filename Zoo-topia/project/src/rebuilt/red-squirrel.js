import * as T from "three";
import { bake, oval, piece, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
const fur = 0xa5552e,
  copper = 0xc97940,
  cream = 0xf0d8aa,
  brown = 0x764027,
  paw = 0xa96643;
function furTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d"),
    r = seeded(92085);
  g.fillStyle = "#f6f3ea";
  g.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 11500; j++) {
    const x = r() * 256,
      y = r() * 256,
      d = 2 + r() ** 2 * 13,
      lean = Math.sin(x * 0.035) * 1.4 + r() - 0.5;
    g.strokeStyle =
      r() > 0.47 ? "rgba(111,83,61,.17)" : "rgba(255,255,250,.69)";
    g.lineWidth = 0.42 + r() * 0.58;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + lean * 0.8, y + d * 0.4, x + lean, y + d);
    g.stroke();
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
function pelt(group, sections, material, coat) {
  const pos = [],
    colors = [],
    uv = [],
    idx = [],
    n = 38,
    c = new T.Color();
  // Horizontal sections describe the pear-shaped body, then taper towards its muzzle.
  for (const [j, [y, z, w, d]] of sections.entries())
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        x = Math.sin(a),
        front = Math.cos(a);
      pos.push(w * x, y, z + front * d);
      uv.push(i / n, j / (sections.length - 1));
      c.copy(coat(a, front, j / (sections.length - 1))).multiplyScalar(
        0.984 + 0.027 * Math.sin(a * 19 + j * 0.65),
      );
      colors.push(c.r, c.g, c.b);
      if (i < n && j < sections.length - 1) {
        const v = j * (n + 1) + i;
        idx.push(v, v + 1, v + n + 1, v + 1, v + n + 2, v + n + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  piece(group, g, material);
}
function plumage(map) {
  const tail = new T.Group(),
    path = new T.CatmullRomCurve3(
      [
        [0, 0.14, -0.13],
        [0.015, 0.22, -0.32],
        [0.028, 0.35, -0.48],
        [0.04, 0.53, -0.46],
        [0.018, 0.68, -0.35],
        [-0.018, 0.76, -0.24],
        [-0.046, 0.77, -0.15],
      ].map((v) => new T.Vector3(...v)),
    );
  const geom = [],
    col = [],
    ix = [],
    rng = seeded(415783),
    rgb = new T.Color(),
    rad = (t) => 0.01 + 0.113 * Math.pow(Math.sin(Math.PI * t), 0.67);
  function at(t, a, f = 1) {
    const p = path.getPoint(t),
      tangent = path.getTangent(t),
      w = rad(t) * f;
    const cross = new T.Vector3()
      .crossVectors(new T.Vector3(1, 0, 0), tangent)
      .normalize();
    return p
      .addScaledVector(cross, w * Math.cos(a))
      .add(new T.Vector3(w * 0.77 * Math.sin(a), 0, 0));
  }
  for (let j = 0; j <= 34; j++)
    for (let i = 0; i <= 28; i++) {
      const t = j / 34,
        a = (i / 28) * 2 * Math.PI,
        p = at(t, a);
      geom.push(p.x, p.y, p.z);
      rgb
        .set(0xbd6b3c)
        .lerp(
          new T.Color(0x79452e),
          0.18 + 0.24 * (1 + Math.cos(a + 2 * t)) * 0.5,
        );
      col.push(rgb.r, rgb.g, rgb.b);
      if (j < 34 && i < 28) {
        const n = j * 29 + i;
        ix.push(n, n + 29, n + 1, n + 1, n + 29, n + 30);
      }
    }
  const strands = [],
    tints = [];
  for (let j = 0; j < 1900; j++) {
    const t = rng() * 0.96,
      a = rng() * 2 * Math.PI,
      length = 0.042 + rng() * 0.12,
      angle = (rng() - 0.5) * 0.13,
      puff = 1.04 + rng() * 0.22;
    const shade = new T.Color(
      [0xac6339, 0xc77943, 0xc08751, 0xa66440, 0xcf8c58][j % 5],
    );
    const start = at(t, a, 0.92),
      mid = at(Math.min(0.997, t + length * 0.61), a + angle * 0.6, puff),
      end = at(Math.min(1, t + length), a + angle, puff * 0.96);
    strands.push(
      ...start.toArray(),
      ...mid.toArray(),
      ...mid.toArray(),
      ...end.toArray(),
    );
    for (let k = 0; k < 4; k++) tints.push(shade.r, shade.g, shade.b);
  }
  const threads = new T.BufferGeometry();
  threads.setAttribute("position", new T.Float32BufferAttribute(strands, 3));
  threads.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  tail.add(
    new T.LineSegments(
      threads,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
      }),
    ),
  );
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(geom, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  const uv = [];
  for (let j = 0; j <= 34; j++)
    for (let i = 0; i <= 28; i++) uv.push(i / 28, j / 34);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  piece(
    tail,
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      roughness: 0.94,
      side: T.DoubleSide,
    }),
  );
  return tail;
}
export function hazelnut() {
  const g = new T.Group(),
    shell = 0xa56338,
    mat = 0xc48c58;
  const n = oval(g, shell, 0, 0, 0, 0.053, 0.06, 0.05);
  n.rotation.z = 0.12;
  oval(g, 0xd6b07e, 0, -0.041, 0, 0.042, 0.018, 0.041);
  for (let j = 0; j < 12; j++) {
    const a = (Math.PI * 2 * j) / 12;
    const points = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        ph = -0.79 + t * 2.26;
      points.push([
        Math.sin(a) * Math.cos(ph) * 0.053,
        0.059 * Math.sin(ph),
        Math.cos(a) * Math.cos(ph) * 0.05,
      ]);
    }
    wire(g, mat, points, 0.0008);
  }
  return bake(g);
}
export function redSquirrel() {
  const root = new T.Group(),
    body = new T.Group(),
    coat = new T.Group(),
    head = new T.Group(),
    face = new T.Group(),
    legs = [],
    arms = [],
    ears = [];
  const map = furTexture();
  const hair = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.88,
    side: T.DoubleSide,
  });
  const season = { value: 0 };
  hair.onBeforeCompile = (shader) => {
    shader.uniforms.coldCoat = season;
    shader.fragmentShader =
      "uniform float coldCoat;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float warmth=dot(diffuseColor.rgb,vec3(.30,.58,.12));
      diffuseColor.rgb=mix(diffuseColor.rgb,warmth*vec3(1.08,1.02,.91),coldCoat*.42);`,
      );
  };
  const russet = new T.Color(fur),
    light = new T.Color(cream),
    warm = new T.Color(copper),
    blend = new T.Color();
  pelt(
    coat,
    [
      [0.085, -0.08, 0.04, 0.048],
      [0.12, -0.075, 0.13, 0.15],
      [0.19, -0.073, 0.164, 0.191],
      [0.28, -0.055, 0.142, 0.178],
      [0.37, -0.01, 0.112, 0.135],
      [0.445, 0.032, 0.087, 0.096],
      [0.474, 0.042, 0.035, 0.042],
    ],
    hair,
    (_, front, t) =>
      blend
        .copy(russet)
        .lerp(warm, 0.3 * t)
        .lerp(
          light,
          T.MathUtils.smoothstep(front, 0.53, 0.86) *
            Math.sin(Math.PI * t) ** 0.42,
        ),
  );
  body.add(bake(coat));
  pelt(
    face,
    [
      [-0.089, 0.065, 0.038, 0.035],
      [-0.063, 0.057, 0.098, 0.117],
      [-0.006, 0.032, 0.117, 0.168],
      [0.063, 0.002, 0.13, 0.142],
      [0.115, -0.008, 0.108, 0.107],
      [0.147, -0.013, 0.06, 0.065],
      [0.157, -0.018, 0.025, 0.03],
    ],
    hair,
    (_, front, t) =>
      blend
        .copy(warm)
        .lerp(russet, 0.32 + t * 0.42)
        .lerp(light, T.MathUtils.smoothstep(front, 0.51, 0.9) * (1 - t) * 0.83),
  );
  oval(face, 0x5a3731, 0, 0.008, 0.198, 0.032, 0.019, 0.021);
  for (const side of [-1, 1]) {
    const eye = oval(
      face,
      0x382c26,
      side * 0.105,
      0.048,
      0.092,
      0.032,
      0.037,
      0.033,
    );
    eye.material = eye.material.clone();
    eye.material.roughness = 0.19;
    oval(face, 0xffedcd, side * 0.126, 0.063, 0.106, 0.006, 0.007, 0.006);
    oval(face, cream, side * 0.049, -0.018, 0.16, 0.051, 0.029, 0.035);
    for (let k = 0; k < 3; k++)
      wire(
        face,
        0x785c4c,
        [
          [side * 0.05, -0.003 + k * 0.007, 0.171],
          [side * 0.106, 0.003 + k * 0.012, 0.178],
          [side * (0.155 + 0.015 * k), 0.013 + k * 0.012, 0.166 + k * 0.01],
        ],
        0.0012,
      );
    const ear = new T.Group();
    ear.position.set(side * 0.076, 0.101, -0.039);
    ear.rotation.z = -side * 0.16;
    pelt(
      ear,
      [
        [0, 0, 0.037, 0.026],
        [0.055, 0, 0.042, 0.026],
        [0.1, -0.002, 0.027, 0.016],
        [0.145, -0.009, 0.011, 0.008],
        [0.161, -0.011, 0.001, 0.001],
      ],
      hair,
      (_, f, t) =>
        blend
          .copy(russet)
          .lerp(
            new T.Color(0xe5a37d),
            T.MathUtils.smoothstep(f, 0.54, 0.97) * (1 - t * 0.6),
          ),
    );
    for (let j = 0; j < 6; j++) {
      const t = j / 5;
      wire(
        ear,
        j % 2 ? brown : fur,
        [
          [0.025 * (t - 0.5), 0.096, -0.004],
          [0.023 * (t - 0.5), 0.149 + t * 0.012, -0.012],
          [
            0.027 * (t - 0.5) + side * 0.005,
            0.16 + 0.033 * Math.sin(Math.PI * t),
            -0.018 - t * 0.009,
          ],
        ],
        0.00165,
      );
    }
    const posedEar = bake(ear);
    posedEar.position.copy(ear.position);
    posedEar.rotation.copy(ear.rotation);
    head.add(posedEar);
    ears.push(posedEar);
    const leg = new T.Group(),
      raw = new T.Group();
    leg.position.set(side * 0.103, 0.174, -0.073);
    oval(raw, fur, 0, 0, 0, 0.083, 0.105, 0.105);
    oval(raw, paw, 0.007 * side, -0.115, 0.069, 0.045, 0.032, 0.11);
    for (let j = 0; j < 3; j++)
      oval(
        raw,
        paw,
        side * 0.012 + (j - 1) * 0.02,
        -0.116,
        0.137,
        0.012,
        0.014,
        0.056,
      );
    leg.add(bake(raw));
    legs.push(leg);
    body.add(leg);
    const arm = new T.Group(),
      limb = new T.Group();
    arm.position.set(side * 0.085, 0.342, 0.036);
    wire(
      limb,
      copper,
      [
        [0, 0, 0],
        [side * 0.011, -0.053, 0.025],
        [-side * 0.017, -0.079, 0.077],
        [-side * 0.035, -0.062, 0.104],
      ],
      0.024,
    );
    oval(limb, paw, -side * 0.034, -0.06, 0.108, 0.02, 0.022, 0.029);
    for (let j = 0; j < 3; j++)
      wire(
        limb,
        paw,
        [
          [-side * 0.037 + (j - 1) * 0.008, -0.052, 0.119],
          [-side * 0.039 + (j - 1) * 0.008, -0.043, 0.134],
        ],
        0.0035,
      );
    arm.add(bake(limb));
    arms.push(arm);
    body.add(arm);
  }
  head.position.set(0, 0.411, 0.083);
  head.add(bake(face));
  body.add(head);
  const plume = plumage(map),
    nut = hazelnut();
  nut.scale.setScalar(0.87);
  nut.position.set(0, 0.304, 0.167);
  body.add(plume, nut);
  root.add(body);
  return {
    root,
    update(s) {
      season.value = s.snow;
      for (const [i, ear] of ears.entries()) {
        ear.scale.y = 0.85 + s.snow * 0.29;
        ear.rotation.x = 0.036 * Math.sin(s.time * 2.6 + i * 1.2);
      }
      const run = s.phase === "run",
        dig = s.phase === "bury" || s.phase === "uncover",
        sniff = s.phase === "sniff" || s.phase === "pick",
        eat = s.phase === "eat";
      const lean = dig
        ? 0.58 * Math.sin(s.action * Math.PI)
        : sniff
          ? 0.49 * Math.sin(s.action * Math.PI)
          : run
            ? 0.33
            : 0.02;
      body.position.y = s.hop + 0.007 * Math.sin(s.time * 2.6);
      body.rotation.x = lean + (run ? s.action * 0.08 : 0);
      head.rotation.y = run ? 0 : 0.17 * Math.sin(s.time * 1.6);
      head.rotation.x =
        (eat
          ? 0.12 * Math.sin(s.time * 12)
          : sniff
            ? 0.1 * Math.sin(s.time * 11)
            : -0.07) -
        lean * 0.23;
      plume.rotation.x =
        -lean * 0.7 + 0.057 * Math.sin(s.time * (run ? 10 : 2.7));
      plume.rotation.z = 0.081 * Math.sin(s.time * 1.9);
      for (let k = 0; k < 2; k++) {
        legs[k].rotation.x = run ? s.action * 0.62 : 0;
        arms[k].rotation.x = run
          ? -s.action * 0.6
          : dig
            ? Math.sin(s.time * 16 + k * Math.PI) * 0.6
            : eat
              ? -0.32 + 0.12 * Math.sin(s.time * 12)
              : s.holding
                ? -0.22
                : 0;
      }
      nut.visible = s.holding;
      nut.position.y = eat ? 0.337 : 0.304;
    },
  };
}
