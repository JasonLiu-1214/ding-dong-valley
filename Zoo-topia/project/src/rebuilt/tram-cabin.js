import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
const gasket = finish(0x344b46, 0.16, 0.44),
  brass = finish(0xd7ae6d, 0.46, 0.36),
  ivory = finish(0xf2dfbc, 0.16, 0.52),
  glass = new T.MeshStandardMaterial({
    color: 0xabcac7,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.25,
  });
function rounded(g, mat, y, halfX, halfZ, rad, height) {
  const sh = new T.Shape();
  sh.moveTo(-halfX + rad, -halfZ);
  sh.lineTo(halfX - rad, -halfZ);
  sh.quadraticCurveTo(halfX, -halfZ, halfX, -halfZ + rad);
  sh.lineTo(halfX, halfZ - rad);
  sh.quadraticCurveTo(halfX, halfZ, halfX - rad, halfZ);
  sh.lineTo(-halfX + rad, halfZ);
  sh.quadraticCurveTo(-halfX, halfZ, -halfX, halfZ - rad);
  sh.lineTo(-halfX, -halfZ + rad);
  sh.quadraticCurveTo(-halfX, -halfZ, -halfX + rad, -halfZ);
  const obj = piece(
    g,
    new T.ExtrudeGeometry(sh, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.026,
      bevelSegments: 2,
      curveSegments: 6,
    }),
    mat,
    0,
    y,
    0,
  );
  obj.rotation.x = -Math.PI / 2;
  return obj;
}
function leafDoor(paint, side, sign) {
  const g = new T.Group();
  g.position.set(side * 0.796, 0.19, sign * 0.241);
  box(g, paint, 0, 0.27, 0, 0.074, 0.54, 0.448);
  box(g, ivory, 0, 0.562, 0, 0.079, 0.045, 0.45);
  box(g, glass, 0, 1.026, 0, 0.039, 0.87, 0.397);
  for (const z of [-0.21, 0.21]) box(g, gasket, 0, 1.04, z, 0.052, 0.96, 0.035);
  box(g, gasket, 0, 1.52, 0, 0.058, 0.04, 0.45);
  box(g, brass, side * 0.056, 0.64, -sign * 0.135, 0.031, 0.185, 0.027);
  const leaf = bake(g);
  leaf.position.copy(g.position);
  return leaf;
}
export function makeTramCabin(side) {
  const root = new T.Group(),
    hull = new T.Group(),
    fixed = new T.Group(),
    gear = new T.Group(),
    doors = [];
  const paint = finish(side === 1 ? 0xc2684e : 0x5f978b, 0.2, 0.42),
    cushion = finish(side === 1 ? 0x597b70 : 0xa46f54, 0, 0.85),
    doorSide = -side;
  rounded(fixed, paint, -0.04, 0.8, 1.04, 0.2, 0.16);
  rounded(fixed, brass, 0.105, 0.8, 1.04, 0.2, 0.032);
  rounded(fixed, 0xae875e, 0.14, 0.769, 1.006, 0.17, 0.055);
  for (let i = -5; i <= 5; i++)
    box(fixed, 0xb49571, 0, 0.21, i * 0.159, 1.36, 0.013, 0.015);
  for (const s of [-1, 1]) {
    box(fixed, paint, 0, 0.462, s * 0.997, 1.32, 0.54, 0.074);
    box(fixed, ivory, 0, 0.745, s * 0.997, 1.4, 0.066, 0.082);
    box(fixed, glass, 0, 1.235, s * 0.993, 1.28, 0.9, 0.043);
    box(fixed, brass, 0, 1.68, s * 0.991, 1.38, 0.034, 0.061);
    for (const x of [-0.65, 0.65])
      wire(
        fixed,
        gasket,
        [
          [x, 0.78, s * 1.009],
          [x * 1.035, 1.27, s * 1.007],
          [x, 1.71, s * 0.98],
        ],
        0.029,
      );
    for (const x of [-0.774, 0.774])
      wire(
        fixed,
        ivory,
        [
          [x, 0.17, s * 0.84],
          [x, 0.78, s * 0.84],
          [x * 0.98, 1.57, s * 0.82],
          [x * 0.9, 1.78, s * 0.82],
        ],
        0.066,
      );
  }
  for (const s of [-1, 1]) {
    if (s === doorSide) {
      for (const sign of [-1, 1]) {
        box(fixed, paint, s * 0.785, 0.46, sign * 0.705, 0.085, 0.53, 0.458);
        box(fixed, glass, s * 0.778, 1.23, sign * 0.7, 0.038, 0.88, 0.389);
        box(fixed, gasket, s * 0.795, 1.25, sign * 0.484, 0.047, 0.94, 0.034);
        box(fixed, ivory, s * 0.795, 0.751, sign * 0.714, 0.07, 0.05, 0.45);
      }
    } else {
      box(fixed, paint, s * 0.785, 0.46, 0, 0.085, 0.53, 1.73);
      box(fixed, ivory, s * 0.795, 0.751, 0, 0.07, 0.05, 1.72);
      box(fixed, glass, s * 0.776, 1.235, 0, 0.038, 0.9, 1.68);
      box(fixed, gasket, s * 0.793, 1.24, 0.445, 0.048, 0.94, 0.038);
    }
  }
  for (const x of [-0.5, 0.5])
    box(fixed, 0x627065, x, 0.37, -0.7, 0.08, 0.33, 0.08);
  box(fixed, cushion, 0, 0.537, -0.68, 1.29, 0.14, 0.49);
  box(fixed, cushion, 0, 0.7, -0.88, 1.28, 0.32, 0.1);
  for (const x of [-0.62, 0.62])
    wire(
      fixed,
      brass,
      [
        [x, 0.54, -0.46],
        [x, 0.72, -0.47],
        [x, 0.73, -0.8],
      ],
      0.027,
    );
  for (let j = -2; j <= 2; j++)
    box(fixed, 0x789688, j * 0.246, 0.612, -0.68, 0.013, 0.014, 0.43);
  for (let i = 0; i < 5; i++)
    box(
      fixed,
      brass,
      0,
      0.42 + i * 0.049,
      1.041,
      0.39 - i * 0.045,
      0.017,
      0.017,
    );
  rounded(fixed, ivory, 1.71, 0.816, 1.049, 0.185, 0.116);
  rounded(fixed, paint, 1.846, 0.74, 0.94, 0.195, 0.058);
  for (let j = -2; j <= 2; j++)
    box(fixed, 0x334d4a, j * 0.083, 1.937, 0.36, 0.043, 0.025, 0.31);
  for (const sign of [-1, 1]) {
    const d = leafDoor(paint, doorSide, sign);
    hull.add(d);
    doors.push(d);
  }
  hull.add(bake(fixed));
  root.add(hull);
  const snow = new T.Group();
  rounded(snow, 0xe3e5df, 1.919, 0.726, 0.934, 0.2, 0.035);
  const cap = bake(snow);
  hull.add(cap);
  cap.visible = false;
  const hanger = new T.Group();
  for (const s of [-1, 1])
    wire(
      hanger,
      0x526460,
      [
        [s * 0.35, 1.934, -0.14],
        [s * 0.33, 2.04, -0.14],
        [s * 0.115, 2.28, 0.01],
        [s * 0.085, 2.51, 0.13],
        [s * 0.085, 3.53, 0.13],
      ],
      0.07,
    );
  box(hanger, brass, 0, 2.255, 0.02, 0.37, 0.13, 0.2);
  root.add(bake(hanger));
  const chassis = new T.Group();
  box(chassis, 0x59645d, 0, -0.048, 0, 0.31, 0.13, 0.83);
  const wheels = [];
  for (const z of [-0.29, 0.29])
    for (const x of [-0.105, 0.105]) {
      const wheel = new T.Group(),
        tire = new T.Group();
      const roll = lathe(
        tire,
        0x464d4b,
        0,
        0,
        0,
        [
          [0.092, -0.041],
          [0.104, -0.033],
          [0.091, -0.018],
          [0.091, 0.018],
          [0.104, 0.033],
          [0.092, 0.041],
        ],
        20,
      );
      roll.rotation.z = Math.PI / 2;
      for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        const spoke = box(
          tire,
          brass,
          x < 0 ? -0.044 : 0.044,
          0,
          0,
          0.016,
          0.181,
          0.018,
        );
        spoke.rotation.x = a;
      }
      wheel.add(bake(tire));
      wheel.position.set(x, 0.09, z);
      gear.add(wheel);
      wheels.push(wheel);
    }
  gear.add(bake(chassis));
  gear.position.y = 3.57;
  root.add(gear);
  if (side < 0) {
    const parcels = new T.Group();
    box(parcels, 0xc19165, -0.36, 0.74, -0.66, 0.35, 0.24, 0.32);
    box(parcels, 0xe8c98e, -0.36, 0.87, -0.66, 0.061, 0.012, 0.33);
    box(parcels, 0xe8c98e, -0.36, 0.87, -0.66, 0.355, 0.012, 0.041);
    hull.add(bake(parcels));
  }
  return {
    root,
    hull,
    gear,
    doors,
    cap,
    update(open, slope, roll) {
      doors.forEach(
        (d, i) => (d.position.z = (i ? 1 : -1) * (0.241 + 0.46 * open)),
      );
      gear.rotation.x = -Math.atan(slope);
      for (const w of wheels) w.rotation.x = roll;
    },
  };
}
