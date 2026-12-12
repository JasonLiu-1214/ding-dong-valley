const scenes = {
  plane: { name: "云上飞机", reply: "飞机划过我家屋顶时，我也在窗边挥手呢！" },
  kite: {
    name: "山顶风筝",
    reply: "风把山顶的铃声送过来了。下次我们一起牵风筝吧！",
  },
  snow: { name: "冬日雪人", reply: "我找到一颗松果，正好可以给雪人当纽扣！" },
};
const seals = {
  heart: ["爱心", "#bc5061"],
  leaf: ["叶子", "#387659"],
  star: ["星星", "#a26b28"],
};
const key = "zoo-topia.river-post.v1";
const draftKey = key + ".draft";
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

function load(id) {
  try {
    return JSON.parse(localStorage.getItem(id));
  } catch {
    return null;
  }
}
function write(id, value) {
  try {
    localStorage.setItem(id, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function validLetter(value) {
  if (!Object.hasOwn(scenes, value?.scene) || !Array.isArray(value.marks))
    return null;
  const marks = value.marks
    .filter(
      (m) =>
        Object.hasOwn(seals, m?.seal) &&
        Number.isFinite(m.x) &&
        Number.isFinite(m.y),
    )
    .slice(0, 6)
    .map(({ seal, x, y }) => ({
      seal,
      x: clamp(x, 9, 91),
      y: clamp(y, 12, 88),
    }));
  return { scene: value.scene, marks };
}
function readAlbum() {
  const stored = load(key);
  return Array.isArray(stored)
    ? stored
        .map(validLetter)
        .filter((v) => v?.marks.length)
        .slice(-3)
    : [];
}
const sealIcon = (seal) =>
  `<i aria-hidden="true" style="--seal:${seals[seal][1]};--icon:url(/icons/${seal}.svg)"></i>`;
function postcard(letter) {
  const scene = scenes[letter.scene];
  const marks = letter.marks
    .map(
      ({ seal, x, y }) =>
        `<span class="ink-seal" style="left:${x}%;top:${y}%">${sealIcon(seal)}</span>`,
    )
    .join("");
  return `<span class="mail-picture"><img alt="" src="/rebuilt/game-covers/${letter.scene}.webp"></span>
    <span class="mail-address"><b>给溪边的小兔</b><span>兔芽寄</span></span>
    <span class="mail-frank" aria-hidden="true">兔芽邮局</span>${marks}`;
}

export function makeRiverPost() {
  let album = readAlbum();
  let draft = validLetter(load(draftKey)) || { scene: "plane", marks: [] };
  let chosenSeal = "heart";
  let onShip = false;

  function edit(showPanel, depart) {
    const paperChoices = Object.entries(scenes)
      .map(
        ([id, s]) =>
          `<button type="button" data-paper="${id}">${s.name}</button>`,
      )
      .join("");
    const inkChoices = Object.entries(seals)
      .map(
        ([id, [name]]) =>
          `<button type="button" data-seal="${id}">${sealIcon(id)}${name}</button>`,
      )
      .join("");
    showPanel(
      "河岸邮局",
      `<div class="river-post">
      <div class="mail-options" role="group" aria-label="选明信片">${paperChoices}</div>
      <button type="button" class="mail-card" data-ink-pad aria-label="在明信片上盖邮戳"></button>
      <div class="mail-options" role="group" aria-label="选邮戳">${inkChoices}</div>
      <div class="mail-bottom"><span data-ink-count role="status"></span><button data-mail-undo>撤回一枚</button><button class="primary" data-mail-go>坐船送信</button></div>
    </div>`,
    );
    const root = document.querySelector(".river-post");
    const pad = root.querySelector("[data-ink-pad]");
    const undo = root.querySelector("[data-mail-undo]");
    const go = root.querySelector("[data-mail-go]");
    const refresh = () => {
      pad.innerHTML = postcard(draft);
      root
        .querySelectorAll("[data-paper]")
        .forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            String(b.dataset.paper === draft.scene),
          ),
        );
      root
        .querySelectorAll("[data-seal]")
        .forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.seal === chosenSeal)),
        );
      undo.disabled = go.disabled = !draft.marks.length;
      root.querySelector("[data-ink-count]").textContent = draft.marks.length
        ? draft.marks.length + " / 6 枚邮戳"
        : "轻点卡片盖邮戳";
    };
    const changed = () => {
      write(draftKey, draft);
      refresh();
    };
    root.querySelectorAll("[data-paper]").forEach(
      (b) =>
        (b.onclick = () => {
          draft.scene = b.dataset.paper;
          changed();
        }),
    );
    root.querySelectorAll("[data-seal]").forEach(
      (b) =>
        (b.onclick = () => {
          chosenSeal = b.dataset.seal;
          refresh();
        }),
    );
    pad.onclick = (event) => {
      if (draft.marks.length >= 6) return;
      const r = pad.getBoundingClientRect();
      // Keyboard activation lays stamps across the card in reading order.
      const i = draft.marks.length;
      const x = event.detail
        ? ((event.clientX - r.left - pad.clientLeft) / pad.clientWidth) * 100
        : 16 + (i % 3) * 30;
      const y = event.detail
        ? ((event.clientY - r.top - pad.clientTop) / pad.clientHeight) * 100
        : 27 + Math.floor(i / 3) * 41;
      draft.marks.push({
        seal: chosenSeal,
        x: clamp(x, 9, 91),
        y: clamp(y, 12, 88),
      });
      changed();
    };
    undo.onclick = () => {
      draft.marks.pop();
      changed();
    };
    go.onclick = () => {
      if (draft.marks.length) {
        onShip = true;
        depart();
      }
    };
    refresh();
  }
  function deliver() {
    if (!onShip) return null;
    onShip = false;
    const letter = draft;
    const combined = new Map(
      [...album, ...readAlbum(), letter].map((v) => [v.scene, v]),
    );
    album = [...combined.values()];
    const saved = write(key, album);
    if (saved) {
      draft = { scene: letter.scene, marks: [] };
      write(draftKey, draft);
    }
    return { letter, saved };
  }
  function reply(receipt, showPanel, closePanel) {
    const { letter, saved } = receipt;
    showPanel(
      "小兔的回信",
      `<div class="river-post"><div class="mail-card" role="img" aria-label="${scenes[letter.scene].name}明信片，${letter.marks.length}枚邮戳">${postcard(letter)}</div>
      <p class="mail-reply">“${scenes[letter.scene].reply}”</p>
      <div class="mail-bottom"><span>${saved ? "回信已放进游园手册" : "回信保留在本次游园"}</span><button class="primary" data-mail-close>收好回信</button></div></div>`,
    );
    document.querySelector("[data-mail-close]").onclick = closePanel;
  }
  function appendAlbum(body) {
    if (!album.length) return;
    const book = document.createElement("section");
    book.className = "river-post mail-album";
    book.innerHTML =
      "<h3>溪边小兔的回信</h3>" +
      album
        .map(
          (letter) =>
            `<figure data-mail-scene="${letter.scene}"><div class="mail-card" role="img" aria-label="${scenes[letter.scene].name}明信片，${letter.marks.length}枚邮戳">${postcard(letter)}</div><figcaption>${scenes[letter.scene].reply}</figcaption></figure>`,
        )
        .join("");
    body.append(book);
  }
  return {
    edit,
    deliver,
    reply,
    appendAlbum,
    async picture(id) {
      const letter = album.find((item) => item.scene === id);
      if (!letter) throw new Error("Unknown postcard");
      const { printLetter } = await import("./print-letter.js");
      return printLetter(letter, scenes[id], seals);
    },
    cancel() {
      onShip = false;
    },
    get traveling() {
      return onShip;
    },
  };
}
