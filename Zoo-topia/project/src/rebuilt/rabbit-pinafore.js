import * as T from "three";
import { vec, tau, put, surface, oval, stroke, tapered } from "./sculpt.js";

// Tailor the bib, pocket and embroidery to the very same torso as the sleeves.
export function pinafore(body, coatXYZ, blouse, linen) {
  const peach = linen.cloth,
    piping = linen.edge,
    cotton = blouse.cloth;
  const binding = surface(0xc87563, 0.84),
    ivory = surface(0xffedcb, 0.86);
  const button = surface(0xdfad68, 0.48, 0.22);
  function panel(fn, material, width, height) {
    const positions = [],
      uv = [],
      indices = [];
    for (let j = 0; j <= height; j++)
      for (let i = 0; i <= width; i++) {
        const u = i / width,
          v = j / height;
        positions.push(...fn(u, v).toArray());
        uv.push(u, v);
        const k = j * (width + 1) + i;
        if (i && j)
          indices.push(
            k - width - 2,
            k - width - 1,
            k,
            k - width - 2,
            k,
            k - 1,
          );
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    material.side = T.DoubleSide;
    put(body, g, material);
  }
  const edge = (fn, material, r, count = 48) =>
    stroke(
      body,
      material,
      Array.from({ length: count + 1 }, (_, i) => fn(i / count)),
      r,
      count,
      6,
    );
  const skirt = (u, v) => {
    const a = u * tau,
      flare = (1 - v) ** 1.4;
    const gather = (0.009 + 0.009 * Math.cos(12 * a + 0.6 * v)) * flare;
    const flareX = 0.037 * flare + gather,
      flareZ = 0.02 * flare + gather;
    const p = coatXYZ(0.203 + 0.216 * v, a);
    p.x += Math.sin(a) * flareX;
    p.z += Math.cos(a) * flareZ;
    p.y += flare * (0.006 * Math.cos(a * 12) - 0.01);
    return p;
  };
  panel((u, v) => coatXYZ(0.39 + v * 0.222, u * tau), cotton, 72, 26);
  panel(skirt, peach, 120, 25);
  const petticoat = (u, v) => {
    const p = skirt(u, 0.008);
    p.x *= 0.977;
    p.z *= 0.978;
    p.y += v * 0.025 - 0.014 - 0.0035 * Math.cos(u * tau * 30);
    return p;
  };
  panel(petticoat, ivory, 160, 3);
  edge((u) => skirt(u, 0.062), piping, 0.0026, 100);
  const front = (angle, y, d) => {
    const p = coatXYZ(y, angle);
    p.x += Math.sin(angle) * d;
    p.z += Math.cos(angle) * d;
    return p;
  };
  const bib = (u, v) => {
    const a = (u - 0.5) * 2;
    return front(
      a * (0.79 - 0.18 * v),
      0.408 + v * (0.132 + 0.016 * a * a),
      0.0055,
    );
  };
  panel(bib, peach, 40, 16);
  edge((u) => bib(u, 1), binding, 0.0028);
  for (const side of [-1, 1]) {
    edge((v) => bib(side < 0 ? 0 : 1, v), piping, 0.0028, 24);
    // Continuous straps rise over the shoulders and return under the backpack.
    const strap = (u, v) => {
      const theta = v * Math.PI,
        span = 0.094 + 0.01 * Math.sin(theta);
      return vec(
        side * (span + (u - 0.5) * 0.031),
        0.549 + 0.059 * Math.sin(theta),
        0.01 + 0.126 * Math.cos(theta),
      );
    };
    panel(strap, peach, 5, 36);
    for (const u of [0, 1]) edge((v) => strap(u, v), piping, 0.0019, 32);
    const p = front(side * 0.57, 0.539, 0.011);
    oval(body, button, p.toArray(), [0.013, 0.013, 0.004], undefined, 15);
    for (const x of [-0.0035, 0.0035])
      oval(
        body,
        binding,
        [p.x + x, p.y, p.z + 0.004],
        [0.0018, 0.0018, 0.0012],
        undefined,
        7,
      );
  }
  // Patch pocket with a curved base, stitched lip and raised carrot embroidery.
  const pocket = (u, v) => {
    const a = (u - 0.5) * 2,
      y = 0.439 + 0.058 * v + 0.018 * a * a * (1 - v);
    return front(
      a * 0.36,
      y,
      0.0105 + 0.003 * Math.sin(v * Math.PI) * (1 - a * a),
    );
  };
  panel(pocket, linen.edge, 30, 12);
  for (const u of [0, 1]) edge((v) => pocket(u, v), binding, 0.0018, 14);
  edge((u) => pocket(u, 0), binding, 0.0018, 24);
  edge((u) => pocket(u, 1), ivory, 0.0024, 24);
  const stitch = (a, y) => front(a, y, 0.02).toArray();
  tapered(
    body,
    surface(0xc86432, 0.83),
    [stitch(0.027, 0.479), stitch(0.012, 0.471), stitch(-0.028, 0.456)],
    [0.0074, 0.0068, 0.001],
    10,
    12,
  );
  for (const [a, y] of [
    [0.005, 0.49],
    [0.055, 0.491],
    [0.084, 0.485],
  ])
    tapered(
      body,
      surface(0x648558, 0.82),
      [
        stitch(0.027, 0.479),
        stitch((0.027 + a) / 2, (y + 0.479) / 2),
        stitch(a, y),
      ],
      [0.0014, 0.0033, 0.0005],
      6,
      9,
    );
  edge((u) => skirt(u, 0.986), binding, 0.004, 80);
}
