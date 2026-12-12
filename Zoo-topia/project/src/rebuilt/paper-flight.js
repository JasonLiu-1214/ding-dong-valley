// Coordinates in meadow metres. Flight and the launch preview share a fixed step.
export const stepTime = 1 / 90;
export const folds = [
  {
    name: "雨燕",
    color: 0xd88169,
    span: 0.49,
    length: 0.91,
    lift: 0.291,
    drag: 0.071,
  },
  {
    name: "海鸥",
    color: 0x649c9a,
    span: 0.75,
    length: 0.69,
    lift: 0.372,
    drag: 0.141,
  },
  {
    name: "飞翼",
    color: 0xe1af57,
    span: 0.61,
    length: 0.76,
    lift: 0.267,
    drag: 0.098,
  },
];
export const winds = [
  [0.46, -0.06],
  [-1.13, 0.12],
  [0.92, -0.23],
];
export const ground = (x, z) =>
  0.08 +
  0.68 * Math.tanh((z + 5) * 0.19) +
  0.045 * Math.sin(x * 0.43 + z * 0.16) +
  0.032 * Math.cos(z * 0.48);
export function throwPlane(yaw, power) {
  const v = 4.15 + power * 4.7;
  return {
    x: 0,
    y: ground(0, 0) + 1.6,
    z: 0,
    vx: Math.sin(yaw) * v,
    vy: 0.64 + power * 0.89,
    vz: -Math.cos(yaw) * v,
    time: 0,
    landed: false,
  };
}
export function stepFlight(p, fold, wind) {
  if (p.landed) return;
  const dt = stepTime;
  const ax = p.vx - wind[0],
    az = p.vz - wind[1],
    speed2 = ax * ax + az * az;
  const drag = fold.drag + 0.009 * Math.sqrt(speed2);
  p.vx -= ax * drag * dt;
  p.vz -= az * drag * dt;
  p.vy +=
    (-4.1 + (fold.lift * speed2) / (1 + 0.053 * speed2) - p.vy * 1.39) * dt;
  const gap = p.y - ground(p.x, p.z) - 0.07;
  const dx = p.vx * dt,
    dy = p.vy * dt,
    dz = p.vz * dt;
  p.x += dx;
  p.y += dy;
  p.z += dz;
  p.time += dt;
  const nextGap = p.y - ground(p.x, p.z) - 0.07;
  if (nextGap <= 0) {
    const back = Math.min(
      1,
      Math.max(0, -nextGap / Math.max(0.00001, gap - nextGap)),
    );
    p.x -= dx * back;
    p.z -= dz * back;
    p.y = ground(p.x, p.z) + 0.07;
    p.landed = true;
  }
}
export function predict(yaw, power, fold, wind, sample) {
  const p = throwPlane(yaw, power);
  for (let i = 0; i < 1400 && !p.landed; i++) {
    stepFlight(p, fold, wind);
    if (sample && i % 10 === 0) sample(p);
  }
  return p;
}
export const pads = [
  { name: "雏菊圈", x: -2.3, z: -14.2, r: 2.05, color: 0xf4d992 },
  { name: "风车圈", x: 4.4, z: -21.5, r: 2.35, color: 0x8cc9c4 },
  { name: "星星圈", x: -5.6, z: -27.1, r: 2.6, color: 0xe7a9ad },
];
export function findThrow(fold, wind, pad) {
  // Refine around the best throw; nothing moves until the player launches it.
  let yaw = Math.atan2(pad.x, -pad.z),
    power = 0.43,
    best = Infinity;
  for (const [angleStep, powerStep] of [
    [0.1, 0.15],
    [0.025, 0.0375],
    [0.005, 0.009],
  ]) {
    const center = yaw,
      force = power;
    for (let a = -3; a <= 3; a++)
      for (let b = -3; b <= 3; b++) {
        const h = Math.max(-0.68, Math.min(0.68, center + a * angleStep)),
          p = Math.max(0, Math.min(1, force + b * powerStep));
        const land = predict(h, p, fold, wind),
          d = Math.hypot(land.x - pad.x, land.z - pad.z);
        if (d < best) {
          best = d;
          yaw = h;
          power = p;
        }
      }
  }
  return { yaw, power };
}
