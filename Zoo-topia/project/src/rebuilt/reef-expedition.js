import * as T from "three";
import {
  newReefPilot,
  diveSpots,
  creaturePosition,
  sandHeight,
} from "./reef-pilot.js";
import { reefAnimals } from "./reef-animals.js";
import { makeReefSub } from "./reef-submersible.js";
import { notes, logSighting, fieldCards } from "./reef-field-cards.js";
import { makeReefWater } from "./reef-water.js";
const speeds = ["停桨", "慢航", "巡航"],
  names = ["海龟", "水母", "蓝点鳐"];
const tones = [493.88, 659.25, 392.0],
  historyKey = "zoo-topia.reef-log.v1";
function readLog() {
  try {
    const a = JSON.parse(localStorage.getItem(historyKey));
    return (Array.isArray(a) ? a : []).filter(
      (n, i, a) => Number.isInteger(n) && n >= 0 && n < 3 && a.indexOf(n) === i,
    );
  } catch {
    return [];
  }
}
function scope(canvas, s, echoes) {
  const ctx = canvas.getContext("2d"),
    w = canvas.width,
    scale = w / 300;
  ctx.save();
  ctx.scale(scale, scale);
  const c = 150,
    r = 113,
    meters = 28;
  ctx.clearRect(0, 0, 300, 300);
  ctx.fillStyle = "#183f44";
  ctx.beginPath();
  ctx.arc(c, c, 144, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c6b986";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#174a4b";
  ctx.fillRect(0, 0, 300, 300);
  ctx.strokeStyle = "#629b89";
  ctx.lineWidth = 1.3;
  for (const rad of [0.33, 0.67, 1]) {
    ctx.beginPath();
    ctx.arc(c, c, r * rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + r * Math.sin(a), c + r * Math.cos(a));
    ctx.stroke();
  }
  function project(x, z) {
    const dx = x - s.x,
      dz = z - s.z;
    return [
      c - ((dx * Math.cos(s.heading) - dz * Math.sin(s.heading)) * r) / meters,
      c - ((dx * Math.sin(s.heading) + dz * Math.cos(s.heading)) * r) / meters,
    ];
  }
  if (s.wave) {
    const [x, y] = project(s.wave.x, s.wave.z);
    ctx.strokeStyle = "#a4e7cf";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, (r * s.wave.r) / meters, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const e of echoes) {
    if (!e || s.time - e.at > 32) continue;
    const [x, y] = project(e.x, e.z);
    ctx.fillStyle = ["#c4e1a1", "#ffc4ef", "#b3dff3"][e.i];
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 19px system-ui";
    ctx.fillText(String(e.i + 1), x + 7, y - 4);
  }
  ctx.fillStyle = "#fff0b4";
  ctx.beginPath();
  ctx.moveTo(c, c - 9);
  ctx.lineTo(c + 6, c + 5);
  ctx.lineTo(c - 6, c + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#f6e7ba";
  ctx.textAlign = "center";
  ctx.font = "bold 19px system-ui";
  ctx.fillText("艇首", 150, 29);
  ctx.fillText("深 " + (-s.y).toFixed(1) + " 米", 150, 281);
  ctx.restore();
}
export function makeReefExpedition({
  avatar,
  refresh,
  hint,
  stamp,
  photo,
  getPhoto,
  tone,
  showPanel,
  closePanel,
  readSky,
}) {
  const art = makeReefWater(),
    animals = reefAnimals(art.scene),
    boat = makeReefSub(),
    v = new T.Vector3();
  art.scene.add(boat.root);
  let originalAvatar;
  const eye = new T.Vector3();
  let sim,
    night = false,
    cockpit = false,
    lights = true,
    watch = -1,
    watchedSince = 0,
    panYaw = 0,
    panPitch = 0,
    shot = null,
    shotRecord = null,
    log = [],
    echoes = [],
    panel = null,
    radar = null,
    lastDial = -10,
    can = false,
    pingBusy = false;
  function start() {
    originalAvatar = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      quaternion: avatar.quaternion.clone(),
      scale: avatar.scale.clone(),
      visible: avatar.visible,
    };
    boat.root.add(avatar);
    avatar.scale.setScalar(0.48);
    avatar.position.set(0, 0.56, 0.21);
    avatar.rotation.set(0, 0, 0);
    avatar.userData.sit?.(true);
    sim = newReefPilot();
    night = ["night", "aurora", "fireflies", "meteors"].includes(readSky());
    art.mode(night);
    cockpit = false;
    lights = true;
    watch = -1;
    panYaw = panPitch = 0;
    shot = null;
    log = [...new Set([...readLog(),...diveSpots.flatMap((q,i)=>getPhoto(q.photo)?[i]:[])])];
    echoes = [];
    can = false;
    pingBusy = false;
    lastDial = -10;
    panel = document.createElement("div");
    panel.className = "reef-instrument";
    radar = document.createElement("canvas");
    radar.width = radar.height = 300;
    radar.setAttribute("aria-label", "前向声呐和潜水深度");
    panel.append(radar);
    document.body.append(panel);
    scope(radar, sim.s, echoes);
    hint("打开海图选一处海域，或自己调桨潜航");
    refresh();
    update(0, 0, {});
  }
  function stop() {
    if (originalAvatar) {
      originalAvatar.parent.add(avatar);
      avatar.position.copy(originalAvatar.position);
      avatar.quaternion.copy(originalAvatar.quaternion);
      avatar.scale.copy(originalAvatar.scale);
      avatar.visible = originalAvatar.visible;
      avatar.userData.sit?.(false);
      originalAvatar = null;
    }
    shot = null;
    panel?.remove();
    panel = radar = null;
  }
  function guide(i) {
    closePanel();
    watch = -1;
    shot = null;
    sim.course(i);
    hint(
      i < 0
        ? "沿海图返航，回到接应船"
        : "驶向" + diveSpots[i].name + " · 随时可以接管",
    );
    refresh();
  }
  function sonar() {
    if (watch >= 0) {
      snap();
      return;
    }
    if (!sim.ping()) return;
    tone(740, 0, 0.16);
    hint("声波扩散中，留意仪表上的回响");
    refresh();
  }
  function gear() {
    if (watch >= 0) return;
    sim.throttle((sim.s.order + 1) % 3);
    hint("螺旋桨 · " + speeds[sim.s.order]);
    refresh();
  }
  function steer() {
    sim.throttle(1);
    hint("已接管 · 左右转舵，上下调深");
    refresh();
  }
  function view() {
    if (watch >= 0) {
      watch = -1;
      shot = null;
    } else cockpit = !cockpit;
    panYaw = panPitch = 0;
    hint(cockpit ? "驾驶舱 · 两只表分别显示深度和水舱" : "回到艇外看海");
    refresh();
  }
  function observe(i = sim.s.sight) {
    if (!sim.canWatch(i)) {
      hint("再靠近一些，和它潜到差不多的深度");
      return;
    }
    sim.throttle(0);
    watch = i;
    watchedSince = sim.s.time;
    panYaw = panPitch = 0;
    hint(notes[i]);
    refresh();
  }
  function snap() {
    if (watch < 0) return;
    if (sim.s.time - watchedSince < 0.6) {
      hint("观察窗正在对准，稍等一下再拍");
      return;
    }
    shot = diveSpots[watch].photo;
    shotRecord = { depth: -sim.s.y, night };
    photo(shot);
  }
  function beginPhotoSave(kind){
    if(shot!==kind)return null;
    const record=shotRecord,i=diveSpots.findIndex(q=>q.photo===kind);
    shot=null;
    return ok=>{
      if(!ok)return;
      if(record)logSighting(i,record);
      log=[...new Set([...readLog(),...log,i])];
      try{localStorage.setItem(historyKey,JSON.stringify(log));}catch{}
      if(log.length===3)stamp("reefsub");
      if(panel?.isConnected){hint(diveSpots[i].animal+"的照片已收好");refresh();}
    };
  }
  function pan(dx, dy) {
    panYaw -= dx * 0.005;
    panPitch = T.MathUtils.clamp(panPitch + dy * 0.0035, -0.41, 0.43);
  }
  function book() {
    showPanel(
      "泡泡号潜航海图",
      '<div class="reef-book"><div class="reef-scope"><canvas width="520" height="520" aria-label="声呐回响"></canvas><div data-reef-stops></div></div><div class="track-actions"><button data-reef-night></button><button data-reef-lights></button><button data-reef-cards>我的海底观察卡</button><button data-reef-home>回到接应船</button></div></div>',
    );
    const root = document.querySelector(".reef-book");
    scope(root.querySelector("canvas"), sim.s, echoes);
    root.querySelector("[data-reef-cards]").onclick = () =>
      fieldCards(showPanel, book, getPhoto);
    const list = root.querySelector("[data-reef-stops]");
    diveSpots.forEach((q, i) => {
      const row = document.createElement("div"),
        btn = document.createElement("button"),
        info = document.createElement("span"),
        p = getPhoto(q.photo);
      btn.textContent = "驶向" + q.name;
      btn.onclick = () => guide(i);
      info.textContent =
        i +
        1 +
        " · " +
        q.animal +
        "　水深 " +
        (-q.y).toFixed(1) +
        " 米" +
        (log.includes(i) ? " ✓" : "");
      row.append(btn, info);
      if (p) {
        const img = new Image();
        img.src = p;
        img.alt = q.animal + "的观察照";
        row.prepend(img);
      }
      list.append(row);
    });
    const b = root.querySelector("[data-reef-night]");
    b.textContent = night ? "换成晨光浅海" : "去月光海湾";
    b.onclick = () => {
      night = !night;
      art.mode(night);
      closePanel();
      hint(night ? "月光洒进海里" : "晨光透过水面");
      refresh();
    };
    const l = root.querySelector("[data-reef-lights]");
    l.textContent = lights ? "关闭艇灯" : "打开艇灯";
    l.onclick = () => {
      lights = !lights;
      book();
    };
    root.querySelector("[data-reef-home]").onclick = () => guide(-1);
  }
  function key(k) {
    if (k === " " || k === "e") sonar();
  }
  function pick(ray) {
    if (watch >= 0) return;
    const hit = ray.intersectObjects(
      animals.group.map((a) => a.root),
      true,
    )[0];
    if (!hit) return;
    for (let o = hit.object; o; o = o.parent) {
      const i = animals.group.findIndex((a) => a.root === o);
      if (i >= 0) {
        observe(i);
        return;
      }
    }
  }
  function update(dt, _, axes = {}) {
    const s = sim.s,
      before = s.guide;
    const events = sim.step(dt, watch >= 0 ? {} : axes);
    for (const e of events) {
      if (e.type === "echo") {
        const p = creaturePosition(e.index, s.time);
        echoes[e.index] = { ...p, i: e.index, at: s.time };
        tone(tones[e.index], 0, 0.13);
        hint(
          "收到回响 · " +
            names[e.index] +
            "方向约 " +
            Math.round(e.range) +
            " 米",
        );
      } else {
        hint(
          e.index === -1
            ? "回到接应船了，可以继续探索"
            : "慢慢停稳了 · 看看" + diveSpots[e.index].animal,
        );
      }
    }
    animals.update(s.time, eye);
    avatar.visible = watch < 0 && !cockpit;
    avatar.userData.update?.(s.time, 0, true);
    boat.root.visible = watch < 0;
    boat.update(s, dt, cockpit, lights);
    art.update(s, dt);
    if (s.time - lastDial > 0.12 && radar) {
      lastDial = s.time;
      scope(radar, s, echoes);
      panel.hidden = watch >= 0;
    }
    const near = sim.canWatch(),
      busy = !!s.wave;
    if (
      near !== can ||
      before !== s.guide ||
      busy !== pingBusy ||
      events.some((e) => e.type === "arrival")
    ) {
      can = near;
      pingBusy = busy;
      refresh();
    }
  }
  function camera(pos, aim, aspect) {
    const s = sim.s,
      az = s.heading + panYaw,
      wide = Math.max(1, 0.78 / aspect);
    if (watch >= 0) {
      const a = creaturePosition(watch, s.time);
      aim.set(a.x, a.y + (watch === 1 ? -0.12 : 0), a.z);
      const bearing = a.heading + (watch === 1 ? 0.2 : 0.84) + panYaw;
      const dist = [3.15, 3.85, 3.92][watch] * Math.min(1.7, wide);
      pos
        .copy(aim)
        .add(
          v.set(
            Math.sin(bearing) * dist,
            (watch === 2 ? 1.48 : watch === 1 ? 1.52 : 0.54) + panPitch * 2,
            Math.cos(bearing) * dist,
          ),
        );
    } else if (cockpit) {
      const local = boat.root;
      local.updateWorldMatrix(true, false);
      pos.set(0, 0.86, -0.16).applyMatrix4(local.matrixWorld);
      aim
        .copy(pos)
        .add(v.set(Math.sin(az) * 4, -0.52 + panPitch * 4, Math.cos(az) * 4));
    } else {
      aim.set(s.x, s.y + 0.14, s.z);
      pos
        .copy(aim)
        .add(
          v
            .set(
              -Math.sin(az + 0.71) * 5.45,
              1.37 + panPitch * 3,
              -Math.cos(az + 0.71) * 5.45,
            )
            .multiplyScalar(wide),
        );
      pos.y = Math.min(-0.25, pos.y);
      const min = sandHeight(pos.x, pos.z);
      pos.y = Math.max(min + 0.25, pos.y);
      aim.x += 0.43 * Math.sin(s.heading);
      aim.z += 0.43 * Math.cos(s.heading);
    }
    eye.copy(pos);
  }
  return {
    scene: art.scene,
    start,
    stop,
    update,
    camera,
    pick,
    pan,
    book,
    gear,
    steer,
    observe: () => observe(),
    view,
    sonar,
    key,
    beginPhotoSave,
    get gearLabel() {
      return speeds[sim.s.order];
    },
    get watching() {
      return watch >= 0;
    },
    get near() {
      return can;
    },
    get guided() {
      return sim.s.guide !== null;
    },
    get cockpit() {
      return cockpit;
    },
    get wave() {
      return !!sim.s.wave;
    },
    get speed() {
      return sim.s.speed;
    },
    get shot() {
      return shot;
    },
    read(cam) {
      const s = sim.s;
      return {
        x: s.x,
        y: s.y,
        z: s.z,
        heading: s.heading,
        depth: s.depth,
        tank: s.tank,
        speed: s.speed,
        guide: s.guide,
        arrived: s.arrived,
        meters: s.meters,
        night,
        lights,
        watch,
        near: can,
        cockpit,
        wave: s.wave?.r ?? null,
        echoes: echoes.filter(Boolean).map((e) => e.i),
        log: [...log],
        screen: animals.group.map((a) => {
          const p = a.root.getWorldPosition(v).project(cam);
          return [p.x, p.y];
        }),
      };
    },
  };
}
