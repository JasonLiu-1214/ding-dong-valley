import * as T from "three";
import { butterflyHouse } from "./butterfly-house.js";
import {
  butterflyKinds,
  lifeStages,
  butterflyShot,
} from "./butterfly-records.js";
const initialAngle = [0.18, 0.92, 0.48, 0.14],
  initialPitch = [-0.43, 0.45, 0.09, 0.91],
  distances = [0.56, 1.55, 1.35, 1.71];
export function butterflyStudy({
  getPhoto,
  photo,
  showPanel,
  closePanel,
  refresh,
  hint,
  stamp,
  tone,
  cutCamera,
  visitor,
}) {
  const house = butterflyHouse(),
    scene = house.scene,
    hitPoint = new T.Vector3();
  let kind = 0,
    step = -1,
    angle = 0,
    pitch = 0.35,
    models,
    recording = null,
    softFocus = true,
    hold = false,
    lastTime = 0,
    order = [];
  const noted = new Set();
  const at = (i) => getPhoto(butterflyShot(kind, i));
  function select(i) {
    kind = i;
    models = house.show(kind);
    room();
    hint(butterflyKinds[kind].name + " · 从花房里选一盆近看");
  }
  function room() {
    step = -1;
    hold = false;
    recording = null;
    cutCamera();
    refresh();
  }
  function inspect(i) {
    if (recording) return;
    step = i;
    hold = false;
    angle = initialAngle[i];
    pitch = initialPitch[i];
    cutCamera();
    hint(butterflyKinds[kind].clues[i]);
    refresh();
  }
  function start() {
    recording = null;
    select(kind);
  }
  function stop() {
    recording = null;
  }
  function turn(dx, dy) {
    if (step < 0) return;
    angle -= dx * 0.007;
    pitch = T.MathUtils.clamp(pitch + dy * 0.006, -0.58, 1.34);
  }
  function shoot() {
    if (step < 0 || recording) return;
    recording = butterflyShot(kind, step);
    photo(recording);
    refresh();
  }
  function settle(id, success) {
    if (id !== recording) return;
    recording = null;
    if (success) {
      hint(
        "已收进" + butterflyKinds[kind].name + "的观察册 · " + lifeStages[step],
      );
      tone(784, 0, 0.23);
    }
    refresh();
  }
  function advance() {
    inspect((step + 1) % 4);
  }
  function pick(ray) {
    if (step >= 0) return;
    let best = Infinity,
      which = -1;
    house.targets.forEach((bound, i) => {
      if (ray.ray.intersectBox(bound, hitPoint)) {
        const d = ray.ray.origin.distanceTo(hitPoint);
        if (d < best) {
          best = d;
          which = i;
        }
      }
    });
    if (which >= 0) inspect(which);
  }
  function update(dt, t) {
    if (!hold) lastTime += dt;
    models?.forEach((s, i) => s.animate?.(i === step ? lastTime : t));
  }
  function camera(pos, aim, aspect) {
    if (step < 0) {
      aim.set(0, 1.26, -0.25);
      const d = Math.max(1, 0.98 / aspect);
      pos.set(0.14, 5.1 * d, 6.94 * d);
      return;
    }
    aim.copy(house.focus[step]);
    if (step === 0) aim.y += kind === 0 ? -0.09 : 0.07;
    else if (step === 1) aim.y += 0.072;
    const r = distances[step] * Math.max(1, 0.81 / aspect),
      h = Math.cos(pitch) * r;
    pos.set(
      aim.x + Math.sin(angle) * h,
      aim.y + Math.sin(pitch) * r,
      aim.z + Math.cos(angle) * h,
    );
  }
  function completed(k) {
    if (noted.has(k)) return true;
    try {
      return (
        localStorage.getItem(
          "zoo-topia.butterfly-notes." + butterflyKinds[k].id,
        ) === "complete"
      );
    } catch {
      return false;
    }
  }
  function finish() {
    noted.add(kind);
    try {
      localStorage.setItem(
        "zoo-topia.butterfly-notes." + butterflyKinds[kind].id,
        "complete",
      );
    } catch {}
    stamp("butterflies");
    visitor(kind);
    tone(784, 0, 0.26);
    tone(1046, 0.2, 0.38);
  }
  function notebook() {
    order = [];
    const species = butterflyKinds[kind],
      all = lifeStages.every((_, i) => at(i)),
      done = completed(kind);
    const entries = lifeStages.map((name, i) => {
      const data = at(i);
      return (
        '<button type="button" data-wing-page="' +
        i +
        '">' +
        (data
          ? '<img src="' + data + '" alt="">'
          : '<span class="wing-empty" aria-hidden="true">◌</span>') +
        "<strong>" +
        name +
        "</strong></button>"
      );
    });
    showPanel(
      species.name + "观察册",
      '<div class="wing-album"><div class="wing-pages">' +
        entries.join("") +
        "</div><p>" +
        (done
          ? "四张观察照都排好了。到小花车看看来访的蝴蝶。"
          : all
            ? "四张都拍到了，按成长的顺序排一排。"
            : "点一格，去花房观察并拍照。") +
        "</p>" +
        (done
          ? '<button type="button" data-wing-visit>去看花车</button>'
          : all
            ? '<button type="button" data-wing-sort>排成长照片</button>'
            : "") +
        "</div>",
    );
    document.querySelectorAll("[data-wing-page]").forEach(
      (b) =>
        (b.onclick = () => {
          closePanel();
          inspect(+b.dataset.wingPage);
        }),
    );
    const sort = document.querySelector("[data-wing-sort]");
    if (sort) sort.onclick = sortPages;
    const go = document.querySelector("[data-wing-visit]");
    if (go)
      go.onclick = () => {
        closePanel();
        visitor(kind, true);
      };
  }
  function sortPages() {
    const msg = "依次点选卵、幼虫、蛹、成蝶";
    const buttons = [2, 0, 3, 1].map(
      (i) =>
        '<button type="button" data-wing-sort-page="' +
        i +
        '"><img src="' +
        at(i) +
        '" alt=""><strong>' +
        lifeStages[i] +
        "</strong></button>",
    );
    showPanel(
      "把成长照片排一排",
      '<div class="wing-album"><p class="wing-order" aria-live="polite">' +
        msg +
        '</p><div class="wing-pages">' +
        buttons.join("") +
        "</div></div>",
    );
    const status = document.querySelector(".wing-order");
    for (const b of document.querySelectorAll("[data-wing-sort-page]"))
      b.onclick = () => {
        const i = +b.dataset.wingSortPage;
        if (i !== order.length) {
          status.textContent =
            "下一张找一找「" + lifeStages[order.length] + "」";
          return;
        }
        order.push(i);
        b.disabled = true;
        status.textContent = order.map((j) => lifeStages[j]).join(" → ");
        tone(440 + i * 115, 0, 0.22);
        if (order.length === 4) {
          finish();
          notebook();
        }
      };
  }
  return {
    scene,
    start,
    stop,
    select,
    inspect,
    room,
    pick,
    turn,
    shoot,
    settle,
    advance,
    update,
    camera,
    notebook,
    toggleFocus() {
      softFocus = !softFocus;
      refresh();
    },
    get softFocus() {
      return softFocus;
    },
    toggle() {
      hold = !hold;
      refresh();
    },
    get hold() {
      return hold;
    },
    get step() {
      return step;
    },
    get kind() {
      return kind;
    },
    get shot() {
      return recording;
    },
    key(k) {
      if (step >= 0) {
        if (k === "arrowleft") turn(12, 0);
        if (k === "arrowright") turn(-12, 0);
        if (k === "arrowup") turn(0, 12);
        if (k === "arrowdown") turn(0, -12);
        if (k === " " || k === "e") shoot();
      }
    },
    read() {
      return {
        kind,
        step,
        angle,
        pitch,
        hold,
        softFocus,
        ready: !recording,
        photos: lifeStages.map((_, i) => !!at(i)),
        complete: completed(kind),
        focus: step < 0 ? null : house.focus[step].toArray(),
        exhibits: house.targets.map((b) => b.getCenter(hitPoint).toArray()),
      };
    },
  };
}
