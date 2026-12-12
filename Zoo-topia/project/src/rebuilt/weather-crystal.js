import * as T from "three";
import { currentSnow, paintFlake } from "./paper-snow-pattern.js";
let texture;
export function crystalAtlas() {
  if (texture) return texture;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d");
  const soft = ctx.createRadialGradient(64, 64, 1, 64, 64, 61);
  soft.addColorStop(0, "white");
  soft.addColorStop(0.38, "rgba(255,255,255,.78)");
  soft.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, 128, 128);
  const art = document.createElement("canvas");
  art.width = art.height = 128;
  texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  function refresh() {
    ctx.clearRect(128, 0, 128, 128);
    const work = currentSnow();
    if (work) {
      paintFlake(art, work.pattern, "#f1f7ff");
      ctx.drawImage(art, 128, 0);
    } else {
      ctx.save();
      ctx.translate(192, 64);
      ctx.strokeStyle = "#eef8ff";
      ctx.lineWidth = 4.8;
      ctx.lineCap = "round";
      for (let j = 0; j < 6; j++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 52);
        for (const y of [18, 33]) {
          ctx.moveTo(-10, y + 10);
          ctx.lineTo(0, y);
          ctx.lineTo(10, y + 10);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    texture.userData.snowPaper = work?.name ?? "";
    texture.needsUpdate = true;
  }
  refresh();
  window.addEventListener("park-paper-snow", refresh);
  window.addEventListener("storage", (event) => {
    if (!event.key || event.key === "zoo-topia.paper-snow.active.v1") refresh();
  });
  return texture;
}
