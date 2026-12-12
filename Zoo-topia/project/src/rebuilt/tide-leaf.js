const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function tideLeaf(water, pools, bounds) {
  let s = null;
  function launch(x, z) {
    const w = water(x, z);
    if (w.depth < 0.021) return false;
    s = {
      x,
      z,
      y: w.bed + w.depth,
      vx: 0,
      vz: 0,
      h: 0,
      meters: 0,
      arrived: -1,
      afloat: true,
      path: [[x, z]],
      lastX: x,
      lastZ: z,
    };
    return true;
  }
  function step(dt) {
    if (!s) return false;
    let arrived = false;
    for (let next = dt; next > 0.00001; next -= 1 / 50) {
      const t = Math.min(next, 1 / 50),
        w = water(s.x, s.z);
      s.afloat = w.depth >= 0.021;
      s.y = w.bed + Math.max(w.depth, 0.008);
      if (!s.afloat || s.arrived >= 0) {
        s.vx = s.vz = 0;
        continue;
      }
      const ease = 1 - Math.exp(-5 * t);
      s.vx += (clamp(w.vx, -1.25, 1.25) - s.vx) * ease;
      s.vz += (clamp(w.vz, -1.25, 1.25) - s.vz) * ease;
      const x = clamp(s.x + s.vx * t, -bounds[0], bounds[0]),
        z = clamp(s.z + s.vz * t, -bounds[1], bounds[1]);
      // A hull may brush a bank and slip along it, but it cannot move across dry sand.
      const lastX = s.x,
        lastZ = s.z;
      if (water(x, z).depth >= 0.018) {
        s.x = x;
        s.z = z;
      } else if (water(x, s.z).depth >= 0.018) {
        s.x = x;
        s.vz = 0;
      } else if (water(s.x, z).depth >= 0.018) {
        s.z = z;
        s.vx = 0;
      } else {
        s.vx = s.vz = 0;
      }
      s.meters += Math.hypot(s.x - lastX, s.z - lastZ);
      if (Math.hypot(s.vx, s.vz) > 0.017) {
        const a = Math.atan2(s.vx, s.vz) - s.h;
        s.h += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-3 * t));
      }
      if (Math.hypot(s.x - s.lastX, s.z - s.lastZ) > 0.064) {
        s.path.push([s.x, s.z]);
        s.lastX = s.x;
        s.lastZ = s.z;
        if (s.path.length > 500) s.path = s.path.filter((_, i) => i % 2 === 0);
      }
      for (const [i, [px, pz]] of pools.entries())
        if (Math.hypot(s.x - px, s.z - pz) < 0.4) {
          s.arrived = i;
          arrived = true;
          break;
        }
    }
    return arrived;
  }
  return {
    launch,
    step,
    clear() {
      s = null;
    },
    get boat() {
      return s;
    },
  };
}
