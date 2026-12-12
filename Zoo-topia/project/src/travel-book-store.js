let connection;
function db() {
  return (connection ??= new Promise((resolve, reject) => {
    const open = indexedDB.open("zoo-topia.travel-books", 1);
    open.onupgradeneeded = () => {
      const d = open.result;
      d.createObjectStore("books", { keyPath: "id" }).createIndex(
        "updated",
        "updated",
      );
      d.createObjectStore("pictures");
    };
    open.onsuccess = () => {
      const d = open.result;
      d.onversionchange = () => {
        d.close();
        connection = undefined;
      };
      resolve(d);
    };
    open.onerror = () => reject(open.error);
  }).catch((e) => {
    connection = undefined;
    throw e;
  }));
}
function value(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function shelf() {
  const d = await db();
  return (
    await value(
      d.transaction("books").objectStore("books").index("updated").getAll(),
    )
  ).reverse();
}
export async function loadBook(id) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(["books", "pictures"]),
      get = tx.objectStore("books").get(id),
      pictures = new Map();
    let book,
      missing = false;
    get.onsuccess = () => {
      book = get.result;
      if (!book) return;
      for (const page of book.pages) {
        const q = tx.objectStore("pictures").get([id, page.id]);
        q.onsuccess = () => {
          if (q.result) pictures.set(page.id, q.result);
          else missing = true;
        };
      }
    };
    tx.oncomplete = () => {
      if (missing) reject(Error("缺少一页照片"));
      else resolve(book ? { book, pictures } : null);
    };
    tx.onabort = () => reject(tx.error || Error("书架暂时打不开"));
    tx.onerror = () => reject(tx.error);
  });
}
export async function writeBook(book, revision, changes) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(["books", "pictures"], "readwrite"),
      books = tx.objectStore("books"),
      art = tx.objectStore("pictures");
    let conflict = false;
    const get = books.get(book.id);
    get.onsuccess = () => {
      if ((get.result?.rev ?? 0) !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      for (const [id, pic] of changes) {
        if (pic) art.put(pic, [book.id, id]);
        else art.delete([book.id, id]);
      }
      books.put({ ...book, rev: revision + 1 });
    };
    tx.oncomplete = () => resolve(revision + 1);
    tx.onabort = () => {
      const e = Error(
        conflict ? "另一个窗口也在修改这本书。" : "这台设备未能保存绘本。",
      );
      if (conflict) e.name = "BookConflict";
      reject(e);
    };
    tx.onerror = () => reject(tx.error);
  });
}
export async function bookPicture(source) {
  let url = source,
    allocated = false;
  if (source instanceof Blob) {
    url = URL.createObjectURL(source);
    allocated = true;
  }
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const render = (max, quality) => {
      const r = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.naturalWidth * r));
      c.height = Math.max(1, Math.round(im.naturalHeight * r));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", quality);
    };
    return { data: render(1280, 0.87), thumb: render(240, 0.77) };
  } finally {
    if (allocated) URL.revokeObjectURL(url);
  }
}
