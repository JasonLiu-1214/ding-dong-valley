import * as T from "three";
import { makeHumpback } from "./humpback.js";
import { makeWhaleBay, harbour, watchSites } from "./whale-bay.js";
import { riverLiner } from "./sightseeing.js";
import { makeShipWake } from "./ship-wake.js";

const tau = Math.PI * 2,
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function makeWhaleWatch(
  avatar,
  {
    backdrop,
    readSky,
    showPanel,
    photo,
    getPhoto,
    stamp,
    hint,
    refresh,
    cutCamera,
  },
) {
  const bay = makeWhaleBay(backdrop, readSky),
    scene = bay.scene,
    ship = riverLiner(),
    whale = makeHumpback(),
    wake = makeShipWake();
  ship.scale.setScalar(2.35);
  ship.add(wake);
  scene.add(whale.root, ship);
  const look = new T.Vector3(),
    nozzle = new T.Vector3(),
    eye = new T.Vector3(),
    startPos = new T.Vector3(),
    end = new T.Vector3(),
    direction = new T.Vector3();
  let site = -1,
    stage = "harbour",
    travelTime = 0,
    duration = 8,
    clock = 0,
    yaw = 0,
    pitch = 0,
    scoped = false,
    assisted = false,
    deck = false,
    phase = 0,
    visible = false,
    armed = false,
    shootId = null,
    prior,
    journey = false,
    previousLabel = "",
    messageHold = 0;
  function seen(id) {
    return !!getPhoto(id);
  }
  function total() {
    return watchSites.filter((s) => seen(s.id)).length;
  }
  function heading() {
    return Math.atan2(look.x - eye.x, look.z - eye.z);
  }
  function elevation() {
    return Math.atan2(
      look.y - eye.y,
      Math.hypot(look.x - eye.x, look.z - eye.z),
    );
  }
  function aligned() {
    return (
      Math.abs(wrap(yaw - heading())) < 0.046 &&
      Math.abs(pitch - elevation()) < 0.027
    );
  }
  function announce(msg) {
    if (msg) messageHold = 1.6;
    else if (messageHold > 0) return;
    const label =
      msg ||
      (stage === "harbour"
        ? journey
          ? "回到港湾 · " + total() + " / 3 项观察"
          : "在码头选一个观察浮标"
        : stage === "travel"
          ? site < 0
            ? "游轮正在返航"
            : "正在前往" + watchSites[site].name
          : watchSites[site].name +
            " · " +
            (scoped
              ? shootId
                ? "正在记录"
                : armed
                  ? "快门已准备，等鲸出现"
                  : !aligned()
                    ? "移动望远镜，寻找鲸的身影"
                    : visible
                      ? "看见" + watchSites[site].behavior + "了"
                      : "看着海面，等它再浮上来"
              : "举起望远镜看看海面"));
    if (label !== previousLabel) {
      previousLabel = label;
      hint(label);
    }
  }
  function to(index) {
    if (
      (index === site && (stage === "travel" || stage === "watch")) ||
      (index < 0 && stage === "harbour") ||
      shootId
    )
      return;
    messageHold = 0;
    site = index;
    scoped = assisted = armed = false;
    shootId = null;
    stage = "travel";
    travelTime = 0;
    journey = true;
    startPos.copy(ship.position);
    const target = index < 0 ? harbour : watchSites[index].stop;
    end.set(target[0], 0, target[1]);
    duration = Math.max(4.0, Math.min(11, startPos.distanceTo(end) / 4.2));
    deck = false;
    whale.root.visible = false;
    bay.splash(ship.position, -1, false);
    cutCamera();
    announce();
    refresh();
  }
  function pose() {
    if (site < 0) return;
    const point = watchSites[site].animal,
      root = whale.root,
      cycle = site === 2 ? 9.6 : 8.5;
    phase = (clock % cycle) / cycle;
    const crest = 0.5 + 0.5 * Math.cos((phase - 0.39) * tau);
    root.position.set(
      point[0] + 1.35 * Math.sin(tau * phase),
      -1.72 + crest * 1.62,
      point[1] + 0.82 * Math.sin(tau * phase + 0.31),
    );
    root.rotation.order = "YXZ";
    root.rotation.set(
      0.07 * Math.sin(phase * tau),
      site === 2 ? Math.PI + 0.31 : 1.38,
      0.04 * Math.cos(tau * phase),
      "YXZ",
    );
    whale.tail.rotation.x = 0.11 * Math.sin(tau * phase + 0.72);
    whale.fins[0].rotation.z = -0.065;
    whale.fins[1].rotation.z = 0.04;
    let spray = -1,
      splash = false;
    if (site === 0) {
      visible = phase >= 0.405 && phase <= 0.565;
      spray = (phase - 0.25) / 0.4;
      nozzle.set(0, 1.03, 3);
      look.set(0, 1.08, 1.25);
    } else if (site === 1) {
      const up =
        T.MathUtils.smoothstep(phase, 0.075, 0.26) *
        (1 - T.MathUtils.smoothstep(phase, 0.56, 0.71));
      root.position.y = -1.05 + 0.63 * up;
      root.rotation.z = 0.85 * up;
      whale.fins[1].rotation.z = 0.29 * up;
      visible = up > 0.81;
      splash = true;
      spray = (phase - 0.67) / 0.22;
      nozzle.set(4.36, -0.17, -0.28);
      look.set(1.18, 0.84, 0.12);
    } else {
      const rise =
        T.MathUtils.smoothstep(phase, 0.14, 0.5) *
        (1 - T.MathUtils.smoothstep(phase, 0.69, 0.96));
      root.rotation.x = 0.12 + 1.03 * rise;
      root.position.y = -0.41 - 1.63 * rise;
      whale.tail.rotation.x = 0.12 * rise;
      visible = rise > 0.79;
      splash = true;
      spray = (phase - 0.77) / 0.22;
      nozzle.set(0, -0.13, -5.45);
      look.set(0, -0.13, -4.95);
    }
    root.updateMatrixWorld();
    root.localToWorld(look);
    root.localToWorld(nozzle);
    if (splash) nozzle.y = 0.08;
    bay.splash(nozzle, spray, splash);
  }
  function setScope() {
    if (stage !== "watch" || shootId) return;
    messageHold = 0;
    scoped = !scoped;
    assisted = armed = false;
    deck = scoped;
    if (scoped) {
      yaw = heading() + 0.067;
      pitch = elevation() + 0.009;
    }
    cutCamera();
    announce();
    refresh();
  }
  function take() {
    if (shootId || stage !== "watch" || !scoped) return;
    if (armed) {
      armed = false;
      announce();
      refresh();
      return;
    }
    if (!aligned()) {
      announce("鲸还在框外，拖动望远镜或点「帮我找鲸」");
      return;
    }
    if (!visible) {
      armed = true;
      announce();
      refresh();
      return;
    }
    shoot();
  }
  function shoot() {
    armed = false;
    shootId = watchSites[site].id;
    photo(shootId);
    announce();
    refresh();
  }
  function settled(kind, ok) {
    if (kind !== shootId) return;
    shootId = null;
    announce(
      ok
        ? "已把" + watchSites[site].behavior + "收入手记"
        : "没有保存好，可以再拍一次",
    );
    refresh();
  }
  function book() {
    const cards = watchSites
      .map(
        (s) =>
          '<article><div data-whale-picture="' +
          s.id +
          '"></div><div><h3>' +
          s.behavior +
          "</h3><p>" +
          (seen(s.id) ? s.note : "去" + s.name + "观察") +
          "</p></div></article>",
      )
      .join("");
    showPanel("座头鲸观察手记", '<div class="whale-notes">' + cards + "</div>");
    for (const site of watchSites) {
      const img = getPhoto(site.id);
      if (!img) continue;
      const el = document.createElement("img");
      el.src = img;
      el.alt = site.behavior;
      document
        .querySelector('[data-whale-picture="' + site.id + '"]')
        .append(el);
    }
  }
  function main() {
    if (stage === "harbour")
      to(
        Math.max(
          0,
          watchSites.findIndex((s) => !seen(s.id)),
        ),
      );
    else if (stage === "travel") {
      deck = !deck;
      cutCamera();
      refresh();
    } else if (!scoped) setScope();
    else take();
  }
  function help() {
    if (stage !== "watch") {
      book();
      return;
    }
    if (!scoped) {
      to(-1);
      return;
    }
    assisted = !assisted;
    if (assisted) {
      yaw = heading();
      pitch = elevation();
    }
    announce();
    refresh();
  }
  function pan(dx, dy) {
    if (!scoped || shootId) return;
    const changed = assisted || armed;
    assisted = false;
    armed = false;
    yaw += dx;
    pitch = T.MathUtils.clamp(pitch + dy, -0.26, 0.3);
    messageHold = 0;
    announce();
    if (changed) refresh();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      rotation: avatar.quaternion.clone(),
      scale: avatar.scale.clone(),
      visible: avatar.visible,
    };
    ship.add(avatar);
    avatar.scale.copy(prior.scale).multiplyScalar(1 / 2.35);
    avatar.position.set(0.1, 0.452, 1.12);
    avatar.rotation.set(0, 0.1, 0);
    avatar.visible = true;
    avatar.userData.sit?.(false);
    ship.position.set(harbour[0], 0, harbour[1]);
    ship.rotation.set(0, Math.PI, 0);
    site = -1;
    stage = "harbour";
    deck = scoped = assisted = armed = journey = false;
    shootId = null;
    clock = 0;
    whale.root.visible = wake.visible = false;
    bay.splash(ship.position, -1, false);
    previousLabel = "";
    messageHold = 0;
    announce();
    refresh();
  }
  function stop() {
    if (prior) {
      prior.parent.add(avatar);
      avatar.position.copy(prior.position);
      avatar.quaternion.copy(prior.rotation);
      avatar.scale.copy(prior.scale);
      avatar.visible = prior.visible;
      prior = null;
    }
    scoped = armed = false;
    shootId = null;
    stage = "off";
  }
  function update(dt, t, input) {
    messageHold = Math.max(0, messageHold - dt);
    avatar.visible = !deck && !scoped;
    bay.frame(t,ship.position);
    avatar.userData.update?.(t, 0, false);
    if (stage === "travel") {
      travelTime = Math.min(duration, travelTime + dt);
      const u = travelTime / duration,
        v = u * u * (3 - 2 * u);
      ship.position.lerpVectors(startPos, end, v);
      direction.subVectors(end, startPos);
      const target = Math.atan2(direction.x, direction.z);
      ship.rotation.y +=
        wrap(target - ship.rotation.y) * (1 - Math.exp(-dt * 2.8));
      wake.visible = u > 0.06 && u < 0.94;
      wake.position.y = 0.06;
      wake.material.opacity = 0.6 * Math.sin(u * Math.PI);
      if (u >= 1) {
        stage = site < 0 ? "harbour" : "watch";
        deck = false;
        clock = 0;
        wake.visible = false;
        whale.root.visible = site >= 0;
        if (site < 0 && total() === 3) stamp("whalewatch");
        if (site >= 0) pose();
        announce();
        refresh();
      }
    }
    ship.position.y = 0.066 * Math.sin(t * 0.73);
    ship.rotation.z = 0.007 * Math.sin(t * 0.88);
    ship.updateMatrixWorld();
    ship.localToWorld(eye.set(0, 1.47, 1.15));
    if (stage === "watch") {
      if (!shootId) clock += dt;
      pose();
      if (scoped && (input?.x || input?.y))
        pan(-input.x * dt * 0.13, input.y * dt * 0.09);
      if (scoped && assisted) {
        yaw = heading();
        pitch = elevation();
      }
      if (armed && visible && aligned()) shoot();
      else if (!shootId) announce();
    }
  }
  function camera(pos, aim, aspect) {
    if (scoped) {
      pos.copy(eye);
      aim.set(
        pos.x + 120 * Math.sin(yaw) * Math.cos(pitch),
        pos.y + 120 * Math.sin(pitch),
        pos.z + 120 * Math.cos(yaw) * Math.cos(pitch),
      );
      return;
    }
    if (deck) {
      ship.localToWorld(pos.set(0.08, 0.97, 0.98));
      const a = ship.rotation.y;
      aim.set(pos.x + 14 * Math.sin(a), pos.y - 0.35, pos.z + 14 * Math.cos(a));
      return;
    }
    const dist = Math.max(9.5, 6.9 / aspect);
    pos.set(
      ship.position.x + dist * 0.62,
      ship.position.y + dist * 0.49,
      ship.position.z + dist * (stage === "harbour" ? -0.86 : 0.86),
    );
    aim.copy(ship.position);
    aim.y += 1.63;
  }
  return {
    scene,
    start,
    stop,
    update,
    camera,
    to,
    sites: watchSites,
    book,
    main,
    help,
    setScope,
    pan,
    settled,
    seen,
    key(k) {
      if (k === " " || k === "e") main();
    },
    get travelLoad() {
      if (stage !== "travel") return 0;
      const t = travelTime / duration;
      return 4 * t * (1 - t);
    },
    get stage() {
      return stage;
    },
    get site() {
      return site;
    },
    get scoped() {
      return scoped;
    },
    get assisted() {
      return assisted;
    },
    get shot() {
      return shootId;
    },
    get action() {
      return stage === "harbour"
        ? "开船出港"
        : stage === "travel"
          ? deck
            ? "船外跟拍"
            : "到甲板看海"
          : !scoped
            ? "举起望远镜"
            : shootId
              ? "正在记录"
              : armed
                ? "取消等候"
                : "拍下观察照";
    },
    get other() {
      return stage !== "watch"
        ? "翻开手记"
        : !scoped
          ? "返航"
          : assisted
            ? "自己找鲸"
            : "帮我找鲸";
    },
    read() {
      return {
        stage,
        site,
        scoped,
        assisted,
        armed,
        visible,
        aligned: scoped && aligned(),
        phase,
        seen: watchSites.map((s) => seen(s.id)),
        boat: ship.position.toArray(),
        whale: whale.root.visible ? whale.root.position.toArray() : null,
        range: whale.root.visible
          ? ship.position.distanceTo(whale.root.position)
          : null,
      };
    },
  };
}
