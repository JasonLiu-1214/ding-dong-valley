import { tideLeaf } from "./tide-leaf.js";
import { tidalWater } from "./sand-tide.js";
export const nx = 67,
  nz = 51,
  spacing = 0.1,
  halfX = ((nx - 1) * spacing) / 2,
  halfZ = ((nz - 1) * spacing) / 2;
export const pools = [
    [-1.44, 0.8],
    [1.47, 0.68],
  ],
  seaLevel = 0.105;
export const sandModes = ["挖水沟", "倒扣沙桶", "印贝壳", "抹平沙面"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  smooth = (t) => t * t * (3 - 2 * t);
export const gridX = (i) => (i % nx) * spacing - halfX,
  gridZ = (i) => Math.floor(i / nx) * spacing - halfZ;
export function site(x, z) {
  return (
    clamp(Math.round((z + halfZ) / spacing), 0, nz - 1) * nx +
    clamp(Math.round((x + halfX) / spacing), 0, nx - 1)
  );
}
export function beachHeight(x, z) {
  let h =
    0.031 +
    0.132 * (z + halfZ) +
    0.015 * Math.sin(x * 2.2 + z * 0.71) +
    0.009 * Math.sin(z * 3.1 - x);
  h += 0.23 * Math.exp(-((z + 0.45 + 0.13 * Math.sin(1.4 * x)) ** 2) / 0.072);
  for (const [px, pz] of pools)
    h -= 0.24 * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 0.095);
  return h;
}
const guides = pools.map(([x, z], i) => [
  [x * 0.52, -1.92],
  [x * 0.61, -1.22],
  [x * 0.79, -0.66],
  [x * 0.86, -0.16],
  [x * 0.95, 0.27],
  [x, z],
]);
export function sandSculpt(saved) {
  const n = nx * nz,
    base = Float32Array.from({ length: n }, (_, i) =>
      beachHeight(gridX(i), gridZ(i)),
    ),
    bed = base.slice();
  let towers = [],
    touched = [false, false],
    undo = [],
    revision = 0,
    brushes = 0;
  if (
    saved?.v === 1 &&
    Array.isArray(saved.offsets) &&
    saved.offsets.length === n &&
    saved.offsets.every((q) => Number.isInteger(q) && Math.abs(q) <= 1600)
  ) {
    for (let i = 0; i < n; i++) bed[i] += saved.offsets[i] / 1000;
    towers = (Array.isArray(saved.towers) ? saved.towers : [])
      .filter(
        (p) =>
          Array.isArray(p) &&
          p.length === 2 &&
          p.every(Number.isFinite) &&
          Math.abs(p[0]) < halfX &&
          Math.abs(p[1]) < halfZ,
      )
      .slice(-50);
  }
  const tide = tidalWater(nx, nz, bed, seaLevel);
  const boat = tideLeaf(sampleWater, pools, [halfX - 0.08, halfZ - 0.08]);
  function sampleWater(x, z) {
    const u = clamp((x + halfX) / spacing, 0.01, nx - 1.01),
      v = clamp((z + halfZ) / spacing, 0.01, nz - 1.01),
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j;
    let depth = 0,
      land = 0,
      fx = 0,
      fz = 0;
    for (let dz = 0; dz < 2; dz++)
      for (let dx = 0; dx < 2; dx++) {
        const k = (j + dz) * nx + i + dx,
          f = (dx ? a : 1 - a) * (dz ? b : 1 - b);
        depth += f * tide.depth[k];
        land += f * bed[k];
        fx += f * 0.5 * (tide.flowX[k] + (i + dx ? tide.flowX[k - 1] : 0));
        fz += f * 0.5 * (tide.flowZ[k] + (j + dz ? tide.flowZ[k - nx] : 0));
      }
    const speed = (spacing * 28) / Math.max(0.028, depth);
    return { depth, bed: land, vx: fx * speed, vz: fz * speed };
  }
  function launchLeaf(side = 0) {
    const px = pools[side][0] * 0.52;
    // Start just inside the inlet where the low tide is already deep enough.
    for (let j = 7; j >= 1; j--) {
      const z = gridZ(j * nx);
      if (boat.launch(px, z)) return true;
    }
    return false;
  }
  const guideSteps = [0, 1].map((i) =>
    Number.isInteger(saved?.steps?.[i]) ? clamp(saved.steps[i], 0, 5) : 0,
  );
  const silt = new Float32Array(n);
  let lastWash = -10,
    shifted = 0;
  function wash() {
    silt.fill(0);
    let total = 0;
    for (let j = 2; j < nz - 2; j++)
      for (let i = 1; i < nx - 2; i++) {
        const k = j * nx + i;
        if (tide.depth[k] < 0.018) continue;
        const fx = (tide.flowX[k] + tide.flowX[k - 1]) * 0.5,
          fz = (tide.flowZ[k] + tide.flowZ[k - nx]) * 0.5;
        const current = Math.max(Math.abs(fx), Math.abs(fz));
        if (current < 0.0025) continue;
        const other =
          Math.abs(fx) > Math.abs(fz)
            ? k + Math.sign(fx)
            : k + nx * Math.sign(fz);
        if (other % nx === 0 || other % nx === nx - 1) continue;
        const grain = Math.min(
          0.002,
          (current - 0.0025) * 0.23,
          Math.max(0, bed[k] - bed[other] + 0.02) * 0.033,
          Math.max(0, bed[k] - base[k] + 0.47),
        );
        silt[k] -= grain;
        silt[other] += grain;
        total += grain;
      }
    if (total > 0.00001) {
      for (let i = 0; i < n; i++) bed[i] += silt[i];
      revision++;
      shifted += total * spacing * spacing;
    }
  }
  function checkpoint() {
    undo.push({
      shape: bed.slice(),
      towers: towers.map((p) => [...p]),
      steps: [...guideSteps],
    });
    if (undo.length > 12) undo.shift();
  }
  function restore() {
    const v = undo.pop();
    if (!v) return false;
    bed.set(v.shape);
    towers = v.towers;
    guideSteps.splice(0, 2, ...v.steps);
    tide.reset();
    boat.clear();
    lastWash = -10;
    shifted = 0;
    touched = [false, false];
    revision++;
    return true;
  }
  function settle(x, z, r) {
    const cx = Math.round((x + halfX) / spacing),
      cz = Math.round((z + halfZ) / spacing),
      reach = Math.ceil(r / spacing) + 2;
    function slope(a, b) {
      const diff = bed[a] - bed[b],
        limit = 0.092;
      if (Math.abs(diff) <= limit) return;
      const change = Math.sign(diff) * (Math.abs(diff) - limit) * 0.41;
      bed[a] -= change;
      bed[b] += change;
    }
    for (let pass = 0; pass < 3; pass++)
      for (
        let j = Math.max(2, cz - reach);
        j <= Math.min(nz - 3, cz + reach);
        j++
      )
        for (
          let i = Math.max(1, cx - reach);
          i <= Math.min(nx - 3, cx + reach);
          i++
        ) {
          const k = j * nx + i;
          slope(k, k + 1);
          slope(k, k + nx);
        }
  }
  function stamp(x, z, mode, deep = false) {
    if (z < -halfZ + 0.2 || z > halfZ - 0.16 || Math.abs(x) > halfX - 0.18)
      return false;
    const r = mode === 1 ? 0.64 : mode === 0 ? 0.47 : mode === 2 ? 0.31 : 0.36,
      changes = [];
    let plus = 0,
      minus = 0,
      center = bed[site(x, z)];
    for (
      let j = Math.max(2, Math.floor((z - r + halfZ) / spacing));
      j <= Math.min(nz - 2, Math.ceil((z + r + halfZ) / spacing));
      j++
    )
      for (
        let i = Math.max(1, Math.floor((x - r + halfX) / spacing));
        i <= Math.min(nx - 2, Math.ceil((x + r + halfX) / spacing));
        i++
      ) {
        const k = j * nx + i,
          dx = gridX(k) - x,
          dz = gridZ(k) - z,
          f = Math.hypot(dx, dz) / r;
        if (f > 1) continue;
        const angle = Math.atan2(dz, dx);
        let d;
        if (mode === 0) {
          d =
            f < 0.62
              ? -(deep ? 0.135 : 0.095) * (1 - smooth(f / 0.62))
              : 0.047 * Math.sin((Math.PI * (f - 0.62)) / 0.38);
        } else if (mode === 1) {
          if (f < 0.53) {
            const crown =
              0.36 +
              0.075 * (Math.cos(angle * 10) > 0.05 && f > 0.32 ? 1 : 0) -
              0.04 * f;
            d =
              Math.max(0, center + crown - bed[k]) *
              (1 - smooth(clamp((f - 0.42) / 0.11, 0, 1)));
          } else d = -0.14 * Math.sin((Math.PI * (f - 0.53)) / 0.47);
        } else if (mode === 2) {
          const lobe = Math.max(0, 1 - f),
            ridge = 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(angle * 10));
          d =
            f < 0.75
              ? -0.092 * ridge * lobe
              : 0.036 * Math.sin((Math.PI * (f - 0.75)) / 0.25);
        } else {
          const near =
            (bed[k - 1] + bed[k + 1] + bed[k - nx] + bed[k + nx]) * 0.25;
          d = (near - bed[k]) * 0.98 * (1 - f);
        }
        d = clamp(d, base[k] - 0.52 - bed[k], base[k] + 1.12 - bed[k]);
        if (d > 0) plus += d;
        else minus -= d;
        changes.push([k, d]);
      }
    if (plus < 0.0001 || minus < 0.0001) return false;
    const common = Math.min(plus, minus),
      pr = common / plus,
      mr = common / minus;
    for (const [i, v] of changes) bed[i] += v * (v > 0 ? pr : mr);
    if (mode === 0) settle(x, z, r);
    if (mode === 1) {
      towers = towers.filter((p) => Math.hypot(p[0] - x, p[1] - z) > 0.3);
      towers.push([x, z]);
      if (towers.length > 50) towers.shift();
    }
    brushes++;
    revision++;
    return true;
  }
  function guide() {
    const side = guideSteps[0] <= guideSteps[1] ? 0 : 1,
      points = guides[side],
      i = guideSteps[side];
    if (i >= points.length - 1) return false;
    checkpoint();
    const [a, b] = [points[i], points[i + 1]],
      count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.095);
    for (let j = 0; j <= count; j++) {
      const f = j / count;
      stamp(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0, true);
    }
    guideSteps[side]++;
    return true;
  }
  function advance(dt) {
    const underway = tide.cycle >= 0,
      done = tide.advance(dt);
    if (underway && tide.time - lastWash > 0.23) {
      lastWash = tide.time;
      wash();
    }
    if (underway)
      for (const [i, [x, z]] of pools.entries())
        if (tide.fresh[site(x, z)] > 0.025 && tide.depth[site(x, z)] > 0.045)
          touched[i] = true;
    boat.step(dt);
    return done;
  }
  function highTower() {
    return towers.some(([x, z]) => {
      const k = site(x, z);
      return bed[k] > base[k] + 0.14 && tide.depth[k] < 0.025;
    });
  }
  function startTide() {
    if (!tide.start()) return false;
    touched = [false, false];
    return true;
  }
  function serialise() {
    return {
      v: 1,
      steps: [...guideSteps],
      offsets: Array.from(bed, (v, i) => Math.round((v - base[i]) * 1000)),
      towers: towers.map((p) => p.map((v) => +v.toFixed(2))),
    };
  }
  return {
    bed,
    base,
    tide,
    launchLeaf,
    sampleWater,
    get leaf() {
      return boat.boat;
    },
    checkpoint,
    restore,
    stamp,
    guide,
    advance,
    highTower,
    startTide,
    serialise,
    get shifted() {
      return shifted;
    },
    get touches() {
      return touched;
    },
    get towers() {
      return towers;
    },
    get canUndo() {
      return !!undo.length;
    },
    get guided() {
      return guideSteps[0] + guideSteps[1];
    },
    get revision() {
      return revision;
    },
    get brushes() {
      return brushes;
    },
  };
}
