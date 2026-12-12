import { bake } from "../src/rebuilt/craft.js";
import assert from "node:assert/strict";
import * as T from "three";
import { mergeStaticGeometry } from "../src/rebuilt/merge-static-geometry.js";
import { stoneUV } from "../src/rebuilt/palace-finishes.js";

const curved = new T.SphereGeometry(2, 24, 18),
  flat = new T.BoxGeometry(0.6, 0.2, 0.8).toNonIndexed();
const expanded = curved.toNonIndexed(),
  expectedUV = [];
const p = expanded.attributes.position,
  n = expanded.attributes.normal;
for (let i = 0; i < p.count; i += 3) {
  const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)),
    ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)),
    nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
  for (let j = i; j < i + 3; j++)
    expectedUV.push(
      (nx > ny && nx > nz ? p.getZ(j) : p.getX(j)) / 28,
      (ny > nx && ny > nz ? p.getZ(j) : p.getY(j)) / 28,
    );
}
stoneUV(curved);
const baked = curved.toNonIndexed();
for (const name of ["position", "normal", "uv"])
  assert.deepEqual(
    baked.attributes[name].array,
    expanded.attributes[name].array,
  );
assert.deepEqual(baked.attributes.uv1.array, new Float32Array(expectedUV));
assert.ok(
  curved.attributes.position.count < baked.attributes.position.count * 0.4,
);
stoneUV(flat);
const sample = mergeStaticGeometry([curved, flat]);
assert.ok(sample.index.array instanceof Uint16Array);
const mixed = sample.toNonIndexed();
for (const name of ["position", "normal", "uv", "uv1"]) {
  const a = baked.attributes[name].array,
    b = flat.attributes[name].array,
    joined = new Float32Array(a.length + b.length);
  joined.set(a);
  joined.set(b, a.length);
  assert.deepEqual(mixed.attributes[name].array, joined);
}
assert.equal(mergeStaticGeometry([flat, flat]).index, null);
const big = new T.PlaneGeometry(12, 12, 256, 256);
const pair = mergeStaticGeometry([big, big]);
assert.ok(pair.index.array instanceof Uint32Array);
assert.equal(pair.index.count, big.index.count * 2);
for (const at of [0, 62, 65013, big.index.count - 1])
  assert.equal(
    pair.index.getX(big.index.count + at),
    big.attributes.position.count + big.index.getX(at),
  );
console.log(
  "Indexed and mixed static triangle streams, 32-bit offsets, exact seam normals, surface UVs and per-face grain projections passed.",
);

const { packScenery } = await import("../src/rebuilt/packed-scenery.js");
const park = new T.Scene(),
  typed = mergeStaticGeometry([curved, curved]),
  unchanged = curved.clone();
const posBefore = typed.attributes.position,
  normalBefore = typed.attributes.normal,
  uvBefore = typed.attributes.uv;
const gamut = new Float32Array(posBefore.count * 3).fill(1.03);
typed.setAttribute("color", new T.BufferAttribute(gamut, 3));
park.add(new T.Mesh(typed), new T.Mesh(unchanged));
packScenery(park);
assert.equal(typed.attributes.position, posBefore);
assert.equal(typed.attributes.color.array, gamut);
assert.ok(typed.attributes.normal.array instanceof Int16Array);
assert.ok(typed.attributes.uv.array instanceof Uint16Array);
assert.ok(unchanged.attributes.normal.array instanceof Float32Array);
for (const [actual, expected, max] of [
  [typed.attributes.normal, normalBefore, 1 / 65534],
  [typed.attributes.uv, uvBefore, 1 / 131070],
]) {
  for (let i = 0; i < expected.count; i++)
    for (let j = 0; j < expected.itemSize; j++)
      assert.ok(
        Math.abs(actual.getComponent(i, j) - expected.getComponent(i, j)) <=
          max + 1e-10,
      );
}
typed.deleteAttribute("color");
const reused = mergeStaticGeometry([typed, curved]);
assert.equal(
  reused.attributes.normal.count,
  typed.attributes.normal.count + curved.attributes.normal.count,
);
console.log(
  "Normalized 16-bit scenery, HDR color, mutable source attributes and mixed reuse passed.",
);

