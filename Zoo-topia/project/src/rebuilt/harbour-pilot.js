import { halfBeam } from "./promenade-walk.js";
const pi = Math.PI,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  angle = (v) => Math.atan2(Math.sin(v), Math.cos(v)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const piers = [
  { name: "贝壳湾母港", x: -17, z: 9, h: pi, tint: 0x567b76 },
  { name: "枫叶浮码头", x: 11, z: -29, h: pi / 2, tint: 0xb37a53 },
  { name: "星灯浮码头", x: 33, z: 13, h: 0, tint: 0x667b9d },
];
export const engineNames = ["慢倒", "停车", "微进", "巡航"];
const thrust = [-0.91, 0, 1.48, 3.65],
  face = 3.04,
  far = 6.4,
  halfLength = 10.4;
export function berthPoint(b, along = 0, cross = 0) {
  return {
    x: b.x + along * Math.sin(b.h) + cross * Math.cos(b.h),
    z: b.z + along * Math.cos(b.h) - cross * Math.sin(b.h),
  };
}
export function berthCoords(b, x, z) {
  const dx = x - b.x,
    dz = z - b.z;
  return {
    along: dx * Math.sin(b.h) + dz * Math.cos(b.h),
    cross: dx * Math.cos(b.h) - dz * Math.sin(b.h),
  };
}
const edge = [];
for (const z of [-8.4, -7.6, -5.4, -3, 0, 2.8, 4.8, 6.6, 7.9, 8.45])
  for (const k of [-1, 1]) edge.push([k * halfBeam(z), z]);
function overlaps(x, z, h) {
  for (const [lx, lz] of edge) {
    const wx = x + lx * Math.cos(h) + lz * Math.sin(h),
      wz = z - lx * Math.sin(h) + lz * Math.cos(h);
    if (wx < -45 || wx > 46 || wz < -49 || wz > 35) return true;
    for (const b of piers) {
      const { along, cross } = berthCoords(b, wx, wz);
      if (Math.abs(along) < halfLength && cross > face - 0.04 && cross < far)
        return true;
    }
  }
  return false;
}
export function newHarbourPilot() {
  const home = piers[0],
    s = {
      x: home.x,
      z: home.z,
      h: home.h,
      speed: 0,
      side: 0,
      turn: 0,
      rudder: 0,
      order: 1,
      thruster: 0,
      stage: "moored",
      at: 0,
      target: 1,
      guided: false,
      leg: 0,
      meters: 0,
      rope: 1,
      gangway: 1,
      time: 0,
      bumper: 0,
    };
  let way = [],
    tying = null,
    manualSide = 0,
    heldSide = 0;
  function ready() {
    const b = piers[s.target],
      q = berthCoords(b, s.x, s.z);
    return {
      along: q.along,
      cross: q.cross,
      gap: face - halfBeam(0) - q.cross,
      angle: angle(s.h - b.h),
    };
  }
  function canTie() {
    if (s.stage !== "sailing") return false;
    const r = ready();
    return (
      Math.abs(r.along) < 1.9 &&
      r.gap >= -0.08 &&
      r.gap < 1.36 &&
      Math.abs(r.angle) < 0.128 &&
      Math.hypot(s.speed, s.side) < 0.53 &&
      Math.abs(s.turn) < 0.095
    );
  }
  function tie() {
    if (!canTie()) return false;
    s.stage = "tying";
    s.guided = false;
    s.order = 1;
    tying = { x: s.x, z: s.z, h: s.h, t: 0 };
    return true;
  }
  function guide(on = true) {
    if (s.stage !== "sailing") return;
    s.guided = on;
    if (!on) return;
    const dest = piers[s.target],
      r = ready(),
      d = Math.hypot(s.x - dest.x, s.z - dest.z);
    const near = d < 12 && Math.abs(r.angle) < 0.55 && r.cross < 1.3;
    const from = piers[s.at],
      q = berthCoords(from, s.x, s.z);
    way = [];
    if (!near && Math.abs(q.along) < 11 && q.cross > -3 && q.cross < 2.5)
      way.push({ ...berthPoint(from, 0, -9.7), heading: from.h });
    if (!near)
      way.push(berthPoint(dest, -13, -11.3), {
        ...berthPoint(dest, -13, -10.4),
        heading: dest.h,
        align: true,
      });
    way.push(
      { ...berthPoint(dest, -5.3, -2.1), heading: dest.h },
      { ...berthPoint(dest, 0, -0.16), heading: dest.h },
    );
    s.leg = near ? way.length - 1 : 0;
  }
  function start(target) {
    if (s.stage !== "moored" || target === s.at || !piers[target]) return false;
    s.target = target;
    s.stage = "untying";
    s.order = 1;
    s.rope = 1;
    s.gangway = 1;
    return true;
  }
  function engine(i) {
    if (s.stage !== "sailing") return;
    guide(false);
    s.order = clamp(Math.round(i), 0, 3);
  }
  function nudge(dir) {
    if (s.stage !== "sailing") return;
    guide(false);
    manualSide = dir;
    heldSide = 1.15;
  }
  function step(dt, axes = {}) {
    s.time += dt;
    s.bumper = Math.max(0, s.bumper - dt);
    if (s.stage === "untying") {
      s.gangway = Math.max(0, s.gangway - dt * 1.25);
      if (s.gangway === 0) s.rope = Math.max(0, s.rope - 1.65 * dt);
      if (!s.rope) {
        s.stage = "sailing";
        guide();
        return "castoff";
      }
      return;
    }
    if (s.stage === "tying") {
      tying.t += dt;
      const f = clamp(tying.t / 1.5, 0, 1),
        ease = f * f * (3 - 2 * f),
        b = piers[s.target];
      s.x = tying.x + (b.x - tying.x) * ease;
      s.z = tying.z + (b.z - tying.z) * ease;
      s.h = tying.h + angle(b.h - tying.h) * ease;
      s.speed = s.side = s.turn = s.rudder = s.thruster = 0;
      s.rope = f;
      s.gangway = clamp((tying.t - 1.5) * 0.9, 0, 1);
      if (s.gangway === 1) {
        s.at = s.target;
        s.stage = "moored";
        return "moored";
      }
      return;
    }
    if (s.stage !== "sailing") return;
    const cx = axes.x || 0,
      cy = axes.y || 0;
    if (Math.abs(cx) + Math.abs(cy) > 0.12) s.guided = false;
    let targetSpeed = thrust[s.order],
      yaw = -cx,
      side = 0;
    if (cy > 0.28) targetSpeed = 3.65;
    if (cy < -0.28) targetSpeed = -0.91;
    if (heldSide > 0) {
      heldSide -= dt;
      side = -manualSide;
    }
    if (s.guided) {
      const p = way[s.leg],
        dx = p.x - s.x,
        dz = p.z - s.z,
        range = Math.hypot(dx, dz);
      if (
        p.heading !== undefined &&
        (p.align || s.leg === 0 || s.leg === way.length - 1 || range < 10)
      ) {
        // Docking turns twin screws against one another at low speed. Both
        // longitudinal and lateral commands still pass through hull inertia.
        const er = angle(p.heading - s.h);
        yaw = clamp(er * 3.8, -1, 1);
        targetSpeed = clamp(
          (dx * Math.sin(s.h) + dz * Math.cos(s.h)) * 0.63,
          -0.91,
          1.5,
        );
        side = clamp((dx * Math.cos(s.h) - dz * Math.sin(s.h)) * 0.9, -1, 1);
        if (
          s.leg < way.length - 1 &&
          range < 1.7 &&
          (!p.align || Math.abs(er) < 0.12)
        )
          s.leg++;
      } else {
        const er = angle(Math.atan2(dx, dz) - s.h);
        yaw = clamp(er * 2.1, -1, 1);
        targetSpeed =
          Math.min(3.65, range * 0.57) *
          Math.max(0.06, 1 - Math.abs(er) * 0.85);
        if (range < 2.0) s.leg++;
      }
      s.order =
        targetSpeed < -0.15
          ? 0
          : targetSpeed < 0.15
            ? 1
            : targetSpeed < 1.85
              ? 2
              : 3;
    }
    s.rudder = damp(s.rudder, yaw, 3.0, dt);
    s.thruster = damp(s.thruster, side, 2.3, dt);
    s.speed = damp(s.speed, targetSpeed, targetSpeed === 0 ? 1.05 : 0.84, dt);
    s.side = damp(
      s.side,
      s.thruster * (1.0 - Math.min(0.68, Math.abs(s.speed) * 0.15)),
      1.65,
      dt,
    );
    s.turn = damp(
      s.turn,
      s.rudder * (0.38 + Math.abs(s.speed) * 0.075),
      1.44,
      dt,
    );
    const h = angle(s.h + s.turn * dt),
      vx = Math.sin(h) * s.speed + Math.cos(h) * s.side,
      vz = Math.cos(h) * s.speed - Math.sin(h) * s.side;
    const x = s.x + vx * dt,
      z = s.z + vz * dt;
    if (!overlaps(x, z, h)) {
      s.meters += Math.hypot(x - s.x, z - s.z);
      s.x = x;
      s.z = z;
      s.h = h;
    } else {
      if (!overlaps(s.x, s.z, h)) s.h = h;
      else s.turn = 0;
      if (!overlaps(x, s.z, s.h)) {
        s.meters += Math.abs(x - s.x);
        s.x = x;
      }
      if (!overlaps(s.x, z, s.h)) {
        s.meters += Math.abs(z - s.z);
        s.z = z;
      }
      s.speed *= Math.exp(-2.6 * dt);
      s.side *= Math.exp(-3.5 * dt);
      s.bumper = 0.52;
    }
    if (s.guided && s.leg === way.length - 1 && canTie()) {
      s.guided = false;
      s.order = 1;
      return "alongside";
    }
  }
  return {
    s,
    start,
    step,
    guide,
    engine,
    nudge,
    ready,
    canTie,
    tie,
    overlaps: () => overlaps(s.x, s.z, s.h),
  };
}
