import * as T from "three";
import { iceDepth, iceWidth, makeIceRink } from "./ice-rink.js";
import { fitIceBlades, makeIceGrooves } from "./ice-skates.js";
import {
  icePage,
  saveIcePage,
  readIceNotebook,
  playRecordedPoint,
} from "./ice-notebook.js";
const modes = ["自由滑", "冰上圆环", "双环八字"],
  gates = 12,
  topSpeed = 3.05;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function path(mode, f, out) {
  const a = 2 * Math.PI * f;
  return mode === 1
    ? out.set(4.48 * Math.sin(a), 0.083, 4.18 * Math.cos(a))
    : out.set(5.74 * Math.sin(a), 0.083, 3.28 * Math.sin(2 * a));
}
export function makeIceDance(
  avatar,
  { hint, refresh, stamp, photo, tone, showPanel, closePanel, cutCamera },
) {
  const rink = makeIceRink(),
    { scene, marker, buddy } = rink,
    skates = fitIceBlades(avatar),
    grooves = makeIceGrooves(scene);
  const curve = new T.Group();
  scene.add(curve);
  const dots = new T.InstancedMesh(
    new T.CircleGeometry(0.045, 9),
    new T.MeshBasicMaterial({
      color: 0xffe5a6,
      opacity: 0.78,
      transparent: true,
      depthWrite: false,
    }),
    144,
  );
  dots.frustumCulled = false;
  curve.add(dots);
  const matrix = new T.Object3D();
  matrix.rotation.x = -Math.PI / 2;
  const velocity = new T.Vector2(),
    intent = new T.Vector2(),
    target = new T.Vector3(),
    gate = new T.Vector3(),
    guidePoint = new T.Vector3(),
    curvePoint = new T.Vector3(),
    plane = new T.Plane(T.Object3D.DEFAULT_UP, -0.066),
    tap = new T.Vector3(),
    playback = {};
  const skating = { phase: 0, glide: 0, turn: 0 };
  let mode = 0,
    stage = "ready",
    prior,
    assisted = false,
    wide = false,
    hasTarget = false,
    x = 0,
    z = 0,
    yaw = 0,
    time = 0,
    round = 0,
    done = false,
    elapsed = 0,
    points = [],
    distance = 0,
    savedDistance = 0,
    replay = null,
    replayIndex = 0,
    replayTime = 0,
    brake = 0;
  function position() {
    avatar.position.set(x, 0.125, z);
    avatar.rotation.set(0, yaw, 0);
    avatar.userData.update(time, 0, false);
    if (stage === "skating" || stage === "replay" || stage === "replayEnd") {
      avatar.updateWorldMatrix(true, true);
      grooves.sample(skates.contacts);
    }
  }
  function targetGate() {
    if (mode && !done) {
      path(mode, (round + 1) / gates, gate);
      marker.position.set(gate.x, 0.081, gate.z);
      marker.visible = true;
    } else marker.visible = hasTarget;
  }
  function setMode(i) {
    if (!Number.isInteger(i) || i < 0 || i >= modes.length) return;
    mode = i;
    stage = "ready";
    yaw = mode === 2 ? 0.69 : Math.PI / 2;
    hasTarget = assisted = done = false;
    round = elapsed = distance = savedDistance = brake = 0;
    points = [];
    replay = null;
    velocity.set(0, 0);
    skating.glide = skating.turn = skating.phase = 0;
    const start = mode ? path(mode, 0, gate) : gate.set(0, 0.08, 2.5);
    x = start.x;
    z = start.z;
    curve.visible = !!mode;
    if (mode) {
      for (let j = 0; j < 144; j++) {
        path(mode, j / 144, matrix.position);
        matrix.updateMatrix();
        dots.setMatrixAt(j, matrix.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    targetGate();
    grooves.reset();
    position();
    buddy.position.set(x + 0.91, 0.08, z + 0.72);
    buddy.rotation.y = -2.35;
    cutCamera();
    hint(
      mode
        ? "沿着冰面上的星星滑出" + modes[i]
        : "点冰面上的位置，或用方向键滑过去",
    );
    refresh();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      visible: avatar.visible,
    };
    scene.add(avatar);
    avatar.visible = true;
    avatar.userData.skatePose = skating;
    avatar.userData.sit?.(false);
    skates.wear(true);
    wide = false;
    setMode(0);
  }
  function stop() {
    if (!prior) return;
    skates.wear(false);
    delete avatar.userData.skatePose;
    prior.parent.add(avatar);
    avatar.position.copy(prior.p);
    avatar.quaternion.copy(prior.q);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
    stage = "off";
  }
  function pulse() {
    tone?.([392, 440, 494, 523, 587, 659][round % 6], 0, 0.19);
  }
  function sample(force = false) {
    const at = Math.round(elapsed * 100),
      angle = Math.round(Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 1000);
    const last = points.at(-1);
    if (
      !force &&
      last &&
      (at - last[0] < 10 ||
        (Math.hypot(x - last[1] / 100, z - last[2] / 100) < 0.086 &&
          at - last[0] < 100))
    )
      return;
    const point = [at, Math.round(x * 100), Math.round(z * 100), angle];
    if (last && last[0] === at) points[points.length - 1] = point;
    else points.push(point);
    while (
      points.length > 2 &&
      (at - points[0][0] > 6000 || points.length > 780)
    )
      points.shift();
  }
  function launch() {
    stage = "skating";
    elapsed = 0;
    points = [];
    distance = savedDistance = 0;
    sample(true);
    grooves.break();
    hint(mode ? "向金色星星滑过去" : "用方向键滑行，或点想去的冰面");
    refresh();
  }
  function main() {
    if (stage === "ready") {
      launch();
      return;
    }
    if (stage === "replay" || stage === "replayEnd") {
      setMode(mode);
      return;
    }
    assisted = false;
    hasTarget = false;
    brake = 0.65;
    if (!mode || done) marker.visible = false;
    hint("两只冰鞋并拢，慢慢停下");
    refresh();
  }
  function assist() {
    if (!mode || done || stage === "replay" || stage === "replayEnd") return;
    if (stage === "ready") launch();
    assisted = !assisted;
    brake = 0;
    hasTarget = false;
    hint(assisted ? "跟着企鹅去下一颗星" : "现在由你来滑");
    refresh();
  }
  function toggleView() {
    wide = !wide;
    cutCamera();
    refresh();
  }
  function pick(ray) {
    if (stage === "replay" || stage === "replayEnd") return;
    if (!ray.ray.intersectPlane(plane, tap)) return;
    if ((tap.x / iceWidth) ** 2 + (tap.z / iceDepth) ** 2 >= 1) return;
    if (stage === "ready") launch();
    hasTarget = true;
    assisted = false;
    brake = 0;
    target.copy(tap);
    if (!mode || done) {
      marker.visible = true;
      marker.position.set(tap.x, 0.081, tap.z);
    }
    refresh();
  }
  function save() {
    if (stage !== "skating" || distance - savedDistance < 0.85) return;
    sample(true);
    const p = icePage(points, mode);
    if (!p || !saveIcePage(p)) {
      hint("这次没有存下来，冰上的路线还在");
      return;
    }
    savedDistance = distance;
    hint("这段冰舞收好了，可以在冰刀画里回放");
    tone?.(698, 0, 0.15);
    refresh();
  }
  function replayPage(p) {
    closePanel();
    setMode(p.mode);
    stage = "replay";
    replay = p;
    replayTime = replayIndex = 0;
    wide = true;
    marker.visible = curve.visible = false;
    grooves.reset();
    playRecordedPoint(p, 0, 0, playback);
    x = playback.x;
    z = playback.z;
    yaw = playback.yaw;
    position();
    cutCamera();
    hint("正在回放自己的冰舞");
    refresh();
  }
  function leadingPoint() {
    // Track only the current arc. At the crossing of a figure eight, the
    // other lobe can be nearer but belongs to a later part of the dance.
    let closest = 0,
      best = Infinity;
    for (let j = 0; j <= 8; j++) {
      path(mode, (round + j / 8) / gates, curvePoint);
      const d = (curvePoint.x - x) ** 2 + (curvePoint.z - z) ** 2;
      if (d < best) {
        best = d;
        closest = j / 8;
      }
    }
    return path(
      mode,
      (round + Math.min(1, closest + 0.33)) / gates,
      guidePoint,
    );
  }
  function advance(dt, input) {
    const mx = input?.x ?? 0,
      my = input?.y ?? 0,
      manual = Math.abs(mx) + Math.abs(my) > 0.035;
    if (manual) {
      if (assisted) {
        assisted = false;
        refresh();
      }
      hasTarget = false;
      brake = 0;
      if (!mode || done) marker.visible = false;
      intent.set(mx, -my);
    } else if (assisted || hasTarget) {
      const p = assisted ? leadingPoint() : target;
      intent.set(p.x - x, p.z - z);
      const len = intent.length();
      if (!assisted && len < 0.16) {
        hasTarget = false;
        if (!mode || done) marker.visible = false;
      }
      intent.multiplyScalar(
        Math.min(1, len * (assisted ? 2 : 1.2)) / Math.max(0.001, len),
      );
    } else intent.set(0, 0);
    if (intent.lengthSq() > 1) intent.normalize();
    const moving = intent.lengthSq() > 0.0005;
    if (moving) {
      velocity.x = T.MathUtils.damp(velocity.x, intent.x * topSpeed, 3.3, dt);
      velocity.y = T.MathUtils.damp(velocity.y, intent.y * topSpeed, 3.3, dt);
    } else velocity.multiplyScalar(Math.exp(-dt * (brake > 0 ? 8.5 : 1.05)));
    const oldX = x,
      oldZ = z;
    x += velocity.x * dt;
    z += velocity.y * dt;
    const rx = iceWidth - 0.48,
      rz = iceDepth - 0.48,
      d = Math.hypot(x / rx, z / rz);
    if (d > 1) {
      x /= d;
      z /= d;
      const nx = x / (rx * rx),
        nz = z / (rz * rz),
        out = (velocity.x * nx + velocity.y * nz) / (nx * nx + nz * nz);
      if (out > 0) {
        velocity.x -= nx * out;
        velocity.y -= nz * out;
      }
    }
    const moved = Math.hypot(x - oldX, z - oldZ),
      wasReady = distance - savedDistance >= 0.85;
    distance += moved;
    if (distance - savedDistance >= 0.85 !== wasReady) refresh();
    const speed = velocity.length(),
      change = speed > 0.08 ? turn(yaw, Math.atan2(velocity.x, velocity.y)) : 0;
    yaw += change * (1 - Math.exp(-dt * 7));
    skating.turn = T.MathUtils.damp(
      skating.turn,
      T.MathUtils.clamp(change, -1, 1),
      5,
      dt,
    );
    skating.glide = Math.min(1, speed / 2);
    skating.phase += moved * 2.93;
    brake = Math.max(0, brake - dt);
    elapsed += dt;
    sample();
    if (mode && !done && Math.hypot(x - gate.x, z - gate.z) < 0.69) {
      round++;
      pulse();
      if (round === gates) {
        done = true;
        assisted = hasTarget = false;
        marker.visible = false;
        stamp("iceskate");
        hint(modes[mode] + "滑好啦，收进冰刀画留个纪念");
      } else {
        targetGate();
        hint("点亮第" + round + "颗星 · " + gates + " 颗");
      }
      refresh();
    }
  }
  function update(dt, t, input) {
    time = t;
    const oldX = x,
      oldZ = z;
    if (stage === "skating") advance(dt, input);
    else if (stage === "replay") {
      replayTime += dt;
      replayIndex = playRecordedPoint(
        replay,
        replayTime,
        replayIndex,
        playback,
      );
      x = playback.x;
      z = playback.z;
      yaw = playback.yaw;
      const moved = Math.hypot(x - oldX, z - oldZ);
      skating.glide = Math.min(1, moved / Math.max(0.001, dt) / 2);
      skating.phase += moved * 2.93;
      if (replayTime >= replay.path.at(-1)[0] / 100) {
        stage = "replayEnd";
        skating.glide = 0;
        hint("冰舞放完啦");
        refresh();
      }
    }
    const bx = assisted ? gate.x : x + 1.09,
      bz = assisted ? gate.z : z + 0.67;
    const dx = bx - buddy.position.x,
      dz = bz - buddy.position.z;
    const f = 1 - Math.exp(-dt * (assisted ? 3.2 : 1.45));
    buddy.position.x += dx * f;
    buddy.position.z += dz * f;
    buddy.rotation.y +=
      turn(
        buddy.rotation.y,
        Math.atan2(
          assisted ? x - buddy.position.x : dx,
          assisted ? z - buddy.position.z : dz,
        ),
      ) *
      f *
      2;
    buddy.rotation.z =
      0.073 * Math.sin(t * 7) * Math.min(1, Math.hypot(dx, dz));
    position();
    rink.update(t, avatar.position);
  }
  function camera(pos, aim, aspect, fov) {
    if (wide) {
      const halfFrame = Math.tan(T.MathUtils.degToRad(fov / 2));
      aim.set(0, 0.02, 0);
      pos.set(0, 1.23 * Math.max(iceDepth, iceWidth / aspect) / halfFrame, 0);
    } else {
      const w = Math.max(1, Math.min(1.8, 1 / aspect));
      aim.set(x, 0.79, z - 0.7);
      pos.set(x + 0.97, 2.25 * w, z + 4.97 * w);
    }
  }
  return {
    scene,
    start,
    stop,
    update,
    camera,
    main,
    assist,
    toggleView,
    pick,
    names: modes,
    setMode,
    save,
    album() {
      readIceNotebook(showPanel, replayPage);
    },
    snap() {
      if (stage !== "ready") photo("iceskate");
    },
    get stage() {
      return stage;
    },
    get mode() {
      return mode;
    },
    get speed() {
      return velocity.length();
    },
    get canSave() {
      return stage === "skating" && distance - savedDistance >= 0.85;
    },
    get wide() {
      return wide;
    },
    get helper() {
      if (!mode || done) return "";
      return assisted ? "我自己滑" : "请企鹅领滑";
    },
    read() {
      return {
        stage,
        mode,
        assisted,
        wide,
        round,
        done,
        x,
        z,
        speed: velocity.length(),
        heading: yaw,
        distance,
        trail: grooves.total,
        blades: skates.contacts.length,
        gate: gate.toArray(),
        recorded: points.length,
        replayTime,
      };
    },
  };
}
