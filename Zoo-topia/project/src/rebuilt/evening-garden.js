import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const balloonStop = [-5.8, 10.35],
  overlook = [30, -26.4];
export function makeEveningGarden(parent, heightAt) {
  const root = new T.Group();
  parent.add(root);
  const material = (color, metalness = 0.12) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.43 });
  const brass = material(0xc99c58, 0.5),
    teal = material(0x53877e),
    wood = material(0x845f46),
    string = material(0xe4cb9c);
  function mesh(host, geometry, mat, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(geometry, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    host.add(o);
    return o;
  }
  const box = (host, m, x, y, z, w, h, d) =>
    mesh(host, new RoundedBoxGeometry(w, h, d, 2, 0.035), m, x, y, z);
  function pole(host, m, x, y, z, r, h) {
    return mesh(
      host,
      new T.CylinderGeometry(r, r * 1.08, h, 16),
      m,
      x,
      y + h / 2,
      z,
    );
  }
  const cart = new T.Group();
  root.add(cart);
  cart.position.set(
    balloonStop[0] - 1.1,
    heightAt(...balloonStop),
    balloonStop[1] + 0.52,
  );
  box(cart, teal, 0, 0.52, 0, 1.09, 0.56, 0.61);
  for (const y of [0.31, 0.76]) box(cart, brass, 0, y, 0, 1.12, 0.04, 0.64);
  for (const x of [-0.4, 0.4])
    for (const z of [-0.32, 0.32])
      mesh(cart, new T.TorusGeometry(0.176, 0.041, 8, 20), wood, x, 0.223, z);
  const paint = [0xe79ca9, 0x75bead, 0xedbd75, 0xaaa8d6].map((c) =>
    material(c),
  );
  const balloons = [];
  for (let i = 0; i < 12; i++) {
    const group = new T.Group();
    root.add(group);
    const shape = new T.LatheGeometry(
      [
        [0.001, 0],
        [0.042, 0.045],
        [0.13, 0.14],
        [0.198, 0.25],
        [0.222, 0.37],
        [0.2, 0.47],
        [0.145, 0.55],
        [0.07, 0.59],
        [0.001, 0.6],
      ].map((p) => new T.Vector2(...p)),
      28,
    );
    mesh(group, shape, paint[i % 4]);
    mesh(group, new T.ConeGeometry(0.032, 0.056, 10), paint[i % 4], 0, -0.019);
    const cord = new T.CatmullRomCurve3([
      new T.Vector3(),
      new T.Vector3(0.02, -0.27, 0.014),
      new T.Vector3(-0.035, -0.51, 0),
      new T.Vector3(0, -0.82, 0.03),
    ]);
    mesh(group, new T.TubeGeometry(cord, 14, 0.007, 5, false), string);
    group.visible = i < 4;
    balloons.push({ group, age: -1 });
  }
  const perch = new T.Group();
  root.add(perch);
  perch.position.set(
    overlook[0] + 1.0,
    heightAt(...overlook),
    overlook[1] - 0.65,
  );
  perch.rotation.y = -1.91;
  pole(perch, brass, 0, 0, 0, 0.2, 0.09);
  pole(perch, teal, 0, 0.08, 0, 0.075, 1.13);
  for (const x of [-0.115, 0.115]) {
    const barrel = pole(perch, teal, x, 1.24, -0.13, 0.105, 0.48);
    barrel.rotation.x = 1.37;
    const lens = mesh(
      perch,
      new T.SphereGeometry(0.092, 16, 10),
      material(0x527788, 0.62),
      x,
      1.51,
      0.1,
    );
    lens.scale.z = 0.3;
  }
  const birds = [];
  const feathers = material(0x4b4540);
  feathers.side = T.DoubleSide;
  for (let i = 0; i < 6; i++) {
    const bird = new T.Group();
    root.add(bird);
    const body = mesh(bird, new T.SphereGeometry(1, 10, 7), feathers);
    body.scale.set(0.066, 0.068, 0.21);
    const wings = [];
    for (const sign of [-1, 1]) {
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [
            0,
            0.02,
            0.11,
            sign * 0.2,
            0.085,
            0.05,
            sign * 0.43,
            0.12,
            -0.16,
            sign * 0.21,
            0.05,
            -0.095,
            0,
            0,
            -0.12,
          ],
          3,
        ),
      );
      geo.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]);
      geo.computeVertexNormals();
      wings.push(mesh(bird, geo, feathers));
    }
    birds.push({ bird, wings });
  }
  let serial = 0;
  function release(p, heading) {
    const b = balloons[4 + (serial++ % 8)];
    b.group.position.copy(p);
    b.group.position.y += 1.43;
    b.group.position.x += 0.2 * Math.sin(heading) + 0.15 * Math.cos(heading);
    b.group.position.z += 0.2 * Math.cos(heading) - 0.15 * Math.sin(heading);
    b.group.visible = true;
    b.age = 0;
  }
  function update(t, dt) {
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i],
        g = b.group;
      if (i < 4) {
        g.position.set(
          cart.position.x + (i - 1.5) * 0.255 + 0.049 * Math.sin(t + i),
          cart.position.y + 1.52 + (i % 2) * 0.36,
          cart.position.z + 0.19 * Math.cos(i * 2),
        );
      } else if (b.age >= 0) {
        b.age += dt;
        g.position.y += dt * (0.87 + b.age * 0.035);
        g.position.x += dt * (0.23 + 0.19 * Math.sin(t + i));
        g.position.z -= dt * 0.19;
        if (b.age > 22) {
          b.age = -1;
          g.visible = false;
        }
      }
      g.rotation.z = 0.07 * Math.sin(t * 1.4 + i);
    }
    birds.forEach(({ bird, wings }, i) => {
      const a = t * 0.085 + i * 0.16;
      bird.position.set(
        12 + Math.cos(a) * 22 + i * 0.48,
        15 + i * 0.34 + 0.65 * Math.sin(a * 3 + i),
        -20 + Math.sin(a) * 12 + i * 0.6,
      );
      bird.rotation.y = Math.atan2(-22 * Math.sin(a), 12 * Math.cos(a));
      wings.forEach(
        (w, j) =>
          (w.rotation.z = (j ? 1 : -1) * (0.15 + 0.46 * Math.sin(t * 5.8 + i))),
      );
    });
  }
  update(0, 0);
  return {
    release,
    update,
    get released() {
      return serial;
    },
  };
}
