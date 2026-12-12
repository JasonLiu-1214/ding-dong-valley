import * as T from "three";

// The study drawing supplies the large colour shapes. A separate tiled UV set
// keeps plaster grain and glaze at the same physical scale all around the house.
export function mineralGrain() {
  const size = 192,
    bytes = new Uint8Array(size * size * 4);
  let state = 95613;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (2 * Math.PI * x) / size,
        v = (2 * Math.PI * y) / size;
      const trowel =
        0.5 +
        0.5 * Math.sin(2 * u + Math.sin(3 * v)) * 0.72 +
        0.14 * Math.cos(v * 7 + Math.sin(u));
      const grain = random(),
        pore = grain > 0.983 ? -0.3 : 0;
      const height = 0.38 + 0.21 * trowel + 0.25 * grain + pore;
      const i = (y * size + x) * 4;
      bytes.set(
        [
          Math.round(height * 255),
          Math.round(205 + trowel * 25 + grain * 23),
          0,
          255,
        ],
        i,
      );
    }
  const tex = new T.DataTexture(bytes, size, size);
  tex.channel = 1;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
export function stoneUV(geometry) {
  const p = geometry.attributes.position,
    n = geometry.attributes.normal,
    index = geometry.index;
  const corners = index?.count ?? p.count;
  const axes = new Uint8Array(corners),
    sources = new Uint32Array(corners);
  const remap = index ? new Uint32Array(p.count * 3) : null;
  const joins = index ? new Uint32Array(corners) : null;
  let next = 0;
  for (let at = 0; at < corners; at += 3) {
    const a = index ? index.getX(at) : at,
      b = index ? index.getX(at + 1) : at + 1,
      c = index ? index.getX(at + 2) : at + 2;
    const nx = Math.abs(n.getX(a) + n.getX(b) + n.getX(c)),
      ny = Math.abs(n.getY(a) + n.getY(b) + n.getY(c)),
      nz = Math.abs(n.getZ(a) + n.getZ(b) + n.getZ(c));
    const axis = nx > ny && nx > nz ? 0 : ny > nx && ny > nz ? 1 : 2;
    for (let j = at; j < at + 3; j++) {
      const source = index ? index.getX(j) : j,
        key = source * 3 + axis;
      if (remap && remap[key]) {
        joins[j] = remap[key] - 1;
        continue;
      }
      axes[next] = axis;
      sources[next] = source;
      if (remap) {
        remap[key] = next + 1;
        joins[j] = next;
      }
      next++;
    }
  }
  // The mineral-grain projection belongs to a face. Split a shared corner
  // only where its neighbouring face projects the stone from a different axis.
  const uv = new Float32Array(next * 2);
  for (let i = 0; i < next; i++) {
    const v = sources[i];
    uv[2 * i] = (axes[i] === 0 ? p.getZ(v) : p.getX(v)) / 28;
    uv[2 * i + 1] = (axes[i] === 1 ? p.getZ(v) : p.getY(v)) / 28;
  }
  if (index) {
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const size = attr.itemSize,
        values = new attr.array.constructor(next * size);
      for (let i = 0; i < next; i++) {
        const from = sources[i] * size;
        for (let j = 0; j < size; j++)
          values[i * size + j] = attr.array[from + j];
      }
      geometry.setAttribute(
        name,
        new T.BufferAttribute(values, size, attr.normalized),
      );
    }
    geometry.setIndex(
      new T.BufferAttribute(next <= 65535 ? new Uint16Array(joins) : joins, 1),
    );
  }
  geometry.setAttribute("uv1", new T.BufferAttribute(uv, 2));
}
