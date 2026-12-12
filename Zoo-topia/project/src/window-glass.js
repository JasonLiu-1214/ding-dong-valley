// Intact glass scatters the captured light. A finger removes that film and
// exposes the sharp scene; breath deposits droplets back onto the same pane.
const canvas = (width, height) =>
  Object.assign(document.createElement("canvas"), { width, height });
function grain(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function ice(ctx, x, y, angle, length, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = "rgba(237,250,255,.57)";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -length);
  ctx.stroke();
  for (let j = 1; j <= 8; j++) {
    const t = j / 10,
      branch = length * (1 - t) * (0.16 + 0.16 * rng());
    for (const side of [-1, 1]) {
      const dx = side * branch,
        dz = -length * t - branch * 0.82;
      ctx.moveTo(0, -length * t);
      ctx.lineTo(dx, dz);
      for (let n = 1; n < 4; n++) {
        const u = n / 4;
        ctx.moveTo(dx * u, -length * t - branch * 0.82 * u);
        ctx.lineTo(
          dx * u + side * branch * 0.05,
          -length * t - branch * 0.82 * u - branch * 0.24 * (1 - u),
        );
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}
function condensation(photo, snow) {
  const { width: w, height: h } = photo,
    layer = canvas(w, h),
    ctx = layer.getContext("2d");
  const diffuse = canvas(
    Math.max(12, Math.round(w / 19)),
    Math.max(12, Math.round(h / 19)),
  );
  diffuse
    .getContext("2d")
    .drawImage(photo, 0, 0, diffuse.width, diffuse.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(diffuse, 0, 0, w, h);
  const frost = ctx.createLinearGradient(0, 0, w, h);
  frost.addColorStop(0, snow ? "#d7ebf3d9" : "#d5e4dfb8");
  frost.addColorStop(0.58, snow ? "#e6f3f5b2" : "#e3e9df9a");
  frost.addColorStop(1, "#c2d4d2cf");
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, w, h);
  const rng = grain(48193),
    tile = canvas(96, 96),
    tc = tile.getContext("2d"),
    dots = tc.createImageData(96, 96);
  for (let i = 0; i < dots.data.length; i += 4) {
    const n = rng() > 0.47 ? 255 : 65;
    dots.data.set([n, n, n, Math.floor(4 + rng() * 24)], i);
  }
  tc.putImageData(dots, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, w, h);
  if (snow) {
    ctx.lineWidth = Math.max(0.8, w / 900);
    for (let k = 0; k < 76; k++) {
      const side = k % 4,
        t = rng(),
        len = (0.025 + rng() ** 2 * 0.16) * Math.min(w, h);
      const x = side < 2 ? t * w : side === 2 ? 0 : w,
        y = side >= 2 ? t * h : side === 0 ? h : 0;
      ice(
        ctx,
        x,
        y,
        [0, Math.PI, Math.PI / 2, -Math.PI / 2][side] + (rng() - 0.5) * 0.98,
        len,
        rng,
      );
    }
  } else {
    for (let k = 0; k < Math.round((w * h) / 2400); k++) {
      const x = rng() * w,
        y = rng() * h,
        r = ((0.75 + rng() ** 2 * 2.5) * w) / 850;
      ctx.fillStyle = "rgba(75,102,108,.23)";
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(252,255,250,.78)";
      ctx.beginPath();
      ctx.ellipse(
        x - r * 0.25,
        y - r * 0.51,
        Math.max(0.42, r * 0.43),
        Math.max(0.4, r * 0.36),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  return layer;
}
function brush(density) {
  const tip = canvas(96, 96),
    g = tip.getContext("2d"),
    a = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  a.addColorStop(0, "rgba(255,255,255," + density + ")");
  a.addColorStop(0.72, "rgba(255,255,255," + density * 0.96 + ")");
  a.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = a;
  g.fillRect(0, 0, 96, 96);
  return tip;
}
export function glassPane(source, snow) {
  const ratio = Math.max(0.84, Math.min(1.95, source.width / source.height));
  const w = Math.round(Math.min(1100, 820 * ratio)),
    h = Math.round(w / ratio);
  const photo = canvas(w, h),
    g = photo.getContext("2d");
  const sw = Math.min(source.width, source.height * ratio),
    sh = sw / ratio;
  g.drawImage(
    source,
    (source.width - sw) / 2,
    (source.height - sh) / 2,
    sw,
    sh,
    0,
    0,
    w,
    h,
  );
  const fog = condensation(photo, snow),
    base = canvas(w, h),
    mask = canvas(w, h),
    film = canvas(w, h);
  const original = base.getContext("2d"),
    mc = mask.getContext("2d"),
    fc = film.getContext("2d");
  original.fillStyle = "#fff";
  original.fillRect(0, 0, w, h);
  mc.drawImage(base, 0, 0);
  const finger = brush(0.92),
    breath = brush(0.91),
    history = [];
  function dab(ctx, op, p) {
    const r = op.radius * Math.min(w, h);
    ctx.globalCompositeOperation = op.breath
      ? "source-over"
      : "destination-out";
    ctx.drawImage(
      op.breath ? breath : finger,
      p[0] * w - r,
      p[1] * h - r,
      2 * r,
      2 * r,
    );
  }
  function segment(ctx, op, from, to) {
    if (!from) {
      dab(ctx, op, to);
      return;
    }
    const dist = Math.hypot((to[0] - from[0]) * w, (to[1] - from[1]) * h);
    const count = Math.max(
      1,
      Math.ceil(dist / (op.radius * Math.min(w, h) * 0.39)),
    );
    for (let i = 1; i <= count; i++)
      dab(ctx, op, [
        from[0] + ((to[0] - from[0]) * i) / count,
        from[1] + ((to[1] - from[1]) * i) / count,
      ]);
  }
  function replay(ctx, op) {
    for (const path of op.paths)
      path.forEach((p, i) => segment(ctx, op, path[i - 1], p));
  }
  function add(radius, moist = false) {
    if (history.length === 16) replay(original, history.shift());
    const op = { radius, breath: moist, paths: [] };
    history.push(op);
    return op;
  }
  function move(op, point, newPath = false) {
    if (!op || op !== history.at(-1)) return;
    if (newPath || !op.paths.length) op.paths.push([]);
    const path = op.paths.at(-1),
      last = path.at(-1);
    if (
      last &&
      Math.hypot((point[0] - last[0]) * w, (point[1] - last[1]) * h) < 1.6
    )
      return;
    segment(mc, op, last, point);
    path.push(point);
    // A long continuous stroke can be folded into the base without retaining
    // every pointer sample for the remainder of the visit.
    if (path.length >= 2048) {
      const next = add(op.radius, op.breath);
      return next;
    }
    return op;
  }
  function undo() {
    if (!history.length) return;
    history.pop();
    mc.globalCompositeOperation = "copy";
    mc.drawImage(base, 0, 0);
    for (const op of history) replay(mc, op);
  }
  function paint(target) {
    const ctx = target.getContext("2d");
    fc.globalCompositeOperation = "copy";
    fc.drawImage(fog, 0, 0);
    fc.globalCompositeOperation = "destination-in";
    fc.drawImage(mask, 0, 0);
    ctx.drawImage(photo, 0, 0, w, h);
    ctx.drawImage(film, 0, 0);
  }
  return {
    w,
    h,
    add,
    move,
    undo,
    paint,
    get canUndo() {
      return history.length > 0;
    },
  };
}
