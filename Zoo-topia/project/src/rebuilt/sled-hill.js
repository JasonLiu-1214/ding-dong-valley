import * as T from "three";
import { seeded } from "./sculpt.js";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { indexed } from "./garden-terrain.js";

export const finishLine = 70;
export const runs = ["松铃小径", "蓝冰拱门"];
export const bellStops = [20, 36, 53];
export const bellOffsets = [-0.85, 0.95, -0.66];
const clamp = T.MathUtils.clamp;
export function trackX(d, route) {
  const fork = Math.sin(Math.PI * clamp((d - 5) / 57, 0, 1)) ** 2;
  return (
    1.7 * Math.sin(d * 0.106) +
    0.8 * Math.sin(d * 0.19) +
    (route === 1 ? 1 : -1) * 6.4 * fork
  );
}
export function snowY(x, d) {
  const trail = Math.min(
    Math.abs(x - trackX(d, 0)),
    Math.abs(x - trackX(d, 1)),
  );
  const wild = T.MathUtils.smoothstep(trail, 1.4, 7);
  return (
    5.6 -
    0.105 * d +
    0.46 * Math.cos(d * 0.083) +
    0.1 * Math.sin(d * 0.24) +
    wild *
      (0.34 +
        0.32 * Math.sin(x * 0.46 + d * 0.15) +
        0.18 * Math.cos(x * 0.29 - d * 0.31)) +
    0.025 * Math.sin(x * 0.57 + d * 0.13)
  );
}
export function snowSky(scene, rng) {
  scene.fog = new T.FogExp2(0xb6c9de, 0.0062);
  const sky = new T.Mesh(
    new T.SphereGeometry(190, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new T.Color(0x455f94) },
        bottom: { value: new T.Color(0xf5d6bf) },
        mid: { value: new T.Color(0xb3cde0) },
      },
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: `varying vec3 dir; uniform vec3 top;uniform vec3 bottom;uniform vec3 mid;void main(){
      float h=normalize(dir).y;vec3 tint=mix(bottom,mid,smoothstep(-.04,.16,h));gl_FragColor=vec4(mix(tint,top,smoothstep(.12,.76,h)),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.position.z = -34;
  scene.add(sky);
  // Continuous jagged ridges with a snow line that follows each individual peak.
  for (let layer = 0; layer < 2; layer++) {
    const p = [],
      c = [],
      idx = [],
      n = 92;
    const ridge = new T.Color(layer ? 0x8093ae : 0xb1abcd),
      cap = new T.Color(layer ? 0xecdae1 : 0xffdfd2);
    for (let i = 0; i <= n; i++) {
      const a = (i * 2 * Math.PI) / n,
        r = layer ? 88 : 110;
      const peak =
        8 +
        6 * Math.abs(Math.sin(a * 7 + layer)) +
        5 * Math.abs(Math.sin(a * 11.5 + 1.6 * layer)) +
        2 * rng();
      const dx = r * Math.sin(a),
        dz = r * Math.cos(a) - 32;
      for (const [height, m, scale] of [
        [-12, ridge, 0.66],
        [peak - 2.1 - rng() * 2.5, ridge, 0.94],
        [peak, cap, 1],
      ]) {
        p.push(dx * scale, height + (layer ? 0 : 5), (dz + 32) * scale - 32);
        const col = m
          .clone()
          .multiplyScalar(
            0.78 + 0.11 * Math.cos(3 * a) + 0.1 * Math.sin(25 * a + layer),
          );
        c.push(col.r, col.g, col.b);
      }
      if (i < n) {
        const s = i * 3;
        for (let j = 0; j < 2; j++)
          idx.push(
            s + j,
            s + j + 1,
            s + j + 3,
            s + j + 1,
            s + j + 4,
            s + j + 3,
          );
      }
    }
    scene.add(
      new T.Mesh(
        indexed(p, idx, null, c),
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      ),
    );
  }
  const hemi = new T.HemisphereLight(0xfff3e4, 0xa3bad9, 2.0);
  const sun = new T.DirectionalLight(0xffdab4, 2.0);
  sun.position.set(-18, 27, -24);
  scene.add(hemi, sun);
}
function ground(scene, canopy) {
  const p = [],
    uv = [],
    c = [],
    idx = [],
    n = 107,
    m = 124;
  const blueShadow = new T.Color(0x9fbbc9),
    shade = new T.Color(),
    ice = new T.Color(0xc0d8e2),
    snow = new T.Color(0xf0eff0);
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const d = -20 + (j * 110) / m,
        x = -53 + (i * 106) / n;
      const edge = Math.min(
        Math.abs(x - trackX(d, 0)),
        Math.abs(x - trackX(d, 1)),
      );
      p.push(x, snowY(x, d), -d);
      uv.push(x * 0.5, d * 0.5);
      const t =
        0.44 +
        0.24 * Math.sin(x * 0.28 + d * 0.15) +
        0.13 * Math.cos(x * 0.54 - d * 0.27) +
        0.1 * Math.sin(x * 1.7 + d * 0.83);
      shade.copy(ice).lerp(snow, clamp(t + (edge < 1.6 ? 0.21 : 0), 0, 1));
      shade.lerp(blueShadow, canopy(x, d) * 0.68);
      c.push(shade.r, shade.g, shade.b);
      if (i < n && j < m) {
        const k = j * (n + 1) + i;
        idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
  scene.add(
    new T.Mesh(
      indexed(p, idx, uv, c),
      new T.MeshLambertMaterial({ vertexColors: true, map: snowTexture() }),
    ),
  );
  // Pressed runner marks lead through both forks. They reunite in the runout.
  const lines = [],
    faces = [];
  for (let k = 0; k < 2; k++)
    for (const side of [-1, 1]) {
      const start = lines.length / 3;
      for (let i = 0; i <= 168; i++) {
        const d = (k ? 6 : -3) + (i * (k ? 55 : 75)) / 168,
          x = trackX(d, k) + side * 0.42;
        for (const s of [-1, 1]) {
          const xx = x + s * 0.031;
          lines.push(xx, snowY(xx, d) + 0.03, -d);
        }
        const q = start + i * 2;
        if (i < 168) faces.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
      }
    }
  scene.add(
    new T.Mesh(
      indexed(lines, faces, null),
      new T.MeshBasicMaterial({
        color: 0x9fbdce,
        transparent: true,
        opacity: 0.64,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    ),
  );
}
function treeShape() {
  const p = [],
    c = [],
    idx = [],
    n = 14;
  const greens = [0x416964, 0x5c8078, 0x79928b],
    cap = new T.Color(0xe1ebe8);
  for (let tier = 0; tier < 4; tier++) {
    const base = 0.32 + tier * 0.74,
      r = 1.04 - tier * 0.17,
      h = 1.59 - tier * 0.12;
    const offset = p.length / 3;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n + tier * 0.8,
          rag = i % 2 ? 1 : 0.84;
        const rr = [r * 0.28, r * rag, r * 0.86 * rag, 0.012][j],
          y = base + [0.16, -0.13 * (i % 2), 0.22 + (i % 2) * 0.055, h][j];
        p.push(Math.sin(a) * rr, y, Math.cos(a) * rr);
        const col = j < 2 ? new T.Color(greens[tier % 3]) : cap.clone();
        col.multiplyScalar(0.89 + 0.1 * Math.cos(a + 0.6));
        c.push(col.r, col.g, col.b);
        const a0 = offset + j * n + i,
          b = offset + j * n + ((i + 1) % n);
        if (j < 3) idx.push(a0, b, b + n, a0, b + n, a0 + n);
      }
  }
  return indexed(p, idx, null, c);
}
export function snowyBoughs() {
  const pos = [],
    cols = [],
    idx = [],
    rng = seeded(625);
  const fir = new T.Color(0x35665f),
    tip = new T.Color(0x799683),
    snow = new T.Color(0xe3e9e9);
  const col = new T.Color();
  for (let tier = 0; tier < 6; tier++) {
    const count = 8 - Math.floor(tier / 2),
      height = 0.81 + tier * 0.54;
    for (let branch = 0; branch < count; branch++) {
      const a = (branch * 2 * Math.PI) / count + tier * 1.47 + 0.22 * rng(),
        dx = Math.sin(a),
        dz = Math.cos(a);
      const radius = (1.32 - tier * 0.185) * (0.82 + 0.26 * rng()),
        base = pos.length / 3;
      for (let j = 0; j <= 5; j++)
        for (let k = 0; k < 6; k++) {
          const t = j / 5,
            w = [0.08, 0.23, 0.37, 0.31, 0.18, 0.013][j] * radius;
          const side = [-0.74, -1, -0.57, 0.34, 1, 0.66][k],
            cap = [-0.07, -0.018, 0.115, 0.127, -0.005, -0.083][k];
          const along =
            radius * t +
            (k === 1 || k === 4 ? 0.035 * Math.sin(5 * j + branch) : 0);
          const y =
            height +
            0.58 * (1 - t) -
            0.14 * t * t +
            cap * radius * Math.sin(Math.PI * t);
          pos.push(dx * along + dz * w * side, y, dz * along - dx * w * side);
          if (k === 2 || k === 3) col.copy(snow).lerp(tip, 0.14 * t);
          else
            col
              .copy(fir)
              .lerp(
                tip,
                (k === 0 || k === 5 ? 0.13 : 0.51) + 0.1 * Math.sin(j + branch),
              );
          col.multiplyScalar(0.86 + 0.12 * Math.cos(a - 0.6));
          cols.push(col.r, col.g, col.b);
          if (j < 5) {
            const b = base + j * 6 + k,
              n = base + j * 6 + ((k + 1) % 6);
            idx.push(b, b + 6, n, n, b + 6, n + 6);
          }
        }
    }
  }
  return indexed(pos, idx, null, cols);
}
function forest(scene, rng) {
  const near = [],
    far = [];
  for (let i = 0; i < 640; i++) {
    const x = (rng() - 0.5) * 100,
      d = -12 + rng() * 96;
    const edge = Math.min(
      Math.abs(x - trackX(d, 0)),
      Math.abs(x - trackX(d, 1)),
    );
    if (edge < 3.6 || (d > 63 && Math.abs(x) < 8) || (d < 8 && Math.abs(x) < 6))
      continue;
    (edge < 16 ? near : far).push([x, d, 0.62 + rng() * 1.24, rng() * 6.28]);
  }
  const dummy = new T.Object3D(),
    mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const trunks = new T.InstancedMesh(
    new T.CylinderGeometry(0.13, 0.21, 3.6, 9),
    finish(0x836953),
    near.length + far.length,
  );
  let n = 0;
  for (const [list, shape] of [
    [near, snowyBoughs()],
    [far, treeShape()],
  ]) {
    const trees = new T.InstancedMesh(shape, mat, list.length);
    list.forEach(([x, d, s, a], i) => {
      dummy.position.set(x, snowY(x, d) - 0.12, -d);
      dummy.scale.setScalar(s);
      dummy.rotation.y = a;
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 1.8 * s;
      dummy.updateMatrix();
      trunks.setMatrixAt(n++, dummy.matrix);
    });
    scene.add(trees);
  }
  scene.add(trunks);
  const cells = new Map(),
    cell = (x, d) => Math.floor(x / 5) + 32 * Math.floor(d / 5);
  for (const [x, d, s] of [...near, ...far]) {
    const cx = x + 0.52 * s,
      cz = d - 0.72 * s;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const key = cell(cx, cz) + i + 32 * j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push([cx, cz, s]);
      }
  }
  return (x, d) => {
    let strength = 0;
    for (const [cx, cz, s] of cells.get(cell(x, d)) || []) {
      const dx = (x - cx) / (1.53 * s),
        dz = (d - cz) / (1.95 * s);
      strength = Math.max(strength, Math.max(0, 1 - dx * dx - dz * dz) ** 2);
    }
    return strength;
  };
}
function snowTexture() {
  const rng = seeded(81173),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    data = ctx.createImageData(256, 256);
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++) {
      const n = (j * 256 + i) * 4;
      const v =
        232 +
        12 * rng() +
        1.25 *
          Math.sin((i * Math.PI) / 16 + 1.5 * Math.sin((j * Math.PI) / 64));
      data.data[n] = v;
      data.data[n + 1] = v + 3;
      data.data[n + 2] = v + 5;
      data.data[n + 3] = 255;
    }
  ctx.putImageData(data, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function runners() {
  const g = new T.Group();
  for (const x of [-0.33, 0.33]) {
    wire(
      g,
      finish(0x7196a1, 0.56, 0.28),
      [
        [x, 0.045, 0.68],
        [x, 0.037, 0.22],
        [x, 0.038, -0.58],
        [x, 0.1, -0.87],
        [x, 0.26, -1.02],
        [x, 0.37, -0.98],
      ],
      0.045,
    );
    for (const z of [-0.45, 0.43]) {
      box(g, 0x876547, x, 0.18, z, 0.09, 0.28, 0.08).rotation.x = -0.16;
    }
    wire(
      g,
      0xad794f,
      [
        [x, 0.34, 0.57],
        [x, 0.33, -0.39],
        [x, 0.38, -0.85],
        [x, 0.4, -0.96],
      ],
      0.055,
    );
  }
  for (const z of [-0.44, 0.42]) box(g, 0xa17247, 0, 0.28, z, 0.78, 0.08, 0.12);
  for (let i = 0; i < 5; i++)
    box(
      g,
      i % 2 ? 0xb87446 : 0xda9c5f,
      (i - 2) * 0.134,
      0.34,
      -0.02,
      0.12,
      0.071,
      1.34,
    );
  box(g, 0x8c4245, 0, 0.407, 0.12, 0.61, 0.067, 0.57);
  for (const x of [-0.18, 0.18])
    box(g, 0xe1bb8d, x, 0.444, 0.12, 0.037, 0.01, 0.55);
  wire(
    g,
    0xbc996a,
    [
      [-0.33, 0.36, -0.84],
      [-0.26, 0.56, -0.55],
      [0, 0.61, -0.38],
      [0.26, 0.56, -0.55],
      [0.33, 0.36, -0.84],
    ],
    0.022,
  );
  return bake(g);
}
export function timberLodge(scene) {
  const g = new T.Group(),
    x = 3.5,
    d = 73.5,
    y = snowY(x, d);
  const wall = 0xac7554,
    trim = 0x644e4e,
    roof = 0x527477;
  box(g, wall, 0, 1.29, 0, 3.65, 2.58, 2.7);
  for (let i = 0; i < 10; i++)
    box(
      g,
      i % 2 ? 0xbd8864 : 0xc9946d,
      0,
      0.16 + i * 0.235,
      1.36,
      3.68,
      0.195,
      0.075,
    );
  for (const s of [-1, 1]) {
    const a = -s * 0.62;
    for (const [lift, thick, color] of [
      [0, 0.2, roof],
      [0.16, 0.17, 0xe8e6e2],
    ]) {
      box(g, color, s * 0.98, 3.04 + lift, 0, 2.56, thick, 3.5).rotation.z = a;
    }
  }
  const gable = new T.Shape();
  gable.moveTo(-1.82, 0);
  gable.lineTo(0, 1.2);
  gable.lineTo(1.82, 0);
  gable.closePath();
  piece(
    g,
    new T.ExtrudeGeometry(gable, { depth: 2.7, bevelEnabled: false }),
    wall,
    0,
    2.55,
    -1.35,
  );
  box(g, trim, 0.45, 0.94, 1.42, 1.04, 1.84, 0.12);
  box(g, 0x547d78, 0.45, 0.91, 1.5, 0.85, 1.71, 0.08);
  oval(g, 0xe8ba6c, 0.73, 0.92, 1.56, 0.042, 0.041, 0.035);
  for (const x of [-1.04, 1.28]) {
    box(g, trim, x, 1.47, 1.44, 0.67, 0.86, 0.13);
    box(
      g,
      new T.MeshBasicMaterial({ color: 0xffcd83 }),
      x,
      1.48,
      1.52,
      0.53,
      0.71,
      0.03,
    );
    box(g, trim, x, 1.47, 1.55, 0.044, 0.72, 0.033);
    box(g, trim, x, 1.48, 1.55, 0.54, 0.043, 0.034);
  }
  box(g, 0x8d706f, 1, 3.38, -0.54, 0.38, 1.56, 0.46);
  box(g, 0xf4eee6, 1, 4.18, -0.54, 0.46, 0.12, 0.55);
  // A painted cocoa-cup sign faces the runout. A matching mug lives on the porch.
  const enamel = 0x45757a,
    cream = 0xf2dab1;
  const sign = lathe(
    g,
    enamel,
    0,
    2.69,
    1.44,
    [
      [0.42, 0],
      [0.45, 0.035],
      [0.42, 0.08],
    ],
    28,
  );
  sign.rotation.x = Math.PI / 2;
  box(g, cream, -0.036, 2.68, 1.56, 0.27, 0.18, 0.036);
  ring(g, cream, 0.13, 2.7, 1.565, 0.062, 0.021);
  wire(
    g,
    cream,
    [
      [-0.09, 2.8, 1.56],
      [-0.12, 2.86, 1.56],
      [-0.072, 2.92, 1.56],
    ],
    0.014,
  );
  for (const px of [-1.57, 1.61])
    for (const pz of [1.7, 2.43]) box(g, trim, px, 0.16, pz, 0.13, 0.32, 0.13);
  for (let i = 0; i < 6; i++)
    box(
      g,
      i % 2 ? 0xbc8865 : 0xc49172,
      0,
      0.28,
      1.59 + i * 0.17,
      3.55,
      0.1,
      0.16,
    );
  for (const px of [-1.58, 1.63]) {
    box(g, trim, px, 1.23, 2.4, 0.12, 1.86, 0.12);
    box(g, cream, px * 0.83, 2.05, 2.4, 0.55, 0.073, 0.1).rotation.z =
      -Math.sign(px) * 0.62;
  }
  box(g, 0x648584, 0, 2.29, 2.07, 3.78, 0.1, 1.21).rotation.x = 0.11;
  box(g, 0xf1ede8, 0, 2.37, 2.07, 3.82, 0.084, 1.23).rotation.x = 0.11;
  const model = bake(g);
  model.position.set(x, y, -d);
  model.rotation.y = -0.32;
  scene.add(model);
  return model;
}
function bells(scene) {
  return runs.map((_, route) =>
    bellStops.map((d, i) => {
      const x = trackX(d, route) + bellOffsets[i],
        y = snowY(x, d);
      const g = new T.Group(),
        frame = new T.Group(),
        swing = new T.Group();
      if (route === 0) {
        for (const side of [-1, 1]) {
          wire(
            frame,
            0x966b4d,
            [
              [side * 0.94, 0, 0],
              [side * 0.9, 1.19, 0],
              [side * 0.7, 1.88, 0],
              [side * 0.12, 2.22, 0],
            ],
            0.066,
          );
          wire(
            frame,
            0xe3e7e2,
            [
              [side * 0.91, 1.18, 0.01],
              [side * 0.68, 1.93, 0],
              [side * 0.11, 2.27, 0],
            ],
            0.04,
          );
        }
      } else {
        for (const side of [-1, 1]) {
          wire(
            frame,
            0x86b7c8,
            [
              [side * 0.92, 0, 0],
              [side * 0.87, 1.06, 0],
              [side * 0.66, 1.7, 0],
              [side * 0.13, 2.17, 0],
            ],
            0.13,
          );
          for (let j = 0; j < 3; j++)
            lathe(
              frame,
              0xb3dce5,
              side * (0.33 + j * 0.18),
              2.03 - j * 0.16,
              0,
              [
                [0.0, -0.24 + j * 0.04],
                [0.057, 0],
              ],
              6,
            );
        }
      }
      box(frame, route ? 0x94c5d0 : 0x986b50, 0, 2.19, 0, 0.47, 0.076, 0.09);
      const bell = route ? 0x68a4b9 : 0xcf9755;
      wire(
        swing,
        0xab8b70,
        [
          [0, 0, 0],
          [0, -0.18, 0],
        ],
        0.019,
      );
      lathe(
        swing,
        finish(bell, 0.36, 0.3),
        0,
        -0.5,
        0,
        [
          [0.17, 0],
          [0.19, 0.035],
          [0.14, 0.112],
          [0.095, 0.247],
          [0.04, 0.28],
        ],
        18,
      );
      oval(swing, 0xeac28b, 0, -0.53, 0, 0.06, 0.066, 0.06);
      g.add(bake(frame));
      const chime = bake(swing);
      chime.position.y = 2.18;
      g.add(chime);
      g.position.set(x, y, -d);
      scene.add(g);
      return chime;
    }),
  );
}
export function makeCocoaMug() {
  const g = new T.Group(),
    glaze = finish(0x587e83, 0.08, 0.3);
  lathe(
    g,
    glaze,
    0,
    0,
    0,
    [
      [0.0001, 0],
      [0.075, 0],
      [0.107, 0.025],
      [0.118, 0.157],
      [0.112, 0.175],
      [0.101, 0.17],
      [0.094, 0.04],
    ],
    30,
  );
  lathe(
    g,
    0x704938,
    0,
    0.158,
    0,
    [
      [0, 0],
      [0.104, 0],
    ],
    26,
  );
  const loop = ring(g, glaze, 0.126, 0.088, 0, 0.055, 0.015);
  loop.scale.y = 1.18;
  oval(g, 0xf4dfbe, -0.025, 0.163, 0.018, 0.027, 0.014, 0.029);
  oval(g, 0xffe9d2, 0.032, 0.164, -0.026, 0.023, 0.014, 0.025);
  const mug = bake(g);
  const grips = [-1, 1].map((s) => {
    const target = new T.Object3D();
    target.position.set(s * 0.117, 0.082, 0.006);
    mug.add(target);
    return target;
  });
  return { mug, grips };
}
export function makeSledHill() {
  const scene = new T.Scene(),
    rng = seeded(98241);
  snowSky(scene, rng);
  const canopy = forest(scene, rng);
  ground(scene, canopy);
  timberLodge(scene);
  const sled = runners(),
    chimes = bells(scene);
  scene.add(sled);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({
      color: 0x8096a6,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.5, 0.91, 1);
  scene.add(shadow);
  return { scene, sled, chimes, shadow };
}
