import { Color, MathUtils } from "three";
const stops = [
  [0, "night", -28, 47, 18],
  [240, "night", 1, 35, 23],
  [360, "dawn", 48, 10, 19],
  [520, "day", 42, 42, 24],
  [735, "day", 0, 66, 25],
  [955, "day", -42, 41, 12],
  [1090, "dusk", -54, 13, -17],
  [1220, "night", -42, 32, 7],
  [1440, "night", -28, 47, 18],
];
const colors = [
  "top",
  "horizon",
  "cloud",
  "ground",
  "sky",
  "fill",
  "sun",
  "fog",
];
const numbers = ["ambient", "direct", "night", "exposure"];
const storeKey = "zoo-topia.park-clock.v1";
export function clockTime(minute) {
  const n = Math.floor(((minute % 1440) + 1440) % 1440);
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
export function makeDayClock(palettes) {
  const source = Object.fromEntries(
    ["day", "dawn", "dusk", "night"].map((key) => [
      key,
      Object.fromEntries(colors.map((c) => [c, new Color(palettes[key][c])])),
    ]),
  );
  const palette = Object.fromEntries(colors.map((c) => [c, new Color()]));
  palette.sunPos = [0, 0, 0];
  let on = false,
    running = false,
    minute = 360,
    unpainted = 0,
    unsaved = 0;
  function set(m, play) {
    if (!Number.isFinite(m)) return;
    on = true;
    running = !!play;
    minute = ((m % 1440) + 1440) % 1440;
    unpainted = 0;
    unsaved = 0;
  }
  function sample() {
    let i = 1;
    while (stops[i][0] < minute) i++;
    const a = stops[i - 1],
      b = stops[i],
      at = (minute - a[0]) / (b[0] - a[0]),
      f = at * at * (3 - 2 * at);
    const left = palettes[a[1]],
      right = palettes[b[1]];
    for (const c of colors)
      palette[c].lerpColors(source[a[1]][c], source[b[1]][c], f);
    for (const n of numbers) palette[n] = MathUtils.lerp(left[n], right[n], f);
    const density = (p, k) => p.density ?? (k === "night" ? 0.0087 : 0.0042);
    palette.density = MathUtils.lerp(
      density(left, a[1]),
      density(right, b[1]),
      f,
    );
    for (let j = 0; j < 3; j++)
      palette.sunPos[j] = MathUtils.lerp(a[j + 2], b[j + 2], f);
    palette.key = f < 0.5 ? a[1] : b[1];
    palette.mist = (a[1] === "dawn" ? 1 - f : 0) + (b[1] === "dawn" ? f : 0);
    return palette;
  }
  function save() {
    try {
      if (on)
        localStorage.setItem(storeKey, JSON.stringify({ minute, running }));
      else localStorage.removeItem(storeKey);
    } catch {}
  }
  function tick(dt) {
    if (!on || !running) return false;
    minute = (minute + 3 * dt) % 1440;
    unpainted += dt;
    unsaved += dt;
    if (unsaved > 30) {
      unsaved = 0;
      save();
    }
    if (unpainted < 0.16) return false;
    unpainted = 0;
    return true;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    if (
      saved &&
      typeof saved.running === "boolean" &&
      Number.isFinite(saved.minute)
    )
      set(saved.minute, saved.running);
  } catch {}
  return {
    set,
    save,
    sample,
    tick,
    stop() {
      on = false;
      running = false;
    },
    get on() {
      return on;
    },
    read() {
      return on ? { minute, running } : null;
    },
  };
}
