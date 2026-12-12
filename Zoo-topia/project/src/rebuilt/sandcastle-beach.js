import { leafSailboat } from "./leaf-sailboat.js";
import * as T from "three";
import { makeCoastalBay } from "./whale-bay.js";
import {
  sandSculpt,
  sandModes,
  pools,
  site,
  halfX,
  halfZ,
} from "./sand-sculpt.js";
import { sandSurface } from "./sand-surface.js";
import { sandToys } from "./sand-toys.js";
import { sandChart } from "./sand-chart.js";
const key = "zoo-topia.sandcastle.v1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function sandcastleBeach({
  backdrop,
  readSky,
  hint,
  refresh,
  stamp,
  tone,
  photo,
  showPanel,
  closePanel,
}) {
  const bay = makeCoastalBay(backdrop, readSky),
    art = sandSurface(bay.scene),
    toys = sandToys(bay.scene, art.apronHeight),
    aimAt = new T.Vector3(),
    v = new T.Vector3(),
    cursor = new T.Vector2(),
    pointer = new T.Vector2();
  const leafModel = leafSailboat();
  bay.scene.add(leafModel);
  let followLeaf = false,
    leafArrival = -1;
  let model,
    tool = 0,
    walking = false,
    portrait = false,
    look = 0,
    swing = 1,
    pulse = 0,
    time = 0,
    held = false,
    poolsSeen = 0,
    earnedHere = false,
    dirty = false;
  const night = () => ["night", "aurora", "fireflies", "meteors"].includes(readSky());
  function start() {
    model = sandSculpt(load());
    followLeaf = false;
    leafArrival = -1;
    cursor.set(0, 0.94);
    tool = 0;
    walking = false;
    held = false;
    look = 0.23;
    swing = 0.19;
    pulse = time = 0;
    poolsSeen = 0;
    earnedHere = false;
    dirty = false;
    toys.reset();
    art.update(model, night(), true);
    update(0);
    hint("试试倒扣沙桶，再挖一条通往贝壳池的水沟");
    refresh();
  }
  function persist() {
    if (!dirty) return;
    try {
      localStorage.setItem(key, JSON.stringify(model.serialise()));
      dirty = false;
    } catch {
      hint("这台设备的沙堡草稿没能存下");
    }
  }
  function stop() {
    end();
    persist();
  }
  function choose(i) {
    end();
    tool = i;
    followLeaf = false;
    walking = false;
    hint(sandModes[i]);
    refresh();
  }
  function apply(x, z) {
    if (!model.stamp(x, z, tool)) return false;
    pulse = 1;
    dirty = true;
    return true;
  }
  function beginAt(x, z) {
    end();
    cursor.set(x, z);
    pointer.copy(cursor);
    model.checkpoint();
    held = true;
    apply(x, z);
    tone(tool === 1 ? 246.94 : 329.63, 0, 0.095);
    refresh();
  }
  function main() {
    if (walking) {
      view();
      return;
    }
    beginAt(cursor.x, cursor.y);
    end();
  }
  function end() {
    if (!held) return;
    held = false;
    persist();
  }
  function mark(ray, phase) {
    if (walking) return false;
    const hit = ray.intersectObject(art.mesh, false)[0];
    if (!hit) {
      if (phase === "move") end();
      return false;
    }
    const { x, z } = hit.point;
    cursor.set(x, z);
    if (phase === "down") {
      beginAt(x, z);
      return true;
    }
    if (!held || tool === 1 || tool === 2) return false;
    const d = pointer.distanceTo(cursor);
    if (d > 1.25) {
      end();
      return false;
    }
    const step = tool === 3 ? 0.095 : 0.115,
      n = Math.floor(d / step);
    for (let i = 0; i < n; i++) {
      const f = step / pointer.distanceTo(cursor);
      pointer.lerp(cursor, f);
      apply(pointer.x, pointer.y);
    }
    return true;
  }
  function guide() {
    end();
    if (walking) walking = false;
    if (!model.guide()) {
      hint("水沟已经通到两个贝壳池，试试涨潮");
      return;
    }
    dirty = true;
    persist();
    art.update(model, night());
    hint("接好一段水沟 · " + model.guided + " / 10");
    refresh();
  }
  function undo() {
    end();
    if (!model.restore()) return;
    dirty = true;
    persist();
    poolsSeen = 0;
    art.update(model, night(), true);
    hint("回到刚才的沙面");
    refresh();
  }
  function tide() {
    end();
    if (model.startTide()) {
      poolsSeen = 0;
      tone(220, 0, 0.23);
      hint("潮水来了，看看它从哪里流进沙滩");
      refresh();
    }
  }
  function view() {
    end();
    walking = !walking;
    followLeaf = false;
    refresh();
    hint(walking ? "拖动看看沙堡和海湾" : "点沙面试试手里的工具");
  }
  function pan(dx, dy) {
    if (walking) {
      look -= dx * 0.006;
      swing = T.MathUtils.clamp(swing + dy * 0.003, 0.11, 1.03);
    }
  }
  function launch(side) {
    end();
    if (!model.launchLeaf(side)) {
      hint("海边水还浅，再等潮水来一点");
      return;
    }
    closePanel();
    leafArrival = -1;
    hint("叶船已放到海边，潮来时会顺水漂");
    refresh();
  }
  function leafBook() {
    end();
    showPanel(
      "放一只叶船",
      '<div class="track-actions"><button data-sand-launch="0">放在青贝池的水沟口</button><button data-sand-launch="1">放在橙贝池的水沟口</button><button data-follow-leaf>跟着叶船</button></div>',
    );
    document
      .querySelectorAll("[data-sand-launch]")
      .forEach((b) => (b.onclick = () => launch(Number(b.dataset.sandLaunch))));
    const follow = document.querySelector("[data-follow-leaf]");
    follow.disabled = !model.leaf;
    follow.onclick = () => {
      closePanel();
      walking = followLeaf = true;
      hint("跟着叶船，看看水沟通向哪里");
      refresh();
    };
  }
  function chart() {
    end();
    showPanel(
      "我的沙堡图",
      '<div class="flight-chart"><canvas aria-label="沙堡高度和潮水图"></canvas><div class="track-actions"><button data-sand-photo>拍沙堡明信片</button><a class="save-art" download="月牙湾沙堡.png">保存沙堡图</a></div></div>',
    );
    const el = document.querySelector(".flight-chart"),
      c = el.querySelector("canvas");
    sandChart(c, model, night());
    el.querySelector("a").href = c.toDataURL("image/png");
    el.querySelector("button").onclick = () => {
      closePanel();
      photo("sandcastle");
    };
  }
  function keyAction(k) {
    if (k === " " || k === "e") {
      main();
      return;
    }
    if (k === "z") {
      undo();
      return;
    }
    if (walking) return;
    const s = 0.15;
    if (k === "arrowleft") cursor[portrait ? "y" : "x"] += portrait ? s : -s;
    if (k === "arrowright") cursor[portrait ? "y" : "x"] += portrait ? -s : s;
    if (k === "arrowup") cursor[portrait ? "x" : "y"] -= s;
    if (k === "arrowdown") cursor[portrait ? "x" : "y"] += s;
    cursor.clamp(
      new T.Vector2(-halfX + 0.22, -halfZ + 0.22),
      new T.Vector2(halfX - 0.22, halfZ - 0.22),
    );
  }
  function update(dt) {
    time += dt;
    pulse = Math.max(0, pulse - dt * 2.8);
    const before = model.revision;
    const done = model.advance(dt),
      wet = model.touches.filter(Boolean).length;
    if (before !== model.revision) dirty = true;
    if (wet > poolsSeen) {
      poolsSeen = wet;
      tone(wet === 1 ? 587.33 : 783.99, 0, 0.24);
      hint(wet === 1 ? "潮水流进了第一个贝壳池" : "两个贝壳池都接到了潮水");
      refresh();
    }
    if (
      !earnedHere &&
      model.tide.cycle >= 9 &&
      wet === 2 &&
      model.highTower()
    ) {
      earnedHere = true;
      stamp("sandcastle");
      hint("两池进水，沙塔还站着！");
    }
    if (done) {
      persist();
      hint("退潮了，可以看看沙堡和沟里的水");
      refresh();
    }
    const leaf = model.leaf;
    leafModel.visible = !!leaf;
    if (leaf) {
      leafModel.position.set(
        leaf.x,
        leaf.y + (leaf.afloat ? 0.005 * Math.sin(time * 3.9) : 0),
        leaf.z,
      );
      leafModel.rotation.set(
        leaf.afloat ? 0.035 * Math.sin(time * 3.3) : 0,
        leaf.h,
        leaf.afloat ? 0.049 * Math.sin(time * 2.8) : 0,
        "YXZ",
      );
      if (leaf.arrived >= 0 && leaf.arrived !== leafArrival) {
        leafArrival = leaf.arrived;
        tone(698.46, 0, 0.24);
        tone(880, 0.16, 0.23);
        hint("叶船漂到" + (leaf.arrived === 0 ? "青" : "橙") + "贝池了");
      }
    }
    art.update(model, night());
    toys.update(model, tool, cursor.x, cursor.y, pulse, walking, time);
    bay.frame(time, aimAt, 0);
  }
  function camera(pos, aim, aspect) {
    portrait = aspect < 0.86;
    if (followLeaf && walking && model.leaf) {
      const s = model.leaf,
        d = Math.max(1, 0.6 / aspect) * 1.72;
      aim.set(s.x, s.y + 0.09, s.z);
      pos
        .copy(aim)
        .add(v.set(Math.sin(look) * d, 0.5 + swing * d, Math.cos(look) * d));
    } else if (walking) {
      const tower = model.towers.at(-1) ?? [0, 0.7];
      aim.set(tower[0], model.bed[site(...tower)] + 0.08, tower[1]);
      const d = Math.max(1, 0.61 / aspect) * 2.62;
      pos
        .copy(aim)
        .add(v.set(Math.sin(look) * d, 0.43 + swing * d, Math.cos(look) * d));
    } else if (portrait) {
      aim.set(innerWidth <= 350 ? 0.52 : -0.2, 0.34, 0);
      pos
        .copy(aim)
        .add(
          v.set(4.33, 7.77, 0.02).multiplyScalar(Math.max(1, 0.82 / aspect)),
        );
    } else {
      aim.set(0, 0.38, innerHeight < 460 ? 0.37 : 0);
      pos
        .copy(aim)
        .add(v.set(0.02, 6.82, 5.15).multiplyScalar(Math.max(1, 1.4 / aspect)));
    }
  }
  function read(cam) {
    const project = (x, z) =>
      v.set(x, model.bed[site(x, z)], z).project(cam).toArray().slice(0, 2);
    return {
      tool,
      walking,
      followLeaf,
      leaf: model.leaf
        ? {
            x: model.leaf.x,
            z: model.leaf.z,
            meters: model.leaf.meters,
            arrived: model.leaf.arrived,
            afloat: model.leaf.afloat,
          }
        : null,
      tide: model.tide.cycle,
      wet: [...model.touches],
      highTower: model.highTower(),
      towers: model.towers.map((p) => [...p]),
      guided: model.guided,
      brushes: model.brushes,
      night: night(),
      shifted: model.shifted,
      awarded: earnedHere,
      landmark: project(0, 0.94),
      pools: pools.map(([x, z]) => project(x, z)),
      cursor: [cursor.x, cursor.y],
      extents: [
        [-2.95, -2.04],
        [2.95, -2.04],
        [2.95, 2.08],
        [-2.95, 2.08],
      ].map(([x, z]) => project(x, z)),
    };
  }
  return {
    scene: bay.scene,
    start,
    stop,
    update,
    camera,
    mark,
    end,
    pan,
    key: keyAction,
    main,
    tide,
    guide,
    undo,
    view,
    chart,
    leafBook,
    choose,
    read,
    get mode() {
      return tool;
    },
    get walking() {
      return walking;
    },
    get cycling() {
      return model.tide.cycle >= 0;
    },
    get canUndo() {
      return model.canUndo;
    },
    get guided() {
      return model.guided;
    },
  };
}
