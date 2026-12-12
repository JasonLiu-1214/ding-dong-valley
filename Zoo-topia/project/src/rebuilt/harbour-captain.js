import * as T from "three";
import { makeCoastalBay } from "./whale-bay.js";
import { makePromenadeLiner } from "./promenade-liner.js";
import { makeShipWake } from "./ship-wake.js";
import { makeDeckBirds } from "./promenade-seabirds.js";
import { floatingPiers } from "./floating-piers.js";
import { newHarbourPilot, piers, engineNames } from "./harbour-pilot.js";
import { berthingDisplay } from "./berthing-display.js";
import { harbourChart } from "./harbour-chart.js";
import { upperFloor, lowerFloor } from "./promenade-walk.js";
const logKey = "zoo-topia.harbour-pilot.v1";
function stored() {
  try {
    return JSON.parse(localStorage.getItem(logKey)) || {};
  } catch {
    return {};
  }
}
export function makeHarbourCaptain({
  avatar,
  backdrop,
  readSky,
  refresh,
  hint,
  tone,
  stamp,
  photo,
  showPanel,
  closePanel,
}) {
  const bay = makeCoastalBay(backdrop, readSky),
    ship = makePromenadeLiner(true),
    harbour = floatingPiers(bay.scene),
    wake = makeShipWake(),
    birds = makeDeckBirds(10),
    work = new T.Vector3();
  bay.scene.add(ship.root, wake, birds.group);
  wake.scale.set(4.3, 1, 3.88);
  let sim,
    instrument,
    original,
    bridge = false,
    orbit = 0.36,
    tilt = 0.0,
    transfer = 0,
    rider,
    nextRider,
    headingHint = "",
    lastReport = -10,
    track = [],
    record = null,
    from = 0,
    receipt = null,
    dest = 1,
    saved = new Set(),
    lastPoint = -1,
    ready = false,
    flash = 0;
  function resetPeople() {
    for (const d of harbour.docks)
      d.people.forEach((guest, k) => {
        d.root.add(guest);
        guest.scale.setScalar(1);
        guest.position.set(4.38 + 0.27 * k, 1.103, -1.1 + k * 0.91);
        guest.rotation.set(0, -Math.PI / 2, 0);
        guest.visible = true;
      });
  }
  function start() {
    sim = newHarbourPilot();
    instrument = berthingDisplay();
    instrument.paint(sim.s, sim.ready(), false);
    bridge = false;
    orbit = 0.36;
    tilt = 0;
    from = 0;
    transfer = 0;
    nextRider = null;
    track = [];
    receipt = null;
    const book = stored();
    saved = new Set(
      Array.isArray(book.visits)
        ? book.visits.filter((i) => i === 1 || i === 2)
        : [],
    );
    record =
      Array.isArray(book.last?.points) &&
      piers[book.last.from] &&
      piers[book.last.to]
        ? book.last
        : null;
    dest = [1, 2].find((i) => !saved.has(i)) ?? 1;
    lastPoint = -1;
    lastReport = -10;
    headingHint = "";
    flash = 0;
    ready = false;
    original = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      scale: avatar.scale.clone(),
      visible: avatar.visible,
    };
    ship.root.add(avatar);
    avatar.position.set(0.13, upperFloor, -0.66);
    avatar.rotation.set(0, 0, 0);
    avatar.userData.sit?.(false);
    resetPeople();
    rider = harbour.docks[0].people[0];
    ship.root.add(rider);
    rider.position.set(1.92, lowerFloor, 1.04);
    rider.rotation.y = 0;
    place(0);
    hint("从贝壳湾母港出发，选一座浮码头");
    refresh();
  }
  function stop() {
    if (!original) return;
    instrument?.remove();
    instrument = null;
    original.parent.add(avatar);
    avatar.position.copy(original.p);
    avatar.quaternion.copy(original.q);
    avatar.scale.copy(original.scale);
    avatar.visible = original.visible;
    original = null;
    resetPeople();
  }
  function status(text) {
    if (text === headingHint) return;
    headingHint = text;
    hint(text);
  }
  function leaveTo(i) {
    if (transfer > 0) {
      hint("乘客还在舷梯上，等一小会儿");
      return;
    }
    if (!sim.start(i)) return;
    closePanel();
    dest = i;
    from = sim.s.at;
    track = [[sim.s.x, sim.s.z]];
    receipt = null;
    lastPoint = sim.s.time;
    tone(196, 0, 0.28);
    status("收起舷梯和缆绳，准备去" + piers[i].name);
    refresh();
  }
  function main() {
    if (sim.s.stage === "moored") {
      leaveTo(dest);
      return;
    }
    if (sim.s.stage !== "sailing") return;
    if (sim.canTie()) {
      const q = sim.ready();
      receipt = {
        gap: Math.max(0, q.gap),
        speed: Math.hypot(sim.s.speed, sim.s.side),
      };
      sim.tie();
      status("把缆绳套好，慢慢收紧");
      refresh();
    } else {
      const q = sim.ready(),
        b = piers[sim.s.target];
      status(
        Math.hypot(sim.s.x - b.x, sim.s.z - b.z) > 16
          ? "先去" + b.name
          : Math.abs(q.angle) > 0.13
            ? "转一转舵，让船身平行于黄线"
            : Math.abs(sim.s.speed) > 0.48
              ? "把车钟拨到停车，等船慢下来"
              : "用侧推靠近岸边黄线",
      );
    }
  }
  function selectEngine() {
    sim.engine((sim.s.order + 1) % 4);
    status("车钟 · " + engineNames[sim.s.order]);
    refresh();
  }
  function assist() {
    sim.guide(!sim.s.guided);
    status(sim.s.guided ? "领航员正在带你靠岸" : "舵轮交给你了");
    refresh();
  }
  function nudge(k) {
    sim.nudge(k);
    hint(k < 0 ? "向左侧推" : "向右侧推");
    refresh();
  }
  function view() {
    bridge = !bridge;
    orbit = bridge ? 0 : 0.36;
    tilt = 0;
    avatar.visible = !bridge;
    status(bridge ? "驾驶台 · 看舵轮和码头黄线" : "甲板外侧 · 可以拖动看全船");
    refresh();
  }
  function horn() {
    flash = 1;
    tone(174.61, 0, 0.54);
    tone(261.63, 0.06, 0.6);
    status("呜——云汐号向码头问好");
  }
  function saveVoyage() {
    const s = sim.s;
    if (s.at > 0) saved.add(s.at);
    record = {
      from,
      to: s.at,
      points: track.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]),
      tie: receipt,
    };
    try {
      const previous = stored();
      for (const i of Array.isArray(previous.visits) ? previous.visits : [])
        if (i === 1 || i === 2) saved.add(i);
      localStorage.setItem(
        logKey,
        JSON.stringify({ visits: [...saved], last: record }),
      );
    } catch {}
    if (saved.size === 2) stamp("harbourpilot");
  }
  function transferStart() {
    const d = harbour.docks[sim.s.at];
    nextRider = harbour.docks
      .flatMap((dock) => dock.people)
      .find((g) => g !== rider && g.parent === d.root);
    if (!nextRider) return;
    d.root.attach(rider);
    transfer = 4.4;
    dest =
      [1, 2].find((i) => i !== sim.s.at && !saved.has(i)) ??
      (sim.s.at === 0 ? 1 : 0);
    status("舷梯搭好了，乘客正在上下船");
    refresh();
  }
  function cross(guest, f, reverse) {
    let t = Math.max(0, Math.min(1, f));
    if (reverse) t = 1 - t;
    const x = 1.95 + 2.93 * t,
      walk = Math.sin(Math.PI * t),
      z = t < 0.3 ? 1.04 * (1 - t / 0.3) : t > 0.59 ? (t - 0.59) * 3.25 : 0;
    const y = T.MathUtils.lerp(
      lowerFloor,
      1.103,
      T.MathUtils.clamp((x - 2.54) / 1.15, 0, 1),
    );
    guest.position.set(x, y + 0.039 * Math.abs(Math.sin(t * 32)) * walk, z);
    guest.rotation.set(
      0,
      reverse ? -Math.PI / 2 : Math.PI / 2,
      0.045 * Math.sin(t * 33) * walk,
    );
  }
  function boardGuests(dt) {
    if (transfer <= 0 || !nextRider) return;
    transfer = Math.max(0, transfer - dt);
    const elapsed = 4.4 - transfer;
    cross(rider, elapsed / 1.95, false);
    cross(nextRider, (elapsed - 2.05) / 2.2, true);
    if (!transfer) {
      rider = nextRider;
      nextRider = null;
      ship.root.attach(rider);
      rider.position.set(1.92, lowerFloor, 1.04);
      rider.rotation.set(0, 0, 0);
      status("乘客坐好了 · 可以再出发");
      refresh();
    }
  }
  function chart() {
    const s = sim.s,
      complete = s.stage === "moored" && record,
      points = complete ? record.points : track,
      origin = complete ? record.from : from,
      target = complete ? record.to : s.target;
    showPanel(
      "云汐号靠泊航图",
      '<div class="flight-chart"><canvas aria-label="当前游轮和实际航迹"></canvas><div class="flight-chart-stops"></div><div class="track-actions"><button data-port-photo>拍靠泊纪念照</button><a class="save-art" data-port-print download="云汐号靠泊航图.png">保存航图</a></div></div>',
    );
    const root = document.querySelector(".flight-chart"),
      c = root.querySelector("canvas");
    harbourChart(
      c,
      points,
      complete ? null : s,
      origin,
      target,
      complete ? record.tie : null,
    );
    for (const [i, b] of piers.entries())
      if (i !== s.at) {
        const btn = document.createElement("button");
        btn.textContent = "开往" + b.name;
        btn.disabled = s.stage !== "moored" || transfer > 0;
        btn.onclick = () => leaveTo(i);
        root.querySelector(".flight-chart-stops").append(btn);
      }
    const snap = root.querySelector("[data-port-photo]");
    snap.disabled = s.stage !== "moored";
    snap.onclick = () => {
      closePanel();
      photo("harbourpilot");
    };
    root.querySelector("a").href = c.toDataURL("image/png");
  }
  function place(dt) {
    const s = sim.s;
    ship.root.position.set(s.x, 0.037 * Math.sin(s.time * 0.85), s.z);
    ship.root.rotation.set(
      0.002 * Math.sin(s.time),
      s.h,
      -0.014 * s.turn * s.speed,
      "YXZ",
    );
    ship.root.updateWorldMatrix(true);
    ship.helm.update(s);
    ship.ramp.rotation.z = 1.4 - 1.68 * s.gangway;
    ship.flag.wave(s.time);
    ship.flag.root.position.y = lowerFloor + 3.3;
    wake.position.copy(ship.root.position);
    wake.position.y = 0.06;
    wake.rotation.y = s.h;
    wake.visible = s.speed > 0.19;
    wake.material.opacity = Math.min(0.66, Math.max(0, s.speed / 5.2));
    harbour.update(ship.root, s);
    birds.update(s.time, ship.root);
    avatar.visible = !bridge;
    avatar.userData.update?.(s.time, 0, false);
    ship.bell.rotation.x = 0.16 * flash * Math.sin(s.time * 11);
    flash = Math.max(0, flash - dt);
    bay.frame(s.time, ship.root.position, 0);
  }
  function update(dt, _, axes = {}) {
    const s = sim.s,
      wasGuided = s.guided,
      wasOrder = s.order;
    const event = sim.step(dt, axes);
    place(dt);
    boardGuests(dt);
    if (s.stage === "sailing" && s.time - lastPoint > 0.35) {
      track.push([s.x, s.z]);
      lastPoint = s.time;
      if (track.length > 3200) track = track.filter((_, i) => i % 2 === 0);
    }
    if (event === "castoff") {
      status("领航员带你离港 · 转舵就能接管");
      refresh();
    }
    if (event === "alongside") {
      status("船身已摆平，可以系缆");
      refresh();
    }
    if (event === "moored") {
      track.push([s.x, s.z]);
      saveVoyage();
      transferStart();
    }
    const can = sim.canTie();
    instrument.paint(s, sim.ready(), can);
    if (ready !== can || wasGuided !== s.guided || wasOrder !== s.order) {
      ready = can;
      refresh();
    }
    if (s.stage === "sailing" && s.time - lastReport > 2.4) {
      lastReport = s.time;
      const b = piers[s.target],
        dist = Math.round(Math.hypot(s.x - b.x, s.z - b.z));
      status(
        can
          ? "船身已摆平，可以系缆"
          : s.bumper > 0.2
            ? "护舷碰到了 · 慢倒或侧推离开"
            : (s.guided ? "领航 · " : "掌舵 · ") + b.name + "　" + dist + " 米",
      );
    }
  }
  function camera(pos, aim, aspect) {
    const s = sim.s,
      w = Math.max(1.11, 1.01 / aspect);
    if (bridge) {
      ship.root.localToWorld(
        pos.set(
          0.31,
          upperFloor + 1.48,
          -1.02 - Math.max(0, 1 / aspect - 0.74) * 0.72,
        ),
      );
      aim
        .copy(pos)
        .add(
          work.set(
            Math.sin(s.h + orbit) * 6,
            -1.52 + tilt * 4,
            Math.cos(s.h + orbit) * 6,
          ),
        );
    } else {
      const bearing = s.h + orbit - 0.96,
        dist = 15.7 * w;
      aim.set(s.x + 0.65 * Math.cos(s.h), 1.65, s.z - 0.65 * Math.sin(s.h));
      pos
        .copy(aim)
        .add(
          work.set(
            Math.sin(bearing) * dist,
            8.75 * w + tilt * 5,
            Math.cos(bearing) * dist,
          ),
        );
    }
  }
  function pan(dx, dy) {
    orbit -= dx * 0.005;
    tilt = T.MathUtils.clamp(tilt + dy * 0.003, -0.46, 0.68);
  }
  function pick(ray) {
    if (ray.intersectObject(ship.helm.root, true).length) {
      if (!bridge) view();
      else horn();
    }
  }
  function key(k) {
    if (k === " " || k === "e") main();
    if (k === "h") horn();
  }
  return {
    scene: bay.scene,
    start,
    stop,
    update,
    camera,
    view,
    main,
    assist,
    selectEngine,
    nudge,
    pan,
    pick,
    key,
    horn,
    chart,
    get bridge() {
      return bridge;
    },
    get transferring() {
      return transfer > 0;
    },
    get stage() {
      return sim.s.stage;
    },
    get destination() {
      return piers[dest].name;
    },
    get speed() {
      return Math.hypot(sim.s.speed, sim.s.side);
    },
    get canTie() {
      return ready;
    },
    get guided() {
      return sim.s.guided;
    },
    get gear() {
      return engineNames[sim.s.order];
    },
    read() {
      return {
        ...sim.s,
        bridge,
        ready,
        transfer,
        record,
        visits: [...saved],
        guestOnboard: rider.parent === ship.root,
        fit: sim.ready(),
        contact: sim.overlaps(),
      };
    },
  };
}
