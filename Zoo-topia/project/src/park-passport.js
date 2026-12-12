// Keep the original array readable by older park builds. A separate receipt
// for each new stamp survives simultaneous awards from different park tabs.
const passportKey = "zoo-topia.passport.v1",
  prefix = "zoo-topia.passport.stamp.";
export function makeParkPassport(catalog, changed) {
  const known = new Set(catalog),
    earned = new Set();
  function stored() {
    try {
      const data = JSON.parse(localStorage.getItem(passportKey));
      return Array.isArray(data)
        ? data.filter((v) => typeof v === "string")
        : [];
    } catch {
      return [];
    }
  }
  function sync() {
    const previous = earned.size,
      array = stored();
    for (const id of array) earned.add(id);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(prefix)) {
          const id = key.slice(prefix.length);
          if (known.has(id)) earned.add(id);
        }
      }
      if (earned.size && [...earned].some((id) => !array.includes(id)))
        localStorage.setItem(passportKey, JSON.stringify([...earned]));
    } catch {}
    if (earned.size !== previous) changed(earned);
  }
  sync();
  window.addEventListener("storage", (event) => {
    if (event.key === null) {
      earned.clear();
      sync();
      changed(earned);
      return;
    }
    if (
      event.storageArea === localStorage &&
      (event.key === passportKey || event.key?.startsWith(prefix))
    )
      sync();
  });
  window.addEventListener("pageshow", sync);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sync();
  });
  function stamp(id) {
    if (earned.has(id)) return;
    try {
      localStorage.setItem(prefix + id, String(Date.now()));
    } catch {}
    earned.add(id);
    sync();
    changed(earned);
  }
  return { earned, stamp };
}
