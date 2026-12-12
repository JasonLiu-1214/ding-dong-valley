import {
  bookPicture,
  loadBook,
  shelf,
  writeBook,
} from "./travel-book-store.js";
import { covers, offlineBook } from "./travel-book-print.js";
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(host, label, run) {
  const b = el("button", label);
  b.type = "button";
  b.onclick = run;
  host.append(b);
  return b;
}
function picture(src, alt) {
  const img = el("img");
  img.src = src;
  img.alt = alt;
  img.decoding = "async";
  return img;
}
const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
const storyTitle = (s) => s.trim().slice(0, 30) || "我的游园绘本";

export function makeTravelBooks({
  showPanel,
  shoot,
  camera,
  works,
  stamp,
  playTV,
  narrate,
}) {
  let current, downloadURL;
  function release() {
    if (downloadURL) {
      URL.revokeObjectURL(downloadURL);
      downloadURL = null;
    }
  }
  function message(text) {
    const n = document.querySelector(".travel-book [role=status]");
    if (n) n.textContent = text;
  }
  function session(book, pictures = new Map()) {
    return {
      book,
      pictures,
      at: 0,
      version: 0,
      written: 0,
      changes: new Map(),
      pending: null,
    };
  }
  function fresh() {
    return session({
      id: uid(),
      title: "我的游园绘本",
      color: 0,
      state: "draft",
      rev: 0,
      pages: [],
      updated: Date.now(),
      thumb: null,
    });
  }
  async function flush(s) {
    if (s.pending) return s.pending;
    const run = async () => {
      while (s.version > s.written) {
        const v = s.version,
          updates = new Map(s.changes),
          b = s.book;
        const snapshot = {
          ...b,
          pages: b.pages.map((p) => ({ ...p })),
          title: storyTitle(b.title),
          updated: Date.now(),
          thumb: s.pictures.get(b.pages[0]?.id)?.thumb ?? null,
        };
        try {
          b.rev = await writeBook(snapshot, b.rev, updates);
        } catch (e) {
          if (e.name !== "BookConflict") throw e;
          b.id = uid();
          b.rev = 0;
          s.changes = new Map(s.pictures);
          continue;
        }
        for (const [id, pic] of updates)
          if (s.changes.get(id) === pic) s.changes.delete(id);
        s.written = v;
        b.updated = snapshot.updated;
        b.thumb = snapshot.thumb;
      }
      return true;
    };
    s.pending = run()
      .catch((e) => {
        if (current === s) message(e.message || "暂时没能保存绘本。");
        return false;
      })
      .finally(() => {
        s.pending = null;
      });
    return s.pending;
  }
  function changed(s) {
    s.version++;
    return flush(s);
  }
  function shell(title, html) {
    showPanel(
      title,
      '<div class="travel-book">' +
        html +
        '<p role="status" class="book-message"></p></div>',
    );
    return document.querySelector(".travel-book");
  }
  async function library() {
    const previous = current;
    if (previous && !(await flush(previous))) return;
    const r = shell(
      "我的游园绘本",
      '<div class="book-tools"><button data-new-book class="primary">做一本新书</button></div><div class="book-shelf"></div>',
    );
    r.querySelector("[data-new-book]").onclick = () => {
      current = fresh();
      editor(current);
    };
    const grid = r.querySelector(".book-shelf");
    try {
      const books = await shelf();
      if (!r.isConnected) return;
      if (!books.length) {
        current = fresh();
        editor(current);
        return;
      }
      for (const b of books) {
        const card = button(grid, "", async () => {
          try {
            const loaded = await loadBook(b.id);
            if (!r.isConnected || !loaded) return;
            current = session(loaded.book, loaded.pictures);
            if (b.state === "bound") reader(current, 0);
            else editor(current);
          } catch {
            message("这本书暂时没能打开。");
          }
        });
        card.className = "book-spine";
        card.style.setProperty(
          "--binding",
          covers[b.color]?.paint ?? covers[0].paint,
        );
        if (b.thumb) card.append(picture(b.thumb, ""));
        card.append(
          el("strong", b.title),
          el(
            "small",
            (b.state === "draft" ? "草稿 · " : "") + b.pages.length + " 页",
          ),
        );
      }
    } catch {
      message("书架暂时打不开，还可以做书并下载到本机。");
    }
  }
  async function appendPhoto(s, source, title, active = () => true) {
    if (s.book.pages.length >= 8) return;
    const pic = await bookPicture(source);
    if (!active() || s !== current) return;
    const page = { id: uid(), caption: (title || "").slice(0, 80) };
    s.pictures.set(page.id, pic);
    s.changes.set(page.id, pic);
    s.book.pages.push(page);
    s.at = s.book.pages.length - 1;
    const pending = changed(s);
    editor(s);
    await pending;
  }
  function capture(s) {
    shoot(async (photo, blob) => {
      if (current === s)
        try {
          await appendPhoto(s, blob, photo.title);
        } catch {
          editor(s);
          message("这张照片暂时放不进书里。");
        }
    });
  }
  function choose(s) {
    const r = shell(
      "选一张照片",
      '<div class="book-tools"><button data-back>回编辑台</button><button data-camera class="primary">现在拍一张</button></div><div class="book-sources"></div>',
    );
    r.querySelector("[data-back]").onclick = () => editor(s);
    r.querySelector("[data-camera]").onclick = () => capture(s);
    const host = r.querySelector(".book-sources");
    let busy = false;
    function group(title) {
      host.append(el("h3", title));
      const grid = el("div", null, "book-picker-grid");
      host.append(grid);
      return grid;
    }
    function item(grid, title, thumb, source) {
      const b = button(grid, "", async () => {
        if (busy) return;
        busy = true;
        try {
          const data = await source();
          if (r.isConnected)
            await appendPhoto(s, data, title, () => r.isConnected);
        } catch {
          if (r.isConnected) message("这张照片暂时打不开。");
        } finally {
          busy = false;
        }
      });
      const img = picture(thumb, "");
      img.loading = "lazy";
      b.append(img, el("span", title));
    }
    for (const [title, entries] of works()) {
      if (!entries.length) continue;
      const grid = group(title);
      for (const entry of entries)
        item(grid, entry.title, entry.image, () => entry.image);
    }
    let albumGrid, more;
    async function roll(before) {
      try {
        const page = await camera.list(before);
        if (!r.isConnected) return;
        more?.remove();
        if (page.rows.length) {
          albumGrid ??= group("随拍相册");
          for (const p of page.rows)
            item(albumGrid, p.title, p.thumb, () => camera.original(p.id));
        }
        if (page.more)
          more = button(host, "更多随拍", () => roll(page.rows.at(-1).id));
        if (!host.children.length) message("拍一张乐园照片，就有了第一页。");
      } catch {
        if (r.isConnected) message("随拍相册暂时打不开。");
      }
    }
    roll();
  }
  function editor(s) {
    const b = s.book,
      total = b.pages.length;
    s.at = Math.max(0, Math.min(s.at, total - 1));
    const selected = b.pages[s.at];
    const r = shell(
      "绘本编辑台",
      '<div class="book-heading"><label>书名<input maxlength="30" data-title></label><div class="book-swatches" role="group" aria-label="封面颜色"></div></div><div class="book-edit-page"></div><div class="book-strip" role="group" aria-label="选择书页"></div><div class="book-tools"><button data-shelf>回书架</button><button data-add>加一页</button><button data-bind class="primary">装订成书</button></div>',
    );
    r.style.setProperty("--binding", covers[b.color].paint);
    const title = r.querySelector("[data-title]");
    title.value = b.title;
    title.oninput = () => {
      b.title = title.value;
      changed(s);
    };
    const swatches = r.querySelector(".book-swatches");
    covers.forEach((c, i) => {
      const sw = button(swatches, "", () => {
        b.color = i;
        r.style.setProperty("--binding", c.paint);
        [...swatches.children].forEach((n, j) =>
          n.setAttribute("aria-pressed", String(j === i)),
        );
        changed(s);
      });
      sw.style.setProperty("--paint", c.paint);
      sw.title = c.name;
      sw.setAttribute("aria-label", c.name);
      sw.setAttribute("aria-pressed", String(i === b.color));
    });
    const page = r.querySelector(".book-edit-page");
    if (selected) {
      page.append(
        picture(
          s.pictures.get(selected.id).data,
          selected.caption || "这一页的照片",
        ),
      );
      const side = el("div");
      page.append(side);
      side.append(el("small", "第 " + (s.at + 1) + " 页"));
      const caption = el("textarea");
      caption.maxLength = 80;
      caption.value = selected.caption;
      caption.setAttribute("aria-label", "这一页的故事");
      caption.placeholder = "给这一页写句话";
      caption.oninput = () => {
        selected.caption = caption.value;
        changed(s);
      };
      side.append(caption);
      const row = el("div", null, "book-order");
      side.append(row);
      function move(d) {
        const end = s.at + d;
        if (!b.pages[end]) return;
        [b.pages[s.at], b.pages[end]] = [b.pages[end], b.pages[s.at]];
        s.at = end;
        changed(s);
        editor(s);
      }
      button(row, "往前移", () => move(-1)).disabled = s.at === 0;
      button(row, "往后移", () => move(1)).disabled = s.at === total - 1;
      button(row, "取出这页", () => {
        const at = s.at,
          pic = s.pictures.get(selected.id);
        b.pages.splice(at, 1);
        s.pictures.delete(selected.id);
        s.changes.set(selected.id, null);
        changed(s);
        editor(s);
        const status = document.querySelector(".travel-book .book-message");
        status.append("书页已取出。");
        button(status, "撤销", () => {
          b.pages.splice(at, 0, selected);
          s.pictures.set(selected.id, pic);
          s.changes.set(selected.id, pic);
          s.at = at;
          changed(s);
          editor(s);
        });
      });
    } else {
      const empty = button(page, "选一张作封面", () => choose(s));
      empty.className = "empty-book";
    }
    const strip = r.querySelector(".book-strip");
    b.pages.forEach((p, i) => {
      const tile = button(strip, "", () => {
        s.at = i;
        editor(s);
      });
      tile.append(
        picture(s.pictures.get(p.id).thumb, ""),
        el("span", String(i + 1)),
      );
      tile.setAttribute("aria-label", "编辑第" + (i + 1) + "页");
      tile.setAttribute("aria-pressed", String(i === s.at));
    });
    r.querySelector("[data-shelf]").onclick = library;
    const add = r.querySelector("[data-add]");
    add.hidden = !total;
    add.disabled = total >= 8;
    add.onclick = () => choose(s);
    const bind = r.querySelector("[data-bind]");
    bind.disabled = !total;
    bind.onclick = async () => {
      bind.disabled = true;
      b.title = storyTitle(b.title);
      b.state = "bound";
      const ok = await changed(s);
      if (ok) {
        stamp("bookmaker");
        if (r.isConnected) reader(s, 0);
      } else {
        b.state = "draft";
        bind.disabled = false;
        if (r.isConnected) {
          const status = r.querySelector("[role=status]");
          button(status, "先下载绘本", () => exportBook(s, status));
        }
      }
    };
  }
  function exportBook(s, host) {
    const blob = offlineBook(s.book, s.pictures);
    release();
    downloadURL = URL.createObjectURL(blob);
    const link = el("a", "保存离线绘本", "save-art");
    link.href = downloadURL;
    link.download =
      storyTitle(s.book.title).replace(/[\\/:*?"<>|]/g, "-") + ".html";
    host.querySelector(".save-art")?.remove();
    host.append(link);
    link.click();
  }
  function reader(s, number) {
    const b = s.book,
      p = b.pages[number ? number - 1 : 0];
    if (!p) {
      editor(s);
      return;
    }
    const r = shell(
      b.title,
      '<div class="bound-page" tabindex="0"></div><div class="book-flip"></div><div class="book-tools"><button data-library>回书架</button><button data-copy>复制到编辑台</button><button data-tv>去客厅放映</button><button data-file>下载离线绘本</button><button data-read hidden><span>听这一页</span></button></div>',
    );
    const sheet = r.querySelector(".bound-page");
    sheet.style.setProperty("--binding", covers[b.color].paint);
    sheet.classList.toggle("book-front", number === 0);
    sheet.append(
      picture(s.pictures.get(p.id).data, p.caption || "游园照片"),
      el(number ? "p" : "h3", number ? p.caption : b.title),
    );
    if (!number) sheet.append(el("small", "风铃谷 · Ding-Dong Valley · 游园绘本"));
    const nav = r.querySelector(".book-flip"),
      prev = () => {
        if (number) reader(s, number - 1);
      },
      next = () => {
        if (number < b.pages.length) reader(s, number + 1);
      };
    button(nav, "上一页", prev).disabled = number === 0;
    nav.append(el("span", number ? number + " / " + b.pages.length : "封面"));
    button(nav, "下一页", next).disabled = number === b.pages.length;
    sheet.onkeydown = (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "ArrowRight") next();
        else prev();
      }
    };
    let startX;
    sheet.onpointerdown = (e) => {
      startX = e.clientX;
      sheet.setPointerCapture(e.pointerId);
    };
    sheet.onpointerup = (e) => {
      if (startX != null && Math.abs(e.clientX - startX) > 38) {
        if (e.clientX < startX) next();
        else prev();
      }
      startX = null;
    };
    sheet.onpointercancel = () => {
      startX = null;
    };
    r.querySelector("[data-tv]").onclick = () =>
      playTV(
        b.title,
        covers[b.color].paint,
        b.pages.map((page) => ({
          caption: page.caption,
          photo: s.pictures.get(page.id).data,
        })),
      );
    narrate(r.querySelector("[data-read]"), () =>
      number ? p.caption : b.title,
    );
    r.querySelector("[data-library]").onclick = library;
    r.querySelector("[data-file]").onclick = () =>
      exportBook(s, r.querySelector("[role=status]"));
    r.querySelector("[data-copy]").onclick = () => {
      const clone = fresh();
      clone.book.title = (b.title + "（副本）").slice(0, 30);
      clone.book.color = b.color;
      clone.book.pages = b.pages.map((page) => ({ ...page }));
      clone.pictures = new Map(s.pictures);
      clone.changes = new Map(s.pictures);
      current = clone;
      editor(clone);
      changed(clone);
    };
    sheet.focus({ preventScroll: true });
  }
  return { library, release };
}
