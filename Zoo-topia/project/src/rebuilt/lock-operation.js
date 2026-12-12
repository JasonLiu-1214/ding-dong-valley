export const lockLevels = [0.12, 1.6];
export const gateSites = [-3.65, 3.65],
  moorings = [-7.3, 7.3];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const sideNames = ["下游", "上游"];
export function createLock(from = 0) {
  return {
    from,
    stage: "outside",
    x: moorings[from],
    level: lockLevels[from],
    gate: [0, 0],
    target: [0, 0],
    valve: -1,
    travel: 0,
    changed: false,
  };
}
export function sailLock(s) {
  if (s.stage !== "outside" && s.stage !== "inside") return "游轮正在航行";
  const departure = s.stage === "outside",
    side = departure ? s.from : 1 - s.from;
  if (s.gate[side] < 0.999 || !s.target[side])
    return "先打开" + sideNames[side] + "闸门";
  s.stage = departure ? "entering" : "leaving";
  s.travel = 0;
  return null;
}
export function toggleGate(s, side) {
  if (s.stage === "arrived") return "游轮已经靠岸啦";
  if (s.stage === "entering" || s.stage === "leaving") return "等船尾驶过闸门";
  if (s.target[side]) {
    s.target[side] = 0;
    return null;
  }
  if (s.valve >= 0) return "先关上水阀";
  if (s.target[1 - side] || s.gate[1 - side] > 0.001)
    return "先关上另一端的闸门";
  if (Math.abs(s.level - lockLevels[side]) > 0.005)
    return "先" + (side ? "注水" : "放水") + "，让两边的水一样高";
  s.target[side] = 1;
  return null;
}
export function turnValve(s, side) {
  if (s.stage === "arrived") return "游轮已经靠岸啦";
  if (s.valve === side) {
    s.valve = -1;
    return null;
  }
  if (s.gate.some((v) => v > 0.001) || s.target.some(Boolean))
    return "关好两端的闸门，再调水位";
  if (Math.abs(s.level - lockLevels[side]) < 0.002)
    return side ? "水位已经和上游一样高" : "水位已经和下游一样低";
  s.valve = side;
  return null;
}
export function lockTick(s, dt) {
  const previous = s.stage;
  for (let i = 0; i < 2; i++) {
    const before = s.gate[i];
    s.gate[i] += clamp(s.target[i] - s.gate[i], -dt * 0.91, dt * 0.91);
    if (before !== s.gate[i] && s.gate[i] === s.target[i]) s.changed = true;
  }
  if (s.valve >= 0) {
    const level = lockLevels[s.valve],
      diff = level - s.level;
    const step = dt * (0.15 + 0.4 * Math.sqrt(Math.abs(diff)));
    s.level += clamp(diff, -step, step);
    if (Math.abs(s.level - level) < 0.0001) {
      s.level = level;
      s.valve = -1;
      s.changed = true;
    }
  }
  if (s.stage === "entering" || s.stage === "leaving") {
    s.travel = clamp(s.travel + dt / 3.55, 0, 1);
    const t = s.travel * s.travel * (3 - 2 * s.travel);
    const enter = s.stage === "entering";
    s.x = enter ? moorings[s.from] * (1 - t) : moorings[1 - s.from] * t;
    if (s.travel === 1) {
      s.stage = enter ? "inside" : "arrived";
      s.changed = true;
    }
  }
  return previous !== s.stage;
}
export function lockHint(s) {
  if (s.stage === "arrived") return "游轮到岸啦";
  if (s.stage === "entering") return "游轮正驶进闸室";
  if (s.stage === "leaving") return "游轮正驶出闸室";
  if (s.valve >= 0)
    return s.valve ? "水流进闸室，水面在上升" : "水流出闸室，水面在下降";
  const side = s.stage === "outside" ? s.from : 1 - s.from;
  if (s.target[1 - side] || s.gate[1 - side] > 0.001)
    return "先合上" + sideNames[1 - side] + "闸门";
  if (Math.abs(s.level - lockLevels[side]) > 0.005)
    return side ? "打开注水阀，让游轮升高" : "打开放水阀，让游轮降低";
  if (s.gate[side] > 0.999 && s.target[side])
    return s.stage === "outside" ? "水齐啦，开船进闸" : "水齐啦，开船出闸";
  if (s.target[side]) return "闸门正在打开";
  return "打开" + sideNames[side] + "闸门";
}
export function lockNext(s) {
  if ((s.stage !== "outside" && s.stage !== "inside") || s.valve >= 0) return;
  const side = s.stage === "outside" ? s.from : 1 - s.from,
    other = 1 - side;
  if (s.target[other]) return toggleGate(s, other);
  if (s.gate[other] > 0.001) return;
  if (Math.abs(s.level - lockLevels[side]) > 0.005) return turnValve(s, side);
  if (!s.target[side]) return toggleGate(s, side);
  if (s.gate[side] > 0.999) return sailLock(s);
}
