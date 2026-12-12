const cols = 4,
  rows = 3,
  entryRow = 2,
  exitRow = 1;
const saveKey = "zoo-topia.wood-rail.v1";
const starter = [0, 5, 0, 6, 0, 3, 1, 1, 1, 5, 0, 0];
const solution = [
  [8, 1],
  [9, 6],
  [5, 4],
  [6, 1],
  [7, 1],
];
const ports = [[], [3, 1], [0, 2], [0, 1], [1, 2], [2, 3], [3, 0]];
const dir = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const labels = [
  "空地",
  "横直轨",
  "竖直轨",
  "右上弯轨",
  "右下弯轨",
  "左下弯轨",
  "左上弯轨",
];
const xAt = (c) => c - (cols - 1) / 2,
  zAt = (r) => r - (rows - 1) / 2;
function readTrack() {
  try {
    const a = JSON.parse(localStorage.getItem(saveKey));
    if (
      Array.isArray(a) &&
      a.length === cols * rows &&
      a.every((n) => Number.isInteger(n) && n >= 0 && n < ports.length)
    )
      return a;
  } catch {}
  return starter.slice();
}
// Straight segments and quarter-circle bends share their endpoints and tangents.
function sample(inlet, outlet, t) {
  const [ax, az] = dir[inlet],
    [bx, bz] = dir[outlet];
  if ((inlet + 2) % 4 === outlet)
    return [(ax + (bx - ax) * t) * 0.5, (az + (bz - az) * t) * 0.5];
  const theta = (t * Math.PI) / 2;
  return [
    (ax + bx - bx * Math.cos(theta) - ax * Math.sin(theta)) * 0.5,
    (az + bz - bz * Math.cos(theta) - az * Math.sin(theta)) * 0.5,
  ];
}
function trace(cells) {
  const path = [
    [xAt(-1), zAt(entryRow)],
    [xAt(0) - 0.5, zAt(entryRow)],
  ];
  let c = 0,
    r = entryRow,
    inlet = 3,
    previous = entryRow * cols;
  const seen = new Set();
  while (c >= 0 && c < cols && r >= 0 && r < rows) {
    const id = r * cols + c,
      edges = ports[cells[id]];
    if (seen.has(id) || !edges.includes(inlet)) return { path, broken: id };
    seen.add(id);
    previous = id;
    const exit = edges.find((n) => n !== inlet);
    for (let i = 1; i <= 12; i++) {
      const [dx, dz] = sample(inlet, exit, i / 12);
      path.push([xAt(c) + dx, zAt(r) + dz]);
    }
    c += dir[exit][0];
    r += dir[exit][1];
    inlet = (exit + 2) % 4;
  }
  if (c === cols && r === exitRow) {
    path.push([xAt(cols), zAt(exitRow)]);
    return { path, broken: null };
  }
  return { path, broken: previous };
}
export {
  cols,
  rows,
  entryRow,
  exitRow,
  saveKey,
  solution,
  ports,
  dir,
  labels,
  xAt,
  zAt,
  readTrack,
  sample,
  trace,
};
