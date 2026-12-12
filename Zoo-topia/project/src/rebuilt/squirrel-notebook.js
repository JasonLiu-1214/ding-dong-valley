import { nutSites, hazelPile } from "./squirrel-cache.js";
export function forestNotebook(s, recall = false) {
  const c = document.createElement("canvas");
  c.width = 1100;
  c.height = 760;
  const g = c.getContext("2d"),
    winter = s.winter && !recall,
    X = (x) => 548 + x * 156,
    Y = (z) => 410 + z * 104;
  g.fillStyle = "#f4ebd4";
  g.fillRect(0, 0, 1100, 760);
  g.fillStyle = "#3f544b";
  g.font = "bold 48px system-ui";
  g.fillText("红松鼠的藏果手记", 49, 77);
  g.font = "24px system-ui";
  g.textAlign = "right";
  g.fillText(winter ? "冬日寻果" : "秋日藏果", 1050, 70);
  g.fillStyle = winter ? "#d6e3e4" : "#dacb9e";
  g.beginPath();
  g.roundRect(40, 110, 1020, 527, 24);
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 280; i++) {
    const x = 50 + ((i * 197) % 994),
      y = 131 + ((i * 127) % 480);
    g.strokeStyle = winter ? "#e8eeeb" : "#c5b98d";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 5, y - 3);
    g.lineTo(x + 8, y + 1);
    g.stroke();
  }
  function nut(x, y) {
    g.fillStyle = "#985e36";
    g.beginPath();
    g.ellipse(x, y, 9, 12, -0.26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#c6a672";
    g.beginPath();
    g.ellipse(x + 1, y + 7, 7, 3, -0.26, 0, Math.PI * 2);
    g.fill();
  }
  const px = X(hazelPile.x),
    py = Y(hazelPile.z);
  g.fillStyle = "#614e36";
  g.textAlign = "center";
  g.font = "bold 20px system-ui";
  g.fillText("榛树下", px, py - 13);
  for (let i = 0; i < 3; i++) nut(px + (i - 1) * 17, py + 5 * Math.sin(i));
  const visiting = s.winter ? s.found : s.cached;
  g.strokeStyle = winter ? "#728c98" : "#9a7043";
  g.lineWidth = 3.4;
  g.setLineDash([6, 12]);
  g.beginPath();
  g.moveTo(px, py);
  visiting.forEach((i) => {
    const q = nutSites[i];
    g.lineTo(X(q.x), Y(q.z));
    if (!winter) g.lineTo(px, py);
  });
  g.stroke();
  g.setLineDash([]);
  nutSites.forEach((q, i) => {
    const x = X(q.x),
      y = Y(q.z);
    g.save();
    g.translate(x, y);
    if (i === 0) {
      g.fillStyle = "#ede6cf";
      g.fillRect(-9, -49, 20, 49);
      g.strokeStyle = "#736b60";
      g.lineWidth = 3;
      for (let j = 0; j < 5; j++) {
        g.beginPath();
        g.moveTo(-8 + (j % 2) * 7, -8 * j - 6);
        g.lineTo(j % 2 ? 9 : 0, -8 * j - 9);
        g.stroke();
      }
    } else if (i === 1) {
      g.fillStyle = "#717971";
      g.beginPath();
      g.ellipse(0, -13, 30, 19, -0.15, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#83975e";
      g.beginPath();
      g.ellipse(-3, -23, 24, 10, -0.15, 0, Math.PI * 2);
      g.fill();
    } else if (i === 2 || i === 4) {
      g.save();
      if (i === 4) g.rotate(1.24);
      g.fillStyle = "#8b664a";
      g.fillRect(-19, -28, 38, 31);
      g.fillStyle = "#c49c6c";
      g.beginPath();
      g.ellipse(0, -28, 19, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#906e49";
      g.beginPath();
      g.ellipse(0, -28, 11, 4, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    } else {
      for (const a of [-10, 13]) {
        g.fillStyle = "#e2d2ac";
        g.fillRect(a - 3, -15, 7, 14);
        g.fillStyle = "#bd6144";
        g.beginPath();
        g.ellipse(a, -14, 15, 13, 0, Math.PI, 2 * Math.PI);
        g.fill();
        g.fillStyle = "#e9d8af";
        g.fillRect(a + 2, -21, 3, 2);
      }
    }
    g.fillStyle = "#344d44";
    g.font = "bold 23px system-ui";
    g.fillText(q.name, 0, 30);
    if (s.cached.includes(i) && (!winter || s.found.includes(i))) {
      nut(36, -13);
      if (s.found.includes(i)) {
        g.strokeStyle = "#41775d";
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(27, -11);
        g.lineTo(33, -4);
        g.lineTo(48, -22);
        g.stroke();
      }
    }
    g.restore();
  });
  g.restore();
  g.fillStyle = "#4f5a4c";
  g.textAlign = "left";
  g.font = "28px system-ui";
  g.fillText(
    "秋天藏了 " +
      s.cached.length +
      " 颗榛子　 ·　 冬天找回 " +
      s.found.length +
      " 颗",
    52,
    705,
  );
  return c;
}
