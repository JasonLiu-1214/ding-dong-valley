import {
  T,
  TAU,
  pt,
  paint,
  glazing,
  palette as P,
  add,
  part,
  block,
  oval,
  turned,
  band,
  wire,
  stick,
  plate,
  path2,
  arch,
  heart,
  trim,
  grid,
  photo,
  bake,
} from "./landmark-craft.js";

import {
  shingleFinish,
  clockEnamel,
  addHole,
  squareWindowShape,
  deepCasement,
  prepareFrontPorch,
  attachFrontDoor,
  foundationCourses,
  shingledCone,
} from "./castle-joinery.js";
import { decorateRooftopFigure } from "./ridge-enamel.js";
const blush = () => paint("#f6bdaf", "rose-limewash", 1.5);
const tilePaint = () => paint("#447e78", "ceramic-grain", 3);
function glazedWindow(g, x, y, z, w, h, heartGlass = false) {
  const s = heartGlass
    ? heart(w, h)
    : path2([
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, h],
        [-w / 2, h],
      ]);
  plate(g, glazing(), s, 0.056, x, y, z, 0.012);
  if (heartGlass) {
    trim(g, P.deep, s, x, y, z + 0.04, 0.095);
    trim(g, P.brass, s, x, y, z + 0.132, 0.024);
  } else {
    for (const sign of [-1, 1]) {
      block(
        g,
        P.deep,
        x + (sign * w) / 2,
        y + h / 2,
        z + 0.094,
        0.125,
        h + 0.105,
        0.16,
        0.025,
      );
      block(
        g,
        P.jade,
        x,
        y + h / 2 + (sign * h) / 2,
        z + 0.081,
        w + 0.14,
        0.12,
        0.165,
        0.026,
      );
      stick(
        g,
        P.brass,
        [x + sign * (w / 2 - 0.07), y + 0.06, z + 0.133],
        [x + sign * (w / 2 - 0.07), y + h - 0.055, z + 0.133],
        0.015,
      );
    }
  }
  stick(
    g,
    P.jade,
    [x, y + 0.08, z + 0.11],
    [x, y + (heartGlass ? 0.76 : 1) * h, z + 0.11],
    0.052,
  );
  stick(
    g,
    P.jade,
    [x - w * (heartGlass ? 0.41 : 0.48), y + h * 0.54, z + 0.11],
    [x + w * (heartGlass ? 0.41 : 0.48), y + h * 0.54, z + 0.11],
    0.047,
  );
  if (!heartGlass) {
    block(g, P.aqua, x, y - 0.058, z + 0.107, w + 0.25, 0.115, 0.3, 0.048);
    for (const sx of [-1, 1])
      for (const sy of [0, 1])
        oval(
          g,
          P.brass,
          x + sx * w * 0.5,
          y + sy * h,
          z + 0.187,
          0.046,
          0.046,
          0.022,
        );
  }
}
function gableFlag(g, x, y, z) {
  const tall = x > 0 ? 1.405 : 1.091;
  const foot = x > 0 ? 0.247 : 0.151;
  turned(
    g,
    P.brass,
    x,
    y,
    z,
    [
      [0.134, 0],
      [0.124, 0.071],
      [0.083, foot],
      [0.039, foot + 0.11],
      [0.029, tall - 0.11],
      [0.071, tall - 0.056],
      [0.015, tall],
    ],
    16,
  );
  oval(g, P.brass, x, y + foot, z, 0.14, 0.145, 0.122);
  oval(g, P.brass, x, y + tall - 0.021, z, 0.067, 0.073, 0.065);
  const flag = (u, v) => [
    x + 0.045 + u * (0.81 - 0.16 * Math.sin(v * Math.PI)),
    y + tall - 0.18 - v * 0.55 - 0.08 * Math.sin(u * 4.2),
    z + 0.11 * Math.sin(u * 7.2 + v),
  ];
  grid(g, paint("#45828a", "ceramic-grain", 2), 5, 14, flag);
  wire(g, P.brass, [flag(0, 0), flag(0, 0.5), flag(0, 1)], 0.018);
}
function roof(g, a, b, c, d) {
  const corners = [a, b, c, d].map((p) => pt(...p)),
    [a0, b0, c0, d0] = corners;
  const across = b0.clone().sub(a0),
    ascend = d0.clone().sub(a0);
  const normal = across.clone().cross(ascend).normalize();
  if (normal.y < 0) normal.negate();
  function position(u, v, lift) {
    const lower = a0.clone().lerp(b0, u),
      upper = d0.clone().lerp(c0, u);
    return lower
      .lerp(upper, v)
      .addScaledVector(normal, lift - .19*Math.sin(Math.PI*v) + .07*Math.sin(Math.PI*u)*(1-v)**2);
  }
  grid(g, tilePaint(), 5, 12, (u, v) => position(u, v, 0).toArray());
  const pos = [],
    rgb = [],
    uv = [],
    tri = [];
  const n = Math.ceil(across.length() / 0.39),
    m = Math.ceil(ascend.length() / 0.36);
  const colors = [
    "#497b84",
    "#518390",
    "#447d83",
    "#497988",
    "#5d8c90",
    "#497d83",
  ].map((c) => new T.Color(c));
  const rim = [
    [-0.49, 0.62],
    [0.49, 0.62],
    [0.49, -0.19],
    [0.42, -0.39],
    [0.25, -0.51],
    [0, -0.57],
    [-0.25, -0.51],
    [-0.42, -0.39],
    [-0.49, -0.19],
  ];
  for (let row = 0; row < m; row++)
    for (let col = -1; col < n; col++) {
      const u = (col + 0.5 + (row % 2) * 0.5) / n,
        v = (row + 0.5) / m;
      if (u + 0.5 / n <= 0) continue;
      const shade =
          colors[
            (((Math.abs(col * 13 + row * 23) + col * row) % colors.length) +
              colors.length) %
              colors.length
          ],
        start = pos.length / 3;
      for (const [xx, zz] of [[0, 0], ...rim]) {
        const us = T.MathUtils.clamp(u + xx / n, 0, 1),
          vs = T.MathUtils.clamp(v + zz / m, 0, 1);
        pos.push(
          ...position(
            us,
            vs,
            0.026 + 0.035 * (0.65 - zz) + 0.021 * (1 - 4 * xx * xx),
          ).toArray(),
        );
        rgb.push(shade.r, shade.g, shade.b);
        uv.push(xx + 0.5, zz + 0.51);
      }
      for (let i = 0; i < rim.length; i++)
        tri.push(start, start + i + 1, start + 1 + ((i + 1) % rim.length));
      // Exposed ceramic nose and dark undercut of each overlapping course.
      for (let i=2;i<rim.length-1;i++){
        const first=start+i+1,second=first+1,lip=pos.length/3;
        for(const k of [first,second]){
          pos.push(pos[k*3]-normal.x*.019,pos[k*3+1]-normal.y*.019,pos[k*3+2]-normal.z*.019);
          rgb.push(shade.r*.55,shade.g*.62,shade.b*.65);
          uv.push(uv[k*2],uv[k*2+1]);
        }
        tri.push(first,lip,second,second,lip,lip+1);
      }
      const lipStart = pos.length / 3;
      for (let i = 2; i <= 8; i++) {
        const [xx, zz] = rim[i];
        const vtx = position(
          T.MathUtils.clamp(u + xx / n, 0, 1),
          T.MathUtils.clamp(v + zz / m, 0, 1),
          0.004 + 0.035 * (0.65 - zz) + 0.021 * (1 - 4 * xx * xx),
        );
        pos.push(...vtx.toArray());
        rgb.push(shade.r * 0.53, shade.g * 0.57, shade.b * 0.59);
        uv.push(xx + 0.5, 0);
        if (i !== 8) {
          const k = start + i + 1,
            l = lipStart + i - 2;
          tri.push(k, k + 1, l, k + 1, l + 1, l);
        }
      }
    }
  const geom = new T.BufferGeometry();
  for (const [key, arr, len] of [
    ["position", pos, 3],
    ["color", rgb, 3],
    ["uv", uv, 2],
  ])
    geom.setAttribute(key, new T.Float32BufferAttribute(arr, len));
  geom.setIndex(tri);
  geom.computeVertexNormals();
  add(g, geom, shingleFinish());
}
function ridge(g, a, b) {
  const aa = pt(...a),
    bb = pt(...b),
    n = Math.ceil(aa.distanceTo(bb) / 0.35);
  for (let k = 0; k < n; k++)
    stick(
      g,
      k % 3 === 0 ? P.aqua : P.jade,
      aa.clone().lerp(bb, k / n),
      aa.clone().lerp(bb, (k + 1) / n),
      0.125,
      0.15,
      14,
    );
}
function door(g, x, y, z, w, h) {
  const post = part(g, x, y, z);
  const f = arch(w, h);
  plate(post, paint("#4e7770"), f, 0.104, 0, 0, 0, 0.023);
  for (let j = -4; j <= 4; j++) {
    const dx = (j * w) / 10,
      hh = h - w / 2 + Math.sqrt((w / 2) ** 2 - dx ** 2);
    stick(post, P.deep, [dx, 0.055, 0.112], [dx, hh - 0.04, 0.112], 0.012);
  }
  const r = w / 2,
    cy = h - r;
  for (let j = 0; j < 15; j++) {
    const aa = (j * Math.PI) / 15 + 0.009,
      bb = ((j + 1) * Math.PI) / 15 - 0.009,
      rb = r + 0.185;
    const sh = new T.Shape();
    sh.moveTo(r * Math.cos(aa), r * Math.sin(aa));
    sh.absarc(0, 0, r, aa, bb);
    sh.lineTo(rb * Math.cos(bb), rb * Math.sin(bb));
    sh.absarc(0, 0, rb, bb, aa, true);
    sh.closePath();
    plate(
      post,
      paint(["#c5ad97", "#d1b79d", "#c4a68f", "#dabea6"][j % 4]),
      sh,
      0.18,
      0,
      cy,
      -0.02,
      0.011,
    );
  }
  for (const sign of [-1, 1]) {
    if (w > 1) {
      for (const yy of [0.25, h * 0.63]) {
        block(
          post,
          P.brassDark,
          sign * w * 0.355,
          yy,
          0.129,
          w * 0.19,
          0.046,
          0.048,
          0.013,
        );
        oval(post, P.brass, sign * w * 0.41, yy, 0.157, 0.021, 0.022, 0.014);
      }
    }
    for (let j = 0; j < 5; j++)
      block(
        post,
        j % 2 ? P.ivory : paint("#cdb198"),
        sign * (r + 0.093),
        ((j + 0.5) * cy) / 5,
        0.07,
        0.185,
        cy / 5 - 0.013,
        0.18,
        0.012,
      );
    oval(post, P.brass, sign * 0.135, h * 0.39, 0.19, 0.069, 0.071, 0.06);
  }
}
function rooftopFriend(g, x, y, z, blue) {
  const doll = part(g, x, y, z, blue ? -0.04 : 0.1),
    coat = paint(blue ? "#508dbe" : "#d88ca8"),
    shadow = paint(blue ? "#367a9b" : "#b7758d"),
    skin = paint("#efd3b5");
  const sz = blue ? 1.32 : 1.31;
  doll.scale.setScalar(sz);
  oval(doll, coat, 0, 0.29, 0, 0.345, 0.33, 0.24);
  for (const xx of [-0.19, 0.19])
    oval(doll, coat, xx, 0.085, 0.112, 0.166, 0.09, 0.17);
  oval(doll, shadow, 0.01, 0.94, -0.024, 0.514, 0.5, 0.345);
  oval(doll, skin, 0, 0.91, 0.147, 0.421, 0.402, 0.255);
  photo(
    doll,
    blue ? "mascot-blue" : "mascot-rose",
    0,
    0.93,
    0.211,
    0.408,
    0.366,
    0.223,
  );
  for (const sign of [-1, 1]) {
    const points = [];
    for (let j = 0; j < 30; j++) {
      const q = j / 29,
        r = 0.25 * (1 - 0.78 * q),
        a = 3.6 + q * 5.33;
      points.push([
        sign * (0.55 + r * Math.sin(a)),
        0.86 + r * Math.cos(a),
        -0.014 + 0.08 * q,
      ]);
    }
    wire(doll, coat, points, 0.097);
    oval(doll, coat, sign * 0.36, 0.35, 0.11, 0.117, 0.17, 0.139);
  }
  const curl = (points, r = 0.078) => {
    const curve = new T.CatmullRomCurve3(points.map((p) => pt(...p)));
    const pts = curve.getPoints(32),
      mesh = wire(doll, coat, pts, r, false, 12);
    const end = pts.at(-1);
    oval(doll, coat, end.x, end.y, end.z, r, r, r);
    return mesh;
  };
  if (blue) {
    curl(
      [
        [0.24, 1.27, -0.18],
        [0.56, 1.47, -0.24],
        [0.83, 1.3, -0.16],
        [0.91, 0.9, -0.04],
        [1.01, 0.54, 0.083],
        [1.17, 0.45, 0.145],
        [1.24, 0.53, 0.16],
        [1.22, 0.64, 0.16],
        [1.13, 0.66, 0.16],
        [1.09, 0.58, 0.16],
      ],
      0.16,
    );
    curl(
      [
        [-0.32, 1.23, 0.225],
        [-0.17, 1.38, 0.249],
        [0.086, 1.34, 0.277],
        [0.16, 1.28, 0.257],
      ],
      0.088,
    );
    for (let k = 0; k < 3; k++) {
      const h = 1.0 + 0.077 * k;
      wire(
        doll,
        paint("#a5c4ca"),
        [
          [0.692, h, -0.17],
          [0.737, h + 0.061, -0.095],
          [0.76, h + 0.086, -0.025],
        ],
        0.012,
      );
    }
    band(doll, P.brass, 0, 0.36, 0, 0.279, 0.026);
    stick(doll, P.brass, [-0.37, 0.33, 0.15], [-0.53, 0.74, 0.18], 0.018);
    const star = path2(
      Array.from({ length: 10 }, (_, i) => {
        const t = (i * Math.PI) / 5 + Math.PI / 2,
          r = i % 2 ? 0.032 : 0.075;
        return [r * Math.cos(t), r * Math.sin(t)];
      }),
    );
    plate(doll, P.brass, star, 0.03, -0.53, 0.77, 0.18, 0.008);
    plate(doll, P.brass, star, 0.024, 0.08, 0.34, 0.243, 0.005);
    const hat = part(doll, 0.045, 0, 0);
    hat.rotation.z = -0.105;
    turned(
      hat,
      P.ivory,
      0,
      1.31,
      -0.038,
      [
        [0.259, 0],
        [0.22, 0.13],
        [0.076, 0.71],
        [0.01, 0.882],
      ],
      24,
    );
    for (const [hy, r] of [
      [1.38, 0.224],
      [1.53, 0.152],
    ])
      band(hat, P.brass, 0, hy, -0.036, r, 0.023);
    oval(hat, P.brass, 0, 2.19, -0.035, 0.043, 0.05, 0.043);
  } else {
    curl(
      [
        [0.28, 1.12, -0.12],
        [0.52, 1.27, -0.2],
        [0.64, 1.11, -0.21],
        [0.61, 0.85, -0.056],
        [0.73, 0.8, 0.03],
        [0.77, 0.91, 0.085],
      ],
      0.148,
    );
    curl(
      [
        [-0.44, 1.03, 0.11],
        [-0.35, 1.23, 0.25],
        [-0.15, 1.2, 0.3],
        [-0.13, 1.13, 0.31],
      ],
      0.076,
    );
    plate(doll, P.ivory, heart(0.13, 0.12), 0.032, 0, 0.37, 0.235, 0.007);
    for (const [xx, yy] of [
      [-0.36, 1.22],
      [-0.13, 1.43],
      [0.17, 1.43],
      [0.37, 1.25],
    ])
      oval(doll, coat, xx, yy, -0.04, 0.174, 0.153, 0.18);
  }
  decorateRooftopFigure(doll, blue);
}
export function makeRooftopFriend(blue = true) {
  const group = new T.Group();
  rooftopFriend(group, 0, 0, 0, blue);
  return bake(group);
}
function lanternSpire(g, x, y, z, r, h) {
  turned(
    g,
    P.deep,
    x,
    y,
    z,
    [
      [r * 0.78, 0],
      [r, 0.05],
      [r * 1.02, 0.105],
      [r * 0.97, 0.14],
    ],
    32,
  );
  for (let ring = 0; ring < 8; ring++) {
    const a = ring / 8,
      b = (ring + 1) / 8,
      rad = (q) => r * (0.05 + 0.95 * (1 - q) ** 1.25);
    turned(
      g,
      ring % 3 === 0 ? P.aqua : tilePaint(),
      x,
      y,
      z,
      [
        [rad(a), h * a + 0.09],
        [rad(a) * 1.025, h * a + 0.12],
        [rad(b), h * b + 0.12],
      ],
      32,
    );
  }
  shingledCone(g, x, y, z, r, h);
  turned(
    g,
    P.brass,
    x,
    y + h + 0.08,
    z,
    [
      [0.068, 0],
      [0.078, 0.08],
      [0.031, 0.15],
      [0.001, 0.3],
    ],
    14,
  );
}
function solarTower(g) {
  const column = part(g, -6.62, 0, 1.98);
  column.rotation.z = -0.078;column.rotation.x=.10;
  turned(
    column,
    blush(),
    0,
    0,
    0,
    [
      [1.0, 0],
      [1.03, 0.25],
      [0.94, 0.68],
      [0.78, 5.21],
      [0.83, 5.34],
      [0.95, 5.56],
    ],
    50,
  );
  for (let j = 0; j < 4; j++) {
    const y = 4.6 + j * 1.63,
      r = 0.94 + j * 0.09;
    turned(
      column,
      blush(),
      0,
      y,
      0,
      [
        [r * .99, -.15],
        [r * .99, .06],
        [r * .985, .15],
        [r, 0.56],
        [r * 1.025, 0.76],
        [r * 0.95, 0.82],
      ],
      42,
    );
    turned(
      column,
      paint("#51665d"),
      0,
      y + 0.8,
      0,
      [
        [r * 0.39, 0],
        [r * 0.33, 0.54],
      ],
      28,
    );
    for (let side = 0; side < 4; side++) {
      const a = (side * TAU) / 4;
      const mark = part(
        column,
        r * 0.995 * Math.sin(a),
        y + 0.46,
        r * 0.995 * Math.cos(a),
        a,
      );
      oval(mark, P.brassDark, 0, 0, 0, 0.086, 0.085, 0.028);
      for (const k of [-1, 0, 1])
        oval(
          mark,
          P.brass,
          k * 0.084,
          0.047 - Math.abs(k) * 0.025,
          0.024,
          0.052,
          0.044,
          0.025,
        );
      oval(mark, P.brass, 0, -0.064, 0.018, 0.043, 0.056, 0.027);
    }
    band(column, P.jade, 0, y + 0.75, 0, r * 1.002, 0.079);
    band(column, P.brassDark, 0, y + 0.825, 0, r * 0.96, 0.027);
    for (let k = 0; k < 14; k++) {
      const a = (k * TAU) / 14;
      turned(
        column,
        P.aqua,
        r * 0.925 * Math.cos(a),
        y + 0.81,
        r * 0.925 * Math.sin(a),
        [
          [0.089, 0],
          [0.08, 0.058],
          [0.068, 0.12],
          [0.076, 0.20],
          [0.053, 0.28],
          [0.065, 0.36],
          [0.095, 0.44],
        ],
        10,
      );
    }
    turned(
      column,
      P.deep,
      0,
      y + 1.21,
      0,
      [
        [r * 0.82, 0],
        [r * 1.03, 0.08],
        [r * 1.03, 0.17],
        [r * 0.92, 0.24],
      ],
      38,
    );
    turned(
      column,
      blush(),
      0,
      y + 1.31,
      0,
      [
        [r * .96, 0],
        [r * 1.025, .14],
        [r * 1.066, .37],
      ],
      38,
    );
  }
  turned(
    column,
    blush(),
    0,
    10.85,
    0,
    [
      [1.27, -.18],
      [1.29, 0.12],
      [1.32, 0.52],
      [1.39, 0.76],
      [1.35, 0.86],
    ],
    48,
  );
  turned(
    column,
    P.jade,
    0,
    11.65,
    0,
    [
      [1.36, 0],
      [1.46, 0.07],
      [1.4, 0.2],
      [0.01, 0.245],
    ],
    48,
  );
  band(column, P.aqua, 0, 11.73, 0, 1.37, 0.094);
  wire(column,P.jade,[[-.83,4.61,.21],[-1.02,5.66,.26],[-1.10,7.21,.29],[-1.19,8.98,.3],[-1.27,10.73,.35],[-1.34,11.59,.37]],.068);
  for(let k=0;k<20;k++){
    const a=k*TAU/20;
    oval(column,P.brassDark,1.335*Math.sin(a),11.57,1.335*Math.cos(a),.019,.025,.019);
  }
  stick(column,P.brassDark,[-.95,11.35,.36],[-1.96,11.41,.74],.083);
  const sun = part(column, -1.98, 11.41, 0.74,-.40);
  oval(sun,P.brass,0,0,-.082,.43,.43,.22);
  oval(sun, P.brassDark, 0, 0, 0, 0.52, 0.52, 0.16);
  oval(sun, paint("#d5a451", null, 1, 0.39), 0, 0, 0.102, 0.414, 0.418, 0.252);
  photo(sun,"sun-hammered-brass",0,0,.257,.392,.392,.13);
  add(sun, new T.TorusGeometry(0.449, 0.039, 8, 46), P.brass, 0, 0, 0.122);
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16,
      rr = j % 2 ? 0.65 : 0.81;
    stick(
      sun,
      P.brass,
      [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0],
      [Math.cos(a) * rr, Math.sin(a) * rr, 0.018],
      0.115,
      0.005,
      5,
    );
  }
}
function clockTower(g) {
  const t = part(g, 7.94, 0, 1.9);
  turned(
    t,
    blush(),
    0,
    0,
    0,
    [
      [1.03, 0],
      [1.08, 0.28],
      [0.92, 0.56],
      [0.69, 6.57],
      [0.76, 6.72],
      [0.63, 8.67],
    ],
    40,
  );
  for (const [y, r] of [
    [0.25, 1.045],
    [5.58, 0.76],
    [6.66, 0.79],
    [7.58, 0.69],
  ])
    band(t, P.jade, 0, y, 0, r, 0.098);
  const face = part(t, 0, 9.22, 0.32, .30);
  face.scale.set(1.15, 1.13, 1.07);
  for (const d of [-1, 1]) {
    const clock = part(face, 0, 0, 0.25 * d, d === 1 ? 0 : Math.PI);
    oval(clock, paint("#48757a","ceramic-grain",2), 0, 0, 0, .82, .83, .16);
    oval(clock, P.ivory, 0, 0, 0.13, 0.734, 0.751, 0.144);
    add(clock, new T.TorusGeometry(0.728, 0.073, 10, 56), paint("#597e80","ceramic-grain",2), 0, 0, 0.224);
    // The reference dial is painted enamel with a raised heart-shaped escapement.
    add(clock,new T.CircleGeometry(.673,64),clockEnamel(),0,0,.251);
    photo(clock,"clock-heart-enamel",0,0,.268,.674,.670,.093);
    oval(clock,paint("#497477","ceramic-grain",2),-.028,.027,.366,.08,.084,.028);
  }
  const patina=paint("#638a8e","ceramic-grain",2);
  for(let k=0;k<14;k++){
    const a=k*TAU/14, arm=part(face,.79*Math.sin(a),.79*Math.cos(a),.02);
    arm.rotation.z=-a+.035*Math.sin(k*2.1);arm.rotation.y=.32*Math.cos(k*1.6);
    const reach=.42+.085*Math.cos(k*1.41);
    wire(arm,patina,[[-.118,0,.025],[-.144,.21,.055],[-.147,reach,.024],[.094,reach+.035,-.025],[.132,.25,-.05],[.116,0,-.035]],.071);
    oval(arm,P.brassDark,.115,.23,-.045,.031,.039,.037);
  }
  for(const side of [-1,1])
    wire(t,patina,[[side*.53,7.59,.49],[side*.58,7.99,.50],[side*.64,8.40,.49],[side*.72,8.65,.44]],.085);
  trim(t, P.jade, heart(0.65, 0.55), 0, 7.77, 0.64, 0.063);
}
function basket(g, s, cz = 5.4) {
  const cx = s < 0 ? -8.47 : 9.25,
    rear = cz < 0,
    anchor = s * (rear ? 5.84 : s < 0 ? 6.58 : 7.65),
    anchorZ = rear ? -4.45 : 3.22;
  if (rear)
    wire(
      g,
      P.jade,
      [
        [anchor, 4.64, anchorZ],
        [s * 6.05, 5.01, anchorZ - 0.22],
        [s * 6.22, 5.72, anchorZ - 0.47],
        [s * 6.57, 6.1, anchorZ - 0.62],
      ],
      0.095,
    );
  stick(g, P.deep, [anchor, 6.1, anchorZ], [cx, 6.1, cz], 0.103);
  wire(
    g,
    P.brass,
    [
      [anchor, 5.14, anchorZ],
      [anchor + s * 0.37, 5.63, (anchorZ + cz) / 2],
      [cx - s * 0.22, 6.1, cz],
    ],
    0.063,
  );
  for (const side of [-1, 1])
    oval(
      g,
      P.brass,
      anchor + s * 0.16,
      6.06,
      anchorZ + 0.097 * side,
      0.085,
      0.074,
      0.054,
    );
  add(g, new T.TorusGeometry(0.126, 0.033, 8, 20), P.brass, cx, 5.99, cz);
  for (const [dx, dz] of [
    [-0.68, 0.34],
    [0.68, 0.34],
    [0, -0.76],
  ]) {
    const a = pt(cx, 6.0, cz),
      b = pt(cx + dx, 3.3, cz + dz);
    const vertical = pt(0, 1, 0),
      align = new T.Quaternion().setFromUnitVectors(
        vertical,
        a.clone().sub(b).normalize(),
      );
    add(
      g,
      new T.TorusGeometry(0.078, 0.021, 6, 14),
      P.brassDark,
      b.x,
      b.y,
      b.z,
    );
    for (let k = 0; k < 23; k++) {
      const v = a.clone().lerp(b, k / 22),
        link = add(
          g,
          new T.TorusGeometry(0.061, 0.013, 5, 9),
          P.brass,
          v.x,
          v.y,
          v.z,
        );
      link.scale.y = 1.35;
      link.quaternion.copy(align);
      link.rotateY(k % 2 ? 1.28 : 0.17);
    }
  }
  turned(
    g,
    blush(),
    cx,
    1.0,
    cz,
    [
      [0.7, 0],
      [0.82, 0.13],
      [0.95, 0.61],
      [1.0, 1.25],
      [0.93, 1.62],
    ],
    32,
  );
  band(g, P.brassDark, cx, 1.06, cz, 0.73, 0.052);
  lanternSpire(g, cx, 2.6, cz, 1.07, 1.72);
  const front = part(g, cx, 1.12, cz + 0.89);
  door(front, 0, 0, 0, 0.37, 0.48);
  plate(front, paint("#c88487"), heart(0.34, 0.35), 0.045, 0, 0.68, 0.09);
  for (const a of [-0.69, 0.69]) {
    const b = part(
      g,
      cx + Math.sin(a) * 0.98,
      1.89,
      cz + Math.cos(a) * 0.98,
      a,
    );
    glazedWindow(b, 0, 0, 0, 0.26, 0.32);
  }
}
function roofLantern(g) {
  const map = (x, f) => [x, 8.96 - 0.73 * f, -0.41 + 0.86 * f];
  for (let i = 0; i < 9; i++) {
    const left = -5.3 + i * 1.18,
      right = left + 1.16;
    grid(
      g,
      paint(i % 2 ? "#d4aa94" : "#c99c86", "petal-stone", 3),
      3,
      4,
      (u, v) => map(left + (right - left) * u, v),
    );
    stick(g, P.jade, map(left, 0), map(left, 1), 0.052);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 5; k++) {
        const f = (j + 0.7) / 4,
          x = left + 0.17 + k * 0.19 + 0.025 * Math.sin(k + j);
        const a = map(x, f);
        oval(
          g,
          paint("#a98872"),
          a[0],
          a[1] + 0.009,
          a[2] + 0.009,
          0.015,
          0.011,
          0.016,
        );
      }
  }
  stick(g, P.jade, map(-5.32, 1), map(5.33, 1), 0.078);
  stick(g, P.aqua, map(-5.32, 0), map(5.33, 0), 0.074);
}
export function makeCastle() {
  const g = new T.Group(),
    z = 3.66,
    wallY = 4.82;
  const frontOffset = 0.997,
    core = part(g),
    front = part(g, 0, 0, frontOffset);
  core.scale.z = 9.54 / 7.52;
  const facade = new T.Shape();
  facade.moveTo(-6.11,0);facade.lineTo(6.11,0);facade.lineTo(6.11,wallY);
  // Gently flared feet and slightly hollow verges leading to the two unequal peaks.
  for(const [cx,cy,x,y] of [[4.18,7.25,2.41,10.08],[.79,7.49,-.60,wallY],[-2.00,7.36,-3.22,9.9],[-4.66,7.20,-6.11,wallY]]){
    facade.quadraticCurveTo(cx,cy,x,y);
  }
  facade.closePath();
  addHole(facade, arch(1.6, 1.69), 2.33, 0.006);
  addHole(facade, squareWindowShape(1.59, 1.4), -3.24, 6.01);
  addHole(facade, heart(1.46, 1.63), 2.35, 6.24);
  for (const x of [-2.19, 4.3]) addHole(facade, heart(1.42, 1.62), x, 1.86);
  const facadePigment = paint("#fffdf9", "wall-stucco");
  facadePigment.userData.fittedUV = true;
  facadePigment.bumpMap = facadePigment.map;
  facadePigment.bumpScale = 0.021;
  plate(core, facadePigment, facade, 0.15, 0, 0, z - 0.16, 0.013);
  foundationCourses(core);
  roofLantern(core);
  block(core, blush(), 0, 2.49, -3.59, 12.2, 4.83, 0.18, 0.08);
  for (const s of [-1, 1]) {
    block(core, blush(), s * 6.02, 2.53, 0, 0.19, 5.06, 7.18, 0.08);
    for (const zz of [-3.58, 3.56])
      turned(
        core,
        P.jade,
        s * 6.03,
        0,
        zz,
        [
          [0.106, 0],
          [0.088, 4.8],
          [0.12, 5.04],
        ],
        14,
      );
  }
  for (const sign of [-1, 1])
    turned(
      front,
      paint("#508183", "ceramic-grain", 2),
      sign * 6.03,
      0,
      3.718,
      [
        [0.12, 0],
        [0.105, 0.38],
        [0.116, 4.46],
        [0.15, 4.79],
      ],
      18,
    );
  // A continuous four-sided mansard wraps the ridge lantern. The top has depth
  // in both elevations so the side roofs retain broad courses of visible tiles.
  const eaves=[[-6.17,4.84,3.76],[6.17,4.84,3.76],[6.17,4.84,-3.76],[-6.17,4.84,-3.76]];
  const crownDeck=[[-4.93,8.64,1.89],[4.93,8.64,1.89],[4.93,8.64,-2.18],[-4.93,8.64,-2.18]];
  for(let i=0;i<4;i++){
    const n=(i+1)%4;
    roof(core,eaves[i],eaves[n],crownDeck[n],crownDeck[i]);
    ridge(core,eaves[i],crownDeck[i]);
    stick(core,P.aqua,eaves[i],eaves[n],.105);
    stick(core,P.jade,crownDeck[i],crownDeck[n],.089);
  }
  for(const topZ of [-2.18,1.89]){
    roof(core,[-4.93,8.64,topZ],[4.93,8.64,topZ],[4.93,8.88,-.44],[-4.93,8.88,-.44]);
  }
  for (const [lx, top, rx, y] of [
    [-6.13, -3.22, -0.6, 9.9],
    [-0.6, 2.41, 6.13, 10.08],
  ]) {
    for (const edge of [lx, rx]) {
      roof(
        core,
        [edge, 4.84, 3.77],
        [edge, 5.76, -0.52],
        [top, 9.05, -0.52],
        [top, y, 3.79],
      );
      wire(
        core,
        P.jade,
        [
          [edge, 4.83, 3.84],
          [(edge + top) / 2, (y + 4.84) / 2 - 0.07, 3.86],
          [top, y, 3.86],
        ],
        0.137,
      );
      wire(
        core,
        P.brass,
        [
          [edge, 5.0, 3.975],
          [(edge + top) / 2, (y + 4.84) / 2 - 0.05, 3.99],
          [top, y, 3.98],
        ],
        0.018,
      );
    }
    ridge(core, [top, y, 3.8], [top, 9.05, -0.52]);
    gableFlag(core, top, y, 3.74);
  }
  ridge(core, [-5.49, 8.82, -0.44], [5.49, 8.82, -0.44]);
  wire(
    core,
    P.aqua,
    [
      [-6.14, 4.82, 3.81],
      [-3.3, 5.0, 3.84],
      [-0.6, 4.8, 3.85],
      [2.4, 5.0, 3.85],
      [6.14, 4.83, 3.81],
    ],
    0.098,
  );
  deepCasement(front, -3.24, 6.01, 3.698, 1.59, 1.4);
  deepCasement(front, 2.35, 6.24, 3.698, 1.46, 1.63, true);
  for (const x of [-2.19, 4.3])
    deepCasement(front, x, 1.86, 3.698, 1.42, 1.62, true);
  const portal = prepareFrontPorch(front);
  portal.z += frontOffset;
  const crown = path2([
    [-0.52, 0],
    [-0.64, 1.02],
    [-0.24, 0.44],
    [0, 1.29],
    [0.23, 0.44],
    [0.61, 1.02],
    [0.51, 0],
  ]);
  plate(front, P.brass, crown, 0.13, 2.33, 2.96, 3.83, 0.036);
  for (const [a, b] of [
    [-0.64, 1.03],
    [0, 1.3],
    [0.61, 1.03],
  ])
    oval(front, P.brass, 2.33 + a, 2.96 + b, 3.93, 0.105, 0.11, 0.08);
  wire(
    front,
    P.brassDark,
    [
      [1.84, 3.035, 3.988],
      [2.33, 3.016, 4.005],
      [2.8, 3.037, 3.989],
    ],
    0.026,
  );
  for (const [xx, h] of [
    [1.75, 3.88],
    [2.33, 4.16],
    [2.91, 3.9],
  ])
    oval(
      front,
      paint("#fae4a8", null, 1, 0.4),
      xx - 0.018,
      h,
      4.015,
      0.034,
      0.04,
      0.026,
    );
  const pediment = arch(1.05, 0.91);
  plate(front, P.aqua, pediment, 0.15, 2.33, 1.99, 3.68, 0.063);
  const medallion = arch(0.7, 0.61);
  plate(
    front,
    paint("#d5ad91", "petal-stone", 2),
    medallion,
    0.046,
    2.33,
    2.14,
    3.864,
    0.022,
  );
  trim(front, P.brassDark, medallion, 2.33, 2.14, 3.919, 0.022);
  trim(front, P.jade, arch(1.13, 0.94), 2.33, 2.0, 3.86, 0.075);
  plate(front, P.brass, heart(0.31, 0.29), 0.07, 2.33, 2.24, 3.91);
  solarTower(g);
  clockTower(g);
  for(const side of [-1,1]){
    const centerX=side<0?-6.37:7.94,centerZ=1.9;
    grid(g,blush(),26,26,(u,v)=>{
      const x=side*5.98+(centerX-side*5.98)*u, shoulder=4.72+1.1*u*u;
      return [x,.06+shoulder*v,centerZ+(.92-.31*v+.12*Math.cos(u*Math.PI))];
    });
  }
  // Curved shoulders tie the cantilevered clock shaft into the east eave.
  for(const z of [1.42,2.30]){
    wire(g,P.jade,[[5.94,4.76,z],[6.50,4.81,z],[7.01,5.12,z],[7.37,5.76,z]],.12);
    wire(g,P.brass,[[6.04,4.60,z],[6.53,4.64,z],[7.05,4.97,z],[7.38,5.49,z]],.039);
  }
  for(const side of [-1,1]){
    const foot=[[-6.04,.19,4.76],[-4.4,.17,4.78],[-1.20,.18,4.80],[1.45,.19,4.78]];
    const right=[[3.22,.19,4.79],[4.72,.18,4.80],[5.80,.20,4.79],[6.03,.22,4.76]];
    const path=side<0?foot:right;wire(g,blush(),path,.078);
  }
  for (const sign of [-1, 1]) {
    basket(g, sign);
    basket(g, sign, -5.67);
    const destination = sign < 0 ? -7.74 : 8.43;
    const start = pt(sign * 6.13, 1.57, 3.11),
      end = pt(destination, 1.23, 5.03),
      direction = end.clone().sub(start);
    const azimuth = Math.atan2(direction.x, direction.z),
      distance = direction.length();
    const bridge = part(g, start.x, start.y, start.z, azimuth);
    const wallDoor = part(g, sign * 6.17, 1.6, 3.12, (sign * Math.PI) / 2);
    door(wallDoor, 0, 0, 0.028, 0.61, 0.89);
    for (let j = 0; j < 15; j++) {
      const f = j / 14,
        h = direction.y * f + 0.071 * Math.sin(Math.PI * f);
      block(
        bridge,
        P.walnut,
        0,
        h,
        distance * f,
        0.61,
        0.09,
        distance / 14 + 0.009,
        0.014,
      );
      if (j % 2 === 0)
        for (const side of [-1, 1])
          stick(
            bridge,
            P.aqua,
            [side * 0.275, h + 0.03, distance * f],
            [side * 0.275, h + 0.37, distance * f],
            0.035,
            0.027,
          );
    }
    for (const side of [-1, 1])
      wire(
        bridge,
        P.jade,
        [
          [side * 0.275, 0.39, 0],
          [side * 0.275, 0.3, distance * 0.5],
          [side * 0.275, 0.39 + direction.y, distance],
        ],
        0.041,
      );
  }
  const oriel = part(g, 6.46, 0, 1.03);
  turned(
    oriel,
    blush(),
    0,
    0,
    0,
    [
      [0.61, 0],
      [0.65, 0.2],
      [0.55, 4.52],
      [0.71, 4.67],
      [0.79, 4.79],
      [0.76, 4.9],
    ],
    36,
  );
  band(oriel, P.jade, 0, 4.74, 0, 0.77, 0.078);
  turned(
    oriel,
    paint("#7c7660", "ceramic-grain", 2),
    0,
    4.89,
    0,
    [
      [0.49, 0],
      [0.49, 1.58],
    ],
    32,
  );
  for (let j = 0; j < 10; j++) {
    const a = (j * TAU) / 10;
    turned(
      oriel,
      j % 2 ? blush() : P.aqua,
      0.66 * Math.cos(a),
      4.89,
      0.66 * Math.sin(a),
      [
        [0.065, 0],
        [0.072, 0.13],
        [0.049, 1.36],
        [0.075, 1.5],
      ],
      12,
    );
  }
  for(let j=0;j<10;j++){
    const a=(j+.5)*TAU/10;
    const dorm=part(oriel,.53*Math.cos(a),5.04,.53*Math.sin(a),Math.PI/2-a);
    const lower=arch(.257,.57), upper=arch(.235,.46);
    plate(dorm,glazing("#f8c77c",1.5),lower,.02,0,0,.006);
    trim(dorm,P.jade,lower,0,0,.035,.027);
    plate(dorm,glazing("#eab974",1.25),upper,.02,0,.69,.006);
    trim(dorm,P.jade,upper,0,.69,.035,.025);
    stick(dorm,P.brassDark,[0,.04,.044],[0,.52,.044],.012);
  }
  for (const h of [5.73, 6.42]) band(oriel, P.aqua, 0, h, 0, 0.68, 0.069);
  lanternSpire(oriel, 0, 6.48, 0, 0.76, 1.58);
  const frontTurret=oriel.clone(true);frontTurret.position.set(6.39,0,4.18);frontTurret.scale.set(.73,.96,.73);g.add(frontTurret);
  const westSpire = oriel.clone(true);westSpire.position.set(-6.40,0,-.32);g.add(westSpire);
  rooftopFriend(g, -0.36, 8.97, -0.56, true);
  rooftopFriend(g, 4.25, 8.97, -0.56, false);
  const rear = part(g, 0, 0, -4.72, Math.PI);
  door(rear, 0, 0, 0, 1.38, 1.72);
  for (const x of [-4.17, -0.11, 4.21])
    glazedWindow(rear, x, 3.1, 0.031, 0.88, 0.91);
  for (const s of [-1, 1]) {
    const side = part(g, s * 6.14, 0, 0, (s * Math.PI) / 2);
    for (const h of [1.42, 3.29]) glazedWindow(side, s*2.32, h, 0.056, 0.97, 0.95);
    const gallery = [
      pt(s * 5.98, 1.42, 0.48),
      pt(s * 4.59, 1.32, 0.72),
      pt(s * 2.35, 1.74, 0.53),
    ];
    for (let j = 0; j < 2; j++) {
      const a = gallery[j],
        b = gallery[j + 1];
      for (let k = 0; k < 9; k++) {
        const v = a.clone().lerp(b, k / 9);
        block(
          rear,
          P.walnut,
          v.x,
          v.y,
          v.z,
          Math.abs(a.x - b.x) / 9 + 0.02,
          0.135,
          0.72,
          0.025,
        );
        stick(
          rear,
          P.aqua,
          [v.x, v.y + 0.05, v.z + 0.28],
          [v.x, v.y + 0.56, v.z + 0.28],
          0.057,
          0.04,
        );
      }
      stick(
        rear,
        P.aqua,
        [a.x, a.y + 0.56, a.z + 0.28],
        [b.x, b.y + 0.56, b.z + 0.28],
        0.077,
      );
    }
    for (const v of [gallery[0], gallery[2]]) {
      stick(rear, P.aqua, [v.x, 0.05, v.z], [v.x, v.y + 0.61, v.z], 0.087);
      oval(rear, P.brass, v.x, v.y + 0.67, v.z, 0.109, 0.12, 0.11);
    }
    glazedWindow(rear, s * 3.18, 0.47, 0.03, 0.44, 0.57);
    stick(rear, P.jade, [0, 2.92, 0.09], [s * 2.34, 2.29, 0.09], 0.084);
    const dormer = part(g, s * 2.67, 7.15, -3.77, Math.PI);
    dormer.rotation.x = 0.65;
    oval(dormer, P.deep, 0, 0, 0, 0.56, 0.56, 0.13);
    oval(dormer, glazing(), 0, 0, 0.087, 0.43, 0.43, 0.09);
    add(dormer, new T.TorusGeometry(0.49, 0.082, 8, 32), P.aqua, 0, 0, 0.12);
    stick(dormer, P.jade, [-0.42, 0, 0.17], [0.42, 0, 0.17], 0.05);
    stick(dormer, P.jade, [0, -0.42, 0.17], [0, 0.42, 0.17], 0.045);
  }
  const model = bake(g);
  attachFrontDoor(model, portal);
  return model;
}
