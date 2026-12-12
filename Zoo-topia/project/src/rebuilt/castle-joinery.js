import {
  T,
  texture,
  TAU,
  part,
  add,
  paint,
  palette as P,
  glazing,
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

let dialPaint, doorWood, firedClay;
function paintedSurface(draw, width = 256, height = 256) {
  const cv = document.createElement("canvas");
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext("2d"),
    image = ctx.createImageData(width, height);
  let seed = 4211391;
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  draw(ctx, image, noise, width, height);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
export function shingleFinish() {
  if (firedClay) return firedClay;
  const tx = paintedSurface(
    (ctx, image, noise, w, h) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = x / (w - 1),
            v = y / (h - 1),
            soft = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
          const salt = (noise() - 0.5) * 13,
            runnel = Math.sin(x * 0.142 + Math.sin(y * 0.047)) * 0.9;
          const value =
              214 +
              soft * 17 +
              salt +
              runnel +
              3 * Math.cos(x * 0.034 - y * 0.019),
            i = (y * w + x) * 4;
          image.data[i] = value;
          image.data[i + 1] = value + 1;
          image.data[i + 2] = value;
          image.data[i + 3] = 255;
        }
      ctx.putImageData(image, 0, 0);
      for (let k = 0; k < 33; k++) {
        const x = noise() * w,
          y = noise() * h;
        ctx.strokeStyle = "rgba(255,255,240,.075)";
        ctx.lineWidth = 0.5 + noise();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 2, y + 4, x - 0.6, y + 7 + noise() * 10);
        ctx.stroke();
      }
    },
    128,
    160,
  );
  firedClay = new T.MeshPhysicalMaterial({
    clearcoat:.34,clearcoatRoughness:.45,
    map: tx,
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.075,
    side: T.DoubleSide,
    bumpMap: tx,
    bumpScale: 0.014,
  });
  return firedClay;
}
function greenWood() {
  if (doorWood) return doorWood;
  const tex = paintedSurface(
    (ctx, image, noise, w, h) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = x / w,
            v = y / h,
            wave =
              Math.sin(x * 0.31 + Math.sin(y * 0.026) * 0.7) +
              Math.sin(x * 0.079 + v * 3) * 0.57;
          const grain = (noise() - 0.5) * 11 + wave * 4,
            patina = 3.5 * Math.sin(u * 12 + v * 13);
          const i = (y * w + x) * 4;
          image.data[i] = 49 + grain + patina;
          image.data[i + 1] = 92 + grain + patina;
          image.data[i + 2] = 80 + grain * 0.87;
          image.data[i + 3] = 255;
        }
      ctx.putImageData(image, 0, 0);
    },
    128,
    256,
  );
  doorWood = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    bumpMap: tex,
    bumpScale: 0.012,
  });
  doorWood.userData.fittedUV = true;
  return doorWood;
}
export function clockEnamel() {
  if (dialPaint) return dialPaint;
  const map = paintedSurface((ctx, image, noise, w, h) => {
    const cx = w / 2,
      cy = h / 2,
      grad = ctx.createRadialGradient(cx - 30, cy - 30, 9, cx, cy, w / 2);
    grad.addColorStop(0, "#efd1bf");
    grad.addColorStop(0.72, "#e4b5a1");
    grad.addColorStop(0.89, "#d9a491");
    grad.addColorStop(1, "#b98e7b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let j = 0; j < 2600; j++) {
      ctx.fillStyle = j % 2 ? "rgba(255,239,201,.16)" : "rgba(102,71,53,.08)";
      ctx.fillRect(noise() * w, noise() * h, 0.6 + noise(), 0.5 + noise());
    }
    for (const [r, weight, c] of [
      [0.46, 2.8, "#b69770"],
      [0.44, 1.6, "#f3deab"],
      [0.355, 1.4, "#c4a484"],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = weight;
      ctx.beginPath();
      ctx.arc(cx, cy, w * r, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
      const a = (i * TAU) / 60;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 5 ? "#90765c" : "#7a624e";
      if (i % 5 === 0) {
        ctx.beginPath();
        ctx.moveTo(0, -w * 0.426);
        ctx.lineTo(w * 0.011, -w * 0.405);
        ctx.lineTo(0, -w * 0.38);
        ctx.lineTo(-w * 0.011, -w * 0.405);
        ctx.closePath();
        ctx.fill();
      } else ctx.fillRect(-0.7, -w * 0.415, 1.45, w * 0.015);
      ctx.restore();
    }
  });
  dialPaint = new T.MeshStandardMaterial({
    map,
    roughness: 0.43,
    metalness: 0.13,
  });
  return dialPaint;
}
export function addHole(shape, outline, x, y) {
  const hole = new T.Path(),
    points = outline.getPoints(32);
  points.forEach((p, i) =>
    i ? hole.lineTo(x + p.x, y + p.y) : hole.moveTo(x + p.x, y + p.y),
  );
  hole.closePath();
  shape.holes.push(hole);
}
export function squareWindowShape(w, h) {
  return path2([
    [-w * 0.54, -0.025],
    [w * 0.47, 0.035],
    [w * 0.52, h + 0.13],
    [-w * 0.44, h - 0.07],
  ]);
}
const casementGlass = new Map();
function amberGlass(isHeart) {
  if (!casementGlass.has(isHeart)) {
    const base = glazing("#ffd58d", 1.65).clone(),
      albedo = texture(isHeart ? "amber-heart-light" : "amber-square-light");
    base.map = base.emissiveMap = albedo;
    base.color.set("#fff3d7");
    base.emissive.set("#ffcb78");
    base.emissiveIntensity = 0.12;
    casementGlass.set(isHeart, base);
  }
  return casementGlass.get(isHeart);
}
export function deepCasement(g, x, y, z, w, h, isHeart) {
  const s = isHeart ? heart(w, h) : squareWindowShape(w, h);
  // The reveal is flared towards the garden. At an oblique angle, its inner wall stays visible.
  const ring = s.getSpacedPoints(isHeart ? 56 : 48),
    centerY = h * 0.5;
  const pts = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    pts.push([p.x, p.y]);
  }
  grid(g, paint("#9f7e65", "petal-stone", 1.4), 3, pts.length - 1, (u, v) => {
    const p = pts[Math.round(u * (pts.length - 1))],
      fac = 1 - 0.095 * v;
    return [
      x + p[0] * fac,
      y + centerY + (p[1] - centerY) * fac,
      z - 0.245 * v,
    ];
  });
  const sash = part(g, x, y + centerY * 0.095, z - 0.239);
  sash.scale.set(0.905, 0.905, 1);
  plate(sash, amberGlass(isHeart), s, 0.019, 0, 0, 0, 0.007);
  trim(sash, P.brassDark, s, 0, 0, 0.027, 0.041);
  if (isHeart) {
    trim(g, paint("#507e82", "ceramic-grain", 2), s, x, y, z + 0.02, 0.112);
    trim(g, paint("#699599", "ceramic-grain", 2), s, x, y, z + 0.065, 0.067);
    const inner = part(g, x, y + centerY * 0.055, z + 0.077);
    inner.scale.set(0.945, 0.945, 1);
    trim(inner, P.brass, s, 0, 0, 0, 0.021);
    stick(sash, P.deep, [0, 0.067, 0.056], [0, h * 0.787, 0.056], 0.047);
    wire(
      sash,
      P.deep,
      [
        [-w * 0.417, h * 0.53, 0.054],
        [0, h * 0.55, 0.054],
        [w * 0.417, h * 0.53, 0.054],
      ],
      0.05,
    );
  } else {
    const corners = [
      [-w * 0.54, -0.025],
      [w * 0.47, 0.035],
      [w * 0.52, h + 0.13],
      [-w * 0.44, h - 0.07],
    ];
    const enamel = paint("#729b9b", "ceramic-grain", 2);
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = corners[i],
        [bx, by] = corners[(i + 1) % 4];
      stick(
        g,
        enamel,
        [x + ax, y + ay, z + 0.07],
        [x + bx, y + by, z + 0.07],
        0.101,
        0.097,
        15,
      );
      oval(g, P.jade, x + ax, y + ay, z + 0.07, 0.119, 0.13, 0.13);
      oval(g, P.brass, x + ax, y + ay, z + 0.169, 0.034, 0.037, 0.021);
    }
    stick(
      sash,
      P.aqua,
      [-0.05, 0.02, 0.054],
      [0.07, h - 0.01, 0.054],
      0.064,
      0.055,
    );
    stick(
      sash,
      P.aqua,
      [-w * 0.49, h * 0.49, 0.054],
      [w * 0.49, h * 0.55, 0.054],
      0.065,
      0.056,
    );
  }
}
function makeDoorLeaf(side, w, h) {
  const root = new T.Group(),
    r = w * 0.5,
    gap = 0.012;
  const hinge = side * r,
    cyl = h - r;
  const localX = (wx) => wx - hinge;
  function top(wx) {
    return cyl + Math.sqrt(Math.max(0, r * r - wx * wx));
  }
  const samples = Array.from(
    { length: 20 },
    (_, k) => side * (gap + ((r - 0.018 - gap) * k) / 19),
  );
  const sh = new T.Shape();
  sh.moveTo(localX(samples[0]), 0.014);
  sh.lineTo(localX(samples.at(-1)), 0.014);
  for (let i = samples.length - 1; i >= 0; i--) {
    const xx = samples[i];
    sh.lineTo(localX(xx), top(xx) - 0.021);
  }
  sh.closePath();
  plate(root, greenWood(), sh, 0.107, 0, 0, -0.042, 0.013);
  for (let j = 1; j <= 4; j++) {
    const wx = (side * j * r) / 5;
    stick(
      root,
      paint("#274f49"),
      [localX(wx), 0.069, 0.071],
      [localX(wx), top(wx) - 0.08, 0.071],
      0.011,
      0.01,
      6,
    );
  }
  const stile = localX(side * 0.047);
  stick(
    root,
    P.deep,
    [stile, 0.045, 0.081],
    [stile, top(side * 0.047) - 0.065, 0.081],
    0.03,
  );
  for (const yy of [0.27, h * 0.64]) {
    const a = localX(side * (r - 0.023)),
      end = localX(side * r * 0.42),
      m = paint("#92784a", null, 1, 0.38);
    const strap = path2([
      [a, yy - 0.044],
      [end, yy - 0.03],
      [end - side * 0.048, yy],
      [end, yy + 0.03],
      [a, yy + 0.044],
    ]);
    plate(root, m, strap, 0.027, 0, 0, 0.081, 0.009);
    for (const f of [0.25, 0.75])
      oval(
        root,
        P.brass,
        T.MathUtils.lerp(a, end, f),
        yy,
        0.12,
        0.017,
        0.017,
        0.011,
      );
    turned(
      root,
      P.brassDark,
      side * 0.015,
      yy - 0.079,
      0.073,
      [
        [0.04, 0],
        [0.042, 0.032],
        [0.034, 0.136],
        [0.041, 0.16],
      ],
      12,
    );
  }
  const wx = localX(side * 0.15);
  oval(root, P.brassDark, wx, h * 0.382, 0.091, 0.09, 0.115, 0.027);
  oval(root, P.brass, wx, h * 0.39, 0.134, 0.066, 0.068, 0.054);
  return bake(root);
}
export function prepareFrontPorch(g) {
  const x = 2.33,
    w = 1.6,
    h = 1.69,
    z = 3.71,
    r = w / 2,
    cy = h - r;
  const post = part(g, x, 0.025, z);
  // A deep stone intrados spans both leaves and frames the lit hall when they turn inward.
  const a = arch(w, h),
    s = a.getSpacedPoints(48);
  grid(post, paint("#a38c71", "petal-stone", 1.7), 3, s.length - 1, (u, v) => {
    const q = s[Math.round(u * (s.length - 1))];
    return [q.x, q.y, -0.33 * v];
  });
  const outerX = 1.42,
    outerY = 1.22;
  const shape = (rx, ry, a) => [rx * Math.cos(a), ry * Math.sin(a)];
  for (let j = 0; j < 17; j++) {
    const a = (j * Math.PI) / 17 + 0.005,
      b = ((j + 1) * Math.PI) / 17 - 0.005;
    const outline = [];
    for (let k = 0; k <= 4; k++)
      outline.push(shape(r, r, a + ((b - a) * k) / 4));
    for (let k = 4; k >= 0; k--)
      outline.push(shape(outerX, outerY, a + ((b - a) * k) / 4));
    plate(
      post,
      paint(
        ["#c9b195", "#bca58b", "#d5bfa3", "#c4aa8d"][j % 4],
        "petal-stone",
        2,
      ),
      path2(outline),
      0.31,
      0,
      cy,
      -0.19,
      0.013,
    );
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const u = j / 5,
        v = (j + 1) / 5,
        x0 = outerX + 0.1 * (1 - u),
        x1 = outerX + 0.1 * (1 - v);
      const s = path2([
        [side * r, cy * u + 0.007],
        [side * x0, cy * u + 0.007],
        [side * x1, cy * v - 0.006],
        [side * r, cy * v - 0.006],
      ]);
      plate(
        post,
        paint(j % 2 ? "#c7af95" : "#bfa689", "petal-stone", 2),
        s,
        0.31,
        0,
        0,
        -0.19,
        0.015,
      );
    }
  const outline = [
    [-outerX - 0.1, 0.015, 0.123],
    [-outerX, cy, 0.123],
  ];
  for (let i = 1; i < 34; i++) {
    const t = Math.PI * (1 - i / 34);
    outline.push([outerX * Math.cos(t), cy + outerY * Math.sin(t), 0.131]);
  }
  outline.push([outerX, cy, 0.123], [outerX + 0.1, 0.015, 0.123]);
  wire(post, P.aqua, outline, 0.077);
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const v = j / 4;
      oval(
        post,
        P.jade,
        side * (outerX + 0.1 * (1 - v)),
        v * cy + 0.03,
        0.132,
        0.102,
        0.076,
        0.073,
      );
    }
  // A glow and a physically enclosed vestibule remain visible through the open arch.
  block(post, P.walnut, 0, -0.051, -1.24, 2.69, 0.087, 2.42, 0.035);
  block(
    post,
    paint("#cfae92", "sitting-plaster", 2),
    0,
    1.21,
    -2.43,
    3.01,
    2.48,
    0.16,
    0.035,
  );
  block(post, P.ivory, 0, 2.36, -1.26, 3.0, 0.15, 2.39, 0.045);
  for (const side of [-1, 1]) {
    block(
      post,
      paint("#d7b391", "sitting-plaster", 2),
      side * 1.41,
      1.18,
      -1.25,
      0.16,
      2.4,
      2.35,
      0.027,
    );
    block(post, P.jade, side * 1.28, 0.09, -1.25, 0.1, 0.15, 2.35, 0.019);
    oval(
      post,
      glazing("#ffce86", 2.2),
      side * 1.24,
      1.52,
      -1.17,
      0.077,
      0.135,
      0.087,
    );
  }
  const pane = heart(0.78, 0.8);
  plate(post, glazing("#ffe3a8", 1.95), pane, 0.026, 0, 1.13, -2.31);
  trim(post, P.deep, pane, 0, 1.13, -2.25, 0.058);
  block(post, P.aqua, 0, 0.64, -2.08, 1.35, 0.095, 0.36, 0.039);
  for (let j = 0; j < 5; j++)
    block(
      post,
      paint(["#9ca67f", "#ba8586", "#c9ac88"][j % 3]),
      -0.4 + 0.1 * j,
      0.82 + 0.035 * Math.cos(j),
      -2.05,
      0.086,
      0.29 + 0.071 * Math.cos(j),
      0.2,
      0.009,
    );
  oval(post, P.ivory, 0.32, 0.79, -2.07, 0.116, 0.141, 0.101);
  for (const sign of [-1, 1])
    oval(
      post,
      P.aqua,
      0.32 + sign * 0.076,
      0.971,
      -2.064,
      0.051,
      0.088,
      0.043,
    ).rotation.z = -sign * 0.35;
  const ctr = part(post, 0, 0.014, -0.6);
  for (let i = 0; i < 8; i++)
    block(
      ctr,
      paint(i % 2 ? "#caa883" : "#bc9270"),
      0,
      0,
      -i * 0.18,
      2.19,
      0.027,
      0.174,
    );
  return { x, z: z - 0.207, y: 0.025, w, h };
}
export function attachFrontDoor(model, options) {
  const pivots = [-1, 1].map((side) => {
    const hinge = part(
      model,
      options.x + side * options.w * 0.5,
      options.y,
      options.z,
    );
    hinge.name = side < 0 ? "城堡正门·左扇" : "城堡正门·右扇";
    hinge.add(makeDoorLeaf(side, options.w, options.h));
    return hinge;
  });
  let phase = 0,
    target = 0;
  function place() {
    const a = phase * phase * (3 - 2 * phase);
    pivots[0].rotation.y = a * 1.59;
    pivots[1].rotation.y = -a * 1.59;
    model.userData.doorOpenAmount = a;
  }
  model.userData.setDoor = (open, immediate = false) => {
    target = open ? 1 : 0;
    if (immediate) {
      phase = target;
      place();
    }
  };
  model.userData.update = (dt) => {
    if (phase === target || !Number.isFinite(dt) || dt <= 0) return;
    const dx = dt / 0.85;
    phase =
      target > phase
        ? Math.min(target, phase + dx)
        : Math.max(target, phase - dx);
    place();
  };
  place();
}

