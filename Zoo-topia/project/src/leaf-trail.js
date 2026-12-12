import "./leaf-trail.css";
import { habitats, leaves, leafThumbnail } from "./leaf-specimens.js";

const discoveryKey = "zoo-topia.leaf-discoveries.v1";
const all = Object.values(leaves);

function storedFinds() {
  try {
    const ids = JSON.parse(localStorage.getItem(discoveryKey) || "[]");
    return Array.isArray(ids) ? ids.filter(id => Object.hasOwn(leaves, id)) : [];
  } catch {
    return [];
  }
}

export function makeLeafBag(prints) {
  const found = new Set([...storedFinds(), ...prints.map(c => c.kind)]);
  return {
    has: id => found.has(id),
    get total() { return all.length; },
    get size() { return found.size; },
    get specimens() { return all.filter(leaf => found.has(leaf.id)); },
    pick(id) {
      if (!Object.hasOwn(leaves, id) || found.has(id)) return null;
      for (const previous of storedFinds()) found.add(previous);
      found.add(id);
      try {
        localStorage.setItem(discoveryKey, JSON.stringify([...found]));
        return { saved: true };
      } catch {
        return { saved: false };
      }
    },
  };
}

export function openLeafBag(showPanel, bag, cards, { close, openStudio }) {
  const printed = new Set(cards.map(c => c.kind));
  showPanel("叶袋", `<section class="leaf-bag">
    <div class="leaf-bag-header">
      <b>已收集 ${bag.size}/${bag.total} · 已拓印 ${printed.size}</b>
      <button data-leaf-walk>回小径</button>
    </div>
    <div class="leaf-pages"></div>
  </section>`);
  const root = document.querySelector("#sheetbody .leaf-bag");
  root.querySelector("[data-leaf-walk]").onclick = close;
  habitats.forEach(({name, group}, index) => {
    const specimens = all.filter(leaf => leaf.habitat === index);
    const heading = document.createElement("h3");
    heading.textContent = `${group} · ${name} · ${specimens.filter(leaf => bag.has(leaf.id)).length}/10`;
    const grid = document.createElement("div");
    grid.className = "leaf-book-grid";
    for (const leaf of specimens) {
      const known = bag.has(leaf.id);
      const card = document.createElement(known && openStudio ? "button" : "div");
      card.className = "leaf-card";
      card.toggleAttribute("data-unknown", !known);
      card.toggleAttribute("data-printed", printed.has(leaf.id));
      if (known) card.title = leaf.clue;
      const img = new Image();
      img.alt = "";
      img.src = leafThumbnail(leaf.id);
      const label = document.createElement("span");
      label.textContent = known ? leaf.name : "待发现";
      card.append(img, label);
      if (known && openStudio) {
        card.setAttribute("aria-label", `${leaf.name}，${printed.has(leaf.id) ? "已拓印" : "待拓印"}`);
        card.onclick = () => openStudio(leaf.id);
      }
      grid.append(card);
    }
    root.querySelector(".leaf-pages").append(heading, grid);
  });
}
