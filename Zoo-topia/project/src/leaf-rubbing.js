import { leaves, leafShape } from "./leaf-specimens.js";
import { openLeafBag } from "./leaf-trail.js";
import { seeded } from "./rebuilt/sculpt.js";

const width = 560,
  height = 360;
const crayons = [
  ["砖红", "#ae543f"],
  ["金黄", "#b78328"],
  ["苔绿", "#56724f"],
  ["靛蓝", "#4e7189"],
];
const albumKey = "zoo-topia.leaf-album.v1";

function sheet() {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function specimen(kind, recipient) {
  const plate = sheet(),
    ctx = plate.getContext("2d", { willReadFrequently: true });
  if (recipient) {
    const tail = recipient === "squirrel";
    ctx.translate(tail ? 220 : 278, tail ? 183 : 194);
    ctx.rotate(tail ? -.45 : -.85);
    ctx.scale(tail ? .73 : .56, tail ? .73 : .56);
  } else ctx.translate(width / 2, height * .52);
  const { outline, veins, stemBase } = leafShape(kind);
  ctx.fillStyle = "rgba(0,0,0,.48)";
  ctx.fill(outline);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "#171717";
  ctx.stroke(outline);
  ctx.save();
  ctx.clip(outline);
  ctx.lineWidth = 2;
  ctx.stroke(veins);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(0, stemBase);
  ctx.quadraticCurveTo(4, 119, -10, 145);
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.stroke();
  const data = ctx.getImageData(0, 0, width, height),
    rng = seeded(79);
  const sites = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4 + 3,
        a = data.data[i];
      if (!a) continue;
      if (x % 18 === 9 && y % 18 === 9 && a > 90) sites.push([x, y]);
      const grain = rng();
      data.data[i] = grain < 0.12 ? 0 : Math.round(a * (0.36 + 0.64 * grain));
    }
  ctx.putImageData(data, 0, 0);
  return { plate, sites };
}

