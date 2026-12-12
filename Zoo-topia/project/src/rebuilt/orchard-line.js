import * as T from "three";
import { trace, solution } from "./rail-layout.js";
export function orchardLine(cells) {
  let result = trace(cells);
  const authored = result.broken === null;
  if (!authored) {
    const demo = Array(12).fill(0);
    for (const [i, v] of solution) demo[i] = v;
    result = trace(demo);
  }
  const points = result.path.map(([x, z]) => new T.Vector3(x * 9, 0, z * 9));
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
  const length = lengths.at(-1);
  function at(m, out) {
    let lo = 1,
      hi = points.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] < m) lo = mid + 1;
      else hi = mid;
    }
    return out.lerpVectors(
      points[lo - 1],
      points[lo],
      (m - lengths[lo - 1]) / (lengths[lo] - lengths[lo - 1]),
    );
  }
  return { at, length, points, authored };
}
