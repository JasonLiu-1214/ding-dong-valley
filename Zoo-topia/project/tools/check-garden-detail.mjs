import assert from "node:assert/strict";
import * as T from "three";
import { makeGardenDetail } from "../src/rebuilt/garden-detail.js";
const host = new T.Group();
host.position.set(-7, 2, 4);
const camera = new T.PerspectiveCamera(54, 1, 0.1, 500);
const detail = makeGardenDetail(host);
const source = new T.Matrix4().makeScale(2, 2, 2);
source.setPosition(3, -1, 0);
const levels = [
  new T.SphereGeometry(1, 16, 12),
  new T.SphereGeometry(1, 8, 6),
  new T.SphereGeometry(1, 6, 4),
];
const obj = new T.InstancedMesh(levels[0], new T.MeshBasicMaterial(), 1);
obj.setMatrixAt(0, source);
obj.setColorAt(0, new T.Color(0xcd7582));
obj.computeBoundingSphere();
host.add(obj);
detail.add(obj, levels, [source], [0]);
const bounds = obj.boundingSphere.clone(),
  colors = obj.instanceColor.array.slice();
const focal = 300 * camera.projectionMatrix.elements[5];
function viewAt(pixels, screenHeight = 600) {
  camera.position.copy(obj.boundingSphere.center).add(host.position);
  camera.position.z += bounds.radius + (bounds.radius * focal) / pixels;
  detail.update(camera, screenHeight);
  return levels.indexOf(obj.geometry);
}
assert.equal(viewAt(75), 0);
assert.equal(viewAt(31), 1);
assert.equal(viewAt(39), 1);
assert.equal(viewAt(45), 0);
assert.equal(viewAt(10), 2);
assert.equal(viewAt(15.8), 2);
assert.equal(viewAt(18.5), 1);
assert.equal(viewAt(10), 2);
assert.equal(viewAt(10, 3000), 0);
assert.ok(obj.boundingSphere.equals(bounds));
assert.deepEqual(obj.instanceColor.array, colors);
const after = new T.Matrix4();
obj.getMatrixAt(0, after);
assert.ok(after.equals(source));
console.log(
  "Three garden detail levels, hysteresis, translated patches and projection resizing retained their instance poses and colors.",
);
