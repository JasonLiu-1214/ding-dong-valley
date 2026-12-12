const dirs = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];
// The score is a lower bound on the remaining walking cost, so the first
// popped goal has the cheapest path across the sampled terrain.
function enqueue(heap, item) {
  let i = heap.length;
  heap.push(item);
  while (i) {
    const p = (i - 1) >> 1;
    if (heap[p][0] <= item[0]) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = item;
}
function pop(heap) {
  const top = heap[0],
    tail = heap.pop();
  if (!heap.length) return top;
  let i = 0;
  while (i * 2 + 1 < heap.length) {
    let c = i * 2 + 1;
    if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
    if (heap[c][0] >= tail[0]) break;
    heap[i] = heap[c];
    i = c;
  }
  heap[i] = tail;
  return top;
}
export function makeWalkPath({
  minX,
  minZ,
  step,
  width,
  height,
  canWalk,
  heightAt,
  costAt,
  maxStep=Infinity,
}) {
  const area = width * height,
    xOf = (i) => minX + (i % width) * step,
    zOf = (i) => minZ + Math.floor(i / width) * step;
  const weights = new Float32Array(area),
    ys = new Float32Array(area);
  function weight(i) {
    if (weights[i]) return weights[i];
    const x = xOf(i),
      z = zOf(i);
    if (!canWalk(x, z)) return (weights[i] = Infinity);
    ys[i] = heightAt(x, z);
    return (weights[i] = costAt(x, z));
  }
  function line(x, z, tx, tz) {
    const n = Math.max(1, Math.ceil(Math.hypot(x - tx, z - tz) / 0.22));
    for (let j = 1; j <= n; j++)
      if (!canWalk(x + ((tx - x) * j) / n, z + ((tz - z) * j) / n))
        return false;
    return true;
  }
  function networkPoint(x, z, fromPlayer = false) {
    const cx = Math.round((x - minX) / step),
      cz = Math.round((z - minZ) / step);
    let best = -1,
      dist = Infinity;
    for (let dz = -3; dz <= 3; dz++)
      for (let dx = -3; dx <= 3; dx++) {
        const c = cx + dx,
          r = cz + dz;
        if (c < 0 || c >= width || r < 0 || r >= height) continue;
        const i = r * width + c,
          d = Math.hypot(xOf(i) - x, zOf(i) - z);
        if (
          d >= dist ||
          d > 2.25 ||
          !Number.isFinite(weight(i)) ||
          (fromPlayer && !line(x, z, xOf(i), zOf(i)))
        )
          continue;
        best = i;
        dist = d;
      }
    return best;
  }
  return function path(x, z, tx, tz) {
    const from = networkPoint(x, z, true),
      to = networkPoint(tx, tz);
    if (from < 0 || to < 0) return null;
    const prev = new Int32Array(area).fill(-1),
      scores = new Float32Array(area).fill(Infinity),
      closed = new Uint8Array(area);
    const heap = [];
    scores[from] = 0;
    enqueue(heap, [0, from]);
    let reached = false;
    while (heap.length) {
      const [, i] = pop(heap);
      if (closed[i]) continue;
      closed[i] = 1;
      if (i === to) {
        reached = true;
        break;
      }
      const col = i % width,
        row = Math.floor(i / width),
        px = xOf(i),
        pz = zOf(i);
      for (const [dc, dr] of dirs) {
        const c = col + dc,
          r = row + dr;
        if (c < 0 || c >= width || r < 0 || r >= height) continue;
        const j = r * width + c,
          w = weight(j);
        if (closed[j] || !Number.isFinite(w) || Math.abs(ys[i]-ys[j])>maxStep) continue;
        if (
          dc &&
          dr &&
          (!Number.isFinite(weight(row * width + c)) ||
            !Number.isFinite(weight(r * width + col)))
        )
          continue;
        const nx = xOf(j),
          nz = zOf(j);
        const cost =
          scores[i] +
          (step * (dc && dr ? Math.SQRT2 : 1) * (weights[i] + w)) / 2 +
          Math.abs(ys[j] - ys[i]) * 0.85;
        if (cost >= scores[j] || !line(px, pz, nx, nz)) continue;
        scores[j] = cost;
        prev[j] = i;
        enqueue(heap, [cost + Math.hypot(xOf(to) - nx, zOf(to) - nz), j]);
      }
    }
    if (!reached) return null;
    const pts = [];
    for (let i = to; i >= 0; i = prev[i]) {
      pts.push({ x: xOf(i), z: zOf(i) });
      if (i === from) break;
    }
    pts.reverse();
    if (
      canWalk(tx, tz) &&
      line(xOf(to), zOf(to), tx, tz) &&
      Math.hypot(tx - xOf(to), tz - zOf(to)) > 0.09
    )
      pts.push({ x: tx, z: tz });
    return pts;
  };
}
