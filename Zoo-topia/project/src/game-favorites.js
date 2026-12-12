// Use one entry per game. Two park windows can save different favorites independently.
const prefix = "zoo-topia.game-star.",
  volatile = new Map();
export function isFavorite(id) {
  if (volatile.has(id)) return volatile.get(id);
  try {
    return localStorage.getItem(prefix + id) === "1";
  } catch {
    return volatile.get(id) === true;
  }
}
export function favorite(id, selected) {
  try {
    if (selected) localStorage.setItem(prefix + id, "1");
    else localStorage.removeItem(prefix + id);
    volatile.delete(id);
  } catch {
    volatile.set(id, selected);
    return false;
  }
  return true;
}
export function favoriteChange(event) {
  return event.key === null || event.key?.startsWith(prefix);
}
