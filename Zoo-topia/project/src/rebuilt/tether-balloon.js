import {cloudMirror} from "./fog-optics.js";
import * as T from "three";
import { bake, box, finish, lathe, oval, wire } from "./craft.js";
import { groundY } from "./garden-terrain.js";

const anchor = [-30, 8];
export const balloonLanding = [anchor[0] + 1.4, anchor[1] + 0.8];
export const balloonLevels = ["草地", "树梢", "屋顶", "云边"];
const heights = [0, 6, 14, 24];
const baseY = groundY(...anchor);
const weave = finish(0xaf7848, 0, 0.85),
  cane = finish(0xd9b277, 0.05, 0.7);
const brass = finish(0xd2a15b, 0.38, 0.4);

function envelope() {
  const profile = [
    [0.36, 2.4],
    [0.55, 2.62],
    [1.04, 3.03],
    [1.55, 3.7],
    [1.95, 4.43],
    [2.05, 5.08],
    [1.98, 5.59],
    [1.72, 6.12],
    [1.22, 6.52],
    [0.64, 6.75],
    [0.08, 6.83],
  ];
  const colors = [0xcb6252, 0xf2cb87, 0x508f84, 0xf8deaa];
  const positions = [],
    indices = [],
    rgb = [];
  const gores = 16,
    steps = 5,
    rows = profile.length;
  const color = new T.Color();
  for (let panel = 0; panel < gores; panel++) {
    color.setHex(colors[panel % 4]);
    const start = positions.length / 3;
    for (let row = 0; row < rows; row++)
      for (let side = 0; side <= steps; side++) {
        const s = side / steps,
          angle = ((panel + s) * Math.PI * 2) / gores;
        const [r, y] = profile[row],
          radius = r * (1 + 0.037 * Math.sin(s * Math.PI));
        positions.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        const highlight = 0.93 + 0.07 * Math.sin(s * Math.PI);
        rgb.push(color.r * highlight, color.g * highlight, color.b * highlight);
        if (row < rows - 1 && side < steps) {
          const a = start + row * (steps + 1) + side,
            b = a + steps + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
      side: T.DoubleSide,
    }),
  );
}

function wickerBasket() {
  const g = new T.Group(),
    rim = finish(0x795038, 0, 0.73);
  box(g, weave, 0, 0.09, 0, 1.25, 0.18, 0.91);
  for (const x of [-0.6, 0.6]) box(g, weave, x, 0.37, 0, 0.08, 0.55, 0.94);
  for (const z of [-0.44, 0.44]) box(g, weave, 0, 0.37, z, 1.28, 0.55, 0.08);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(g, cane, 0, 0.18 + i * 0.093, side * 0.485, 1.28, 0.023, 0.022);
      box(g, cane, side * 0.648, 0.18 + i * 0.093, 0, 0.021, 0.023, 0.94);
    }
    for (let i = -3; i <= 3; i++)
      box(g, rim, i * 0.17, 0.37, side * 0.502, 0.028, 0.54, 0.021);
    for (let i = -2; i <= 2; i++)
      box(g, rim, side * 0.66, 0.37, i * 0.17, 0.021, 0.54, 0.025);
    box(g, rim, side * 0.62, 0.675, 0, 0.11, 0.1, 1.01);
    box(g, rim, 0, 0.675, side * 0.465, 1.33, 0.1, 0.11);
    for (const z of [-0.42, 0.42]) {
      wire(
        g,
        brass,
        [
          [side * 0.6, 0.67, z],
          [side * 0.5, 1.74, z * 0.78],
          [side * 0.34, 2.53, z * 0.55],
        ],
        0.022,
      );
      const sandbag = oval(
        g,
        cane,
        side * 0.7,
        0.26,
        z * 0.52,
        0.125,
        0.17,
        0.105,
      );
      sandbag.rotation.z = -side * 0.1;
    }
  }
  lathe(
    g,
    brass,
    0,
    1.83,
    0,
    [
      [0.11, 0],
      [0.2, 0.07],
      [0.16, 0.2],
    ],
    16,
  );
  return bake(g);
}

