import * as T from "three";
import { makeCoastalBay } from "./whale-bay.js";
import { bake, box, lathe, oval, piece, ring } from "./craft.js";
import { sailStyles, makeDinghy } from "./dinghy.js";
import { sailCourses, newSailingCourse, markNames } from "./sailing-course.js";
import {
  sailMap,
  savePassage,
  readPassage,
  showPassage,
} from "./sail-chart.js";
function clubMark(i) {
  const g = new T.Group(),
    shade = [0xc97856, 0x619ba0, 0xd8b361][i];
  lathe(
    g,
    shade,
    0,
    -0.14,
    0,
    [
      [0.2, 0],
      [0.39, 0.17],
      [0.31, 0.41],
      [0.16, 0.55],
      [0.12, 0.59],
    ],
    20,
  );
  lathe(
    g,
    0xfae8c7,
    0,
    0.17,
    0,
    [
      [0.34, 0],
      [0.31, 0.09],
    ],
    20,
  );
  box(g, 0x795d45, 0, 0.88, 0, 0.049, 1.21, 0.049);
  const sign = new T.Shape();
  sign.moveTo(0, 0);
  sign.lineTo(0.59, -0.12);
  sign.lineTo(0, -0.31);
  sign.closePath();
  const banner = piece(g, new T.ShapeGeometry(sign), shade, 0, 1.5, 0);
  banner.material = banner.material.clone();
  banner.material.side = T.DoubleSide;
  lathe(
    g,
    0xcda857,
    0,
    0.65,
    0,
    [
      [0.13, 0],
      [0.1, 0.04],
      [0.085, 0.15],
      [0.036, 0.19],
    ],
    14,
  );
  oval(g, 0xb98942, 0, 0.63, 0, 0.034, 0.04, 0.034);
  return bake(g);
}
function flotationVest() {
  const g = new T.Group(),
    cloth = 0xe39549;
  for (const side of [-1, 1]) {
    oval(g, cloth, side * 0.238, 0.04, 0.34, 0.241, 0.52, 0.24);
    oval(g, cloth, side * 0.35, 0.39, 0.0, 0.14, 0.16, 0.52);
    box(g, 0xffdda7, side * 0.24, 0.24, 0.56, 0.27, 0.13, 0.035);
    box(g, 0x485d53, side * 0.24, -0.12, 0.557, 0.41, 0.09, 0.035);
  }
  oval(g, cloth, 0, 0.04, -0.34, 0.48, 0.47, 0.2);
  box(g, 0xb59861, 0, -0.12, 0.57, 0.114, 0.086, 0.041);
  return bake(g);
}
function otter() {
  const g = new T.Group(),
    brown = 0x91644a,
    cream = 0xe2c39a;
  oval(g, brown, 0, 0.29, 0, 0.201, 0.31, 0.17);
  oval(g, brown, 0, 0.66, 0, 0.248, 0.231, 0.22);
  for (const side of [-1, 1]) {
    oval(g, brown, side * 0.2, 0.8, 0, 0.071, 0.07, 0.043);
    oval(g, cream, side * 0.08, 0.593, 0.192, 0.102, 0.078, 0.053);
    oval(g, 0x312e2a, side * 0.092, 0.69, 0.195, 0.028, 0.035, 0.022);
    oval(g, 0xffeed3, side * 0.095, 0.7, 0.214, 0.009, 0.009, 0.006);
    oval(g, 0xd4874c, side * 0.097, 0.34, 0.12, 0.094, 0.209, 0.078);
    oval(g, brown, side * 0.18, 0.31, 0.15, 0.077, 0.094, 0.12);
  }
  oval(g, 0x493a32, 0, 0.64, 0.247, 0.048, 0.035, 0.026);
  box(g, 0x486258, 0, 0.31, 0.195, 0.3, 0.039, 0.034);
  return bake(g);
}
export function makeSailingClub(
  avatar,
  {
    backdrop,
    readSky,
    hint,
    refresh,
    stamp,
    photo,
    tone,
    cutCamera,
    showPanel,
  },
) {
  const bay = makeCoastalBay(backdrop, readSky),
    boat = makeDinghy(),
    chart = sailMap();
  bay.scene.add(boat.root);
  const jacket = flotationVest();
  const mate = otter();
  mate.position.set(-0.22, 0.405, 0.58);
  mate.rotation.y = Math.PI - 0.13;
  boat.rolling.add(mate);
  const marks = [0, 1, 2].map((i) => {
    const m = clubMark(i);
    bay.scene.add(m);
    return m;
  });
  const halo = ring(bay.scene, 0xf2cf77, 0, 0.13, 0, 1.2, 0.038, true);
  const pole = new T.Plane(new T.Vector3(0, 1, 0), 0),
    point = new T.Vector3();
  let route = 0,
    sim,
    style = 0,
    deck = false,
    helmSide = 1,
    t = 0,
    prior,
    headingTo = null,
    lastSaid = "",
    passages = sailCourses.map((_, i) => readPassage(i));
  function select(i) {
    route = i;
    sim = newSailingCourse(i);
    headingTo = null;
    t = 0;
    deck = false;
    lastSaid = "";
    marks.forEach((m, j) => {
      m.position.set(sim.route.marks[j][0], 0, sim.route.marks[j][1]);
    });
    boat.pose(sim.s, t, 1);
    cutCamera();
    chart.root.hidden = true;
    hint("选好帆就出发，去海上找三只铃");
    refresh();
  }
  function setStyle(i) {
    style = i;
    boat.style(i);
    refresh();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      s: avatar.scale.clone(),
      visible: avatar.visible,
    };
    avatar.userData.fitFlotationVest?.(jacket);
    boat.rolling.add(avatar);
    avatar.position.set(0.11, 0.46, -0.91);
    avatar.rotation.set(0, 0, 0);
    avatar.scale.multiplyScalar(0.78);
    avatar.userData.sit?.(true);
    document.body.append(chart.root);
    select(route);
  }
  function stop() {
    chart.root.remove();
    jacket.removeFromParent();
    if (!prior) return;
    prior.parent.add(avatar);
    avatar.position.copy(prior.p);
    avatar.quaternion.copy(prior.q);
    avatar.scale.copy(prior.s);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
  }
  function main() {
    if (sim.s.stage === "arrived") {
      select(route);
      return;
    }
    if (sim.s.stage === "dock") {
      sim.startTrip();
      chart.update(t, sim.s, route, true);
      chart.root.hidden = false;
      tone(698, 0, 0.32);
      hint("水獭先领航 · 自己转舵就能接手");
    } else {
      sim.s.guided = !sim.s.guided;
      headingTo = null;
      if (sim.s.guided) sim.s.autoSheet = true;
      hint(sim.s.guided ? "水獭领航，向下一只铃出发" : "现在由你掌舵");
    }
    refresh();
  }
  function changeSheet(by) {
    if (sim.s.stage !== "sailing") return;
    sim.s.autoSheet = false;
    sim.s.sheet = T.MathUtils.clamp(sim.s.sheet + by * 0.24, 0.05, 0.99);
    refresh();
  }
  function autoSheet() {
    sim.s.autoSheet = !sim.s.autoSheet;
    refresh();
  }
  function flip() {
    deck = !deck;
    if (deck) helmSide = Math.sin(sim.s.relative) >= 0 ? 1 : -1;
    cutCamera();
    refresh();
  }
  function pick(ray) {
    if (sim.s.stage !== "sailing" || !ray.ray.intersectPlane(pole, point))
      return;
    const s = sim.s,
      dx = point.x - s.x,
      dz = point.z - s.z;
    if (Math.hypot(dx, dz) < 1.2) return;
    s.guided = false;
    headingTo = Math.atan2(dx, dz);
    hint("朝点中的水面转舵");
    refresh();
  }
  function update(dt, time, input) {
    t += dt;
    const s = sim.s,
      leg = s.leg,
      k = readSky(),
      manual = input?.x ?? 0,
      wasGuided = s.guided;
    if (manual) headingTo = null;
    sim.step(
      dt,
      t,
      k === "dawn" ? 4.6 : k === "rain" ? 6.8 : 5.9,
      manual,
      headingTo,
    );
    if (wasGuided && !s.guided) refresh();
    if (s.leg !== leg) {
      tone(587 + s.leg * 87, 0, 0.31);
      if (s.stage === "arrived") {
        passages[route] = savePassage(route, s);
        stamp("sailboat");
        deck = false;
        cutCamera();
        chart.root.hidden = true;
        hint("回港啦，看看自己驶过的航线");
      } else hint(markNames[leg] + "响了 · 下一站" + markNames[s.leg]);
      refresh();
    }
    if (s.stage === "sailing" && !s.guided) {
      const off = !!(
        s.x <= -49.96 ||
        s.x >= 38.96 ||
        s.z <= -38.96 ||
        s.z >= 35.46
      );
      const warn = off
        ? "到了练习湾边缘，转一下舵"
        : s.pressure < 0.055 && s.speed < 1.7
          ? "正对来风，向左或向右转舵"
          : "";
      if (warn !== lastSaid) {
        lastSaid = warn;
        if (warn) hint(warn);
      }
    }
    boat.pose(s, t, dt);
    const target = sim.route.marks[Math.min(s.leg, 3)];
    halo.visible = s.stage === "sailing";
    halo.position.set(target[0], 0.17 + 0.026 * Math.sin(t), target[1]);
    halo.scale.setScalar(1.1 + 0.075 * Math.sin(t * 2.8));
    marks.forEach((m, i) => {
      m.position.y = 0.048 * Math.sin(t * 1.3 + i);
      m.rotation.z = 0.035 * Math.sin(t * 1.45 + i);
    });
    avatar.userData.update(time, 0, true);
    bay.frame(time, boat.root.position);
    if (s.stage === "sailing") chart.update(t, s, route);
  }
  function camera(pos, aim, aspect) {
    const s = sim.s;
    if (deck) {
      const dx = Math.sin(s.heading),
        dz = Math.cos(s.heading);
      pos.set(
        s.x + helmSide * 0.76 * dz - 0.92 * dx,
        boat.root.position.y + 1.55,
        s.z - helmSide * 0.76 * dx - 0.92 * dz,
      );
      aim.set(
        pos.x + dx * 8 + helmSide * 0.86 * dz,
        1.25,
        pos.z + dz * 8 - helmSide * 0.86 * dx,
      );
      return;
    }
    const a = s.heading + 2.35,
      d = 6.9 * Math.max(1, 0.94 / aspect);
    pos.set(s.x + Math.sin(a) * d, 2.7 + d * 0.12, s.z + Math.cos(a) * d);
    aim.set(s.x, 1.78, s.z);
  }
  return {
    scene: bay.scene,
    start,
    stop,
    main,
    update,
    camera,
    select,
    setStyle,
    flip,
    swapSide() {
      helmSide *= -1;
      cutCamera();
    },
    autoSheet,
    changeSheet,
    pick,
    get stage() {
      return sim.s.stage;
    },
    get guided() {
      return sim.s.guided;
    },
    get automatic() {
      return sim.s.autoSheet;
    },
    get deck() {
      return deck;
    },
    get style() {
      return style;
    },
    get route() {
      return route;
    },
    get speed() {
      return sim.s.speed;
    },
    get canLog() {
      return !!passages[route];
    },
    snap() {
      if (sim.s.stage === "arrived") photo("sailboat");
    },
    log() {
      if (passages[route]) showPassage(passages[route], showPanel);
    },
    routes: sailCourses.map((c) => c.name),
    styles: sailStyles.map((s) => s[0]),
    read() {
      const s = sim.s;
      return {
        stage: s.stage,
        route,
        style,
        deck,
        guided: s.guided,
        sheet: s.sheet,
        autoSheet: s.autoSheet,
        heading: s.heading,
        wind: s.wind,
        tacks: s.tacks,
        leg: s.leg,
        speed: s.speed,
        pressure: s.pressure,
        at: [s.x, s.z],
        sailed: s.sailed,
        track: s.track.length,
        canLog: !!passages[route],
      };
    },
  };
}
