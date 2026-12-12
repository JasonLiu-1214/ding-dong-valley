import * as T from "three";

// Two ribbons spread from the stern. Feather their outside edges and ends with
// vertex alpha so the water underneath remains visible at every camera angle.
export function makeShipWake() {
  const vertices = [],
    colors = [],
    indices = [];
  const rows = 28;
  for (const side of [-1, 1]) {
    const first = vertices.length / 3;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const width = 0.05 + 0.11 * Math.sin(t * Math.PI);
      const center = 0.47 + 0.8 * t + 0.038 * Math.sin(t * 26);
      const strength = Math.sin(Math.PI * t) ** 0.65;
      for (const edge of [-1, 0, 1]) {
        vertices.push(side * (center + width * edge), 0, -2.25 - t * 1.95);
        colors.push(0.83, 1, 0.96, edge === 0 ? strength : 0);
      }
      if (i === rows) continue;
      const start = first + i * 3;
      for (let j = 0; j < 2; j++) {
        const a = start + j;
        indices.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  mesh.visible = false;
  return mesh;
}