export function foundationCourses(g) {
  const stones = ["#cda699", "#d4af9f", "#d7b09e", "#caa396", "#dfbbaa"].map(
    (c) => paint(c, "petal-stone", 2),
  );
  const ledge = paint("#caaf98", "petal-stone", 2),
    mortar = paint("#a18b77");
  for (const [x, z, yaw, width, split] of [
    [0, 3.66, 0, 12.04, 2.33],
    [0, -3.71, Math.PI, 12.04, 0],
    [-6.11, 0, -Math.PI / 2, 7.13, null],
    [6.11, 0, Math.PI / 2, 7.13, null],
  ]) {
    const wall = part(g, x, 0, z, yaw);
    if (z > 0) wall.scale.y = 0.52;
    const runs =
      split === null
        ? [[-width / 2, width / 2]]
        : [
            [-width / 2, split - 1.04],
            [split + 1.04, width / 2],
          ];
    for (const [left, right] of runs) {
      block(
        wall,
        mortar,
        (left + right) / 2,
        0.197,
        0.018,
        right - left,
        0.38,
        0.112,
        0.01,
      );
      for (let row = 0; row < 2; row++) {
        let xx = left,
          j = 0;
        while (xx < right - 0.016) {
          const end = Math.min(
            right,
            xx + (j === 0 && row ? 0.36 : 0.75) + 0.056 * Math.sin(j * 3 + row),
          );
          block(
            wall,
            stones[(row + j) % stones.length],
            (xx + end) / 2,
            0.095 + 0.19 * row,
            0.061,
            end - xx - 0.013,
            0.179,
            0.114,
            0.025,
          );
          xx = end;
          j++;
        }
      }
      block(
        wall,
        ledge,
        (left + right) / 2,
        0.399,
        0.046,
        right - left,
        0.069,
        0.186,
        0.021,
      );
    }
  }
}