const previouslyDrawn = mergeStaticGeometry([curved]),
  oldNormal = previouslyDrawn.attributes.normal;
oldNormal.onUploadCallback();
const lateScene = new T.Scene();
lateScene.add(new T.Mesh(previouslyDrawn));
packScenery(lateScene);
assert.equal(previouslyDrawn.attributes.normal, oldNormal);

const { staticPart } = await import("../src/rebuilt/merge-static-geometry.js");
for (const interleaved of [false, true]) {
  const source = new T.SphereGeometry(1, 24, 18);
  source.setAttribute(
    "tangent",
    new T.BufferAttribute(
      new Float32Array(source.attributes.position.count * 4).fill(0.5),
      4,
    ),
  );
  if (interleaved) {
    const p = source.attributes.position,
      n = source.attributes.normal,
      raw = new Float32Array(p.count * 6);
    for (let i = 0; i < p.count; i++) {
      raw.set(p.array.subarray(i * 3, i * 3 + 3), i * 6);
      raw.set(n.array.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    }
    const buffer = new T.InterleavedBuffer(raw, 6);
    source.setAttribute(
      "position",
      new T.InterleavedBufferAttribute(buffer, 3, 0),
    );
    source.setAttribute(
      "normal",
      new T.InterleavedBufferAttribute(buffer, 3, 3),
    );
  }
  const original = source.clone();
  for (const m of [
    new T.Matrix4(),
    new T.Matrix4().compose(
      new T.Vector3(0.4, -0.56, 2),
      new T.Quaternion().setFromEuler(new T.Euler(0.3, -1.6, 0.4)),
      new T.Vector3(1.45, 0.55, 0.8),
    ),
  ]) {
    const view = staticPart(source, m),
      expected = source.clone().applyMatrix4(m);
    for (const name of Object.keys(expected.attributes)) {
      assert.ok(
        view.attributes[name].array.every(
          (v, i) => v === expected.attributes[name].array[i],
        ),
        name,
      );
      assert.deepEqual(
        source.attributes[name].array,
        original.attributes[name].array,
      );
    }
    assert.deepEqual(view.index.array, source.index.array);
    if (!interleaved) {
      assert.equal(view.index, source.index);
      assert.equal(view.attributes.uv, source.attributes.uv);
    }
  }
}
console.log(
  "Shared read-only topology and UVs, translated, rotated, scaled, tangent and interleaved geometry match full reference copies.",
);

const painted = new T.Group(),
  pigment = new T.MeshStandardMaterial({ vertexColors: true });
for (const [values, size] of [
  [new Uint8Array([255, 128, 0, 255, 128, 0, 255, 128, 0]), 3],
  [new Uint16Array([65535, 0, 65535, 65535, 0, 65535, 65535, 0, 65535]), 3],
  [null, 3],
  [
    new Float32Array([
      0.2, 0.4, 0.6, 0.5, 0.2, 0.4, 0.6, 0.5, 0.2, 0.4, 0.6, 0.5,
    ]),
    4,
  ],
]) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
  );
  g.computeVertexNormals();
  if (values)
    g.setAttribute(
      "color",
      new T.BufferAttribute(values, size, !(values instanceof Float32Array)),
    );
  painted.add(new T.Mesh(g, pigment));
}
const batches = bake(painted),
  rgb = batches.children.find((c) => c.geometry.attributes.color.itemSize === 3)
    .geometry.attributes.color,
  rgba = batches.children.find(
    (c) => c.geometry.attributes.color.itemSize === 4,
  ).geometry.attributes.color;
assert.equal(rgb.count, 9);
assert.equal(rgba.count, 3);
assert.ok(Math.abs(rgb.getY(0) - 128 / 255) < 1e-6);
assert.equal(rgb.getZ(3), 1);
assert.equal(rgb.getX(6), 1);
assert.equal(rgba.getW(0), 0.5);
console.log(
  "Material batching keeps RGB paint, mixed normalized precisions, alpha and neutral unpainted vertices.",
);
