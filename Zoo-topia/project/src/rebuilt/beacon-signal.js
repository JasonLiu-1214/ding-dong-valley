export const lanternGlass = [
  { name: "蜂蜜金", color: 0xffc475, css: "#f7be71" },
  { name: "海玻璃", color: 0x83dec7, css: "#8ad8c4" },
  { name: "蜜桃红", color: 0xff9982, css: "#f2a18c" },
];
export const windowTime = 1.05;
const key = "zoo-topia.harbour-lantern.v1";
const defaultSignal = Object.freeze({ mask: 9, glass: 0 });
function valid(s) {
  return (
    s &&
    Number.isInteger(s.mask) &&
    s.mask > 0 &&
    s.mask < 64 &&
    Number.isInteger(s.glass) &&
    lanternGlass[s.glass]
  );
}
function decode(text) {
  try {
    const s = JSON.parse(text);
    return valid(s) ? { mask: s.mask, glass: s.glass } : defaultSignal;
  } catch {
    return defaultSignal;
  }
}
let saved = defaultSignal;
if (typeof window !== "undefined") {
  try {
    saved = decode(localStorage.getItem(key));
  } catch {}
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null)
      saved = decode(e.key ? e.newValue : null);
  });
}
export const harbourSignal = () => saved;
export function hangSignal(design) {
  if (!valid(design)) return false;
  const next = { mask: design.mask, glass: design.glass };
  try {
    localStorage.setItem(key, JSON.stringify(next));
    saved = next;
    return true;
  } catch {
    return false;
  }
}
export function lanternPhase(t) {
  return (((t / windowTime) % 6) + 6) % 6;
}
export function lampStrength(mask, phase) {
  const i = Math.floor(phase) % 6,
    f = phase - Math.floor(phase);
  const before = (mask >> (i + 5) % 6) & 1,
    on = (mask >> i) & 1,
    after = (mask >> (i + 1) % 6) & 1;
  if (!on) return 0;
  const ramp = (x) => {
    const a = Math.min(1, Math.max(0, x));
    return a * a * (3 - 2 * a);
  };
  return (before ? 1 : ramp(f / 0.26)) * (after ? 1 : ramp((1 - f) / 0.26));
}
