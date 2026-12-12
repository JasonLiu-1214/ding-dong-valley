import * as T from "three";
import { bake, piece } from "./craft.js";
import { groundY } from "./garden-terrain.js";
import { seeded } from "./sculpt.js";

const trees = [
  [-1.65, 18.0, 3.36],
  [7.1, 15.1, 3.58],
  [-1.53, 13.45, 3.34],
  [-6.66, 13, 3.13],
  [-7.55, 7.68, 3.57],
  [6.67, 27.32, 3.66],
  [0.32, 28.65, 3.3],
  [-14.65, 8.72, 3.42],
  [-15.1, 3.18, 3.61],
];

function paintSpray(random) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d"),
    pinks = ["#f3b3c3", "#f7c5ce", "#ffe2d8", "#fce3e7", "#eaa9bb"];
  function flower(x, y, rad) {
    g.save();
    g.translate(x, y);
    g.rotate(random() * 6.28);
    for (let i = 0; i < 5; i++) {
      g.rotate(Math.PI * 0.4);
      g.fillStyle = pinks[Math.floor(random() * pinks.length)];
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(
        -rad * 0.9,
        -rad * 0.44,
        -rad * 0.57,
        -rad * 1.15,
        -rad * 0.15,
        -rad,
      );
      g.lineTo(0, -rad * 0.86);
      g.bezierCurveTo(
        rad * 0.43,
        -rad * 1.23,
        rad * 0.73,
        -rad * 0.66,
        rad * 0.53,
        -rad * 0.34,
      );
      g.quadraticCurveTo(rad * 0.34, -rad * 0.08, 0, 0);
      g.fill();
    }
    g.fillStyle = "#c97790";
    g.beginPath();
    g.arc(0, 0, rad * 0.24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f4d19d";
    g.beginPath();
    g.arc(rad * 0.02, -rad * 0.04, rad * 0.13, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.lineCap = "round";
  g.strokeStyle = "#886b61";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(124, 203);
  g.quadraticCurveTo(128, 158, 146, 113);
  g.stroke();
  for (let i = 0; i < 35; i++) {
    const a = random() * Math.PI * 2,
      r = Math.sqrt(random()),
      x = 128 + Math.cos(a) * r * 95,
      y = 118 + Math.sin(a) * r * 74;
    if (i % 5 === 0) {
      g.save();
      g.translate(x + 10, y + 5);
      g.rotate(a);
      g.fillStyle = "#96a084";
      g.beginPath();
      g.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    flower(x, y, 11 + random() * 8);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function makeBlossomGrove(parent, petalTexture) {
  const rng = seeded(291371),
    group = new T.Group(),
    wood = new T.Group(),
    flowers = [],
    fallen = [];
  const up = new T.Vector3(0, 1, 0);
  const bark = new T.MeshStandardMaterial({ color: 0x856d65, roughness: 0.91 });
  function branch(start, end, base, tip) {
    const delta = end.clone().sub(start);
    const mesh = piece(
      wood,
      new T.CylinderGeometry(tip, base, delta.length(), 7, 1),
      bark,
    );
    mesh.position.copy(start).addScaledVector(delta, 0.5);
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
  }
  const pose = new T.Object3D();
  function matrix(x, y, z, a, b, c, w, h) {
    pose.position.set(x, y, z);
    pose.rotation.set(a, b, c);
    pose.scale.set(w, h, 1);
    pose.updateMatrix();
    return pose.matrix.clone();
  }
  for (const [x, z, h] of trees) {
    const y = groundY(x, z),
      base = new T.Vector3(x, y - 0.06, z);
    const fork = base
      .clone()
      .add(new T.Vector3((rng() - 0.5) * 0.32, h * 0.48, (rng() - 0.5) * 0.3));
    branch(base, fork, 0.047 * h, 0.034 * h);
    const turn = rng() * Math.PI;
    for (let arm = 0; arm < 6; arm++) {
      const a = turn + (arm * Math.PI) / 3 + (rng() - 0.5) * 0.28,
        r = h * (0.23 + rng() * 0.13);
      const mid = fork
        .clone()
        .add(
          new T.Vector3(Math.sin(a) * r * 0.5, h * 0.16, Math.cos(a) * r * 0.5),
        );
      branch(fork, mid, h * 0.031, h * 0.021);
      for (const side of [-1, 1]) {
        const dir = a + side * (0.22 + rng() * 0.51),
          spread = 0.55 + rng() * 0.52;
        const tip = mid
          .clone()
          .add(
            new T.Vector3(
              Math.sin(dir) * r * spread,
              h * (0.13 + rng() * 0.2),
              Math.cos(dir) * r * spread,
            ),
          );
        branch(mid, tip, h * 0.02, 0.014);
        for (let k = 0; k < 15; k++) {
          const u = k / 14;
          const v = mid.clone().lerp(tip, 0.28 + 0.72 * u);
          const phi = rng() * 6.283,
            rad = (0.44 * Math.sqrt(rng()) * h) / 3.4;
          const scale = ((0.57 + rng() * 0.3) * h) / 3.4;
          flowers.push(
            matrix(
              v.x + Math.cos(phi) * rad,
              v.y + Math.sin(u * 2.35) * 0.17 + (rng() - 0.5) * 0.39,
              v.z + Math.sin(phi) * rad,
              (rng() - 0.5) * 1.95,
              rng() * 6.28,
              (rng() - 0.5) * 1.65,
              scale,
              scale,
            ),
          );
        }
      }
    }
    for (let i = 0; i < 54; i++) {
      const a = rng() * Math.PI * 2,
        r = Math.sqrt(rng()) * 2.28,
        px = x + r * Math.cos(a),
        pz = z + r * Math.sin(a);
      const py = groundY(px, pz);
      if (py < -0.16) continue;
      const size = 0.055 + rng() * 0.048;
      fallen.push(
        matrix(px, py + 0.036, pz, -Math.PI / 2, 0, a, size, size * 1.28),
      );
    }
  }
  const twigs = bake(wood);
  wood.traverse((o) => o.geometry?.dispose());
  group.add(twigs);
  function instances(list, mat) {
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(), mat, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  instances(
    flowers,
    new T.MeshLambertMaterial({
      map: paintSpray(rng),
      alphaTest: 0.37,
      side: T.DoubleSide,
    }),
  );
  instances(
    fallen,
    new T.MeshLambertMaterial({
      map: petalTexture,
      color: 0xf2afbf,
      alphaTest: 0.45,
      depthWrite: false,
    }),
  );
  group.name = "春樱花径";
  parent.add(group);
  return group;
}
