import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { gardenTexture, indexed } from "./garden-terrain.js";
import { broadleaf, gardenBatches, plantLibrary } from "./garden-flora.js";
import { seeded } from "./sculpt.js";
import { gateSites, lockLevels } from "./lock-operation.js";

const cream = 0xf2dfb8,
  brass = finish(0xb59656, 0.44, 0.35),
  iron = finish(0x496864, 0.34, 0.5);
const half = 1.52;
function brickMap() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const c = cv.getContext("2d"),
    rng = seeded(917);
  c.fillStyle = "#948c7d";
  c.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 8; row++)
    for (let j = -1; j < 6; j++) {
      const x = (j + 0.5 * (row % 2)) * 104,
        y = row * 32;
      const k = 145 + Math.floor(rng() * 34);
      c.fillStyle = "rgb(" + k + "," + (k - 12) + "," + (k - 29) + ")";
      c.beginPath();
      c.roundRect(x + 2, y + 1, 99, 29, 3.3);
      c.fill();
      c.fillStyle = "#ece0c044";
      c.fillRect(x + 4, y + 2, 94, 2);
      for (let i = 0; i < 75; i++) {
        c.fillStyle = rng() > 0.4 ? "#6b594b14" : "#fff3ce1e";
        c.fillRect(x + 3 + rng() * 94, y + 3 + rng() * 23, 1 + rng() * 4, 1.2);
      }
    }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
