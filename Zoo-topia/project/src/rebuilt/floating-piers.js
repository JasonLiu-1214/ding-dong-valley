import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { piers } from "./harbour-pilot.js";
const navy = 0x3a6465,
  teak = 0xb58c64,
  cream = 0xefdebe,
  iron = finish(0x515b58, 0.31, 0.53),
  brass = finish(0xc5a66a, 0.46, 0.37);
function nameplate(label, color) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 172;
  const g = c.getContext("2d");
  g.fillStyle = "#" + color.toString(16);
  g.fillRect(0, 0, 640, 172);
  g.strokeStyle = "#e7d6ad";
  g.lineWidth = 5;
  g.strokeRect(10, 10, 620, 152);
  g.fillStyle = "#fff0c6";
  g.font = "bold 83px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, 320, 89);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
}
function passenger(k) {
  const g = new T.Group(),
    face = k % 2 ? 0xd1ae81 : 0xb29475,
    coat = [0x648e83, 0xbc8776, 0xc7a05b][k];
  oval(g, coat, 0, 0.41, 0, 0.23, 0.28, 0.18);
  oval(g, face, 0, 0.76, 0, 0.211, 0.205, 0.19);
  for (const s of [-1, 1]) {
    oval(g, face, s * 0.144, 0.923, 0, 0.081, 0.081, 0.051);
    oval(g, 0x4a433e, s * 0.092, 0.797, 0.155, 0.024, 0.028, 0.019);
    oval(g, 0xe6ccb2, s * 0.065, 0.713, 0.162, 0.078, 0.058, 0.055);
    oval(g, face, s * 0.195, 0.46, 0.025, 0.067, 0.145, 0.068);
    oval(g, 0x6c5e50, s * 0.098, 0.098, 0.047, 0.086, 0.084, 0.143);
  }
  oval(g, 0x544a41, 0, 0.754, 0.196, 0.047, 0.028, 0.028);
  box(g, 0x9d7450, 0.26, 0.209, 0.031, 0.158, 0.177, 0.105);
  const a = ring(g, brass, 0.26, 0.314, 0.031, 0.045, 0.009);
  a.scale.x = 0.79;
  return bake(g);
}
function dock(scene, b, i) {
  const root = new T.Group(),
    g = new T.Group();
  root.position.set(b.x, 0, b.z);
  root.rotation.y = b.h;
  scene.add(root);
  for (let n = 0; n < 57; n++)
    box(
      g,
      n % 3 ? teak : 0xcaa37a,
      4.72,
      1.03,
      -10.4 + ((n + 0.5) * 20.8) / 57,
      3.36,
      0.13,
      0.354,
    );
  for (const x of [3.16, 6.28]) {
    box(g, navy, x, 0.72, 0, 0.2, 0.51, 20.82);
    for (let n = -4; n <= 4; n++)
      oval(g, iron, x, 0.285, n * 2.22, 0.23, 0.34, 1.04);
  }
  for (const z of [-8.9, -6.2, -3.1, 3.1, 6.2, 8.9]) {
    const f = ring(g, iron, 3.015, 0.831, z, 0.269, 0.068);
    f.rotation.y = Math.PI / 2;
    for (const k of [-1, 1])
      wire(
        g,
        cream,
        [
          [3.08, 1.12, z + k * 0.19],
          [3.025, 0.96, z + k * 0.13],
        ],
        0.021,
      );
  }
  for (const z of [-6.15, 6.15]) {
    box(g, iron, 3.51, 1.115, z, 0.44, 0.061, 0.58);
    lathe(
      g,
      iron,
      3.51,
      1.14,
      z,
      [
        [0.117, 0],
        [0.146, 0.05],
        [0.1, 0.21],
        [0.152, 0.245],
        [0.145, 0.295],
        [0, 0.295],
      ],
      16,
    );
  }
  for (const side of [-1, 1])
    for (let n = 0; n < 8; n++)
      box(
        g,
        side < 0 ? 0xe1bf6c : 0xe3c786,
        3.27,
        1.102,
        side * (0.91 + n * 0.61),
        0.094,
        0.012,
        0.32,
      );
  for (const z of [-4.7, 4.7])
    for (const x of [4.46, 6.07]) box(g, cream, x, 2.21, z, 0.093, 2.25, 0.098);
  for (const sign of [-1, 1]) {
    box(g, b.tint, 5.31 + sign * 0.61, 3.54, 0, 1.35, 0.106, 10.37).rotation.z =
      -sign * 0.28;
  }
  for (let n = 0; n < 16; n++)
    box(g, cream, 5.31, 3.72, -4.93 + n * 0.66, 0.081, 0.1, 0.128);
  for (const z of [-3.53, 3.56]) {
    box(g, teak, 5.63, 1.54, z, 0.62, 0.12, 2.15);
    box(g, navy, 5.94, 1.79, z, 0.073, 0.42, 2.14);
    for (const o of [-0.79, 0.79])
      box(g, navy, 5.62, 1.29, z + o, 0.47, 0.37, 0.087);
  }
  for (const z of [-7.45, 7.45]) {
    box(g, navy, 5.39, 2.15, z, 0.133, 2.18, 0.14);
    box(g, b.tint, 5.39, 3.32, z, 1.61, 0.53, 0.086);
    const label = piece(
      g,
      new T.PlaneGeometry(1.56, 0.43),
      nameplate(b.name, b.tint),
      5.39,
      3.34,
      z + 0.05,
    );
    const side = piece(
      g,
      new T.PlaneGeometry(1.95, 0.53),
      label.material,
      5.27,
      2.99,
      z,
    );
    side.rotation.y = -Math.PI / 2;
    if (i === 1) {
      lathe(
        g,
        0xa77755,
        5.57,
        1.1,
        z + 0.33,
        [
          [0.28, 0],
          [0.38, 0.44],
          [0.36, 0.49],
          [0, 0.49],
        ],
        14,
      );
      wire(
        g,
        teak,
        [
          [5.57, 1.54, z + 0.33],
          [5.5, 2.09, z + 0.36],
          [5.64, 2.67, z + 0.32],
        ],
        0.079,
      );
      for (let n = 0; n < 6; n++) {
        const a = n * 2.4;
        oval(
          g,
          [0xbb7244, 0xd59b53, 0xc38548][n % 3],
          5.6 + 0.26 * Math.cos(a),
          2.7 + 0.18 * Math.sin(n),
          z + 0.34 + 0.33 * Math.sin(a),
          0.4,
          0.34,
          0.37,
        );
      }
    } else {
      box(g, i ? 0xf5ca83 : 0xd6cdb5, 5.39, 3.79, z, 0.32, 0.46, 0.32);
      box(g, b.tint, 5.39, 4.02, z, 0.42, 0.071, 0.42);
    }
  }
  const people = Array.from({ length: 3 }, (_, k) => {
    const o = passenger(k);
    root.add(o);
    o.position.set(4.38 + 0.27 * k, 1.103, -1.1 + k * 0.91);
    o.rotation.y = -Math.PI / 2;
    return o;
  });
  root.add(bake(g));
  return { root, people };
}
export function floatingPiers(scene) {
  const docks = piers.map((b, i) => dock(scene, b, i));
  const ropes = new T.InstancedMesh(
    new T.CylinderGeometry(0.024, 0.024, 1, 7),
    new T.MeshStandardMaterial({ color: 0xb6a07b, roughness: 1 }),
    24,
  );
  ropes.frustumCulled = false;
  scene.add(ropes);
  const d = new T.Object3D(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    last = new T.Vector3(),
    next = new T.Vector3(),
    dir = new T.Vector3();
  function update(ship, s) {
    ropes.visible = s.rope > 0.006;
    if (ropes.visible) {
      const quay = docks[s.stage === "tying" ? s.target : s.at].root;
      ship.updateWorldMatrix(true, false);
      quay.updateWorldMatrix(true, false);
      for (const sign of [-1, 1]) {
        a.set(2.45, 1.53, sign * 4.55).applyMatrix4(ship.matrixWorld);
        b.set(3.51, 1.37, sign * 6.15).applyMatrix4(quay.matrixWorld);
        b.lerp(a, 1 - s.rope);
        last.copy(a);
        for (let j = 0; j < 12; j++) {
          const f = (j + 1) / 12;
          next.copy(a).lerp(b, f);
          next.y -= Math.sin(Math.PI * f) * (0.12 + 0.39 * (1 - s.rope));
          dir.subVectors(next, last);
          d.position.copy(last).lerp(next, 0.5);
          d.scale.set(1, dir.length(), 1);
          d.quaternion.setFromUnitVectors(
            T.Object3D.DEFAULT_UP,
            dir.normalize(),
          );
          d.updateMatrix();
          ropes.setMatrixAt((sign === 1 ? 12 : 0) + j, d.matrix);
          last.copy(next);
        }
      }
      ropes.instanceMatrix.needsUpdate = true;
    }
  }
  return { docks, update };
}
