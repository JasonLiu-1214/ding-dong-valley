const prefix = "zoo-topia.ice-dance.",
  names = ["自由滑", "冰上圆环", "双环八字"];
const clip = (v, a, b) => Math.min(b, Math.max(a, v));
export function icePage(points, mode) {
  if (points.length < 2) return null;
  const begin = points[0][0],
    path = points.map(([t, x, z, angle]) => [t - begin, x, z, angle]);
  return {
    version: 1,
    id:
      globalThis.crypto?.randomUUID?.() ??
      Date.now().toString(36) + Math.random().toString(36).slice(2),
    date: Date.now(),
    mode,
    path,
  };
}
function valid(p) {
  return (
    p?.version === 1 &&
    typeof p.id === "string" &&
    /^[-\da-z]{6,60}$/i.test(p.id) &&
    Number.isFinite(p.date) &&
    Number.isInteger(p.mode) &&
    names[p.mode] &&
    Array.isArray(p.path) &&
    p.path.length > 1 &&
    p.path.length <= 1000 &&
    p.path.every(
      (v, i) =>
        Array.isArray(v) &&
        v.length === 4 &&
        v.every(Number.isFinite) &&
        v[0] >= 0 &&
        v[0] <= 6200 &&
        (!i || v[0] >= p.path[i - 1][0]) &&
        Math.abs(v[1]) <= 1000 &&
        Math.abs(v[2]) <= 800 &&
        Math.abs(v[3]) <= 3200,
    )
  );
}
export function saveIcePage(p) {
  if (!valid(p)) return false;
  try {
    localStorage.setItem(prefix + p.id, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function icePages() {
  const pages = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const p = JSON.parse(localStorage.getItem(key));
        if (valid(p)) pages.push(p);
      } catch {}
    }
  } catch {}
  return pages.sort((a, b) => b.date - a.date);
}
function art(p, width, height, title) {
  const cv = document.createElement("canvas");
  cv.width = width;
  cv.height = height;
  const c = cv.getContext("2d"),
    pad = width * 0.065;
  c.fillStyle = "#fff6df";
  c.fillRect(0, 0, width, height);
  const inset = title ? height * 0.145 : height * 0.05,
    lo = height - inset * 0.53,
    mid = (lo + inset) * 0.5,
    rz = (lo - inset) * 0.46,
    rx = (width - 2 * pad) * 0.5;
  const glow = c.createLinearGradient(0, inset, 0, lo);
  glow.addColorStop(0, "#c5dde0");
  glow.addColorStop(1, "#88b6ba");
  c.fillStyle = glow;
  c.beginPath();
  c.ellipse(width / 2, mid, rx, rz, 0, 0, Math.PI * 2);
  c.fill();
  c.lineJoin = c.lineCap = "round";
  c.strokeStyle = "#638f98";
  c.lineWidth = Math.max(1, width * 0.004);
  c.stroke();
  for (const gap of [-1, 1]) {
    c.beginPath();
    for (const [i, [, x, z, a]] of p.path.entries()) {
      const px =
          width / 2 + ((x / 100 + 0.094 * gap * Math.cos(a / 1000)) / 9.6) * rx,
        py = mid + ((z / 100 - 0.094 * gap * Math.sin(a / 1000)) / 7.7) * rz;
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.strokeStyle = gap > 0 ? "#fff9df" : "#477778";
    c.lineWidth = Math.max(1, width * 0.0029);
    c.stroke();
  }
  const [, x, z] = p.path.at(-1);
  c.fillStyle = "#b66c53";
  c.beginPath();
  c.arc(
    width / 2 + (x / 960) * rx,
    mid + (z / 770) * rz,
    width * 0.01,
    0,
    Math.PI * 2,
  );
  c.fill();
  if (title) {
    c.textAlign = "center";
    c.fillStyle = "#315951";
    c.font = "600 " + Math.round(width * 0.042) + "px sans-serif";
    c.fillText("兔芽的冰刀画 · " + names[p.mode], width / 2, height * 0.095);
    c.font = Math.round(width * 0.017) + "px sans-serif";
    c.fillText(
      new Date(p.date).toLocaleDateString("zh-CN"),
      width / 2,
      height * 0.972,
    );
  }
  return cv;
}
export function readIceNotebook(showPanel, onReplay) {
  const saved = icePages();
  showPanel("我的冰刀画", '<div class="ice-pages"></div>');
  const body = document.querySelector(".ice-pages");
  if (!saved.length) {
    body.textContent = "在冰面上滑出一段路线，点「收进冰刀画」就能再看。";
    return;
  }
  for (const p of saved) {
    const card = document.createElement("article"),
      label = document.createElement("b"),
      row = document.createElement("div");
    label.textContent =
      names[p.mode] + " · " + (p.path.at(-1)[0] / 100).toFixed(0) + " 秒";
    const rerun = document.createElement("button");
    rerun.textContent = "回放这段冰舞";
    rerun.onclick = () => onReplay(p);
    const save = document.createElement("button");
    save.textContent = "保存冰刀画";
    save.onclick = () =>
      art(p, 1200, 850, true).toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob),
          a = document.createElement("a");
        a.href = url;
        a.download = "兔芽的冰刀画-" + names[p.mode] + ".png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 12000);
      }, "image/png");
    row.append(rerun, save);
    card.append(art(p, 320, 218, false), label, row);
    body.append(card);
  }
}
export function playRecordedPoint(p, time, idx, out) {
  const ticks = clip(time * 100, 0, p.path.at(-1)[0]);
  while (idx + 1 < p.path.length - 1 && p.path[idx + 1][0] <= ticks) idx++;
  const a = p.path[idx],
    b = p.path[Math.min(idx + 1, p.path.length - 1)],
    f = clip((ticks - a[0]) / Math.max(1, b[0] - a[0]), 0, 1);
  out.x = (a[1] + (b[1] - a[1]) * f) / 100;
  out.z = (a[2] + (b[2] - a[2]) * f) / 100;
  const ang = a[3] / 1000,
    d = (b[3] - a[3]) / 1000;
  out.yaw = ang + Math.atan2(Math.sin(d), Math.cos(d)) * f;
  return idx;
}
