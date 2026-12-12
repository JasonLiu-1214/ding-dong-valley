// Keep only upward-facing triangles from the authored treads before the render
// meshes are merged. The small spatial index stays in landmark-local space.
import { Vector3 } from "three";
const indexes = new WeakMap();
export function walkSurface(root, mesh, twoSided = false) {
  let cells = indexes.get(root);
  if (!cells) indexes.set(root, (cells = new Map()));
  root.updateWorldMatrix(true, false);
  mesh.updateWorldMatrix(true, false);
  const matrix = root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const { attributes, index } = mesh.geometry;
  const point = (i) =>
    new Vector3()
      .fromBufferAttribute(attributes.position, index ? index.getX(i) : i)
      .applyMatrix4(matrix);
  for (let i = 0; i < (index?.count ?? attributes.position.count); i += 3) {
    const a = point(i),
      b = point(i + 1),
      c = point(i + 2);
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if ((twoSided ? Math.abs(normal.y) : normal.y) < 0.78) continue;
    const tri = { a, b, c, normal };
    for (
      let x = Math.floor(Math.min(a.x, b.x, c.x));
      x <= Math.floor(Math.max(a.x, b.x, c.x));
      x++
    )
      for (
        let z = Math.floor(Math.min(a.z, b.z, c.z));
        z <= Math.floor(Math.max(a.z, b.z, c.z));
        z++
      ) {
        const key = x + "," + z;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(tri);
      }
  }
  return mesh;
}
export function transferWalkSurfaces(from, to) {
  indexes.set(to, indexes.get(from));
}
export function walkHeight(root, x, z, feet, base) {
  const cells = indexes.get(root);
  if (!cells) return base;
  x -= root.position.x;
  z -= root.position.z;
  const triangles = cells.get(Math.floor(x) + "," + Math.floor(z));
  if (!triangles) return base;
  let best = base,
    head = Infinity;
  for (const { a, b, c, normal: n } of triangles) {
    const side = (p, q) => (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x);
    const u = side(a, b),
      v = side(b, c),
      w = side(c, a);
    if (Math.min(u, v, w) < -1e-6 && Math.max(u, v, w) > 1e-6) continue;
    const y = root.position.y + a.y - (n.x * (x - a.x) + n.z * (z - a.z)) / n.y;
    if (y <= feet + 0.39) best = Math.max(best, y);
    else head = Math.min(head, y);
  }
  return head - best < 1.02 ? NaN : best;
}
