import { diveSpots } from "./reef-pilot.js";
const key = "zoo-topia.reef-sightings.v1";
export const notes = [
  "绿海龟的背甲正中排列着五块大盾片。",
  "月亮水母一张一合地收缩伞盖，边缘有一圈短触手。",
  "蓝点鳐的背上散着蓝斑，尾巴两侧各有一条蓝纹。",
];
function records() {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export function logSighting(i, entry) {
  const all = records();
  all[i] = entry;
  try {
    localStorage.setItem(key, JSON.stringify(all));
  } catch {}
}
async function photo(src) {
  if (!src) return null;
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  } catch {
    return null;
  }
}
export async function fieldCards(showPanel, back, getPhoto) {
  showPanel(
    "我的海底观察卡",
    '<div class="flight-chart"><canvas width="1260" height="1320" aria-label="三种海洋动物的观察照片与笔记"></canvas><div class="track-actions"><button data-reef-back>回到潜航海图</button><a class="save-art" data-cards-download hidden download="泡泡号海底观察卡.png">保存观察卡</a></div></div>',
  );
  const root = document.querySelector("#sheetbody .flight-chart"),
    canvas = root.querySelector("canvas"),
    g = canvas.getContext("2d");
  root.querySelector("[data-reef-back]").onclick = back;
  const pics = await Promise.all(
    diveSpots.map((q) => photo(getPhoto(q.photo))),
  );
  if (!root.isConnected) return;
  const meta = records();
  g.fillStyle = "#f5efdb";
  g.fillRect(0, 0, 1260, 1320);
  g.strokeStyle = "#bca878";
  g.lineWidth = 3;
  g.strokeRect(29, 29, 1202, 1262);
  g.fillStyle = "#244c4e";
  g.font = "bold 52px system-ui";
  g.fillText("泡泡号海底观察卡", 66, 112);
  g.font = "26px system-ui";
  g.fillText(
    "贝壳湾　·　" + pics.filter(Boolean).length + " 张实景观察照",
    68,
    164,
  );
  for (const [i, q] of diveSpots.entries()) {
    const y = 219 + i * 342,
      p = pics[i],
      r = meta[i],
      w = 498,
      h = 288,
      x = 66;
    g.fillStyle = "#e3d7ba";
    g.fillRect(x - 5, y - 5, w + 10, h + 10);
    g.fillStyle = "#396669";
    g.fillRect(x, y, w, h);
    if (p) {
      const scale = Math.min(w / p.naturalWidth, h / p.naturalHeight);
      const iw = p.naturalWidth * scale,
        ih = p.naturalHeight * scale;
      g.drawImage(p, x + (w - iw) * 0.5, y + (h - ih) * 0.5, iw, ih);
    } else {
      g.fillStyle = "#d4e4d6";
      g.font = "30px system-ui";
      g.textAlign = "center";
      g.fillText("等你来观察", x + w / 2, y + h / 2 + 10);
      g.textAlign = "left";
    }
    g.fillStyle = "#254e4f";
    g.font = "bold 39px system-ui";
    g.fillText(q.animal, 610, y + 51);
    g.fillStyle = "#4a7265";
    g.font = "26px system-ui";
    g.fillText(q.name, 610, y + 97);
    g.fillStyle = "#42584f";
    g.font = "27px system-ui";
    const words = Array.from(notes[i]);
    g.fillText(words.slice(0, 19).join(""), 610, y + 170);
    g.fillText(words.slice(19).join(""), 610, y + 210);
    if (p && Number.isFinite(r?.depth)) {
      g.font = "23px system-ui";
      g.fillStyle = "#687962";
      g.fillText(
        (r.night ? "月光海湾" : "晨光浅海") +
          "　观察深度 " +
          r.depth.toFixed(1) +
          " 米",
        610,
        y + 270,
      );
    }
  }
  g.font = "21px system-ui";
  g.fillStyle = "#6e806c";
  g.fillText("风铃谷 · Ding-Dong Valley · 海湾观察站", 68, 1255);
  if (pics.some(Boolean)) {
    const a = root.querySelector("[data-cards-download]");
    a.href = canvas.toDataURL("image/png");
    a.hidden = false;
  }
}
