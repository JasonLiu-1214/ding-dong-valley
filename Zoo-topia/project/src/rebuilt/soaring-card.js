import { valleyY, fields, currents, runwayPoint } from "./soaring-valley.js";
let base;
function valleyMap() {
  if (base) return base;
  base = document.createElement("canvas");
  base.width = 320;
  base.height = 180;
  const ctx = base.getContext("2d"),
    bitmap = ctx.createImageData(320, 180);
  for (let j = 0; j < 180; j++)
    for (let i = 0; i < 320; i++) {
      const x = -90 + (i * 180) / 319,
        z = -64 + (j * 128) / 179,
        h = valleyY(x, z),
        slope = valleyY(x - 0.3, z - 0.3) - valleyY(x + 0.3, z + 0.3),
        f = Math.min(1, h / 6),
        k = (j * 320 + i) * 4;
      const contour = Math.min(1, Math.abs(((h + 0.007) % 1) - 0.5) * 18),
        d = slope * 21 + contour * 7;
      bitmap.data.set(
        [188 + 20 * f + d, 206 - 10 * f + d, 164 - 12 * f + d, 255],
        k,
      );
    }
  ctx.putImageData(bitmap, 0, 0);
  return base;
}
export function soaringCard(c, r, s) {
  c.width = 1200;
  c.height = 870;
  const g = c.getContext("2d");
  g.fillStyle = "#f5ebd0";
  g.fillRect(0, 0, 1200, 870);
  g.fillStyle = "#365f62";
  g.font = "bold 46px system-ui";
  g.fillText("云雀号 · 滑翔记录", 52, 74);
  const x0 = 60,
    y0 = 115,
    w = 1080,
    h = 450,
    X = (x) => x0 + ((x + 90) / 180) * w,
    Y = (z) => y0 + ((z + 64) / 128) * h;
  g.save();
  g.beginPath();
  g.roundRect(x0, y0, w, h, 18);
  g.clip();
  g.drawImage(valleyMap(), x0, y0, w, h);
  g.strokeStyle = "#8da58b";
  g.lineWidth = 1;
  for (let x = -80; x < 91; x += 10) {
    g.beginPath();
    g.moveTo(X(x), y0);
    g.lineTo(X(x), y0 + h);
    g.stroke();
  }
  for (let z = -60; z < 65; z += 10) {
    g.beginPath();
    g.moveTo(x0, Y(z));
    g.lineTo(x0 + w, Y(z));
    g.stroke();
  }
  g.font = "bold 23px system-ui";
  g.textAlign = "center";
  for (const [i, q] of currents.entries()) {
    g.fillStyle = i ? "#be8c635c" : "#e2bd685f";
    g.beginPath();
    g.ellipse(
      X(q.x),
      Y(q.z),
      (q.r * w) / 180,
      (q.r * h) / 128,
      0,
      0,
      Math.PI * 2,
    );
    g.fill();
    g.fillStyle = "#435c50";
    g.fillText(q.name, X(q.x), Y(q.z) - (q.r * h) / 128 - 7);
  }
  for (const f of fields) {
    const a = runwayPoint(f, -f.length / 2),
      b = runwayPoint(f, f.length / 2);
    g.lineCap = "round";
    g.lineWidth = 8;
    g.strokeStyle = "#899273";
    g.beginPath();
    g.moveTo(X(a.x), Y(a.z));
    g.lineTo(X(b.x), Y(b.z));
    g.stroke();
    g.fillStyle = "#3b5757";
    g.fillText(f.name, X(f.x), Y(f.z) + 30);
  }
  if (r.points.length) {
    g.beginPath();
    r.points.forEach(([x, z], i) =>
      i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
    );
    g.lineWidth = 3.3;
    g.strokeStyle = "#bd6946";
    g.stroke();
  }
  if (s) {
    g.fillStyle = "#304f66";
    g.beginPath();
    g.arc(X(s.x), Y(s.z), 6, 0, 2 * Math.PI);
    g.fill();
  }
  g.restore();
  const pts = r.points,
    chartY = 739;
  g.fillStyle = "#38595a";
  g.font = "bold 22px system-ui";
  g.textAlign = "left";
  g.fillText("离地高度", 58, 605);
  g.strokeStyle = "#b6b59b";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(60, chartY);
  g.lineTo(1140, chartY);
  g.stroke();
  if (pts.length > 1) {
    const max = Math.max(12, r.maxHeight * 1.05);
    g.beginPath();
    pts.forEach((p, i) => {
      const x = 61 + (i / (pts.length - 1)) * 1078,
        y = chartY - (115 * Math.max(0, p[2])) / max;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.strokeStyle = "#4c7d7c";
    g.lineWidth = 3;
    g.stroke();
  }
  g.fillStyle = "#38595a";
  g.font = "26px system-ui";
  g.fillText(
    Math.round(r.meters) +
      " 米　·　最高 " +
      r.maxHeight.toFixed(1) +
      " 米　·　" +
      (r.landed === null
        ? s?.stage === "parked"
          ? "准备起飞"
          : "飞行中"
        : (fields[r.landed]?.name ?? "山谷草地")),
    58,
    810,
  );
}
export function climbDisplay() {
  const panel = document.createElement("div"),
    canvas = document.createElement("canvas");
  panel.className = "soaring-vario";
  canvas.width = 384;
  canvas.height = 146;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "滑翔机的离地高度和升降率");
  panel.append(canvas);
  document.body.append(panel);
  const g = canvas.getContext("2d");
  let last = -2;
  function draw(s, height) {
    panel.hidden = s.stage === "parked" || s.stage === "rest";
    if (panel.hidden || (s.time >= last && s.time - last < 0.15)) return;
    last = s.time;
    g.clearRect(0, 0, 384, 146);
    g.fillStyle = "#344d53";
    g.beginPath();
    g.roundRect(3, 3, 378, 140, 26);
    g.fill();
    g.strokeStyle = "#ceb382";
    g.lineWidth = 4;
    g.stroke();
    g.save();
    g.translate(81, 90);
    g.lineWidth = 3;
    g.strokeStyle = "#e8e1c5";
    for (let i = -6; i <= 6; i++) {
      g.save();
      g.rotate(i * 0.25);
      g.beginPath();
      g.moveTo(0, -57);
      g.lineTo(0, i % 2 === 0 ? -45 : -51);
      g.stroke();
      g.restore();
    }
    g.rotate(Math.max(-1.48, Math.min(1.48, s.climb * 0.48)));
    g.strokeStyle = "#f0b36e";
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 4);
    g.lineTo(0, -43);
    g.stroke();
    g.restore();
    g.fillStyle = "#e9ddbd";
    g.textAlign = "center";
    g.font = "22px system-ui";
    g.fillText("升降", 80, 122);
    g.textAlign = "left";
    g.font = "bold 33px system-ui";
    g.fillText(Math.max(0, height).toFixed(0) + " m", 155, 59);
    g.font = "26px system-ui";
    g.fillText(
      (s.climb > 0 ? "+" : "") + s.climb.toFixed(1) + " m/s",
      155,
      107,
    );
  }
  return { draw, remove: () => panel.remove() };
}
