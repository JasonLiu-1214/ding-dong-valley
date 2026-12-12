import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { turtleShell } from "./reef-scutes.js";
import { seeded, bakeAssembly } from "./sculpt.js";
import { creaturePosition } from "./reef-pilot.js";
const tau = Math.PI * 2,
  skin = 0x719873,
  dark = 0x233c3b;
function flipper(s, front) {
  const sh = new T.Shape();
  sh.moveTo(0, 0);
  sh.bezierCurveTo(s * 0.21, 0.1, s * 0.72, 0.45, s * 0.9, 0.79);
  sh.bezierCurveTo(s * 0.55, 0.72, s * 0.18, 0.57, 0, 0.23);
  sh.closePath();
  const geo = new T.ExtrudeGeometry(sh, {
    depth: 0.044,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  const g = new T.Group();
  piece(g, geo, skin);
  if (!front) g.scale.set(0.54, 0.68, 0.55);
  return g;
}
function turtle() {
  const g = new T.Group(),
    body = new T.Group(),
    fins = [];
  oval(body, 0xcdbb88, 0, -0.087, 0, 0.49, 0.155, 0.76);
  oval(body, 0x4e7659, 0, 0.045, -0.03, 0.54, 0.31, 0.81);
  g.add(turtleShell());
  const rim = ring(body, 0xb5a771, 0, 0.016, -0.03, 0.527, 0.014, true);
  rim.scale.y = 1.5;
  oval(body, skin, 0, 0.0, 0.71, 0.163, 0.156, 0.32);
  oval(body, 0x8fa775, 0, 0.045, 0.98, 0.213, 0.177, 0.241);
  oval(body, 0xccbd8e, 0, -0.033, 1.093, 0.149, 0.065, 0.118);
  for (const s of [-1, 1]) {
    oval(body, 0xe1d9af, s * 0.167, 0.077, 1.058, 0.047, 0.048, 0.067);
    oval(body, dark, s * 0.194, 0.088, 1.065, 0.036, 0.039, 0.048);
    oval(body, 0xfff0cb, s * 0.218, 0.104, 1.074, 0.009, 0.012, 0.012);
    for (let j = 0; j < 4; j++)
      oval(
        body,
        0x5d8165,
        s * (0.097 + j * 0.025),
        0.17 - j * 0.018,
        1.09 - j * 0.078,
        0.024,
        0.014,
        0.032,
      );
    for (const front of [true, false]) {
      const f = flipper(s, front);
      f.position.set(s * (front ? 0.35 : 0.26), -0.077, front ? 0.41 : -0.48);
      g.add(f);
      fins.push({ f, s, front });
    }
  }
  g.add(bake(body));
  return {
    root: g,
    update(t) {
      for (const { f, s, front } of fins) {
        f.rotation.z =
          s *
          (0.08 + Math.sin(t * (front ? 2.0 : 1.5)) * (front ? 0.48 : 0.27));
        f.rotation.y = s * 0.12 * Math.cos(t * 2);
      }
    },
  };
}
function jelly() {
  const root = new T.Group(),
    bell = new T.Group(),
    inside = new T.Group();
  root.add(bell);
  const jelly = new T.MeshPhongMaterial({
    color: 0xcda7e1,
    emissive: 0x783e92,
    emissiveIntensity: 0.33,
    shininess: 90,
    transparent: true,
    opacity: 0.48,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const rim = new T.MeshBasicMaterial({
    color: 0xe8c5f5,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  lathe(
    bell,
    jelly,
    0,
    0,
    0,
    [
      [0.014, -0.09],
      [0.6, -0.12],
      [0.83, -0.11],
      [0.91, -0.035],
      [0.86, 0.21],
      [0.69, 0.44],
      [0.44, 0.59],
      [0.2, 0.66],
      [0, 0.673],
    ],
    48,
  );
  ring(bell, rim, 0, -0.062, 0, 0.88, 0.019, true);
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2;
    const hoop = piece(
      inside,
      new T.TorusGeometry(0.145, 0.024, 7, 30, Math.PI * 1.6),
      0xe793c7,
      Math.sin(a) * 0.23,
      0.24,
      Math.cos(a) * 0.23,
    );
    hoop.rotation.set(-Math.PI / 2, 0, a + 0.9);
  }
  const stream = new T.Group(),
    filament = new T.MeshBasicMaterial({
      color: 0xd6b0dc,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
  // A fine marginal fringe and four broader oral arms hang below the bell.
  for (let j = 0; j < 56; j++) {
    const a = (j * tau) / 56,
      r = 0.852,
      b = 0.18 + 0.09 * Math.cos(a * 7);
    wire(
      stream,
      filament,
      [
        [r * Math.sin(a), -0.067, r * Math.cos(a)],
        [
          (r + 0.018) * Math.sin(a + 0.013),
          -0.15,
          (r + 0.018) * Math.cos(a + 0.013),
        ],
        [r * Math.sin(a + 0.024), -0.09 - b, r * Math.cos(a + 0.024)],
      ],
      0.007,
    );
  }
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2,
      xyz = [],
      idx = [];
    for (let n = 0; n <= 24; n++) {
      const f = n / 24,
        rr = 0.18 + 0.12 * f,
        turn = a + 0.82 * Math.sin(f * 4.1),
        x = rr * Math.sin(turn),
        z = rr * Math.cos(turn),
        w = (0.052 + 0.034 * Math.sin(31 * f) ** 2) * (1 - 0.65 * f);
      for (const sign of [-1, 1])
        xyz.push(
          x + sign * w * Math.cos(turn),
          -0.03 - 0.79 * f,
          z - sign * w * Math.sin(turn),
        );
      if (n) {
        const k = n * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    piece(
      stream,
      geo,
      new T.MeshPhongMaterial({
        color: 0xe7b6db,
        emissive: 0x56224a,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
  }
  root.add(bake(stream));
  bell.add(bake(inside));
  return {
    root,
    update(t) {
      const f = Math.sin(t * 2.6);
      bell.scale.set(1 + 0.075 * f, 0.65 - 0.1 * f, 1 + 0.075 * f);
      root.rotation.z = 0.066 * Math.sin(t * 0.9);
    },
  };
}
function rayFish() {
  const root = new T.Group(),
    fixed = new T.Group(),
    mantle = new T.Group();
  const pts = [],
    cols = [],
    idx = [],
    uv = [],
    N = 36,
    M = 28,
    c = new T.Color(),
    rng = seeded(2391);
  const cv = document.createElement("canvas");
  cv.width = 640;
  cv.height = 384;
  const ink = cv.getContext("2d");
  ink.fillStyle = "#fff";
  ink.fillRect(0, 0, 640, 384);
  ink.fillStyle = "#9e956e";
  ink.fillRect(0, 0, 640, 370);
  for (let j = 0; j < 85; j++) {
    const x = 10 + rng() * 620,
      y = 14 + rng() * 340,
      r = 3.4 + rng() * 6.9;
    ink.fillStyle = "#497f99";
    ink.beginPath();
    ink.ellipse(x, y, r * 1.18, r, 0, 0, tau);
    ink.fill();
    ink.fillStyle = "#69c4d9";
    ink.beginPath();
    ink.ellipse(x, y - r * 0.075, r * 0.94, r * 0.77, 0, 0, tau);
    ink.fill();
  }
  const marking = new T.CanvasTexture(cv);
  marking.colorSpace = T.SRGBColorSpace;
  marking.anisotropy = 6;
  for (let face = 0; face < 2; face++)
    for (let i = 0; i <= N; i++) {
      const f = i / N,
        z = (f - 0.5) * 1.72,
        span =
          0.028 +
          1.26 *
            Math.sin(f * Math.PI) ** 0.83 *
            (1 + 0.19 * Math.sin(f * Math.PI * 2));
      for (let j = 0; j <= M; j++) {
        const u = (j / M - 0.5) * 2,
          x = span * u,
          n = Math.max(0, 1 - u * u);
        const y =
          (face ? -0.084 : 0.175) * n ** 3 * Math.sin(f * Math.PI) +
          0.077 * Math.abs(u) ** 2;
        pts.push(x, y, z - 0.16 * Math.abs(u) ** 2);
        c.setHex(face ? 0xd4d2ad : 0xffffff);
        uv.push(
          face ? 0.5 : 0.5 + x / 2.95,
          face ? 0.006 : 0.51 + (0.43 * z) / 0.86,
        );
        cols.push(c.r, c.g, c.b);
        if (i && j) {
          const a = pts.length / 3 - 1;
          if (face) idx.push(a - M - 2, a - 1, a, a - M - 2, a, a - M - 1);
          else idx.push(a - M - 2, a, a - 1, a - M - 2, a - M - 1, a);
        }
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const time = { value: 0 },
    mat = new T.MeshStandardMaterial({
      map: marking,
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.65,
    });
  mat.onBeforeCompile = (s) => {
    s.uniforms.swimTime = time;
    s.vertexShader =
      "uniform float swimTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.y+=pow(abs(position.x),1.65)*.24*sin(swimTime*2.8+position.z*2.4);",
      );
  };
  piece(mantle, geo, mat);
  for (const s of [-1, 1]) {
    oval(fixed, 0x8b875e, s * 0.14, 0.143, 0.41, 0.089, 0.08, 0.16);
    oval(fixed, dark, s * 0.144, 0.191, 0.465, 0.053, 0.045, 0.061);
    oval(fixed, 0xffedc6, s * 0.15, 0.217, 0.489, 0.013, 0.012, 0.013);
  }
  wire(
    fixed,
    0x988d68,
    [
      [0, 0, -0.71],
      [0.06, 0.02, -1.02],
      [0.14, 0.063, -1.45],
      [0.15, 0.12, -1.89],
      [0.03, 0.17, -2.19],
    ],
    0.035,
  );
  for (const side of [-1, 1])
    wire(
      fixed,
      0x6cbfd4,
      [
        [side * 0.045, 0.014, -0.74],
        [0.06 + side * 0.035, 0.035, -1.02],
        [0.14 + side * 0.03, 0.078, -1.45],
        [0.15 + side * 0.025, 0.135, -1.89],
        [0.03 + side * 0.016, 0.181, -2.17],
      ],
      0.008,
    );
  root.add(mantle, bake(fixed));
  return {
    root,
    update(t) {
      time.value = t;
    },
  };
}
export function reefAnimals(scene) {
  const group = [turtle(), jelly(), rayFish()];
  for (const a of group) scene.add(a.root);
  const companions = [jelly(), jelly()];
  companions.forEach((a, i) => {
    a.root.scale.setScalar(i ? 0.41 : 0.53);
    scene.add(a.root);
  });
  // A single instanced school follows a loose spiral above the eelgrass.
  const fry = new T.Group(),
    unit = new T.SphereGeometry(1, 12, 8);
  function form(col, x, y, z, rx, ry, rz, angle = 0) {
    const m = piece(fry, unit, col, x, y, z);
    m.scale.set(rx, ry, rz);
    m.rotation.z = angle;
  }
  form(0x82ada5, 0, 0.0, 0, 0.22, 0.085, 0.052);
  form(0xbcc8a1, 0.028, -0.024, 0, 0.17, 0.061, 0.054);
  for (const sign of [-1, 1]) {
    form(0xd1ad64, -0.228, sign * 0.04, 0, 0.084, 0.023, 0.022, sign * -0.67);
    form(0x293d40, 0.14, 0.018, sign * 0.039, 0.016, 0.018, 0.012);
  }
  form(0x86a995, -0.027, 0.064, 0, 0.076, 0.042, 0.012, -0.12);
  bakeAssembly(fry);
  const model = fry.children.find((n) => n.isMesh);
  const fish = new T.InstancedMesh(model.geometry, model.material, 66);
  fish.frustumCulled = false;
  scene.add(fish);
  const d = new T.Object3D(),
    away = new T.Vector3();
  return {
    group,
    update(t, eye) {
      group.forEach((a, i) => {
        const p = creaturePosition(i, t);
        a.root.position.set(p.x, p.y, p.z);
        a.root.rotation.y = p.heading;
        a.update(t);
      });
      companions.forEach((a, i) => {
        const p = group[1].root.position;
        a.root.position.set(
          p.x + (i ? 1 : -1) * 2.1,
          p.y + 0.54 * Math.sin(t + i),
          p.z - 1.8 + i * 0.7,
        );
        a.update(t * 0.86 + i);
      });
      for (let i = 0; i < 66; i++) {
        const site = i % 3,
          g = group[site].root.position,
          a = t * 0.35 + i * 2.399,
          h = Math.sin(i * 6.25) * 0.62;
        d.position.set(
          g.x + (2.6 + 0.5 * Math.sin(i)) * Math.cos(a),
          g.y + 0.42 + h + 0.19 * Math.sin(t * 2 + i),
          g.z + 1.85 * Math.sin(a),
        );
        if (eye) {
          away.subVectors(d.position, eye);
          const dist = away.length();
          if (dist > 0 && dist < 2.8)
            d.position.addScaledVector(away, (2.8 - dist) / dist);
        }
        d.rotation.set(
          0,
          -Math.atan2(1.85 * Math.cos(a), -2.6 * Math.sin(a)),
          0.12 * Math.cos(a),
        );
        d.scale.setScalar(0.64 + (0.34 * (i % 7)) / 7);
        d.updateMatrix();
        fish.setMatrixAt(i, d.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
    },
  };
}
