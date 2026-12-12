import * as T from "three";
const airport = { x: -9, z: 32.5 },
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = T.MathUtils.clamp;
export const weatherSites = [
  {
    id: "mistsample",
    title: "晨雾谷",
    sample: "雾珠",
    x: -31,
    y: 20,
    z: 8,
    color: "#95c8c6",
  },
  {
    id: "maplesample",
    title: "枫叶上升风",
    sample: "枫籽",
    x: 28,
    y: 29,
    z: -19,
    color: "#dc9969",
  },
  {
    id: "snowsample",
    title: "星雪云",
    sample: "雪晶",
    x: -22,
    y: 35,
    z: -38,
    color: "#a4b9e4",
  },
];
export function makeAirspace(ground, buildings = []) {
  const v = new T.Vector3(),
    tangent = new T.Vector3();
  const sites = weatherSites.map((q) => ({
    ...q,
    y: Math.max(q.y, clearance(q.x, q.z) + 2.5),
  }));
  let stage = "runway",
    x,
    z,
    h,
    heading,
    bank,
    pitch,
    speed,
    sec,
    flightTime,
    aimH,
    target,
    progress = [],
    sampled = new Set(),
    nearest,
    range,
    turning = false,
    path = null,
    pathTravel = 0,
    pathLength = 0,
    cruiseSpeed = 8.4,
    track = [],
    lastPlot = 0,
    returnCeiling = 0;
  function clearance(px, pz) {
    const base = ground(px, pz) + 13;
    let high = base;
    for (const box of buildings) {
      const dx = Math.max(0, box.min.x - px, px - box.max.x),
        dz = Math.max(0, box.min.z - pz, pz - box.max.z);
      const fall = T.MathUtils.smoothstep(Math.hypot(dx, dz), 0, 13);
      high = Math.max(high, (box.max.y + 3.4) * (1 - fall) + base * fall);
    }
    return high;
  }
  function reset(found = []) {
    x = airport.x;
    z = airport.z;
    h = ground(x, z) + 0.015;
    heading = Math.PI / 2;
    bank = pitch = speed = sec = flightTime = 0;
    aimH = 18;
    stage = "runway";
    target = null;
    progress = sites.map((_, i) => (found.includes(i) ? 1 : 0));
    sampled = new Set(found);
    nearest = 0;
    range = Infinity;
    path = null;
    turning = false;
    cruiseSpeed = 8.4;
    track = [];
    lastPlot = 0;
  }
  reset();
  function guide(i) {
    if (!sites[i] || stage === "return" || stage === "landed") return;
    target = i;
    turning = false;
  }
  function launch() {
    if (stage !== "runway" && stage !== "landed") return;
    stage = "takeoff";
    sec = 0;
    flightTime = 0;
    track = [];
    lastPlot = 0;
  }
  function returnHome() {
    if (stage !== "air") return false;
    stage = "return";
    target = null;
    sec = 0;
    const y = Math.max(h, clearance(x, z) + 2);
    const ahead = [
      x + Math.sin(heading) * 6,
      Math.max(y, h),
      z + Math.cos(heading) * 6,
    ];
    path = new T.CatmullRomCurve3(
      [
        [x, h, z],
        ahead,
        [-41, Math.max(20, y * 0.79), 24],
        [-40, 15, 32.5],
        [-29, 8, 32.5],
        [-19, ground(-19, 32.5) + 1.2, 32.5],
        [-15, ground(-15, 32.5) + 0.035, 32.5],
        [airport.x, ground(airport.x, airport.z) + 0.015, airport.z],
      ].map((p) => new T.Vector3(...p)),
      false,
    );
    pathTravel = 0;
    pathLength = path.getLength();
    returnCeiling = h;
    return true;
  }
  function air(dt, axes) {
    const manual = Math.abs(axes.x) > 0.03 || Math.abs(axes.y) > 0.03;
    if (manual) target = null;
    const edge = Math.max(Math.abs(x) / 56, Math.abs(z) / 50);
    if (edge > 1.0) turning = true;
    else if (edge < 0.84) turning = false;
    let turn = axes.x,
      vertical = axes.y;
    if (target !== null || turning) {
      const goal = turning ? { x: 0, z: 0, y: h } : sites[target];
      const wish = Math.atan2(goal.x - x, goal.z - z),
        delta = wrap(wish - heading);
      turn = clamp(-delta * 1.32, -1, 1);
      if (!turning) aimH = T.MathUtils.damp(aimH, goal.y, 1.3, dt);
    } else aimH = clamp(aimH + vertical * 5.1 * dt, 13, 47);
    // Positive right stick rotates clockwise from the pilot's seat towards local -X.
    const turnRate = -(turning ? 1.0 : 0.79) * turn;
    bank = T.MathUtils.damp(bank, -turnRate * 0.56, 3.0, dt);
    heading = wrap(heading + turnRate * dt);
    speed = T.MathUtils.damp(speed, cruiseSpeed, 1.1, dt);
    const sn = Math.sin(heading),
      cs = Math.cos(heading);
    x += sn * speed * dt;
    z += cs * speed * dt;
    const floor = clearance(x, z),
      want = Math.max(aimH, floor, clearance(x + sn * 4.7, z + cs * 4.7));
    const prev = h;
    h = Math.max(floor, h + clamp((want - h) * 1.28, -5.2, 7.4) * dt);
    pitch = T.MathUtils.damp(
      pitch,
      -Math.atan2((h - prev) / dt, Math.max(3, speed)),
      3.4,
      dt,
    );
  }
  function step(dt, axes = { x: 0, y: 0 }) {
    const oldStage = stage,
      oldCount = sampled.size;
    if (stage === "runway" || stage === "landed")
      return { stageChanged: false, collected: null };
    sec += dt;
    flightTime += dt;
    if (stage === "takeoff") {
      speed = Math.min(8.4, speed + 2.0 * dt);
      x += speed * dt;
      const f = T.MathUtils.smoothstep(x, -4.7, 15.5);
      h = T.MathUtils.lerp(ground(x, z) + 0.018, 18.5, f);
      pitch = -0.3 * Math.sin(f * Math.PI);
      if (x >= 15.5) {
        stage = "air";
        sec = 0;
        aimH = h;
      }
    } else if (stage === "return") {
      const remaining = Math.max(0, pathLength - pathTravel);
      speed = T.MathUtils.damp(
        speed,
        Math.min(9.8, 2.0 + remaining * 0.5),
        1.6,
        dt,
      );
      pathTravel = Math.min(pathLength, pathTravel + speed * dt);
      const f = pathTravel / pathLength;
      path.getPointAt(f, v);
      path.getTangentAt(f, tangent);
      const threshold = v.z < 31.8 || v.z > 33.2 || v.x < -38 || v.x > -8;
      const localFloor = threshold
        ? clearance(v.x, v.z)
        : ground(v.x, v.z) + 0.015;
      returnCeiling = Math.max(localFloor, returnCeiling - 5.1 * dt);
      x = v.x;
      z = v.z;
      h = Math.max(v.y, returnCeiling);
      const newHeading = Math.atan2(tangent.x, tangent.z);
      bank = T.MathUtils.damp(
        bank,
        clamp((-wrap(newHeading - heading) / dt) * 0.5, -0.38, 0.38),
        2.5,
        dt,
      );
      heading = newHeading;
      pitch = T.MathUtils.damp(
        pitch,
        -Math.asin(clamp(tangent.y, -0.42, 0.42)),
        2.8,
        dt,
      );
      if (f === 1) {
        stage = "landed";
        x = airport.x;
        z = airport.z;
        h = ground(x, z) + 0.015;
        heading = Math.PI / 2;
        speed = bank = pitch = 0;
        sec = 0;
      }
    } else air(dt, axes);
    nearest = 0;
    range = Infinity;
    for (const [i, q] of sites.entries()) {
      const d = Math.hypot(x - q.x, (h - q.y) * 1.25, z - q.z);
      if (d < range) {
        nearest = i;
        range = d;
      }
      if (stage === "air" && !sampled.has(i)) {
        progress[i] = clamp(progress[i] + (d <= 6.4 ? 0.99 : -0.19) * dt, 0, 1);
        if (progress[i] === 1) sampled.add(i);
      }
    }
    if (flightTime - lastPlot >= 0.28 || !track.length || stage === "landed") {
      track.push([x, z, h]);
      lastPlot = flightTime;
      if (track.length > 3500) track = track.filter((_, i) => !(i % 2));
    }
    return {
      stageChanged: stage !== oldStage,
      collected: sampled.size !== oldCount ? nearest : null,
    };
  }
  function throttle() {
    cruiseSpeed = cruiseSpeed < 8 ? 8.4 : cruiseSpeed < 10 ? 11.4 : 6.5;
  }
  return {
    sites,
    reset,
    launch,
    guide,
    release() {
      target = null;
    },
    returnHome,
    step,
    throttle,
    clearance,
    get trace() {
      return track;
    },
    read() {
      return {
        stage,
        x,
        z,
        h,
        heading,
        bank,
        pitch,
        speed,
        target,
        nearest,
        range,
        progress: [...progress],
        sampled: [...sampled],
        turning,
        flightTime,
        cruiseSpeed,
      };
    },
  };
}
