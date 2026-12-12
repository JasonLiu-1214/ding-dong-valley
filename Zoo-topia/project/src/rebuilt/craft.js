import * as T from "three";
import { mergeStaticGeometry, staticPart } from "./merge-static-geometry.js";
const palette = new Map();
export function finish(color, metal = 0, rough = 0.69) {
  const id = color + ":" + metal + ":" + rough;
  if (!palette.has(id))
    palette.set(
      id,
      new T.MeshStandardMaterial({ color, metalness: metal, roughness: rough }),
    );
  return palette.get(id);
}
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function piece(group, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(
    geometry,
    material?.isMaterial ? material : finish(material),
  );
  obj.position.set(x, y, z);
  group.add(obj);
  obj.castShadow = obj.receiveShadow = true;
  return obj;
}
const sphere = new T.SphereGeometry(1, 20, 14),
  cube = new T.BoxGeometry();
export function oval(g, c, x, y, z, rx, ry, rz) {
  const o = piece(g, sphere, c, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
export function box(g, c, x, y, z, w, h, d) {
  const o = piece(g, cube, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function lathe(g, c, x, y, z, profile, n = 32) {
  return piece(
    g,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      n,
    ),
    c,
    x,
    y,
    z,
  );
}
export function wire(g, c, coords, r = 0.023) {
  const curve = new T.CatmullRomCurve3(coords.map((p) => v(...p)));
  return piece(
    g,
    new T.TubeGeometry(curve, Math.max(7, coords.length * 3), r, 7, false),
    c,
  );
}
export function ring(g, c, x, y, z, r, t = 0.017, horizontal = false) {
  const o = piece(g, new T.TorusGeometry(r, t, 8, 48), c, x, y, z);
  if (horizontal) o.rotation.x = Math.PI / 2;
  return o;
}
export function heart(g, c, x, y, z, size) {
  const s = new T.Shape();
  s.moveTo(0, -0.87);
  s.bezierCurveTo(-0.37, -0.49, -1.06, 0.1, -0.86, 0.62);
  s.bezierCurveTo(-0.68, 1.06, -0.22, 0.93, 0, 0.57);
  s.bezierCurveTo(0.3, 0.99, 0.79, 1.01, 0.91, 0.6);
  s.bezierCurveTo(1.02, 0.14, 0.58, -0.37, 0, -0.87);
  const o = piece(
    g,
    new T.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelSegments: 3,
      bevelThickness: 0.035,
      bevelSize: 0.04,
      curveSegments: 12,
    }),
    c,
    x,
    y,
    z,
  );
  o.scale.setScalar(size);
  return o;
}
export function bake(g) {
  g.updateMatrixWorld(true);
  const inverse = g.matrixWorld.clone().invert(), matrix=new T.Matrix4();
  const byMat = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = staticPart(o.geometry,matrix.multiplyMatrices(inverse, o.matrixWorld));
    for (const key of Object.keys(geo.attributes))
      if (!["normal", "position", "uv"].includes(key) && !(key==="color"&&o.material.vertexColors)) geo.deleteAttribute(key);
    if(o.material.vertexColors&&!geo.attributes.color){
      geo.setAttribute("color",new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
    }
    if (!geo.attributes.uv)
      geo.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          new Float32Array(geo.attributes.position.count * 2),
          2,
        ),
      );
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo);
  });
  const result = new T.Group();
  byMat.forEach((gs, mat) => {
    // RGB and RGBA require different shader variants even for one material.
    const size=gs[0].attributes.color?.itemSize;
    const batches=mat.vertexColors&&gs.some(g=>g.attributes.color.itemSize!==size)
      ? [gs.filter(g=>g.attributes.color.itemSize===3),gs.filter(g=>g.attributes.color.itemSize===4)] : [gs];
    for(const batch of batches)piece(result,mergeStaticGeometry(batch),mat);
    gs.forEach((g) => g.dispose());
  });
  return result;
}
