import * as T from "three";
import { biplane } from "./sightseeing.js";
import { makeCloudStage } from "./cloud-stage.js";
import { makeFlightLine, makeSmoke } from "./sky-show.js";
import { readDrawing, saveDrawing } from "./sky-pattern.js";
import { editSkyDrawing } from "./sky-sketchbook.js";

export function makeSkywriting(
  avatar,
  { backdrop, showPanel, closePanel, hint, refresh, tone, stamp, photo },
) {
  const field = makeCloudStage(backdrop),
    scene = field.scene,
    { plane, prop } = biplane();
  plane.scale.setScalar(0.39);
  scene.add(plane);
  const next = new T.Vector3(),
    tangent = new T.Vector3(),
    past = new T.Vector3(),
    after = new T.Vector3(),
    aimAt = new T.Vector3(),
    renderCanvas = document.querySelector("#park canvas");
  let drawing = [],
    line,
    builtFor,
    smoke,
    stage = "ready",
    dist = 0,
    speed = 4,
    fast = false,
    follow = false,
    yaw = 0,
    prior,
    detach;
  function showHint() {
    hint(
      stage === "ready"
        ? "在画板上画出飞行路线"
        : stage === "flying"
          ? "飞机正在画你的路线"
          : "画好啦，给天空拍张照",
    );
  }
  function build() {
    if (builtFor === drawing && smoke) {
      smoke.cloud.visible = true;
      return;
    }
    builtFor = drawing;
    smoke?.dispose();
    line = drawing.length ? makeFlightLine(drawing) : null;
    smoke = line ? makeSmoke(line) : null;
    if (smoke) scene.add(smoke.cloud);
  }
  function show() {
    if (!drawing.length) return;
    build();
    dist = 0;
    speed = Math.max(4.0, line.length / 35);
    stage = "flying";
    fast = false;
    follow = false;
    line.locate(0, plane.position);
    line.locate(0.16, next);
    tangent.subVectors(next, plane.position).normalize();
    yaw = Math.atan2(tangent.x, tangent.z);
    plane.rotation.set(0, yaw, 0, "YXZ");
    tone(659, 0, 0.25);
    showHint();
    refresh();
  }
  function edit() {
    stage = "ready";
    follow = false;
    detach?.();
    if (smoke) smoke.cloud.visible = false;
    plane.position.set(-6.7, 8.25, 2.9);
    plane.rotation.set(0, 1.85, 0, "YXZ");
    detach = editSkyDrawing({
      showPanel,
      closePanel,
      read: () => drawing,
      change(next) {
        drawing = next;
        return saveDrawing(next);
      },
      fly: show,
    });
    showHint();
    refresh();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      rotation: avatar.quaternion.clone(),
      visible: avatar.visible,
    };
    plane.add(avatar);
    avatar.position.set(0, 0.91, -0.22);
    avatar.rotation.set(0, 0, 0);
    avatar.visible = true;
    avatar.userData.sit?.(true);
    drawing = readDrawing();
    dist = 0;
    fast = follow = false;
    stage = "ready";
    plane.position.set(-6.7, 8.25, 2.9);
    plane.rotation.set(0, 1.85, 0, "YXZ");
    edit();
  }
  function stop() {
    detach?.();
    detach = null;
    smoke?.dispose();
    smoke = null;
    line = null;
    if (!prior) return;
    prior.parent.add(avatar);
    avatar.position.copy(prior.position);
    avatar.quaternion.copy(prior.rotation);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
  }
  function main() {
    if (stage === "flying") {
      fast = !fast;
      hint(fast ? "加快飞行" : "平稳飞行");
      refresh();
    } else if (stage === "finished" || drawing.length) show();
    else edit();
  }
  function view() {
    follow = !follow;
    refresh();
  }
  function update(dt, t) {
    field.update(t);
    prop.rotation.z += dt * (stage === "flying" ? 38 : 15);
    avatar.userData.update?.(t, 0, true);
    if (stage === "flying") {
      dist = Math.min(line.length, dist + dt * speed * (fast ? 2.2 : 1));
      line.locate(dist, plane.position);
      line.locate(Math.max(0, dist - 0.24), past);
      line.locate(Math.min(line.length, dist + 0.34), after);
      tangent.subVectors(after, past).normalize();
      const target = Math.atan2(tangent.x, tangent.z),
        delta = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw));
      yaw += delta * (1 - Math.exp(-dt * 11));
      plane.rotation.order = "YXZ";
      plane.rotation.y = yaw;
      plane.rotation.x = T.MathUtils.damp(
        plane.rotation.x,
        -Math.asin(T.MathUtils.clamp(tangent.y, -0.55, 0.55)),
        8,
        dt,
      );
      plane.rotation.z = T.MathUtils.damp(
        plane.rotation.z,
        -T.MathUtils.clamp(delta, -0.5, 0.5) * 0.85,
        6,
        dt,
      );
      if (dist >= line.length) {
        stage = "finished";
        follow = false;
        stamp("skywriter");
        tone(784, 0, 0.42);
        tone(1046, 0.16, 0.33);
        showHint();
        refresh();
      }
    }
    if (stage === "finished") {
      plane.position.set(
        8.72 + 0.22 * Math.sin(t * 0.63),
        9.18 + 0.085 * Math.sin(t * 0.95),
        -3.8 + 0.18 * Math.cos(t * 0.63),
      );
      plane.rotation.z = 0.055 * Math.sin(t * 0.83);
    }
    if (smoke)
      smoke.paint(
        dist,
        (renderCanvas.height * 0.5) / Math.tan((43 * Math.PI) / 360),
      );
  }
  function camera(pos, aim, aspect) {
    if (follow && stage === "flying") {
      const p = plane.position;
      pos.set(p.x - Math.sin(yaw) * 2.7, p.y + 1.43, p.z - Math.cos(yaw) * 2.7);
      aimAt.set(
        p.x + Math.sin(yaw) * 0.77,
        p.y + 0.3,
        p.z + Math.cos(yaw) * 0.77,
      );
      aim.copy(aimAt);
      return;
    }
    if (stage === "ready") {
      pos.set(-9.8, 10.01, 6.01);
      aim.set(-6.7, 8.64, 2.83);
      return;
    }
    const height =
      Math.max(12.1, 9.1 / aspect) / Math.tan((43 * Math.PI) / 360);
    // Show the paper orientation with the entire painted area above the controls.
    const distance = Math.max(13.8, height * (aspect < 0.85 ? 1.04 : 0.66));
    pos.set(0, 8 + distance, 4.8);
    aim.set(0, 7.94, 0.2);
  }
  return {
    scene,
    start,
    stop,
    edit,
    main,
    view,
    camera,
    update,
    key(k) {
      if (k === "e" || k === " ") main();
    },
    snap: () => {
      if (stage === "finished") photo("skywriter");
    },
    get stage() {
      return stage;
    },
    get fast() {
      return fast;
    },
    get follow() {
      return follow;
    },
    get drawn() {
      return drawing.length > 0;
    },
    read() {
      return {
        stage,
        fast,
        follow,
        dist,
        total: line?.length ?? 0,
        strokes: drawing.length,
        inks: drawing.map((s) => s.color),
        puffs: smoke?.count ?? 0,
        position: plane.position.toArray(),
      };
    },
  };
}
