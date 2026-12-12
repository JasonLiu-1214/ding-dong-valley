import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
const ochre = 0xe4ae46,
  ivory = 0xe8dfbc,
  teal = 0x366765,
  brass = finish(0xd4b574, 0.5, 0.3),
  iron = finish(0x38565a, 0.39, 0.43),
  rubber = 0x394845;
function dial(label, hue) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d");
  g.fillStyle = "#e9dfbd";
  g.beginPath();
  g.arc(96, 96, 95, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(96, 96);
  for (let i = 0; i < 21; i++) {
    g.save();
    g.rotate((i - 10) * 0.222);
    g.fillStyle = i > 15 ? hue : "#4a6159";
    g.fillRect(-1.9, -78, 3.8, i % 5 === 0 ? 19 : 9);
    g.restore();
  }
  g.restore();
  g.textAlign = "center";
  g.font = "bold 32px system-ui";
  g.fillStyle = "#344f4c";
  g.fillText(label, 96, 143);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: tex });
}
function plate() {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 104;
  const g = c.getContext("2d");
  g.fillStyle = "#36595a";
  g.fillRect(0, 0, 384, 104);
  g.strokeStyle = "#ddd3ae";
  g.lineWidth = 4;
  g.strokeRect(6, 6, 372, 92);
  g.fillStyle = "#f6eacd";
  g.font = "bold 64px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("泡 泡 号", 192, 55);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
}
export function makeReefSub() {
  const root = new T.Group(),
    shell = new T.Group(),
    fixtures = new T.Group(),
    hud = new T.Group(),
    prop = new T.Group();
  const hull = lathe(
    shell,
    ochre,
    0,
    0,
    0,
    [
      [0, -1.64],
      [0.31, -1.48],
      [0.65, -1.16],
      [0.79, -0.64],
      [0.83, 0.26],
      [0.78, 0.71],
      [0.57, 0.99],
      [0.17, 1.14],
      [0, 1.15],
    ],
    40,
  );
  hull.rotation.x = Math.PI / 2;
  hull.scale.x = 1.13;
  for (const z of [-1.03, -0.54, 0.45]) {
    const band = ring(
      shell,
      z === -0.54 ? teal : brass,
      0,
      0,
      z,
      z === -1.03 ? 0.69 : 0.8,
      z === -0.54 ? 0.053 : 0.026,
    );
    band.scale.x = 1.13;
  }
  for (const s of [-1, 1]) {
    wire(
      shell,
      iron,
      [
        [s * 0.69, -0.37, 0.92],
        [s * 0.72, -0.86, 0.9],
        [s * 0.72, -0.87, -1.3],
        [s * 0.66, -0.44, -1.35],
      ],
      0.056,
    );
    for (const z of [-0.83, 0.45])
      wire(
        shell,
        brass,
        [
          [s * 0.62, -0.45, z],
          [s * 0.72, -0.85, z],
        ],
        0.042,
      );
    const side = ring(shell, brass, s * 0.89, 0.055, -0.19, 0.243, 0.035);
    side.rotation.y = Math.PI / 2;
    oval(shell, 0x49797d, s * 0.9, 0.055, -0.19, 0.019, 0.208, 0.211);
    for (let i = 0; i < 8; i++)
      oval(
        shell,
        iron,
        s * 0.925,
        0.055 + 0.242 * Math.sin((i * Math.PI) / 4),
        -0.19 + 0.242 * Math.cos((i * Math.PI) / 4),
        0.015,
        0.021,
        0.021,
      );
    const name = piece(
      shell,
      new T.PlaneGeometry(0.67, 0.18),
      plate(),
      s * 0.81,
      -0.23,
      0.195,
    );
    name.rotation.y = (s * Math.PI) / 2;
    oval(shell, teal, s * 0.91, -0.13, -0.87, 0.14, 0.068, 0.42);
    box(shell, ivory, s * 1.02, -0.14, -0.88, 0.29, 0.043, 0.27);
  }
  const glass = new T.MeshPhysicalMaterial({
    color: 0xa0d2ca,
    roughness: 0.12,
    metalness: 0.13,
    transparent: true,
    opacity: 0.19,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const dome = piece(
    shell,
    new T.SphereGeometry(0.77, 36, 21, 0, Math.PI * 2, 0, Math.PI * 0.52),
    glass,
    0,
    0.51,
    0.26,
  );
  dome.scale.set(1.12, 0.85, 1.03);
  const rim = ring(shell, brass, 0, 0.51, 0.26, 0.787, 0.036, true);
  rim.scale.x = 1.11;
  for (const s of [-1, 1])
    wire(
      shell,
      brass,
      [
        [s * 0.81, 0.52, 0.26],
        [s * 0.74, 0.78, 0.26],
        [s * 0.47, 1.04, 0.26],
        [s * 0.05, 1.16, 0.26],
      ],
      0.025,
    );
  // The operating panel faces the viewport in the dome. Moving needles remain independent.
  box(fixtures, teal, 0, 0.541, 0.82, 1.03, 0.22, 0.26);
  const cockpitFrame = new T.Group();
  const rimFront = ring(cockpitFrame, teal, 0, 0.85, 0.82, 0.76, 0.065);
  rimFront.scale.set(1.42, 0.75, 1);
  const bead = ring(cockpitFrame, brass, 0, 0.85, 0.795, 0.745, 0.018);
  bead.scale.set(1.42, 0.75, 1);
  for (const s of [-1, 1]) {
    wire(
      cockpitFrame,
      iron,
      [
        [s * 0.72, 0.14, 0.15],
        [s * 0.8, 0.51, 0.32],
        [s * 0.96, 0.83, 0.72],
        [s * 0.85, 1.17, 0.82],
      ],
      0.063,
    );
    wire(
      cockpitFrame,
      brass,
      [
        [s * 0.38, 0.43, 0.4],
        [s * 0.59, 0.43, 0.43],
        [s * 0.64, 0.53, 0.51],
      ],
      0.019,
    );
    box(cockpitFrame, teal, s * 0.58, 0.37, 0.59, 0.37, 0.13, 0.49);
    const knob = oval(
      cockpitFrame,
      s > 0 ? 0xa95540 : 0x688e75,
      s * 0.49,
      0.54,
      0.57,
      0.048,
      0.068,
      0.048,
    );
    knob.rotation.x = -0.41;
    for (let j = 0; j < 4; j++)
      oval(
        cockpitFrame,
        brass,
        s * (0.54 + j * 0.087),
        0.446,
        0.676,
        0.014,
        0.014,
        0.014,
      );
  }
  box(cockpitFrame, teal, 0, 0.3, 0.71, 1.52, 0.28, 0.3);
  const interior = bake(cockpitFrame);
  const needles = [];
  for (const [i, label] of ["深度", "水舱"].entries()) {
    const block = new T.Group();
    block.position.set((i - 0.5) * 0.4, 0.624, 0.685);
    block.rotation.set(-0.28, Math.PI, 0, "YXZ");
    fixtures.add(block);
    ring(block, brass, 0, 0, 0.01, 0.131, 0.014);
    piece(
      block,
      new T.CircleGeometry(0.126, 35),
      dial(label, i ? "#c1934c" : "#629b86"),
      0,
      0,
      0.014,
    );
    const axis = new T.Group();
    axis.position.set(0, 0, 0.022);
    block.add(axis);
    box(axis, 0xb56046, 0, 0.042, 0, 0.009, 0.085, 0.008);
    oval(axis, brass, 0, 0, 0.007, 0.017, 0.017, 0.012);
    needles.push(axis);
  }
  oval(shell, 0x73583f, 0, 0.54, 0.13, 0.28, 0.1, 0.31);
  for (const z of [-0.38, -0.03])
    box(shell, teal, 0, 0.65, z, 0.46, 0.24, 0.075);
  wire(
    shell,
    teal,
    [
      [0.38, 0.69, -0.61],
      [0.38, 1.35, -0.61],
      [0.38, 1.4, -0.45],
    ],
    0.072,
  );
  const lamp = new T.MeshStandardMaterial({
    color: 0xffe5a1,
    emissive: 0xffd98b,
    emissiveIntensity: 0.94,
  });
  for (const s of [-1, 1]) {
    oval(shell, iron, s * 0.59, 0.14, 0.92, 0.18, 0.17, 0.19);
    oval(shell, lamp, s * 0.59, 0.14, 1.073, 0.129, 0.12, 0.053);
  }
  const lampLight = new T.SpotLight(0xffefc5, 21, 12, 0.49, 0.6, 1.2);
  lampLight.position.set(0, 0.16, 0.98);
  lampLight.target.position.set(0, -0.38, 8);
  root.add(lampLight, lampLight.target);
  prop.position.set(0, 0, -1.56);
  for (let i = 0; i < 4; i++) {
    const a = new T.Group();
    a.rotation.z = (i * Math.PI) / 2;
    prop.add(a);
    oval(a, brass, 0.065, 0.2, 0, 0.091, 0.22, 0.032).rotation.z = -0.3;
  }
  ring(shell, iron, 0, 0, -1.55, 0.47, 0.045);
  oval(shell, iron, 0, 0, -1.6, 0.09, 0.09, 0.13);
  const body = bake(shell),
    dialRotation = new T.Quaternion().setFromEuler(
      new T.Euler(-0.28, Math.PI, 0, "YXZ"),
    );
  // Bake fixed bezels separately so the two gauge pointers can keep moving.
  const parked = needles.map((a) => {
    a.updateWorldMatrix(true, false);
    const matrix = a.matrixWorld.clone();
    a.removeFromParent();
    return matrix;
  });
  const panel = bake(fixtures);
  parked.forEach((matrix, i) => {
    matrix.decompose(
      needles[i].position,
      needles[i].quaternion,
      needles[i].scale,
    );
    hud.add(needles[i]);
  });
  interior.visible = false;
  root.add(body, panel, hud, prop, interior);
  return {
    root,
    lights: lampLight,
    update(s, dt, cockpit, lights) {
      body.visible = !cockpit;
      interior.visible = cockpit;
      prop.visible = !cockpit;
      prop.rotation.z += dt * s.speed * 8.1;
      lampLight.visible = lights;
      // The pointers rotate around the dial normal, independently of the vehicle's attitude.
      needles.forEach((a, i) => {
        a.quaternion.copy(dialRotation);
        a.rotateZ(2.0 - (i ? s.tank : -s.y / 11) * 4);
      });
      root.position.set(s.x, s.y, s.z);
      root.rotation.set(s.pitch, s.heading, s.roll, "YXZ");
    },
  };
}
