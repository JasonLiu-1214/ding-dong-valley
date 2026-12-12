import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
const brass = finish(0xc3a36c, 0.52, 0.36),
  oak = 0xad815b,
  teal = 0x3e706c;
function deskSurface() {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 512;
  const ctx = c.getContext("2d"),
    rng = seeded(9401);
  ctx.fillStyle = "#48756e";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 20000; i++) {
    ctx.fillStyle = i % 3 ? "rgba(206,220,180,.083)" : "rgba(26,66,62,.15)";
    const x = rng() * 768,
      y = rng() * 512;
    ctx.fillRect(x, y, 0.7 + rng() * 2, 1 + rng() * 1.9);
  }
  ctx.setLineDash([5, 3]);
  ctx.strokeStyle = "#bcae80";
  ctx.lineWidth = 2;
  ctx.strokeRect(11, 10, 746, 492);
  ctx.setLineDash([]);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return new T.MeshStandardMaterial({ map: tex, roughness: 1 });
}
function shear(s) {
  const g = new T.Group(),
    blade = new T.Shape();
  blade.moveTo(-0.027, -0.031);
  blade.lineTo(s * 0.033, 0.21);
  blade.lineTo(s * 0.012, 0.39);
  blade.quadraticCurveTo(s * 0.007, 0.404, -s * 0.012, 0.382);
  blade.lineTo(-s * 0.055, 0.065);
  blade.closePath();
  const geo = new T.ExtrudeGeometry(blade, {
    depth: 0.012,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  piece(g, geo, finish(0xced2ca, 0.65, 0.27));
  wire(
    g,
    brass,
    [
      [0, 0, 0],
      [s * 0.035, 0, 0.11],
      [s * 0.075, 0, 0.18],
    ],
    0.015,
  );
  const grip = ring(g, teal, s * 0.079, 0.003, 0.2, 0.07, 0.018, true);
  grip.scale.set(1, 1.42, 1);
  return bake(g);
}
export function makeSnowCraftTable() {
  const scene = new T.Scene(),
    g = new T.Group();
  scene.background = new T.Color(0xcfcfc0);
  scene.fog = new T.FogExp2(0xd6d7c8, 0.039);
  scene.add(new T.HemisphereLight(0xf4edda, 0xaaa993, 1.78));
  const sun = new T.DirectionalLight(0xffe3b9, 2.7);
  sun.position.set(-4.5, 7, 2.5);
  scene.add(sun);
  const bounce = new T.DirectionalLight(0xc6e4ef, 0.91);
  bounce.position.set(3, 2, -4);
  scene.add(bounce);
  box(g, oak, 0, 0.95, 0, 4.45, 0.19, 3.33);
  box(g, teal, 0, 0.811, 0, 4.29, 0.15, 3.18);
  for (const x of [-1.91, 1.91])
    for (const z of [-1.4, 1.4]) box(g, teal, x, 0.39, z, 0.17, 0.87, 0.17);
  box(g, 0x385f58, 0, 1.036, 0, 3.95, 0.075, 2.92);
  const mat = piece(
    g,
    new T.PlaneGeometry(3.91, 2.88),
    deskSurface(),
    0,
    1.076,
    0,
  );
  mat.rotation.x = -Math.PI / 2;
  // A shallow brass ruler and the clamp sit outside the paper.
  box(g, brass, 1.66, 1.092, 0, 0.145, 0.02, 2.24);
  for (let i = 0; i <= 40; i++)
    box(
      g,
      0x725c45,
      1.617 + (i % 5 ? 0.003 : 0.017),
      1.106,
      -1.06 + i * 0.053,
      i % 5 ? 0.038 : 0.077,
      0.003,
      0.009,
    );
  for (let i = 0; i < 4; i++) {
    const s = box(
      g,
      [0xcdaea0, 0xa6c5c4, 0xe9dfc6, 0xdbcba3][i],
      -1.55 + i * 0.026,
      1.104 + i * 0.009,
      -0.88 + i * 0.019,
      0.57,
      0.012,
      0.8,
    );
    s.rotation.y = -0.07 + i * 0.034;
  }
  const lamp = new T.Group();
  lathe(
    lamp,
    teal,
    -1.7,
    1.045,
    0.73,
    [
      [0.28, 0],
      [0.28, 0.037],
      [0.22, 0.073],
      [0.12, 0.094],
    ],
    30,
  );
  wire(
    lamp,
    brass,
    [
      [-1.68, 1.12, 0.73],
      [-1.68, 1.83, 0.73],
      [-1.57, 2.07, 0.65],
      [-1.34, 2.12, 0.5],
      [-1.28, 2.02, 0.43],
    ],
    0.032,
  );
  lathe(
    lamp,
    teal,
    -1.27,
    1.71,
    0.42,
    [
      [0.26, 0],
      [0.254, 0.025],
      [0.19, 0.15],
      [0.082, 0.27],
      [0.064, 0.31],
    ],
    38,
  );
  oval(lamp, 0xffdd99, -1.27, 1.73, 0.42, 0.158, 0.052, 0.158);
  g.add(lamp);
  box(g, 0xbc9b79, 0, -0.11, 0, 15, 0.21, 13);
  box(g, 0xc4b6a0, 0, 1.5, -2.89, 13, 3.5, 0.18);
  for (const x of [-3.25, -1.27, 0.72, 2.66])
    box(g, 0xb29674, x, 2.7, -2.71, 0.12, 2.3, 0.2);
  for (const y of [1.64, 3.71])
    box(g, 0xc99e6f, -0.24, y, -2.71, 6.11, 0.12, 0.21);
  const glass = new T.MeshStandardMaterial({
    color: 0xb6d1cb,
    roughness: 0.38,
  });
  for (const x of [-2.26, -0.26, 1.68])
    box(g, glass, x, 2.69, -2.82, 1.91, 2.03, 0.1);
  for (const x of [-2.6, -1.85, 1.31, 1.88]) {
    for (let k = 0; k < 3; k++)
      piece(
        g,
        new T.ConeGeometry(0.39 - k * 0.072, 0.72 - k * 0.063, 7),
        k % 2 ? 0xa8bcb0 : 0x849e94,
        x,
        1.87 + k * 0.24,
        -2.75,
      );
  }
  scene.add(bake(g));
  const scissors = new T.Group(),
    blades = [shear(-1), shear(1)];
  scissors.add(...blades);
  oval(scissors, brass, 0, 0.024, 0, 0.037, 0.01, 0.037);
  scene.add(scissors);
  return { scene, scissors, blades };
}
