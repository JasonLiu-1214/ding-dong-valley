const rad = Math.PI / 180;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const sailDock = [-28, 34];
export const sailCourses = [
  {
    name: "海风铃航线",
    marks: [[-30, 12], [-9, 3], [-10, 22], sailDock],
    wind: 62 * rad,
  },
  {
    name: "迎风折线航线",
    marks: [[-9, 19], [-9, -1], [-34, 6], sailDock],
    wind: 116 * rad,
  },
];
export const markNames = ["珊瑚铃", "蓝贝铃", "金星铃", "码头"];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function ease(v, a, b) {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
export function sailForces(heading, windFrom, windSpeed, speed, sheet) {
  const angle = Math.abs(wrap(windFrom - heading));
  const apparent = Math.atan2(
    Math.sin(windFrom) * windSpeed + Math.sin(heading) * speed,
    Math.cos(windFrom) * windSpeed + Math.cos(heading) * speed,
  );
  const relative = wrap(apparent - heading),
    ideal = clamp((Math.abs(relative) - 0.5) / 2.27, 0.07, 0.98);
  const efficiency = 1 - 0.72 * Math.min(1, Math.abs(sheet - ideal) * 1.24);
  const pressure = ease(angle, 0.61, 0.99) * efficiency;
  const target = windSpeed * (0.69 + 0.24 * Math.sin(angle)) * pressure;
  return { relative, ideal, pressure, target };
}
export function newSailingCourse(index = 0) {
  const route = sailCourses[index],
    start = route.marks[0];
  const s = {
    x: sailDock[0],
    z: sailDock[1],
    heading: Math.atan2(start[0] - sailDock[0], start[1] - sailDock[1]),
    speed: 0,
    sheet: 0.5,
    autoSheet: true,
    guided: true,
    leg: 0,
    tack: 1,
    tacks: 0,
    track: [],
    sailed: 0,
    wind: route.wind,
    pressure: 0,
    relative: 0,
    turn: 0,
    bank: 0,
    stage: "dock",
  };
  let tackDistance = 0,
    oldSide = 0,
    lastTrail = -2;
  function startTrip() {
    if (s.stage !== "dock") return;
    s.stage = "sailing";
  }
  function step(dt, t, windSpeed, steer = 0, headingTo = null) {
    if (s.stage !== "sailing") return;
    const goal = route.marks[s.leg],
      bearing = Math.atan2(goal[0] - s.x, goal[1] - s.z);
    s.wind =
      route.wind +
      0.055 * Math.sin(t * 0.21 + index) +
      0.026 * Math.sin(t * 0.43);
    if (steer) s.guided = false;
    let wanted = headingTo;
    if (s.guided) {
      const target = wrap(bearing - s.wind),
        side = Math.sign(target) || 1;
      if (Math.abs(target) > 1.0) {
        wanted = bearing;
        s.tack = side;
      } else {
        if (side !== s.tack && Math.abs(target) > 0.41 && tackDistance > 4) {
          s.tack = side;
          tackDistance = 0;
        }
        wanted = s.wind + s.tack * 1.03;
      }
    }
    const turn =
      steer ||
      (wanted === null ? 0 : clamp(wrap(wanted - s.heading) * 1.7, -1, 1));
    s.turn += (turn - s.turn) * (1 - Math.exp(-6 * dt));
    s.heading = wrap(s.heading + s.turn * dt * (0.79 + 0.045 * s.speed));
    const first = sailForces(s.heading, s.wind, windSpeed, s.speed, s.sheet);
    if (s.autoSheet)
      s.sheet += (first.ideal - s.sheet) * (1 - Math.exp(-3.6 * dt));
    const f = sailForces(s.heading, s.wind, windSpeed, s.speed, s.sheet);
    s.relative = f.relative;
    s.pressure = f.pressure;
    s.bank +=
      (Math.sin(f.relative) * f.pressure * 0.13 - s.bank) *
      (1 - Math.exp(-3 * dt));
    s.speed +=
      (f.target - s.speed) *
      (1 - Math.exp(-dt * (f.target > s.speed ? 0.67 : 1.2)));
    const side = Math.sign(wrap(s.wind - s.heading));
    if (
      side !== oldSide &&
      oldSide &&
      Math.abs(wrap(s.wind - s.heading)) < 1.0 &&
      s.speed > 0.4
    )
      s.tacks++;
    oldSide = side;
    tackDistance += s.speed * dt;
    const drift = 0.085 * f.pressure,
      dx = (Math.sin(s.heading) * s.speed - Math.sin(s.wind) * drift) * dt,
      dz = (Math.cos(s.heading) * s.speed - Math.cos(s.wind) * drift) * dt;
    // The practice area is entirely sheltered water, clear of the three islands.
    const x = clamp(s.x + dx, -50, 39),
      z = clamp(s.z + dz, -39, 35.5);
    s.sailed += Math.hypot(x - s.x, z - s.z);
    s.x = x;
    s.z = z;
    if (s.sailed - lastTrail > 1.0) {
      s.track.push([s.x, s.z]);
      if (s.track.length > 768) s.track.shift();
      lastTrail = s.sailed;
    }
    if (Math.hypot(goal[0] - s.x, goal[1] - s.z) < (s.leg === 3 ? 2.5 : 2.45)) {
      s.leg++;
      tackDistance = 8;
      if (s.leg === 4) {
        s.stage = "arrived";
        s.speed = 0;
        s.pressure = 0;
        s.turn = 0;
      }
    }
  }
  return { s, route, startTrip, step };
}
