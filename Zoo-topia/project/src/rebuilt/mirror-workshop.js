import * as T from "three";
import {
  bits,
  mirrorChamber,
  starterGlass,
  validGlass,
} from "./mirror-glass.js";
import {
  glassPicture,
  saveGlass,
  mountGlass,
  mirrorLibrary,
} from "./mirror-gallery.js";
const draftKey = "zoo-topia.mirror-draft.v1";
function draft() {
  try {
    const g = JSON.parse(localStorage.getItem(draftKey));
    if (validGlass(g)) return g;
  } catch {}
  return starterGlass();
}
export function makeMirrorWorkshop(
  exhibit,
  { refresh, hint, stamp, tone, showPanel, closePanel, cutCamera, photo },
) {
  const chamber = mirrorChamber(draft()),
    target = new T.Vector3(),
    here = new T.Vector3();
  let stage = "bench",
    clock = 0,
    lastPaint = 0,
    dirty = true,
    held = false,
    kind = 0,
    changed = false;
  function paint() {
    exhibit.optic.paint(chamber.glass);
    exhibit.rotor.rotation.z = chamber.glass.angle;
    dirty = false;
    lastPaint = clock;
  }
  function persist() {
    if (changed) {
      try {
        localStorage.setItem(draftKey, JSON.stringify(chamber.snapshot()));
      } catch {}
      changed = false;
    }
  }
  function sceneMode(value) {
    stage = value;
    cutCamera();
    refresh();
  }
  function lens() {
    sceneMode("lens");
    hint("拖动筒身转花纹，也可以点镜里放一片彩玻璃");
  }
  function start() {
    clock = lastPaint = 0;
    dirty = true;
    held = false;
    paint();
    sceneMode("bench");
    hint("转动万花筒，做一扇自己的花窗");
  }
  function stop() {
    persist();
  }
  function add(i, at) {
    kind = i;
    if (!chamber.insert(i, at)) {
      hint("彩片匣装满了，可以先取出一片");
      return;
    }
    dirty = changed = true;
    tone(440 + i * 92, 0, 0.21);
    refresh();
  }
  function remove() {
    chamber.remove();
    dirty = changed = true;
    refresh();
  }
  function rotate(delta) {
    if (stage !== "lens" && stage !== "bench") return;
    chamber.rotate(delta);
    dirty = changed = true;
  }
  function setMirrors(n) {
    chamber.segments(n);
    dirty = changed = true;
    refresh();
    hint("两面镜子夹角 " + 360 / n + "°，照出 " + n + " 瓣");
  }
  function shake() {
    held = false;
    chamber.shake();
    dirty = changed = true;
    tone(698, 0, 0.22);
    refresh();
  }
  function freeze() {
    held = !held;
    refresh();
  }
  function hang(item) {
    const saved = mountGlass(item);
    stamp("mirrors");
    sceneMode("display");
    tone(784, 0, 0.29);
    tone(1046, 0.17, 0.36);
    hint(
      saved
        ? "《" + item.name + "》挂到博物馆了"
        : "《" + item.name + "》已在展台亮起，本次可看",
    );
  }
  const book = mirrorLibrary({
    showPanel,
    closePanel,
    hang,
    open: (item) => {
      chamber.restore(item.glass);
      dirty = changed = true;
      held = true;
      paint();
      lens();
    },
  });
  function save() {
    const g = chamber.snapshot();
    showPanel(
      "收下这朵花窗",
      '<form class="mirror-detail mirror-save"><div class="mirror-preview"></div><label>作品名 <input maxlength="25" aria-label="花窗名字" autocomplete="off"></label><button class="primary" type="submit">收进作品册</button></form>',
    );
    const f = document.querySelector(".mirror-save"),
      input = f.querySelector("input");
    f.querySelector(".mirror-preview").append(glassPicture(g, 480));
    input.value = g.count + "瓣" + bits[kind] + "花窗";
    f.onsubmit = (e) => {
      e.preventDefault();
      const { item, saved } = saveGlass(input.value, g);
      persist();
      book.detail(item);
      if (!saved) {
        const p = document.createElement("p");
        p.textContent = "这次浏览可以保留，下载图片可带走。";
        document.querySelector(".mirror-detail").append(p);
      }
    };
  }
  function main() {
    if (stage === "bench") lens();
    else if (stage === "lens") save();
    else photo("mirrors");
  }
  function pick(ray) {
    if (stage === "light") return;
    if (stage === "display") {
      if (ray.intersectObject(exhibit.display.face).length) book.show();
      return;
    }
    const hit = ray.intersectObject(exhibit.optic.face)[0];
    if (!hit) {
      if (
        stage === "bench" &&
        exhibit.displayed &&
        ray.intersectObject(exhibit.display.face).length
      ) {
        sceneMode("display");
      }
      return;
    }
    if (stage === "bench") {
      lens();
      return;
    }
    const x = (hit.uv.x - 0.5) / 0.474,
      y = (0.5 - hit.uv.y) / 0.474,
      r = Math.hypot(x, y);
    if (r > 0.97) return;
    const sec = (2 * Math.PI) / chamber.glass.count,
      a = Math.atan2(-x, y) - chamber.glass.angle,
      j = Math.round(a / sec),
      f = a - j * sec;
    add(kind, {
      x: -r * Math.sin(f) * (Math.abs(j) % 2 ? -1 : 1),
      y: r * Math.cos(f),
    });
  }
  function update(dt) {
    clock += dt;
    const moving = stage !== "display" && !held && chamber.update(dt);
    if (moving) dirty = changed = true;
    if (dirty && clock - lastPaint >= 0.052) paint();
    if (!moving && changed && clock - lastPaint > 0.3) persist();
  }
  function camera(pos, aim, aspect) {
    if (stage === "bench") {
      exhibit.root.getWorldPosition(here);
      aim.copy(here).add(target.set(0.0, 1.4, 0));
      const q = Math.max(1, 0.99 / aspect);
      pos.copy(aim).add(target.set(1.35 * q, 0.78 * q, 2.97 * q));
      return;
    }
    if (stage === "light") {
      exhibit.floorWorld(aim);
      exhibit.displayWorld(here);
      aim.lerp(here, 0.28);
      const q = Math.max(1, 1.03 / aspect);
      pos.copy(aim).add(target.set(-1.26 * q, 2.62 * q, 2.56 * q));
      return;
    }
    if (stage === "display") {
      exhibit.displayWorld(aim);
      const q = Math.max(1, 0.99 / aspect);
      pos.copy(aim).add(target.set(-0.23 * q, 0.035, 2.0 * q));
      return;
    }
    exhibit.lensWorld(aim);
    const d =
      0.337 / (Math.tan((43 * Math.PI) / 360) * Math.min(0.82, aspect * 0.87));
    pos.copy(aim);
    pos.z += d;
  }
  return {
    start,
    stop,
    main,
    pick,
    update,
    camera,
    rotate,
    setMirrors,
    shake,
    remove,
    freeze,
    add,
    book: book.show,
    light() {
      sceneMode(stage === "light" ? "display" : "light");
    },
    lens,
    bench() {
      sceneMode("bench");
    },
    names: bits,
    get stage() {
      return stage;
    },
    get held() {
      return held;
    },
    get count() {
      return chamber.glass.count;
    },
    get num() {
      return chamber.glass.pieces.length;
    },
    key(k) {
      if (k === " " || k === "e") main();
      if (k === "arrowleft") rotate(-0.12);
      if (k === "arrowright") rotate(0.12);
    },
    read() {
      return {
        stage,
        held,
        selected: kind,
        glass: chamber.snapshot(),
        display: exhibit.displayed?.name ?? null,
        lens: exhibit.lensWorld(here).toArray(),
      };
    },
  };
}
