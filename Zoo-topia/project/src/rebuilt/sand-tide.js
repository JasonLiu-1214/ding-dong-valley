// A signed discharge on each edge transports water between adjacent columns.
// Limit outgoing edges together, so a dry cell cannot lend water to its neighbours.
export function tidalWater(nx, nz, sand, level) {
  const count = nx * nz,
    depth = new Float32Array(count),
    qx = new Float32Array(count),
    qz = new Float32Array(count),
    out = new Float32Array(count),
    surface = new Float32Array(count),
    delta = new Float32Array(count);
  const fresh = new Float32Array(count),
    dyeChange = new Float32Array(count),
    concentration = new Float32Array(count),
    wetness = new Float32Array(count),
    dt = 1 / 28;
  let accumulated = 0,
    time = 0,
    cycle = -1,
    sea = level,
    exchange = 0;
  function reset() {
    depth.fill(0);
    qx.fill(0);
    qz.fill(0);
    wetness.fill(0);
    fresh.fill(0);
    time = accumulated = exchange = 0;
    cycle = -1;
    sea = level;
    for (let j = 0; j < Math.min(nz, 7); j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        depth[k] = Math.max(0, sea - sand[k]);
        wetness[k] = Math.min(1, depth[k] * 9);
      }
  }
  function levelAt(t) {
    if (t < 0) return level;
    const f = Math.min(1, t / 9, Math.max(0, (32 - t) / 10));
    return level + 0.36 * f * f * (3 - 2 * f);
  }
  function start() {
    if (cycle >= 0) return false;
    cycle = 0;
    fresh.fill(0);
    return true;
  }
  function solve() {
    time += dt;
    if (cycle >= 0) cycle += dt;
    sea = levelAt(cycle);
    out.fill(0);
    delta.fill(0);
    dyeChange.fill(0);
    for (let i = 0; i < count; i++) {
      surface[i] = depth[i] + sand[i];
      concentration[i] = depth[i] > 0.00001 ? fresh[i] / depth[i] : 0;
    }
    for (let y = 0; y < nz; y++)
      for (let x = 0; x < nx; x++) {
        const k = y * nx + x;
        if (x < nx - 1) flow(k, k + 1, qx);
        if (y < nz - 1) flow(k, k + nx, qz);
      }
    for (let i = 0; i < count; i++)
      out[i] = out[i] > depth[i] ? depth[i] / out[i] : 1;
    for (let y = 0; y < nz; y++)
      for (let x = 0; x < nx; x++) {
        const k = y * nx + x;
        if (x < nx - 1) move(k, k + 1, qx);
        if (y < nz - 1) move(k, k + nx, qz);
      }
    for (let i = 0; i < count; i++) {
      depth[i] = Math.max(0, depth[i] + delta[i]);
      fresh[i] = Math.max(0, Math.min(depth[i], fresh[i] + dyeChange[i]));
      if (i < nx) {
        const boundary = Math.max(0, sea - sand[i]);
        exchange += boundary - depth[i];
        depth[i] = boundary;
        fresh[i] = cycle >= 0 ? boundary : 0;
      }
      wetness[i] = Math.max(
        wetness[i] - 0.009 * dt,
        Math.min(1, depth[i] * 30),
      );
    }
    if (cycle >= 32) {
      cycle = -1;
      return true;
    }
  }
  function flow(a, b, edge) {
    // At a step in the beach only the water overtopping the higher bed is mobile.
    const sill = Math.max(sand[a], sand[b]),
      ha = Math.max(0, surface[a] - sill),
      hb = Math.max(0, surface[b] - sill);
    let f = edge[a] * 0.83 + (ha - hb) * 0.31;
    if ((f >= 0 && ha < 0.00012) || (f < 0 && hb < 0.00012)) f = 0;
    f = Math.max(-0.052, Math.min(0.052, f));
    edge[a] = f;
    out[f >= 0 ? a : b] += Math.abs(f);
  }
  function move(a, b, edge) {
    const f = edge[a] * out[edge[a] >= 0 ? a : b];
    edge[a] = f;
    delta[a] -= f;
    delta[b] += f;
    const dye = f * concentration[f >= 0 ? a : b];
    dyeChange[a] -= dye;
    dyeChange[b] += dye;
  }
  function advance(seconds) {
    let done = false;
    accumulated += Math.min(0.25, seconds);
    while (accumulated + 1e-9 >= dt) {
      accumulated -= dt;
      if (solve()) done = true;
    }
    return done;
  }
  reset();
  return {
    depth,
    flowX: qx,
    flowZ: qz,
    fresh,
    wetness,
    start,
    reset,
    advance,
    get cycle() {
      return cycle;
    },
    get sea() {
      return sea;
    },
    get time() {
      return time;
    },
    get exchange() {
      return exchange;
    },
  };
}
