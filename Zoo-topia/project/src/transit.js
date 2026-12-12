import * as T from "three";
const v = () => new T.Vector3();
const world = (node) => node.getWorldPosition(v());
const smooth = (n) => T.MathUtils.smoothstep(n, 0, 1);

// The passenger follows the same sequence of real model anchors in reverse on arrival.
export function boardWaypoints(obj, index, from) {
  const a = obj.userData.access,
    seat = a.seats[index];
  const anchors = [
    a.approach,
    a.threshold,
    ...(a.entrySteps || []),
    a.aisle,
    seat.entry,
    ...(seat.aisle || []),
    seat.seat,
  ].filter(Boolean);
  const points = [from.clone()];
  for (const anchor of anchors) {
    const p = anchor.isVector3 ? anchor.clone() : world(anchor);
    if (p.distanceToSquared(points.at(-1)) > 0.002) points.push(p);
  }
  if (points.length === 1) points.push(world(seat.seat));
  return {
    points,
    distances: points.slice(1).map((p, i) => p.distanceTo(points[i])),
  };
}
export function placePassenger(path, t, avatar) {
  let remaining = smooth(t) * path.distances.reduce((a, b) => a + b, 0);
  const last = path.distances.length - 1;
  for (let i = 0; i <= last; i++) {
    const d = path.distances[i];
    if (remaining <= d || i === last) {
      const a = path.points[i],
        b = path.points[i + 1],
        f = Math.min(1, remaining / Math.max(d, 0.0001));
      avatar.position.lerpVectors(a, b, f);
      if (Math.hypot(b.x - a.x, b.z - a.z) > 0.01)
        avatar.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      return;
    }
    remaining -= d;
  }
}
export function seatCamera(ride, pos, aim, yaw, pitch) {
  const view = ride.obj.userData.access.seats[ride.index];
  view.eye.getWorldPosition(pos);
  view.lookAt.getWorldPosition(aim);
  const base = aim.sub(pos).normalize(),
    angle = Math.atan2(base.x, base.z) + yaw;
  const elevation = T.MathUtils.clamp(Math.asin(base.y) - pitch, -1.28, 1.25);
  aim
    .set(
      Math.sin(angle) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(angle) * Math.cos(elevation),
    )
    .multiplyScalar(8)
    .add(pos);
}
export function photoAngles(ride, subject) {
  const view = ride.obj.userData.access.seats[ride.index],
    eye = world(view.eye),
    base = world(view.lookAt).sub(eye).normalize(),
    to = subject.clone().sub(eye).normalize();
  return {
    yaw: Math.atan2(to.x, to.z) - Math.atan2(base.x, base.z),
    pitch: Math.asin(base.y) - Math.asin(to.y),
  };
}
