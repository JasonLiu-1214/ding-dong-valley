import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
const navy = 0x315d62,
  brass = finish(0xc4a068, 0.58, 0.31),
  oak = 0xa5764f,
  ivory = 0xeadab6;
function face(label, ticks) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const k = c.getContext("2d");
  k.fillStyle = "#f1e4bf";
  k.fillRect(0, 0, 256, 256);
  k.save();
  k.translate(128, 128);
  k.strokeStyle = "#56675d";
  for (let i = -10; i <= 10; i++) {
    k.save();
    k.rotate(i * 0.235);
    k.strokeRect(-1, -96, 2, i % 5 === 0 ? 25 : 13);
    k.restore();
  }
  k.restore();
  k.textAlign = "center";
  k.fillStyle = "#345355";
  k.font = "bold 30px system-ui";
  k.fillText(label, 128, 173);
  if (ticks) {
    k.font = "23px system-ui";
    k.fillText("慢", 63, 106);
    k.fillText("快", 194, 106);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
export function helmStand() {
  const root = new T.Group(),
    g = new T.Group(),
    wheel = new T.Group(),
    lever = new T.Group(),
    pointer = new T.Group();
  box(g, navy, 0, 0.44, 0, 1.28, 0.84, 0.46);
  box(g, oak, 0, 0.9, -0.035, 1.39, 0.12, 0.53);
  for (const s of [-1, 1])
    box(g, brass, s * 0.62, 0.51, -0.237, 0.037, 0.71, 0.032);
  wheel.position.set(-0.21, 0.83, -0.34);
  wheel.rotation.order = "YXZ";
  ring(wheel, oak, 0, 0, 0, 0.254, 0.035);
  ring(wheel, brass, 0, 0, 0.007, 0.216, 0.014);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const p = new T.Group();
    p.rotation.z = a;
    wheel.add(p);
    box(p, brass, 0, 0.132, 0, 0.023, 0.242, 0.028);
    oval(p, oak, 0, 0.293, 0, 0.029, 0.067, 0.031);
  }
  oval(wheel, brass, 0, 0, -0.005, 0.07, 0.07, 0.055);
  const dial = new T.Group();
  dial.position.set(0.39, 1.056, -0.21);
  dial.rotation.y = Math.PI;
  ring(dial, brass, 0, 0, 0, 0.143, 0.016);
  piece(dial, new T.CircleGeometry(0.135, 34), face("车钟", true), 0, 0, 0.002);
  pointer.position.z = 0.014;
  box(pointer, 0xb85e49, 0, 0.046, 0, 0.009, 0.1, 0.01);
  oval(pointer, brass, 0, 0, 0, 0.016, 0.016, 0.013);
  dial.add(pointer);
  root.add(dial);
  lever.position.set(0.45, 0.98, -0.105);
  box(lever, brass, 0, 0.11, 0, 0.022, 0.23, 0.029);
  oval(lever, 0xa7584a, 0, 0.215, 0, 0.046, 0.044, 0.044);
  for (const x of [-0.53, 0.04, 0.2])
    oval(g, 0x7c9a88, x, 0.979, -0.185, 0.033, 0.02, 0.034);
  lathe(
    g,
    brass,
    -0.31,
    0.97,
    0.017,
    [
      [0.11, 0],
      [0.12, 0.028],
      [0.103, 0.055],
      [0.08, 0.078],
      [0, 0.09],
    ],
    18,
  );
  for (const s of [-1, 1])
    wire(
      g,
      brass,
      [
        [s * 0.68, 0.97, -0.19],
        [s * 0.69, 1.09, -0.19],
        [s * 0.68, 1.09, 0.12],
      ],
      0.015,
    );
  root.add(bake(g), wheel, lever);
  return {
    root,
    update(s) {
      wheel.rotation.z = -s.rudder * 2.05;
      lever.rotation.x = (s.order - 1) * 0.32;
      pointer.rotation.z = 1.34 - s.order * 0.86;
    },
  };
}
export function gangway() {
  const root = new T.Group(),
    g = new T.Group(),
    length = 1.14;
  for (let i = 0; i < 9; i++)
    box(
      g,
      i % 2 ? oak : 0xc0976b,
      ((i + 0.5) * length) / 9,
      0,
      0,
      length / 9 - 0.006,
      0.071,
      0.87,
    );
  for (const z of [-0.44, 0.44]) {
    box(g, navy, length * 0.5, -0.014, z, length, 0.12, 0.045);
    for (const x of [0.13, 0.54, 1.01])
      box(g, ivory, x, 0.26, z, 0.025, 0.54, 0.026);
    box(g, brass, 0.57, 0.52, z, 0.95, 0.027, 0.035);
  }
  root.add(bake(g));
  return root;
}
