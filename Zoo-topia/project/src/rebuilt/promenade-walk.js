const widths = [
  [-8.4, 0.87],
  [-7.6, 1.89],
  [-5.4, 2.6],
  [2.8, 2.6],
  [4.8, 2.31],
  [6.6, 1.74],
  [7.9, 0.79],
  [8.45, 0.07],
];
export const lowerFloor = 1.36,
  upperFloor = 3.52;
export const deckStations = [
  { name: "船头信号旗", verb: "升起信号旗", x: 0, z: 5.42, level: 0 },
  { name: "船尾铜钟", verb: "摇响船钟", x: 0, z: -6.32, level: 0 },
  { name: "观景台望远镜", verb: "用望远镜看灯塔", x: -0.89, z: 0.89, level: 1 },
];
export function halfBeam(z) {
  let i = 1;
  while (i < widths.length - 1 && z > widths[i][0]) i++;
  const [a, wa] = widths[i - 1],
    [b, wb] = widths[i];
  return wa + (wb - wa) * Math.max(0, Math.min(1, (z - a) / (b - a)));
}
const stairX = 1.13,
  stairHalf = 0.54,
  stairTop = 1.5,
  stairFoot = 4.5;
export function floor(level, z) {
  return level
    ? lowerFloor +
        (upperFloor - lowerFloor) *
          Math.max(0, Math.min(1, (stairFoot - z) / (stairFoot - stairTop)))
    : lowerFloor;
}
function walkable(l, x, z) {
  if (l) {
    if (z > stairTop + 0.00001)
      return Math.abs(x - stairX) < stairHalf - 0.03 && z <= stairFoot + 0.11;
    if (Math.abs(x) > 1.82 || z < -4.1) return false;
    if(x>-.48&&x<1.10&&z>-.23&&z<.46)return false;
    // The funnel and its casing occupy the centre of the sun deck.
    return !(Math.abs(x) < 0.57 && z > -3.08 && z < -1.28);
  }
  if (z < -7.55 || z > 7.5 || Math.abs(x) > halfBeam(z) - 0.27) return false;
  if (z > -3.98 && z < 1.24 && Math.abs(x) < 1.26) return false;
  return !(
    Math.abs(x - stairX) < stairHalf + 0.09 &&
    z > 1.19 &&
    z < stairFoot - 0.01
  );
}
function reach(pos, x, z) {
  if (walkable(pos.level, x, z)) {
    if (
      pos.level &&
      ((pos.z <= stairTop + 0.00001 && z > stairTop + 0.00001) ||
        (pos.z > stairTop + 0.00001 && z <= stairTop + 0.00001)) &&
      Math.abs(x - stairX) > stairHalf - 0.03
    )
      return null;
    return { x, z, level: pos.level };
  }
  if (
    Math.abs(x - stairX) > stairHalf - 0.03 ||
    Math.min(z, pos.z) < stairFoot - 0.3 ||
    Math.max(z, pos.z) > stairFoot + 0.42
  )
    return null;
  const l = 1 - pos.level;
  return walkable(l, x, z) ? { x, z, level: l } : null;
}
export function walkStep(p, dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  for (let i = 0; i < n; i++) {
    const a = dx / n,
      b = dz / n;
    p =
      reach(p, p.x + a, p.z + b) ??
      reach(p, p.x + a, p.z) ??
      reach(p, p.x, p.z + b) ??
      p;
  }
  return p;
}
const grid = 0.25;
const key = (x, z, l) => l + ":" + x + "," + z;
const dirs = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
export function deckPath(from, to) {
  const xi = Math.round(from.x / grid),
    zi = Math.round(from.z / grid);
  let first;
  for (let r = 0; r <= 2 && !first; r++)
    for (let x = xi - r; x <= xi + r && !first; x++)
      for (let z = zi - r; z <= zi + r && !first; z++)
        if (reach(from, x * grid, z * grid)?.level === from.level)
          first = { x, z, level: from.level, prev: null };
  if (!first) return [];
  const queue = [first],
    seen = new Set([key(first.x, first.z, first.level)]);
  let best = first,
    distance = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i],
      p = { x: q.x * grid, z: q.z * grid, level: q.level };
    const d = Math.hypot(p.x - to.x, p.z - to.z);
    if (q.level === to.level && d < distance) {
      best = q;
      distance = d;
      if (d < 0.17) break;
    }
    for (const [dx, dz] of dirs) {
      const x = q.x + dx,
        z = q.z + dz,
        n = reach(p, x * grid, z * grid);
      if (!n) continue;
      const id = key(x, z, n.level);
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({ x, z, level: n.level, prev: q });
      }
    }
  }
  const path = [];
  for (let p = best; p; p = p.prev)
    path.push({ x: p.x * grid, z: p.z * grid, level: p.level });
  path.reverse();
  // Remove collinear cells while retaining every stair transition and corner.
  return path.filter(
    (p, i) =>
      !i ||
      i === path.length - 1 ||
      path[i - 1].level !== p.level ||
      path[i + 1].level !== p.level ||
      p.x - path[i - 1].x !== path[i + 1].x - p.x ||
      p.z - path[i - 1].z !== path[i + 1].z - p.z,
  );
}