function stencil(plate, color) {
  const c = sheet(),
    ctx = c.getContext("2d");
  ctx.drawImage(plate, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  return c;
}

function illustrate(ctx, recipient) {
  function oval(x, y, rx, ry, color, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  const squirrel = recipient === "squirrel";
  ctx.strokeStyle = "#cbad84";
  ctx.setLineDash([5, 6]);
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.setLineDash([]);
  ctx.font = "19px serif";
  ctx.fillStyle = "#694e39";
  ctx.fillText(squirrel ? "给松鼠" : "给知更鸟", 32, 49);
  ctx.fillText("小兔 寄", 454, 327);
  oval(306, 267, 88, 7, "#d9c9a5");
  if (squirrel) {
    oval(306, 220, 44, 49, "#be774b", .16);
    oval(338, 162, 10, 24, "#994f37", -.18);
    oval(318, 161, 10, 21, "#b16b46", -.3);
    oval(336, 184, 33, 28, "#cc8957");
    oval(358, 195, 18, 12, "#f0d0a0");
    oval(373, 190, 4, 3, "#533d33");
    oval(345, 180, 3, 4, "#352e2a");
    oval(329, 257, 23, 9, "#a86243");
  } else {
    ctx.fillStyle = "#866447";
    ctx.fillRect(295, 240, 4, 24);
    ctx.fillRect(309, 238, 4, 26);
    oval(289, 204, 57, 45, "#b8ae83", -.25);
    oval(326, 176, 32, 34, "#ba8057");
    oval(336, 184, 20, 19, "#d99561");
    oval(341, 166, 4, 4, "#352e2a");
    ctx.beginPath();
    ctx.moveTo(355, 172); ctx.lineTo(373, 177); ctx.lineTo(355, 182);
    ctx.fillStyle = "#76573b"; ctx.fill();
  }
}
function paper(kind, recipient) {
  const spec = specimen(kind, recipient),
    image = sheet(),
    ctx = image.getContext("2d");
  ctx.fillStyle = "#fff4dd";
  ctx.fillRect(0, 0, width, height);
  const rng = seeded(119);
  for (let i = 0; i < 4600; i++) {
    ctx.fillStyle = i % 2 ? "#ac957023" : "#fffef3b0";
    ctx.fillRect(rng() * width, rng() * height, 1 + rng() * 1.6, 1);
  }
  if (recipient) illustrate(ctx, recipient);
  ctx.globalAlpha = 0.18;
  ctx.drawImage(spec.plate, 0, 0);
  ctx.globalAlpha = 1;
  return {
    ...spec,
    image,
    ctx,
    inks: new Map(),
    touched: new Set(),
    dirty: false,
  };
}

function readAlbum() {
  const saved = JSON.parse(localStorage.getItem(albumKey) || "[]");
  if (!Array.isArray(saved)) throw new Error("Invalid leaf album");
  return saved;
}

export function leafPictures() {
  let cards;
  try {
    cards = readAlbum().filter(
      (c) =>
        Object.hasOwn(leaves, c?.kind) &&
        c.image?.startsWith("data:image/jpeg;base64,"),
    );
  } catch {
    return [];
  }
  return cards;
}
export function appendLeafAlbum(parent) {
  const cards=leafPictures();
  if (!cards.length) return;
  const heading = document.createElement("h3");
  heading.textContent = "我的树叶拓印";
  const wall = document.createElement("div");
  wall.className = "leaf-album";
  for (const c of [...cards].reverse()) {
    const fig = document.createElement("figure"),
      img = new Image(),
      cap = document.createElement("figcaption");
    img.loading = "lazy";
    img.alt = leaves[c.kind].name + "拓印";
    img.src = c.image;
    cap.textContent = leaves[c.kind].name;
    fig.append(img, cap);
    wall.append(fig);
  }
  parent.append(heading, wall);
}

// A child can leave the table to look around and come back to unfinished sheets.
const unfinished = new Map();
let lastLeaf;
export function openLeafRubbing(showPanel, { bag, onCollection, close, recent, writeLetter }) {
  const discovered = bag.specimens;
  function addMailButton() {
    const button = document.createElement("button");
    button.textContent = "给小动物写信";
    button.onclick = writeLetter;
    document.querySelector("#sheetbody .leaf-specimens, #sheetbody .leaf-bag-header").append(button);
  }
  function open(id) {
    openStudio(showPanel, onCollection, id, discovered, showBag);
    addMailButton();
  }
  function showBag() {
    openLeafBag(showPanel, bag, leafPictures(), { close, openStudio: open });
    addMailButton();
  }
  const initial = recent || lastLeaf || discovered[0]?.id;
  if (initial) open(initial);
  else showBag();
}

const letterDrafts = new Map();
export function openLeafLetter(showPanel, bag, home, back, seal) {
  if (!letterDrafts.has(home.recipient)) letterDrafts.set(home.recipient, new Map());
  openStudio(showPanel, null, bag.specimens[0].id, bag.specimens, back, {home, seal});
}
function openStudio(showPanel, onCollection, initialKind, discovered, showBag, letter) {
  const drafts = letter ? letterDrafts.get(letter.home.recipient) : unfinished;
  for (const [id, draft] of drafts) if (!draft.dirty) drafts.delete(id);
  showPanel(
    letter ? "给" + letter.home.animal + "的画信" : "树叶拓印",
    `<section class="rubbing">
    <div class="leaf-specimens"><button type="button" data-leaf-bag>‹ ${letter ? "收信人" : "叶袋"}</button>
    <label>已发现的叶子
      <span class="leaf-picker"><select aria-label="选择已发现的叶子"></select></span>
    </label></div>
    <canvas width="${width}" height="${height}" tabindex="0" aria-label="拓印纸，拖动涂擦，或按空格拓一笔"></canvas>
    <div class="leaf-tools"><div class="leaf-crayons" role="group" aria-label="选择蜡笔"></div>
    <button type="button" data-rub>拓一笔</button></div>
    <div class="leaf-save"><p aria-live="polite">在纸上来回擦一擦，看看叶脉。</p><button class="primary" data-keep disabled>${letter ? "装进信封" : "收入手册"}</button></div>
  </section>`,
  );
  const root = document.querySelector("#sheetbody .rubbing"),
    canvas = root.querySelector("canvas");
  const display = canvas.getContext("2d");
  const message = root.querySelector(".leaf-save p"),
    keep = root.querySelector("[data-keep]");
  let kind = initialKind,
    color,
    active = null,
    previous = null,
    wrote = false;
  const draft = () => drafts.get(kind);
  function draw() {
    display.drawImage(draft().image, 0, 0);
    keep.disabled = !draft().dirty;
  }
  function select(kindId) {
    active = null;
    previous = null;
    kind = lastLeaf = kindId;
    color = drafts.get(kind)?.ink ?? crayons[kind === "ginkgo" ? 1 : kind === "maple" ? 0 : 2][1];
    if (!drafts.has(kind)) drafts.set(kind, paper(kind, letter?.home.recipient));
    picker.value = kind;
    root
      .querySelectorAll("[data-ink]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.ink === color)),
      );
    message.textContent = draft().dirty
      ? "可以换支蜡笔，接着拓。"
      : "在纸上来回擦一擦，看看叶脉。";
    wrote = false;
    draw();
  }
  root.querySelector("[data-leaf-bag]").onclick = showBag;
  const picker = root.querySelector("select");
  for (const leaf of discovered) picker.add(new Option(leaf.name, leaf.id));
  picker.onchange = () => select(picker.value);
  for (const [label, value] of crayons) {
    const b = document.createElement("button");
    b.dataset.ink = value;
    b.title = label;
    b.setAttribute("aria-label", label + "蜡笔");
    b.style.setProperty("--ink", value);
    b.onclick = () => {
      color = draft().ink = value;
      root
        .querySelectorAll("[data-ink]")
        .forEach((p) => p.setAttribute("aria-pressed", String(p === b)));
    };
    root.querySelector(".leaf-crayons").append(b);
  }
  function rub(a, b) {
    const d = draft(),
      dx = b.x - a.x,
      dy = b.y - a.y,
      len = dx * dx + dy * dy,
      r = 30;
    let onLeaf = false;
    for (let i = 0; i < d.sites.length; i++) {
      const [x, y] = d.sites[i];
      const t = len
        ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len))
        : 0;
      if ((x - a.x - dx * t) ** 2 + (y - a.y - dy * t) ** 2 <= r * r) {
        onLeaf = true;
        d.touched.add(i);
      }
    }
    if (!onLeaf) return;
    if (!d.inks.has(color))
      d.inks.set(
        color,
        d.ctx.createPattern(stencil(d.plate, color), "no-repeat"),
      );
    const ctx = d.ctx;
    ctx.strokeStyle = ctx.fillStyle = d.inks.get(color);
    ctx.lineWidth = 2 * r;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (len) {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else {
      ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    d.dirty = true;
    if (!wrote) {
      message.textContent = letter ? "画好了就装进信封吧。" : "换个颜色试试，也可以收入手册。";
      wrote = true;
    }
    draw();
  }
  const coords = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * width) / rect.width,
      y: ((e.clientY - rect.top) * height) / rect.height,
    };
  };
  canvas.onpointerdown = (e) => {
    if (active !== null || e.button !== 0) return;
    active = e.pointerId;
    canvas.setPointerCapture(active);
    previous = coords(e);
    rub(previous, previous);
  };
  canvas.onpointermove = (e) => {
    if (active !== e.pointerId) return;
    const next = coords(e);
    rub(previous, next);
    previous = next;
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.pointerId === active) {
          active = null;
          previous = null;
        }
      };
  function guidedStroke() {
    const d = draft(),
      i = d.sites.findIndex((_, i) => !d.touched.has(i));
    const [x, y] = d.sites[i < 0 ? Math.floor(d.sites.length / 2) : i];
    rub({ x: x - 67, y: y + 10 }, { x: x + 67, y: y - 10 });
  }
  root.querySelector("[data-rub]").onclick = guidedStroke;
  canvas.onkeydown = (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      guidedStroke();
    }
  };
  keep.onclick = () => {
    const d = draft();
    if (!d.dirty) return;
    try {
      if (letter) {
        letter.seal(kind, d.image.toDataURL("image/jpeg", .84));
        drafts.delete(kind);
        return;
      }
      const cards = readAlbum();
      cards.push({ kind, image: d.image.toDataURL("image/jpeg", 0.78) });
      localStorage.setItem(albumKey, JSON.stringify(cards));
      if (new Set(cards.filter(c => Object.hasOwn(leaves, c?.kind)).map(c => c.kind)).size >= 3)
        onCollection();
      d.dirty = false;
      keep.disabled = true;
      wrote = false;
      message.textContent = leaves[kind].name + "拓印已收入游园手册";
    } catch {
      message.textContent = "浏览器没能保存，拓印还在纸上。";
    }
  };
  select(kind);
}
