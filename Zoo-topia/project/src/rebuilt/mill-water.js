export const columns = 4,
  rows = 3;
export const channels = ["直槽", "弯槽", "三通", "十字槽"];
const basic = [5, 3, 11, 15],
  directions = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  tau = 2 * Math.PI;
export const beds = ["铃兰圃", "金盏圃", "风铃草圃"];
const designed = [
  [1, 1],
  [1, 1],
  [0, 1],
  [0, 1],
  [0, 1],
  [2, 0],
  [2, 2],
  [0, 1],
  [1, 0],
  [0, 1],
  [1, 0],
  [0, 1],
];
export function plan() {
  return designed.map((p) => [...p]);
}
export function starter() {
  const a = plan();
  a[1][1] = 0;
  a[10][1] = 3;
  return a;
}
export const mask = ([t, r]) => ((basic[t] << r) | (basic[t] >> (4 - r))) & 15;
export const elevation = (i) =>
  (3 - (i % columns)) * 0.155 + (Math.floor(i / columns) === 1 ? 0.1 : 0);
export function validBoard(b) {
  return (
    Array.isArray(b) &&
    b.length === 12 &&
    b.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every((v) => Number.isInteger(v) && v >= 0 && v <= 3),
    )
  );
}
export function newMill(board = starter(), restored = [0, 0, 0]) {
  const pieces = (validBoard(board) ? board : starter()).map((a) => [...a]);
  const water = new Float64Array(12),
    bucket = new Float64Array(16),
    outlets = new Float64Array(48),
    bedFlow = new Float64Array(3),
    wet = new Float64Array(3),
    delta = new Float64Array(12),
    demand = new Float64Array(12),
    stream = new Float64Array(48);
  const sprouts = Float64Array.from([0, 1, 2], (i) =>
    Number.isFinite(restored?.[i]) ? Math.max(0, Math.min(1, restored[i])) : 0,
  );
  let angle = 0.079,
    omega = 0.0,
    gate = 1,
    waste = 0,
    intake = 0,
    delivered = 0,
    tail = 0,
    seconds = 0;
  const level = [0, 1.05, 1.7],
    cap = 0.34;
  function neighbour(i, k) {
    const [dx, dz] = directions[k],
      c = (i % 4) + dx,
      r = Math.floor(i / 4) + dz;
    return c >= 0 && c < 4 && r >= 0 && r < 3 ? r * 4 + c : -1;
  }
  function mechanical(dt) {
    const inflow = level[gate] * dt;
    intake += inflow;
    const fill = ((Math.round(((0.49 - angle) * 16) / tau) % 16) + 16) % 16;
    const held = Math.min(inflow, cap - bucket[fill]);
    bucket[fill] += held;
    let discharged = inflow - held,
      torque = 0.024;
    for (let i = 0; i < 16; i++) {
      const a = angle + (i * tau) / 16,
        spilling = Math.max(0, -Math.cos(a) - 0.15);
      const drain = Math.min(
        bucket[i],
        bucket[i] * (0.035 + spilling * 5.3) * dt,
      );
      bucket[i] -= drain;
      discharged += drain;
      torque += Math.sin(a) * bucket[i] * 1.85;
    }
    omega = Math.max(
      0,
      omega + (torque - 0.032 - omega * 0.57 - omega * omega * 0.27) * dt,
    );
    angle = (angle + omega * dt) % tau;
    return discharged;
  }
  function flow(dt) {
    const feed = mechanical(dt);
    if (mask(pieces[4]) & 8) water[4] += feed;
    else waste += feed;
    tail += (feed / dt - tail) * (1 - Math.exp(-6 * dt));
    demand.fill(0);
    delta.fill(0);
    stream.fill(0);
    bedFlow.fill(0);
    for (let i = 0; i < 12; i++) {
      const open = mask(pieces[i]),
        h = elevation(i) + water[i] * 0.69;
      for (let k = 0; k < 4; k++) {
        if (!(open & (1 << k)) || !water[i] || (i === 4 && k === 3)) continue;
        const n = neighbour(i, k),
          connected = n >= 0 && mask(pieces[n]) & (1 << (k + 2) % 4);
        const target = connected
          ? elevation(n) + water[n] * 0.69
          : elevation(i) - 0.027;
        const head = h - target;
        if (head <= 0) continue;
        const rate =
          Math.min(2.6, 2.1 * Math.sqrt(head)) * Math.min(1, water[i] * 6.4);
        stream[i * 4 + k] = rate;
        demand[i] += rate * dt;
      }
    }
    for (let i = 0; i < 12; i++) {
      const throttle = demand[i] > water[i] ? water[i] / demand[i] : 1;
      for (let k = 0; k < 4; k++) {
        const amount = stream[i * 4 + k] * throttle * dt;
        outlets[i * 4 + k] +=
          (amount / dt - outlets[i * 4 + k]) * (1 - Math.exp(-7 * dt));
        if (!amount) continue;
        delta[i] -= amount;
        const n = neighbour(i, k);
        if (n >= 0 && mask(pieces[n]) & (1 << (k + 2) % 4)) delta[n] += amount;
        else if (i % 4 === 3 && k === 1) {
          const row = Math.floor(i / 4);
          bedFlow[row] += amount / dt;
          delivered += amount;
        } else waste += amount;
      }
    }
    for (let i = 0; i < 12; i++) {
      water[i] = Math.max(0, water[i] + delta[i]);
      if (water[i] > 1.25) {
        waste += water[i] - 1.25;
        water[i] = 1.25;
      }
    }
    for (let i = 0; i < 3; i++) {
      wet[i] += (bedFlow[i] - wet[i]) * (1 - Math.exp(-3 * dt));
      sprouts[i] = Math.min(1, sprouts[i] + bedFlow[i] * dt * 0.24);
    }
    seconds += dt;
  }
  function step(dt) {
    for (let remaining = Math.max(0, dt); remaining > 0.0000001; ) {
      const d = Math.min(1 / 45, remaining);
      flow(d);
      remaining -= d;
    }
  }
  function set(i, type, rot) {
    pieces[i] = [type, ((rot % 4) + 4) % 4];
  }
  function help() {
    const i = pieces.findIndex((p, i) => mask(p) !== mask(designed[i]));
    if (i >= 0) set(i, ...designed[i]);
    return i;
  }
  return {
    pieces,
    water,
    bucket,
    outlets,
    bedFlow,
    wet,
    sprouts,
    step,
    help,
    rotate(i) {
      set(i, pieces[i][0], pieces[i][1] + 1);
    },
    replace(i) {
      set(i, (pieces[i][0] + 1) % 4, pieces[i][1]);
    },
    setGate(k) {
      gate = Math.max(0, Math.min(2, k));
    },
    get gate() {
      return gate;
    },
    get angle() {
      return angle;
    },
    get speed() {
      return omega;
    },
    get tail() {
      return tail;
    },
    read() {
      return {
        board: pieces.map((p) => [...p]),
        gate,
        angle,
        speed: omega,
        wet: [...wet],
        sprouts: [...sprouts],
        water: [...water],
        buckets: [...bucket],
        intake,
        waste,
        delivered,
        seconds,
      };
    },
  };
}
