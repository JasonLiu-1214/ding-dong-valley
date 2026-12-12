const clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
  blend = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const mooring = [0.4, -1.4, 9];
export const diveSpots = [
  {
    name: "海龟草甸",
    animal: "小海龟",
    photo: "reefturtle",
    x: -9,
    y: -4.1,
    z: -5,
    color: 0x91c698,
  },
  {
    name: "月亮水母湾",
    animal: "月亮水母",
    photo: "reefjelly",
    x: 11,
    y: -6.6,
    z: -17,
    color: 0xddafd8,
  },
  {
    name: "蓝点鳐沙洲",
    animal: "蓝点鳐",
    photo: "reefray",
    x: -5,
    y: -8.7,
    z: -31,
    color: 0x68bccc,
  },
];
export function sandHeight(x, z) {
  return (
    -11.5 +
    0.85 * Math.sin(0.14 * x + 0.07 * z) +
    0.62 * Math.cos(0.13 * z - 0.057 * x) +
    0.36 * Math.sin(0.38 * x + 0.18 * z)
  );
}
export function creaturePosition(i, t) {
  const q = diveSpots[i],
    a = t * [0.19, 0.135, 0.145][i] + i;
  return {
    x: q.x + Math.sin(a) * [1.35, 0.62, 1.8][i],
    y: q.y + 0.35 * Math.cos(a * 1.31),
    z: q.z + Math.cos(a) * [0.83, 0.49, 1.22][i],
    heading: Math.atan2(
      Math.cos(a) * [1.35, 0.62, 1.8][i],
      -Math.sin(a) * [0.83, 0.49, 1.22][i],
    ),
  };
}
export function newReefPilot() {
  const s = {
    x: mooring[0],
    y: mooring[1],
    z: mooring[2],
    heading: Math.PI,
    speed: 0,
    climb: 0,
    turn: 0,
    pitch: 0,
    roll: 0,
    order: 0,
    depth: 1.4,
    tank: 0.48,
    guide: null,
    arrived: null,
    meters: 0,
    time: 0,
    wave: null,
    echoes: [],
    sight: 0,
  };
  const rates = [0, 1.65, 3.15],
    angle = (q) => Math.atan2(Math.sin(q), Math.cos(q));
  function range(i) {
    const p = creaturePosition(i, s.time);
    return Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z);
  }
  function sector(i) {
    const p = creaturePosition(i, s.time);
    return angle(Math.atan2(p.x - s.x, p.z - s.z) - s.heading);
  }
  function course(i) {
    s.guide = i;
    s.arrived = null;
    s.order = 2;
  }
  function manual() {
    s.guide = null;
    s.arrived = null;
  }
  function setDepth(d) {
    manual();
    s.depth = clamp(d, 1.1, 10);
  }
  function throttle(k) {
    manual();
    s.order = clamp(k, 0, 2);
  }
  function ping() {
    if (s.wave) return false;
    s.wave = { x: s.x, y: s.y, z: s.z, r: 0, heard: 0 };
    s.echoes = [];
    return true;
  }
  function step(dt, axes = {}) {
    const events = [],
      controlX = axes.x || 0,
      controlY = axes.y || 0;
    s.time += dt;
    if (Math.abs(controlX) + Math.abs(controlY) > 0.12) manual();
    let steer = -controlX,
      wanted = rates[s.order];
    if (Math.abs(controlY) > 0.08)
      s.depth = clamp(s.depth - controlY * 2.35 * dt, 1.1, 10);
    if (s.guide !== null) {
      const dock = s.guide === -1,
        p = dock
          ? { x: mooring[0], y: mooring[1], z: mooring[2] }
          : diveSpots[s.guide];
      // Stand off and observe the animals from clear water.
      const dx = p.x + (dock ? 0 : 1.6) - s.x,
        dz = p.z + (dock ? 0 : 2.5) - s.z,
        dist = Math.hypot(dx, dz);
      const error = angle(Math.atan2(dx, dz) - s.heading);
      steer = clamp(error * 1.7, -1, 1);
      s.depth = -p.y;
      wanted =
        Math.min(3.15, dist * 1.15) *
        Math.max(0.12, 1 - Math.abs(error) * 0.58);
      if (dist < 0.5 && Math.abs(s.y - p.y) < 0.48) {
        s.arrived = s.guide;
        s.guide = null;
        s.order = 0;
        wanted = 0;
        events.push({ type: "arrival", index: s.arrived });
      }
    } else if (s.arrived !== null && s.arrived >= 0)
      steer = clamp(sector(s.arrived) * 1.35, -1, 1);
    s.turn = blend(s.turn, steer * 1.03, 3.1, dt);
    s.heading = angle(s.heading + s.turn * dt);
    s.speed = blend(s.speed, wanted, 1.45, dt);
    const px = s.x,
      pz = s.z;
    s.x = clamp(s.x + Math.sin(s.heading) * s.speed * dt, -22, 22);
    s.z = clamp(s.z + Math.cos(s.heading) * s.speed * dt, -43, 15);
    s.meters += Math.hypot(s.x - px, s.z - pz);
    const minY = sandHeight(s.x, s.z) + 1.1,
      target = clamp(-s.depth, minY, -1.1);
    s.tank = blend(
      s.tank,
      clamp(0.5 + (s.y - target) * 0.23 + s.climb * 0.2, 0.06, 0.94),
      1.8,
      dt,
    );
    s.climb += ((0.5 - s.tank) * 4.4 - s.climb * 1.19) * dt;
    s.y = clamp(s.y + s.climb * dt, minY, -1.1);
    if ((s.y === minY && s.climb < 0) || (s.y === -1.1 && s.climb > 0))
      s.climb = 0;
    s.roll = blend(s.roll, -s.turn * s.speed * 0.045, 2.3, dt);
    s.pitch = blend(s.pitch, -s.climb * 0.1, 2.5, dt);
    s.sight = diveSpots.reduce(
      (best, q, i) => (range(i) < range(best) ? i : best),
      0,
    );
    if (s.wave) {
      const w = s.wave;
      w.r += dt * 11;
      diveSpots.forEach((q, i) => {
        if (w.heard & (1 << i)) return;
        const p = creaturePosition(i, s.time);
        const dist = Math.hypot(p.x - w.x, p.y - w.y, p.z - w.z);
        if (w.r >= dist && dist <= 27) {
          w.heard |= 1 << i;
          s.echoes.push(i);
          events.push({ type: "echo", index: i, range: dist });
        }
      });
      if (w.r > 27.5) s.wave = null;
    }
    return events;
  }
  return {
    s,
    range,
    sector,
    step,
    ping,
    manual,
    course,
    setDepth,
    throttle,
    canWatch(i = s.sight) {
      return (
        range(i) < 6.1 && Math.abs(s.y - creaturePosition(i, s.time).y) < 2.5
      );
    },
  };
}
