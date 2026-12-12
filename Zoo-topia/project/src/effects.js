import * as T from "three";
export function particles(scene) {
  const n = 110,
    positions = new Float32Array(n * 3),
    velocities = [],
    ages = new Float32Array(n),
    geo = new T.BufferGeometry();
  positions.fill(-999);
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  const dots = new T.Points(
    geo,
    new T.PointsMaterial({
      color: "#ffdc75",
      size: 0.12,
      transparent: true,
      depthWrite: false,
    }),
  );
  dots.frustumCulled = false;
  scene.add(dots);
  let cursor = 0;
  return {
    emit(p, count = 22) {
      for (let i = 0; i < count; i++) {
        const at = cursor++ % n;
        positions.set([p.x, p.y, p.z], at * 3);
        velocities[at] = new T.Vector3(
          (Math.random() - 0.5) * 2,
          1 + Math.random() * 2,
          (Math.random() - 0.5) * 2,
        );
        ages[at] = 1 + Math.random() * 0.6;
      }
    },
    update(dt) {
      for (let i = 0; i < n; i++) {
        if (ages[i] <= 0) continue;
        ages[i] -= dt;
        if (ages[i] <= 0) {
          positions[i * 3 + 1] = -999;
          continue;
        }
        const v = velocities[i];
        v.y -= dt * 1.3;
        positions[i * 3] += v.x * dt;
        positions[i * 3 + 1] += v.y * dt;
        positions[i * 3 + 2] += v.z * dt;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

