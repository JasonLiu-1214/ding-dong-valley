import * as T from "three";
import { bake, finish, oval, wire, v } from "./craft.js";

const friends = [
  {
    shape: "rabbit",
    name: "云兔",
    prompt: "找找长耳朵的云兔",
    hint: "两只长耳朵，里面是粉红色的。",
  },
  {
    shape: "whale",
    name: "云鲸",
    prompt: "哪朵云有鲸鱼尾巴？",
    hint: "云鲸翘着尾巴，头顶还喷着水花。",
  },
  {
    shape: "snail",
    name: "云蜗牛",
    prompt: "找找背着螺旋壳的云蜗牛",
    hint: "找圆圆的壳，上面有一道螺旋纹。",
  },
];
const puff = finish(0xfff3df, 0, 0.9),
  ink = finish(0x513d4b),
  pink = finish(0xf4afaa);
function sculpture(index) {
  const g = new T.Group();
  if (index === 0) {
    oval(g, puff, -0.24, 0.02, 0, 0.69, 0.54, 0.46);
    oval(g, puff, 0.36, 0.31, 0.08, 0.5, 0.45, 0.44);
    oval(g, puff, -0.87, 0.18, 0, 0.25, 0.24, 0.21);
    for (const [x, lean] of [
      [0.16, 0.22],
      [0.54, -0.14],
    ]) {
      oval(g, puff, x, 1.01, 0.05, 0.15, 0.47, 0.13).rotation.z = lean;
      oval(g, pink, x, 1.02, 0.16, 0.072, 0.33, 0.042).rotation.z = lean;
    }
    oval(g, ink, 0.56, 0.39, 0.46, 0.056, 0.071, 0.036);
    oval(g, pink, 0.75, 0.27, 0.35, 0.082, 0.06, 0.055);
    for (const x of [-0.45, 0.34])
      oval(g, puff, x, -0.32, 0.15, 0.32, 0.14, 0.23);
  } else if (index === 1) {
    const blue = finish(0xb9e7ee);
    oval(g, blue, 0.09, 0.15, 0, 0.89, 0.55, 0.47);
    oval(g, puff, 0.11, -0.1, 0.055, 0.77, 0.31, 0.43);
    oval(g, blue, -0.83, 0.33, 0, 0.39, 0.16, 0.18).rotation.z = -0.55;
    for (const s of [-1, 1])
      oval(g, blue, -1.07 + s * 0.14, 0.57, 0, 0.14, 0.31, 0.1).rotation.z =
        -s * 0.62;
    oval(g, blue, 0.08, -0.08, 0.43, 0.28, 0.12, 0.14).rotation.z = -0.45;
    oval(g, ink, 0.63, 0.25, 0.36, 0.058, 0.072, 0.037);
    for (const s of [-1, 1]) {
      wire(
        g,
        blue,
        [
          [0.32, 0.68, 0],
          [0.3 + s * 0.09, 0.91, 0],
          [0.31 + s * 0.25, 1.02, 0],
        ],
        0.042,
      );
      oval(g, blue, 0.3 + s * 0.32, 0.93, 0, 0.065, 0.09, 0.063);
    }
  } else {
    const shell = finish(0xedb77b);
    oval(g, puff, 0, -0.18, 0, 1.0, 0.29, 0.38);
    oval(g, puff, 0.72, 0.13, 0.03, 0.3, 0.45, 0.31);
    oval(g, shell, -0.22, 0.36, 0, 0.64, 0.66, 0.39);
    const spiral = [];
    for (let i = 0; i <= 30; i++) {
      const a = i * 0.28,
        r = 0.052 + 0.014 * i;
      spiral.push([
        -0.22 + Math.cos(a) * r,
        0.36 + Math.sin(a) * r,
        0.4 - 0.1 * r,
      ]);
    }
    wire(g, finish(0xb67d68), spiral, 0.037);
    for (const s of [-1, 1]) {
      wire(
        g,
        puff,
        [
          [0.7, 0.44, s * 0.13],
          [0.75 + s * 0.15, 0.67, s * 0.18],
          [0.77 + s * 0.18, 0.81, s * 0.21],
        ],
        0.05,
      );
      oval(g, ink, 0.77 + s * 0.18, 0.82, s * 0.21, 0.067, 0.075, 0.068);
    }
  }
  const model = bake(g);
  model.traverse((o) => {
    o.castShadow = o.receiveShadow = false;
  });
  return model;
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[j], items[i]] = [items[i], items[j]];
  }
  return items;
}

// The observation stops hold the flight until a child is ready to move on.
export function makeCloudHunt(parent) {
  const root = new T.Group(),
    models = friends.map((_, i) => sculpture(i));
  root.add(...models);
  parent.add(root);
  root.visible = false;
  let order = [],
    slots = [],
    round = 0,
    active = false,
    ready = false,
    elapsed = 0;
  const local = v(),
    point = v();
  return {
    get active() {
      return active;
    },
    get ready() {
      return ready;
    },
    get round() {
      return round;
    },
    get prompt() {
      return friends[order[round]]?.prompt;
    },
    get shape() {
      return friends[order[round]]?.shape;
    },
    nameAt(slot) {
      return friends[slots[slot]]?.name;
    },
    begin() {
      order = shuffle([0, 1, 2]);
      round = 0;
      active = true;
      ready = false;
      root.visible = false;
    },
    stop() {
      active = ready = root.visible = false;
    },
    show(plane) {
      ready = root.visible = true;
      elapsed = 0;
      slots = shuffle([0, 1, 2]);
      root.position.copy(plane.position);
      root.rotation.y = plane.rotation.y;
      slots.forEach((kind, i) => {
        const o = models[kind];
        o.position.set((1 - i) * 3.15, 2.8, 7.8);
        o.rotation.y = Math.PI;
      });
      root.updateMatrixWorld(true);
    },
    animate(dt) {
      if (!ready) return;
      elapsed += dt;
      for (let i = 0; i < 3; i++) {
        const o = models[slots[i]];
        o.position.y = 2.8 + 0.13 * Math.sin(elapsed * 0.95 + i * 2);
        o.rotation.z = 0.04 * Math.sin(elapsed * 1.2 + i);
      }
    },
    camera(pos, aim, aspect) {
      root.localToWorld(aim.set(0, 3.05, 7.8));
      const distance = Math.max(8.1, 13.3 / aspect);
      root.localToWorld(pos.set(0, 3.32, 7.8 - distance));
    },
    project(slot, camera, out) {
      models[slots[slot]].getWorldPosition(point);
      point.y -= 0.82;
      out.copy(point).project(camera);
      return out;
    },
    choose(slot) {
      if (!ready || !Number.isInteger(slot) || slot < 0 || slot > 2) return;
      if (slots[slot] !== order[round])
        return { matched: false, hint: friends[order[round]].hint };
      const name = friends[order[round]].name;
      round++;
      ready = root.visible = false;
      return { matched: true, complete: round === 3, name };
    },
    hit(ray) {
      if (!ready) return -1;
      // An enlarged hit volume includes the ears, tail and air around small touch targets.
      const sphere = new T.Sphere(local, 1.37);
      return slots.findIndex((kind) => {
        models[kind].getWorldPosition(local);
        local.y += 0.28;
        return ray.intersectsSphere(sphere);
      });
    },
  };
}
