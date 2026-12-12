import {
  mailStops,
  mailCargo,
  mailOrder,
  deliverMail,
} from "../island-mail-store.js";
import { airmailLandmarks } from "./airmail-landmarks.js";
import { mailLedger } from "../island-mail.js";
import { mailbag } from "./island-mailbag.js";
import * as T from "three";
import { bake, box, lathe, oval, piece, wire } from "./craft.js";
import { makeFloatplane, makeWaterAerodrome } from "./floatplane-model.js";
import { makeCoastalBay } from "./whale-bay.js";
import { makeShipWake } from "./ship-wake.js";

const routes = [
  {
    name: mailStops[0],
    cargo: mailCargo[0],
    x: -17,
    wind: 0.075,
    photo: "airpostwest",
    color: 0xa95946,
  },
  {
    name: mailStops[1],
    cargo: mailCargo[1],
    x: 11,
    wind: -0.68,
    photo: "airposteast",
    color: 0x5d83a5,
  },
];
const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
function islandPost(route) {
  const g = new T.Group(),
    roof = route.color,
    straw = 0xf0d5a9;
  oval(g, 0x838879, 11, -0.35, -2, 7.7, 1.14, 7.5);
  oval(g, 0x84996b, 11, 0.28, -2, 7.4, 0.8, 7.1);
  for (let i = 0; i < 18; i++)
    box(
      g,
      i % 4 ? 0xb38960 : 0xc29a6a,
      4.9,
      0.39,
      i * 0.47 - 4,
      3.7,
      0.16,
      0.45,
    );
  for (const x of [3.4, 6.5])
    for (const z of [-3.8, 0, 3.8])
      lathe(
        g,
        0x75614c,
        x,
        -0.7,
        z,
        [
          [0.1, 0],
          [0.12, 1.42],
        ],
        12,
      );
  box(g, straw, 9.8, 2.1, -0.9, 4.1, 2.7, 4);
  for (const side of [-1, 1]) {
    const tile = box(g, roof, 9.8 + side * 1.13, 3.76, -0.9, 2.52, 0.22, 4.6);
    tile.rotation.z = -side * 0.32;
  }
  box(g, route.color, 7.71, 1.83, -1.0, 0.065, 1.87, 0.92);
  for (const z of [-2.18, 0.25]) {
    box(g, 0x79634f, 7.69, 2.16, z, 0.08, 0.98, 0.92);
    box(g, 0xb9cfc3, 7.63, 2.16, z, 0.05, 0.78, 0.74);
  }
  if (route === routes[0]) {
    for (let i = 0; i < 8; i++) {
      const a = 0.4 + i * 0.74,
        x = 12 + Math.cos(a) * 3.05,
        z = -2 + Math.sin(a) * 4.45,
        h = 1.9 + (i % 3) * 0.55;
      lathe(
        g,
        0x8a7359,
        x,
        0.58,
        z,
        [
          [0.11, 0],
          [0.1, 1.5],
        ],
        10,
      );
      for (let j = 0; j < 2; j++)
        piece(
          g,
          new T.ConeGeometry(0.93 - j * 0.21, h - j * 0.48, 12),
          j ? 0x648975 : 0x4b7864,
          x,
          1.57 + j * 0.7,
          z,
        );
    }
  } else {
    box(g, 0xa27a69, 10.8, 3.92, -1.9, 0.64, 1.69, 0.64);
    for (let i = 0; i < 5; i++) {
      oval(g, 0x728b5d, 9 + i * 0.91, 0.97, 2.8, 0.65, 0.58, 0.75);
      for (let j = 0; j < 4; j++)
        oval(
          g,
          0x616387,
          8.76 + i * 0.91 + j * 0.11,
          1.28 + 0.18 * Math.sin(j),
          3.24,
          0.1,
          0.1,
          0.1,
        );
    }
  }
  box(g, route.color, 4.5, 1.54, 3.64, 1.16, 0.56, 0.12);
  wire(
    g,
    straw,
    [
      [4, 1.26, 3.64],
      [4, 0.53, 3.64],
    ],
    0.045,
  );
  g.position.set(route.x, 0, -114);
  const result = bake(g);
  result.position.copy(g.position);
  return result;
}
function markers(route) {
  const g = new T.Group();
  for (const s of [121, 132, 145, 151])
    for (const side of [-1, 1]) {
      const x = route.x + side * 5.7,
        z = 35 - s;
      oval(g, 0xf4dea7, x, 0.16, z, 0.39, 0.36, 0.39);
      lathe(
        g,
        route.color,
        x,
        0.25,
        z,
        [
          [0.13, 0],
          [0.13, 0.88],
        ],
        14,
      );
      oval(g, 0xe6ca83, x, 1.16, z, 0.13, 0.14, 0.13);
    }
  return bake(g);
}
function parcel() {
  const g = new T.Group();
  box(g, 0xc89258, 0, 0.19, 0, 0.68, 0.39, 0.51);
  box(g, 0xf7dfac, 0, 0.2, 0, 0.105, 0.413, 0.526);
  box(g, 0xf2dfb6, 0, 0.196, 0, 0.7, 0.405, 0.084);
  box(g, 0xf7e5c5, -0.18, 0.402, 0.13, 0.15, 0.01, 0.13);
  return bake(g);
}
export function makeSeaplane(
  avatar,
  {
    backdrop,
    readSky,
    hint,
    refresh,
    stamp,
    photo,
    cutCamera,
    tone,
    showPanel,
    closePanel,
    openSideGame,
  },
) {
  const bay = makeCoastalBay(backdrop, readSky),
    scene = bay.scene,
    { root, prop, needles } = makeFloatplane(),
    { dock, sock } = makeWaterAerodrome();
  scene.add(root, dock, sock);
  const landmarks = airmailLandmarks(scene, showPanel, closePanel);
  sock.position.set(-21.65, 5.82, 30.3);
  const lanes = routes.map((route) => {
    scene.add(islandPost(route));
    const l = markers(route);
    scene.add(l);
    return l;
  });
  const shadowMap = document.createElement("canvas");
  shadowMap.width = shadowMap.height = 96;
  const ctx = shadowMap.getContext("2d");
  const shade = ctx.createRadialGradient(48, 48, 5, 48, 48, 47);
  shade.addColorStop(0, "rgba(25,65,67,.68)");
  shade.addColorStop(0.43, "rgba(25,65,67,.47)");
  shade.addColorStop(1, "rgba(25,65,67,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 96, 96);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(5.8, 6.3),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadowMap),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const instruments = document.createElement("div");
  instruments.className = "air-instruments";
  instruments.setAttribute("role", "group");
  instruments.setAttribute("aria-label", "飞行仪表");
  instruments.innerHTML =
    '<div><span data-speed></span><span data-altitude></span></div><div class="landing-guide" aria-hidden="true"><b></b><i></i></div><span data-bearing></span>';
  const speedDial = instruments.querySelector("[data-speed]"),
    heightDial = instruments.querySelector("[data-altitude]"),
    bearingDial = instruments.querySelector("[data-bearing]"),
    pointer = instruments.querySelector(".landing-guide i");
  const wake = makeShipWake();
  scene.add(wake);
  const packet = new T.Group(),
    ordinary = parcel(),
    satchel = mailbag();
  packet.add(ordinary, satchel.root);
  scene.add(packet);
  const track = new T.Vector3(),
    dockOrientation = new T.Quaternion();
  let surveying = false,
    armed = false,
    frameX = 0,
    frameZ = 0;
  const photoPoint = new T.Vector3();
  let flown = 0,
    activeMail = null,
    receipt = null;
  let prior,
    stage = "ready",
    route = 0,
    s = 0,
    x = -17,
    h = 0,
    speed = 0,
    sideSpeed = 0,
    vertical = 0,
    power = 1,
    trim = 0,
    assisted = false,
    cockpit = false,
    bank = 0,
    nose = 0,
    t = 0,
    hudAge = 0,
    readyToLift = false,
    descend = false,
    goTime = 0,
    loops = 0,
    touchTime = 0,
    lastHint = "",
    cargoDelivered = false,
    goCurve;
  const eye = new T.Vector3(),
    forward = new T.Vector3(),
    temp = new T.Vector3(),
    startRoll = new T.Vector3(),
    endRoll = new T.Vector3();
  function hud(force = false) {
    if (!force && hudAge < 0.22) return;
    hudAge = 0;
    const target = routes[route];
    let msg =
      stage === "ready"
        ? target.cargo + " → " + target.name
        : stage === "taxi"
          ? readyToLift
            ? "可以抬起机头了"
            : "浮筒在滑水，等速度起来"
          : stage === "again"
            ? "绕一圈，再对准浮标"
            : stage === "water"
              ? "浮筒着水了，慢慢滑到码头"
              : stage === "arrived"
                ? target.cargo + "已送到" + target.name
                : descend
                  ? "收小油门，向浮标间下降"
                  : s > 83
                    ? "看见浮标了，准备降落"
                    : "飞往" + target.name;
    if (stage === "ready" && activeMail)
      msg = "岛邮袋已装机，飞往" + target.name;
    instruments.hidden = stage === "ready" || stage === "arrived";
    if (!instruments.hidden) {
      speedDial.textContent = Math.round(speed * 3.6) + " 公里/时";
      heightDial.textContent = Math.round(h) + " 米";
      const error = target.x - x,
        aligned = Math.abs(error) < 4.6;
      pointer.style.left = 50 + clamp(-error / 20, -1, 1) * 44 + "%";
      bearingDial.textContent =
        stage === "taxi"
          ? "沿水面滑跑"
          : stage === "again"
            ? "绕回航道"
            : stage === "water"
              ? "浮筒已着水"
              : aligned
                ? "已对准浮标"
                : error > 0
                  ? "向右找浮标 →"
                  : "← 向左找浮标";
    }
    if (msg !== lastHint) {
      lastHint = msg;
      hint(msg);
    }
  }
  function select(i) {
    if (stage !== "ready" || !routes[i]) return;
    route = i;
    const pending = mailOrder();
    activeMail =
      pending?.phase === "loaded" && pending.route === i ? pending : null;
    satchel.apply(activeMail);
    ordinary.visible = !activeMail;
    lanes.forEach((l, j) => (l.visible = i === j));
    hud(true);
    refresh();
  }
  function init() {
    stage = "ready";
    landmarks.reset();
    surveying = armed = false;
    root.visible = true;
    s =
      h =
      speed =
      sideSpeed =
      vertical =
      trim =
      bank =
      nose =
      t =
      loops =
      touchTime =
        0;
    x = -17;
    power = 1;
    descend = cockpit = assisted = cargoDelivered = readyToLift = false;
    const pending = mailOrder();
    if (pending?.phase === "loaded") route = pending.route;
    flown = 0;
    receipt = null;
    lastHint = "";
    select(route);
    pose(0);
    track.copy(root.position);
    cutCamera();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      size: avatar.scale.clone(),
      visible: avatar.visible,
    };
    root.add(avatar);
    avatar.position.set(0, 1.67, 0.16);
    avatar.rotation.set(0, Math.PI, 0);
    avatar.scale.copy(prior.size).multiplyScalar(0.5);
    avatar.userData.sit?.(true);
    document.body.append(instruments);
    init();
  }
  function stop() {
    instruments.remove();
    if (prior) {
      prior.parent.add(avatar);
      avatar.position.copy(prior.p);
      avatar.quaternion.copy(prior.q);
      avatar.scale.copy(prior.size);
      avatar.visible = prior.visible;
      avatar.userData.sit?.(false);
      prior = null;
    }
    stage = "off";
  }
  function throttle(n) {
    if (stage !== "air" && stage !== "taxi") return;
    power = clamp(power + n, 0, 2);
    assisted = false;
    refresh();
  }
  function lift() {
    if (!readyToLift) return;
    stage = "air";
    h = 0.18;
    vertical = 1.9;
    trim = 0.35;
    hud(true);
    refresh();
    tone?.(523, 0.12);
  }
  function landing() {
    descend = true;
    power = 0;
    trim = 0;
    hud(true);
    refresh();
  }
  function main() {
    if (stage === "ready") {
      stage = "taxi";
      power = 2;
      hud(true);
      refresh();
    } else if (stage === "taxi") lift();
    else if (stage === "air") {
      if (s >= 78 && !descend) landing();
      else if (descend) {
        beginLoop();
      }
    } else if (stage === "arrived") init();
  }
  function help() {
    if (stage === "arrived") {
      photo(routes[route].photo);
      return;
    }
    assisted = !assisted;
    if (assisted && stage === "ready") main();
    if (assisted && stage === "taxi") power = 2;
    refresh();
  }
  function changeView() {
    surveying = armed = false;
    root.visible = true;
    cockpit = !cockpit;
    cutCamera();
    refresh();
  }
  function beginLoop() {
    if (stage !== "air") return;
    if (surveying) cutCamera();
    surveying = armed = false;
    root.visible = true;
    stage = "again";
    descend = false;
    power = 1;
    loops++;
    goTime = 0;
    trim = 0;
    const tar = routes[route].x,
      dir = tar > 0 ? -1 : 1,
      z = 35 - s;
    goCurve = new T.CatmullRomCurve3([
      new T.Vector3(x, h, z),
      new T.Vector3(x + dir * 3, Math.max(h, 4), z - 13),
      new T.Vector3(tar + dir * 22, 10, z - 17),
      new T.Vector3(tar + dir * 25, 10, -63),
      new T.Vector3(tar + dir * 11, 8, -39),
      new T.Vector3(tar, 7, -40),
      new T.Vector3(tar, 7, -49),
    ]);
    hud(true);
    refresh();
  }
  function water() {
    if (surveying) cutCamera();
    surveying = armed = false;
    root.visible = true;
    stage = "water";
    touchTime = 0;
    startRoll.set(x, 0, 35 - s);
    endRoll.set(routes[route].x + 0.7, 0, -114);
    tone?.(659, 0.14);
    hud(true);
    refresh();
  }
  function update(dt, time, input) {
    t += dt;
    hudAge += dt;
    bay.frame(time, root.position, cockpit ? 2.49 : 0);
    sock.rotation.y = routes[route].wind < 0 ? Math.PI + 0.11 : 0;
    sock.rotation.z = 0.065 * Math.sin(t * 4.1);
    const target = routes[route],
      leftRight = input?.x || 0,
      upDown = input?.y || 0;
    if (stage === "taxi") {
      speed = mix(speed, [0, 5.8, 8][power], 1 - Math.exp(-dt * 0.78));
      s += speed * dt;
      const enabled = speed > 5.4;
      if (readyToLift !== enabled) {
        readyToLift = enabled;
        refresh();
      }
      if (readyToLift && ((assisted && s > 10) || s > 35)) lift();
    } else if (stage === "air") {
      speed = mix(speed, [4.9, 7.6, 9.6][power], 1 - Math.exp(-dt * 0.68));
      let steer = leftRight;
      if (assisted) {
        const mark = landmarks.target;
        const destinationX = mark && s < 35 - mark.z + 5 ? mark.x : target.x;
        steer = clamp(((destinationX - x) * 0.54 - target.wind) / 4.9, -1, 1);
        if (s >= 88 && !descend) landing();
        if (!descend) power = 1;
      }
      const aimHeight = descend
        ? Math.max(0, (132 - s) * 0.15)
        : clamp(7.1 + trim, 2.0, 19.0);
      if (!assisted && Math.abs(upDown) > 0.01)
        trim = clamp(trim + upDown * dt * 3.3, -5.1, 11.9);
      const desired = clamp(
        (aimHeight + (descend && !assisted ? trim : 0) - h) * 0.8,
        -2.6,
        3.1,
      );
      vertical = mix(vertical, desired, 1 - Math.exp(-dt * 2.4));
      sideSpeed = mix(
        sideSpeed,
        steer * 4.9 + target.wind,
        1 - Math.exp(-dt * 2),
      );
      x = clamp(x + sideSpeed * dt, -37, 32);
      const was = s;
      s += speed * dt;
      h = Math.max(descend ? 0.1 : 0.18, h + vertical * dt);
      if ((was < 78 && s >= 78) || (was < 83 && s >= 83)) refresh();
      bank = mix(bank, -steer * 0.3, 1 - Math.exp(-dt * 3));
      nose = mix(
        nose,
        clamp(vertical * 0.075, -0.15, 0.19),
        1 - Math.exp(-dt * 2.2),
      );
      if (
        descend &&
        s > 122 &&
        s <= 152 &&
        Math.abs(x - target.x) < 5.1 &&
        h <= 0.58 &&
        speed < 6.35
      )
        water();
      else if (s > 152) beginLoop();
    } else if (stage === "again") {
      goTime = Math.min(1, goTime + dt / 12);
      goCurve.getPointAt(goTime, temp);
      x = temp.x;
      s = 35 - temp.z;
      h = temp.y;
      goCurve.getTangentAt(goTime, forward);
      nose = clamp(forward.y, -0.16, 0.16);
      bank = 0.16 * Math.sin(Math.PI * 2 * goTime) * Math.sign(target.x || 1);
      if (goTime >= 1) {
        stage = "air";
        vertical = sideSpeed = bank = 0;
        power = 1;
        hud(true);
        refresh();
      }
    } else if (stage === "water") {
      touchTime = Math.min(1, touchTime + dt / 4.2);
      const u = 1 - (1 - touchTime) ** 2;
      temp.lerpVectors(startRoll, endRoll, u);
      x = temp.x;
      s = 35 - temp.z;
      h = 0;
      bank *= Math.exp(-dt * 4);
      nose *= Math.exp(-dt * 3);
      speed = mix(4.9, 0, touchTime);
      if (touchTime >= 1) {
        stage = "arrived";
        cockpit = false;
        cargoDelivered = true;
        stamp("seaplane");
        cutCamera();
        hud(true);
        refresh();
      }
    }
    pose(time);
    const spotted = landmarks.update(time, stage, root.position);
    if (spotted) {
      hint("看见" + spotted + "啦，已经记在海湾飞行图上");
      tone?.(784, 0.16);
    }
    if (activeMail && stage !== "ready" && !receipt) {
      flown += track.distanceTo(root.position);
      track.copy(root.position);
      if (cargoDelivered && stage === "arrived") {
        const delivered = deliverMail(activeMail.id, route, flown);
        if (delivered?.phase === "delivered") {
          receipt = delivered;
          hint("这份岛邮签收啦，投递簿里有你的联运邮单");
          refresh();
        }
      }
    }
    hud();
  }
  function pose(time) {
    const waterborne = ["ready", "taxi", "water", "arrived"].includes(stage),
      bob = waterborne ? 0.075 * Math.sin(time * 2.35) : 0;
    root.position.set(x, h + 0.06 + bob, 35 - s);
    root.rotation.order = "YXZ";
    root.rotation.set(
      nose,
      stage === "again"
        ? Math.atan2(-forward.x, -forward.z)
        : -Math.atan2(sideSpeed, Math.max(3, speed)),
      bank + (waterborne ? 0.02 * Math.sin(time * 1.55) : 0),
      "YXZ",
    );
    shadow.position.set(x + h * 0.22, 0.133, 35 - s + h * 0.31);
    shadow.rotation.z = root.rotation.y;
    shadow.scale.setScalar(1 + Math.min(14, h) * 0.041);
    shadow.material.opacity = 0.58 / (1 + h * 0.15);
    prop.rotation.z = time * 17 + speed * 1.4;
    needles[0].rotation.z = 2.05 - speed * 0.43;
    needles[1].rotation.z = 2.05 - h * 0.22;
    needles[2].rotation.z = root.rotation.y;

    avatar.visible = !cockpit && !surveying;
    root.visible = !surveying;
    avatar.userData.update?.(time, 0, true);
    root.updateMatrixWorld();
    wake.visible = (stage === "taxi" || stage === "water") && speed > 1;
    wake.position.copy(root.position);
    wake.position.y = 0.13;
    wake.rotation.y = root.rotation.y + Math.PI;
    wake.material.opacity = Math.min(0.62, speed * 0.085);
    packet.visible = !cockpit && !surveying;
    packet.quaternion.copy(root.quaternion);
    if (cargoDelivered) packet.quaternion.copy(dockOrientation);
    else if (stage === "water")
      packet.quaternion.slerp(
        dockOrientation,
        T.MathUtils.smoothstep(touchTime, 0.39, 1),
      );
    if (cargoDelivered) packet.position.set(routes[route].x + 4.04, 0.5, -114);
    else if (stage === "water") {
      temp.set(0.49, 1.88, 0.65);
      root.localToWorld(temp);
      packet.position
        .copy(temp)
        .lerp(
          eye.set(routes[route].x + 4.04, 0.5, -114),
          T.MathUtils.smoothstep(touchTime, 0.39, 1),
        );
      packet.position.y +=
        0.92 * Math.sin(Math.PI * T.MathUtils.smoothstep(touchTime, 0.39, 1));
    } else {
      packet.position.set(0.51, 1.88, 0.73);
      root.localToWorld(packet.position);
    }
  }
  function flightLens() {
    if (stage !== "air" || !landmarks.selected) return;
    surveying = !surveying;
    armed = false;
    frameX = frameZ = 0;
    if (surveying) cockpit = false;
    cutCamera();
    refresh();
  }
  function shutter() {
    if (!surveying) return;
    armed = !armed;
    hint(armed ? "靠近地标并放进镜头，就会拍下观察照" : "已经收起快门");
    refresh();
  }
  function captureMark(camera) {
    const m = landmarks.selected;
    if (!armed || !surveying || !m) return;
    photoPoint.set(m.x, 1.45, m.z);
    if (camera.position.distanceTo(photoPoint) > 14.5) return;
    photoPoint.project(camera);
    if (
      photoPoint.z < 0 ||
      photoPoint.z > 1 ||
      Math.abs(photoPoint.x) > 0.68 ||
      Math.abs(photoPoint.y) > 0.67
    )
      return;
    armed = false;
    refresh();
    return landmarks.photo;
  }
  function camera(pos, aim, aspect) {
    const scale = Math.max(1, 1.25 / aspect);
    forward
      .set(0, 0, -1)
      .applyAxisAngle(T.Object3D.DEFAULT_UP, root.rotation.y);
    if (surveying && landmarks.selected) {
      const m = landmarks.selected;
      pos.set(0, 0.49, -0.83);
      root.localToWorld(pos);
      const drop = Math.max(1.6, pos.y - 1.45),
        dx = m.x - pos.x,
        dz = m.z - pos.z;
      const k = Math.min(1, (drop * 1.85) / Math.max(0.01, Math.hypot(dx, dz)));
      aim.set(
        pos.x + dx * k + frameX * drop,
        pos.y - drop,
        pos.z + dz * k + frameZ * drop,
      );
      return;
    }
    if (cockpit) {
      pos.set(0, 2.2, 0.18);
      root.localToWorld(pos);
      aim.copy(pos).addScaledVector(forward, 25);
      aim.y += nose * 14 - 1.4;
      return;
    }
    if (stage === "ready" || stage === "arrived") {
      pos
        .copy(root.position)
        .add(
          temp
            .set(stage === "ready" ? 7.4 : -7.2, 3.36, -7.7)
            .multiplyScalar(scale),
        );
      aim.copy(root.position);
      aim.y += 1.16;
      return;
    }
    pos.copy(root.position).addScaledVector(forward, -8.1 * scale);
    pos.y += 3.9 * scale;
    aim.copy(root.position).addScaledVector(forward, 4.9);
    aim.y += 0.83;
  }
  return {
    scene,
    start,
    stop,
    update,
    camera,
    routes,
    flightLens,
    shutter,
    captureMark,
    pan(dx, dy) {
      frameX = clamp(frameX - dx * 0.0028, -1.15, 1.15);
      frameZ = clamp(frameZ - dy * 0.0028, -1.15, 1.15);
    },
    get surveying() {
      return surveying;
    },
    get armed() {
      return armed;
    },
    get chosenMark() {
      return landmarks.selected;
    },
    chart: () =>
      landmarks.open(
        { stage, route, x, z: 35 - s, heading: -root.rotation.y },
        routes,
      ),
    book: () => mailLedger(showPanel, openSideGame, receipt?.id),
    get relay() {
      return activeMail || receipt;
    },
    select,
    throttle,
    help,
    main,
    changeView,
    key(k) {
      if (k === " " || k === "e") main();
      if (k === "[") throttle(-1);
      if (k === "]") throttle(1);
    },
    get stage() {
      return stage;
    },
    get route() {
      return route;
    },
    get assisted() {
      return assisted;
    },
    get cockpit() {
      return cockpit;
    },
    get power() {
      return power;
    },
    get action() {
      return stage === "ready"
        ? "开始滑跑"
        : stage === "taxi"
          ? "抬起机头"
          : stage === "arrived"
            ? "再送一趟"
            : stage === "water"
              ? "滑向码头"
              : stage === "again"
                ? "正在复飞"
                : descend
                  ? "拉起再飞一圈"
                  : "准备降落";
    },
    get available() {
      return (
        stage === "ready" ||
        stage === "arrived" ||
        (stage === "taxi" && readyToLift) ||
        (stage === "air" && s >= 78)
      );
    },
    read() {
      return {
        stage,
        route,
        s,
        x,
        h,
        speed,
        bank,
        vertical,
        power,
        assisted,
        cockpit,
        descend,
        loops,
        cargoDelivered,
        landmarks: { ...landmarks.read(), surveying, armed },
        mail: activeMail
          ? {
              id: activeMail.id,
              route: activeMail.route,
              seal: activeMail.seal,
              phase: receipt?.phase || activeMail.phase,
              flown,
            }
          : null,
        readyToLift,
      };
    },
  };
}
