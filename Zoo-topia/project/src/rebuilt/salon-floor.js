import { T, paint, plate, path2 } from "./landmark-craft.js";

let oakTexture;
function oak(color) {
  if (!oakTexture) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d"),
      im = ctx.createImageData(c.width, c.height);
    let seed = 77139;
    function rnd() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++) {
        const dy = (y - 68) * 0.23,
          dx = (x - 222) * 0.014,
          r = Math.sqrt(dx * dx + dy * dy),
          grain =
            Math.cos(
              y * 0.8 + 1.6 * Math.sin(x * 0.011 + Math.sin(y * 0.035)),
            ) * 2.2;
        const v =
          223 +
          grain +
          3 * Math.sin(r * 3.2) +
          1.4 * Math.sin(r * 8.1) +
          6.4 * (rnd() - 0.5);
        const p = (y * c.width + x) * 4;
        im.data[p] = v + 2;
        im.data[p + 1] = v;
        im.data[p + 2] = v - 1;
        im.data[p + 3] = 255;
      }
    ctx.putImageData(im, 0, 0);
    for (let i = 0; i < 95; i++) {
      const x = rnd() * 512,
        y = rnd() * 128,
        len = 7 + rnd() * 98;
      ctx.beginPath();
      ctx.strokeStyle = i % 2 ? "rgba(74,56,40,.14)" : "rgba(252,240,209,.20)";
      ctx.lineWidth = 0.5 + rnd() * 0.39;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + len * 0.34,
        y - 1.5,
        x + len * 0.55,
        y + 1,
        x + len,
        y + (rnd() - 0.5) * 2,
      );
      ctx.stroke();
    }
    oakTexture = new T.CanvasTexture(c);
    oakTexture.colorSpace = T.SRGBColorSpace;
    oakTexture.anisotropy = 8;
  }
  return new T.MeshStandardMaterial({
    color,
    map: oakTexture,
    bumpMap: oakTexture,
    bumpScale: 0.009,
    roughness: 0.67,
  });
}
// Each board is clipped against the oblique southwest vestibule, before its top UVs are laid out.
export function parquet(g) {
  const colors = ["#9f7756", "#9b7351", "#aa845e", "#9c795a", "#a57d59"].map(
    oak,
  );
  const west = (z) => Math.max(-8.13, -8.13 + (z - 1.55) * 0.982 - 1.0);
  const right = (z) =>
    z <= 4.5 ? 8.15 : 5.62 + Math.sqrt(Math.max(0, 2.53 ** 2 - (z - 4.5) ** 2));
  const boundary = [
    [-8.15, -7.01],
    [8.15, -7.01],
    [8.15, 4.5],
  ];
  for (let i = 1; i <= 28; i++) {
    const t = (i * Math.PI) / 56;
    boundary.push([5.62 + 2.53 * Math.cos(t), 4.5 + 2.53 * Math.sin(t)]);
  }
  boundary.push([west(6.99), 7.01], [-8.14, 2.55]);
  const backing = plate(
    g,
    paint("#705943"),
    path2(boundary.map(([x, z]) => [x, -z])),
    0.085,
    0,
    -0.118,
    0,
    0.016,
  );
  backing.rotation.x = -Math.PI / 2;
  for (let row = 0; row < 34; row++) {
    const z0 = -6.99 + row * 0.411,
      z1 = z0 + 0.401,
      offset = (row % 4) * 0.91;
    for (let j = -1; j < 6; j++) {
      const x0 = Math.max(-8.13, -8.13 + offset + j * 3.63),
        x1 = Math.min(8.13, -8.13 + offset + (j + 1) * 3.63 - 0.014);
      if (x1 <= x0 || x1 <= west(z0) || x0 >= right(z0)) continue;
      const rightEnd =
        x0 <= 5.62
          ? 20
          : 4.5 + Math.sqrt(Math.max(0, 2.53 ** 2 - (x0 - 5.62) ** 2));
      const endZ = Math.min(z1, 1.55 + (x1 + 9.13) / 0.982, rightEnd);
      const pts = [
        [Math.max(x0, west(z0)), z0],
        [Math.min(x1, right(z0)), z0],
        [Math.min(x1, right(endZ)), endZ],
        [Math.max(x0, west(endZ)), endZ],
      ];
      const pos = [],
        uv = [];
      for (const [xx, zz] of pts) {
        pos.push(xx, 0, zz);
        uv.push((xx - x0) / 3.63, (zz - z0) / 0.401);
      }
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geom.setIndex([0, 2, 1, 0, 3, 2]);
      geom.computeVertexNormals();
      g.add(new T.Mesh(geom, colors[(row + j + 6) % colors.length]));
    }
  }
}
