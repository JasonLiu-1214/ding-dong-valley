import { T, texture } from "./landmark-craft.js";

// The reference colours are projected onto the actual forward-facing sculpted surfaces.
// Back, sides, hair recesses, the hat and the individual fingers retain their base materials.
export function decorateRooftopFigure(doll, blue) {
  const crop = blue ? [358, 39, 96, 110] : [501, 62, 95, 90];
  const faceX = blue ? 388 : 549,
    floorY = 146;
  const scale = (421 / 12.06) * doll.scale.x;
  const forward = new T.Vector3(),
    pos = [],
    normal = [],
    uv = [];
  doll.updateWorldMatrix(true, true);
  const inverse = doll.matrixWorld.clone().invert();
  doll.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const matrix = inverse.clone().multiply(mesh.matrixWorld),
      nMatrix = new T.Matrix3().getNormalMatrix(matrix);
    const g = mesh.geometry,
      p = g.attributes.position,
      n = g.attributes.normal,
      ix = g.index;
    const indices = ix ? ix.count : p.count;
    for (let i = 0; i < indices; i += 3) {
      const a = [0, 1, 2].map((j) => (ix ? ix.getX(i + j) : i + j));
      forward.set(0, 0, 0);
      for (const j of a)
        forward.add(
          new T.Vector3().fromBufferAttribute(n, j).applyNormalMatrix(nMatrix),
        );
      if (forward.z < 1.3) continue;
      const xyz = a.map((j) =>
        new T.Vector3().fromBufferAttribute(p, j).applyMatrix4(matrix),
      );
      if (xyz.every((q) => q.z < -0.05)) continue;
      for (let k = 0; k < 3; k++) {
        const q = xyz[k],
          nr = new T.Vector3()
            .fromBufferAttribute(n, a[k])
            .applyNormalMatrix(nMatrix);
        const u = (faceX + q.x * scale - crop[0]) / crop[2],
          v = 1 - (floorY - q.y * scale - crop[1]) / crop[3];
        q.addScaledVector(nr, 0.003);
        pos.push(q.x, q.y, q.z);
        normal.push(nr.x, nr.y, nr.z);
        uv.push(u, v);
      }
    }
  });
  const g = new T.BufferGeometry();
  for (const [name, values, k] of [
    ["position", pos, 3],
    ["normal", normal, 3],
    ["uv", uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(values, k));
  const material = new T.MeshStandardMaterial({
    map: texture(blue ? "ridge-sapphire" : "ridge-rose"),
    roughness: 0.56,
    metalness: 0.025,
    alphaTest: 0.66,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  doll.add(new T.Mesh(g, material));
}
