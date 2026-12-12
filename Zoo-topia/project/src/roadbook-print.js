import { milestones } from "./rebuilt/motor-roadbook.js";

export function showRoadbook(showPanel, getPhoto, onStart, icon, openTracks, openFerry) {
  const photos = milestones.map((m) => getPhoto(m.id)),
    filled = photos.filter(Boolean).length;
  showPanel(
    "和爸爸的骑行路书",
    `<div class="roadbook-strip">${milestones.map((m, i) => `<figure>${photos[i] ? '<img alt="' + m.name + '" data-road-photo="' + i + '">' : "<span>" + icon(m.symbol) + "</span>"}<figcaption>${m.name}</figcaption></figure>`).join("")}</div>
    <div class="roadbook-tools"><button class="primary" data-road-trip>${filled === 3 ? "再骑一圈" : filled ? "继续收集" : "从城堡出发"}</button><button data-track-library>我的四季骑行线</button><button data-road-ferry>骑摩托坐渡轮</button>${filled === 3 ? "<button data-save-strip>保存骑行路书</button>" : ""}<span role="status"></span></div>`,
  );
  const body = document.querySelector("#sheetbody");
  for (const img of body.querySelectorAll("[data-road-photo]"))
    img.src = photos[Number(img.dataset.roadPhoto)];
  body.querySelector("[data-road-trip]").onclick = onStart;
  body.querySelector("[data-track-library]").onclick=openTracks;
  body.querySelector("[data-road-ferry]").onclick=openFerry;
  const save = body.querySelector("[data-save-strip]");
  if (!save) return;
  save.onclick = async () => {
    save.disabled = true;
    try {
      const images = [...body.querySelectorAll(".roadbook-strip img")];
      await Promise.all(images.map((i) => i.decode()));
      const c = document.createElement("canvas");
      c.width = 1560;
      const ratios = images.map((img) => img.naturalWidth / img.naturalHeight);
      const h = Math.min(
        1050,
        Math.round(1356 / ratios.reduce((sum, n) => sum + n, 0)),
      );
      c.height = h + 327;
      const g = c.getContext("2d");
      g.fillStyle = "#f3e6c9";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#28493d";
      g.font = "bold 54px system-ui";
      g.fillText("和爸爸的骑行路书", 55, 94);
      g.font = "27px system-ui";
      g.textAlign = "right";
      g.fillText("风铃谷 · Ding-Dong Valley", 1503, 88);
      g.textAlign = "left";
      g.fillStyle = "#375a49";
      g.fillRect(46, 134, 1468, h + 100);
      for (let y of [147, h + 209])
        for (let x = 61; x < 1505; x += 42) {
          g.fillStyle = "#f3e6c9";
          g.fillRect(x, y, 23, 13);
        }
      let x = (c.width - (ratios.reduce((a, b) => a + b, 0) * h + 52)) * 0.5;
      images.forEach((img, i) => {
        const w = ratios[i] * h;
        g.drawImage(img, x, 184, w, h);
        g.font = "600 32px system-ui";
        g.fillStyle = "#345443";
        g.textAlign = "center";
        g.fillText(milestones[i].name, x + w / 2, h + 294);
        x += w + 26;
      });
      const blob = await new Promise((r) => c.toBlob(r, "image/png"));
      if (!blob) throw Error();
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = "风铃谷 · Ding-Dong Valley-和爸爸的骑行路书.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      body.querySelector(".roadbook-tools [role=status]").textContent =
        "路书已生成";
    } catch {
      const status = body.querySelector(".roadbook-tools [role=status]");
      if (status) status.textContent = "图片还没准备好，可以再试一次";
    } finally {
      save.disabled = false;
    }
  };
}
