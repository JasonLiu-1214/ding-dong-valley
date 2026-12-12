import * as T from "three";
import { bake, finish, oval } from "./craft.js";

const stations = [0.3, 0.49, 0.68];
const paints = [0xf2b24a, 0xe88c9a, 0x5ab6bd];
const eased = (t) => t * t * (3 - 2 * t);
const clamp = T.MathUtils.clamp;

function hoop(color) {
  const root = new T.Group();
  const enamel = finish(color, 0.18, 0.33),
    ivory = finish(0xffecc5, 0.12, 0.38);
  const rim = new T.Mesh(new T.TorusGeometry(3.95, 0.17, 12, 80), enamel);
  root.add(rim);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const trim = new T.Mesh(
      new T.TorusGeometry(3.95, 0.185, 10, 4, 0.105),
      ivory,
    );
    trim.rotation.z = a;
    root.add(trim);
  }
  for (const side of [-1, 1]) {
    oval(root, enamel, side * 4.14, 0, 0, 0.59, 0.19, 0.13);
    oval(root, ivory, side * 4.1, -0.32, 0, 0.38, 0.105, 0.11).rotation.z =
      side * 0.37;
  }
  return bake(root);
}

export function makeFlightSchool(parent, route, length) {
  const root = new T.Group();
  root.visible = false;
  parent.add(root);
  const rings = paints.map((c) => hoop(c));
  root.add(...rings);
  const targets = [
    [3, 2],
    [-2.8, -1.9],
    [2.2, -2.2],
  ];
  const dir = new T.Vector3(),
    frame = new T.Vector3();
  let round = 0,
    offsetX = 0,
    offsetY = 0,
    assisted = false,
    committed = false,
    waiting = false,
    bank = 0;
  const duration = length / 7;
  function start() {
    root.visible = true;
    round = 0;
    offsetX = offsetY = bank = 0;
    assisted = committed = waiting = false;
    const side = Math.random() < 0.5 ? -1 : 1;
    rings.forEach((ring, i) => {
      const u = eased(stations[i]);
      route.getPointAt(u, ring.position);
      route.getTangentAt(u, dir);
      const h = Math.atan2(dir.x, dir.z);
      const x = Math.abs(targets[i][0]) * (i === 1 ? -1 : 1) * side;
      targets[i][0] = x;
      ring.position.x -= Math.cos(h) * x;
      ring.position.z += Math.sin(h) * x;
      ring.position.y += targets[i][1] + 0.85;
      ring.rotation.set(0, h, 0);
      ring.visible = i === 0;
    });
  }
  function advance(previous, dt, keys) {
    // Leave the ring in place until the following camera has flown through.
    for (let i = 0; i < round; i++)
      if (previous > stations[i] * duration + 3.5) rings[i].visible = false;
    if (round === 3) return previous + dt;
    const [x, y] = targets[round];
    const moving = (keys.x || keys.y) && !committed;
    if (moving) assisted = false;
    if (assisted || committed) {
      offsetX = T.MathUtils.damp(offsetX, x, 3, dt);
      offsetY = T.MathUtils.damp(offsetY, y, 3, dt);
    } else {
      offsetX = clamp(offsetX + keys.x * dt * 4.3, -4.6, 4.6);
      offsetY = clamp(offsetY + keys.y * dt * 3.1, -3.2, 3.2);
    }
    bank = T.MathUtils.damp(bank, moving ? keys.x * 0.18 : 0, 5, dt);
    const crossing = stations[round] * duration;
    const approach = crossing - 1.05;
    let next = previous + dt;
    waiting = false;
    if (next >= approach && !committed) {
      if (Math.hypot(x - offsetX, y - offsetY) <= 1.12) committed = true;
      else {
        next = approach;
        waiting = true;
      }
    }
    if (next >= crossing && committed) {
      round++;
      if (round < 3) rings[round].visible = true;
      assisted = committed = false;
    }
    return next;
  }
  function pose(plane, t) {
    const lift =
      T.MathUtils.smoothstep(t, 0.09, 0.2) *
      (1 - T.MathUtils.smoothstep(t, 0.75, 0.91));
    const h = plane.rotation.y;
    plane.position.x -= Math.cos(h) * offsetX * lift;
    plane.position.z += Math.sin(h) * offsetX * lift;
    plane.position.y += offsetY * lift;
    plane.rotation.z += bank * lift;
  }
  function camera(plane, pos, aim, aspect) {
    const yaw = plane.rotation.y;
    frame.set(Math.sin(yaw), 0, Math.cos(yaw));
    const radius = Math.max(13.2, 12.1 / aspect);
    pos.copy(plane.position).addScaledVector(frame, -radius);
    pos.y += radius * 0.39;
    aim.copy(plane.position).addScaledVector(frame, 4.5);
    aim.y += 1.05;
    if (round < rings.length) {
      const center = rings[round].position;
      const distance = plane.position.distanceTo(center);
      const approaching = 1 - T.MathUtils.smoothstep(distance, 10, 28);
      aim.lerp(center, 0.66 * approaching);
    }
  }
  function hint() {
    if (round === 3) return "三个彩环都穿过啦，准备降落";
    const base = "第" + (round + 1) + "个彩环";
    if (!waiting) return base + " · 对准圆心";
    const dx = targets[round][0] - offsetX,
      dy = targets[round][1] - offsetY;
    return (
      base +
      " · " +
      (Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "往右一点 →"
          : "往左一点 ←"
        : dy > 0
          ? "再升高一点 ↑"
          : "再降低一点 ↓")
    );
  }
  return {
    start,
    advance,
    pose,
    camera,
    hint,
    assist() {
      if (round < 3) assisted = true;
    },
    stop() {
      root.visible = false;
    },
    get active() {
      return root.visible;
    },
    get waiting() {
      return waiting;
    },
    get round() {
      return round;
    },
    read() {
      return root.visible
        ? {
            round,
            waiting,
            assisted,
            x: offsetX,
            y: offsetY,
            target: targets[round]?.slice() ?? null,
          }
        : null;
    },
  };
}
