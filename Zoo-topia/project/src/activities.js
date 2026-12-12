import * as T from "three";
import {
  carrot,
  flower,
  star,
  chime,
  paperBoat,
  markerRing,
  wateringCan,
  musicCase,
} from "./rebuilt/objects.js";
import { riverZ as creekZ } from "./rebuilt/garden.js";
import { newStamps } from "./rebuilt/play-stations.js";

export const stamps = [
  ["wheel", "云端观星", "ferris-wheel"],
  ["carousel", "木马骑士", "heart"],
  ["coaster", "山谷小火车", "mountain"],
  ["tree", "树冠风铃", "bell"],
  ["garden", "蝴蝶朋友", "flower-2"],
  ["water", "小小园丁", "droplet"],
  ["harvest", "胡萝卜篮", "carrot"],
  ["feed", "溪边野餐", "rabbit"],
  ["boat", "纸船船长", "sailboat"],
  ["heart", "爱心亮灯", "heart"],
  ["music", "客厅音乐盒", "music-2"],
  ["composer","纸带作曲家","music-2"],
  ["bookmaker","游园小作家","book-open"],
  ["museum", "星空守护者", "star"],
  ...newStamps,
  ["cruise", "星河船票", "ship"],
  ["riverpost", "河岸小邮差", "stamp"],
  ["plane", "云端飞行", "plane"],
  ["balloonride", "风里的旅行家", "balloon"],
  ["motortrail","摩托旅行家","flag"],
  ["weatherflight","云间气象员","wind"],
  ["flightlesson", "彩环飞行员", "plane"],
  ["picnic", "野餐合影", "camera"],
  ["leafpress", "树叶收藏家", "leaf"],
  ["clouds", "云朵收藏", "sparkles"],
  ["bus", "兔芽校巴乘客", "bus-front"],
  ["screen", "绘本放映员", "clapperboard"],
];
const notes = [523.25, 659.25, 783.99];
export function makeActivities(host) {
  const {
    outdoors,
    roomGarden,
    roomMuseum,
    groundY,
    makeButterfly,
    makeRabbit,
  } = host;
  const entities = [],
    moving = [],
    growers = [],
    boats = [],
    flights = [];
  const can = wateringCan();
  outdoors.add(can);
  can.visible = false;
  const droplets = new T.InstancedMesh(
    new T.SphereGeometry(0.029, 8, 6),
    new T.MeshStandardMaterial({
      color: "#8ddedc",
      roughness: 0.21,
      metalness: 0.18,
    }),
    32,
  );
  const drop = new T.Object3D();
  outdoors.add(droplets);
  droplets.visible = false;
  const waterSpot = new T.Vector3();

  let game = null,
    chosen = null,
    treeProgress = 0,
    waterAnim = 0,
    musicTimer = 0;
  const v = new T.Vector3();
  const sites = {
    garden: [-10, 9.7],
    water: [-11.6, 12.6],
    harvest: [-14, 16.2],
    feed: [10.4, 15.8],
    boat: [7.6, 18.4],
  };
  function place(obj, scene, x, y, z) {
    obj.position.set(x, y, z);
    scene.add(obj);
    return obj;
  }
  function outside(obj, x, z, h = 0) {
    return place(obj, outdoors, x, groundY(x, z) + h, z);
  }
  function entity(id, node, r = 0.65) {
    const e = { id, node, r };
    entities.push(e);
    return e;
  }
  const gardenButterflies = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.399,
      x = -10 + Math.cos(a) * 1.55,
      z = 9.7 + Math.sin(a) * 1.05;
    const b = outside(
      makeButterfly(["#f4a431", "#af7ade", "#6fa6d6", "#ef8e9a", "#fff2ac"][i]),
      x,
      z,
      1.65,
    );
    const e = entity("garden", b, 0.6);
    gardenButterflies.push(e);
    moving.push({ e, base: b.position.clone(), i });
  }
  const carrots = [];
  for (let i = 0; i < 6; i++) {
    const c = outside(
      carrot(),
      -15 + (i % 3) * 0.85,
      16.2 + Math.floor(i / 3) * 0.86,
    );
    carrots.push(entity("harvest", c, 0.5));
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.399;
    const f = outside(
      flower(["#f7a0aa", "#e8b857", "#c393df"][i % 3]),
      -11.6 + Math.cos(a) * 0.9,
      12.6 + Math.sin(a) * 0.75,
    );
    f.scale.setScalar(0.44);
    growers.push(entity("water", f, 0.5));
  }
  const buddy = outside(makeRabbit("#ecd5b9"), 10.4, 15.8);
  buddy.rotation.y = 0.6;
  entity("feed", buddy, 1);
  const sail = place(paperBoat(), outdoors, 7.6, -0.23, creekZ(7.6));
  entity("boat", sail, 0.8);
  const box = musicCase();
  const ballerina = makeRabbit("#fff0d1");
  ballerina.scale.setScalar(0.43);
  ballerina.position.y = 0.51;
  box.add(ballerina);
  place(box, roomGarden, 1.7, 0.03, -0.3);
  entity("music", box, 1);
  const sky = new T.Group();
  place(sky, roomMuseum, 0, 0.1, -0.1);
  const stars = [];
  const chart = [
    [-1.85, 2.15],
    [-0.64, 3.55],
    [1.37, 2.85],
  ];
  chart.forEach(([x, y], i) => {
    const s = star(["#ffd678", "#ffae85", "#adccff"][i]);
    place(s, sky, x, y, 0);
    s.scale.setScalar(0.63);
    stars.push(entity("museum", s, 0.6));
  });
  const lineGeo = new T.BufferGeometry().setFromPoints(
    chart.map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  const line = new T.Line(
    lineGeo,
    new T.LineBasicMaterial({ color: 0xffe389 }),
  );
  sky.add(line);
  line.visible = false;
  const canopyStars = new T.Group();
  roomMuseum.add(canopyStars);
  for (let i = 0; i < 55; i++) {
    const a = i * 2.4,
      h = 0.5 + (i % 11) * 0.13,
      r = 2.4 + (i % 7) * 0.65;
    const s = star(i % 2 ? "#ffe4a0" : "#fff4cd");
    s.scale.setScalar(0.1 + (i % 4) * 0.046);
    place(s, canopyStars, Math.sin(a) * r, 4.7 + h, Math.cos(a) * r - 2.2);
  }
  canopyStars.visible = host.has("museum");
  line.visible = canopyStars.visible;
  sky.visible = canopyStars.visible;
  const chimes = [];
  for (let i = 0; i < 3; i++) {
    const b = chime(["#e5bc66", "#93c8ac", "#d7a0a7"][i]);
    const p = host.tree.userData.path([0.3, 0.62, 0.94][i]);
    host.tree.add(b);
    b.position.copy(p);
    b.position.y += 1.8;
    chimes.push(entity("tree", b, 0.7));
  }
  const ring = markerRing();
  host.scene.add(ring);
  ring.visible = false;
  function reset() {
    game = null;
    chosen = null;
    sky.visible = host.has("museum");
    ring.visible = false;
    host.hud("");
  }
  function mark(id) {
    host.stamp(id);
    host.chord();
    host.spark(host.avatar.position.clone().add(new T.Vector3(0, 1, 0)));
    reset();
    host.refresh();
  }
  function opts() {
    if (!game) return [];
    const list =
      {
        garden: gardenButterflies,
        harvest: carrots,
        water: growers,
        museum: stars,
        tree: chimes,
      }[game.id] || [];
    return list.filter((e, i) => !game.done.has(i) && e.node.visible);
  }
  function focus() {
    if (!game) return;
    chosen = opts()[0];
    if (chosen) {
      chosen.node.getWorldPosition(v);
      ring.position.copy(v);
      ring.position.y += game.id === "harvest" ? 0.1 : -0.25;
      ring.visible = true;
    }
  }
  function label() {
    if (!game) return "";
    const [desc, total] = {
      garden: ["和蝴蝶打招呼", 3],
      harvest: ["拔胡萝卜", 3],
      water: ["给花浇水", 3],
      museum: ["点亮星星", 3],
      tree: ["摇响风铃", 3],
    }[game.id] || ["", 0];
    return desc + " · " + game.done.size + " / " + total;
  }
  function start(id) {
    reset();
    if (id === "feed") {
      if (!host.has("harvest")) {
        host.say("小兔子饿啦！去小菜园拔三根胡萝卜吧。");
        return;
      }
      buddy.rotation.y = Math.atan2(
        host.avatar.position.x - buddy.position.x,
        host.avatar.position.z - buddy.position.z,
      );
      host.say("小兔子捧着胡萝卜，送给你一颗溪边星。");
      const c = carrot();
      c.scale.setScalar(0.65);
      c.position.set(0.21, 0.62, 0.34);
      if (!buddy.getObjectByName("picnic-carrot")) {
        c.name = "picnic-carrot";
        buddy.add(c);
      }
      mark("feed");
      return;
    }
    if (id === "boat") {
      const b = paperBoat();
      outdoors.add(b);
      boats.push({ b, t: 0 });
      host.say("纸船出发啦，看看它从哪块桥洞下穿过！");
      mark("boat");
      return;
    }
    if (id === "music") {
      const song=host.playMelody([523,659,784,659,587,698,784,1046]);
      musicTimer=song?.duration??4;
      host.say(song?"小兔正随着《"+song.title+"》跳舞。":"音乐盒里的小兔子跟着旋律跳起舞。");
      mark("music");
      return;
    }
    if (id === "museum") {
      const missing = [
        ["tree", "树屋风铃"],
        ["wheel", "摩天轮观星"],
        ["feed", "溪边野餐"],
      ].filter(([k]) => !host.has(k));
      if (missing.length) {
        host.say("星图还缺线索：" + missing.map((v) => v[1]).join("、"));
        host.hint("到树屋、摩天轮和溪边各收集一颗星");
        return;
      }
      sky.visible = true;
      line.visible = false;
      canopyStars.visible = false;
    }
    if (id === "tree") {
      treeProgress = 0;
      host.setTree(true);
    }
    game = { id, done: new Set() };
    if (id === "harvest")
      carrots.forEach((e) => {
        e.node.visible = true;
      });
    if (id === "water") growers.forEach((e) => e.node.scale.setScalar(0.44));
    if (id === "garden")
      gardenButterflies.forEach((e) => {
        e.node.visible = true;
      });
    if (id === "museum") stars.forEach((e) => e.node.scale.setScalar(0.63));
    host.hud(id === "tree" ? "沿栈道向上，找到三只风铃" : label());
    focus();
    host.refresh();
  }
  function act(target = chosen) {
    if (!game || !target || target.id !== game.id) return false;
    const arr = {
      garden: gardenButterflies,
      water: growers,
      harvest: carrots,
      museum: stars,
      tree: chimes,
    }[game.id];
    const i = arr.indexOf(target);
    if (i < 0 || game.done.has(i)) return true;
    if (
      game.id === "tree" &&
      Math.abs(treeProgress - [0.3, 0.62, 0.94][i]) > 0.095
    ) {
      host.say("沿着栈道再往上走一点，就到风铃了。");
      return true;
    }
    if (game.id === "harvest") {
      target.node.visible = false;
      const c = target.node.clone();
      c.visible = true;
      outdoors.add(c);
      flights.push({
        node: c,
        origin: c.position.clone(),
        type: "carrot",
        age: 0,
      });
    }
    if (game.id === "garden") {
      target.node.userData.flyUntil = performance.now() + 4000;
      host.say(
        [
          "蝴蝶停在你的手心，又飞回了花丛。",
          "它轻轻拍了拍翅膀。",
          "第三位蝴蝶朋友来啦！",
        ][game.done.size],
      );
    }
    if (game.id === "water") {
      target.node.userData.growing = true;
      target.node.getWorldPosition(waterSpot);
      waterAnim = 1.6;
      can.visible = droplets.visible = true;
    }
    if (game.id === "museum") target.node.scale.setScalar(0.97);
    if (game.id === "tree") target.node.userData.ringAt = performance.now();
    game.done.add(i);
    target.node.getWorldPosition(v);
    host.spark(v);
    host.tone(notes[game.done.size - 1]);
    if (game.done.size >= 3) {
      const id = game.id;
      if (id === "museum") {
        line.visible = true;
        canopyStars.visible = true;
        host.say("三颗星连成了小兔星座，抬头看看金树上的星光！");
      }
      if (id === "tree") {
        host.say("三只风铃唱完了，树冠星落进了手册。");
        host.setTree(false);
      }
      if (id === "water") host.say("花朵喝饱了水，一起开花啦！");
      if (id === "harvest") host.say("装满一篮胡萝卜！可以去溪边找小兔子了。");
      mark(id);
      return true;
    }
    focus();
    host.hud(label());
    host.refresh();
    return true;
  }
  function cancel() {
    if (game?.id === "tree") host.setTree(false);
    reset();
    host.refresh();
  }
  return {
    start,
    act,
    cancel,
    sites,
    entities,
    get floatingBoat() {
      return boats.at(-1)?.b;
    },
    get active() {
      return game?.id;
    },
    get chosen() {
      return chosen;
    },
    get treeProgress() {
      return treeProgress;
    },
    setTreeProgress(p) {
      treeProgress = p;
    },
    update(dt, t, racing = false) {
      sail.visible = !racing;
      for (const { e, base, i } of moving) {
        const b = e.node;
        b.position.copy(base);
        b.position.x += 0.54 * Math.sin(t * 0.68 + i * 2);
        b.position.y += 0.32 * Math.cos(t * 0.96 + i);
        b.position.z += 0.37 * Math.cos(t * 0.75 + i * 1.7);
        b.rotation.y = Math.cos(t * 0.68 + i);
        const remaining = (b.userData.flyUntil - performance.now()) / 4000;
        if (remaining > 0) {
          const f = 1 - remaining;
          b.position
            .copy(host.avatar.position)
            .add(
              new T.Vector3(
                0.37 + Math.sin(f * 5) * f,
                1.11 + Math.sin(f * Math.PI) * 0.5 + f * 0.5,
                0.18 + f * 0.58,
              ),
            );
          b.position.lerp(base, Math.max(0, f - 0.67) * 3);
        }
        b.userData.update?.(t + i);
      }
      buddy.userData.update?.(t, 0.02);
      for (const e of growers)
        if (e.node.userData.growing) {
          e.node.scale.lerp(
            new T.Vector3(1.35, 1.35, 1.35),
            1 - Math.exp(-dt * 3),
          );
          if (e.node.scale.y > 1.33) e.node.userData.growing = false;
        }
      if (waterAnim > 0) {
        waterAnim = Math.max(0, waterAnim - dt);
        const f = 1 - waterAnim / 1.6;
        can.position.copy(waterSpot).add(new T.Vector3(-0.65, 0.95, 0));
        can.rotation.z = -0.73 * Math.sin(f * Math.PI);
        can.updateMatrixWorld();
        const nozzle = can.localToWorld(new T.Vector3(0.54, 0.53, 0));
        for (let i = 0; i < 32; i++) {
          const v = (i / 32 + f * 2.5) % 1;
          drop.position.copy(nozzle);
          drop.position.x += v * 0.19 + Math.sin(i * 4) * v * 0.13;
          drop.position.z += Math.cos(i * 3.2) * v * 0.1;
          drop.position.y -= 0.03 + v * v * 0.98;
          drop.scale.set(0.68, 1.55, 0.68);
          drop.updateMatrix();
          droplets.setMatrixAt(i, drop.matrix);
        }
        droplets.instanceMatrix.needsUpdate = true;
        droplets.frustumCulled = false;
        if (waterAnim === 0) can.visible = droplets.visible = false;
      }
      for (const ch of chimes) {
        const age =
          (performance.now() - (ch.node.userData.ringAt || -99999)) / 1000;
        if (age < 1.5)
          ch.node.rotation.z = Math.sin(age * 17) * 0.34 * Math.exp(-age * 2.8);
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.age += dt;
        const k = Math.min(1, f.age / 0.85);
        f.node.position.lerpVectors(
          f.origin,
          host.avatar.position.clone().add(new T.Vector3(0, 0.65, 0)),
          k,
        );
        f.node.position.y += Math.sin(k * Math.PI) * 1.25;
        f.node.rotation.z = k * 1.7;
        if (k === 1) {
          outdoors.remove(f.node);
          flights.splice(i, 1);
        }
      }

      if (musicTimer > 0) {
        musicTimer -= dt;
        ballerina.rotation.y += dt * 3;
        ballerina.position.y = 0.55 + 0.09 * Math.abs(Math.sin(t * 6));
      }
      for (let i = boats.length - 1; i >= 0; i--) {
        const o = boats[i];
        o.b.visible = !racing;
        o.t += dt * 0.105;
        const f = o.t;
        const x = 7.7 - 10 * f;
        o.b.position.set(
          x,
          -0.23 + 0.045 * Math.sin(t * 3),
          creekZ(x) + 0.25 * Math.sin(f * 5),
        );
        o.b.rotation.y = -0.24 * Math.cos(f * 3);
        o.b.rotation.z = 0.06 * Math.sin(t * 2.1);
        if (f > 1.2) {
          outdoors.remove(o.b);
          boats.splice(i, 1);
        }
      }
      if (game && chosen) {
        chosen.node.getWorldPosition(v);
        ring.position.copy(v);
        ring.position.y -= game.id === "harvest" ? 0 : 0.28;
        ring.rotation.y = t;
        ring.scale.setScalar(0.9 + Math.sin(t * 3) * 0.1);
      }
      if (canopyStars.visible)
        canopyStars.rotation.y = Math.sin(t * 0.15) * 0.055;
    },
  };
}
