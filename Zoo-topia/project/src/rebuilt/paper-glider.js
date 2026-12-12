import * as T from "three";
import { foldedPaper, makePaperAirfield } from "./paper-airfield.js";
import {
  findThrow,
  folds,
  ground,
  pads,
  predict,
  stepFlight,
  stepTime,
  throwPlane,
  winds,
} from "./paper-flight.js";
const key = "zoo-topia.paper-flight.v1";
const clamp = T.MathUtils.clamp;
function load() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(key));
  } catch {}
  return {
    type: [0, 1, 2].includes(data?.type) ? data.type : 0,
    visited: new Set(
      Array.isArray(data?.visited)
        ? data.visited.filter((i) => [0, 1, 2].includes(i))
        : [],
    ),
    best: folds.map((_, i) =>
      Number.isFinite(data?.best?.[i]) ? clamp(data.best[i], 0, 90) : 0,
    ),
  };
}
const distance = (p) => Math.hypot(p.x, p.z);
export function makePaperGlider({
  backdrop,
  hint,
  refresh,
  stamp,
  tone,
  photo,
}) {
  const field = makePaperAirfield(backdrop),
    { scene } = field,
    save = load();
  const planes = folds.map((_, i) => foldedPaper(i));
  scene.add(...planes);
  const marker = new T.Object3D();
  const guide = new T.InstancedMesh(
    new T.SphereGeometry(0.043, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffe8ac }),
    15,
  );
  guide.frustumCulled = false;
  scene.add(guide);
  const traceGeometry = new T.BufferGeometry(),
    tracePoints = new T.BufferAttribute(new Float32Array(3 * 220), 3);
  traceGeometry.setAttribute("position", tracePoints);
  traceGeometry.setDrawRange(0, 0);
  const trace = new T.Line(
    traceGeometry,
    new T.LineBasicMaterial({
      color: 0xf9dfa3,
      transparent: true,
      opacity: 0.63,
    }),
  );
  trace.frustumCulled = false;
  scene.add(trace);
  let stage = "ready",
    p,
    type = save.type,
    yaw = 0,
    power = 0.36,
    goal = 0,
    view = 0,
    remainder = 0,
    traced = 0,
    samples = 0,
    count = 0,
    lastHint = "",
    landing = null;
  function store() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ type, visited: [...save.visited], best: save.best }),
      );
      return true;
    } catch {
      return false;
    }
  }
  function say(msg) {
    if (msg !== lastHint) {
      hint(msg);
      lastHint = msg;
    }
  }
  function wind() {
    return winds[goal];
  }
  function target() {
    return pads[goal];
  }
  function draw() {
    const plane = planes[type];
    plane.position.set(p.x, p.y, p.z);
    const h = Math.atan2(p.vx, -p.vz);
    plane.rotation.order = "YXZ";
    plane.rotation.set(
      stage === "landed"
        ? 0.035
        : Math.atan2(p.vy, Math.hypot(p.vx, p.vz)) * 0.65,
      -h,
      stage === "flying" ? 0.065 * Math.sin(p.time * 2 + h) : 0,
    );
    if (stage === "ready") {
      plane.rotation.x = 0.04;
      plane.rotation.y = -yaw;
    }
    const height = p.y - ground(p.x, p.z);
    field.shadow.position.set(p.x, ground(p.x, p.z) + 0.029, p.z);
    field.shadow.visible = stage !== "ready" && p.z < -0.95;
    field.shadow.scale.set(0.78 + height * 0.23, 1 + height * 0.16, 1);
    field.shadow.material.opacity = 0.37 / (1 + Math.max(0, height) * 0.44);
  }
  function resetThrow() {
    p = throwPlane(yaw, power);
    const fold = folds[type],
      w = wind();
    let dots = 0;
    predict(yaw, power, fold, w, (s) => {
      if (dots >= 15) return;
      marker.position.set(s.x, s.y, s.z);
      marker.scale.setScalar(1 - dots * 0.029);
      marker.updateMatrix();
      guide.setMatrixAt(dots++, marker.matrix);
    });
    guide.count = dots;
    guide.instanceMatrix.needsUpdate = true;
    guide.visible = true;
    draw();
    say(
      target().name +
        " · " +
        (w[0] < 0 ? "风往左" : "风往右") +
        " · 力度 " +
        Math.round(100 * power) +
        "%" +
        (save.best[type] > 0
          ? " · 最远 " + save.best[type].toFixed(1) + " 米"
          : ""),
    );
  }
  function nextGoal() {
    const next = pads.findIndex((_, i) => !save.visited.has(i));
    return next < 0 ? count % 3 : next;
  }
  function ready() {
    stage = "ready";
    goal = nextGoal();
    traced = samples = 0;
    remainder = 0;
    landing = null;
    traceGeometry.setDrawRange(0, 0);
    planes.forEach((mesh, i) => (mesh.visible = i === type));
    resetThrow();
    refresh();
  }
  function start() {
    lastHint = "";
    view = 0;
    ready();
  }
  function choose(i) {
    if (stage !== "ready") return;
    type = i;
    planes.forEach((m, j) => (m.visible = j === i));
    store();
    resetThrow();
    refresh();
  }
  function adjust(dx, dy) {
    if (stage === "landed") {
      view += dx * 1.5;
      return;
    }
    if (stage !== "ready") return;
    const y = clamp(yaw + dx, -0.68, 0.68),
      f = clamp(power + dy, 0, 1);
    if (y === yaw && f === power) return;
    yaw = y;
    power = f;
    resetThrow();
  }
  function assist(pad = target()) {
    if (stage !== "ready") return;
    const shot = findThrow(folds[type], wind(), pad);
    yaw = shot.yaw;
    power = shot.power;
    resetThrow();
  }
  function launch() {
    if (stage !== "ready") {
      ready();
      return;
    }
    p = throwPlane(yaw, power);
    stage = "flying";
    count++;
    remainder = 0;
    samples = 0;
    traced = 0;
    guide.visible = false;
    say("纸飞机飞起来了");
    tone(659, 0, 0.26);
    refresh();
  }
  function record() {
    stage = "landed";
    view = 0;
    const meters = distance(p);
    const hit = pads.findIndex((d) => Math.hypot(p.x - d.x, p.z - d.z) <= d.r);
    landing = hit;
    if (hit >= 0) save.visited.add(hit);
    save.best[type] = Math.max(save.best[type], meters);
    const saved = store();
    if (save.visited.size === 3) stamp("paperglider");
    tone(hit >= 0 ? 784 : 587, 0, 0.35);
    if (hit >= 0) tone(988, 0.15, 0.42);
    say(
      (hit >= 0 ? "落在" + pads[hit].name : "落在草地上") +
        " · " +
        meters.toFixed(1) +
        " 米 · " +
        save.visited.size +
        " / 3" +
        (saved ? "" : " · 本次未能存档"),
    );
    refresh();
  }
  function update(dt, t, input) {
    field.step(t, wind());
    if (input && (input.x || input.y))
      adjust(input.x * dt * 0.67, input.y * dt * 0.43);
    if (stage === "flying") {
      remainder += dt;
      while (remainder >= stepTime && !p.landed) {
        stepFlight(p, folds[type], wind());
        remainder -= stepTime;
        if (samples++ % 5 === 0 && traced < tracePoints.count) {
          tracePoints.setXYZ(traced++, p.x, p.y, p.z);
          tracePoints.needsUpdate = true;
          traceGeometry.setDrawRange(0, traced);
        }
      }
      if (p.landed) record();
      else say("滑翔 " + distance(p).toFixed(1) + " 米");
      draw();
    }
  }
  function camera(pos, aim, aspect) {
    const w = Math.max(1, 0.82 / aspect);
    if (stage === "ready") {
      pos.set(0.58 * w, ground(0, 0) + 2.79 * w, 2.94 * w);
      aim.set(0, ground(0, 0) + 1.41, -1.13);
      return;
    }
    if (stage === "landed") {
      const a = 0.43 + view;
      pos.set(
        p.x + Math.sin(a) * 2.62 * w,
        p.y + 1.46 * w,
        p.z + Math.cos(a) * 2.62 * w,
      );
      aim.set(p.x, p.y + 0.075, p.z - 0.13);
      return;
    }
    pos.set(p.x + 0.76 * w, p.y + 1.31 * w, p.z + 3.24 * w);
    aim.set(p.x, p.y - 0.03, p.z - 1.38);
  }
  return {
    scene,
    start,
    choose,
    assist: () => assist(),
    launch,
    update,
    camera,
    pan(dx, dy) {
      adjust(
        (dx / Math.max(160, innerWidth)) * 1.52,
        (-dy / Math.max(250, innerHeight)) * 1.44,
      );
    },
    hit(ray) {
      if (stage !== "ready") return;
      const at = ray.intersectObject(field.turf, false)[0]?.point;
      if (at && at.z < -4) assist({ x: at.x, z: at.z });
    },
    snap() {
      if (stage === "landed") photo("paperglider");
    },
    key(k) {
      if (k === "e" || k === " ") launch();
    },
    get stage() {
      return stage;
    },
    get type() {
      return type;
    },
    names: folds.map((f) => f.name),
    read() {
      return {
        stage,
        type,
        goal,
        angle: yaw,
        power,
        wind: [...wind()],
        visited: [...save.visited],
        best: [...save.best],
        landing,
        position: p ? [p.x, p.y, p.z] : null,
        meters: p ? distance(p) : 0,
      };
    },
  };
}
