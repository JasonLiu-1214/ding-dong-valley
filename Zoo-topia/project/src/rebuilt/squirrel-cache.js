// Each completed visit commits one change. Leaving during a run preserves the
// last settled cache, so a stored nut can never disappear between seasons.
export const nutSites = [
  { name: "白桦根", x: -2.15, z: -0.78 },
  { name: "青苔石", x: 1.65, z: 0.93 },
  { name: "老树桩", x: 2.03, z: -1.58 },
  { name: "红蘑菇", x: -1.49, z: 1.06 },
  { name: "倒木旁", x: 0.06, z: -2.15 },
];
export const hazelPile = { x: -0.25, z: 1.82 };
export function forestY(x, z) {
  return (
    0.065 * Math.sin(x * 1.16 + z * 0.35) +
    0.046 * Math.cos(z * 1.12) +
    0.08 * Math.sin(x * 0.41 - z * 0.63)
  );
}
function distinct(list) {
  return [
    ...new Set(
      Array.isArray(list)
        ? list.filter((i) => Number.isInteger(i) && nutSites[i])
        : [],
    ),
  ].slice(0, 3);
}
export function squirrelCache(saved, onSettled = () => {}) {
  const cached = distinct(saved?.cached),
    found = distinct(saved?.found).filter((i) => cached.includes(i));
  const winter = saved?.winter === true && cached.length === 3;
  const s = {
    x: hazelPile.x,
    z: hazelPile.z,
    y: 0,
    h: -0.47,
    time: 0,
    phase: "ready",
    snow: winter ? 1 : 0,
    winter,
    cached,
    found: winter ? found : [],
    holding: false,
    target: null,
    meters: 0,
    hop: 0,
    action: 0,
    wrong: [],
    feet: 0,
  };
  if (s.found.length === 3) s.phase = "finished";
  let startX = s.x,
    startZ = s.z,
    prevH = s.h,
    endX = s.x,
    endZ = s.z,
    dist = 0,
    elapsed = 0,
    travelPhase = "",
    cycles = 0,
    footbeat = 0,
    moveStart = 1;
  const exportDraft = () => ({
    winter: s.winter,
    cached: [...s.cached],
    found: [...s.found],
  });
  function station(phase) {
    elapsed = 0;
    s.action = 0;
    s.hop = 0;
    s.phase = phase;
  }
  function run(dst, arrival) {
    startX = s.x;
    startZ = s.z;
    prevH = s.h;
    endX = dst.x;
    endZ = dst.z;
    dist = Math.hypot(endX - startX, endZ - startZ);
    travelPhase = arrival;
    cycles = Math.max(1, Math.round(dist / 0.41));
    moveStart = footbeat;
    station("run");
  }
  function visit(i) {
    if (
      s.phase !== "ready" ||
      !nutSites[i] ||
      (!s.winter && (s.cached.includes(i) || s.cached.length >= 3)) ||
      (s.winter && s.found.includes(i))
    )
      return false;
    s.target = i;
    if (s.winter) run(nutSites[i], "sniff");
    else if (Math.hypot(s.x - hazelPile.x, s.z - hazelPile.z) < 0.08)
      station("pick");
    else run(hazelPile, "pick");
    return true;
  }
  function snow() {
    if (s.phase !== "ready" || s.winter || s.cached.length !== 3) return false;
    station("season");
    return true;
  }
  function assist() {
    const i = s.winter
      ? s.cached.find((i) => !s.found.includes(i))
      : nutSites.findIndex((_, i) => !s.cached.includes(i));
    return visit(i);
  }
  function settle(event) {
    s.target = null;
    station(s.found.length === 3 ? "finished" : "ready");
    onSettled(event, exportDraft());
    return event;
  }
  function step(dt) {
    if (dt <= 0) return;
    s.time += dt;
    elapsed += dt;
    if (s.phase === "run") {
      const duration = 0.16 + dist / 1.44,
        u = Math.min(1, elapsed / duration),
        travel = u * u * (3 - 2 * u),
        a = Math.atan2(endX - startX, endZ - startZ);
      const px = s.x,
        pz = s.z;
      s.x = startX + (endX - startX) * travel;
      s.z = startZ + (endZ - startZ) * travel;
      s.meters += Math.hypot(s.x - px, s.z - pz);
      const d = Math.atan2(Math.sin(a - prevH), Math.cos(a - prevH));
      s.h = prevH + d * Math.min(1, u / 0.26);
      const foot = travel * cycles;
      s.hop = Math.sin(foot * Math.PI) ** 2 * Math.min(0.13, dist * 0.18);
      s.action = Math.sin(foot * Math.PI * 2);
      s.feet = moveStart + Math.floor(foot);
      if (u >= 1) {
        footbeat = s.feet;
        station(travelPhase);
      }
    } else if (s.phase === "pick") {
      s.action = Math.min(1, elapsed / 0.72);
      if (s.action > 0.43) s.holding = true;
      if (s.action === 1) run(nutSites[s.target], "bury");
    } else if (s.phase === "bury") {
      s.action = Math.min(1, elapsed / 1.28);
      if (s.action > 0.63) s.holding = false;
      if (s.action === 1) {
        s.cached.push(s.target);
        return settle("buried");
      }
    } else if (s.phase === "season") {
      s.snow = Math.min(1, elapsed / 2.1);
      if (s.snow === 1) {
        s.winter = true;
        return settle("winter");
      }
    } else if (s.phase === "sniff") {
      s.action = Math.min(1, elapsed / 0.88);
      if (s.action === 1) {
        if (s.cached.includes(s.target)) {
          station("uncover");
        } else {
          if (!s.wrong.includes(s.target)) s.wrong.push(s.target);
          return settle("empty");
        }
      }
    } else if (s.phase === "uncover") {
      s.action = Math.min(1, elapsed / 1.25);
      if (s.action > 0.58) s.holding = true;
      if (s.action === 1) station("eat");
    } else if (s.phase === "eat") {
      s.action = Math.min(1, elapsed / 1.15);
      if (s.action === 1) {
        s.holding = false;
        s.found.push(s.target);
        return settle(s.found.length === 3 ? "complete" : "found");
      }
    }
  }
  return { s, visit, snow, assist, step, exportDraft };
}
