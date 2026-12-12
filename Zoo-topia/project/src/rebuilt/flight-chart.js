import { weatherSites } from "./weather-airspace.js";
const tints = ["#78a59a", "#b58453", "#8d97bc"];
export function drawFlightChart(canvas, record, position) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const left = w * 0.065,
    top = h * 0.14,
    width = w * 0.87,
    height = h * 0.54,
    scale = Math.min(width / 130, height / 108);
  const X = (x) => left + width * 0.5 + x * scale,
    Y = (z) => top + height * 0.5 + z * scale;
  c.fillStyle = "#f8efd9";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#324f52";
  c.textAlign = "left";
  c.font = "bold " + Math.round(w * 0.042) + "px serif";
  c.fillText("兔芽的气象飞行图", left, h * 0.095);
  c.save();
  c.beginPath();
  c.roundRect(left, top, width, height, w * 0.014);
  c.clip();
  c.fillStyle = "#dce5d4";
  c.fillRect(left, top, width, height);
  c.lineWidth = 1;
  c.strokeStyle = "#bccdbb";
  c.beginPath();
  for (let i = -80; i <= 80; i += 10) {
    c.moveTo(X(i), top);
    c.lineTo(X(i), top + height);
    c.moveTo(left, Y(i));
    c.lineTo(left + width, Y(i));
  }
  c.stroke();
  c.textAlign = "center";
  c.font = Math.round(w * 0.018) + "px sans-serif";
  for (const [x, z, name] of [
    [0, 3, "城堡"],
    [22, -10, "摩天轮"],
    [-21, -5, "树屋"],
    [0, -28, "博物馆"],
  ]) {
    c.fillStyle = "#809b87";
    c.beginPath();
    c.arc(X(x), Y(z), w * 0.0035, 0, 2 * Math.PI);
    c.fill();
    c.fillText(name, X(x), Y(z) - w * 0.006);
  }
  c.fillStyle = "#967b59";
  c.fillRect(X(-19), Y(32.5) - 2, 20 * scale, 4);
  c.fillText("机场", X(-9), Y(32.5) + w * 0.019);
  for (const [i, site] of (record.sites ?? weatherSites).entries()) {
    c.strokeStyle = tints[i];
    c.fillStyle = tints[i] + "2b";
    c.lineWidth = w * 0.002;
    c.beginPath();
    c.arc(X(site.x), Y(site.z), scale * 6.4, 0, 2 * Math.PI);
    c.fill();
    c.stroke();
    c.fillStyle = "#405d56";
    c.fillText(site.title, X(site.x), Y(site.z) - scale * 7.1);
    if (record.sampled.includes(i)) {
      c.fillStyle = tints[i];
      c.beginPath();
      c.arc(X(site.x), Y(site.z), w * 0.005, 0, Math.PI * 2);
      c.fill();
    }
  }
  const path = record.points;
  if (path?.length) {
    c.beginPath();
    for (const [i, [x, z]] of path.entries())
      i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z));
    c.lineJoin = c.lineCap = "round";
    c.strokeStyle = "#fff7df";
    c.lineWidth = w * 0.006;
    c.stroke();
    c.strokeStyle = "#427d7c";
    c.lineWidth = w * 0.0032;
    c.stroke();
  }
  if (position) {
    c.save();
    c.translate(X(position.x), Y(position.z));
    c.rotate(-position.heading);
    c.beginPath();
    c.moveTo(0, 9);
    c.lineTo(-5, -5);
    c.lineTo(0, -3);
    c.lineTo(5, -5);
    c.closePath();
    c.fillStyle = "#a05e48";
    c.fill();
    c.restore();
  }
  c.restore();
  const x0 = left,
    x1 = left + width,
    y0 = h * 0.894,
    y1 = h * 0.77;
  c.fillStyle = "#576b62";
  c.textAlign = "left";
  c.font = Math.round(w * 0.019) + "px sans-serif";
  c.fillText("飞行高度", x0, h * 0.742);
  c.strokeStyle = "#c3cbbb";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y0);
  c.stroke();
  if (path?.length > 1) {
    const ceiling = Math.max(40, ...path.map((p) => p[2])) + 2;
    c.beginPath();
    path.forEach((p, i) => {
      const x = x0 + ((x1 - x0) * i) / (path.length - 1),
        y = y0 - (p[2] / ceiling) * (y0 - y1);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.strokeStyle = "#ae795a";
    c.lineWidth = w * 0.0027;
    c.stroke();
    c.lineTo(x1, y0);
    c.lineTo(x0, y0);
    c.closePath();
    c.fillStyle = "#d6ae764d";
    c.fill();
  }
  c.font = Math.round(w * 0.019) + "px sans-serif";
  c.fillStyle = "#435e58";
  c.fillText("气象样本 " + record.sampled.length + " / 3", left, h * 0.957);
  c.textAlign = "right";
  c.fillText(
    "航程 " + Math.round(record.meters ?? 0) + " 米",
    left + width,
    h * 0.957,
  );
}
