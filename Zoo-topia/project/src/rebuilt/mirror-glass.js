const tau = Math.PI * 2;
export const bits = ["枫叶", "雪晶", "花瓣", "琥珀"];
const palettes = [
  ["#f4bc6f", "#d66c45", "#983b38"],
  ["#d2ede9", "#76bec9", "#46739f"],
  ["#f9d4bb", "#e799a7", "#ae637d"],
  ["#fff1a6", "#dfa94b", "#ae793b"],
];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function starterGlass() {
  return {
    count: 6,
    angle: 0,
    pieces: [
      [0, -0.12, 0.66, 0.124, 0.39],
      [1, 0.127, 0.72, 0.104, -0.56],
      [2, 0.015, 0.46, 0.116, 0.23],
      [3, -0.066, 0.28, 0.09, 1.1],
      [2, 0.18, 0.89, 0.09, 0.77],
    ].map(([type, x, y, r, spin]) => ({ type, x, y, r, spin })),
  };
}
export function validGlass(g) {
  return (
    !!g &&
    [4, 6, 8].includes(g.count) &&
    Number.isFinite(g.angle) &&
    Array.isArray(g.pieces) &&
    g.pieces.length > 0 &&
    g.pieces.length <= 10 &&
    g.pieces.every(
      (p) =>
        p &&
        Number.isInteger(p.type) &&
        p.type >= 0 &&
        p.type < 4 &&
        [p.x, p.y, p.r, p.spin].every(Number.isFinite) &&
        Math.abs(p.x) <= 1 &&
        Math.abs(p.y) <= 1 &&
        p.r >= 0.052 &&
        p.r <= 0.19,
    )
  );
}
const snapshot = (g) => ({
  count: g.count,
  angle: g.angle,
  pieces: g.pieces.map(({ type, x, y, r, spin }) => ({ type, x, y, r, spin })),
});
export function mirrorChamber(initial = starterGlass()) {
  let g,
    remaining = 0;
  function restore(input) {
    g = snapshot(input);
    g.pieces.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
      p.w = 0;
    });
    remaining = 0;
  }
  restore(initial);
  function bounce(p, nx, ny, margin) {
    const push = p.r - margin;
    if (push <= 0) return;
    p.x += nx * push;
    p.y += ny * push;
    const vn = p.vx * nx + p.vy * ny;
    if (vn < 0) {
      p.vx -= 1.22 * vn * nx;
      p.vy -= 1.22 * vn * ny;
      p.w += (p.vx * ny - p.vy * nx) * 0.7;
    }
  }
  function confine(p) {
    const half = Math.PI / g.count,
      s = Math.sin(half),
      c = Math.cos(half);
    bounce(p, c, s, p.x * c + p.y * s);
    bounce(p, -c, s, -p.x * c + p.y * s);
    const radius = Math.hypot(p.x, p.y) || 1;
    bounce(p, -p.x / radius, -p.y / radius, 0.97 - radius);
  }
  function substep(dt) {
    const gravX = Math.sin(g.angle) * 1.2,
      gravY = Math.cos(g.angle) * 1.2;
    for (const p of g.pieces) {
      p.vx = (p.vx + gravX * dt) * Math.exp(-dt * 1.8);
      p.vy = (p.vy + gravY * dt) * Math.exp(-dt * 1.8);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin = (p.spin + p.w * dt) % tau;
      p.w *= Math.exp(-dt * 2.6);
      confine(p);
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < g.pieces.length; i++)
        for (let j = i + 1; j < g.pieces.length; j++) {
          const a = g.pieces[i],
            b = g.pieces[j],
            dx = b.x - a.x,
            dy = b.y - a.y,
            d = Math.hypot(dx, dy);
          if (d >= a.r + b.r) continue;
          const nx = d ? dx / d : 1,
            ny = d ? dy / d : 0,
            push = (a.r + b.r - d) * 0.5;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (approach < 0) {
            const kick = approach * 0.61;
            a.vx += kick * nx;
            a.vy += kick * ny;
            b.vx -= kick * nx;
            b.vy -= kick * ny;
          }
        }
      g.pieces.forEach(confine);
    }
  }
  function update(dt) {
    if (remaining <= 0) return false;
    remaining -= dt;
    const steps = Math.ceil(Math.min(dt, 0.1) / 0.016);
    for (let i = 0; i < steps; i++) substep(Math.min(dt, 0.1) / steps);
    return true;
  }
  function rotate(delta) {
    g.angle = (g.angle + delta) % tau;
    remaining = 1.35;
  }
  function insert(type, at) {
    if (g.pieces.length === 10) return false;
    const i = g.pieces.length,
      r = 0.078 + (0.023 * ((i * 7 + type * 5) % 6)) / 5,
      p = {
        type,
        x: at?.x ?? 0,
        y: at?.y ?? 0.58,
        r,
        spin: i * 1.73,
        vx: 0.22 * Math.sin(i * 4.7),
        vy: -0.26,
        w: 0.83,
      };
    confine(p);
    g.pieces.push(p);
    remaining = 1.8;
    return true;
  }
  return {
    restore,
    update,
    rotate,
    insert,
    snapshot: () => snapshot(g),
    get glass() {
      return g;
    },
    segments(n) {
      if (![4, 6, 8].includes(n)) return;
      g.count = n;
      g.pieces.forEach(confine);
      remaining = 1.5;
    },
    shake() {
      g.pieces.forEach((p, i) => {
        p.vx = 0.92 * Math.sin(i * 2.33 + g.angle);
        p.vy = -0.83 + 0.49 * Math.sin(i * 3.8);
        p.w = Math.cos(i * 1.3) * 3;
      });
      remaining = 2.0;
    },
    remove() {
      if (g.pieces.length > 1) {
        g.pieces.pop();
        remaining = 0.75;
      }
    },
  };
}
function shape(c, type) {
  c.beginPath();
  if (type === 0) {
    const pts = [
      [0, -1],
      [0.14, -0.54],
      [0.33, -0.69],
      [0.31, -0.26],
      [0.64, -0.5],
      [0.61, -0.26],
      [0.91, -0.3],
      [0.78, -0.06],
      [0.91, 0.05],
      [0.49, 0.28],
      [0.57, 0.44],
      [0.14, 0.42],
      [0.079, 0.92],
      [-0.05, 0.96],
      [-0.07, 0.41],
      [-0.55, 0.49],
      [-0.48, 0.29],
      [-0.87, 0.09],
      [-0.76, -0.04],
      [-0.9, -0.27],
      [-0.6, -0.23],
      [-0.65, -0.46],
      [-0.28, -0.24],
      [-0.34, -0.65],
      [-0.15, -0.5],
    ];
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  }
  if (type === 1) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      for (const [r, da] of [
        [0.96, 0],
        [0.63, 0.13],
        [0.73, 0.24],
        [0.33, 0.31],
        [0.74, 0.82],
        [0.63, 0.92],
      ]) {
        const x = r * Math.cos(a + da),
          y = r * Math.sin(a + da);
        if (i === 0 && da === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    }
  }
  if (type === 2) {
    c.moveTo(0, 0.91);
    c.bezierCurveTo(-0.43, 0.55, -1.05, -0.36, -0.63, -0.72);
    c.bezierCurveTo(-0.36, -0.98, -0.11, -0.8, 0, -0.56);
    c.bezierCurveTo(0.24, -1.02, 0.71, -0.92, 0.8, -0.5);
    c.bezierCurveTo(0.87, -0.01, 0.45, 0.56, 0, 0.91);
  }
  if (type === 3) {
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7 - 0.24,
        r = i % 2 ? 0.89 : 1;
      const x = r * Math.cos(a),
        y = r * 0.83 * Math.sin(a);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
  }
  c.closePath();
}
function shard(c, p) {
  const [light, middle, dark] = palettes[p.type];
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.spin);
  c.scale(p.r, p.r);
  const grad = c.createLinearGradient(-0.72, -0.84, 0.84, 0.88);
  grad.addColorStop(0, light);
  grad.addColorStop(0.42, middle);
  grad.addColorStop(1, dark);
  shape(c, p.type);
  c.fillStyle = grad;
  c.fill();
  c.strokeStyle = dark;
  c.lineWidth = 0.048;
  c.stroke();
  c.clip();
  if (p.type === 0) {
    c.strokeStyle = light;
    c.lineWidth = 0.045;
    c.beginPath();
    c.moveTo(0, 0.89);
    c.lineTo(0, -0.76);
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        c.moveTo(0, 0.36 - j * 0.22);
        c.lineTo(s * (0.62 - j * 0.09), 0.08 - j * 0.22);
      }
    c.stroke();
  } else if (p.type === 1 || p.type === 3) {
    const n = p.type === 1 ? 6 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      c.beginPath();
      c.moveTo(-0.09, -0.1);
      c.lineTo(Math.cos(a), Math.sin(a));
      c.lineTo(Math.cos(a + 0.26), Math.sin(a + 0.26));
      c.closePath();
      c.fillStyle = i % 2 ? "#ffffff67" : "#583d5b28";
      c.fill();
    }
  } else {
    c.beginPath();
    c.moveTo(0, 0.91);
    c.bezierCurveTo(-0.07, 0.38, -0.3, -0.05, -0.46, -0.51);
    c.strokeStyle = light;
    c.lineWidth = 0.048;
    c.stroke();
  }
  c.restore();
}
// The generating sector is centred on +Y. Alternate reflected sectors meet
// at the two mirror edges, reproducing the handedness of the original pieces.
export function renderGlass(canvas, g, bg = true) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    r = Math.min(w, h) * 0.474,
    sector = tau / g.count;
  c.clearRect(0, 0, w, h);
  if (bg) {
    c.fillStyle = "#153c42";
    c.fillRect(0, 0, w, h);
  }
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(r, r);
  const wash = c.createRadialGradient(-0.12, -0.19, 0.02, 0, 0, 1);
  wash.addColorStop(0, "#fff3c9");
  wash.addColorStop(0.62, "#d9e1be");
  wash.addColorStop(1, "#7ab3ab");
  c.fillStyle = wash;
  c.beginPath();
  c.arc(0, 0, 1, 0, tau);
  c.fill();
  c.save();
  c.clip();
  c.rotate(g.angle);
  for (let j = 0; j < g.count; j++) {
    c.save();
    c.rotate(sector * j);
    if (j % 2) c.scale(-1, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 1.005, Math.PI / 2 - sector / 2, Math.PI / 2 + sector / 2);
    c.closePath();
    c.clip();
    c.fillStyle = j % 2 ? "#fff9da0b" : "#547f8720";
    c.fillRect(-1, -1, 2, 2);
    for (const p of g.pieces) shard(c, p);
    c.restore();
  }
  c.restore();
  for (const [radius, col, lw] of [
    [1, "#d6b36b", 0.028],
    [0.98, "#f6de99", 0.008],
    [0.96, "#658c80", 0.007],
  ]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, tau);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  }
  c.restore();
  return canvas;
}
