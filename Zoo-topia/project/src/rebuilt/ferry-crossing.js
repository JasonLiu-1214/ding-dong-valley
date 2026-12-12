// Longitudinal distances are measured from midships. The double-ended ferry
// uses the aft ramp to board and the forward ramp to leave without reversing.
export const terminals = [-40, 37],
  laneZ = 30;
export const halfDeck = 5.3,
  rampLength = 2.4,
  deckY = 1.06,
  pierY = 0.8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (x) => x * x * (3 - 2 * x);
export function roadHeight(along) {
  return (
    deckY +
    (pierY - deckY) * clamp((Math.abs(along) - halfDeck) / rampLength, 0, 1)
  );
}
export function ferryTrip() {
  const s = {
    stage: "quay",
    along: -14,
    side: 0,
    speed: 0,
    guide: false,
    front: false,
    rear: false,
    rampA: 1,
    rampB: 0,
    progress: 0,
    shipX: terminals[0],
    waterDistance: 0,
    ridingDistance: 0,
    turn: 0,
    elapsed: 0,
  };
  function stage(name) {
    s.stage = name;
    s.elapsed = 0;
  }
  function act() {
    if (s.stage === "quay") {
      stage("boarding");
      return true;
    }
    if (s.stage === "parked" && s.front && s.rear) {
      stage("closing");
      return true;
    }
    if (s.stage === "moored" && !s.front && !s.rear) {
      stage("leaving");
      return true;
    }
    return false;
  }
  function tie(which) {
    if (which !== "front" && which !== "rear") return false;
    if (s.stage === "parked" && !s[which]) {
      s[which] = true;
      return true;
    }
    if (s.stage === "moored" && s[which]) {
      s[which] = false;
      return true;
    }
    return false;
  }
  function guide() {
    if (["boarding", "leaving"].includes(s.stage)) s.guide = !s.guide;
  }
  function step(dt, axes = {}) {
    const before = s.stage;
    s.elapsed += dt;
    if (s.stage === "boarding" || s.stage === "leaving") {
      const forward = axes.y || 0,
        across = axes.x || 0;
      if (Math.abs(forward) + Math.abs(across) > 0.08) s.guide = false;
      const end = s.stage === "boarding" ? 0 : 14,
        lower = s.stage === "boarding" ? -14 : 0;
      const v = s.guide
        ? clamp((end - s.along) * 1.45, 0.35, 2.65)
        : forward * (forward < 0 ? 1.05 : 2.85);
      s.speed += (v - s.speed) * (1 - Math.exp(-4.5 * dt));
      s.turn +=
        ((s.guide ? -clamp(s.side * 1.8, -1, 1) : across) - s.turn) *
        (1 - Math.exp(-7 * dt));
      const prev = s.along;
      s.along = clamp(prev + s.speed * dt, lower, end);
      s.ridingDistance += Math.abs(s.along - prev);
      s.side = clamp(
        s.side + s.turn * dt * Math.min(1.24, 0.24 + Math.abs(s.speed) * 0.47),
        -1.13,
        1.32,
      );
      if (s.along < lower + 0.001 && s.speed < 0) s.speed = 0;
      if (
        s.along >= end - 0.012 &&
        (s.stage === "leaving" || Math.abs(s.side) < 0.37)
      ) {
        s.along = end;
        s.speed = 0;
        s.turn = 0;
        s.guide = false;
        stage(s.stage === "boarding" ? "parked" : "arrived");
      }
    } else if (s.stage === "closing") {
      s.rampA = 1 - smooth(clamp(s.elapsed / 2.1, 0, 1));
      if (s.elapsed >= 2.1) stage("sailing");
    } else if (s.stage === "sailing") {
      const f = clamp(s.elapsed / 23, 0, 1),
        a = 0.14;
      // Trapezoidal speed profile with gradual departure and docking.
      s.progress =
        f < a
          ? (f * f) / (2 * a * (1 - a))
          : f > 1 - a
            ? 1 - (1 - f) ** 2 / (2 * a * (1 - a))
            : (f - a / 2) / (1 - a);
      s.waterDistance = (terminals[1] - terminals[0]) * s.progress;
      s.shipX = terminals[0] + s.waterDistance;
      if (f >= 1) stage("opening");
    } else if (s.stage === "opening") {
      s.rampB = smooth(clamp(s.elapsed / 2.1, 0, 1));
      if (s.elapsed >= 2.1) stage("moored");
    }
    return before !== s.stage;
  }
  return { s, act, tie, step, guide };
}
