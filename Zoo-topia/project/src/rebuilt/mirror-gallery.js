import { renderGlass, validGlass } from "./mirror-glass.js";
const prefix = "zoo-topia.mirror-art.",
  mountKey = "zoo-topia.museum-rosette.v1",
  memory = new Map();
let localMount = null;
const parse = (s) => {
  try {
    const r = JSON.parse(s);
    if (
      r &&
      typeof r.id === "string" &&
      typeof r.name === "string" &&
      Number.isFinite(r.time) &&
      validGlass(r.glass)
    )
      return r;
  } catch {}
  return null;
};
export function glassWorks() {
  const rows = new Map(memory);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(prefix)) continue;
      const item = parse(localStorage.getItem(k));
      if (item) rows.set(item.id, item);
    }
  } catch {}
  return [...rows.values()].sort(
    (a, b) => b.time - a.time || b.id.localeCompare(a.id),
  );
}
export function saveGlass(name, glass) {
  const id =
      globalThis.crypto?.randomUUID?.() ??
      Date.now().toString(36) + Math.random().toString(36).slice(2),
    time = Date.now();
  const item = {
    id,
    name: name.trim().slice(0, 25) || glass.count + "瓣花窗",
    glass,
    time,
  };
  memory.set(id, item);
  let saved = true;
  try {
    localStorage.setItem(prefix + id, JSON.stringify(item));
  } catch {
    saved = false;
  }
  return { item, saved };
}
export function glassOnDisplay() {
  try {
    return localMount ?? parse(localStorage.getItem(mountKey));
  } catch {
    return localMount;
  }
}
export function mountGlass(item) {
  let saved = true;
  localMount = item;
  try {
    localStorage.setItem(mountKey, JSON.stringify(item));
  } catch {
    saved = false;
  }
  window.dispatchEvent(new Event("park-mirror-display"));
  return saved;
}
export function listenGlass(fn) {
  window.addEventListener("park-mirror-display", fn);
  window.addEventListener("storage", (e) => {
    if (e.key === mountKey || e.key === null) {
      localMount = null;
      fn();
    }
  });
}
export function glassPicture(glass, size = 1000) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  renderGlass(c, glass);
  return c;
}
export function mirrorLibrary({ showPanel, closePanel, open, hang }) {
  let page = 0;
  function show() {
    const rows = glassWorks();
    page = Math.max(0, Math.min(page, Math.ceil(rows.length / 6) - 1));
    showPanel(
      "我的万花窗",
      rows.length
        ? '<div class="mirror-works"></div><div class="mirror-pager"></div>'
        : "<p>在筒里转出喜欢的花纹，就可以把它收进这里。</p>",
    );
    const grid = document.querySelector(".mirror-works");
    if (!grid) return;
    for (const item of rows.slice(page * 6, page * 6 + 6)) {
      const b = document.createElement("button"),
        title = document.createElement("span");
      b.type = "button";
      title.textContent = item.name;
      b.append(glassPicture(item.glass, 192), title);
      b.onclick = () => detail(item);
      grid.append(b);
    }
    const pager = document.querySelector(".mirror-pager");
    for (const [label, inc] of [
      ["上一页", -1],
      ["下一页", 1],
    ]) {
      if (page + inc < 0 || (page + inc) * 6 >= rows.length) continue;
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => {
        page += inc;
        show();
      };
      pager.append(b);
    }
  }
  function detail(item) {
    showPanel(
      item.name,
      '<div class="mirror-detail"><canvas width="1200" height="1200"></canvas><div><button data-mirror-mount>挂到展台</button><button data-mirror-edit>用这幅接着做</button><a class="save-art" download="我的万花窗.png">保存图片</a><button data-mirror-back>回到作品册</button></div></div>',
    );
    const root = document.querySelector(".mirror-detail"),
      c = root.querySelector("canvas");
    c.setAttribute("aria-label", item.name);
    renderGlass(c, item.glass);
    root.querySelector("a").href = c.toDataURL("image/png");
    root.querySelector("[data-mirror-mount]").onclick = () => {
      closePanel();
      hang(item);
    };
    root.querySelector("[data-mirror-edit]").onclick = () => {
      closePanel();
      open(item);
    };
    root.querySelector("[data-mirror-back]").onclick = show;
  }
  return { show, detail };
}