export function makeTetherBalloon(parent) {
  let mirror;
  const vehicle = new T.Group();
  vehicle.position.set(anchor[0], baseY + 0.03, anchor[1]);
  parent.add(vehicle);
  vehicle.add(wickerBasket(), envelope());
  const seam = new T.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = 1.99;
    wire(
      seam,
      cane,
      [
        [r * Math.cos(a), 4.55, r * Math.sin(a)],
        [2.11 * Math.cos(a + 0.19), 4.35, 2.11 * Math.sin(a + 0.19)],
        [2.1 * Math.cos(a + 0.39), 4.28, 2.1 * Math.sin(a + 0.39)],
        [2.11 * Math.cos(a + 0.59), 4.35, 2.11 * Math.sin(a + 0.59)],
        [r * Math.cos(a + 0.785), 4.55, r * Math.sin(a + 0.785)],
      ],
      0.021,
    );
  }
  vehicle.add(bake(seam));
  const flame = oval(
    vehicle,
    new T.MeshBasicMaterial({ color: 0xffbb60 }),
    0,
    2.1,
    0,
    0.078,
    0.21,
    0.078,
  );
  flame.castShadow = false;
  flame.visible = false;
  const base = new T.Group();
  lathe(
    base,
    finish(0xb49673),
    0,
    0,
    0,
    [
      [1.68, 0],
      [1.75, 0.035],
      [1.69, 0.09],
    ],
    40,
  );
  const tetherAnchor = new T.Vector3(
    anchor[0] - 1.72,
    baseY + 0.18,
    anchor[1] + 0.7,
  );
  box(base, brass, -1.72, 0.085, 0.7, 0.15, 0.17, 0.16);
  const pad = bake(base);
  pad.position.set(anchor[0], baseY, anchor[1]);
  parent.add(pad);
  const points = new Float32Array(14 * 3);
  const geometry = new T.BufferGeometry();
  const line = new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", line);
  const rope = new T.Line(
    geometry,
    new T.LineBasicMaterial({ color: 0x73594b }),
  );
  rope.frustumCulled = false;
  parent.add(rope);
  const attachment = new T.Vector3(),
    seat = new T.Vector3();
  let height = 0,
    target = 0,
    time = 0,
    landing = false;
  const seen = new Set();
  function position() {
    const scale = height / 24;
    vehicle.position.set(
      anchor[0] + scale * (1.45 + 0.46 * Math.sin(time * 0.37)),
      baseY + 0.105 + height,
      anchor[1] + scale * 0.65 * Math.cos(time * 0.29),
    );
    vehicle.rotation.z = 0.018 * scale * Math.sin(time * 0.54);
    flame.visible = heights[target] - height > 0.35;
    if (flame.visible) flame.scale.y = 0.17 + 0.06 * Math.sin(time * 13);
    vehicle.localToWorld(attachment.set(-0.56, 0.22, 0.37));
    for (let i = 0; i < 14; i++) {
      const f = i / 13,
        bend = Math.sin(f * Math.PI);
      line.setXYZ(
        i,
        T.MathUtils.lerp(tetherAnchor.x, attachment.x, f) -
          bend * (0.12 + 0.32 * scale),
        T.MathUtils.lerp(tetherAnchor.y, attachment.y, f) - bend * 0.064,
        T.MathUtils.lerp(tetherAnchor.z, attachment.z, f) + bend * 0.12,
      );
    }
    line.needsUpdate = true;
  }
  function reset() {
    if(mirror)mirror.mesh.visible=false;
    height = target = time = 0;
    landing = false;
    seen.clear();
    position();
  }
  function step(dt, avatar) {
    time += dt;
    const delta = heights[target] - height;
    height +=
      Math.sign(delta) *
      Math.min(
        Math.abs(delta),
        dt * Math.min(4.9, 0.42 + Math.abs(delta) * 1.15),
      );
    position();
    avatar.position.copy(vehicle.localToWorld(seat.set(0, 0.16, 0.035)));
    avatar.rotation.set(0, 0.2, 0);
    if (target > 0 && Math.abs(delta) < 0.12) seen.add(target);
    return landing && height <= 0.02;
  }
  function camera(pos, aim, yaw, pitch, zoom, aspect, onboard) {
    if (onboard) {
      vehicle.localToWorld(pos.set(0, 1.28, -0.29));
      aim.copy(pos);
      aim.x += 5 * Math.sin(yaw + 1.3);
      aim.z -= 5 * Math.cos(yaw + 1.3);
      aim.y += 4 * Math.sin(pitch - 0.24);
      return;
    }
    const range = zoom * 2.25 * Math.max(1, 0.73 / aspect),
      angle = yaw - 1.3;
    aim.copy(vehicle.position);
    aim.y += 3.0;
    pos.set(
      aim.x + Math.sin(angle) * range,
      aim.y + range * (0.19 + Math.sin(pitch)),
      aim.z + Math.cos(angle) * range,
    );
    pos.y = Math.max(pos.y, groundY(pos.x, pos.z) + 1.1);
  }
  reset();
  return {
    reset,
    step,
    camera,
    morning(on,sun){
      if(!on||height<9){if(mirror)mirror.mesh.visible=false;return;}
      if(!mirror){mirror=cloudMirror(anchor);parent.add(mirror.mesh);}
      mirror.update(time,vehicle.position,height,sun);
    },
    get height(){return height;},
    choose(level) {
      if (
        !landing &&
        Number.isInteger(level) &&
        level >= 0 &&
        level < heights.length
      )
        target = level;
    },
    land() {
      landing = true;
      target = 0;
    },
    get target() {
      return target;
    },
    get landing() {
      return landing;
    },
    get count() {
      return seen.size;
    },
    has(level) {
      return seen.has(level);
    },
    read() {
      return { target, height, landing, seen: [...seen] };
    },
  };
}
