import * as T from "three";

// Keep the same instance transforms, colors and bounding volumes at all levels.
// A cluster changes topology only when even its nearest edge is far enough away.
export function makeGardenDetail(host) {
  const patches = [],
    eye = new T.Vector3(),
    lastEye = new T.Vector3(Infinity, Infinity, Infinity);
  let previousFocal = 0;
  function add(mesh, geometry, matrices, ids) {
    if (!geometry[0].boundingSphere) geometry[0].computeBoundingSphere();
    const sizes = ids
      .map((i) => matrices[i].getMaxScaleOnAxis())
      .sort((a, b) => a - b);
    const size =
      sizes[Math.floor((sizes.length - 1) * 0.9)] *
      geometry[0].boundingSphere.radius;
    patches.push({ mesh, geometry, size, level: 0 });
  }
  function update(camera, height) {
    if (!patches.length) return;
    eye.copy(camera.position);
    host.worldToLocal(eye);
    const focal = 0.5 * height * camera.projectionMatrix.elements[5];
    if (
      eye.distanceToSquared(lastEye) < 0.16 &&
      Math.abs(focal - previousFocal) < 1.5
    )
      return;
    lastEye.copy(eye);
    previousFocal = focal;
    for (const p of patches) {
      const bounds = p.mesh.boundingSphere;
      const depth = Math.max(
        0.1,
        eye.distanceTo(bounds.center) - bounds.radius,
      );
      const pixels = (p.size * focal) / depth;
      // Hysteresis avoids oscillation while a ride or the player sways near a threshold.
      const next =
        pixels < (p.level === 2 ? 17 : 13)
          ? 2
          : pixels < (p.level === 0 ? 36 : 43)
            ? 1
            : 0;
      if (p.level !== next) {
        p.mesh.geometry = p.geometry[next];
        p.level = next;
      }
    }
  }
  return { add, update };
}
