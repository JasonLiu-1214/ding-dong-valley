import { nx, nz, pools, halfX, halfZ, spacing } from "./sand-sculpt.js";
export function sandChart(canvas, m, night) {
  const w = (canvas.width = 1120),
    h = (canvas.height = 820),
    g = canvas.getContext("2d");
  g.fillStyle = "#f2e6c7";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#315954";
  g.font = "bold 42px system-ui";
  g.fillText("月牙湾 · 我的沙堡", 55, 73);
  const image = document.createElement("canvas");
  image.width = nx;
  image.height = nz;
  const ctx = image.getContext("2d"),
    pixels = ctx.createImageData(nx, nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i,
        dx =
          (m.bed[j * nx + Math.max(i - 1, 0)] -
            m.bed[j * nx + Math.min(nx - 1, i + 1)]) /
          (2 * spacing),
        dz =
          (m.bed[Math.max(0, j - 1) * nx + i] -
            m.bed[Math.min(nz - 1, j + 1) * nx + i]) /
          (2 * spacing);
      const light = Math.max(
          0.52,
          Math.min(
            1.18,
            (0.94 + dx * 0.26 + dz * 0.18) /
              Math.sqrt(1 + 0.2 * (dx * dx + dz * dz)),
          ),
        ),
        wet = m.tide.wetness[k],
        depth = m.tide.depth[k],
        f = Math.min(0.93, depth * 5.5);
      const swatch = [220, 190, 139],
        water = night ? [64, 152, 158] : [83, 169, 163];
      for (let c = 0; c < 3; c++)
        pixels.data[k * 4 + c] =
          swatch[c] * light * (1 - 0.18 * wet) * (1 - f) + water[c] * f;
      pixels.data[k * 4 + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  const x = 73,
    y = 113,
    ww = 974,
    hh = 598;
  g.save();
  g.beginPath();
  g.roundRect(x, y, ww, hh, 15);
  g.clip();
  g.drawImage(image, x, y, ww, hh);
  const X = (v) => x + (ww * (v + halfX)) / (2 * halfX),
    Y = (v) => y + (hh * (v + halfZ)) / (2 * halfZ);
  for (const [i, [px, pz]] of pools.entries()) {
    g.beginPath();
    g.ellipse(X(px), Y(pz), 24, 17, 0, 0, Math.PI * 2);
    g.strokeStyle = i ? "#9f6547" : "#437772";
    g.lineWidth = 4;
    g.stroke();
  }
  if (m.leaf) {
    g.save();
    g.strokeStyle = "#537b54";
    g.lineWidth = 3;
    g.setLineDash([6, 5]);
    g.beginPath();
    m.leaf.path.forEach(([x, z], i) =>
      i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)),
    );
    g.stroke();
    g.restore();
    g.save();
    g.translate(X(m.leaf.x), Y(m.leaf.z));
    g.rotate(-m.leaf.h);
    g.fillStyle = "#677f4c";
    g.beginPath();
    g.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  for (const [px, pz] of m.towers) {
    g.fillStyle = "#a66b4b";
    g.fillRect(X(px) - 1, Y(pz) - 21, 3, 24);
    g.beginPath();
    g.moveTo(X(px), Y(pz) - 21);
    g.lineTo(X(px) + 16, Y(pz) - 17);
    g.lineTo(X(px), Y(pz) - 11);
    g.fill();
  }
  g.restore();
  g.textAlign = "left";
  g.fillStyle = "#43665f";
  g.font = "25px system-ui";
  g.fillText(
    "沙塔 " +
      m.towers.length +
      " 座　·　潮水流进 " +
      m.touches.filter(Boolean).length +
      " 处贝壳池",
    73,
    765,
  );
}
