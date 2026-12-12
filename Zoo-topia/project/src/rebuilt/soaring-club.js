import * as T from "three";
import { makeHeroRabbit } from "../hero-rabbit.js";
import { soaringLandscape } from "./soaring-landscape.js";
import { makeSailplane } from "./sailplane-model.js";
import { soaringPilot, valleyY, fields, currents } from "./soaring-valley.js";
import { soaringCard, climbDisplay } from "./soaring-card.js";
const key = "zoo-topia.sailplane-log.v1";
function log() {
  try {
    const r = JSON.parse(localStorage.getItem(key));
    return Array.isArray(r?.points) &&
      r.points.length <= 3200 &&
      r.points.every(
        (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite),
      ) &&
      Number.isFinite(r.meters) &&
      Number.isFinite(r.maxHeight) &&
      Number.isInteger(r.landed)
      ? r
      : null;
  } catch {
    return null;
  }
}
export function makeSoaringClub({
  avatar,
  backdrop,
  readSky,
  hint,
  tone,
  refresh,
  stamp,
  photo,
  showPanel,
  closePanel,
}) {
  const valley = soaringLandscape(backdrop),
    plane = makeSailplane(),
    teacher = makeHeroRabbit({ adult: true, character: "mother" }),
    v = new T.Vector3();
  teacher.userData.sit?.(true);
  teacher.scale.setScalar(0.32);
  teacher.position.set(0, 0.249, -0.062);
  plane.root.add(teacher);
  valley.scene.add(plane.root);
  let sim,
    original,
    dial,
    bridge = false,
    bearing = 0.53,
    tilt = 0.12,
    points = [],
    lastSample = -1,
    lastBeep = -9,
    lastHint = -9,
    token = "",
    saved = null,
    voiced = 0;
  function say(text) {
    if (token !== text) {
      token = text;
      hint(text);
    }
  }
  function reset() {
    sim = soaringPilot();
    points = [];
    lastSample = -1;
    lastBeep = lastHint = -9;
    token = "";
    voiced = 0;
    bridge = false;
    bearing = 0.53;
    tilt = 0.12;
    avatar.visible = true;
    update(0, 0, {});
    say("拉起云雀号，松绳后顺着上升风滑翔");
    refresh();
  }
  function start() {
    original = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      sc: avatar.scale.clone(),
      vis: avatar.visible,
    };
    plane.root.add(avatar);
    avatar.scale.setScalar(0.39);
    avatar.position.set(0, 0.24, 0.4);
    avatar.rotation.set(0, 0, 0);
    avatar.userData.sit?.(true);
    saved = log();
    dial = climbDisplay();
    reset();
  }
  function stop() {
    dial?.remove();
    dial = null;
    if (!original) return;
    original.parent.add(avatar);
    avatar.position.copy(original.p);
    avatar.quaternion.copy(original.q);
    avatar.scale.copy(original.sc);
    avatar.visible = original.vis;
    avatar.userData.sit?.(false);
    original = null;
  }
  function main() {
    const s = sim.s;
    if (s.stage === "parked") {
      sim.winch();
      say("牵引绳收紧，云雀号开始滑跑");
      tone(294, 0, 0.14);
    } else if (s.stage === "tow") {
      if (sim.release()) say("已松绳 · 可以自己驾驶");
      else say("等机轮离地，再松开牵引绳");
    } else if (s.stage === "rest") {
      reset();
      return;
    } else if (s.stage === "flight") {
      if (s.target !== null || s.land !== null) {
        sim.free();
        say("操纵杆交给你了");
      } else chart();
    }
    refresh();
  }
  function view() {
    bridge = !bridge;
    bearing = bridge ? 0 : 0.53;
    tilt = bridge ? 0 : 0.12;
    avatar.visible = !bridge;
    refresh();
  }
  function pan(dx, dy) {
    bearing -= dx * 0.0042;
    tilt = T.MathUtils.clamp(
      tilt + dy * 0.0024,
      bridge ? -0.41 : -0.18,
      bridge ? 0.39 : 0.65,
    );
  }
  function brake() {
    sim.setBrake();
    if (sim.s.stage === "flight") {
      say(sim.s.spoilers ? "翼面减速板升起" : "翼面减速板收回");
      refresh();
    }
  }
  function guide(i) {
    if (sim.thermal(i)) {
      closePanel();
      say("飞向" + currents[i].name + "，跟着气流绕圈");
      refresh();
    }
  }
  function field(i) {
    if (sim.land(i)) {
      closePanel();
      say("准备在" + fields[i].name + "降落");
      refresh();
    }
  }
  function record() {
    const s = sim.s;
    return {
      points: points.map((p) => [...p]),
      meters: +s.meters.toFixed(1),
      maxHeight: +s.maxHeight.toFixed(2),
      landed: s.landed,
      marks: [...s.marks],
    };
  }
  function chart() {
    const s = sim.s,
      r = s.stage === "parked" && saved ? saved : record();
    showPanel(
      "云雀号滑翔图",
      '<div class="flight-chart"><canvas aria-label="滑翔航迹和离地高度曲线"></canvas><div class="flight-chart-stops"></div><div class="track-actions"><button data-soar-shot>拍滑翔明信片</button><a class="save-art" download="云雀号滑翔图.png">保存滑翔图</a></div></div>',
    );
    const root = document.querySelector(".flight-chart"),
      c = root.querySelector("canvas"),
      actions = root.querySelector(".flight-chart-stops");
    soaringCard(c, r, s.stage === "parked" && saved ? null : s);
    const button = (name, action) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.disabled = s.stage !== "flight";
      b.onclick = action;
      actions.append(b);
    };
    currents.forEach((q, i) => button("去" + q.name + "盘旋", () => guide(i)));
    fields.forEach((q, i) => button("降落在" + q.name, () => field(i)));
    root.querySelector("a").href = c.toDataURL("image/png");
    root.querySelector("[data-soar-shot]").onclick = () => {
      closePanel();
      photo("sailplane");
    };
  }
  function update(dt, t, axes) {
    let event = sim.step(dt, axes, readSky());
    const s = sim.s,
      agl = s.y - valleyY(s.x, s.z);
    plane.root.position.set(s.x, s.y, s.z);
    plane.root.rotation.set(-s.gamma, s.h, s.bank, "YXZ");
    plane.root.updateWorldMatrix(true);
    plane.update(s);
    valley.update(s, readSky());
    dial.draw(s, agl);
    teacher.userData.update?.(s.time, 0, true);
    avatar.userData.update?.(s.time, 0, true);
    if (
      s.stage !== "parked" &&
      s.stage !== "rest" &&
      s.time - lastSample > 0.29
    ) {
      points.push([+s.x.toFixed(2), +s.z.toFixed(2), +agl.toFixed(2)]);
      lastSample = s.time;
      if (points.length > 3000) points = points.filter((_, i) => i % 2 === 0);
    }
    if (event === "release") {
      say("牵引绳已脱开，可以去找上升风");
      refresh();
    }
    if (event === "lift") {
      say("记下了" + currents[s.marks.at(-1)].name + "的一圈盘旋");
      tone(659, 0, 0.19);
      tone(784, 0.16, 0.22);
      lastHint = s.time;
      refresh();
    }
    if (event === "touchdown") {
      say("机轮着地 · " + (fields[s.landed]?.name ?? "山谷草地"));
      refresh();
    }
    if (event === "rest") {
      points.push([+s.x.toFixed(2), +s.z.toFixed(2), +0.17]);
      saved = record();
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {}
      if (s.marks.length && s.landed >= 0) stamp("sailplane");
      say("滑翔机停稳啦，可以取飞行记录了");
      refresh();
    }
    const status = s.stage + "/" + s.target + "/" + s.land + "/" + s.phase;
    if (status !== voiced) {
      voiced = status;
      refresh();
    }
    if (s.stage === "flight" && s.time - lastHint > 2.3) {
      lastHint = s.time;
      say(
        s.land !== null
          ? s.phase === "hold"
            ? "盘旋减低高度"
            : s.phase === "final"
              ? "对正草坪，准备接地"
              : "飞向" + fields[s.land].name
          : s.target !== null
            ? s.marks.includes(s.target)
              ? "上升风托着机翼 · 可以选草坪降落"
              : "在" +
                currents[s.target].name +
                "盘旋 · " +
                Math.min(
                  100,
                  Math.round(
                    (Math.abs(s.laps[s.target]) * 100) / (Math.PI * 2),
                  ),
                ) +
                "%"
            : "自己掌杆 · 离地 " + Math.round(agl) + " 米",
      );
    }
    if (
      s.stage === "flight" &&
      s.climb > 0.42 &&
      s.time - lastBeep > Math.max(0.56, 1.45 - s.climb * 0.28)
    ) {
      lastBeep = s.time;
      tone(410 + Math.min(3, s.climb) * 62, 0, 0.07);
    }
  }
  function camera(pos, aim, aspect) {
    const s = sim.s;
    if (bridge) {
      plane.root.localToWorld(
        pos.set(0, 0.63, 0.4 - Math.max(0, 1 / aspect - 1.2) * 0.34),
      );
      const a = s.h + bearing;
      aim
        .copy(pos)
        .add(
          v.set(
            6 * Math.sin(a),
            -0.73 + 6 * Math.sin(s.gamma + tilt),
            6 * Math.cos(a),
          ),
        );
    } else {
      const wide = Math.max(1.17, 1.5 / aspect),
        a = s.h + bearing + Math.PI,
        d = (s.stage === "parked" || s.stage === "rest" ? 6.1 : 7.5) * wide;
      aim.set(s.x, s.y + 0.35, s.z);
      pos
        .copy(aim)
        .add(
          v.set(
            Math.sin(a) * d,
            (s.stage === "parked" || s.stage === "rest" ? 2.05 : 2.35) * wide +
              d * tilt,
            Math.cos(a) * d,
          ),
        );
      pos.y = Math.max(pos.y, valleyY(pos.x, pos.z) + 0.72);
    }
  }
  return {
    scene: valley.scene,
    start,
    stop,
    main,
    view,
    pan,
    brake,
    guide,
    field,
    chart,
    update,
    camera,
    key(k) {
      if (k === "e" || k === " ") main();
      if (k === "b") brake();
    },
    get bridge() {
      return bridge;
    },
    get stage() {
      return sim.s.stage;
    },
    get guided() {
      return sim.s.target !== null || sim.s.land !== null;
    },
    get windSound() {
      return (
        Math.min(1, sim.s.v / 11 + sim.s.brake * 0.18) * Math.min(1, sim.s.v)
      );
    },
    get spoilers() {
      return sim.s.spoilers;
    },
    read() {
      return {
        ...sim.s,
        agl: sim.s.y - valleyY(sim.s.x, sim.s.z),
        bridge,
        saved: !!saved,
        last: saved
          ? {
              landed: saved.landed,
              marks: saved.marks,
              points: saved.points.length,
              meters: saved.meters,
            }
          : null,
      };
    },
  };
}
