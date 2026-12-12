import {
  T,
  TAU,
  pt,
  paint,
  texture,
  glazing,
  part,
  add,
  block,
  oval,
  turned,
  band,
  wire,
  stick,
  plate,
  arch,
  heart,
  trim,
  grid,
  photo,
  bake,
} from "./landmark-craft.js";

import {
  libraryPalette as P,
  petalStone as marble,
  setLibraryLight,
} from "./library-finish.js";
const apricot = () => paint("#cf9887", "sitting-plaster", 2);
export function sculpture(g, x, y, z, scale, species) {
  const s = part(
    g,
    x,
    y,
    z,
    species === "listener" ? 0.095 : species === "curler" ? -0.12 : 0.02,
  );
  s.scale.setScalar(scale);
  const sea = paint("#89aca3", "ceramic-grain", 2),
    pink = paint("#d4a2a5", "ceramic-grain", 2),
    sand = paint("#e6c6a8", "petal-stone", 2);
  if (species === "giraffe") {
    const body = turned(
      s,
      sand,
      0,
      0,
      0,
      [
        [0.02, 0.05],
        [0.51, 0.04],
        [0.67, 0.18],
        [0.64, 0.47],
        [0.49, 0.84],
        [0.33, 1.18],
        [0.265, 1.5],
        [0.3, 1.97],
        [0.37, 2.12],
        [0.0, 2.2],
      ],
      38,
    );
    body.scale.z = 0.81;
    for (let i = 0; i < 36; i++) {
      const yy = 0.24 + (i % 8) * 0.216,
        theta = i * 2.39;
      const rr =
        yy < 0.49
          ? 0.65
          : yy < 1.16
            ? 0.65 - (yy - 0.49) * 0.47
            : 0.28 + 0.02 * Math.cos(yy * 4);
      const patch = oval(
        s,
        i % 5 ? sea : pink,
        Math.sin(theta) * rr,
        yy,
        Math.cos(theta) * rr * 0.82,
        0.076,
        0.1,
        0.027,
      );
      patch.rotation.y = theta;
    }
    oval(s, sand, 0, 2.09, 0.0, 0.407, 0.41, 0.328);
    photo(s, "giraffe-face", 0, 2.095, 0.154, 0.38, 0.367, 0.21);
    for (const side of [-1, 1]) {
      oval(
        s,
        pink,
        side * 0.353,
        2.35,
        -0.017,
        0.153,
        0.102,
        0.085,
      ).rotation.z = side * 0.39;
      stick(
        s,
        P.brass,
        [side * 0.14, 2.39, 0],
        [side * 0.238, 2.69, -0.028],
        0.041,
        0.048,
      );
      oval(s, P.brass, side * 0.24, 2.71, -0.029, 0.086, 0.1, 0.075);
      oval(s, sea, side * 0.34, 0.146, 0.28, 0.175, 0.141, 0.155);
    }
    stick(s, P.jade, [0, 2.43, -0.076], [0.018, 2.83, -0.08], 0.037);
    oval(s, pink, 0.018, 2.86, -0.08, 0.083, 0.092, 0.081);
    wire(
      s,
      sea,
      [
        [0.42, 0.52, -0.08],
        [0.7, 0.67, -0.26],
        [0.74, 0.88, -0.23],
        [0.6, 0.92, -0.18],
        [0.55, 0.84, -0.13],
      ],
      0.068,
    );
    return;
  }
  const curl = species === "curler";
  oval(s, curl ? sand : sea, 0, 0.68, 0, 0.59, 0.66, 0.485);
  oval(s, P.jade, 0, 1.56, -0.045, 0.624, 0.6, 0.415);
  oval(s, sand, 0, 1.55, 0.151, 0.534, 0.513, 0.3);
  photo(
    s,
    curl ? "curler-face" : "listener-face",
    0,
    1.56,
    0.217,
    0.514,
    0.483,
    0.254,
  );
  const lobes = curl
    ? [
        [-0.49, 1.97],
        [0, 2.19],
        [0.48, 2.0],
        [0.63, 1.6],
      ]
    : [
        [-0.43, 2.09],
        [0.43, 2.09],
      ];
  for (const [ex, ey] of lobes) {
    const r = curl ? 0.199 : 0.253;
    oval(s, pink, ex, ey, -0.04, r * 1.22, r * 1.28, 0.14);
    add(s, new T.TorusGeometry(r * 0.74, r * 0.21, 8, 24), sea, ex, ey, 0.065);
    if (!curl) {
      plate(s, pink, heart(r, r * 0.82), 0.03, ex, ey - r * 0.35, 0.102);
      oval(s, P.brass, ex, ey + r * 1.44, -0.011, 0.041, 0.056, 0.036);
    }
  }
  for (const side of [-1, 1]) {
    oval(s, curl ? sand : sea, side * 0.34, 0.15, 0.3, 0.224, 0.161, 0.24);
    if (curl) oval(s, pink, side * 0.32, 0.82, 0.36, 0.203, 0.18, 0.18);
    else
      wire(
        s,
        pink,
        [
          [side * 0.42, 1.0, 0],
          [side * 0.67, 1.03, 0.06],
          [side * 0.73, 0.72, 0.1],
          [side * 0.64, 0.4, 0.15],
          [side * 0.52, 0.31, 0.25],
        ],
        0.116,
      );
  }
  plate(s, curl ? P.aqua : pink, heart(0.54, 0.48), 0.062, 0, 0.43, 0.5, 0.045);
  if (curl)
    wire(
      s,
      P.jade,
      [
        [0.45, 0.49, -0.07],
        [0.74, 0.49, -0.2],
        [0.89, 0.72, -0.22],
        [0.73, 0.89, -0.23],
        [0.61, 0.78, -0.13],
      ],
      0.1,
    );
}

