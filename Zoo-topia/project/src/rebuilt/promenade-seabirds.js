import * as T from "three";
import { bake, oval, piece, wire } from "./craft.js";

const back = 0xb4bbc0,
  breast = 0xf8f2e2,
  tip = 0x3c4549,
  bill = 0xb77452;
function feather(g, coords, paint) {
  const shape = new T.Shape();
  coords.forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)));
  shape.closePath();
  const m = new T.MeshStandardMaterial({
    color: paint,
    side: T.DoubleSide,
    roughness: 0.86,
  });
  const geo = new T.ShapeGeometry(shape);
  geo.rotateX(Math.PI / 2);
  return piece(g, geo, m);
}
function bird() {
  const root = new T.Group(),
    core = new T.Group();
  oval(core, breast, 0, 0, 0, 0.152, 0.13, 0.37);
  oval(core, back, 0, 0.082, -0.045, 0.14, 0.078, 0.29);
  oval(core, breast, 0, 0.082, 0.275, 0.111, 0.126, 0.15);
  oval(core, tip, 0, 0.137, 0.301, 0.108, 0.077, 0.122);
  const beak = piece(
    core,
    new T.ConeGeometry(0.039, 0.23, 8),
    bill,
    0,
    0.08,
    0.477,
  );
  beak.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    oval(core, 0x292b29, s * 0.104, 0.103, 0.33, 0.013, 0.016, 0.016);
    const tail = feather(
      core,
      [
        [0, 0],
        [s * 0.11, -0.04],
        [s * 0.25, -0.44],
        [s * 0.02, -0.19],
      ],
      breast,
    );
    tail.position.z = -0.21;
    wire(
      core,
      bill,
      [
        [s * 0.075, -0.08, -0.12],
        [s * 0.086, -0.15, -0.18],
        [s * 0.1, -0.15, -0.23],
      ],
      0.009,
    );
  }
  const wings = [-1, 1].map((s) => {
    const group = new T.Group();
    feather(
      group,
      [
        [0, 0.17],
        [s * 0.37, 0.22],
        [s * 0.69, 0.16],
        [s * 1.02, -0.095],
        [s * 0.66, -0.06],
        [s * 0.39, -0.142],
        [0, -0.18],
      ],
      back,
    );
    const outer = feather(
      group,
      [
        [s * 0.61, 0.1],
        [s * 0.86, 0.052],
        [s * 1.02, -0.095],
        [s * 0.69, -0.074],
      ],
      tip,
    );
    outer.position.y = 0.004;
    const pale = feather(
      group,
      [
        [s * 0.09, 0.14],
        [s * 0.37, 0.184],
        [s * 0.72, 0.13],
        [s * 0.4, 0.085],
      ],
      breast,
    );
    pale.position.y = 0.007;
    const wing = bake(group);
    wing.position.set(s * 0.09, 0.049, -0.073);
    root.add(wing);
    return wing;
  });
  root.add(bake(core));
  return { root, wings };
}
export function makeDeckBirds(standOff = 0) {
  const group = new T.Group(),
    birds = Array.from({ length: 3 }, bird),
    focus = new T.Vector3();
  birds.forEach((b) => group.add(b.root));
  function update(t, boat) {
    for (const [i, b] of birds.entries()) {
      const phase = t * 0.265 + i * 0.93;
      const x = -11.8 - standOff + i * 2.4 + 3.0 * Math.sin(phase),
        z = 13.5 + standOff*.6 - i * 2.7 + 4.8 * Math.cos(phase);
      b.root.position.set(x, 7.2 + i * 0.82 + 0.6 * Math.sin(phase * 1.69), z);
      boat.localToWorld(b.root.position);
      const dx = 0.8 * Math.cos(phase),
        dz = -1.27 * Math.sin(phase);
      // At cruising speed the birds track the ship between glides.
      const h = boat.rotation.y + Math.atan2(dx, dz + 1.3);
      b.root.rotation.set(
        0.055 * Math.cos(phase * 1.69),
        h,
        0.16 * Math.sin(phase),
        "YXZ",
      );
      const effort = Math.max(0, Math.sin(t * 0.76 + i * 0.8));
      const sweep = 0.085 + 0.55 * effort * Math.sin(t * 9.3 + i);
      b.wings[0].rotation.z = -sweep;
      b.wings[1].rotation.z = sweep;
    }
    focus.copy(birds[0].root.position);
  }
  return { group, focus, update };
}
