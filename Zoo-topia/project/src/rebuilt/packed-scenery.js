import { BufferAttribute, StaticDrawUsage } from "three";
const seen = new WeakSet(),
  converted = new WeakMap();
const names = ["normal", "color", "uv", "uv1"];
// An excursion can reuse a late-loaded mesh already drawn in another scene.
// Leaving its uploaded attribute intact preserves any VAOs sharing that buffer.
function firstUpload() {
  this.onUploadCallback = BufferAttribute.prototype.onUploadCallback;
}
export function markScenery(geometry) {
  if (!geometry) return geometry;
  geometry.userData.parkStatic = true;
  for (const name of names) {
    const a = geometry.attributes[name];
    if (a) a.onUpload(firstUpload);
  }
  return geometry;
}
function normalized(source, signed) {
  if (source.onUploadCallback !== firstUpload) return source;
  if (converted.has(source)) return converted.get(source);
  const a = source.array,
    low = signed ? -1 : 0;
  if (
    !(a instanceof Float32Array) ||
    source.normalized ||
    source.usage !== StaticDrawUsage ||
    a.length < 240
  )
    return source;
  for (let i = 0; i < a.length; i++)
    if (!(a[i] >= low && a[i] <= 1)) {
      converted.set(source, source);
      return source;
    }
  const integers = signed
      ? new Int16Array(a.length)
      : new Uint16Array(a.length),
    limit = signed ? 32767 : 65535;
  for (let i = 0; i < a.length; i++) integers[i] = Math.round(a[i] * limit);
  const packed = new BufferAttribute(integers, source.itemSize, true);
  packed.name = source.name;
  converted.set(source, packed);
  return packed;
}
// Only completed batches are eligible. Mutable cloth, skin weights, positions
// and tiled UV coordinates retain their original representations.
export function packScenery(scene) {
  scene.traverse((o) => {
    const g = o.geometry;
    if (!g?.userData.parkStatic || seen.has(g)) return;
    seen.add(g);
    for (const name of names) {
      const a = g.getAttribute(name);
      if (a && !a.isInterleavedBufferAttribute) {
        const packed = normalized(a, name === "normal");
        if (packed !== a) g.setAttribute(name, packed);
      }
    }
  });
}
export function floatAttribute(attribute) {
  const floats = new Float32Array(attribute.count * attribute.itemSize);
  for (let i = 0; i < attribute.count; i++)
    for (let j = 0; j < attribute.itemSize; j++)
      floats[i * attribute.itemSize + j] = attribute.getComponent(i, j);
  return new BufferAttribute(floats, attribute.itemSize);
}