function leadedLight(g, x, y, z, w, h, almond = false) {
  const lit = almond ? glazing("#ffd299", 2.32) : glazing("#fbc878", 2.3);
  if (almond) {
    lit.map = lit.emissiveMap = texture("clerestory");
    lit.color.set("#fff1cf");
    lit.needsUpdate = true;
  }
  const shape = almond ? new T.Shape() : arch(w, h);
  if (almond) {
    shape.moveTo(-w / 2, h * 0.16);
    shape.bezierCurveTo(
      -w * 0.42,
      h * 0.69,
      -w * 0.13,
      h * 1.05,
      w * 0.17,
      h * 0.96,
    );
    shape.bezierCurveTo(
      w * 0.53,
      h * 0.91,
      w * 0.56,
      h * 0.57,
      w * 0.4,
      h * 0.34,
    );
    shape.bezierCurveTo(
      w * 0.2,
      h * 0.03,
      -w * 0.22,
      -h * 0.02,
      -w / 2,
      h * 0.16,
    );
    shape.closePath();
  }
  plate(g, lit, shape, 0.044, x, y, z, 0.017);
  trim(g, P.deep, shape, x, y, z + 0.049, almond ? 0.086 : 0.058);
  if (almond) {
    for (let k = 0; k < 5; k++) {
      const t = (k + 1) / 6,
        xx = x + w * (t - 0.5),
        low = y + h * (0.11 + 0.09 * Math.cos(k)),
        high = y + h * (0.38 + 0.46 * Math.sin(Math.PI * t));
      wire(
        g,
        P.brassDark,
        [
          [xx - 0.06, low, z + 0.082],
          [xx + 0.043, (low + high) / 2, z + 0.094],
          [xx - 0.04, high, z + 0.082],
        ],
        0.032,
      );
      wire(
        g,
        P.brass,
        [
          [xx, (low + high) / 2, z + 0.081],
          [xx + 0.11, (low + high) / 2 + 0.1, z + 0.084],
          [xx + 0.15, (low + high) / 2 + 0.17, z + 0.083],
        ],
        0.016,
      );
    }
  } else {
    stick(
      g,
      P.brassDark,
      [x, y + 0.03, z + 0.073],
      [x, y + h - 0.035, z + 0.073],
      0.034,
    );
    wire(
      g,
      P.brassDark,
      [
        [x - w * 0.455, y + h * 0.54, z + 0.074],
        [x, y + h * 0.61, z + 0.074],
        [x + w * 0.455, y + h * 0.54, z + 0.074],
      ],
      0.03,
    );
  }
}
function bayShape(rx, rz, angle) {
  const r =
    1 + 0.042 * Math.cos(angle * 5 + 0.16) + 0.022 * Math.sin(angle * 3 + 0.49);
  return [rx * Math.sin(angle) * r, rz * Math.cos(angle) * r];
}
function footprint(g, rx, rz, y, h, upper) {
  const count = upper ? 30 : 35,
    start = 0.267,
    end = TAU - start;
  const plaster = upper ? marble() : paint("#dbae9e", "petal-stone", 2);
  for (let i = 0; i < count; i++) {
    const a = start + ((end - start) * i) / count,
      b = start + ((end - start) * (i + 1)) / count;
    const from = bayShape(rx, rz, a),
      to = bayShape(rx, rz, b),
      dx = to[0] - from[0],
      dz = to[1] - from[1],
      len = Math.hypot(dx, dz);
    const shell = part(
      g,
      (from[0] + to[0]) / 2,
      y,
      (from[1] + to[1]) / 2,
      -Math.atan2(dz, dx),
    );
    const width = len * 0.74,
      hh = h * (upper ? 0.65 : 0.79);
    if (!upper && (i % 5 === 2 || i % 7 === 4)) {
      block(shell, plaster, 0, h * 0.5, -0.09, len * 1.02, h, 0.19, 0.032);
      const art = part(shell, 0, h * 0.52, 0.055);
      block(art, P.brassDark, 0, 0, 0, len * 0.57, h * 0.61, 0.075, 0.035);
      block(art, P.aqua, 0, 0, 0.037, len * 0.55, h * 0.58, 0.041, 0.021);
      block(
        art,
        paint("#fff0d9", ["paint-a", "paint-b", "paint-c"][i % 3]),
        0,
        0,
        0.071,
        len * 0.495,
        h * 0.52,
        0.031,
        0.012,
      );
      continue;
    }
    const facade = new T.Shape();
    facade.moveTo(-len * 0.505, 0);
    facade.lineTo(-width * 0.5, 0);
    facade.lineTo(-width * 0.5, hh - width * 0.5);
    facade.absarc(0, hh - width * 0.5, width * 0.5, Math.PI, 0, true);
    facade.lineTo(width * 0.5, 0);
    facade.lineTo(len * 0.505, 0);
    facade.lineTo(len * 0.505, h);
    facade.lineTo(-len * 0.505, h);
    facade.closePath();
    plate(shell, plaster, facade, 0.2, 0, 0, -0.21, 0.025);
    leadedLight(shell, 0, 0.015, -0.13, width * 0.97, hh * 0.97);
    if (!upper && i % 3 === 1) {
      const plaque = part(shell, len * 0.506, h * 0.54, 0.019, 0.034);
      block(plaque, P.brassDark, 0, 0, 0, 0.36, 0.56, 0.064, 0.029);
      block(
        plaque,
        paint("#fcf1d8", ["paint-a", "paint-b", "paint-c"][i % 3]),
        0,
        0,
        0.039,
        0.3,
        0.5,
        0.033,
        0.011,
      );
    }
    block(shell, P.ivory, 0, 0.04, -0.06, width + 0.15, 0.109, 0.38, 0.045);
    if (i % 4 === 1) {
      const sx = len * 0.48;
      oval(shell, P.brass, sx, h * 0.73, 0.12, 0.047, 0.066, 0.046);
    }
  }
  const cornice = [];
  for (let i = 0; i <= count * 2; i++) {
    const a = start + ((end - start) * i) / (count * 2),
      p = bayShape(rx, rz, a);
    cornice.push([p[0], y + h, p[1]]);
  }
  wire(g, P.aqua, cornice, upper ? 0.066 : 0.1);
}
function pavilion(g, { x, z, turn, w, length, height, tilt = 0, skew = 0 }) {
  const shell = part(g, x, 3.69, z, turn);
  function curve(u, v) {
    const t = (u - 0.5) * 2;
    const width = w * (0.61 + 0.39 * Math.sin(Math.PI * (0.15 + v * 0.68)));
    const y =
      (0.18 + (height - 0.56) * (1 - 0.19 * v)) *
      Math.pow(Math.max(0, 1 - t * t), 0.51);
    const rise =
      0.32 * Math.sin(v * Math.PI) +
      0.033 * Math.cos(t * 9 + 0.6) * v * (1 - v);
    const back = -length * 0.51,
      front = length * 0.52;
    return [
      t * width * 0.5 + skew * (v - 0.32),
      0.22 + rise + y + tilt * t * 0.38,
      (1 - v) * back + front * v - 0.49 * t * t * v ** 2,
    ];
  }
  grid(shell, marble(), 17, 34, curve);
  // Rounded lip returns into the surface over the inset stained glass.
  grid(shell, paint("#e6c3aa", "petal-stone", 2), 4, 34, (u, v) => {
    const [xx, yy, zz] = curve(u, 1);
    return [
      xx * 0.991,
      yy - 0.23 * v,
      zz - 0.19 * v + 0.068 * Math.sin(v * Math.PI),
    ];
  });
  grid(shell, paint("#dcb79d", "petal-stone", 2), 7, 34, (u, v) => {
    const a = curve(u, 1);
    return [
      a[0] * 0.986,
      0.048 + v * Math.max(0.01, a[1] - 0.25),
      a[2] - 0.213,
    ];
  });
  for (const edge of [0, 1]) {
    grid(shell, marble(), 20, 3, (u, v) => {
      const p = curve(edge, v);
      return [
        p[0] + (edge ? -0.18 : 0.18) * u,
        p[1] - 0.23 * Math.sin((u * Math.PI) / 2),
        p[2],
      ];
    });
    const outline = [];
    for (let j = 0; j <= 19; j++) outline.push(curve(edge, j / 19));
    wire(shell, edge ? P.ivory : marble(), outline, 0.065);
  }
  // The oculus follows the pavilion's taper, set back within the overhanging eave.
  const window = part(shell, skew * 0.62, 0.19, length * 0.52 - 0.21);
  window.rotation.z = tilt * 0.102;
  leadedLight(window, 0, 0.019, 0.035, w * 0.63, height * 0.53, true);
}
function pathBetween(bounds, t) {
  const [x0, y0, z0] = bounds[0],
    [x1, y1, z1] = bounds[1],
    [x2, y2, z2] = bounds[2],
    [x3, y3, z3] = bounds[3],
    s = 1 - t;
  return [
    s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3,
    s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3,
    s * s * s * z0 + 3 * s * s * t * z1 + 3 * s * t * t * z2 + t * t * t * z3,
  ];
}
function promenade(g, curve, width, solid = true) {
  function railpoint(t, offset, lift = 0) {
    const p = curve(t),
      a = curve(Math.max(0, t - 0.002)),
      b = curve(Math.min(1, t + 0.002)),
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      d = Math.hypot(dx, dz);
    return [p[0] - (dz / d) * offset, p[1] + lift, p[2] + (dx / d) * offset];
  }
  grid(g, paint("#d9bda2", "terrace-pavers", 4), 58, 3, (u, v) =>
    railpoint(v, (u - 0.5) * width),
  );
  for (const side of [-1, 1]) {
    grid(g, marble(), 58, 3, (u, v) => {
      const p = railpoint(v, side * width * 0.5);
      return [
        p[0],
        p[1] - (solid ? Math.max(0.15, p[1] - 0.1) : 0.24) * u,
        p[2],
      ];
    });
    const edge = [],
      top = [],
      mid = [];
    for (let i = 0; i <= 54; i++) {
      const t = i / 54;
      edge.push(railpoint(t, side * width * 0.5, 0.03));
      top.push(railpoint(t, side * width * 0.5, 0.45));
      mid.push(railpoint(t, side * width * 0.5, 0.24));
      if (i % 2 === 0) {
        const a = railpoint(t, side * width * 0.5, 0.04);
        stick(
          g,
          i % 6 === 0 ? P.jade : P.brassDark,
          a,
          railpoint(t, side * width * 0.5, 0.44),
          i % 6 === 0 ? 0.044 : 0.025,
        );
      }
    }
    wire(g, P.aqua, edge, 0.061);
    wire(g, P.jade, top, 0.037);
    wire(g, P.brassDark, mid, 0.019);
  }
}
function carpetRose(g, x, y, z, r, m) {
  const rosette = part(g, x, y, z);
  for (let k = 0; k < 5; k++) {
    const a = (k * TAU) / 5;
    const petal = oval(
      rosette,
      m,
      0.58 * r * Math.sin(a),
      0.58 * r * Math.cos(a),
      0,
      0.24 * r,
      0.45 * r,
      0.13 * r,
    );
    petal.rotation.z = -a;
  }
  oval(rosette, P.brass, 0, 0, 0.046 * r, 0.25 * r, 0.25 * r, 0.18 * r);
}
function foyerGarden(g, x, z, flip) {
  const bed = part(g, x, 0, z, flip * 0.32);
  const body = turned(
    bed,
    apricot(),
    0,
    0.12,
    0,
    [
      [0.58, 0],
      [0.66, 0.06],
      [0.75, 0.38],
      [0.78, 0.44],
      [0.75, 0.49],
    ],
    28,
  );
  body.scale.z = 0.76;
  const rim = turned(
    bed,
    P.aqua,
    0,
    0.57,
    0,
    [
      [0.75, 0],
      [0.8, 0.04],
      [0.79, 0.095],
      [0.73, 0.115],
    ],
    28,
  );
  rim.scale.z = 0.76;
  for (let j = 0; j < 13; j++) {
    const a = j * 2.399,
      rad = 0.11 + 0.1 * (j % 5),
      x = Math.sin(a) * rad,
      z = Math.cos(a) * rad * 0.7;
    for (let k = 0; k < 3; k++) {
      const b = a + (k * TAU) / 3,
        leaf = oval(
          bed,
          paint(["#7d945a", "#99a16c", "#668158"][j % 3]),
          x + 0.087 * Math.sin(b),
          0.76 + 0.04 * (j % 2),
          z + 0.087 * Math.cos(b),
          0.066,
          0.175,
          0.052,
        );
      leaf.rotation.z = -0.86 * Math.sin(b);
      leaf.rotation.x = 0.86 * Math.cos(b);
    }
    if (j % 3 === 0) {
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5;
        oval(
          bed,
          paint(j % 2 ? "#e4b9a6" : "#e8d6b7"),
          x + 0.048 * Math.sin(a),
          0.938,
          z + 0.048 * Math.cos(a),
          0.044,
          0.027,
          0.042,
        );
      }
    }
  }
}

