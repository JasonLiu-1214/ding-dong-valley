import { riverZ } from "./garden-terrain.js";
import { trackTime } from "./motor-track-store.js";
export function makeTrackMap(outings, places) {
  const centerline = Array.from({ length: 240 }, (_, i) => {
    const p = outings.routePoint(i / 240);
    return [p.x + 0.53 * p.dz, p.z - 0.53 * p.dx];
  });
  const pins = [
    "castle",
    "tree",
    "wheel",
    "carousel",
    "coaster",
    "museum",
    "water",
    "harvest",
    "garden",
    "heart",
    "bridge",
    "feed",
    "cabletop",
    "cablefoot",
    "cruise",
    "plane",
  ].map((id) => places[id]);
  return (canvas, track) => drawTrack(canvas, track, centerline, pins);
}
function drawTrack(canvas, track, centerline, pins) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    b = track.frames;
  let xmin = Infinity,
    xmax = -Infinity,
    zmin = Infinity,
    zmax = -Infinity;
  for (const f of b) {
    xmin = Math.min(xmin, f[1]);
    xmax = Math.max(xmax, f[1]);
    zmin = Math.min(zmin, f[2]);
    zmax = Math.max(zmax, f[2]);
  }
  const spanX = Math.max(12, xmax - xmin + 11),
    spanZ = Math.max(12, zmax - zmin + 10),
    left = w * 0.055,
    top = h * 0.17,
    ww = w * 0.89,
    hh = h * 0.68,
    scale = Math.min(ww / spanX, hh / spanZ);
  const X = (x) => left + ww / 2 + (x - (xmin + xmax) / 2) * scale,
    Y = (z) => top + hh / 2 + (z - (zmin + zmax) / 2) * scale;
  c.fillStyle = "#f4e8cc";
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.roundRect(left, top, ww, hh, w * 0.018);
  c.clip();
  c.fillStyle = "#d7dfbe";
  c.fillRect(left, top, ww, hh);
  c.beginPath();
  for (let i = -65; i <= 65; i += 0.5) {
    const x = X(i),
      z = Y(riverZ(i));
    if (i === -65) c.moveTo(x, z);
    else c.lineTo(x, z);
  }
  c.strokeStyle = "#a2c9c4";
  c.lineWidth = Math.max(3, scale * 2.0);
  c.stroke();
  c.beginPath();
  centerline.forEach(([x, z], i) =>
    i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z)),
  );
  c.closePath();
  c.strokeStyle = "#ede3be";
  c.lineWidth = scale * 1.9;
  c.lineJoin = "round";
  c.stroke();
  c.strokeStyle = "#bbaf8f";
  c.lineWidth = Math.max(0.8, scale * 0.089);
  c.stroke();
  c.font = Math.round(w * 0.021) + "px sans-serif";
  c.textAlign = "center";
  const labels = [];
  for (const { p, name } of pins) {
    const x = X(p[0]),
      y = Y(p[1]),
      half = c.measureText(name).width * 0.5;
    if (
      x - half < left + 3 ||
      x + half > left + ww - 3 ||
      y < top + h * 0.045 ||
      y > top + hh - 4
    )
      continue;
    if (
      labels.some(
        (q) =>
          Math.abs(q.x - x) < q.half + half + 5 &&
          Math.abs(q.y - y) < w * 0.032,
      )
    )
      continue;
    labels.push({ x, y, half });
    c.fillStyle = "#8d9b77";
    c.beginPath();
    c.arc(x, y, Math.max(2, scale * 0.19), 0, Math.PI * 2);
    c.fill();
    c.lineWidth = w * 0.003;
    c.strokeStyle = "#e6e8cf";
    c.strokeText(name, x, y - w * 0.008);
    c.fillStyle = "#48644e";
    c.fillText(name, x, y - w * 0.008);
  }
  c.beginPath();
  b.forEach((p, i) =>
    i ? c.lineTo(X(p[1]), Y(p[2])) : c.moveTo(X(p[1]), Y(p[2])),
  );
  c.strokeStyle = "#fdf2d9";
  c.lineWidth = w * 0.009;
  c.stroke();
  c.lineWidth = w * 0.0045;
  c.strokeStyle = "#397b73";
  c.stroke();
  const start = b[0],
    end = b.at(-1);
  c.strokeStyle = "#fff4d9";
  c.lineWidth = w * 0.0026;
  c.fillStyle = "#dba14e";
  c.beginPath();
  c.arc(X(start[1]), Y(start[2]), w * 0.01, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  const ex = X(end[1]),
    ey = Y(end[2]),
    flag = w * 0.037;
  c.beginPath();
  c.moveTo(ex, ey);
  c.lineTo(ex, ey - flag);
  c.strokeStyle = "#594e42";
  c.stroke();
  c.beginPath();
  c.moveTo(ex, ey - flag);
  c.lineTo(ex + flag * 0.67, ey - flag * 0.82);
  c.lineTo(ex, ey - flag * 0.54);
  c.closePath();
  c.fillStyle = "#b76255";
  c.fill();
  c.restore();
  c.textAlign = "left";
  c.fillStyle = "#36584d";
  c.font = "bold " + Math.round(w * 0.041) + "px sans-serif";
  c.fillText(track.name, left, h * 0.113, ww);
  c.font = Math.round(w * 0.023) + "px sans-serif";
  c.fillText(
    Math.round(track.meters) + " 米　·　" + trackTime(track).toFixed(1) + " 秒",
    left,
    h * 0.943,
  );
  c.textAlign = "right";
  c.fillText("风铃谷 · Ding-Dong Valley", left + ww, h * 0.943);
}
