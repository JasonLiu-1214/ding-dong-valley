const prefix = "zoo-topia.motor-track.",
  draftPrefix = "zoo-topia.motor-track-draft.";
const memory = new Map();
const drafts = new Map();
export const maxTime = 180;
export const shortest = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function validTrack(t) {
  const p = t?.frames;
  if (
    !Array.isArray(p) ||
    p.length < 2 ||
    p.length > 1900 ||
    typeof t.name !== "string" ||
    !Number.isFinite(t.meters) ||
    t.meters < 0
  )
    return false;
  let last;
  for (const f of p) {
    if (
      !Array.isArray(f) ||
      f.length !== 6 ||
      !f.every(Number.isFinite) ||
      f[0] < 0 ||
      f[0] > maxTime + 0.001 ||
      Math.abs(f[1]) > 75 ||
      Math.abs(f[2]) > 75 ||
      Math.abs(f[3]) > 3.15 ||
      Math.abs(f[4]) > 0.75 ||
      Math.abs(f[5]) > 8
    )
      return false;
    if (
      last &&
      (f[0] <= last[0] ||
        Math.hypot(f[1] - last[1], f[2] - last[2]) >
          8 * (f[0] - last[0]) + 0.15)
    )
      return false;
    last = f;
  }
  return p[0][0] === 0;
}
export function trackTime(t) {
  return t.frames.at(-1)[0];
}
export function trackPose(frames, time) {
  let lo = 1,
    hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid][0] < time) lo = mid + 1;
    else hi = mid;
  }
  const a = frames[lo - 1],
    b = frames[lo],
    f = Math.max(0, Math.min(1, (time - a[0]) / (b[0] - a[0]))),
    lerp = (i) => a[i] + (b[i] - a[i]) * f;
  return {
    x: lerp(1),
    z: lerp(2),
    heading: shortest(a[3] + shortest(b[3] - a[3]) * f),
    steer: lerp(4),
    speed: lerp(5),
  };
}
function decode(s) {
  try {
    const a = JSON.parse(s);
    return validTrack(a) ? a : null;
  } catch {
    return null;
  }
}
export function tracks() {
  const result = new Map(memory);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(prefix)) continue;
      const a = decode(localStorage.getItem(k));
      if (a) result.set(k.slice(prefix.length), a);
    }
  } catch {}
  return [...result.values()].sort((a, b) => b.created - a.created);
}
export function draftTracks() {
  const rows = new Map(drafts);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith(draftPrefix)) continue;
      const item = decode(localStorage.getItem(k));
      if (item && !rows.has(item.id)) rows.set(item.id, item);
    }
  } catch {}
  return [...rows.values()].sort((a, b) => b.created - a.created);
}
export function saveDraft(t) {
  drafts.set(t.id, t);
  try {
    localStorage.setItem(draftPrefix + t.id, JSON.stringify(t));
  } catch {}
}
export function nameTrack(t, name) {
  const id =
      t.id ?? (globalThis.crypto?.randomUUID?.() || Date.now().toString(36)),
    item = {
      id,
      created: t.created ?? Date.now(),
      name: name.trim().slice(0, 28) || "我的骑行线",
      meters: t.meters,
      frames: t.frames,
    };
  let saved = true;
  try {
    localStorage.setItem(prefix + id, JSON.stringify(item));
  } catch {
    saved = false;
  }
  memory.set(id, item);
  if (saved) {
    drafts.delete(t.id);
    try {
      localStorage.removeItem(draftPrefix + t.id);
    } catch {}
  }
  return { item, saved };
}