function vestibule(g) {
  const vestib = part(g, 0, 0, 0);
  // Four nested, independently curved soffits leave the heart-shaped passage completely open.
  function outline(r, height) {
    const local = [
      [-0.74, 0],
      [-0.86, 0.24],
      [-1, 0.6],
      [-0.94, 0.86],
      [-0.65, 1],
      [-0.38, 0.97],
      [0, 0.77],
      [0.38, 0.97],
      [0.65, 1],
      [0.94, 0.86],
      [1, 0.6],
      [0.86, 0.24],
      [0.74, 0],
    ];
    return new T.CatmullRomCurve3(
      local.map(([xx, yy]) => pt(xx * r, height * yy, 0)),
      false,
    );
  }
  const layers = [
    [3.29, 4.96, 7.55],
    [2.88, 4.49, 7.8],
    [2.67, 4.26, 7.81],
    [2.05, 3.43, 7.9],
    [1.62, 2.88, 7.86],
    [1.48, 2.71, 7.61],
  ];
  const shades = [
    marble(),
    P.deep,
    paint("#e3b78e", "petal-stone", 2),
    paint("#ffdfd5", "entry-fresco"),
    P.aqua,
  ];
  // The original rose-painted band is parameterized between the two moldings; the portal stays hollow.
  const frescoEdges = [
    [
      [198, 420],
      [183, 370],
      [146, 317],
      [132, 271],
      [135, 224],
      [151, 196],
      [181, 182],
      [214, 184],
      [246, 202],
      [283, 237],
      [303, 235],
      [345, 213],
      [389, 209],
      [432, 216],
      [470, 245],
      [485, 279],
      [483, 319],
      [469, 351],
      [432, 394],
      [413, 424],
      [408, 452],
    ],
    [
      [219, 419],
      [220, 382],
      [197, 340],
      [187, 298],
      [192, 275],
      [207, 259],
      [231, 252],
      [257, 257],
      [279, 273],
      [297, 292],
      [319, 271],
      [355, 264],
      [382, 271],
      [400, 291],
      [413, 318],
      [414, 343],
      [407, 367],
      [393, 392],
      [384, 420],
      [383, 452],
    ],
  ].map(
    (ps) =>
      new T.CatmullRomCurve3(ps.map(([x, y]) => pt(x / 615, 1 - y / 474, 0))),
  );
  const frescoUv = (u, v) => {
    const q = frescoEdges[0]
      .getPointAt(u)
      .lerp(frescoEdges[1].getPointAt(u), v);
    return [q.x, q.y];
  };
  for (let i = 0; i < layers.length - 1; i++) {
    const [ra, ha, za] = layers[i],
      [rb, hb, zb] = layers[i + 1],
      a = outline(ra, ha),
      b = outline(rb, hb);
    grid(
      vestib,
      shades[i],
      4,
      64,
      (u, v) => {
        const p = a.getPointAt(u).lerp(b.getPointAt(u), v);
        return [
          p.x,
          p.y + 0.19,
          T.MathUtils.lerp(za, zb, v) -
            0.12 * (p.x / ra) ** 2 +
            0.07 * Math.sin(v * Math.PI),
        ];
      },
      i === 3 ? frescoUv : undefined,
    );
  }
  const inside = outline(1.48, 2.71);
  grid(vestib, paint("#dfb892", "petal-stone", 3), 8, 56, (u, v) => {
    const p = inside.getPointAt(u);
    return [p.x * (1 + 0.23 * v), 0.19 + p.y * (1 + 0.19 * v), 7.61 - v * 4.15];
  });
  // The opened vestibule doors are visible inside the near arch from the elevated path.
  // Their stained glass and the inlaid floor reveal the scale and depth of the passage.
  const doorLight = glazing("#ffc877", 2.65);
  for(const side of [-1,1]) {
    const leaf = part(vestib, side*1.28, .2, 7.36, side*1.02);
    const width=.91, panel=part(leaf, -side*width*.5, 0, 0);
    const frame=arch(width,2.23), glass=arch(.69,1.74);
    plate(panel,P.jade,frame,.085,0,0,-.045,.027);
    plate(panel,doorLight,glass,.018,0,.34,.053,.012);
    trim(panel,P.brass,glass,0,.34,.098,.026);
    stick(panel,P.brass,[0,.36,.096],[0,2.0,.096],.018);
    for(const yy of [.91,1.57]) stick(panel,P.brass,[-.34,yy,.096],[.34,yy,.096],.018);
    oval(panel,P.brass,-side*.33,1.0,.117,.048,.072,.051);
  }
  const runner = paint("#ae7765","terrace-pavers",3);
  grid(vestib,runner,20,8,(u,v)=>[(u-.5)*1.64,.214,3.28+v*4.7]);
  for(const side of [-1,1]) {
    grid(vestib,P.brass,2,2,(u,v)=>[side*(.77+.018*u),.219,3.29+v*4.68]);
  }
  for(let j=0;j<5;j++) {
    const zz=3.7+.82*j;
    for(const side of [-1,1]) {
      wire(vestib,P.ivory,[[0,.223,zz-.18],[side*.20,.223,zz],[0,.223,zz+.18]],.013);
    }
  }
  // A vaulted nave continues behind the reveal to carry the warm light into the opening.
  block(
    vestib,
    paint("#cfb394", "terrace-pavers", 2),
    0,
    0.13,
    5.18,
    4.2,
    0.12,
    5.76,
    0.04,
  );
  // The view from the threshold continues into a furnished, enclosed entrance hall.
  const hall = part(vestib, 0, 0.18, 0),
    stone = paint("#dfbf9b", "petal-stone", 2);
  block(hall, stone, 0, 0.025, 1.87, 5.42, 0.12, 4.6, 0.025);
  block(hall, stone, 0, 1.71, -0.3, 5.45, 3.44, 0.26, 0.055);
  block(hall, stone, 0, 3.46, 1.88, 5.45, 0.17, 4.58, 0.055);
  for (const side of [-1, 1]) {
    block(hall, stone, side * 2.65, 1.66, 1.85, 0.25, 3.41, 4.55, 0.065);
    for (let j = 0; j < 4; j++) {
      const zz = 0.17 + 0.89 * j;
      turned(
        hall,
        P.ivory,
        side * 2.29,
        0.08,
        zz,
        [
          [0.21, 0],
          [0.21, 0.11],
          [0.15, 0.25],
          [0.115, 2.48],
          [0.178, 2.62],
          [0.204, 2.73],
        ],
        18,
      );
      oval(
        hall,
        glazing("#ffd289", 2.2),
        side * 2.18,
        2.04,
        zz,
        0.077,
        0.135,
        0.074,
      );
    }
    const back = part(hall, side * 1.71, 0.16, -0.12);
    leadedLight(back, 0, 0, 0, 0.85, 1.65);
    block(hall, P.aqua, side * 1.72, 0.37, 0.76, 1.17, 0.58, 0.58, 0.092);
    block(hall, P.ivory, side * 1.72, 0.72, 0.76, 1.32, 0.12, 0.71, 0.048);
  }
  const table = turned(
    hall,
    P.aqua,
    0,
    0.09,
    0.33,
    [
      [0.68, 0],
      [0.68, 0.13],
      [0.56, 0.22],
      [0.55, 0.44],
      [0.66, 0.48],
    ],
    32,
  );
  table.scale.z = 0.72;
  sculpture(hall, 0, 0.62, 0.29, 0.61, "listener");
  const crest = heart(1.44, 1.37);
  plate(hall, glazing("#f8cd81", 1.8), crest, 0.04, 0, 1.55, -0.12);
  trim(hall, P.brass, crest, 0, 1.55, -0.047, 0.064);
  for (const side of [-1, 1]) {
    for (const [xx, yy, rr] of [
      [1.95, 2.49, 0.094],
      [2.13, 2.07, 0.082],
      [1.88, 3.61, 0.104],
      [0.81, 3.63, 0.092],
      [2.22, 1.53, 0.07],
    ])
      carpetRose(vestib, side * xx, yy, 7.891, rr, P.brass);
    foyerGarden(vestib, side * 2.73, 7.71, side);
    for (let j = 0; j < 4; j++) {
      const z = 7.49 - 0.96 * j;
      turned(
        vestib,
        P.ivory,
        side * (1.5 + 0.05 * j),
        0.19,
        z,
        [
          [0.15, 0],
          [0.176, 0.09],
          [0.11, 0.19],
          [0.1, 1.64],
          [0.148, 1.8],
          [0.19, 1.94],
        ],
        16,
      );
    }
    plate(
      vestib,
      glazing(),
      heart(0.39, 0.41),
      0.051,
      side * 1.43,
      2.91,
      7.93,
      0.042,
    );
    trim(vestib, P.brass, heart(0.39, 0.41), side * 1.43, 2.91, 8.0, 0.032);
  }
  for (let j = 0; j < 3; j++) {
    const zz = 6.78 - 0.91 * j;
    const archline = [];
    for (let k = 0; k <= 24; k++) {
      const a = (k * Math.PI) / 24;
      archline.push([1.64 * Math.cos(a), 1.4 + 0.67 * Math.sin(a), zz]);
    }
    wire(vestib, P.brass, archline, 0.046);
    for (const sign of [-1, 1])
      oval(
        vestib,
        glazing("#ffda88", 2.2),
        sign * 1.46,
        1.68,
        zz,
        0.064,
        0.138,
        0.06,
      );
  }
  // A smooth central petal dives from the crown of the rotunda to each of the entry jambs.
  const large = outline(3.29, 4.96);
  grid(vestib, marble(), 30, 65, (u, v) => {
    const p = large.getPointAt(u),
      edge = Math.abs(u - 0.5) * 2;
    const xx = p.x * (1 - v * 0.13),
      yy =
        0.19 +
        p.y * (1 - v) +
        (6.02 - 0.42 * edge) * v +
        0.47 * Math.sin(v * Math.PI);
    return [xx, yy, 7.55 - 5.96 * v - 0.12 * (p.x / 3.29) ** 2];
  });
}
export function makeMuseum() {
  const g = new T.Group();
  // The central passage divides the foundation into two arcs, and the galleries step back above them.
  footprint(g, 11.64, 6.86, 0.21, 2.18, false);
  footprint(g, 9.72, 5.82, 2.43, 1.7, true);
  for (const side of [-1, 1]) {
    promenade(
      g,
      (t) => {
        const a = side * (0.287 + t * 2.71),
          p = bayShape(10.79, 6.44, a);
        return [p[0], 2.43, p[1]];
      },
      1.37,
      false,
    );
  }
  const lobes = [
    {
      x: -4.56,
      z: 0.48,
      turn: -0.25,
      w: 6.15,
      length: 8.5,
      height: 2.62,
      tilt: -0.45,
      skew: -0.3,
    },
    {
      x: 4.72,
      z: 0.42,
      turn: 0.29,
      w: 6.7,
      length: 8.28,
      height: 2.72,
      tilt: 0.62,
      skew: 0.43,
    },
    {
      x: -7.3,
      z: -1.96,
      turn: -1.04,
      w: 5.7,
      length: 7.52,
      height: 2.2,
      tilt: 0.21,
      skew: -0.44,
    },
    {
      x: 7.57,
      z: -1.56,
      turn: 1.08,
      w: 5.31,
      length: 7.7,
      height: 2.3,
      tilt: -0.19,
      skew: 0.26,
    },
    {
      x: -5.02,
      z: -3.4,
      turn: -2.18,
      w: 5.6,
      length: 7.22,
      height: 2.72,
      tilt: -0.43,
      skew: 0.45,
    },
    {
      x: 5.47,
      z: -3.83,
      turn: 2.28,
      w: 6.2,
      length: 6.91,
      height: 2.5,
      tilt: 0.06,
      skew: -0.27,
    },
    {
      x: 0.08,
      z: -3.9,
      turn: 3.09,
      w: 6.2,
      length: 6.42,
      height: 2.91,
      tilt: -0.18,
      skew: 0.14,
    },
  ];
  for (const lobe of lobes) pavilion(g, lobe);
  grid(g, marble(), 20, 90, (u, v) => {
    const a = u * TAU,
      r = v * (6.38 + 0.33 * Math.sin(a * 5 + 0.2));
    return [
      r * Math.sin(a),
      6.22 - 0.81 * v * v + 0.12 * Math.sin(a * 4 + 0.3) * v ** 1.4,
      -1.14 + r * 0.74 * Math.cos(a),
    ];
  });
  vestibule(g);
  for (const [x, z, y, size, kind] of [
    [-4.33, 0.38, 6.23, 1.32, "listener"],
    [4.46, 0.4, 6.25, 1.31, "curler"],
    [0.03, -2.27, 6.3, 1.45, "giraffe"],
  ]) {
    const plinth = turned(
      g,
      P.aqua,
      x,
      y - 0.09,
      z,
      [
        [0.95, -0.33],
        [1.11, 0],
        [1.35, 0.07],
        [1.39, 0.14],
        [1.32, 0.2],
      ],
      44,
    );
    plinth.scale.z = 0.84;
    oval(g, paint("#89985d"), x, y + 0.12, z, 1.25, 0.103, 1.03);
    for (let j = 0; j < 26; j++) {
      const a = (j * TAU) / 26;
      oval(
        g,
        paint(j % 4 ? "#97a170" : "#d5a5a2"),
        x + 1.12 * Math.cos(a),
        y + 0.17,
        z + 0.91 * Math.sin(a),
        0.109,
        0.1,
        0.111,
      );
    }
    sculpture(g, x, y + 0.2, z, size, kind);
  }
  // Sweeping ramps start beside the forecourt and curl back to the raised ambulatory.
  for (const s of [-1, 1]) {
    const nodes =
      s === 1
        ? [
            [3.2, 0.22, 10.2],
            [10.7, 0.65, 10.58],
            [11.49, 1.62, 6.0],
            [7.72, 2.44, 4.98],
          ]
        : [
            [-3.07, 0.22, 9.01],
            [-8.68, 0.77, 10.46],
            [-11.66, 1.8, 7.13],
            [-8.61, 2.44, 4.15],
          ];
    promenade(g, (t) => pathBetween(nodes, t), 1.23);
  }
  for (let j = 0; j < 4; j++)
    block(
      g,
      paint(j % 2 ? "#d6b89a" : "#e1c5aa", "terrace-pavers", 2),
      0,
      0.035 + 0.038 * j,
      8.66 - j * 0.35,
      4.91 - j * 0.27,
      0.08 + 0.05 * j,
      0.69,
      0.048,
    );
  const museum = bake(g);
  museum.userData.setLightLevel = setLibraryLight;
  return museum;
}
