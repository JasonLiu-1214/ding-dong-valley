const observations = [
  { name: "山顶雾虹", feature: "白弧横跨雾中的山谷", place: "去山顶找雾虹" },
  { name: "吊篮光环", feature: "彩环围着低云上的影子", place: "坐气球找光环" },
];
const restrict = (n) => Math.min(1, Math.max(0, n));

function fieldSheet(images) {
  const c = document.createElement("canvas");
  const tall = images.every((im) => im.height > im.width);
  c.width = 1480;
  c.height = tall ? 1330 : 880;
  const g = c.getContext("2d");
  g.fillStyle = "#f5f0dc";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#385d52";
  g.fillRect(0, 0, 18, c.height);
  const label = (s, x, y, font, color) => {
    g.font = font + "px system-ui";
    g.fillStyle = color;
    g.fillText(s, x, y);
  };
  label("风铃谷 · Ding-Dong Valley  /  清晨观察手记", 62, 76, 29, "#587569");
  label("雾里的两种光", 58, 171, 78, "#294e43");
  const top = 228,
    w = 650,
    h = c.height - top - 168;
  images.forEach((im, i) => {
    const x = 65 + 700 * i,
      scale = Math.min(w / im.width, h / im.height),
      iw = im.width * scale,
      ih = im.height * scale;
    g.fillStyle = "#e1dfcf";
    g.fillRect(x - 3, top - 3, w + 6, h + 6);
    g.fillStyle = "#fbf7e9";
    g.fillRect(x, top, w, h);
    g.drawImage(im, x + (w - iw) / 2, top + (h - ih) / 2, iw, ih);
    label(observations[i].name, x, top + h + 65, 46, "#2b5146");
    label(observations[i].feature, x, top + h + 118, 30, "#53675a");
  });
  return c;
}
export async function openMistFieldbook({ showPanel, photos, visit, back }) {
  showPanel(
    "雾里的两种光",
    '<section class="mist-book"><div class="mist-pages" role="group" aria-label="观察照片"></div><div class="mist-view"></div><div class="mist-actions"><button data-mist-back>回到手册</button></div></section>',
  );
  const root = document.querySelector(".mist-book"),
    pages = root.querySelector(".mist-pages"),
    view = root.querySelector(".mist-view"),
    actions = root.querySelector(".mist-actions");
  root.querySelector("[data-mist-back]").onclick = back;
  const images = await Promise.all(
    photos.map(async (source) => {
      if (!source) return null;
      const im = new Image();
      im.src = source;
      try {
        await im.decode();
        return im;
      } catch {
        return null;
      }
    }),
  );
  if (!root.isConnected) return;
  const tabs = [];
  function show(i) {
    tabs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    view.replaceChildren();
    const im = images[i],
      subject = observations[i];
    if (!im) {
      const go = document.createElement("button");
      go.textContent = subject.place;
      go.className = "primary";
      go.onclick = () => visit(i);
      view.append(go);
      return;
    }
    const c = document.createElement("canvas");
    c.width = im.width;
    c.height = im.height;
    c.tabIndex = 0;
    c.setAttribute("aria-label", subject.name + "，拖动或用方向键移动放大镜");
    const caption = document.createElement("p");
    caption.textContent = subject.feature + " · 移动放大镜看细节";
    view.append(c, caption);
    const g = c.getContext("2d"),
      radius = Math.min(im.width, im.height) * 0.18;
    let px = 0.5,
      py = i === 0 ? 0.35 : 0.5;
    function draw() {
      const x = px * c.width,
        y = py * c.height,
        z = 2.4;
      g.drawImage(im, 0, 0);
      g.save();
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.clip();
      g.translate(x, y);
      g.scale(z, z);
      g.drawImage(im, -x, -y);
      g.restore();
      g.strokeStyle = "#f8e8af";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x, y, radius, 0, 2 * Math.PI);
      g.stroke();
      g.strokeStyle = "#3e6357";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y, radius + 3, 0, 2 * Math.PI);
      g.stroke();
    }
    const move = (e) => {
      const box = c.getBoundingClientRect();
      px = restrict((e.clientX - box.left) / box.width);
      py = restrict((e.clientY - box.top) / box.height);
      draw();
    };
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      move(e);
    };
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId) || e.pointerType === "mouse")
        move(e);
    };
    c.onkeydown = (e) => {
      const d = {
        ArrowLeft: [-0.04, 0],
        ArrowRight: [0.04, 0],
        ArrowUp: [0, -0.04],
        ArrowDown: [0, 0.04],
      }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      px = restrict(px + d[0]);
      py = restrict(py + d[1]);
      draw();
    };
    draw();
  }
  for (const [i, subject] of observations.entries()) {
    const b = document.createElement("button");
    b.textContent = subject.name;
    b.onclick = () => show(i);
    pages.append(b);
    tabs.push(b);
  }
  if (images.every(Boolean)) {
    const sheet = fieldSheet(images),
      a = document.createElement("a");
    a.className = "save-art";
    a.download = "风铃谷 · Ding-Dong Valley-清晨观察手记.png";
    a.textContent = "保存双景观察卡";
    sheet.toBlob((blob) => {
      if (!blob || !root.closest("dialog[open]")) return;
      const url = URL.createObjectURL(blob);
      a.href = url;
      actions.append(a);
      const observer = new MutationObserver(() => {
        if (!root.isConnected || !root.closest("dialog[open]")) {
          URL.revokeObjectURL(url);
          observer.disconnect();
        }
      });
      observer.observe(root.closest("dialog"), {
        attributes: true,
        childList: true,
        subtree: true,
        attributeFilter: ["open"],
      });
    }, "image/png");
  }
  show(images[0] ? 0 : 1);
}
