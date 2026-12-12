import * as T from "three";
import { makeHeroRabbit } from "../hero-rabbit.js";
import { bake, box, oval, piece, lathe, wire, ring } from "./craft.js";
import { seeded } from "./sculpt.js";

const drummerZ = 0.86;

function paintedWood() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const g = cv.getContext("2d"),
    rng = seeded(6184);
  g.fillStyle = "#bc875c";
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 150; i++) {
    const y = rng() * 128,
      x = rng() * 512;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 48, y - 2, x + 82, y + 5, x + 175, y + 2);
    g.strokeStyle = i % 3 ? "rgba(72,37,36,.13)" : "rgba(255,226,165,.25)";
    g.lineWidth = 0.5 + rng() * 1.7;
    g.stroke();
  }
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map: texture, roughness: 0.83 });
}
function glowMap() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 96;
  const g = cv.getContext("2d"),
    light = g.createRadialGradient(48, 48, 0, 48, 48, 47);
  for (const [t, c] of [
    [0, "#fff"],
    [0.09, "#ffffffee"],
    [0.24, "#ffffff6b"],
    [0.53, "#ffffff22"],
    [1, "#ffffff00"],
  ])
    light.addColorStop(t, c);
  g.fillStyle = light;
  g.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(cv);
}
function drum() {
  const g = new T.Group(),
    body = new T.Group(),
    head = 0xf9dfac,
    rope = 0xf0bf77;
  lathe(
    body,
    0x9e4741,
    0,
    0,
    0,
    [
      [0.5, -0.44],
      [0.58, -0.36],
      [0.64, -0.16],
      [0.65, 0.08],
      [0.61, 0.29],
      [0.56, 0.42],
    ],
    48,
  );
  for (const y of [-0.43, 0.42]) {
    const skin = piece(
      body,
      new T.CylinderGeometry(0.574, 0.578, 0.055, 56),
      head,
      0,
      y,
      0,
    );
    ring(body, 0x6d3b39, 0, y - Math.sign(y) * 0.045, 0, 0.574, 0.036, true);
    if (y > 0) {
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * i) / 12;
        oval(
          body,
          0xa96843,
          0.548 * Math.sin(a),
          y + 0.031,
          0.548 * Math.cos(a),
          0.014,
          0.008,
          0.014,
        );
      }
      ring(body, 0xb88456, 0, y + 0.031, 0, 0.48, 0.007, true);
      // A crescent printed on the drum skin.
      const s = new T.Shape();
      s.absarc(0, 0, 0.208, Math.PI * 0.31, Math.PI * 1.67, false);
      const startX = 0.208 * Math.cos(Math.PI * 0.31),
        startY = 0.208 * Math.sin(Math.PI * 0.31);
      s.quadraticCurveTo(-0.135, 0.003, startX, startY);
      const moon = piece(
        body,
        new T.ShapeGeometry(s, 28),
        0xb97940,
        0,
        y + 0.032,
        0,
      );
      moon.rotation.x = -Math.PI / 2;
      skin.receiveShadow = true;
    }
  }
  for (let i = 0; i < 12; i++) {
    const coord = (j, y, r) => [
      Math.sin((j * Math.PI) / 6) * r,
      y,
      Math.cos((j * Math.PI) / 6) * r,
    ];
    wire(
      body,
      rope,
      [
        coord(i, -0.36, 0.58),
        coord(i + 0.24, -0.03, 0.659),
        coord(i + 0.5, 0.33, 0.599),
      ],
      0.016,
    );
    wire(
      body,
      rope,
      [
        coord(i + 0.5, 0.33, 0.599),
        coord(i + 0.76, -0.03, 0.659),
        coord(i + 1, -0.36, 0.58),
      ],
      0.016,
    );
  }
  for (const x of [-0.42, 0.42])
    for (const z of [-0.25, 0.25]) {
      const leg = box(g, 0x674539, x, 0.26, z, 0.095, 0.55, 0.105);
      leg.rotation.z = x * 0.42;
    }
  const shell = bake(body);
  shell.position.y = 0.83;
  shell.rotation.x = 0.84;
  g.add(shell);
  return { g, shell };
}
function bells() {
  const g = new T.Group(),
    wood = new T.Group(),
    brass = 0xebba64;
  for (const x of [-0.75, 0.75]) {
    box(wood, 0x754a40, x, 0.9, 0, 0.08, 1.78, 0.09);
    box(wood, 0x79513d, x, 0.09, 0, 0.25, 0.12, 0.49);
    oval(wood, brass, x, 1.83, 0, 0.095, 0.105, 0.095);
  }
  wire(
    wood,
    0x9c6750,
    [
      [-0.86, 1.72, 0],
      [-0.37, 1.8, 0],
      [0.36, 1.84, 0],
      [0.86, 1.78, 0],
    ],
    0.059,
  );
  g.add(bake(wood));
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.278,
      h = 1.77 + 0.04 * Math.cos(i - 2),
      d = 0.18 + 0.083 * i;
    const bell = new T.Group(),
      body = new T.Group();
    bell.position.set(x, h, 0);
    wire(
      body,
      0xdab77e,
      [
        [0, 0, 0],
        [0.008, -d * 0.58, 0],
        [0, -d, 0],
      ],
      0.009,
    );
    const profile = [
      [0.172, 0],
      [0.175, 0.019],
      [0.153, 0.037],
      [0.123, 0.087],
      [0.092, 0.177],
      [0.074, 0.207],
      [0.034, 0.225],
    ];
    lathe(
      body,
      [0xe3a35b, 0xebbf76, 0xf1cd8a, 0xe9b96a, 0xe4a56b][i],
      0,
      -d - 0.22,
      0,
      profile,
      30,
    );
    ring(body, 0xffdf94, 0, -d - 0.21, 0, 0.171, 0.012, true);
    oval(body, 0x8b684e, 0, -d - 0.231, 0, 0.034, 0.052, 0.034);
    const leaf = oval(
      body,
      i % 2 ? 0x79b9a7 : 0xb18193,
      0,
      -d - 0.35,
      0,
      0.048,
      0.096,
      0.012,
    );
    leaf.rotation.z = 0.28;
    bell.add(bake(body));
    g.add(bell);
    parts.push(bell);
  }
  return { g, parts };
}
function lantern(glow, tint) {
  const group = new T.Group(),
    cage = new T.Group();
  const paper = new T.MeshStandardMaterial({
    color: tint,
    emissive: tint,
    emissiveIntensity: 0.09,
    roughness: 0.88,
  });
  const profile = [
    [0.064, -0.14],
    [0.118, -0.112],
    [0.137, -0.04],
    [0.137, 0.04],
    [0.118, 0.109],
    [0.061, 0.14],
  ];
  lathe(cage, paper, 0, 0, 0, profile, 24);
  for (const y of [-0.14, 0.14])
    lathe(
      cage,
      0x604247,
      0,
      y - 0.012,
      0,
      [
        [0.076, 0],
        [0.076, 0.024],
      ],
      16,
    );
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    wire(
      cage,
      0xb38f63,
      profile.map(([r, h]) => [
        Math.cos(a) * (r + 0.001),
        h,
        Math.sin(a) * (r + 0.001),
      ]),
      0.0035,
    );
  }
  box(cage, 0xd4a05d, 0, -0.212, 0, 0.013, 0.13, 0.013);
  group.add(bake(cage));
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: tint,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  halo.scale.setScalar(1.33);
  group.add(halo);
  return { group, halo, paper };
}
function makeMusician(stage, side) {
  const parent = side === 0,
    sign = parent ? 1 : -1;
  const rabbit = makeHeroRabbit({
    character: parent ? "mother" : "child",
    adult: parent,
  });
  rabbit.scale.setScalar(parent ? 1.47 : 1.32);
  rabbit.position.set(parent ? -1.92 : 1.92, 0.155, parent ? drummerZ : 0.27);
  rabbit.rotation.y = sign * 0.98;
  rabbit.userData.sit(false);
  stage.add(rabbit);
  const holds = [new T.Group(), new T.Group()];
  for (const [i, g] of holds.entries()) {
    g.position.set(i ? 0.14 : -0.14, 0.46, 0.15);
    rabbit.add(g);
  }
  const hand = holds[parent ? 1 : 0];
  hand.position.set(parent ? 0.16 : -0.16, 0.53, 0.225);
  const wood = new T.Group(),
    length = parent ? 0.36 : 0.39;
  wire(
    wood,
    0xbe8a5b,
    [
      [0, 0, -0.035],
      [0, 0.008, length],
    ],
    0.012,
  );
  oval(
    wood,
    parent ? 0xe7c08a : 0xb57b65,
    0,
    0.008,
    length,
    0.037,
    0.037,
    0.041,
  );
  const stick = bake(wood);
  hand.add(stick);
  rabbit.userData.grip(holds);
  const move = (t, motion) => {
    const stroke = Math.sin(Math.PI * Math.min(1, (1 - motion) * 3)) * motion;
    if (parent) {
      // Keep the handle in front of the tilted skin throughout the stroke.
      hand.position.y = 0.64 - 0.035 * stroke;
      stick.rotation.set(-0.35 + 0.47 * stroke, 0.84, 0, "YXZ");
    } else {
      hand.position.y = 0.53 + 0.07 * (1 - stroke);
      stick.rotation.x = -0.73 + 0.82 * stroke;
    }
    rabbit.userData.update(t, 0, false);
  };
  move(0, 0);
  return move;
}
export function makeFireflyStage() {
  const scene = new T.Scene(),
    rng = seeded(831103),
    glow = glowMap(),
    built = new T.Group();
  scene.fog = new T.FogExp2(0x6c7390, 0.054);
  const dome = new T.Mesh(
    new T.SphereGeometry(68, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        low: { value: new T.Color(0x9b88a2) },
        high: { value: new T.Color(0x152448) },
      },
      vertexShader: `varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float h;uniform vec3 low,high;void main(){gl_FragColor=vec4(mix(low,high,smoothstep(-.12,.32,h)),1.);
    #include <colorspace_fragment>
    }`,
    }),
  );
  scene.add(dome, new T.HemisphereLight(0xe5e5fc, 0x8a7c85, 1.53));
  const key = new T.DirectionalLight(0xffe3be, 1.95);
  key.position.set(-2, 5.5, 4.1);
  scene.add(key);
  const fill = new T.DirectionalLight(0x9fccee, 1.1);
  fill.position.set(3, 3, -4);
  scene.add(fill);
  const moon = new T.Mesh(
    new T.SphereGeometry(1.66, 32, 16),
    new T.MeshBasicMaterial({ color: 0xffecd3, fog: false }),
  );
  moon.position.set(7.6, 5.65, -24);
  scene.add(moon);
  const haze = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xffc994,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      fog: false,
    }),
  );
  haze.position.copy(moon.position);
  haze.scale.setScalar(10);
  scene.add(haze);
  for (let row = 0; row < 2; row++)
    for (let i = -6; i <= 6; i++) {
      oval(
        built,
        row ? 0x547b7f : 0x697d98,
        i * 4 + rng() * 2,
        -1.9,
        -18 + row * 6 + rng(),
        5 + rng() * 3,
        2 + rng() * 3,
        3.2,
      );
    }
  box(built, 0x476d61, 0, -0.27, 0, 70, 0.42, 65);
  for (let i = 0; i < 82; i++) {
    const x = (rng() - 0.5) * 41,
      z = -2 - rng() * 17;
    if (Math.abs(x) < 3.8 && z > -6) continue;
    const h = 0.85 + rng() * 2.6,
      w = 0.3 + h * 0.095;
    box(built, 0x72604e, x, h * 0.33, z, 0.107, h * 0.66, 0.107);
    for (let j = 0; j < 3; j++) {
      const y = h * (0.47 + j * 0.2),
        r = w * (1 - j * 0.22);
      piece(
        built,
        new T.ConeGeometry(r, h * 0.58, 8),
        [0x396762, 0x43756e, 0x527f75][j],
        x,
        y,
        z,
      );
    }
  }
  const wood = paintedWood();
  for (let j = 0; j < 10; j++) {
    const z = (j - 4.5) * 0.24;
    box(built, wood, 0, 0.075, z, 5.16 - 0.15 * Math.abs(z), 0.13, 0.233);
  }
  for (const x of [-2.3, 2.3])
    for (const z of [-0.91, 0.91]) {
      box(built, 0x674a41, x, -0.01, z, 0.16, 0.23, 0.17);
    }
  for (const [cx, shade] of [
    [-1.03, 0xa45c53],
    [1.02, 0x548d81],
  ]) {
    box(built, shade, cx, 0.148, 0.09, 1.58, 0.012, 1.37);
    for (const z of [-0.48, 0.67]) {
      box(built, 0xe6bf88, cx, 0.156, z, 1.57, 0.006, 0.026);
      box(built, 0xe6bf88, cx, 0.156, z + 0.05, 1.57, 0.006, 0.009);
    }
    for (let j = 0; j < 23; j++)
      for (const a of [-1, 1])
        box(
          built,
          0xeed7b5,
          cx + (j - 11) * 0.067,
          0.149,
          0.09 + a * 0.717,
          0.017,
          0.006,
          0.08,
        );
  }
  for (const x of [-2.62, 2.62]) {
    const post = lathe(
      built,
      0x916a4e,
      x,
      0,
      -1.02,
      [
        [0.09, 0],
        [0.079, 0.65],
        [0.064, 2.68],
        [0.048, 3.02],
      ],
      14,
    );
    post.rotation.z = x > 0 ? -0.05 : 0.05;
  }
  const lineY = (x) => 2.32 + 0.072 * x * x;
  wire(
    built,
    0x795b53,
    Array.from({ length: 9 }, (_, i) => {
      const x = (i - 4) * 0.689;
      return [x, lineY(x), -1.02];
    }),
    0.013,
  );
  for (let i = 0; i < 112; i++) {
    const x = (rng() - 0.5) * 14,
      z = (rng() - 0.5) * 7 - 1.2;
    if (Math.abs(x) < 2.75 && z > -1.55) continue;
    const h = 0.16 + rng() * 0.28;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + x;
      const leaf = oval(
        built,
        j % 2 ? 0x6b927c : 0x568675,
        x + Math.cos(a) * 0.052,
        h * 0.52,
        z + Math.sin(a) * 0.052,
        0.04,
        h * 0.56,
        0.019,
      );
      leaf.rotation.set(0.53 * Math.sin(a), a, 0.5 * Math.cos(a));
    }
    if (i % 3 === 0) {
      wire(
        built,
        0x70876c,
        [
          [x, 0.03, z],
          [x + 0.03, h, z],
        ],
        0.009,
      );
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4;
        oval(
          built,
          i % 2 ? 0xd7acb6 : 0xe0c9a4,
          x + 0.03 + Math.cos(a) * 0.044,
          h,
          z + Math.sin(a) * 0.044,
          0.036,
          0.021,
          0.035,
        );
      }
      oval(built, 0xe5b56d, x + 0.03, h + 0.014, z, 0.027, 0.018, 0.028);
    }
  }
  scene.add(bake(built));
  const d = drum(),
    b = bells();
  d.g.position.set(-1.04, 0.15, 0.1);
  d.g.rotation.y = 0.12;
  b.g.position.set(1.02, 0.15, 0.07);
  b.g.rotation.y = -0.13;
  scene.add(d.g, b.g);
  const musicians = [makeMusician(scene, 0), makeMusician(scene, 1)];
  const shadow = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    color: 0x38282f,
    opacity: 0.57,
    depthWrite: false,
  });
  for (const [x, z, w, h] of [
    [-1.04, 0.15, 1.65, 1.15],
    [1.02, 0.08, 2, 0.82],
    [-1.92, drummerZ, 1.07, 0.71],
    [1.92, 0.27, 0.94, 0.66],
  ]) {
    const patch = new T.Mesh(new T.PlaneGeometry(w, h), shadow);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.17, z);
    scene.add(patch);
  }
  const bulbs = Array.from({ length: 8 }, (_, i) => {
    const x = (i - 3.5) * 0.628,
      l = lantern(glow, [0xffb96f, 0xffdeb0, 0x94dcca, 0xf5a9ac][i % 4]);
    l.group.position.set(x, lineY(x) - 0.21, -1.02);
    scene.add(l.group);
    const string = new T.Group();
    wire(
      string,
      0x927051,
      [
        [x, lineY(x), -1.02],
        [x, lineY(x) - 0.08, -1.02],
      ],
      0.005,
    );
    scene.add(string);
    return l;
  });
  const count = 88,
    base = new Float32Array(count * 3),
    points = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  for (let i = 0; i < count; i++) {
    base[i * 3] = (rng() - 0.5) * 11;
    base[i * 3 + 1] = 0.35 + rng() * 2.7;
    base[i * 3 + 2] = -4.8 + rng() * 5.8;
  }
  const attr = new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", attr);
  const flies = new T.Points(
    geo,
    new T.PointsMaterial({
      map: glow,
      size: 0.115,
      color: 0xfbde8b,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  flies.frustumCulled = false;
  scene.add(flies);
  const pulse = [0, 0],
    bellMotion = [0, 0, 0, 0, 0];
  let lit = 0;
  function progress(n) {
    lit = n;
    for (let i = 0; i < bulbs.length; i++) {
      bulbs[i].paper.emissiveIntensity = i < n ? 1.02 : 0.06;
      bulbs[i].halo.material.opacity = i < n ? 0.7 : 0.12;
    }
  }
  return {
    scene,
    progress,
    reset() {
      progress(0);
      pulse.fill(0);
      bellMotion.fill(0);
    },
    hit(side, pitch) {
      pulse[side] = 1;
      if (side) bellMotion[pitch] = 1;
    },
    camera(pos, aim, aspect) {
      const dist = Math.max(5.37, 7.1 / aspect);
      pos.set(0, 1.5 + dist * 0.205, dist);
      aim.set(0, 1.36, -0.12);
    },
    pick(ray) {
      const hits = ray.intersectObjects([d.g, b.g], true);
      if (!hits.length) return null;
      let n = hits[0].object;
      while (n.parent !== scene) n = n.parent;
      return n === d.g ? 0 : 1;
    },
    update(dt, t) {
      for (let i = 0; i < 2; i++) pulse[i] = Math.max(0, pulse[i] - dt * 2.7);
      for (const [i, move] of musicians.entries()) move(t, pulse[i]);
      d.shell.rotation.x =
        0.84 + 0.07 * pulse[0] * Math.sin((1 - pulse[0]) * 13);
      for (let i = 0; i < 5; i++) {
        bellMotion[i] = Math.max(0, bellMotion[i] - dt * 1.75);
        b.parts[i].rotation.z =
          0.21 * bellMotion[i] * Math.sin((1 - bellMotion[i]) * 12);
      }
      for (let i = 0; i < count; i++) {
        const j = i * 3,
          side = base[j] < 0 ? 0 : 1;
        points[j] = base[j] + 0.27 * Math.sin(i * 2.3 + t * 0.56);
        points[j + 1] =
          base[j + 1] +
          0.16 * Math.sin(t * 0.73 + i * 4.2) +
          pulse[side] * 0.09 +
          (lit / 8) * 0.09;
        points[j + 2] = base[j + 2] + 0.19 * Math.cos(t * 0.63 + i * 1.27);
      }
      attr.needsUpdate = true;
    },
  };
}
