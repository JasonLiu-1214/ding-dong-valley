import * as T from "three";
import { bake, box, lathe, oval, wire } from "./craft.js";
import { makeCoastalBay } from "./whale-bay.js";
import { lanternPosition } from "./harbour-beacon.js";
import { makeShipWake } from "./ship-wake.js";
import {makeReefSub} from "./reef-submersible.js";
import { makeDeckBirds } from "./promenade-seabirds.js";
import { makePromenadeLiner } from "./promenade-liner.js";
import {
  deckPath,
  deckStations,
  floor,
  lowerFloor,
  upperFloor,
  walkStep,
} from "./promenade-walk.js";

const voyage = new T.CatmullRomCurve3(
  [
    [-21, 31],
    [-21, 6],
    [-14, -27],
    [12, -48],
    [41, -38],
    [42, -5],
    [29, 14],
    [4, 32],
    [-11, 43],
    [-20, 40],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  true,
);
const beacon = new T.Vector3(...lanternPosition),
  clamp = T.MathUtils.clamp;
const storageKey = "zoo-topia.promenade.visits.v1";
function visited() {
  try {
    return new Set(
      JSON.parse(localStorage.getItem(storageKey) || "[]").filter(
        (i) => Number.isInteger(i) && i >= 0 && i < 3,
      ),
    );
  } catch {
    return new Set();
  }
}
function pier() {
  const g = new T.Group();
  for (let i = 0; i < 39; i++)
    box(
      g,
      i % 3 ? 0xa48260 : 0xb69370,
      4.93,
      0.95,
      -6.33 + i * 0.35,
      3.14,
      0.23,
      0.339,
    );
  for (const x of [3.62, 6.28])
    for (const z of [-6.26, -3.1, 0, 3.15, 6.63]) {
      lathe(
        g,
        0x846c52,
        x,
        -1,
        z,
        [
          [0.12, 0],
          [0.16, 2.46],
          [0.13, 2.49],
        ],
        12,
      );
      oval(g, 0xc4a77c, x, 1.51, z, 0.163, 0.055, 0.163);
    }
  for (const z of [-5.65, 5.92]) {
    box(g, 0x51756e, 6.17, 2.13, z, 0.093, 2.19, 0.092);
    box(g, 0xf3d69c, 6.17, 3.25, z, 0.34, 0.35, 0.34);
    box(g, 0x456d66, 6.17, 3.46, z, 0.48, 0.075, 0.48);
  }
  wire(
    g,
    0x9b8767,
    Array.from({ length: 9 }, (_, i) => [
      6.26,
      i % 2 ? 1.32 : 1.49,
      -6.25 + i * 1.6,
    ]),
    0.032,
  );
  for (let i = 0; i < 22; i++) {
    const z = -6.62 - i * 0.34,
      y = 0.99 + i * 0.059;
    box(g, i % 3 ? 0xb09372 : 0xc5a782, 5.45, y, z, 1.53, 0.15, 0.336);
    if (i % 4 === 0)
      for (const side of [-1, 1])
        box(g, 0x8c795d, 5.45 + side * 0.73, y + 0.38, z, 0.061, 0.78, 0.062);
  }
  for (const side of [-1, 1])
    wire(
      g,
      0xc4b594,
      [
        [5.45 + side * 0.73, 1.77, -6.62],
        [5.45 + side * 0.73, 3.01, -13.78],
      ],
      0.028,
    );
  return bake(g);
}
export function makePromenadeCruise(
  avatar,
  { backdrop, readSky, hint, refresh, stamp, photo, tone, cutCamera,boardSub,openBridge },
) {
  const bay = makeCoastalBay(backdrop, readSky),
    ship = makePromenadeLiner(),
    birds = makeDeckBirds(),
    wake = makeShipWake(),
    wharf = pier(),observationSub=makeReefSub();
  observationSub.lights.visible=false;observationSub.root.position.set(7.40,-.02,3.4);observationSub.root.rotation.y=-.23;wharf.add(observationSub.root);
  const tangent = new T.Vector3(),
    focus = new T.Vector3(),
    eye = new T.Vector3(),
    mark = new T.Vector3(),
    d = new T.Vector3();
  let stage = "dock",
    u = 0,
    speed = 0,
    rush = false,
    p,
    path = [],
    target = null,
    near = -1,
    saved,
    overview = true,
    scope = false,
    yaw = 0,
    pitch = 0,
    bearing = 0,
    flagUp = false,
    hoist = 0,
    bellTime = 12,
    t = 0,
    clock = 0,
    seen = new Set(),
    wasMoving = false,
    lookingAtBirds = false,
    zoomOn = true,
    orbit = 0;
  bay.scene.add(ship.root, wake, wharf, birds.group);
  wake.scale.set(4.35, 1, 3.89);
  function poseShip() {
    observationSub.root.position.y=-.02+.064*Math.sin(t*.81);observationSub.root.rotation.z=.028*Math.sin(t*.82+.6);
    voyage.getPointAt(u, ship.root.position);
    voyage.getTangentAt(u, tangent);
    ship.root.position.y = 0.045 * Math.sin(t * 0.86);
    ship.root.rotation.set(
      0.003 * Math.sin(t * 0.58),
      Math.atan2(tangent.x, tangent.z),
      0.0065 * Math.sin(t * 0.81),
      "YXZ",
    );
    ship.root.updateMatrixWorld(true);
    wake.position.copy(ship.root.position);
    wake.position.y = 0.08;
    wake.rotation.y = ship.root.rotation.y;
    wake.visible = speed > 0.0002;
    wake.material.opacity = clamp(speed * 44, 0, 0.66);
  }
  function place() {
    avatar.position.set(p.x, floor(p.level, p.z), p.z);
    avatar.rotation.set(0, bearing, 0);
    avatar.visible = overview;
    ship.root.localToWorld(focus.copy(avatar.position));
  }
  function feedback() {
    if (scope)
      hint(lookingAtBirds ? "海鸟正伴着游轮滑翔" : "找到贝壳湾的灯塔了");
    else if (target !== null && path.length)
      hint("正在走向" + deckStations[target].name);
    else if (near >= 0)
      hint(deckStations[near].name + " · " + seen.size + " / 3");
    else
      hint(
        stage === "dock"
          ? "游轮停在栈桥旁 · 可以上甲板散步"
          : "沿着甲板散步 · " + seen.size + " / 3",
      );
  }
  function proximity() {
    const index = deckStations.findIndex(
      (s) => s.level === p.level && Math.hypot(s.x - p.x, s.z - p.z) < 0.92,
    );
    if (near !== index) {
      near = index;
      feedback();
      refresh();
    }
  }
  function start() {
    saved = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      s: avatar.scale.clone(),
      visible: avatar.visible,
    };
    ship.root.add(avatar);
    avatar.userData.sit?.(false);
    p = { x: -1.55, z: 3.25, level: 0 };
    path = [];
    target = null;
    near = -1;
    overview = true;
    scope = false;
    zoomOn = true;
    lookingAtBirds = false;
    orbit = 0;
    stage = "dock";
    u = t = clock = speed = yaw = pitch = bearing = hoist = 0;
    rush = flagUp = wasMoving = false;
    bellTime = 12;
    seen = visited();
    poseShip();
    wharf.position.copy(ship.root.position);
    wharf.position.y = 0;
    wharf.rotation.y = ship.root.rotation.y;
    place();
    proximity();
    feedback();
    cutCamera();
    refresh();
  }
  function stop() {
    if (!saved) return;
    saved.parent.add(avatar);
    avatar.position.copy(saved.p);
    avatar.quaternion.copy(saved.q);
    avatar.scale.copy(saved.s);
    avatar.visible = saved.visible;
    saved = null;
  }
  function go(i) {
    if (!deckStations[i]) return;
    const dst = deckStations[i];
    path = deckPath(p, dst);
    target = i;
    scope = false;
    if (overview) {
      overview = false;
      cutCamera();
    }
    pitch = -0.06;
    feedback();
    place();
    refresh();
  }
  function sail() {
    if (stage === "dock") {
      stage = "sailing";
      clock = 0;
      u = 0;
      rush = false;
      hint("解开缆绳，沿着灯塔绕海湾一圈");
    } else {
      rush = !rush;
      hint(rush ? "船长正在驶回码头" : "船长恢复了观光航速");
    }
    refresh();
  }
  function act() {
    if (scope) {
      scope = false;
      pitch = -0.04;
      cutCamera();
      feedback();
      refresh();
      return;
    }
    if (path.length) {
      path = [];
      target = null;
      feedback();
      refresh();
      return;
    }
    if (near < 0) {
      go([0, 1, 2].find((i) => !seen.has(i)) ?? 0);
      return;
    }
    path = [];
    target = null;
    if (near === 0) {
      flagUp = !flagUp;
      if (!overview) {
        yaw = Math.atan2(0.42 - p.x, 7.19 - p.z);
        pitch = flagUp ? 0.62 : 0.04;
      }
      tone(flagUp ? 659 : 523, 0, 0.26);
      hint(flagUp ? "信号旗升起来了" : "把信号旗收好");
    }
    if (near === 1) {
      bellTime = 0;
      for (const [hz, delay] of [
        [698, 0],
        [1048, 0.012],
        [1397, 0.034],
      ])
        tone(hz, delay, 0.65);
      hint("铜钟响了，听听海上的回声");
    }
    if (near === 2) {
      scope = true;
      lookingAtBirds = false;
      overview = false;
      zoomOn = true;
      cutCamera();
      hint("找到贝壳湾的灯塔了");
    }
    seen.add(near);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...seen]));
    } catch {}
    if (seen.size === 3) stamp("promenade");
    place();
    refresh();
  }
  function view() {
    scope = false;
    overview = !overview;
    pitch = -0.04;
    place();
    cutCamera();
    refresh();
    feedback();
  }
  function pan(dx, dy) {
    if (scope) return;
    if (overview) orbit -= dx * 0.008;
    else yaw -= dx * 0.005;
    pitch = clamp(
      pitch + dy * 0.004,
      overview ? -0.24 : -0.95,
      overview ? 0.79 : 0.82,
    );
  }
  function advanceWalk() {
    path.shift();
    if (path.length) return;
    if (target !== null) {
      yaw = bearing = target === 2 ? Math.atan2(-0.94 - p.x, 1.39 - p.z) : 0;
      pitch = [0.26, -0.15, -0.12][target];
    }
    target = null;
    feedback();
    refresh();
  }
  function motion(dt, input) {
    let dx = 0,
      dz = 0,
      auto = false;
    const ix = input?.x ?? 0,
      iz = input?.y ?? 0;
    if (Math.hypot(ix, iz) > 0.08) {
      const following = path.length > 0;
      if (scope || overview) {
        scope = overview = false;
        cutCamera();
        refresh();
      }
      path = [];
      target = null;
      if (following) refresh();
      const sn = Math.sin(yaw),
        cs = Math.cos(yaw),
        len = Math.max(1, Math.hypot(ix, iz));
      dx = ((iz * sn - ix * cs) * dt * 2.6) / len;
      dz = ((iz * cs + ix * sn) * dt * 2.6) / len;
    } else if (path.length) {
      const next = path[0],
        xx = next.x - p.x,
        zz = next.z - p.z,
        dist = Math.hypot(xx, zz),
        step = Math.min(dist, dt * 3.0);
      if (dist < 0.001) {
        advanceWalk();
        return;
      }
      dx = (xx * step) / dist;
      dz = (zz * step) / dist;
      auto = true;
    }
    const next = walkStep(p, dx, dz),
      mx = next.x - p.x,
      mz = next.z - p.z;
    wasMoving = Math.hypot(mx, mz) > 0.00001;
    if (wasMoving) {
      const angle = Math.atan2(mx, mz);
      bearing = angle;
      if (auto) {
        const delta = Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw));
        yaw += delta * (1 - Math.exp(-4 * dt));
      }
    }
    p = next;
    if (auto && Math.hypot(path[0].x - p.x, path[0].z - p.z) < 0.001)
      advanceWalk();
    proximity();
  }
  function update(dt, time, input) {
    t += dt;
    if (stage === "sailing") {
      clock += dt;
      const rate =
        (rush ? 1 / 13 : 1 / 85) *
        Math.min(1, 0.19 + clock * 0.49) *
        Math.min(1, 0.17 + (1 - u) * 19);
      speed = T.MathUtils.damp(speed, rate, 2.1, dt);
      u = Math.min(1, u + speed * dt);
      if (u === 1) {
        u = 0;
        stage = "dock";
        speed = 0;
        rush = false;
        hint("游轮靠岸了，可以继续逛甲板");
        refresh();
      }
    }
    poseShip();
    motion(dt, input);
    place();
    avatar.userData.update(time, wasMoving ? 0.7 : 0, false);
    bellTime += dt;
    ship.bell.rotation.x =
      Math.exp(-2.1 * bellTime) * Math.sin(10.8 * bellTime) * 0.55;
    hoist = T.MathUtils.damp(hoist, flagUp ? 1 : 0, 2.5, dt);
    ship.flag.root.position.y = lowerFloor + 0.86 + 2.52 * hoist;
    ship.flag.wave(t);
    birds.update(t, ship.root);
    ship.root.worldToLocal(
      mark.copy(scope && lookingAtBirds ? birds.focus : beacon),
    );
    ship.telescope.rotation.y = Math.atan2(mark.x + 0.94, mark.z - 1.39);
    ship.telescope.rotation.x = -Math.atan2(
      mark.y - upperFloor - 0.98,
      Math.hypot(mark.x + 0.94, mark.z - 1.39),
    );
    bay.frame(time, focus);
  }
  function camera(pos, aim, aspect) {
    if (scope) {
      ship.root.localToWorld(pos.set(-0.94, upperFloor + 1.02, 1.39));
      const subject = lookingAtBirds ? birds.focus : beacon;
      d.copy(subject).sub(pos).normalize();
      pos.addScaledVector(d, 0.43);
      aim.copy(subject);
      return;
    }
    if (overview) {
      const r = 15.8 * Math.max(1, 1.08 / aspect),
        a = 0.96 + orbit;
      ship.root.localToWorld(
        pos.set(Math.sin(a) * r, (0.55 + pitch * 0.5) * r, Math.cos(a) * r),
      );
      ship.root.localToWorld(aim.set(0, 1.8, 0));
      return;
    }
    ship.root.localToWorld(pos.set(p.x, floor(p.level, p.z) + 1.39, p.z));
    const a = ship.root.rotation.y + yaw;
    aim.set(
      pos.x + 6 * Math.cos(pitch) * Math.sin(a),
      pos.y + 6 * Math.sin(pitch),
      pos.z + 6 * Math.cos(pitch) * Math.cos(a),
    );
  }
  function pick(ray) {
    if(stage==="dock"&&!scope&&ray.intersectObject(observationSub.root,true).length){boardSub();return;}
    if (scope) return;
    if(stage==="dock"&&ray.intersectObject(ship.helm.root,true).length){openBridge();return;}
    const inverse = ship.root.matrixWorld.clone().invert();
    const local = ray.ray.clone().applyMatrix4(inverse);
    const candidates = [];
    for (const [level, y] of [
      [0, lowerFloor],
      [1, upperFloor],
    ]) {
      if (Math.abs(local.direction.y) < 0.0001) continue;
      const k = (y - local.origin.y) / local.direction.y;
      if (k < 0) continue;
      local.at(k, eye);
      const goal = { x: eye.x, z: eye.z, level },
        route = deckPath(p, goal),
        end = route.at(-1);
      if (
        end &&
        end.level === level &&
        Math.hypot(end.x - goal.x, end.z - goal.z) < 0.33
      )
        candidates.push({ k, route });
    }
    if (candidates.length) {
      path = candidates.sort((a, b) => a.k - b.k)[0].route;
      target = null;
      scope = false;
    }
  }
  return {
    scene: bay.scene,
    start,
    stop,
    update,
    camera,
    go,
    sail,
    act,
    view,
    pan,
    pick,
    snap: () => photo("promenade"),
    subject() {
      lookingAtBirds = !lookingAtBirds;
      hint(lookingAtBirds ? "看看海鸟是滑翔还是拍翅" : "灯塔在这里");
      refresh();
    },
    get birdView() {
      return lookingAtBirds;
    },
    zoom() {
      zoomOn = !zoomOn;
      refresh();
    },
    get label() {
      if (path.length) return "停在这里";
      return scope
        ? "收起望远镜"
        : near < 0
          ? "去下一处看看"
          : near === 0 && flagUp
            ? "降下信号旗"
            : deckStations[near].verb;
    },
    get overview() {
      return overview;
    },
    get scoped() {
      return scope;
    },
    get zoomed() {
      return zoomOn;
    },
    get speed() {
      return speed;
    },
    get stage() {
      return stage;
    },
    get rush() {
      return rush;
    },
    has: (i) => seen.has(i),
    read() {
      return {
        stage,
        progress: u,
        speed,
        deck: { ...p, height: floor(p.level, p.z) },
        guided: path.length > 0,
        destination: target,
        near,
        overview,
        scope,
        flag: hoist,
        bellTime,
        heading: ship.root.rotation.y,
        ship: ship.root.position.toArray(),
        birdView: lookingAtBirds,
        bird: birds.focus.toArray(),
        visited: [...seen],
      };
    },
  };
}
