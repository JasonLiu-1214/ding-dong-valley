// Browsers with a small Web Storage allowance can keep photographs in IndexedDB.
// Only remove a legacy copy after its replacement transaction has committed.
export function makePostcardShelf(keys, onHydrate) {
  const allowed = new Set(keys),
    overflow = new Map();
  let channel;
  try {
    if (typeof BroadcastChannel === "function")
      channel = new BroadcastChannel("zoo-topia.postcard-changes");
  } catch {}
  let connection,
    pending = Promise.resolve();
  const jpeg = (data) =>
    typeof data === "string" && data.startsWith("data:image/jpeg;base64,");
  function legacy(key) {
    try {
      const s = localStorage.getItem(key);
      return jpeg(s) ? s : null;
    } catch {
      return null;
    }
  }
  function read(key) {
    return legacy(key) || overflow.get(key) || null;
  }
  function db() {
    if (!connection)
      connection = new Promise((resolve, reject) => {
        const r = indexedDB.open("zoo-topia.postcard-shelf", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("pictures");
        r.onsuccess = () => {
          const d = r.result;
          d.onversionchange = () => {
            d.close();
            connection = undefined;
          };
          resolve(d);
        };
        r.onerror = () => reject(r.error);
      }).catch((e) => {
        connection = undefined;
        throw e;
      });
    return connection;
  }
  async function sync(ids) {
    const d = await db(),
      store = d.transaction("pictures", "readonly").objectStore("pictures");
    const results = await Promise.all(
      ids.map(
        (key) =>
          new Promise((resolve, reject) => {
            const q = store.get(key);
            q.onsuccess = () => resolve(q.result);
            q.onerror = () => reject(q.error);
          }),
      ),
    );
    for (const [i, s] of results.entries())
      if (jpeg(s)) overflow.set(ids[i], s);
    return results.some(jpeg);
  }
  // Discovery is cheap in a new store. Existing localStorage pictures are usable immediately.
  const ready = sync(keys)
    .then((found) => {
      if (found) onHydrate?.();
    })
    .catch(() => {});
  if (channel)
    channel.onmessage = (e) => {
      if (Array.isArray(e.data))
        sync(e.data.filter((k) => allowed.has(k)))
          .then((found) => {
            if (found) onHydrate?.();
          })
          .catch(() => {});
    };
  async function put(key, url) {
    if (!allowed.has(key) || !jpeg(url)) throw Error("Invalid postcard");
    await ready;
    const firstSpill = !overflow.has(key);
    if (firstSpill) {
      try {
        localStorage.setItem(key, url);
        return;
      } catch {}
    }
    const current = legacy(key),
      batch = [[key, url, current]];
    // Free some room for small progress records if the origin storage is full.
    let largest = null;
    for (const other of firstSpill ? keys : []) {
      if (other === key) continue;
      const candidate = legacy(other);
      if (candidate && (!largest || candidate.length > largest[1].length))
        largest = [other, candidate, candidate];
    }

    const d = await db();
    await new Promise((resolve, reject) => {
      const tx = d.transaction("pictures", "readwrite"),
        store = tx.objectStore("pictures");
      store.put(url, key);
      if (largest) {
        const [other, old] = largest,
          prior = store.get(other);
        prior.onsuccess = () => {
          if (prior.result !== undefined && prior.result !== old) return;
          if (prior.result === undefined) store.put(old, other);
          batch.push(largest);
        };
      }
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || Error("Photo write aborted"));
      tx.onerror = () => reject(tx.error);
    });
    for (const [k, v, old] of batch) {
      overflow.set(k, v);
      if (old && legacy(k) === old) {
        try {
          localStorage.removeItem(k);
        } catch {}
      }
    }
    channel?.postMessage(batch.map(([k]) => k));
  }
  return {
    read,
    ready,
    save(key, url) {
      const result = pending.then(() => put(key, url));
      pending = result.catch(() => {});
      return result;
    },
  };
}
