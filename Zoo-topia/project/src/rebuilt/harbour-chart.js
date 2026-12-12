import { piers, berthPoint } from "./harbour-pilot.js";
export function harbourChart(canvas, points, s, from, to, tie) {
  canvas.width = 1120;
  canvas.height = 740;
  const g = canvas.getContext("2d");
  g.fillStyle = "#f2e8cf";
  g.fillRect(0, 0, 1120, 740);
  g.fillStyle = "#345d5d";
  g.font = "bold 41px system-ui";
  g.fillText("云汐号 · 靠泊航图", 49, 72);
  g.fillStyle = "#6a7970";
  g.font = "22px system-ui";
  g.fillText(piers[from].name + "  →  " + piers[to].name, 50, 109);
  const X = (x) => 88 + (x + 45) * 9.65,
    Y = (z) => 130 + (z + 49) * 6.02;
  g.fillStyle = "#bed6cd";
  g.fillRect(48, 135, 1024, 493);
  g.save();
  g.beginPath();
  g.rect(48, 135, 1024, 493);
  g.clip();
  g.strokeStyle = "#a0c1b7";
  g.lineWidth = 1;
  for (let x = -40; x < 60; x += 5) {
    g.beginPath();
    g.moveTo(X(x), 135);
    g.lineTo(X(x), 628);
    g.stroke();
  }
  for (let z = -50; z < 40; z += 5) {
    g.beginPath();
    g.moveTo(48, Y(z));
    g.lineTo(1072, Y(z));
    g.stroke();
  }
  function poly(coords, fill) {
    g.beginPath();
    coords.forEach(([x, z], i) =>
      i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
    );
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  for (const [i, b] of piers.entries()) {
    poly(
      [
        [-10, 3],
        [10, 3],
        [10, 6.4],
        [-10, 6.4],
      ].map(([l, c]) => {
        const p = berthPoint(b, l, c);
        return [p.x, p.z];
      }),
      "#966f53",
    );
    g.font = "bold 23px system-ui";
    g.textAlign = "center";
    g.fillStyle = "#2b5554";
    g.fillText(b.name, X(b.x), Y(b.z) + 49);
  }
  if (points.length) {
    g.strokeStyle = "#bc7954";
    g.lineWidth = 3.5;
    g.lineJoin = "round";
    g.beginPath();
    points.forEach(([x, z], i) =>
      i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
    );
    g.stroke();
  }
  if (s) {
    const h = s.h;
    poly(
      [
        [0, 3.2],
        [-1.3, -2.2],
        [0, -1.5],
        [1.3, -2.2],
      ].map(([a, b]) => [
        s.x + a * Math.cos(h) + b * Math.sin(h),
        s.z - a * Math.sin(h) + b * Math.cos(h),
      ]),
      "#275755",
    );
  }
  g.restore();
  g.fillStyle = "#3a6259";
  g.textAlign = "left";
  g.font = "24px system-ui";
  g.fillText(
    tie
      ? "系缆时船速 " +
          tie.speed.toFixed(1) +
          " 米/秒　·　船舷距码头 " +
          tie.gap.toFixed(1) +
          " 米"
      : "航迹随船记录",
    50,
    689,
  );
}