function wallMat() {
  return new T.MeshLambertMaterial({ map: brickMap() });
}
function wall(group, mat, x, y, z, w, h, depth) {
  const g = new T.BoxGeometry(w, h, depth);
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i));
    uv.setXY(
      i,
      (nx > 0.5 ? p.getZ(i) : p.getX(i)) * 0.47,
      (ny > 0.5 ? p.getZ(i) : p.getY(i)) * 0.78,
    );
  }
  piece(group, g, mat, x, y, z);
}
function waterMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      tint: { value: new T.Color(0x548c8a) },
      shallow: { value: new T.Color(0x92b6a7) },
    },
    vertexShader: `varying vec3 pt;void main(){vec4 w=modelMatrix*vec4(position,1.);pt=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 pt;uniform float time;uniform vec3 tint;uniform vec3 shallow;
   void main(){float phase=pt.x*5.2+pt.z*3.6+sin(pt.z*7.+time*.7)*.8-time*1.17;
    float ripple=sin(phase)*.5+.5;float small=sin(pt.x*13.-pt.z*9.+time*1.8)*.5+.5;
    float glint=smoothstep(.92,1.,ripple)*smoothstep(.55,.96,small);
    vec3 col=mix(tint,shallow,.20+.13*ripple+.18*smoothstep(.4,1.53,abs(pt.z)))+vec3(.045,.065,.060)*glint;
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
}
function gateModel(scene, x) {
  const pivots = [];
  for (const side of [-1, 1]) {
    const hinge = new T.Group(),
      g = new T.Group(),
      span = 1.62;
    // Each pair meets in a shallow upstream-facing V.
    for (let i = 0; i < 9; i++)
      box(
        g,
        i % 2 ? 0x95785b : 0x83684e,
        0,
        0.66,
        (-side * (i + 0.5) * span) / 9,
        0.15,
        2.18,
        span / 9 - 0.009,
      );
    for (const y of [-0.24, 0.52, 1.53])
      box(g, iron, 0.096, y, -side * span * 0.5, 0.066, 0.105, span);
    box(g, iron, 0.096, 0.64, -side * span * 0.5, 0.067, 0.09, 2.1).rotation.x =
      side * 0.69;
    box(g, 0x766351, 0.0, 1.8, -side * 0.12, 0.2, 0.2, 2.48);
    box(g, cream, 0, 1.804, side * 0.91, 0.213, 0.204, 0.37);
    lathe(
      g,
      iron,
      0,
      -0.5,
      0,
      [
        [0.114, 0],
        [0.114, 2.47],
        [0.061, 2.55],
      ],
      12,
    );
    for (let i = 0; i < 5; i++)
      for (const y of [0.52, 1.53])
        oval(g, brass, 0.136, y, -side * (0.17 + i * 0.31), 0.024, 0.03, 0.03);
    hinge.add(bake(g));
    hinge.position.set(x, 0, side * half);
    scene.add(hinge);
    pivots.push(hinge);
  }
  return pivots;
}
function wheelModel(scene, x, color) {
  const pedestal = new T.Group();
  box(pedestal, iron, 0, 0.31, 0, 0.32, 0.55, 0.24);
  box(pedestal, brass, 0, 0.085, 0, 0.52, 0.105, 0.37);
  const dial = new T.Group();
  ring(dial, color, 0, 0, 0, 0.25, 0.033);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    wire(
      dial,
      brass,
      [
        [0, 0, 0],
        [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.015],
        [Math.cos(a) * 0.245, Math.sin(a) * 0.245, 0],
      ],
      0.019,
    );
  }
  oval(dial, iron, 0, 0, 0.015, 0.067, 0.067, 0.035);
  oval(dial, 0xe5d1a9, 0.19, 0.15, 0.085, 0.046, 0.044, 0.079);
  const fixed = bake(pedestal),
    wheel = bake(dial);
  fixed.position.set(x, 0.59, 1.91);
  wheel.position.set(x, 1.21, 2.06);
  wheel.scale.setScalar(1.18);
  scene.add(fixed, wheel);
  return wheel;
}
function land(scene, mat, rng) {
  const fixed = new T.Group();
  // Outer reaches have gradual landscaped banks, the chamber has an observation window.
  const grass = new T.MeshLambertMaterial({
    map: gardenTexture("meadow-floor"),
    color: 0xc4d1aa,
  });
  function bankHeight(x, z) {
    const east = T.MathUtils.smoothstep(
      x,
      z < 0 ? -5.3 : 2.9,
      z < 0 ? -3.4 : 4.6,
    );
    const far = T.MathUtils.smoothstep(Math.abs(z), 3.4, 14);
    return (
      0.54 +
      1.48 * east +
      far *
        (0.28 +
          0.44 * Math.sin(x * 0.17 + z * 0.21) +
          0.32 * Math.cos(z * 0.25))
    );
  }
  for (const sign of [-1, 1]) {
    const pos = [],
      idx = [],
      uv = [],
      n = 108,
      m = 28;
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const x = i - 54,
          z = sign * (2.18 + j * 1.25);
        pos.push(x, bankHeight(x, z), z);
        uv.push(x / 3.6, z / 3.6);
        const a = j * (n + 1) + i;
        if (i < n && j < m) {
          if (sign === 1)
            idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
          else idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
        }
      }
    scene.add(new T.Mesh(indexed(pos, idx, uv), grass));
  }
  for (const s of [-1, 1]) {
    const y = lockLevels[(s + 1) / 2];
    for (const side of [-1, 1]) {
      wall(fixed, mat, s * 14.33, y - 0.49, side * 2.08, 21.4, 1.87, 0.99);
      box(fixed, 0xbeb6a1, s * 14.33, y + 0.46, side * 1.86, 21.4, 0.086, 0.54);
    }
  }
  wall(fixed, mat, 0, 0.54, -2.12, 7.3, 3.04, 1.1);
  box(fixed, cream, 0, 2.08, -1.87, 7.36, 0.14, 0.71);

  wall(fixed, mat, 0, -0.41, 1.96, 7.32, 0.67, 0.8);
  for (const x of [-3.55, -1.82, 0, 1.82, 3.55]) {
    box(fixed, iron, x, 0.86, 1.62, 0.074, 1.95, 0.082);
    oval(fixed, brass, x, 1.86, 1.62, 0.064, 0.064, 0.064);
  }
  box(fixed, brass, 0, 1.87, 1.62, 7.22, 0.056, 0.068);
  box(fixed, 0xc4b198, 0, 0.53, 2.47, 7.34, 0.16, 1.39);
  for (let i = 0; i < 15; i++)
    box(
      fixed,
      i % 2 ? 0xb39c7f : 0xc4aa8b,
      (i - 7) * 0.5,
      0.625,
      2.5,
      0.49,
      0.045,
      1.3,
    );
  for (const x of [-3.66, 3.66])
    for (const z of [-1.72, 1.72]) {
      wall(fixed, mat, x, 0.64, z, 0.52, 2.83, 0.47);
      box(fixed, cream, x, 2.1, z, 0.61, 0.14, 0.56);
    }
  for (const x of [-9, -6, 6, 9])
    for (const s of [-1, 1]) {
      const h = lockLevels[x < 0 ? 0 : 1] + 0.51;
      lathe(
        fixed,
        iron,
        x,
        h,
        s * 1.94,
        [
          [0.12, 0],
          [0.11, 0.06],
          [0.056, 0.08],
          [0.056, 0.21],
          [0.097, 0.22],
          [0.09, 0.265],
        ],
        12,
      );
    }

  const yard = bake(fixed);
  scene.add(yard);
  const batch = gardenBatches(scene),
    lib = plantLibrary(batch, { value: 0 });
  for (let i = 0; i < 55; i++) {
    const x = rng() * 53 - 26,
      z = -4.9 - rng() * 21;
    if (x > -9 && x < -3 && z > -12) continue;
    const y = bankHeight(x, z);
    broadleaf(batch, lib, x, z, 2.2 + rng() * 4, rng, true, y);
  }
  batch.flush();
  scene.userData.updateDetail = batch.detail.update;
}
function stationHouse(scene) {
  const g = new T.Group();
  box(g, 0xf1dbab, 0, 1.0, 0, 2.5, 2, 1.95);
  const shape = new T.Shape();
  shape.moveTo(-1.26, 0);
  shape.lineTo(0, 0.85);
  shape.lineTo(1.26, 0);
  shape.closePath();
  piece(
    g,
    new T.ExtrudeGeometry(shape, { depth: 1.95, bevelEnabled: false }),
    0xe8d0a4,
    0,
    2,
    -0.975,
  );
  for (const s of [-1, 1]) {
    box(g, 0x737e7d, s * 0.73, 2.4, 0, 1.84, 0.12, 2.4).rotation.z = -s * 0.59;
    box(g, 0x8ba5a0, s * 0.73, 2.46, 0, 1.84, 0.065, 2.43).rotation.z =
      -s * 0.59;
    for (let i = 0; i < 7; i++)
      box(
        g,
        0x64847f,
        s * 0.73,
        2.51,
        (i - 3) * 0.34,
        1.86,
        0.047,
        0.043,
      ).rotation.z = -s * 0.59;
    box(g, 0x8e654b, s * 0.74, 1.19, 1, 0.7, 0.92, 0.1);
    box(g, 0x9bbfc0, s * 0.74, 1.2, 1.07, 0.57, 0.78, 0.048);
    box(g, cream, s * 0.74, 1.2, 1.11, 0.05, 0.8, 0.053);
    box(g, cream, s * 0.74, 1.2, 1.11, 0.57, 0.048, 0.054);
    box(g, 0x587d6c, s * 0.74, 0.66, 1.13, 0.85, 0.16, 0.24);
    for (let i = 0; i < 7; i++)
      oval(
        g,
        i % 3 ? 0xd89b9d : 0xecce89,
        s * 0.74 + (i - 3) * 0.102,
        0.79 + 0.03 * Math.sin(i * 2),
        1.22,
        0.062,
        0.071,
        0.055,
      );
  }
  box(g, 0x52796e, 0, 0.57, 1.04, 0.42, 1.14, 0.12);
  oval(g, brass, 0.125, 0.59, 1.12, 0.029, 0.031, 0.025);
  const house = bake(g);
  house.position.set(-5.9, 0.56, -5.5);
  house.rotation.y = 0.13;
  scene.add(house);
}
function signals(scene) {
  const board = new T.Group(),
    lamps = [];
  for (const [i, x] of gateSites.entries()) {
    const z = -1.67;
    lathe(
      board,
      iron,
      x,
      2.16,
      z,
      [
        [0.062, 0],
        [0.053, 0.69],
      ],
      10,
    );
    box(board, iron, x, 2.74, z, 0.54, 0.31, 0.16);
    const bulb = new T.MeshBasicMaterial({ color: 0xd4944e });
    const lamp = oval(scene, bulb, x, 2.75, z + 0.095, 0.101, 0.104, 0.035);
    lamps.push(lamp);
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 100;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#32645d";
    ctx.fillRect(0, 0, 256, 100);
    ctx.strokeStyle = "#d5bd85";
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 246, 90);
    ctx.fillStyle = "#fff3d3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 64px system-ui";
    ctx.fillText(i ? "上游" : "下游", 128, 48);
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    piece(
      board,
      new T.PlaneGeometry(0.93, 0.36),
      new T.MeshBasicMaterial({ map }),
      x,
      2.33,
      z + 0.096,
    );
  }
  scene.add(bake(board));
  return lamps;
}
function makeGauge(scene) {
  const g = new T.Group(),
    x = 1.13,
    z = -1.49;
  box(g, cream, x, 1.01, z, 0.27, 2.16, 0.047);
  for (let i = 0; i < 15; i++)
    box(
      g,
      i % 5 === 0 ? 0xb55546 : 0x547479,
      x + (i % 5 === 0 ? 0 : 0.044),
      lockLevels[0] + i * 0.101,
      z + 0.035,
      i % 5 === 0 ? 0.25 : 0.14,
      0.025,
      0.031,
    );
  for (let i = 0; i < 2; i++)
    box(
      g,
      i ? 0xb35e50 : 0x527d86,
      x + 0.27,
      lockLevels[i],
      z,
      0.23,
      0.045,
      0.06,
    );
  scene.add(bake(g));
  const bob = new T.Group();
  oval(bob, 0xe0ac57, 0, 0, 0, 0.14, 0.096, 0.14);
  lathe(
    bob,
    0xa54d45,
    0,
    0.02,
    0,
    [
      [0.032, 0],
      [0.032, 0.13],
    ],
    10,
  );
  const float = bake(bob);
  float.position.set(x, lockLevels[0], z + 0.2);
  scene.add(float);
  return float;
}
export function makeCanalYard(backdrop) {
  const scene = new T.Scene(),
    mat = wallMat(),
    rng = seeded(28213),
    sky = backdrop(scene);
  land(scene, mat, rng);
  stationHouse(scene);
  const water = waterMaterial(),
    waters = [];
  for (const [start, end, y] of [
    [-25, gateSites[0], lockLevels[0]],
    [...gateSites, lockLevels[0]],
    [gateSites[1], 25, lockLevels[1]],
  ]) {
    const mesh = new T.Mesh(new T.PlaneGeometry(end - start, 3.17), water);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((start + end) * 0.5, y, 0);
    scene.add(mesh);
    waters.push(mesh);
  }
  // Water behind the glass has a visible waterline as the chamber fills or drains.
  const windowWater = new T.Mesh(
    new T.PlaneGeometry(7.28, 1),
    new T.MeshBasicMaterial({
      color: 0x4b8989,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );
  windowWater.position.z = 1.57;
  scene.add(windowWater);
  const lamps = signals(scene),
    float = makeGauge(scene),
    gates = gateSites.map((x) => gateModel(scene, x)),
    wheels = [
      wheelModel(scene, -2.75, 0x578797),
      wheelModel(scene, 2.75, 0xb75e4c),
    ];
  const hit = [],
    spots = [
      ...gateSites.map((x) => [x, 1.35, -0.68]),
      [-2.75, 1.25, 2.07],
      [2.75, 1.25, 2.07],
    ];
  for (const [i, p] of spots.entries()) {
    const target = new T.Mesh(
      new T.SphereGeometry(i < 2 ? 0.67 : 0.56, 8, 6),
      new T.MeshBasicMaterial({ visible: false }),
    );
    target.position.set(...p);
    target.userData.control = i;
    scene.add(target);
    hit.push(target);
  }
  const flow = new T.Group(),
    bands = [];
  for (let i = 0; i < 6; i++) {
    const geo = new T.TorusGeometry(1, 0.012, 5, 40),
      r = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
          color: 0xc5e1d5,
          transparent: true,
          depthWrite: false,
        }),
      );
    r.rotation.x = -Math.PI / 2;
    flow.add(r);
    bands.push(r);
  }
  scene.add(flow);
  function step(s, t, dt) {
    sky(t);
    water.uniforms.time.value = t;
    waters[1].position.y = s.level;
    windowWater.scale.y = s.level + 0.31;
    windowWater.position.y = (s.level - 0.31) * 0.5;
    float.position.y = s.level + 0.026 * Math.sin(t * 3);
    for (let k = 0; k < 2; k++) {
      const theta = 0.32 + s.gate[k] * 1.22;
      lamps[k].material.color.setHex(s.gate[k] > 0.998 ? 0x8ac998 : 0xd4944e);
      gates[k].forEach((pivot, j) => (pivot.rotation.y = (j ? -1 : 1) * theta));
      if (s.valve === k) wheels[k].rotation.z += dt * (k ? 2.2 : -2.2);
    }
    flow.visible = s.valve >= 0;
    if (flow.visible) {
      flow.position.set(
        gateSites[s.valve] + (s.valve ? -1 : 1) * 0.68,
        s.level + 0.014,
        -0.37,
      );
      for (let i = 0; i < bands.length; i++) {
        const q = (t * 0.72 + i / 6) % 1,
          r = bands[i];
        r.scale.set(0.04 + q * 0.77, 0.035 + q * 0.52, 1);
        r.material.opacity = 0.43 * (1 - q);
      }
    }
  }
  return { scene, step, hit, spots };
}
