export const fields = [
  { name: "风铃草机场", x: -29, z: 34, h: Math.PI / 2, length: 42 },
  { name: "枫林草坪", x: 47, z: -27, h: -0.22, length: 36 },
];
export const currents = [
  { name: "向阳草甸", x: 9, z: 12, r: 12.4, strength: 2.12 },
  { name: "枫林山脊", x: 38, z: -7, r: 13.5, strength: 1.89 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  angle = (x) => Math.atan2(Math.sin(x), Math.cos(x)),
  lerp = (a, b, f) => a + (b - a) * f,
  damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function fieldCoords(f, x, z) {
  const a = x - f.x,
    b = z - f.z;
  return {
    l: a * Math.sin(f.h) + b * Math.cos(f.h),
    c: a * Math.cos(f.h) - b * Math.sin(f.h),
  };
}
export function runwayPoint(f, l, c = 0) {
  return {
    x: f.x + l * Math.sin(f.h) + c * Math.cos(f.h),
    z: f.z + l * Math.cos(f.h) - c * Math.sin(f.h),
  };
}
export function valleyY(x, z) {
  const hill = (px, pz, rx, rz, h) =>
    h * Math.exp(-(((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2));
  let y =
    0.56 +
    0.44 * Math.sin(x * 0.051) * Math.cos(z * 0.043) +
    hill(34, -4, 12, 22, 5.4) +
    hill(-42, -27, 19, 13, 4.3) +
    hill(4, -43, 23, 16, 3.7);
  for (const [i, f] of fields.entries()) {
    const a = fieldCoords(f, x, z),
      d = Math.max(Math.abs(a.c) - 4.0, Math.abs(a.l) - f.length * 0.5);
    const k = clamp(d / 9, 0, 1);
    y = lerp(i ? 0.89 : 0.42, y, k * k * (3 - 2 * k));
  }
  return y;
}
export function currentAt(x, z, y, sky) {
  const height = y - valleyY(x, z),
    ceiling = clamp((48 - height) / 20, 0, 1),
    weights = currents.map((c, i) => {
      const dx = x - c.x,
        dz = z - c.z,
        d = (dx * dx + dz * dz) / (c.r * c.r);
      const season =
        i === 0
          ? sky === "dawn"
            ? 0.91
            : sky === "snow"
              ? 0.76
              : 1
          : sky === "autumn"
            ? 1.24
            : 1.05;
      return (
        c.strength * season * ceiling * Math.exp(-d * 0.77) -
        0.2 * Math.exp(-(((Math.sqrt(d) - 1.65) / 0.44) ** 2))
      );
    });
  const slope = (valleyY(x + 0.4, z) - valleyY(x - 0.4, z)) / 0.8;
  return { up: weights[0] + weights[1] + Math.max(0, slope) * 0.63, weights };
}
export function soaringPilot() {
  const start = runwayPoint(fields[0], -fields[0].length / 2 + 2);
  const s = {
    x: start.x,
    z: start.z,
    y: valleyY(start.x, start.z) + 0.17,
    h: fields[0].h,
    v: 0,
    bank: 0,
    gamma: 0,
    climb: 0,
    lift: 0,
    brake: 0,
    spoilers: false,
    stage: "parked",
    target: null,
    land: null,
    phase: "",
    time: 0,
    meters: 0,
    airtime: 0,
    maxHeight: 0,
    cable: 0,
    wheel: 0,
    turn: 0,
    laps: [0, 0],
    marks: [],
    landed: null,
    arrivalSpeed: 0,
    sky: "day",
  };
  let roll = 0,
    windTime = 0,
    orbitSign = -1,
    previousAngles = [null, null];
  function winch() {
    if (s.stage !== "parked") return false;
    s.stage = "tow";
    roll = 0;
    s.cable = 1;
    return true;
  }
  function release() {
    if (s.stage !== "tow" || s.y - valleyY(s.x, s.z) < 2.35) return false;
    s.stage = "flight";
    s.phase = "";
    s.target = s.land = null;
    s.gamma = 0.055;
    windTime = 0;
    return true;
  }
  function free() {
    if (s.stage !== "flight") return;
    s.target = null;
    s.land = null;
    s.phase = "";
  }
  function thermal(i) {
    if (s.stage !== "flight" || !currents[i]) return false;
    s.target = i;
    s.land = null;
    s.phase = "soar";
    s.spoilers = false;
    return true;
  }
  function land(i) {
    if (s.stage !== "flight" || !fields[i]) return false;
    s.target = null;
    s.land = i;
    s.phase = "approach";
    s.spoilers = false;
    return true;
  }
  function setBrake() {
    if (s.stage === "flight") {
      free();
      s.spoilers = !s.spoilers;
    }
  }
  function steerTo(h) {
    return clamp(-angle(h - s.h) * 1.75, -0.74, 0.74);
  }
  function pointTo(p) {
    return steerTo(Math.atan2(p.x - s.x, p.z - s.z));
  }
  function orbit(c, r) {
    const dx = s.x - c.x,
      dz = s.z - c.z,
      a = Math.atan2(dx, dz),
      d = Math.hypot(dx, dz);
    const look = a + orbitSign * (d > r * 1.55 ? 0.92 : 1.05);
    return pointTo({
      x: c.x + r * Math.sin(look),
      z: c.z + r * Math.cos(look),
    });
  }
  function step(dt, axes = {}, sky = "day") {
    s.time += dt;
    s.sky = sky;
    const ground = valleyY(s.x, s.z);
    if (s.stage === "parked" || s.stage === "rest") return;
    if (s.stage === "tow") {
      s.v = damp(s.v, 8.0, 1.02, dt);
      const d = s.v * dt;
      roll += d;
      s.x += Math.sin(s.h) * d;
      s.z += Math.cos(s.h) * d;
      s.meters += d;
      s.wheel += d / 0.18;
      const f = clamp((roll - 5.1) / 34, 0, 1);
      s.y = valleyY(s.x, s.z) + 0.17 + 14.9 * f * f * (2.25 - 1.25 * f);
      s.gamma = f > 0 ? 0.12 + 0.18 * Math.sin(f * Math.PI) : 0;
      s.climb = f > 0 ? 2.9 : 0;
      if (roll > 40) {
        release();
        return "release";
      }
      return;
    }
    if (s.stage === "rollout") {
      const d = Math.min(s.v * dt, 2);
      s.x += Math.sin(s.h) * d;
      s.z += Math.cos(s.h) * d;
      s.y = valleyY(s.x, s.z) + 0.17;
      s.meters += d;
      s.wheel += d / 0.18;
      s.v = Math.max(0, s.v - 2.3 * dt);
      s.bank = damp(s.bank, 0, 5, dt);
      if (s.v < 0.05) {
        s.v = 0;
        s.stage = "rest";
        return "rest";
      }
      return;
    }
    s.airtime += dt;
    windTime += dt;
    s.cable = Math.max(0, 1 - windTime / 2.6);
    const manual = Math.abs(axes.x || 0) + Math.abs(axes.y || 0) > 0.08;
    if (manual) free();
    let desiredBank = (axes.x || 0) * 0.7,
      pitch = (axes.y || 0) * 0.17,
      brake = s.spoilers ? 1 : 0;
    const air = currentAt(s.x, s.z, s.y, sky),
      agl = s.y - ground;
    s.lift = air.up;
    if (s.target !== null) {
      const c = currents[s.target];
      desiredBank = orbit(c, 7.75);
      pitch = 0.005;
    }
    if (s.land !== null) {
      const f = fields[s.land],
        q = fieldCoords(f, s.x, s.z),
        datum = valleyY(f.x, f.z),
        height = s.y - datum;
      const hold = runwayPoint(f, -f.length * 0.5 - 14, 8),
        base = runwayPoint(f, -f.length * 0.5 - 15);
      const distance = Math.hypot(s.x - base.x, s.z - base.z);
      if (s.phase === "approach" && distance < 7.5 && height > 8.7)
        s.phase = "hold";
      if (s.phase === "hold" && height < 7.9) s.phase = "approach";
      if (s.phase === "approach" && distance < 6.6 && height <= 9.0)
        s.phase = "final";
      if (s.phase === "hold") {
        desiredBank = orbit(hold, 8);
        brake = 1;
        pitch = -0.04;
      } else if (s.phase === "approach") {
        desiredBank = pointTo(base);
        const desired = Math.max(6, 6 + distance * 0.081);
        brake = clamp((height - desired) * 0.31, 0, 1);
        pitch = clamp((desired - height) * 0.009, -0.105, 0.04);
      } else {
        const ahead = runwayPoint(
          f,
          Math.max(q.l + 6, Math.min(-f.length * 0.24, q.l + 13)),
        );
        desiredBank = pointTo(ahead);
        const rem = Math.max(0, -f.length * 0.24 - q.l),
          desired = Math.max(0.17, rem * 0.215 + 0.17);
        brake = clamp(0.18 + (height - desired) * 0.55, 0, 1);
        pitch = clamp((desired - height) * 0.049, -0.17, 0.052);
        if (height < 1.01) {
          pitch = 0.035;
          brake = 0.82;
        }
      }
    } else if (
      s.target === null &&
      (Math.abs(s.x) > 78 || Math.abs(s.z) > 62)
    ) {
      desiredBank = pointTo({ x: 0, z: 0 });
    }
    s.brake = damp(s.brake, brake, 3.7, dt);
    s.bank = damp(s.bank, desiredBank, 2.05, dt);
    s.gamma = damp(s.gamma, pitch, 1.75, dt);
    s.v = clamp(
      s.v +
        (-9.1 * Math.sin(s.gamma) + (6.6 - s.v) * 0.85 - s.brake * 0.81) * dt,
      4.35,
      9.45,
    );
    s.turn = (-8.25 * Math.tan(s.bank)) / s.v;
    s.h = angle(s.h + s.turn * dt);
    const vx = Math.sin(s.h) * s.v + 0.28,
      vz = Math.cos(s.h) * s.v - 0.09;
    s.x += vx * dt;
    s.z += vz * dt;
    s.meters += Math.hypot(vx, vz) * dt;
    const sink =
      0.39 +
      0.026 * (s.v - 6.54) ** 2 +
      0.49 * (1 / Math.max(0.6, Math.cos(s.bank)) - 1) +
      s.brake * 1.64;
    s.climb = air.up + s.v * Math.sin(s.gamma) - sink;
    s.y += s.climb * dt;
    s.maxHeight = Math.max(s.maxHeight, s.y - valleyY(s.x, s.z));
    let event;
    for (const [i, c] of currents.entries()) {
      const dx = s.x - c.x,
        dz = s.z - c.z,
        a = Math.atan2(dx, dz);
      if (
        Math.hypot(dx, dz) < c.r * 1.16 &&
        air.weights[i] > 0.5 &&
        Math.abs(s.bank) > 0.13
      ) {
        if (previousAngles[i] !== null)
          s.laps[i] += angle(a - previousAngles[i]);
        previousAngles[i] = a;
        if (Math.abs(s.laps[i]) > Math.PI * 2 - 0.025 && !s.marks.includes(i)) {
          s.marks.push(i);
          event = "lift";
        }
      } else {
        previousAngles[i] = null;
        if (!s.marks.includes(i)) s.laps[i] = 0;
      }
    }
    const floor = valleyY(s.x, s.z) + 0.17;
    if (s.y <= floor) {
      s.y = floor;
      s.arrivalSpeed = s.v;
      s.stage = "rollout";
      s.climb = 0;
      s.gamma = 0;
      s.target = null;
      s.land = null;
      s.spoilers = true;
      s.brake = 1;
      s.landed = fields.findIndex((f) => {
        const q = fieldCoords(f, s.x, s.z);
        return Math.abs(q.l) <= f.length * 0.57 && Math.abs(q.c) < 3.8;
      });
      return "touchdown";
    }
    return event;
  }
  return { s, winch, release, thermal, land, free, setBrake, step };
}