export function shingledCone(g, x, y, z, r, h) {
  const verts = [],
    colors = [],
    uv = [],
    faces = [],
    tones = [
      "#518981",
      "#578d84",
      "#5e9289",
      "#63968c",
      "#548880",
      "#64978c",
    ].map((v) => new T.Color(v));
  const ringRadius = (q) => r * (0.05 + 0.95 * (1 - q) ** 1.25);
  const edge = [
    [0, 0.49],
    [0.47, 0.49],
    [0.49, -0.1],
    [0.43, -0.31],
    [0.23, -0.47],
    [0, -0.54],
    [-0.23, -0.47],
    [-0.43, -0.31],
    [-0.49, -0.1],
    [-0.47, 0.49],
  ];
  for (let j = 0; j < 9; j++) {
    const rows = 9,
      t = (j + 0.5) / rows;
    const n = Math.max(5, Math.round((ringRadius(t) * TAU) / (r * 0.235)));
    for (let k = 0; k < n; k++) {
      const pigment = tones[(k * 5 + j * 3 + Math.floor(k / 3)) % tones.length],
        start = verts.length / 3;
      function vertex(u, v, recess = 0) {
        const q = T.MathUtils.clamp(t + v / rows, 0, 1);
        const theta = ((k + (j % 2) / 2 + u) * TAU) / n;
        const radius =
          ringRadius(q) +
          r * (0.021 + 0.013 * (1 - 4 * u * u) + 0.015 * (0.49 - v)) -
          recess;
        verts.push(
          x + Math.sin(theta) * radius,
          y + 0.12 + q * h,
          z + Math.cos(theta) * radius,
        );
        const fade = recess ? 0.63 : 1;
        colors.push(pigment.r * fade, pigment.g * fade, pigment.b * fade);
        uv.push(0.5 + u, 0.5 + v);
      }
      vertex(0, 0);
      for (const [u, v] of edge) vertex(u, v);
      for (let i = 0; i < edge.length; i++)
        faces.push(start, start + i + 1, start + 1 + ((i + 1) % edge.length));
      for (let i = 2; i <= 8; i++) {
        vertex(...edge[i], 0.021 * r);
        if (i < 8) {
          const a = start + i + 1,
            b = start + edge.length + i - 1;
          faces.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, values, itemSize] of [
    ["position", verts, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(values, itemSize));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  add(g, geo, shingleFinish());
}
