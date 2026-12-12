import {
  T,
  TAU,
  pt,
  paint,
  glazing,
  part,
  add,
  block,
  oval,
  turned,
  wire,
  stick,
  plate,
  path2,
  arch,
  heart,
  trim,
  grid,
  bake,
} from "./landmark-craft.js";
import { libraryPalette as P, limestoneFloor } from "./library-finish.js";
import { sculpture } from "./petal-museum.js";

function gildedTree(g) {
  const c = part(g, 0, 0.37, -3.72),
    bark = paint("#e8ddcf", "atrium-birch", 1.4),
    golden = paint("#f2dfad", "atrium-birch", 2);
  let seed = 821798;
  const random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 4294967296;
  };
  const cx = (t) =>
    -0.11 * Math.sin(t * 5) +
    0.39 * Math.sin(t * 2.8) +
    6 * Math.max(t - 0.64, 0) ** 1.64;
  const cz = (t) =>
    -0.1 * Math.sin(t * 4.8) - 2.0 * Math.max(0, t - 0.61) ** 1.46;
  const radius = (t) =>
    (0.83 - 0.66 * t + 0.34 * Math.exp(-t * 13)) *
    (1 - 0.978 * T.MathUtils.smoothstep(t, 0.69, 1));
  const vertices = [],
    tc = [],
    idx = [];
  const rows = 40,
    columns = 54;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= columns; j++) {
      const t = i / rows,
        a = (j / columns - 0.5) * TAU,
        r =
          radius(t) *
          (1 +
            0.079 * Math.sin(5 * a + t * 2.4) +
            0.047 * Math.cos(3 * a + t * 5.1));
      vertices.push(
        cx(t) + Math.sin(a) * r,
        5.78 * t,
        cz(t) + Math.cos(a) * r * 0.81,
      );
      tc.push((j / columns) * 2.1, t * 3.3);
      const mid = ((i + 0.5) / rows) * 5.78,
        ang = ((j + 0.5) / columns - 0.5) * TAU;
      // Removing the bark inside this elliptical aperture reveals the luminous geode.
      if (
        i < rows &&
        j < columns &&
        ((mid - 1.1) / 0.6) ** 2 + (ang / 0.55) ** 2 > 1
      ) {
        const q = i * (columns + 1) + j;
        idx.push(
          q,
          q + 1,
          q + columns + 2,
          q,
          q + columns + 2,
          q + columns + 1,
        );
      }
    }
  const trunk = new T.BufferGeometry();
  trunk.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  trunk.setAttribute("uv", new T.Float32BufferAttribute(tc, 2));
  trunk.setIndex(idx);
  trunk.computeVertexNormals();
  add(c, trunk, bark);
  function branch(nodes, widths, n = 9) {
    const curve = new T.CatmullRomCurve3(nodes),
      samples = nodes.length * 4,
      axes = curve.computeFrenetFrames(samples, false);
    grid(c, bark, samples, n, (u, v) => {
      const row = Math.round(v * samples),
        value = v * (widths.length - 1),
        k = Math.min(Math.floor(value), widths.length - 2),
        r =
          T.MathUtils.lerp(widths[k], widths[k + 1], value - k) *
          (1 + 0.049 * Math.sin(u * TAU * 5 + v));
      return curve
        .getPointAt(v)
        .addScaledVector(axes.normals[row], Math.cos(u * TAU) * r)
        .addScaledVector(axes.binormals[row], Math.sin(u * TAU) * r)
        .toArray();
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 + 0.13 * random(),
      sx = Math.sin(a),
      sz = Math.cos(a),
      l = 1.41 + 0.4 * random();
    branch(
      [
        pt(sx * 0.31, 0.88, sz * 0.31),
        pt(sx * 0.63, 0.42, sz * 0.56),
        pt(sx * 0.94, 0.18, sz * 0.81),
        pt(sx * l, 0.025, sz * l * 0.8),
      ],
      [0.3, 0.23, 0.14, 0.014],
      12,
    );
  }
  const leafP = [],
    leafRGB = [],
    leafUV = [],
    leafI = [],
    colors = [
      "#d9a044",
      "#efbd59",
      "#f4cf75",
      "#e5ac48",
      "#ffe7a6",
      "#c89347",
    ].map((c) => new T.Color(c));
  const leaf = (p, d, len, w, col) => {
    const n = pt(random() - 0.5, random() - 0.15, random() - 0.5)
      .cross(d)
      .normalize()
      .multiplyScalar(w);
    const q = p.clone().addScaledVector(d, len * 0.51),
      one = p.clone().addScaledVector(d, len * 0.24),
      three = p.clone().addScaledVector(d, len * 0.77),
      k = leafP.length / 3;
    const vertices = [
      p,
      one.clone().addScaledVector(n, 0.66),
      q.clone().add(n),
      three.clone().addScaledVector(n, 0.67),
      p.clone().addScaledVector(d, len),
      three.clone().addScaledVector(n, -0.65),
      q.clone().sub(n),
      one.clone().addScaledVector(n, -0.61),
      q.clone().add(pt(0, w * 0.34, 0)),
    ];
    for (const v of vertices) {
      leafP.push(v.x, v.y, v.z);
      leafRGB.push(col.r, col.g, col.b);
      leafUV.push(0, 0);
    }
    for (let j = 0; j < 8; j++) leafI.push(k + 8, k + j, k + ((j + 1) % 8));
  };
  for (let j = 0; j < 15; j++) {
    const a = j * 2.399 + random() * 0.16,
      sx = Math.sin(a),
      sz = Math.cos(a),
      spread = 2.55 + random() * 1.05,
      top = 4.91 + random() * 1.06,
      h = 2.2 + 1.11 * random();
    const b = [
      pt(cx(h / 5.78), h, cz(h / 5.78)),
      pt(sx * 0.52, h + 0.78, sz * 0.46),
      pt(sx * 1.26, top - 0.88, sz * 1.14),
      pt(sx * spread * 0.76, top - 0.45, sz * spread * 0.67),
      pt(sx * spread, top, sz * spread * 0.83),
    ];
    branch(b, [0.37, 0.28, 0.2, 0.095, 0.025], 12);
    for (let m = 0; m < 7; m++) {
      const p = b[3 + (m % 2)],
        dir = pt(
          sx + 0.88 * (random() - 0.5),
          random() * 0.66 - 0.13,
          sz + 0.88 * (random() - 0.5),
        ).normalize();
      const end = p.clone().addScaledVector(dir, 0.38 + 0.63 * random()),
        elbow = p
          .clone()
          .lerp(end, 0.52)
          .add(pt(0, 0.12, 0));
      branch([p, elbow, end], [0.059, 0.031, 0.006], 6);
      for (let spray = 0; spray < 6; spray++) {
        const theta = spray * 2.399 + random() * 0.74,
          reach = 0.33 + 0.39 * random(),
          ax = pt(
            Math.sin(theta),
            random() * 0.57 - 0.27,
            Math.cos(theta),
          ).normalize();
        const tip = end.clone().addScaledVector(ax, reach);
        stick(c, bark, end, tip, 0.014, 0.004, 5);
        for (let k = 0; k < 4; k++)
          for (const sign of [-1, 1]) {
            const base = end
              .clone()
              .lerp(tip, 0.21 + 0.23 * k + 0.028 * random());
            const lateral = pt(
              Math.cos(theta) * sign,
              random() * 0.33 - 0.39,
              -Math.sin(theta) * sign,
            );
            const dl = lateral
                .addScaledVector(ax, 0.25 + 0.52 * random())
                .normalize(),
              l = 0.15 + random() * 0.092;
            leaf(
              base,
              dl,
              l,
              l * (0.245 + 0.08 * random()),
              colors[(random() * 6) | 0],
            );
          }
      }
    }
  }
  const foliage = new T.BufferGeometry();
  foliage.setAttribute("position", new T.Float32BufferAttribute(leafP, 3));
  foliage.setAttribute("uv", new T.Float32BufferAttribute(leafUV, 2));
  foliage.setAttribute("color", new T.Float32BufferAttribute(leafRGB, 3));
  foliage.setIndex(leafI);
  foliage.computeVertexNormals();
  add(
    c,
    foliage,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      emissive: "#ae762b",
      emissiveIntensity: 0.26,
    }),
  );
  const geode = glazing("#ffdc80", 2.1);
  for (let r = 0; r < 5; r++) {
    const scale = 1 - r * 0.138,
      points = [];
    for (let j = 0; j < 40; j++) {
      const a = (j * TAU) / 40,
        rx = 0.447 * scale * (1 + 0.038 * Math.sin(a * 5)),
        ry = 0.599 * scale * (1 + 0.044 * Math.cos(a * 4));
      points.push([
        0.05 + rx * Math.cos(a),
        1.12 + ry * Math.sin(a),
        0.602 - r * 0.063,
      ]);
    }
    wire(
      c,
      [bark, P.brassDark, P.brass, golden, geode][r],
      points,
      0.083 - r * 0.011,
      true,
    );
  }
  oval(c, geode, 0.05, 1.12, 0.297, 0.28, 0.36, 0.11);
  for (let j = 0; j < 85; j++) {
    const a = random() * TAU,
      r = 0.72 + random() * 3.16,
      hh = 1.3 + random() * 4.13,
      s = 0.009 + random() ** 2 * 0.027;
    add(
      c,
      new T.OctahedronGeometry(s),
      geode,
      Math.sin(a) * r,
      hh,
      Math.cos(a) * r * 0.72,
    );
  }
}
function vignette(g, x, y, z, w, h, art, turn = 0) {
  const p = part(g, x, y, z, turn);
  block(p, P.brassDark, 0, 0, 0, w + 0.08, h + 0.08, 0.076, 0.035);
  block(p, P.aqua, 0, 0, 0.039, w + 0.032, h + 0.032, 0.051, 0.025);
  block(p, paint("#ffffff", art), 0, 0, 0.077, w, h, 0.024, 0.012);
}
// Inset shelves in the reading niches and in the base of the sculpture bench.
function bookcase(parent, x, y, z, width, rows, count) {
  const frame = part(parent, x, y, z);
  const covers = ["#6b857a", "#c58d74", "#927c72", "#cab18b", "#a57465", "#647982"].map(c => paint(c));
  block(frame, P.walnut, 0, rows * .24, -.12, width, rows * .48, .045);
  for (const side of [-1, 1]) block(frame, P.walnut, side * width * .5, rows * .24, 0, .052, rows * .48, .3, .012);
  for (let r = 0; r <= rows; r++) {
    block(frame, P.walnut, 0, r * .48, 0, width, .051, .31, .014);
    if (r === rows) break;
    for (let b = 0; b < count; b++) {
      if ((r + b * 2) % 13 === 5) continue;
      const bw = (width - .13) / count;
      const height = .27 + .1 * (.5 + .5 * Math.sin(2.77 * b + 1.76 * r));
      const spine = part(frame, -.5 * width + .065 + (b + .5) * bw, .037 + r * .48, .035);
      block(spine, covers[(3 * r + 5 * b) % covers.length], 0, height * .5, 0, bw * .83, height, .186, .009);
      block(spine, P.brassDark, 0, height * .79, .095, bw * .63, .011, .006);
    }
  }
}

