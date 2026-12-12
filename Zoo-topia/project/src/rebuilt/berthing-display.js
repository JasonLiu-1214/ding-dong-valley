import { piers } from "./harbour-pilot.js";
// Plan view uses dock-local axes as the ship closes, so the view of the berth
// stays steady while a child turns the wheel.
export function berthingDisplay() {
  const panel = document.createElement("div"),
    canvas = document.createElement("canvas");
  panel.className = "berthing-display";
  canvas.width = 320;
  canvas.height = 230;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "码头方位和船速");
  panel.append(canvas);
  document.body.append(panel);
  const g = canvas.getContext("2d");
  let last = -1;
  function paint(s, fit, ready) {
    panel.hidden = s.stage !== "sailing";
    if (panel.hidden || s.time - last < 0.14) return;
    last = s.time;
    const target = piers[s.target],
      dx = target.x - s.x,
      dz = target.z - s.z,
      d = Math.hypot(dx, dz),
      close = d < 13;
    g.clearRect(0, 0, 320, 230);
    g.fillStyle = "#28474a";
    g.beginPath();
    g.roundRect(3, 3, 314, 223, 24);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "#c3a978";
    g.stroke();
    g.save();
    g.beginPath();
    g.roundRect(14, 13, 292, 153, 15);
    g.clip();
    g.fillStyle = "#42706d";
    g.fillRect(12, 12, 300, 154);
    g.strokeStyle = "#527b74";
    g.lineWidth = 1;
    for (let i = 17; i < 312; i += 26) {
      g.beginPath();
      g.moveTo(i, 10);
      g.lineTo(i, 164);
      g.stroke();
    }
    for (let i = 17; i < 160; i += 26) {
      g.beginPath();
      g.moveTo(10, i);
      g.lineTo(310, i);
      g.stroke();
    }
    function vessel(x, y, h, scale) {
      g.save();
      g.translate(x, y);
      g.rotate(h);
      g.scale(scale, scale);
      g.beginPath();
      g.moveTo(0, -29);
      g.quadraticCurveTo(10, -20, 10, -9);
      g.lineTo(9, 19);
      g.quadraticCurveTo(0, 25, -9, 19);
      g.lineTo(-10, -9);
      g.quadraticCurveTo(-10, -20, 0, -29);
      g.fillStyle = "#f6eac3";
      g.fill();
      g.fillStyle = "#997958";
      g.fillRect(-4, -8, 8, 19);
      g.restore();
    }
    if (close) {
      const scale = 5.6,
        centerX = 171,
        centerY = 91;
      // Local +X is port when looking ahead along local +Z.
      const faceX = centerX - 3.04 * scale;
      g.fillStyle = "#b39168";
      g.fillRect(faceX - 28, centerY - 57, 28, 114);
      g.fillStyle = "#e6c768";
      g.fillRect(faceX - 4, centerY - 57, 4, 114);
      g.strokeStyle = ready ? "#dcdf85" : "#8fb4a4";
      g.lineWidth = 2;
      g.setLineDash([5, 5]);
      g.strokeRect(centerX - 14, centerY - 46, 28, 92);
      g.setLineDash([]);
      vessel(
        centerX - fit.cross * scale,
        centerY - fit.along * scale,
        -fit.angle,
        1.66,
      );
      g.textAlign = "right";
      g.fillStyle = "#fff0be";
      g.font = "bold 25px system-ui";
      g.fillText(Math.max(0, fit.gap).toFixed(1) + " m", 298, 151);
    } else {
      const bearing = Math.atan2(dx, dz),
        a = s.h - bearing;
      vessel(160, 109, 0, 0.99);
      g.save();
      g.translate(160, 105);
      g.rotate(a);
      g.strokeStyle = "#f1ca78";
      g.fillStyle = "#f1ca78";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, -32);
      g.lineTo(0, -67);
      g.stroke();
      g.beginPath();
      g.moveTo(0, -77);
      g.lineTo(-9, -61);
      g.lineTo(9, -61);
      g.fill();
      g.restore();
      g.textAlign = "right";
      g.fillStyle = "#fff0be";
      g.font = "bold 25px system-ui";
      g.fillText(Math.round(d) + " m", 298, 151);
    }
    g.restore();
    g.fillStyle = "#f6ead0";
    g.font = "bold 25px system-ui";
    g.textAlign = "left";
    g.fillText(close ? "靠泊" : "航向", 17, 204);
    g.textAlign = "right";
    g.fillText(Math.hypot(s.speed, s.side).toFixed(1) + " m/s", 301, 204);
  }
  return { paint, remove: () => panel.remove() };
}
