import * as T from "three";
import {
  createLock,
  lockLevels,
  lockTick,
  sailLock,
  toggleGate,
  turnValve,
  lockNext,
  lockHint,
} from "./lock-operation.js";
import { makeCanalYard } from "./canal-yard.js";
import { riverLiner } from "./sightseeing.js";
import { makeShipWake } from "./ship-wake.js";

const key = "zoo-topia.canal-lock.v1",
  names = ["下游闸门", "上游闸门", "放水阀", "注水阀"];
function readLog() {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(value))
      return new Set(value.filter((x) => x === 0 || x === 1));
  } catch {}
  return new Set();
}
export function makeCanalLock(
  avatar,
  { backdrop, hint, refresh, tone, stamp, photo },
) {
  const yard = makeCanalYard(backdrop),
    ship = riverLiner(),
    wake = makeShipWake();
  ship.add(wake);
  yard.scene.add(ship);
  let s = createLock(),
    prior,
    book = readLog(),
    aboard = false,
    yaw = Math.PI / 2;
  const fmt = () => s.level.toFixed(1) + " 米";
  let last = "";
  function announce(msg = lockHint(s)) {
    const label = msg + " · " + fmt();
    if (label !== last) {
      last = label;
      hint(label);
    }
  }
  function paint(t, dt) {
    yard.step(s, t, dt);
    const moving = s.stage === "entering" || s.stage === "leaving";
    const y =
      s.stage === "outside" || s.stage === "entering"
        ? lockLevels[s.from]
        : s.stage === "arrived" || s.stage === "leaving"
          ? lockLevels[1 - s.from]
          : s.level;
    const target = s.from ? -Math.PI / 2 : Math.PI / 2;
    const turn = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw));
    yaw += turn * (1 - Math.exp(-dt * 3.6));
    ship.position.set(s.x, y + 0.013 * Math.sin(t * 1.8), 0);
    ship.rotation.set(
      0.007 * Math.sin(t * 1.4),
      yaw,
      0.009 * Math.sin(t * 1.1),
      "YXZ",
    );
    wake.visible = moving && s.travel > 0.03 && s.travel < 0.93;
    avatar.userData.update?.(t, 0, true);
  }
  function start() {
    prior = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      rotation: avatar.quaternion.clone(),
      visible: avatar.visible,
    };
    ship.add(avatar);
    avatar.visible = true;
    avatar.position.set(0, 0.51, 1.04);
    avatar.rotation.set(0, 0, 0);
    avatar.userData.sit?.(true);
    book = readLog();
    s = createLock(book.has(0) && !book.has(1) ? 1 : 0);
    yaw = s.from ? -Math.PI / 2 : Math.PI / 2;
    aboard = false;
    last = "";
    paint(0, 0);
    announce();
    refresh();
  }
  function stop() {
    if (!prior) return;
    prior.parent.add(avatar);
    avatar.position.copy(prior.position);
    avatar.quaternion.copy(prior.rotation);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
  }
  function control(index) {
    if (index === 4) {
      aboard = !aboard;
      avatar.visible = !aboard;
      refresh();
      return;
    }
    if (s.stage === "arrived") return;
    const warn = index < 2 ? toggleGate(s, index) : turnValve(s, index - 2);
    tone(warn ? 330 : index < 2 ? 480 : 610, 0, 0.22);
    announce(warn || lockHint(s));
    refresh();
  }
  function act() {
    if (s.stage === "arrived") {
      const from = 1 - s.from;
      s = createLock(from);
      s.gate[from] = s.target[from] = 1;
      announce();
      refresh();
      return;
    }
    if (s.stage !== "outside" && s.stage !== "inside") return;
    const msg = sailLock(s);
    announce(msg || lockHint(s));
    if (!msg) tone(440, 0, 0.3);
    refresh();
  }
  function help() {
    if (s.stage === "arrived") {
      photo("canallock");
      return;
    }
    lockNext(s);
    announce();
    refresh();
  }
  function update(dt, t) {
    const valve = s.valve,
      before = s.stage;
    lockTick(s, dt);
    paint(t, dt);
    if (before !== s.stage && s.stage === "arrived") {
      const latest = readLog();
      for (const side of latest) book.add(side);
      book.add(s.from);
      try {
        localStorage.setItem(key, JSON.stringify([...book]));
      } catch {}
      if (book.size === 2) stamp("canallock");
      tone(784, 0, 0.4);
      tone(988, 0.17, 0.38);
    }
    if (s.changed || valve >= 0) {
      announce();
      if (s.changed) {
        s.changed = false;
        refresh();
      }
    }
  }
  function camera(pos, aim, aspect) {
    const w = Math.max(1, 0.88 / aspect),
      h = ship.position.y;
    if (aboard) {
      const facing = s.from ? -1 : 1;
      pos.set(s.x + facing * 0.88, h + 1.47, 0.18);
      aim.set(s.x + facing * 3.45, h + 0.87, -0.25);
      return;
    }
    const narrow = aspect < 0.85;
    const focus =
      s.stage === "outside" || s.stage === "arrived" ? s.x * 0.79 : s.x * 0.54;
    if (narrow) {
      pos.set(focus - 5.1, 5.1, 9.9);
      aim.set(focus, 0.83, -0.12);
      return;
    }
    pos.set(focus + 3.6 * w, 5.35 * w, 9.4 * w);
    aim.set(focus, 0.87, -0.21);
  }
  return {
    scene: yard.scene,
    names,
    start,
    stop,
    update,
    camera,
    control,
    act,
    help,
    key(k) {
      if (k === "e" || k === " ") act();
    },
    pick(ray) {
      const item = ray.intersectObjects(yard.hit, false)[0];
      if (item) control(item.object.userData.control);
    },
    get stage() {
      return s.stage;
    },
    get aboard() {
      return aboard;
    },
    get closedEntry() {
      return s.stage === "outside" && !s.target[s.from] ? s.from : null;
    },
    get flowing() {
      return s.valve >= 0;
    },
    selected(i) {
      return i < 2 ? !!s.target[i] : i === 4 ? aboard : s.valve === i - 2;
    },
    read() {
      return {
        from: s.from,
        stage: s.stage,
        level: s.level,
        x: s.x,
        gate: [...s.gate],
        target: [...s.target],
        valve: s.valve,
        aboard,
        book: [...book],
        boatY: ship.position.y,
        spots: yard.spots,
      };
    },
  };
}
