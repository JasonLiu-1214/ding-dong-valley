import { floatAttribute, markScenery } from "./packed-scenery.js";
import { BufferAttribute, BufferGeometry, Matrix3, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const identity = new Matrix4();
const normalMatrix = new Matrix3();

// A bake reads topology, color and texture coordinates. Only positions, normals
// and tangents need writable storage before applying an object's transform.
// The final merge owns its buffers, so the temporary view is never uploaded.
export function staticPart(source, matrix) {
  if (
    Object.keys(source.morphAttributes).length ||
    Object.values(source.attributes).some((a) => a.isInterleavedBufferAttribute)
  ) {
    const copy = source.clone();
    return matrix ? copy.applyMatrix4(matrix) : copy;
  }
  const view = new BufferGeometry();
  view.index = source.index;
  view.attributes = { ...source.attributes };
  if (!matrix) return view;
  if (view.attributes.position && !matrix.equals(identity))
    view.attributes.position = view.attributes.position
      .clone()
      .applyMatrix4(matrix);
  if (view.attributes.normal)
    view.attributes.normal = view.attributes.normal
      .clone()
      .applyNormalMatrix(normalMatrix.getNormalMatrix(matrix));
  if (view.attributes.tangent)
    view.attributes.tangent = view.attributes.tangent
      .clone()
      .transformDirection(matrix);
  return view;
}

// Batch meshes of one material without expanding shared vertices or allocating
// a JavaScript number array as large as the park's entire triangle list.
export function mergeStaticGeometry(parts) {
  // Reusing a previously displayed batch alongside new geometry can mix
  // normalized integer attributes with floats. Restore a common input type.
  const base = parts[0];
  const mixed = base
    ? Object.keys(base.attributes).filter((name) =>
        parts.some((g) => {
          const a = g.attributes[name],
            b = base.attributes[name];
          return (
            a && (a.normalized || b.normalized) && (a.normalized !== b.normalized || a.array.constructor !== b.array.constructor)
          );
        }),
      )
    : [];
  if (mixed.length)
    parts = parts.map((g) => {
      const view = new BufferGeometry();
      view.index = g.index;
      view.attributes = { ...g.attributes };
      for (const name of mixed) {
        const a = g.attributes[name];
        if (a?.normalized) view.attributes[name] = floatAttribute(a);
      }
      return view;
    });
  if (!parts.some((part) => part.index)) {
    const merged = mergeGeometries(parts);
    return markScenery(merged);
  }
  let vertexCount = 0,
    indexCount = 0;
  for (const part of parts) {
    const count = part.attributes.position.count;
    vertexCount += count;
    indexCount += part.index?.count ?? count;
  }
  const indices =
    vertexCount <= 65535
      ? new Uint16Array(indexCount)
      : new Uint32Array(indexCount);
  let vertexOffset = 0,
    at = 0;
  const streams = parts.map((part) => {
    const count = part.attributes.position.count,
      index = part.index;
    if (index) {
      for (let i = 0; i < index.count; i++)
        indices[at++] = vertexOffset + index.getX(i);
    } else {
      for (let i = 0; i < count; i++) indices[at++] = vertexOffset + i;
    }
    vertexOffset += count;
    // Attribute views keep indices on the original geometries untouched.
    const view = new BufferGeometry();
    view.attributes = part.attributes;
    return view;
  });
  const geometry = mergeGeometries(streams);
  if (geometry) {
    geometry.setIndex(new BufferAttribute(indices, 1));
  }
  return markScenery(geometry);
}