function livingBed(g, curve, w, h, flowers = true) {
  const soil = paint("#8c7a54", "petal-stone", 2),
    rim = paint("#518780", "ceramic-grain", 2),
    base = paint("#d29981", "sitting-plaster", 2);
  const edge = (t, d, y) => {
    const a = curve(t),
      b = curve(Math.min(1, t + 0.001)),
      c = curve(Math.max(0, t - 0.001)),
      dx = b[0] - c[0],
      dz = b[1] - c[1],
      n = Math.hypot(dx, dz);
    return [a[0] - (dz / n) * d, y, a[1] + (dx / n) * d];
  };
  grid(g, soil, 36, 3, (u, v) => edge(v, (u - 0.5) * w, h + 0.021));
  for (const side of [-1, 1]) {
    grid(g, base, 36, 3, (u, v) => edge(v, (side * w) / 2, u * h));
    const path = [];
    for (let j = 0; j <= 32; j++)
      path.push(edge(j / 32, (side * w) / 2, h + 0.016));
    wire(g, rim, path, 0.084);
  }
  for (const t of [0, 1])
    grid(g, base, 2, 4, (u, v) => edge(t, (u - 0.5) * w, v * h));
  if (!flowers) return;
  for (let j = 0; j < 40; j++) {
    const t = (j + 0.5) / 40,
      p = edge(t, Math.sin(j * 2.96) * 0.32 * w, h),
      leaf = paint(["#829257", "#9aa76d", "#637f54"][j % 3]);
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5 + j;
      const item = oval(
        g,
        leaf,
        p[0] + Math.sin(a) * 0.106,
        h + 0.16,
        p[2] + Math.cos(a) * 0.106,
        0.069,
        0.205,
        0.055,
      );
      item.rotation.z = -0.82 * Math.sin(a);
      item.rotation.x = 0.82 * Math.cos(a);
    }
    if (j % 3 === 0)
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5;
        oval(
          g,
          P.ivory,
          p[0] + 0.05 * Math.sin(a),
          h + 0.3,
          p[2] + 0.05 * Math.cos(a),
          0.049,
          0.029,
          0.044,
        );
      }
  }
}
function heartCeiling(g) {
  const aperture = heart(10.9, 9.75).getSpacedPoints(100).slice(0, -1);
  const hole = new T.Path(),
    outer = path2([
      [-8.26, -7.06],
      [8.26, -7.06],
      [8.26, 7.06],
      [-8.26, 7.06],
    ]);
  for (const [i, p] of aperture.entries()) {
    const y = 4.73 - p.y;
    if (i) hole.lineTo(p.x, y);
    else hole.moveTo(p.x, y);
  }
  hole.closePath();
  outer.holes.push(hole);
  const roof = plate(g, P.ivory, outer, 0.26, 0, 4.91, 0, 0.051);
  roof.rotation.x = -Math.PI / 2;
  const inner = aperture.map((p) => [p.x, 4.91, p.y - 4.73]);
  wire(g, P.aqua, inner, 0.165, true, 11);
  // Curved plaster coves thicken the cut edge and tuck lamps and hanging ivy into the reveal.
  const opening = new T.CatmullRomCurve3(inner.map(p=>pt(...p)),true);
  grid(g,P.ivory,7,90,(u,v)=>{
    const p=opening.getPointAt(u%1), tangent=opening.getTangentAt(u%1);
    const outward=pt(-tangent.z,0,tangent.x);
    if(outward.dot(pt(p.x,0,p.z))<0) outward.negate();
    p.addScaledVector(outward,.16+.47*v);
    return [p.x,4.90-.19*Math.sin(v*Math.PI*.78),p.z];
  });
  for(let j=0;j<30;j++) {
    const p=opening.getPointAt((j+.5)/30);
    if(j%3===0) {
      oval(g,P.brass,p.x*1.08,4.72,p.z*1.09,.128,.038,.126);
      oval(g,glazing("#ffe1a0",2.4),p.x*1.08,4.698,p.z*1.09,.077,.025,.077);
    } else if(p.z<1.7) {
      const end=.33+.38*(.5+.5*Math.sin(j*13.1));
      const shoot=t=>[p.x+.11*Math.sin(t*4+j),4.92-end*t,p.z+.10*Math.cos(t*3+j)];
      wire(g,paint("#707b4e"),[shoot(0),shoot(.33),shoot(.67),shoot(1)],.013);
      for(let k=1;k<8;k++) {
        const [x,y,z]=shoot(k/8),side=k%2?1:-1;
        const leaf=oval(g,paint(k%3?"#819861":"#aaba71"),x+side*.036,y,z,.039,.082,.022);
        leaf.rotation.z=side*.69; leaf.rotation.y=j+k*.34;
      }
    }
  }
  // A second, higher oval lantern admits light above the heart-shaped mezzanine opening.
  const drum = part(g, 0, 0, -0.48),
    count = 16,
    rx = 5.64,
    rz = 4.74;
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count,
      b = ((i + 1) * TAU) / count,
      from = [rx * Math.sin(a), rz * Math.cos(a)],
      to = [rx * Math.sin(b), rz * Math.cos(b)];
    const dx = to[0] - from[0],
      dz = to[1] - from[1],
      len = Math.hypot(dx, dz),
      seg = part(
        drum,
        (to[0] + from[0]) / 2,
        5.04,
        (to[1] + from[1]) / 2,
        -Math.atan2(dz, dx) + Math.PI,
      );
    const outline = path2([
        [-len * 0.53, 0],
        [len * 0.53, 0],
        [len * 0.53, 1.66],
        [-len * 0.53, 1.66],
      ]),
      p = new T.Path();
    p.absellipse(0, 0.91, len * 0.33, 0.49, 0, TAU);
    outline.holes.push(p);
    plate(seg, P.ivory, outline, 0.16, 0, 0, -0.15, 0.032);
    oval(
      seg,
      glazing("#fff1ba", 1.2),
      0,
      0.91,
      -0.16,
      len * 0.326,
      0.474,
      0.032,
    );
    const points = [];
    for (let j = 0; j < 32; j++) {
      const t = (j * TAU) / 32;
      points.push([
        len * 0.335 * Math.cos(t),
        0.91 + 0.49 * Math.sin(t),
        0.038,
      ]);
    }
    wire(seg, P.aqua, points, 0.06, true);
    stick(seg, P.brassDark, [0, 0.49, 0.04], [0, 1.37, 0.04], 0.024);
  }
  const colors = ["#e6f2e4", "#f9ead4", "#e7edf0", "#fff4d4"];
  function roofPoint(a, t, inside = 0) {
    return [
      (rx - inside) * Math.cos(t) * Math.sin(a),
      6.83 + (1.18 - inside) * Math.sin(t) - inside,
      (rz - inside) * Math.cos(t) * Math.cos(a),
    ];
  }
  for (let j = 0; j < 16; j++) {
    const glass = glazing(colors[j % 4], 0.94);
    glass.userData.skylightTint = colors[j % 4];
    glass.map = null;
    glass.emissiveMap = null;
    glass.roughness = 0.57;
    grid(drum, glass, 9, 5, (u, v) =>
      roofPoint(((j + u) * TAU) / 16, v * Math.PI * 0.5),
    );
    const rib = [];
    for (let k = 0; k <= 16; k++)
      rib.push(roofPoint((j * TAU) / 16, (k / 16) * Math.PI * 0.5, 0.057));
    wire(drum, j % 2 ? P.brass : P.aqua, rib, j % 2 ? 0.037 : 0.056);
  }
  for (const t of [0.03, 0.35, 0.74, 1.26]) {
    const ring = [];
    for (let j = 0; j < 60; j++) ring.push(roofPoint((j * TAU) / 60, t, 0.058));
    wire(
      drum,
      t === 0.03 ? P.aqua : P.brass,
      ring,
      t === 0.03 ? 0.066 : 0.038,
      true,
    );
  }
  oval(drum, P.brass, 0, 7.935, 0, 0.213, 0.048, 0.205);
}
export function makeMuseumRoom() {
  const g = new T.Group();
  block(g, limestoneFloor(), 0, -0.086, 0, 16.47, 0.17, 14.1);
  const w = 8.15,
    d = 6.94;
  for (const [x, z, angle, width] of [
    [0, -d, 0, w * 2],
    [w, 0, -Math.PI / 2, d * 2],
    [-w, 0, Math.PI / 2, d * 2],
    [0, d, Math.PI, w * 2],
  ]) {
    const wall = part(g, x, 0, z, angle);
    const archway = arch(1.94, 2.74),
      outline = path2([
        [-width / 2, 0],
        [width / 2, 0],
        [width / 2, 5.2],
        [-width / 2, 5.2],
      ]);
    const h = new T.Path();
    archway
      .getPoints(32)
      .forEach((p, i) =>
        i
          ? h.lineTo(p.x + width * 0.275, p.y + 0.006)
          : h.moveTo(p.x + width * 0.275, p.y + 0.006),
      );
    h.closePath();
    outline.holes.push(h);
    plate(wall, P.ivory, outline, 0.18, 0, 0, -0.16, 0.03);
    trim(wall, P.aqua, archway, width * 0.275, 0.006, 0.056, 0.096);
    const alc = part(wall, width * 0.275, 0, -0.08);
    grid(alc, P.ivory, 3, 24, (u, v) => {
      const a = u * Math.PI;
      return [Math.cos(a) * 0.985, v * 2.83, -1.06 * Math.sin(a)];
    });
    bookcase(alc, 0, .22, -.64, 1.41, 4, 13);
    block(wall, P.jade, 0, 3.56, 0.13, width, 0.15, 0.71, 0.059);
    block(wall, P.ivory, 0, 3.36, 0.13, width, 0.19, 0.74, 0.035);
    for (let j = -2; j <= 1; j++) {
      const xx = (j * width) / 5.5;
      if (Math.abs(xx - width * 0.275) > 1.4)
        vignette(
          wall,
          xx,
          1.68 + (j % 2) * 0.18,
          0.05,
          0.67,
          0.83,
          ["paint-a", "paint-b", "paint-c"][(j + 3) % 3],
        );
      const hs = heart(0.99, 0.83);
      plate(wall, glazing("#f7d790"), hs, 0.029, xx, 3.85, 0.005);
      trim(wall, P.aqua, hs, xx, 3.85, 0.062, 0.066);
    }
    for (let j = 0; j < 16; j++) {
      const xx = -width * 0.475 + (width * 0.95 * j) / 15;
      stick(wall, P.brassDark, [xx, 3.61, 0.43], [xx, 3.97, 0.43], 0.022);
    }
    stick(
      wall,
      P.aqua,
      [-width / 2, 3.98, 0.43],
      [width / 2, 3.98, 0.43],
      0.047,
    );
  }
  heartCeiling(g);
  gildedTree(g);
  for (const side of [-1, 1])
    for (const z of [-3.7, 3.23]) {
      const x = 5.78 * side,
        wood = paint("#d4bd9e", "atrium-birch", 1.18);
      turned(
        g,
        wood,
        x,
        0,
        z,
        [
          [0.45, 0],
          [0.4, 0.19],
          [0.27, 0.48],
          [0.19, 2.47],
          [0.16, 3.61],
          [0.19, 4.68],
        ],
        20,
      );
      for (let k = 0; k < 4; k++) {
        const a = (k * TAU) / 4 + 0.55,
          ex = x + 0.91 * Math.cos(a),
          ez = z + 0.91 * Math.sin(a);
        wire(
          g,
          wood,
          [
            [x, 3.08, z],
            [x + 0.23 * Math.cos(a), 3.78, z + 0.23 * Math.sin(a)],
            [ex, 4.89, ez],
          ],
          0.096,
        );
        oval(g, P.brassDark, ex, 4.88, ez, 0.19, 0.068, 0.18);
      }
    }
  const rearCurve = (t) => [(t - 0.5) * 12.7, -5.64 + 0.54 * Math.cos(t * TAU)];
  livingBed(g, rearCurve, 0.82, 0.41, true);
  const surround = turned(
    g,
    P.rose,
    0,
    0,
    -3.65,
    [
      [1.94, 0.04],
      [1.99, 0.12],
      [2.1, 0.3],
      [2.07, 0.37],
    ],
    48,
  );
  surround.scale.z = 0.68;
  oval(g, paint("#948263"), 0, 0.356, -3.65, 2.02, 0.045, 1.38);
  for (const [x, z, sz, kind] of [
    [-4.37, -0.68, 0.93, "listener"],
    [4.16, -2.03, 0.9, "curler"],
    [-3.85, 3.02, 0.75, "giraffe"],
  ]) {
    const plinth = turned(
      g,
      apricotColor(),
      x,
      0,
      z,
      [
        [1.14, 0.04],
        [1.35, 0.12],
        [1.39, 0.48],
        [1.34, 0.54],
      ],
      32,
    );
    plinth.scale.z = 0.73;
    oval(g, P.aqua, x, 0.53, z, 1.38, 0.085, 1.015);
    sculpture(g, x, 0.59, z, sz, kind);
    if (kind === "curler") {
      const bench = part(g, x, 0, z + 1.00, -.12);
      bookcase(bench, 0, .06, 0, 1.76, 1, 16);
      block(bench, P.aqua, 0, .58, -.045, 1.94, .08, .45, .037);
    }
  }
  for (const side of [-1, 1]) {
    const curve = (t) => [
      side * (4.8 + 1.74 * Math.sin(t * 1.98 - 0.21)),
      5.79 - 6.96 * t + 0.21 * Math.sin(t * Math.PI),
    ];
    livingBed(g, curve, 0.93, 0.72);
    for (let j = 0; j < 4; j++) {
      const t = 0.09 + j * 0.213,
        p = curve(t);
      vignette(
        g,
        p[0] - side * 0.511,
        0.39,
        p[1],
        0.58,
        0.47,
        ["paint-b", "paint-c", "paint-a"][j % 3],
        side < 0 ? Math.PI / 2 : -Math.PI / 2,
      );
    }
  }
  const interior = bake(g);
  interior.traverse((o) => {
    if (o.material?.userData.architecturalGlass) o.castShadow = false;
  });
  return interior;
}
function apricotColor() {
  return paint("#dfaf98", "sitting-plaster", 2);
}
