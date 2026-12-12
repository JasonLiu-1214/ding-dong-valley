const pageSize = 12;
let connection;
function database() {
  if (!connection)
    connection = new Promise((resolve, reject) => {
      const open = indexedDB.open("zoo-topia.photo-album", 1);
      open.onupgradeneeded = () => {
        const db = open.result;
        db.createObjectStore("photos", { keyPath: "id", autoIncrement: true });
        db.createObjectStore("originals");
      };
      open.onsuccess = () => {
        const db = open.result;
        db.onversionchange = () => {
          db.close();
          connection = undefined;
        };
        resolve(db);
      };
      open.onerror = () => reject(open.error);
    }).catch((e) => {
      connection = undefined;
      throw e;
    });
  return connection;
}
async function write(photo, original) {
  // WebKit private browsing can store byte buffers even when Blob staging is unavailable.
  const [db,bytes] = await Promise.all([database(),original.arrayBuffer()]);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["photos", "originals"], "readwrite");
    let id;
    const put = tx.objectStore("photos").put(photo);
    put.onsuccess = () => {
      id = put.result;
      tx.objectStore("originals").put(bytes, id);
    };
    tx.oncomplete = () => resolve(id);
    tx.onabort = () => reject(tx.error);
  });
}
async function remove(id) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["photos", "originals"], "readwrite");
    tx.objectStore("photos").delete(id);
    tx.objectStore("originals").delete(id);
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
}
async function original(id) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const q = db.transaction("originals").objectStore("originals").get(id);
    q.onsuccess = () => {
      if(q.result instanceof Blob)resolve(q.result);
      else if(q.result instanceof ArrayBuffer)resolve(new Blob([q.result],{type:"image/jpeg"}));
      else reject(new Error("Missing original"));
    };
    q.onerror = () => reject(q.error);
  });
}
async function list(before) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const q = db
      .transaction("photos")
      .objectStore("photos")
      .openCursor(before ? IDBKeyRange.upperBound(before, true) : null, "prev");
    const rows = [];
    q.onsuccess = () => {
      const c = q.result;
      if (!c || rows.length === pageSize) {
        resolve({ rows, more: !!c });
        return;
      }
      rows.push(c.value);
      c.continue();
    };
    q.onerror = () => reject(q.error);
  });
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function jpg(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Image unavailable"))),
      "image/jpeg",
      0.9,
    ),
  );
}
function scaledCanvas(source, max) {
  const scale = Math.min(1, max / Math.max(source.width, source.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(source.width * scale));
  c.height = Math.max(1, Math.round(source.height * scale));
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
  return c;
}
export function makeParkCamera({
  showPanel,
  closePanel,
  openJournal,
  requestFrame,
}) {
  let currentURL = null;
  function release() {
    if (currentURL) {
      URL.revokeObjectURL(currentURL);
      currentURL = null;
    }
  }
  function downloadLink(a, blob, title) {
    release();
    currentURL = URL.createObjectURL(blob);
    a.href = currentURL;
    a.download = "风铃谷 · Ding-Dong Valley-" + title + ".jpg";
    a.hidden = false;
  }
  function compose(source, place, onSave) {
    // WebGL's back buffer is only guaranteed to be readable in its render callback.
    const shot = scaledCanvas(source, 1920);
    showPanel(
      "游园相机",
      `<div class="park-camera">
      <div class="photo-mat"><canvas tabindex="0" aria-label="照片取景，拖动或按方向键调整位置"></canvas></div>
      <div class="camera-settings"><div class="photo-ratios" role="group" aria-label="照片画幅"><button data-ratio="0" aria-pressed="true">原画幅</button><button data-ratio="1" aria-pressed="false">方形</button><button data-ratio="1.5" aria-pressed="false">横幅</button></div>
      <label>拉近 <input type="range" min="1" max="2.5" step=".05" value="1" aria-label="取景倍率"></label></div>
      <label class="photo-name">照片名 <input maxlength="28"></label>
      <div class="camera-tools"><button class="primary" data-save-shot>收进相册</button><button data-open-roll>随拍相册</button><a class="save-art" data-local hidden>保存图片</a></div>
      <p role="status" class="photo-message"></p></div>`,
    );
    const root = document.querySelector(".park-camera"),
      preview = root.querySelector("canvas"),
      ctx = preview.getContext("2d");
    const zoom = root.querySelector('input[type="range"]'),
      name = root.querySelector(".photo-name input"),
      save = root.querySelector("[data-save-shot]"),
      status = root.querySelector(".photo-message");
    name.value = place.slice(0, 28);
    let ratio = shot.width / shot.height,
      cx = shot.width / 2,
      cy = shot.height / 2,
      sw = shot.width,
      sh = shot.height,
      drag = null,
      saving = false;
    function draw() {
      const z = Number(zoom.value);
      sw = Math.min(shot.width, shot.height * ratio) / z;
      sh = sw / ratio;
      cx = clamp(cx, sw / 2, shot.width - sw / 2);
      cy = clamp(cy, sh / 2, shot.height - sh / 2);
      const w = Math.max(
        1,
        Math.round(Math.min(shot.width, shot.height * ratio)),
      );
      const h = Math.max(1, Math.round(w / ratio));
      if (preview.width !== w || preview.height !== h) {
        preview.width = w;
        preview.height = h;
      }
      ctx.drawImage(shot, cx - sw / 2, cy - sh / 2, sw, sh, 0, 0, w, h);
    }
    draw();
    root.querySelector(".photo-ratios").onclick = (e) => {
      const b = e.target.closest("[data-ratio]");
      if (!b || saving) return;
      ratio = Number(b.dataset.ratio) || shot.width / shot.height;
      for (const option of b.parentNode.children)
        option.setAttribute("aria-pressed", String(option === b));
      draw();
    };
    zoom.oninput = draw;
    preview.onpointerdown = (e) => {
      if (saving || drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx, cy };
      preview.setPointerCapture(e.pointerId);
    };
    preview.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      const box = preview.getBoundingClientRect();
      cx = drag.cx - ((e.clientX - drag.x) * sw) / box.width;
      cy = drag.cy - ((e.clientY - drag.y) * sh) / box.height;
      draw();
    };
    preview.onlostpointercapture = preview.onpointercancel = () => {
      drag = null;
    };
    preview.onkeydown = (e) => {
      if (saving) return;
      const d = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      }[e.key];
      if (!d && e.key !== "Home") return;
      e.preventDefault();
      if (d) {
        cx += d[0] * sw * 0.065;
        cy += d[1] * sh * 0.065;
      } else {
        cx = shot.width / 2;
        cy = shot.height / 2;
      }
      draw();
    };
    root.querySelector("[data-open-roll]").onclick = () => album();
    save.onclick = async () => {
      if (saving) return;
      saving = true;
      for (const el of root.querySelectorAll("button,input"))
        el.disabled = true;
      const title = name.value.trim() || place;
      let blob;
      try {
        blob = await jpg(preview);
        const photo = {
          title,
          width: preview.width,
          height: preview.height,
          taken: Date.now(),
          thumb: scaledCanvas(preview, 300).toDataURL("image/jpeg", 0.78),
        };
        const id = await write(photo, blob);
        if (root.isConnected) {
          if(onSave)await onSave({...photo,id},blob);else detail({ ...photo, id }, blob, () => album());
        }
      } catch {
        if (root.isConnected) {
          if (blob)
            downloadLink(root.querySelector("[data-local]"), blob, title);
          status.textContent = blob
            ? "这台设备暂时存不进相册，可以先保存图片。"
            : "这张照片暂时没拍好，请再试一次。";
          for (const el of root.querySelectorAll("button,input"))
            el.disabled = false;
        }
      } finally {
        saving = false;
      }
    };
  }
  function detail(photo, blob, back) {
    showPanel(
      photo.title,
      `<div class="roll-detail"><img><div class="camera-tools"><a class="save-art">保存图片</a><button data-back-roll>回相册</button><button data-leave-photo>继续游园</button></div>
      <button class="discard-photo">移出相册</button><p role="status" class="photo-message"></p></div>`,
    );
    const root = document.querySelector(".roll-detail"),
      img = root.querySelector("img");
    downloadLink(root.querySelector("a"), blob, photo.title);
    img.src = currentURL;
    img.alt = photo.title;
    root.querySelector("[data-back-roll]").onclick = () => back();
    root.querySelector("[data-leave-photo]").onclick = closePanel;
    root.querySelector(".discard-photo").onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        await remove(photo.id);
        if (root.isConnected) album([null], { photo, blob });
      } catch {
        b.disabled = false;
        root.querySelector(".photo-message").textContent =
          "照片还在相册里，请稍后再试。";
      }
    };
  }
  async function album(pages = [null], undo = null) {
    showPanel(
      "随拍相册",
      `<div class="roll-browser"><div class="camera-tools"><button data-back-journal>回手册</button><button data-compose>拍一张</button></div>
      <p class="photo-message" role="status"></p><div class="roll-grid"></div><div class="roll-pages"></div></div>`,
    );
    const root = document.querySelector(".roll-browser"),
      grid = root.querySelector(".roll-grid"),
      status = root.querySelector(".photo-message");
    root.querySelector("[data-back-journal]").onclick = openJournal;
    root.querySelector("[data-compose]").onclick = requestFrame;
    function button(host, text, fn) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.onclick = fn;
      host.append(b);
      return b;
    }
    if (undo) {
      status.append("照片已移出。");
      button(status, "撤销", async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        try {
          await write(undo.photo, undo.blob);
          if (root.isConnected) album();
        } catch {
          b.disabled = false;
          status.firstChild.textContent = "暂时无法恢复。";
        }
      });
    }
    try {
      const { rows, more } = await list(pages.at(-1));
      if (!root.isConnected) return;
      if (!rows.length && !undo)
        status.textContent = "还没有随拍，去园里拍第一张吧。";
      for (const shot of rows) {
        const b = document.createElement("button"),
          img = document.createElement("img"),
          caption = document.createElement("span");
        img.src = shot.thumb;
        img.alt = "";
        img.loading = "lazy";
        caption.textContent = shot.title;
        b.append(img, caption);
        grid.append(b);
        b.onclick = async () => {
          try {
            const blob = await original(shot.id);
            if (root.isConnected) detail(shot, blob, () => album(pages));
          } catch {
            status.textContent = "暂时打不开这张照片。";
          }
        };
      }
      const nav = root.querySelector(".roll-pages");
      if (pages.length > 1)
        button(nav, "上一页", () => album(pages.slice(0, -1)));
      if (more) button(nav, "下一页", () => album([...pages, rows.at(-1).id]));
    } catch {
      if (root.isConnected) status.textContent = "这台设备暂时打不开相册。";
    }
  }
  return { compose, album, release, list, original };
}
