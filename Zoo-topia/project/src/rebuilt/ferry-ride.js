import {
  mailOrder,
  packMail,
  reachIsland,
  loadMail,
} from "../island-mail-store.js";
import { mailDesk, mailLedger } from "../island-mail.js";
import { mailbag } from "./island-mailbag.js";
import * as T from "three";
import { bowDolphins } from "./bow-dolphins.js";
import { makeMotorcycle } from "./family-outings.js";
import { makeCoastalBay } from "./whale-bay.js";
import { makeShipWake } from "./ship-wake.js";
import {
  terminals,
  ferryTrip,
  roadHeight,
  deckY,
  laneZ,
} from "./ferry-crossing.js";
import { ferryModel } from "./roll-on-ferry.js";
import { makeRidingHelmet, readHelmet } from "./riding-helmet.js";
const ridingStages = ["quay", "boarding", "leaving", "arrived"];
export function makeFerryRide({
  avatar,
  backdrop,
  readSky,
  hint,
  stamp,
  tone,
  refresh,
  photo,
  showPanel,
  closePanel,
  openSideGame,
}) {
  const bay = makeCoastalBay(backdrop, readSky),
    ship = ferryModel(bay.scene),
    pod = bowDolphins(ship.root),
    satchel = mailbag(),
    motor = makeMotorcycle(),
    father = motor.rider,
    wake = makeShipWake(),
    aimPoint = new T.Vector3(),
    offset = new T.Vector3(),
    helmet = makeRidingHelmet();
  helmet.apply({ ...readHelmet(), paint: "blue", mark: "plain" });
  father.userData.fitRidingHelmet(helmet.group)(true);
  const handholds = [...motor.assembly.children].filter(
      (o) => o.name === "握点",
    ),
    footpegs = [...motor.g.children].filter((o) => o.name === "靴底脚踏");
  ship.root.add(motor.g, wake);
  motor.g.add(satchel.root);
  satchel.root.position.set(-0.315, 0.55, -0.7);
  satchel.root.scale.setScalar(0.77);
  satchel.root.rotation.y = -Math.PI / 2;
  wake.position.y = 0.035;
  wake.scale.set(2.38, 1, 2.32);
  let order,
    trip,
    original,
    orbit = 0,
    tilt = 0.18,
    overview = false,
    unseat = 0,
    watching = false,
    armed = false,
    lookYaw = 0,
    lookTilt = 0;
  function label() {
    const s = trip.s;
    switch (s.stage) {
      case "quay":
        return "骑向渡轮";
      case "boarding":
        return s.guide ? "我来骑上船" : "请爸爸骑上船";
      case "parked":
        return "收跳板，出港";
      case "closing":
        return "正在收跳板";
      case "sailing":
        return watching ? (armed ? "等海豚跃起" : "拍海豚跃浪") : "船头看海豚";
      case "opening":
        return "正在放跳板";
      case "moored":
        return "骑向枫叶岛";
      case "leaving":
        return s.guide ? "我来骑下船" : "请爸爸骑下船";
      case "arrived":
        return "再坐一次渡轮";
    }
  }
  function action() {
    const s = trip.s;
    if (s.stage === "sailing") {
      if (!watching) {
        watching = true;
        lookYaw = 0;
        lookTilt = 0;
        hint("船头右侧有一对海豚，等它们跃出水面");
      } else {
        armed = !armed;
        hint(armed ? "对着海豚，跃出水面时会按下快门" : "收起快门");
      }
      refresh();
      return;
    }
    if (s.stage === "arrived") {
      reset();
      return;
    }
    if (s.stage === "boarding" || s.stage === "leaving") {
      trip.guide();
      refresh();
      return;
    }
    if (!trip.act()) return;
    announce();
  }
  function tie(k) {
    if (!trip.tie(k)) return;
    tone(trip.s[k] ? 650 : 475);
    const s = trip.s;
    if (s.stage === "parked" && s.front && s.rear)
      hint("两端都扣好了，可以收起跳板出港");
    else if (s.stage === "moored" && !s.front && !s.rear)
      hint("两条带子都收好了，从船头骑上岛");
    refresh();
  }
  function announce() {
    const s = trip.s;
    const msg = {
      boarding: "按住向前，沿跳板骑进黄色车位",
      parked: "车停稳了，把前后两条绑带扣好",
      closing: "跳板正在升起，去船边看风景吧",
      sailing: "双岬号出港啦，摩托和你一起过海",
      opening: "枫叶岛到了，等船头跳板放好",
      moored: "先解开两条绑带，再骑下船",
      leaving: "沿船头跳板向前，去枫叶岛的小站",
      arrived: "你把摩托带到枫叶岛啦！",
    };
    if (s.stage === "arrived") {
      if (order?.phase === "packed") {
        order = reachIsland(order.id, s.ridingDistance, s.waterDistance);
        satchel.apply(order);
      }
      stamp("motorferry");
      tone(880);
    }
    if (s.stage === "sailing") tone(146, 0.23, 0.65);
    if (msg[s.stage]) hint(msg[s.stage]);
    refresh();
  }
  function reset(resume = false) {
    const pending = mailOrder();
    order =
      pending?.phase === "packed" ||
      (resume && pending?.phase === "island")
        ? pending
        : null;
    trip = ferryTrip();
    if (order && order.phase !== "packed") {
      Object.assign(trip.s, {
        stage: "arrived",
        along: 14,
        shipX: terminals[1],
        waterDistance: order.sea,
        ridingDistance: order.road,
        progress: 1,
        rampA: 0,
        rampB: 1,
      });
    }
    satchel.apply(order);
    watching = false;
    armed = false;
    unseat = 0;
    orbit = 0;
    tilt = 0.18;
    overview = false;
    update(0, 0, {});
    hint(
      trip.s.stage === "arrived"
        ? "岛邮袋还在枫叶岛，换乘水上邮机吧"
        : "和爸爸骑上双岬号，再坐船去枫叶岛",
    );
    refresh();
  }
  function start() {
    original = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      s: avatar.scale.clone(),
      vis: avatar.visible,
    };
    ship.root.add(avatar);
    avatar.visible = true;
    avatar.userData.sit(true);
    reset(true);
  }
  function stop() {
    if (!original) return;
    original.parent.add(avatar);
    avatar.position.copy(original.p);
    avatar.scale.copy(original.s);
    avatar.quaternion.copy(original.q);
    avatar.visible = original.vis;
    delete avatar.userData.passenger;
    avatar.userData.sit(false);
    original = null;
  }
  function update(dt, t, axes) {
    const change = trip.step(dt, axes),
      s = trip.s;
    ship.move(s);
    pod.update(
      s,
      ["night", "aurora", "meteors", "fireflies"].includes(readSky()),
    );
    if (s.stage !== "sailing") {
      watching = false;
      armed = false;
    }
    const onBike = ridingStages.includes(s.stage),
      want = onBike ? 0 : 1;
    unseat += T.MathUtils.clamp(want - unseat, -dt * 1.4, dt * 1.4);
    const eased = unseat * unseat * (3 - 2 * unseat);
    const front = roadHeight(s.along + 0.77),
      rear = roadHeight(s.along - 0.77);
    motor.g.position.set(s.side, (front + rear) * 0.5, s.along);
    motor.g.rotation.set(
      -Math.atan2(front - rear, 1.54),
      s.turn * 0.27,
      -s.turn * s.speed * 0.034,
      "YXZ",
    );
    motor.fork.rotation.y = s.turn * 0.26;
    for (const w of motor.wheels) w.rotation.x += (s.speed * dt) / 0.32;
    const walk = Math.sin(eased * Math.PI) * 0.19;
    avatar.position.set(
      T.MathUtils.lerp(s.side, 1.84, eased),
      T.MathUtils.lerp(motor.g.position.y + 0.95, deckY + 0.43, eased) + walk,
      T.MathUtils.lerp(s.along - 0.8, -0.53, eased),
    );
    avatar.rotation.y = T.MathUtils.lerp(
      motor.g.rotation.y,
      Math.PI / 2,
      eased,
    );
    avatar.userData.passenger = eased < 0.5 ? "motor" : undefined;
    avatar.userData.update(t, 0, true);
    if (father.userData.cycling !== (eased < 0.01 ? "motor" : null)) {
      father.userData.cycling = eased < 0.01 ? "motor" : null;
      father.userData.grip(eased < 0.01 ? handholds : null);
      father.userData.pedals(eased < 0.01 ? footpegs : null);
    }
    father.position.set(
      eased * (1.84 - s.side),
      T.MathUtils.lerp(0.7, deckY - motor.g.position.y + 0.42, eased) + walk,
      -0.22 + eased * (0.99 - s.along),
    );
    father.rotation.set(0.53 * (1 - eased), (Math.PI / 2) * eased, 0);
    father.userData.update(t, 0, true);
    wake.visible = s.stage === "sailing";
    wake.material.opacity =
      0.88 * Math.min(1, s.progress * 12, (1 - s.progress) * 12);
    aimPoint.set(0, deckY + 1, s.along);
    ship.root.localToWorld(aimPoint);
    bay.frame(t, aimPoint);
    if (change) announce();
  }
  function post() {
    if (trip.s.stage === "arrived") {
      if (order?.phase === "island") order = loadMail(order.id);
      openSideGame("seaplane");
      return;
    }
    if (trip.s.stage !== "quay") return;
    const current = mailOrder();
    if (current && current.phase !== "delivered") {
      mailLedger(showPanel, openSideGame);
      return;
    }
    mailDesk(showPanel, (route, seal) => {
      order = packMail(route, seal);
      satchel.apply(order);
      closePanel();
      hint("邮袋装好了，骑上渡轮吧");
      refresh();
    });
  }
  function camera(pos, aim, aspect) {
    const s = trip.s,
      wide = Math.max(1, 1.05 / aspect),
      r = overview ? 14.4 : 4.68;
    if (watching) {
      ship.root.localToWorld(pos.set(2.15, 2.37, 4.96));
      const a = 1.24 + lookYaw,
        pitch = -0.42 + lookTilt,
        r = 5.0;
      aim
        .copy(pos)
        .add(
          offset.set(
            Math.cos(a) * Math.cos(pitch) * r,
            Math.sin(pitch) * r,
            -Math.sin(a) * Math.cos(pitch) * r,
          ),
        );
      return;
    }
    // The frame follows the vehicle heading from the front until the player drags.
    const a = Math.PI / 2 + orbit + (overview ? 1.16 : motor.g.rotation.y);
    aim.set(
      s.shipX + s.along,
      roadHeight(s.along) + (overview ? 0.45 : 0.97),
      laneZ - s.side,
    );
    if (overview) {
      aim.x = s.shipX + T.MathUtils.clamp(s.along, -5, 5);
      aim.z = laneZ;
    }
    pos
      .copy(aim)
      .add(
        offset.set(
          Math.sin(a) * r * wide,
          r * (tilt + (overview ? 0.25 : 0.09)) * wide,
          Math.cos(a) * r * wide,
        ),
      );
  }
  function view() {
    if (watching) {
      watching = false;
      armed = false;
    } else overview = !overview;
    refresh();
  }
  function pan(dx, dy) {
    if (watching) {
      lookYaw += dx * 0.004;
      lookTilt = T.MathUtils.clamp(lookTilt + dy * 0.003, -0.5, 0.75);
      return;
    }
    orbit -= dx * 0.006;
    tilt = T.MathUtils.clamp(tilt + dy * 0.0035, 0.035, 0.9);
  }
  return {
    scene: bay.scene,
    start,
    stop,
    update,
    camera,
    action,
    label,
    tie,
    post,
    get order() {
      return order;
    },
    pan,
    view,
    snap: () => photo("motorferry"),
    get watching() {
      return watching;
    },
    captureDolphin(camera) {
      if (!watching || !armed || !pod.framed(camera)) return false;
      armed = false;
      refresh();
      return true;
    },
    get overview() {
      return overview;
    },
    get riding() {
      return trip && ridingStages.includes(trip.s.stage);
    },
    get state() {
      return trip.s;
    },
    read: () => ({
      ...trip.s,
      overview,
      mail: order
        ? {
            id: order.id,
            phase: order.phase,
            route: order.route,
            seal: order.seal,
          }
        : null,
      watching,
      armed,
      surfaced: pod.high,
      bike: motor.g.getWorldPosition(offset).toArray(),
      unseat,
    }),
  };
}
