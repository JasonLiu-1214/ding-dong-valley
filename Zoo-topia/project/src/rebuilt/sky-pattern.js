export const inks = [
  { name: "珊瑚红", hex: "#dc716f" },
  { name: "松石绿", hex: "#489f99" },
  { name: "葡萄紫", hex: "#9b76bf" },
  { name: "杏子黄", hex: "#d99a43" },
];
const key = "zoo-topia.sky-drawing.v1",
  bound = (v) => Math.min(1, Math.max(0, v));
export function stroke(color, points) {
  if (!Number.isInteger(color) || !inks[color] || !Array.isArray(points))
    return null;
  const pts = [];
  for (const pair of points) {
    if (
      !Array.isArray(pair) ||
      !pair.slice(0, 2).every(Number.isFinite) ||
      pair.length < 2
    )
      continue;
    const p = [
      Math.round(bound(pair[0]) * 1000) / 1000,
      Math.round(bound(pair[1]) * 1000) / 1000,
    ];
    if (
      !pts.length ||
      Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > 0.002
    )
      pts.push(p);
  }
  if (!pts.length) return null;
  // Resample very dense stylus input by arc length rather than truncating its endpoint.
  if (pts.length > 360) {
    const cumulative = [0];
    for (let i = 1; i < pts.length; i++)
      cumulative.push(
        cumulative.at(-1) +
          Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
      );
    const out = [];
    let j = 1;
    for (let i = 0; i < 360; i++) {
      const at = (i * cumulative.at(-1)) / 359;
      while (j < cumulative.length - 1 && cumulative[j] < at) j++;
      const f = (at - cumulative[j - 1]) / (cumulative[j] - cumulative[j - 1]);
      out.push(pts[j - 1].map((v, k) => +(v + (pts[j][k] - v) * f).toFixed(3)));
    }
    return { color, points: out };
  }
  return { color, points: pts };
}
export function readDrawing() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data))
      return data
        .slice(0, 48)
        .map((s) => stroke(s?.color, s?.points))
        .filter(Boolean);
  } catch {}
  return [];
}
export function saveDrawing(value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function motif(kind, color, index) {
  const cx = index ? [0.32, 0.7, 0.46, 0.63][(index - 1) % 4] : 0.5,
    cy = index ? [0.64, 0.36, 0.31, 0.65][(index - 1) % 4] : 0.5;
  const r = index ? 0.145 : 0.29,
    pts = [],
    n = kind === "star" ? 10 : 108;
  for (let i = 0; i <= n; i++) {
    const a = (i * 2 * Math.PI) / n;
    let x, y;
    if (kind === "heart") {
      x = Math.sin(a) ** 3;
      y =
        -(
          13 * Math.cos(a) -
          5 * Math.cos(2 * a) -
          2 * Math.cos(3 * a) -
          Math.cos(4 * a)
        ) / 17;
    } else if (kind === "star") {
      const k = i % 2 ? 0.44 : 1;
      x = Math.sin(a) * k;
      y = -Math.cos(a) * k;
    } else {
      // A continuous pair of upper and lower wings joins at the centre.
      x = Math.sin(a) * (0.57 + 0.42 * Math.abs(Math.sin(2 * a)));
      y = Math.sin(2 * a) * (0.67 + 0.29 * Math.cos(a)) * 1.06;
    }
    pts.push([cx + r * x, cy + r * y * 1.4]);
  }
  return stroke(color, pts);
}
export function smoothInk(points) {
  if (points.length < 3) return points;
  const output = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    output.push(
      [a[0] * 0.84 + b[0] * 0.16, a[1] * 0.84 + b[1] * 0.16],
      [a[0] * 0.16 + b[0] * 0.84, a[1] * 0.16 + b[1] * 0.84],
    );
  }
  output.push(points.at(-1));
  return output;
}
