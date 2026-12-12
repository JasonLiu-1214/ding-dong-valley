import * as T from "three";
import { makeLanternOptics } from "./lantern-optics.js";
import { makeCoastalBay } from "./whale-bay.js";
import {
  harbourSignal,
  hangSignal,
  lanternGlass,
  lanternPhase,
  lampStrength,
} from "./beacon-signal.js";
import { lanternPosition } from "./harbour-beacon.js";
import { riverLiner } from "./sightseeing.js";

export function makeLanternRoom({
  backdrop,
  readSky,
  hint,
  refresh,
  tone,
  stamp,
  photo,
  cutCamera,
}) {
  const coast = makeCoastalBay(backdrop, readSky),
    scene = coast.scene,
    studio = makeLanternOptics();
  const position = new T.Vector3(-47, 9.4, 13),
    tower = new T.Vector3(...lanternPosition);
  studio.room.position.copy(position);
  scene.add(studio.room);
  const boat = riverLiner();
  boat.position.set(-51.4, 0, -14.5);
  boat.rotation.y = -0.62;
  boat.scale.setScalar(2.1);
  scene.add(boat);
  const warm = new T.PointLight(0xffd7a0, 8, 7, 2);
  warm.position.copy(position).add(new T.Vector3(2.7, 3.6, 1.7));
  scene.add(warm);
  let stage = "bench",
    draft,
    clock = 0,
    index = -1,
    saved = false,
    level = 0;
  function updateControls() {
    for (const b of document.querySelectorAll("#gamekeys [data-lamp-slot]"))
      b.classList.toggle("lamp-now", Number(b.dataset.lampSlot) === index);
  }
  function start() {
    draft = { ...harbourSignal() };
    stage = "bench";
    clock = 0;
    index = -1;
    saved = false;
    studio.room.visible = true;
    boat.visible = false;
    hint("点亮想要的灯窗，再转一圈看看");
    cutCamera();
    refresh();
  }
  function edit() {
    saved = false;
    hint(
      draft.mask ? "点亮的窗会让灯光透出来" : "点亮一扇窗，让船上的朋友看见",
    );
    refresh();
  }
  function slot(i) {
    if (stage !== "bench" || !Number.isInteger(i) || i < 0 || i >= 6) return;
    draft.mask ^= 1 << i;
    tone?.(360 + i * 62, 0, 0.12);
    edit();
  }
  function glass() {
    if (stage !== "bench") return;
    draft.glass = (draft.glass + 1) % lanternGlass.length;
    edit();
  }
  function main() {
    if (stage === "water") {
      photo("beacon");
      return;
    }
    if (!draft.mask) {
      hint("先点亮一扇窗");
      return;
    }
    if (!saved) {
      if (!hangSignal(draft)) {
        hint("这台设备没有存下灯语，可以再试一次");
        return;
      }
      saved = true;
      tone?.(659, 0, 0.16);
      hint("灯语挂好啦，到海上认认它");
      refresh();
      return;
    }
    stage = "water";
    studio.room.visible = false;
    boat.visible = true;
    stamp("beacon");
    hint("这就是你的灯语，看看海面上的光");
    cutCamera();
    refresh();
  }
  function help() {
    if (stage === "water") {
      stage = "bench";
      studio.room.visible = true;
      boat.visible = false;
      hint("回到灯室，点灯窗可以修改");
      cutCamera();
      refresh();
    } else glass();
  }
  function pick(ray) {
    if (stage !== "bench") return;
    const hit = ray.intersectObjects(studio.selectors, false)[0];
    if (hit) slot(hit.object.userData.windowNumber);
  }
  function update(dt, t) {
    clock += dt;
    const phase = lanternPhase(clock),
      val = lampStrength(draft.mask, phase);
    coast.frame(
      clock,
      stage === "bench" ? position : boat.position,
      stage === "bench" ? 4.2 : 0,
      draft,
    );
    if (stage === "bench") studio.update(draft, phase, val);
    else {
      boat.position.y = 0.075 * Math.sin(t * 0.83);
      boat.rotation.z = 0.018 * Math.sin(t * 0.77);
    }
    level = val;
    const next = Math.floor(phase);
    if (next !== index) {
      index = next;
      updateControls();
    }
  }
  function camera(pos, aim, aspect) {
    if (stage === "bench") {
      const d = Math.min(1.64, Math.max(1, 1.05 / aspect));
      pos.set(0.88 * d, 2.48 + (d - 1) * 0.52, 4.76 * d).add(position);
      aim.set(0, 1.42, 0.6).add(position);
    } else {
      boat.localToWorld(pos.set(0.08, 0.96, 0.98));
      aim.copy(tower);
      aim.y -= 2.15;
    }
  }
  return {
    scene,
    start,
    update,
    camera,
    slot,
    main,
    help,
    pick,
    key(k) {
      if (k === " " || k === "e") main();
    },
    get stage() {
      return stage;
    },
    get action() {
      return stage === "water"
        ? "拍灯塔合影"
        : saved
          ? "到海上认灯"
          : "挂起我的灯语";
    },
    get other() {
      return stage === "water"
        ? "回到灯室"
        : "灯色 · " + lanternGlass[draft.glass].name;
    },
    read() {
      return {
        stage,
        mask: draft.mask,
        glass: draft.glass,
        index,
        level,
        saved,
      };
    },
  };
}
