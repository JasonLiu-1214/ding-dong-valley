// One folded face of a hexagon, from a vertex to the midpoint of the next edge.
export const halfSector = Math.PI / 6,
  corner = [Math.sqrt(3) / 4, 0.75];
export const tools = ["圆孔", "三角", "月牙", "柳叶"];
export const papers = [
  ["霜白", "#f0f5ee"],
  ["湖蓝", "#a8d3d7"],
  ["杏粉", "#edbdac"],
];
const draftKey = "zoo-topia.paper-snow.draft.v1",
  skyKey = "zoo-topia.paper-snow.active.v1",
  prefix = "zoo-topia.paper-snow.work.";
const local = new Map();
function get(k) {
  try {
    const raw = localStorage.getItem(k);
    return raw === null ? local.get(k) : JSON.parse(raw);
  } catch {
    return local.get(k);
  }
}
function put(k, v) {
  local.set(k, v);
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
export const blank = () => ({ paper: 0, cuts: [] });
export function recipe(item) {
  if (
    !item ||
    !Number.isInteger(item.paper) ||
    !papers[item.paper] ||
    !Array.isArray(item.cuts) ||
    item.cuts.length > 24
  )
    return null;
  if (
    !item.cuts.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 4 &&
        Number.isInteger(p[0]) &&
        tools[p[0]] &&
        p.slice(1).every(Number.isFinite) &&
        p[1] >= 0.18 &&
        p[1] <= 1 &&
        p[2] >= 0 &&
        p[2] <= 1 &&
        p[3] >= 0.035 &&
        p[3] <= 0.17,
    )
  )
    return null;
  return { paper: item.paper, cuts: item.cuts.map((p) => [...p]) };
}
export const draft = () => recipe(get(draftKey)) ?? blank();
export const saveDraft = (r) => put(draftKey, r);
export function currentSnow() {
  const v = get(skyKey);
  return recipe(v?.pattern) ? v : null;
}
export function chooseSnow(row) {
  const saved = put(
    skyKey,
    row ? { name: row.name, pattern: row.pattern } : null,
  );
  window.dispatchEvent(new Event("park-paper-snow"));
  return saved;
}
export function saveWork(r, name) {
  const id =
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + Math.random().toString(36).slice(2);
  const row = {
    id,
    name: name.trim().slice(0, 24) || "我的纸雪花",
    pattern: recipe(r),
    created: Date.now(),
  };
  return { row, saved: put(prefix + id, row) };
}
export function works() {
  const found = new Set([...local.keys()].filter((k) => k.startsWith(prefix)));
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefix)) found.add(k);
    }
  } catch {}
  return [...found]
    .map(get)
    .filter((r) => typeof r?.name === "string" && recipe(r.pattern))
    .sort((a, b) => b.created - a.created);
}
export function onFace(along, across) {
  const a = across * halfSector,
    edge = 1 / (Math.cos(a) + Math.sin(a) / Math.sqrt(3));
  return [Math.sin(a) * along * edge, Math.cos(a) * along * edge];
}
export function fromFace(x, y) {
  const across = Math.atan2(x, y) / halfSector,
    along = y + x / Math.sqrt(3);
  if (across < -0.015 || across > 1.015 || along < 0.16 || along > 1.02)
    return null;
  return [Math.max(0.18, Math.min(1, along)), Math.max(0, Math.min(1, across))];
}
export function cutPath(c, style, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  if (style === 0) c.arc(0, 0, 0.83, 0, Math.PI * 2);
  if (style === 1) {
    c.moveTo(-0.92, -0.66);
    c.lineTo(0.98, -0.5);
    c.lineTo(0.13, 1.06);
    c.closePath();
  }
  if (style === 2) {
    c.moveTo(0.58, -1);
    c.bezierCurveTo(-1.64, -0.67, -1.25, 1.23, 0.75, 0.95);
    c.bezierCurveTo(-0.27, 0.52, -0.36, -0.43, 0.58, -1);
    c.closePath();
  }
  if (style === 3) {
    c.moveTo(-0.25, -1.13);
    c.bezierCurveTo(-1.1, -0.13, -0.45, 0.52, 0.36, 1.15);
    c.bezierCurveTo(1.04, 0.14, 0.46, -0.75, -0.25, -1.13);
    c.closePath();
  }
  c.fill();
  c.restore();
}
export function facePath(c) {
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 1);
  c.lineTo(...corner);
  c.closePath();
}
function holes(c, pattern) {
  c.save();
  facePath(c);
  c.clip();
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  for (const [type, t, a, r] of pattern.cuts) {
    const [x, y] = onFace(t, a);
    cutPath(c, type, x, y, r);
  }
  c.restore();
}
export function paintFace(canvas, pattern) {
  const c = canvas.getContext("2d"),
    w = canvas.width;
  c.clearRect(0, 0, w, w);
  c.save();
  c.translate(w * 0.08, w * 0.94);
  c.scale(w * 0.84, -w * 0.84);
  facePath(c);
  c.fillStyle = papers[pattern.paper][1];
  c.fill();
  c.save();
  c.clip();
  const shade = c.createLinearGradient(0, 0, 0.44, 0);
  shade.addColorStop(0, "rgba(83,102,107,.055)");
  shade.addColorStop(0.35, "rgba(255,255,255,0)");
  shade.addColorStop(1, "rgba(247,249,230,.22)");
  c.fillStyle = shade;
  c.fillRect(0, 0, 0.5, 1.01);
  c.strokeStyle = "rgba(135,143,130,.12)";
  c.lineWidth = 0.001;
  c.beginPath();
  for (let i = 0; i < 280; i++) {
    const x = ((i * 127) % 283) / 620,
      y = ((i * 89) % 277) / 277;
    c.moveTo(x, y);
    c.lineTo(x + 0.005, y + 0.002);
  }
  c.stroke();
  c.restore();
  holes(c, pattern);
  c.restore();
}
export function paintFlake(canvas, pattern, base) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  c.clearRect(0, 0, w, h);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(Math.min(w, h) * 0.465, -Math.min(w, h) * 0.465);
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    if (i) c.lineTo(Math.sin(a), Math.cos(a));
    else c.moveTo(0, 1);
  }
  c.closePath();
  c.fillStyle = base ?? papers[pattern.paper][1];
  c.fill();
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      c.scale(s, 1);
      holes(c, pattern);
      c.restore();
    }
  c.restore();
}
