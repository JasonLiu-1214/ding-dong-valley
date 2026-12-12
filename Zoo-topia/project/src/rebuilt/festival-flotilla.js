import * as T from "three";
import {
  floatNames,
  paperColors,
  makeFestivalFloat,
  flowerLight,
} from "./festival-floats.js";
import { makeFestivalHarbor, lanternReflection } from "./festival-harbor.js";
const store = "zoo-topia.festival-boats.v1";
export const invitations = [
  ["motortrail", "车轮旗", "和爸爸骑摩托，拍一块沿途的路牌。"],
  ["seaplane", "飞翼旗", "开水上飞机，送一份海湾邮包。"],
  ["beacon", "灯塔旗", "在灯室挂好自己的灯语，到海上认一认。"],
];
function wardrobe() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(store));
  } catch {}
  const valid = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
  return {
    boat: valid(data?.boat, 3) ? data.boat : 0,
    colors: floatNames.map((_, i) =>
      valid(data?.colors?.[i], 4) ? data.colors[i] : i,
    ),
  };
}
export function makeFestivalFlotilla({
  hint,
  refresh,
  stamp,
  photo,
  tone,
  cutCamera,
  showPanel,
  visit,
  unlocked,
}) {
  const bay = makeFestivalHarbor(),
    { scene } = bay,
    boats = floatNames.map((name, i) => {
      const boat = makeFestivalFloat(i);
      boat.root.name = name;
      const reflection = lanternReflection(3.9, 6.1);
      scene.add(boat.root, reflection);
      return { ...boat, reflection };
    });
  const lantern = flowerLight(),
    flowers = Array.from({ length: 12 }, () => {
      const light = lantern.clone(),
        glimmer = lanternReflection(1.5, 2.2);
      light.visible = glimmer.visible = false;
      scene.add(light, glimmer);
      return {
        light,
        glimmer,
        origin: new T.Vector3(),
        reach: new T.Vector3(),
        drift: new T.Vector3(),
        time: -1,
      };
    });
  const launchPoint = new T.Vector3(),
    dropPoint = new T.Vector3(),
    waterPlane = new T.Plane(T.Object3D.DEFAULT_UP, -0.12),
    floatRoots = boats.map((b) => b.root);
  let design,
    stage = "quay",
    onboard = false,
    travel = 0,
    age = 0,
    count = 0;
  function save() {
    try {
      localStorage.setItem(store, JSON.stringify(design));
    } catch {
      /* Keep playing in this visit. */
    }
  }
  function start() {
    design = wardrobe();
    stage = "quay";
    travel = age = count = 0;
    onboard = false;
    for (const [i, b] of boats.entries()) {
      b.flag.visible = unlocked(i);
      b.tint(design.colors[i]);
      b.reflection.material.uniforms.tint.value.setHex(
        paperColors[design.colors[i]].color,
      );
    }
    for (const f of flowers) {
      f.time = -1;
      f.light.visible = f.glimmer.visible = false;
    }
    update(0);
    cutCamera();
    hint("挑一艘花船，换上喜欢的灯纸");
    refresh();
  }
  function choose(i) {
    if (stage !== "quay" || !boats[i]) return;
    design.boat = i;
    save();
    cutCamera();
    hint(floatNames[i]);
    refresh();
  }
  function help() {
    if (stage === "quay") {
      const i = design.boat;
      const color = (design.colors[i] + 1) % paperColors.length;
      design.colors[i] = color;
      boats[i].tint(color);
      boats[i].reflection.material.uniforms.tint.value.setHex(
        paperColors[color].color,
      );
      save();
      hint("换上" + paperColors[color].name + "灯纸");
    } else {
      onboard = !onboard;
      cutCamera();
    }
    refresh();
  }
  function pick(ray) {
    const hit = ray.intersectObjects(floatRoots, true)[0];
    if (stage === "quay") {
      if (hit) {
        let node = hit.object;
        while (node && !floatRoots.includes(node)) node = node.parent;
        if (node) choose(floatRoots.indexOf(node));
      }
      return;
    }
    if (hit || !ray.ray.intersectPlane(waterPlane, dropPoint)) return;
    if (dropPoint.distanceToSquared(boats[design.boat].root.position) > 100) {
      hint("点一点船边的水面");
      return;
    }
    release(dropPoint);
  }
  function release(target) {
    const b = boats[design.boat].root,
      f = flowers[count % flowers.length];
    b.updateMatrixWorld(true);
    // Release clear of the gunwale so a new flower can be seen from the deck.
    b.localToWorld(launchPoint.set(1.02, 0.61, 1.69));
    f.origin.copy(launchPoint);
    if (target) f.reach.copy(target).sub(launchPoint);
    else
      f.reach
        .set(0.68 + 0.55 * (count % 3), 0, ((count % 3) - 1) * 0.85)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, b.rotation.y);
    f.reach.y = 0;
    f.drift
      .set(0.34, 0, 0.11)
      .applyAxisAngle(T.Object3D.DEFAULT_UP, b.rotation.y);
    f.time = age;
    f.light.visible = f.glimmer.visible = true;
    count++;
    update(0);
    tone?.([392, 494, 587][(count - 1) % 3], 0, 0.22);
    if (count === 3) stamp("flotilla");
    hint(count === 3 ? "三盏荷花灯都下水啦" : "放下第" + count + "盏荷花灯");
    refresh();
  }
  function main() {
    if (stage === "sailing") {
      release();
      return;
    }
    stage = "sailing";
    hint("花船出港啦，可以放荷花灯了");
    refresh();
  }
  function dock() {
    if (stage === "quay") return;
    stage = "quay";
    onboard = false;
    travel = 0;
    update(0);
    cutCamera();
    hint("回到码头，可以换船了");
    refresh();
  }
  function invite() {
    const rows = invitations.map(
      ([id, title, note], i) =>
        `<button type="button" class="festival-invite" data-invite="${id}"><b>${title} · ${floatNames[i]}${unlocked(i) ? " ✓" : ""}</b><span>${note}</span></button>`,
    );
    showPanel(
      "船会请柬",
      `<div class="festival-invites"><p>把三面小旗带回海湾，挂到各自的灯船上。</p>${rows.join("")}</div>`,
    );
    for (const b of document.querySelectorAll("[data-invite]"))
      b.onclick = () => visit(b.dataset.invite);
  }
  function update(dt) {
    age += dt;
    if (stage === "sailing") travel += dt;
    for (const [i, b] of boats.entries()) {
      const a = travel * 0.105 + (i - 1) * 0.34;
      b.root.position.set(
        17 * Math.sin(a),
        0.06 * Math.sin(age * 1.29 + i),
        -42 - 12 * Math.cos(a),
      );
      b.root.rotation.set(
        0.012 * Math.sin(age * 0.7 + i),
        Math.atan2(17 * Math.cos(a), 12 * Math.sin(a)),
        0.018 * Math.sin(age * 0.98 + i),
      );
      b.reflection.position.copy(b.root.position);
      b.reflection.position.y = 0.124;
      b.reflection.rotation.z = -b.root.rotation.y;
      b.reflection.material.uniforms.time.value = age + i;
    }
    for (const f of flowers) {
      if (f.time < 0) continue;
      const t = age - f.time,
        n = Math.min(18, t),
        settle = Math.max(0, 1 - t / 0.82);
      const p = f.light.position;
      p.copy(f.origin)
        .addScaledVector(f.drift, n)
        .addScaledVector(f.reach, 1 - settle * settle);
      p.x += 0.15 * Math.sin(0.6 * t);
      p.y =
        0.12 +
        0.044 * Math.sin(age * 1.3 + p.x * 0.47) +
        settle * settle * 0.51 +
        0.37 * Math.sin(Math.PI * settle);
      f.light.rotation.set(
        0.067 * Math.sin(age + p.z),
        t * 0.18,
        0.06 * Math.cos(age * 1.09 + p.x),
      );
      f.glimmer.position.set(p.x, 0.125, p.z);
      f.glimmer.material.uniforms.time.value = age;
    }
    bay.frame(age, boats[design.boat].root.position);
  }
  function camera(pos, aim, aspect) {
    const b = boats[design.boat].root,
      p = b.position,
      w = Math.max(1, Math.min(2.22, 1.07 / aspect));
    if (onboard) {
      // Only the heading follows the deck. Preserve a level horizon through the swells.
      const dir = b.rotation.y;
      pos
        .set(0.5, 1.38, -1.98)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, dir)
        .add(p);
      aim
        .set(1.15, 1.25, 3.7)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, dir)
        .add(p);
    } else {
      pos.set(p.x + 2.65 * w, 2.28 * w, p.z + 6.15 * w);
      aim.set(p.x, 1.39, p.z);
    }
  }
  return {
    scene,
    start,
    update,
    camera,
    main,
    help,
    dock,
    choose,
    pick,
    invite,
    names: floatNames,
    snap() {
      if (stage === "sailing") photo("flotilla");
    },
    get stage() {
      return stage;
    },
    get onboard() {
      return onboard;
    },
    get boat() {
      return design.boat;
    },
    get color() {
      return paperColors[design.colors[design.boat]].name;
    },
    read() {
      return {
        stage,
        onboard,
        boat: design.boat,
        colors: [...design.colors],
        flags: boats.map((b) => b.flag.visible),
        count,
        visible: flowers.filter((f) => f.light.visible).length,
        position: boats[design.boat].root.position.toArray(),
      };
    },
  };
}
