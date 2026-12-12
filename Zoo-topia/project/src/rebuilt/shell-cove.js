import * as T from "three";
import {
  makeShellCoast,
  landY,
  radius,
  shellSites,
  lighthouseSite,
  hutSite,
} from "./shell-coast.js";
import { makeWalkPath } from "./walk-path.js";
import { riverLiner } from "./sightseeing.js";
import { makeShipWake } from "./ship-wake.js";

const storageKey = "zoo-topia.shell-cove.v1";
const lightGoal = {
  id: "light",
  name: "灯塔",
  place: "灯塔门前",
  x: lighthouseSite[0],
  z: lighthouseSite[1] + 1.39,
};
const sites = [...shellSites, lightGoal];
function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey));
    const pieces = new Set(
      Array.isArray(s?.pieces)
        ? s.pieces.filter((k) => shellSites.some((a) => a.id === k))
        : [],
    );
    return { pieces, lit: pieces.size === 3 && s?.lit === true };
  } catch {
    return { pieces: new Set(), lit: false };
  }
}
export function makeShellCove(
  avatar,
  { hint, tone, stamp, refresh, sky, photo },
) {
  const coast = makeShellCoast(),
    scene = coast.scene,
    ship = riverLiner(),
    wake = makeShipWake();
  ship.add(wake);
  scene.add(ship);
  function deck(x, z) {
    return x >= -10.28 && x < -7.17 && z > 1.31 && z < 2.45;
  }
  function height(x, z) {
    return deck(x, z)
      ? Math.max(landY(x, z), coast.quayY + 0.046)
      : landY(x, z);
  }
  function canWalk(x, z) {
    return (
      (deck(x, z) || radius(x, z) < 0.955) &&
      (Math.abs(x - hutSite[0]) > 0.92 || Math.abs(z - hutSite[1]) > 0.78) &&
      Math.hypot(x - lighthouseSite[0], z - lighthouseSite[1]) > 1.06 &&
      ((x + 0.68) / 1.04) ** 2 + ((z - 3.6) / 0.77) ** 2 > 1
    );
  }
  const find = makeWalkPath({
    minX: -10.6,
    minZ: -7.9,
    step: 0.43,
    width: 50,
    height: 39,
    canWalk,
    heightAt: height,
    costAt: () => 1,
  });
  let prior = null,
    stage = null,
    elapsed = 0,
    save = readSave(),
    near = null,
    route = [],
    manualGoal = null,
    az = -1.11,
    tilt = 0.18;
  const crossingAim = new T.Vector3(-1, 1.9, -0.6),
    startLanding = new T.Vector3(),
    endLanding = new T.Vector3(-9.7, coast.quayY + 0.046, 1.88);
  function store() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ pieces: [...save.pieces], lit: save.lit }),
      );
      return true;
    } catch {
      return false;
    }
  }
  function count() {
    return save.pieces.size;
  }
  function remaining() {
    return shellSites.find((s) => !save.pieces.has(s.id)) || lightGoal;
  }
  function paint() {
    coast.shells.forEach(
      (o, i) => (o.g.visible = !save.pieces.has(shellSites[i].id)),
    );
    coast.light(save.lit);
  }
  function start() {
    prior = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      rotation: avatar.quaternion.clone(),
      visible: avatar.visible,
    };
    scene.add(avatar);
    avatar.visible = true;
    avatar.userData.sit?.(true);
    stage = "crossing";
    elapsed = 0;
    az = -1.11;
    tilt = 0.18;
    near = null;
    route = [];
    manualGoal = null;
    save = readSave();
    paint();
    ship.position.set(-12.1, 0.01, 14);
    ship.rotation.y = Math.PI;
    wake.visible = true;
    avatar.position.set(ship.position.x, 0.46, ship.position.z - 1.05);
    avatar.rotation.y = Math.PI / 2;
    coast.frame(0, sky());
    hint("渡船正驶向贝壳湾");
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
    stage = null;
    route = [];
    manualGoal = null;
  }
  function land() {
    if (stage !== "moored") return;
    stage = "landing";
    elapsed = 0;
    avatar.userData.sit?.(false);
    avatar.rotation.y = Math.PI / 2;
    startLanding.copy(avatar.position);
    hint("沿栈桥走上海岛");
    refresh();
  }
  function nearest() {
    let best = null,
      distance = 1.37;
    for (const s of sites) {
      if (save.pieces.has(s.id)) continue;
      const d = Math.hypot(avatar.position.x - s.x, avatar.position.z - s.z);
      if (d < distance) {
        best = s;
        distance = d;
      }
    }
    if (best?.id !== near?.id) {
      near = best;
      refresh();
    }
  }
  function visit(id) {
    if (stage !== "shore") return;
    const s = sites.find((v) => v.id === id);
    if (!s) return;
    const points = find(avatar.position.x, avatar.position.z, s.x, s.z);
    if (!points) {
      hint("绕过岩石，再从沙滩走过去");
      return;
    }
    route = points;
    manualGoal = s;
    hint("朝" + s.place + "走 · " + count() + " / 3");
    refresh();
  }
  function main() {
    if (stage === "moored") {
      land();
      return;
    }
    if (stage === "balcony") {
      photo("shellcove");
      return;
    }
    if (stage !== "shore") return;
    if (!near) {
      visit(remaining().id);
      return;
    }
    if (near.id === "light") {
      if (count() < 3) {
        hint(
          "灯塔还缺" +
            (3 - count()) +
            "枚贝壳 · 去" +
            remaining().place +
            "找找",
        );
        return;
      }
      if (!save.lit) {
        save.lit = true;
        const stored = store();
        coast.light(true);
        stamp("shellcove");
        tone(784, 0, 0.55);
        tone(1046, 0.2, 0.65);
        hint(
          stored ? "灯塔亮啦！上塔看看海吧" : "灯塔亮啦，这台设备没能存下进度",
        );
      } else {
        stage = "balcony";
        elapsed = 0;
        avatar.visible = false;
        hint("从灯塔上给贝壳湾拍张照");
      }
    } else {
      const s = near;
      save.pieces.add(s.id);
      const stored = store();
      paint();
      tone(523 + count() * 110, 0, 0.47);
      avatar.userData.gesture?.("reach", 0.65);
      near = null;
      hint(
        !stored
          ? "这枚贝壳收好了，这台设备没能存下进度"
          : count() === 3
            ? "三枚都找齐了，去灯塔把灯点亮"
            : s.name + "收好了 · " + count() + " / 3",
      );
    }
    route = [];
    manualGoal = null;
    nearest();
    refresh();
  }
  function backToSand() {
    if (stage === "balcony") {
      stage = "shore";
      avatar.visible = true;
      hint("回到灯塔门前");
      refresh();
    }
  }
  function pan(dx, dy) {
    if (stage === "shore" || stage === "balcony") {
      az += dx * 0.006;
      tilt = T.MathUtils.clamp(tilt + dy * 0.004, -0.1, 0.74);
    }
  }
  function tap(ray) {
    if (stage !== "shore") return;
    for (let i = 0; i < shellSites.length; i++) {
      const target = coast.shells[i].g;
      if (!target.visible || !ray.intersectObject(target, true).length)
        continue;
      if (near?.id === shellSites[i].id) main();
      else visit(shellSites[i].id);
      return;
    }
    const hit = ray.intersectObject(coast.ground)[0];
    if (!hit || !canWalk(hit.point.x, hit.point.z)) return;
    route =
      find(avatar.position.x, avatar.position.z, hit.point.x, hit.point.z) ||
      [];
    manualGoal = null;
  }
  function walk(dt, input) {
    const p = avatar.position,
      x = input?.x || 0,
      y = input?.y || 0;
    let dx = x * Math.cos(az) - y * Math.sin(az),
      dz = -y * Math.cos(az) - x * Math.sin(az);
    if (dx || dz) {
      route = [];
      manualGoal = null;
    } else if (route.length) {
      while (
        route.length &&
        Math.hypot(p.x - route[0].x, p.z - route[0].z) < 0.15
      )
        route.shift();
      if (!route.length) {
        if (manualGoal) hint("到" + manualGoal.place + "啦");
        manualGoal = null;
        return 0;
      }
      dx = route[0].x - p.x;
      dz = route[0].z - p.z;
    }
    const n = Math.hypot(dx, dz);
    if (!n) return 0;
    const distance = Math.min(
      2.74 * dt * (route.length ? 1 : Math.min(1, n)),
      route.length ? n : Infinity,
    );
    const ox = p.x,
      oz = p.z;
    if (canWalk(p.x + (dx / n) * distance, p.z)) p.x += (dx / n) * distance;
    if (canWalk(p.x, p.z + (dz / n) * distance)) p.z += (dz / n) * distance;
    p.y = height(p.x, p.z);
    const desired = Math.atan2(dx, dz);
    avatar.rotation.y +=
      Math.atan2(
        Math.sin(desired - avatar.rotation.y),
        Math.cos(desired - avatar.rotation.y),
      ) *
      (1 - Math.exp(-dt * 13));
    return Math.hypot(p.x - ox, p.z - oz) / Math.max(0.001, dt * 2.74);
  }
  function update(dt, t, input) {
    if (!prior) return;
    elapsed += dt;
    coast.frame(t, sky());
    let movement = 0;
    if (stage === "crossing") {
      const f = Math.min(1, elapsed / 5.2),
        e = 1 - (1 - f) ** 2;
      ship.position.set(
        -12.1 + 1.13 * e,
        0.045 * Math.sin(elapsed * 1.55) * (1 - f),
        14 - (14 - 1.88) * e,
      );
      ship.rotation.z = 0.027 * Math.sin(elapsed * 1.26) * (1 - f);
      avatar.position.set(
        ship.position.x,
        ship.position.y + 0.46,
        ship.position.z - 1.05,
      );
      if (f === 1) {
        stage = "moored";
        wake.visible = false;
        hint("渡船停稳了，可以上岸啦");
        refresh();
      }
    } else if (stage === "landing") {
      const f = Math.min(1, elapsed / 1.38);
      avatar.position.lerpVectors(
        startLanding,
        endLanding,
        T.MathUtils.smoothstep(f, 0, 1),
      );
      avatar.position.y += Math.sin(f * Math.PI) * 0.11;
      movement = 1;
      if (f === 1) {
        stage = "shore";
        hint(save.lit ? "欢迎回到贝壳湾" : "去沙滩找三枚贝壳，点亮灯塔");
        refresh();
      }
    } else if (stage === "shore") {
      movement = walk(dt, input);
      nearest();
    }
    avatar.userData.update?.(
      t,
      movement,
      stage === "crossing" || stage === "moored",
    );
  }
  function camera(pos, aim, aspect) {
    if (stage === "crossing" || stage === "moored") {
      aim.copy(ship.position).lerp(crossingAim, 0.43);
      aim.y = 1.35;
      const w = Math.max(1, 0.88 / aspect);
      pos.copy(ship.position);
      pos.x -= 4.35 * w;
      pos.y += 2.95 * w;
      pos.z += 5.65 * w;
      return;
    }
    if (stage === "balcony") {
      const sx = Math.sin(az + 0.14),
        sz = Math.cos(az + 0.14);
      pos.set(
        lighthouseSite[0] + sx * 1.05,
        landY(...lighthouseSite) + 4.52,
        lighthouseSite[1] + sz * 1.05,
      );
      aim.copy(pos);
      aim.x += sx * 9;
      aim.z += sz * 9;
      aim.y += tilt * 2.8 - 3.4;
      return;
    }
    const p = avatar.position,
      d = 4.4 * Math.max(1, 0.7 / aspect);
    aim.set(p.x, p.y + 0.83, p.z);
    if (near) {
      aim.x += (near.x - p.x) * 0.22;
      aim.z += (near.z - p.z) * 0.22;
    }
    pos.set(
      p.x + Math.sin(az) * d,
      p.y + 2 + d * Math.sin(tilt),
      p.z + Math.cos(az) * d,
    );
    pos.y = Math.max(pos.y, landY(pos.x, pos.z) + 0.5);
  }
  function action() {
    if (stage === "moored") return "上岸探险";
    if (stage === "balcony") return "拍灯塔明信片";
    if (stage !== "shore") return "";
    if (near?.id === "light")
      return save.lit ? "上灯塔看海" : count() === 3 ? "点亮灯塔" : "看看灯塔";
    return near ? "拾起" + near.name : "去" + remaining().place;
  }
  return {
    scene,
    start,
    stop,
    update,
    camera,
    tap,
    pan,
    visit,
    main,
    backToSand,
    action,
    get crossingLoad() {
      return stage === "crossing" ? Math.max(0, 1 - elapsed / 5.2) : 0;
    },
    get stage() {
      return stage;
    },
    get sites() {
      return sites;
    },
    read() {
      return {
        stage,
        pieces: [...save.pieces],
        lit: save.lit,
        near: near?.id ?? null,
        destination: manualGoal?.id ?? null,
        position: avatar.position.toArray(),
        angle: az,
      };
    },
  };
}
