import { broadleaf, gardenBatches, plantLibrary } from "./garden-flora.js";
import * as T from "three";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import { gardenTexture, indexed } from "./garden-terrain.js";
import { seeded } from "./sculpt.js";
import { ground, pads, folds } from "./paper-flight.js";

function makeTurf(scene) {
  const pos = [],
    colors = [],
    uv = [],
    indices = [],
    n = 88;
  const tone = new T.Color(),
    pale = new T.Color(0xd8ddaa),
    green = new T.Color(0xadc78d);
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * 160,
        z = (j / n - 0.5) * 158 - 20;
      pos.push(x, ground(x, z), z);
      uv.push(x / 3.7, z / 3.7);
      tone
        .copy(pale)
        .lerp(
          green,
          0.48 +
            0.23 * Math.sin(z * 0.59) +
            0.17 * Math.cos(x * 0.38 + z * 0.1),
        );
      colors.push(tone.r, tone.g, tone.b);
      if (i < n && j < n) {
        const k = j * (n + 1) + i;
        indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  const mesh = new T.Mesh(
    indexed(pos, indices, uv, colors),
    new T.MeshLambertMaterial({
      map: gardenTexture("meadow-floor"),
      vertexColors: true,
    }),
  );
  scene.add(mesh);
  return mesh;
}
function hedgerows(scene, rng) {
  const groups = new T.Group();
  // The near field stays clear; trees and hedges follow its boundary.
  const batch = gardenBatches(scene),
    species = plantLibrary(batch, { value: 0 });
  for (let j = 0; j < 49; j++) {
    const x = j < 31 ? (j % 2 ? -1 : 1) * (13 + rng() * 8) : (rng() - 0.5) * 62,
      z = j < 31 ? 6 - rng() * 48 : -41 - rng() * 16;
    broadleaf(batch, species, x, z, 2.6 + rng() * 4.0, rng, true, ground(x, z));
  }
  batch.flush();
  scene.userData.updateDetail=batch.detail.update;
  for (let j = 0; j < 16; j++) {
    const a = j * 0.39,
      x = Math.sin(a) * 79,
      z = Math.cos(a) * 67 - 18;
    oval(
      groups,
      [0x8ea998, 0x99ae99, 0x97aaab][j % 3],
      x,
      -2.6,
      z,
      8 + rng() * 15,
      5 + rng() * 8,
      9 + rng() * 9,
    );
  }
  scene.add(bake(groups));
}
function windmill(scene) {
  const g = new T.Group(),
    x = -10.3,
    z = -24.6,
    y = ground(x, z);
  lathe(
    g,
    0xead7af,
    x,
    y,
    z,
    [
      [1.0, 0],
      [0.79, 2.2],
      [0.62, 3.42],
    ],
    24,
  );
  lathe(
    g,
    0xac735e,
    x,
    y + 3.4,
    z,
    [
      [0.71, 0],
      [0.64, 0.19],
      [0.12, 1.05],
    ],
    24,
  );
  box(g, 0x5d8680, x, y + 0.49, z + 0.91, 0.55, 1.0, 0.18);
  box(g, 0x63827d, x, y + 1.85, z + 0.739, 0.46, 0.5, 0.08);
  for (const side of [-1, 1])
    box(g, 0xf1d7a3, x + side * 0.11, y + 1.85, z + 0.79, 0.03, 0.48, 0.03);
  const sails = new T.Group();
  for (let k = 0; k < 4; k++) {
    const blade = new T.Group();
    blade.rotation.z = (k * Math.PI) / 2;
    sails.add(blade);
    box(blade, 0x8a7054, 0, 1.0, 0, 0.065, 2.08, 0.068);
    box(blade, 0xf3dfb8, 0.15, 1.24, -0.012, 0.3, 1.25, 0.03);
    for (let q = 0; q < 5; q++)
      box(blade, 0xaf8861, 0.15, 0.68 + 0.275 * q, 0.018, 0.32, 0.028, 0.025);
  }
  const rot = bake(sails);
  rot.position.set(x, y + 2.8, z + 0.8);
  oval(g, 0x98754b, x, y + 2.8, z + 0.88, 0.126, 0.126, 0.12);
  scene.add(bake(g), rot);
  return rot;
}
function timber() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 96;
  const c = cv.getContext("2d"),
    r = seeded(7251);
  c.fillStyle = "#cda77d";
  c.fillRect(0, 0, 512, 96);
  for (let j = 0; j < 225; j++) {
    const start = r() * 600 - 90,
      y = r() * 96,
      length = 20 + r() * 260;
    c.beginPath();
    c.moveTo(start, y);
    c.bezierCurveTo(
      start + length * 0.23,
      y - 1 - r() * 4,
      start + length * 0.62,
      y + r() * 5,
      start + length,
      y + 0.3,
    );
    c.strokeStyle = j % 3 ? "rgba(115,75,44,.16)" : "rgba(253,220,166,.30)";
    c.lineWidth = 0.4 + r() * 0.95;
    c.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const x = r() * 480,
      y = 10 + r() * 74;
    for (let j = 0; j < 4; j++) {
      c.strokeStyle = "rgba(130,87,49,.24)";
      c.lineWidth = 0.6;
      c.beginPath();
      c.ellipse(x, y, 3 + j * 3.1, 0.65 + j * 0.54, -0.06, 0, Math.PI * 2);
      c.stroke();
    }
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.78 });
}
function table(scene) {
  const g = new T.Group(),
    y = ground(0, 0),
    plank = timber();
  for (let i = 0; i < 8; i++)
    box(g, plank, 0, y + 1.43, -0.61 + i * 0.18, 2.73, 0.096, 0.173);
  for (const x of [-1.13, 1.13])
    for (const z of [-0.52, 0.55])
      box(g, 0x72988a, x, y + 0.72, z, 0.115, 1.4, 0.115);
  for (const x of [-1.18, 1.18])
    box(g, 0x739887, x, y + 1.34, 0.05, 0.082, 0.17, 1.47);
  for (let j = 0; j < 3; j++)
    box(
      g,
      [0xe6be8e, 0xbfdacd, 0xe4aaa4][j],
      -0.92,
      y + 1.497 + j * 0.009,
      -0.12,
      0.48,
      0.009,
      0.68,
    ).rotation.y = 0.07 * j;
  const ruler = new T.Group();
  box(ruler, 0xe2c287, 0, 0, 0, 0.62, 0.014, 0.106);
  for (let j = 0; j <= 20; j++)
    box(
      ruler,
      0x896b4c,
      -0.275 + j * 0.0275,
      0.009,
      -0.034 + (j % 5 === 0 ? 0.013 : 0),
      0.005,
      0.003,
      j % 5 === 0 ? 0.056 : 0.033,
    );
  ruler.position.set(-0.88, y + 1.485, 0.47);
  ruler.rotation.y = -0.16;
  g.add(ruler);
  const pencil = lathe(
    g,
    0xcf984f,
    0.93,
    y + 1.52,
    0.17,
    [
      [0.029, -0.24],
      [0.028, 0.21],
      [0.003, 0.27],
    ],
    6,
  );
  pencil.rotation.z = 1.54;
  pencil.rotation.y = 0.37;
  scene.add(bake(g));
}
function windsock(scene, x, z, h) {
  const g = new T.Group(),
    y = ground(x, z);
  lathe(
    g,
    0xb49469,
    x,
    y,
    z,
    [
      [0.055, 0],
      [0.041, h],
    ],
    12,
  );
  oval(g, 0xe1bf77, x, y + h, z, 0.072, 0.076, 0.072);
  const sock = new T.Group();
  for (let j = 0; j < 6; j++) {
    const radius0 = 0.19 - j * 0.023,
      radius1 = radius0 - 0.023;
    const m = piece(
      sock,
      new T.CylinderGeometry(radius1, radius0, 0.18, 14, 1, true),
      j % 2 ? 0xf3e4bd : 0xd6896d,
      0.13 + j * 0.178,
      -0.027 * j,
      0,
    );
    m.rotation.z = -Math.PI / 2 - 0.13;
  }
  const cloth = bake(sock);
  cloth.position.set(x, y + h - 0.06, z);
  scene.add(bake(g), cloth);
  return cloth;
}
function pad(scene, p, index) {
  const pos = [],
    uv = [],
    indices = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i * Math.PI) / 48;
    for (const r of [0.89, 1]) {
      const x = p.x + Math.sin(a) * p.r * r,
        z = p.z + Math.cos(a) * p.r * r;
      pos.push(x, ground(x, z) + 0.038, z);
      uv.push(0, 0);
    }
    if (i < 96) {
      const id = i * 2;
      indices.push(id, id + 1, id + 2, id + 2, id + 1, id + 3);
    }
  }
  const trim = new T.Mesh(
    indexed(pos, indices, uv),
    new T.MeshLambertMaterial({ side: T.DoubleSide, color: p.color }),
  );
  scene.add(trim);
  const emblem = new T.Group(),
    ivory = 0xffecc3;
  if (index === 0) {
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      oval(
        emblem,
        ivory,
        Math.sin(a) * 0.37,
        0.017,
        Math.cos(a) * 0.37,
        0.146,
        0.025,
        0.284,
      ).rotation.y = a;
    }
    oval(emblem, 0xe0aa50, 0, 0.034, 0, 0.202, 0.025, 0.202);
  } else if (index === 1) {
    for (let j = 0; j < 4; j++) {
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [0, 0.018, 0, 0.53, 0.02, 0.13, 0.38, 0.02, 0.59],
          3,
        ),
      );
      geo.computeVertexNormals();
      const mat = new T.MeshLambertMaterial({
        color: j % 2 ? ivory : 0x69a8a4,
        side: T.DoubleSide,
      });
      piece(emblem, geo, mat).rotation.y = (j * Math.PI) / 2;
    }
  } else {
    const star = new T.Shape();
    for (let j = 0; j < 10; j++) {
      const a = Math.PI / 2 + (j * Math.PI) / 5,
        r = j % 2 ? 0.27 : 0.62;
      if (j) star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    star.closePath();
    piece(emblem, new T.ShapeGeometry(star), ivory).rotation.x = -Math.PI / 2;
  }
  const deco = bake(emblem);
  deco.position.set(p.x, ground(p.x, p.z) + 0.065, p.z);
  scene.add(deco);
  const flag = new T.Group(),
    px = p.x + p.r * 0.88,
    pz = p.z - p.r * 0.77,
    py = ground(px, pz);
  lathe(
    flag,
    0x9b8061,
    px,
    py,
    pz,
    [
      [0.035, 0],
      [0.028, 1.35],
    ],
    10,
  );
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, 0, 0, 0.68, -0.09, 0.035, 0, -0.3, 0], 3),
  );
  geometry.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ color: p.color, side: T.DoubleSide });
  piece(flag, geometry, mat, px, py + 1.32, pz);
  scene.add(bake(flag));
}
function floweringField(scene, rng) {
  const tex = gardenTexture("aster");
  const geo = new T.PlaneGeometry(0.31, 0.39);
  geo.translate(0, 0.19, 0);
  const mat = new T.MeshLambertMaterial({
    map: tex,
    alphaTest: 0.44,
    side: T.DoubleSide,
  });
  const mesh = new T.InstancedMesh(geo, mat, 1600),
    pose = new T.Object3D(),
    col = new T.Color();
  let count = 0;
  for (let j = 0; j < 118; j++) {
    const x = (rng() - 0.5) * 58,
      z = 5 - rng() * 55;
    if (
      (Math.abs(x) < 2.15 && z > -3) ||
      pads.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 1.05)
    )
      continue;
    for (let k = 0; k < 12; k++) {
      const px = x + (rng() - 0.5) * 2.8,
        pz = z + (rng() - 0.5) * 1.72;
      pose.position.set(px, ground(px, pz) + 0.022, pz);
      pose.rotation.y = rng() * Math.PI;
      pose.scale.setScalar(0.7 + rng() * 0.72);
      pose.updateMatrix();
      mesh.setMatrixAt(count, pose.matrix);
      mesh.setColorAt(
        count++,
        col.setHex([0xf5d4a4, 0xf5e5ae, 0xe8b7bf, 0xd8bcd8][j % 4]),
      );
    }
  }
  mesh.count = count;
  mesh.computeBoundingSphere();
  scene.add(mesh);
}
function contactPatch(scene) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 80;
  const c = cv.getContext("2d"),
    g = c.createRadialGradient(40, 40, 2, 40, 40, 38);
  g.addColorStop(0, "rgba(0,0,0,.82)");
  g.addColorStop(0.45, "rgba(0,0,0,.51)");
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(0, 0, 80, 80);
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
      opacity: 0.27,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  scene.add(m);
  return m;
}
export function makePaperAirfield(backdrop) {
  const scene = new T.Scene(),
    rng = seeded(6831),
    sync = backdrop(scene),
    turf = makeTurf(scene);
  hedgerows(scene, rng);
  table(scene);
  floweringField(scene, rng);
  const mill = windmill(scene);
  const socks = [
    windsock(scene, 1.97, -0.9, 2.48),
    windsock(scene, -8.25, -16, 2.45),
    windsock(scene, 6.6, -29, 2.3),
  ];
  pads.forEach((p, i) => pad(scene, p, i));
  const shadow = contactPatch(scene);
  return {
    scene,
    turf,
    shadow,
    step(t, wind) {
      sync(t);
      mill.rotation.z = -t * 0.33;
      const heading = Math.atan2(-wind[1], wind[0]);
      socks.forEach((s, i) => {
        s.rotation.order = "YXZ";
        s.rotation.y = heading + 0.065 * Math.sin(t * 2.1 + i);
        s.rotation.z = 0.075 * Math.sin(t * 3 + i);
      });
    },
  };
}
export function foldedPaper(i) {
  const fold = folds[i],
    g = new T.Group(),
    w = fold.span,
    l = fold.length;
  const sideColors = [0xf8e9cf, 0xf3e6c7];
  function facet(points, color) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(points.flat(), 3),
    );
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({
      color,
      roughness: 0.84,
      side: T.DoubleSide,
    });
    piece(g, geo, mat);
  }
  for (const s of [-1, 1]) {
    const nose = [0, 0.018, -l * 0.74],
      keel = [s * 0.025, -0.13, l * 0.52],
      inner = [s * w * 0.16, 0.085, l * 0.5],
      tip = [s * w, 0.17, l * [0.47, 0.11, 0.31][i]],
      corner = [s * w * [0.62, 0.88, 0.79][i], 0.119, l * 0.51],
      ridge = [s * w * 0.51, 0.133, l * [0.273, 0.22, 0.25][i]];
    facet([nose, keel, inner], s < 0 ? 0xcebd9f : 0xe1cdb0);
    facet([nose, inner, ridge], s < 0 ? 0xf6e3bf : 0xe7d6b8);
    facet([inner, corner, ridge], sideColors[s < 0 ? 0 : 1]);
    facet([nose, ridge, tip], sideColors[s < 0 ? 1 : 0]);
    facet([ridge, corner, tip], fold.color);
    const stripeA = nose.map((v, k) => v * 0.27 + tip[k] * 0.73),
      stripeB = nose.map((v, k) => v * 0.22 + tip[k] * 0.78),
      stripeC = ridge.map((v, k) => v * 0.6 + tip[k] * 0.4);
    for (const p of [stripeA, stripeB, stripeC]) p[1] += 0.004;
    facet([stripeA, stripeB, stripeC], fold.color);
  }
  return bake(g);
}
