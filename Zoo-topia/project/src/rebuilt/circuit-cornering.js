// Work in metres along the closed road. The wheelbase averages tiny tangent
// changes at spline joins, and the braking distances carry across the lap seam.
export function makeCornerGuide(route, length, halfWheelbase) {
  const count = Math.ceil(length / 0.14),
    ds = length / count;
  const heading = new Float64Array(count),
    curvature = new Float64Array(count);
  const forward = new Float32Array(count),
    reverse = new Float32Array(count);
  const wrap = (u) => u - Math.floor(u);
  const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  for (let i = 0; i < count; i++) {
    const behind = route.getPointAt(wrap(i / count - halfWheelbase / length));
    const ahead = route.getPointAt(wrap(i / count + halfWheelbase / length));
    heading[i] = Math.atan2(ahead.x - behind.x, ahead.z - behind.z);
  }
  for (let i = 0; i < count; i++) {
    const prev = (i + count - 1) % count,
      next = (i + 1) % count;
    curvature[i] = turn(heading[next], heading[prev]) / (2 * ds);
    // Include both adjacent intervals when limiting the angular velocity.
    const bend =
      Math.max(
        Math.abs(turn(heading[i], heading[prev])),
        Math.abs(turn(heading[next], heading[i])),
      ) / ds;
    forward[i] = reverse[i] = Math.min(7, 1.02 / Math.max(0.001, bend));
  }
  // Maximum approach speed from which a gentle brake can reach the next bend.
  for (let step = 0; step < 2 * count; step++) {
    const i = count - 1 - (step % count),
      j = step % count,
      brake = 2 * 1.8 * ds;
    forward[i] = Math.min(
      forward[i],
      Math.sqrt(forward[(i + 1) % count] ** 2 + brake),
    );
    reverse[j] = Math.min(
      reverse[j],
      Math.sqrt(reverse[(j + count - 1) % count] ** 2 + brake),
    );
  }
  function between(values, u) {
    const p = wrap(u) * count,
      i = Math.floor(p);
    return values[i] + (values[(i + 1) % count] - values[i]) * (p - i);
  }
  return {
    heading(u) {
      const p = wrap(u) * count,
        i = Math.floor(p);
      return heading[i] + turn(heading[(i + 1) % count], heading[i]) * (p - i);
    },
    steering(u) {
      return Math.atan(2 * halfWheelbase * between(curvature, u));
    },
    limit(u, v) {
      return between(v < 0 ? reverse : forward, u);
    },
  };
}
