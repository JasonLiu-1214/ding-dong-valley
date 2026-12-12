import * as T from "three";
import { makeMillGardenModel, center } from "./mill-garden-model.js";
import { newMill, channels, beds, mask, validBoard } from "./mill-water.js";
const store = "zoo-topia.mill-garden.v1",
  gates = ["关闸", "小水", "大水"];
function load() {
  try {
    return JSON.parse(localStorage.getItem(store)) || {};
  } catch {
    return {};
  }
}
function chart(m) {
  const c = document.createElement("canvas");
  c.width = 1120;
  c.height = 750;
  const g = c.getContext("2d");
  g.fillStyle = "#f7efdb";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#315b51";
  g.font = "bold 42px system-ui";
  g.fillText("溪谷水车园", 60, 78);
  g.font = "24px system-ui";
  g.fillText("我的水道图", 62, 122);
  g.strokeStyle = "#bcac8d";
  g.lineWidth = 2;
  g.strokeRect(25, 25, 1070, 700);
  const x0 = 280,
    y0 = 236,
    s = 139;
  g.strokeStyle = "#9c7958";
  g.lineWidth = 15;
  g.beginPath();
  g.arc(115, y0 + s, 58, 0, Math.PI * 2);
  g.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI * k) / 4;
    g.beginPath();
    g.moveTo(115, y0 + s);
    g.lineTo(115 + 54 * Math.sin(a), y0 + s + 54 * Math.cos(a));
    g.stroke();
  }
  g.fillStyle = "#4c7365";
  g.font = "22px system-ui";
  g.fillText("水车", 92, y0 + s + 93);
  for (let i = 0; i < 12; i++) {
    const x = x0 + (i % 4) * s,
      y = y0 + Math.floor(i / 4) * s,
      ports = mask(m.pieces[i]);
    for (const [w, color] of [
      [33, "#b8885e"],
      [18, m.water[i] > 0.006 ? "#58a89e" : "#ecd29f"],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineCap = "round";
      for (let k = 0; k < 4; k++)
        if (ports & (1 << k)) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(
            x + [0, 1, 0, -1][k] * s * 0.5,
            y + [-1, 0, 1, 0][k] * s * 0.5,
          );
          g.stroke();
        }
    }
    g.beginPath();
    g.arc(x, y, 17, 0, Math.PI * 2);
    g.fillStyle = m.water[i] > 0.006 ? "#58a89e" : "#eedab9";
    g.fill();
  }
  for (let i = 0; i < 3; i++) {
    const x = 802,
      y = y0 + i * s;
    g.fillStyle = ["#a7996d", "#e2a143", "#9998c8"][i];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      g.beginPath();
      g.arc(x + Math.sin(a) * 13, y + Math.cos(a) * 13, 10, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#3b6556";
    g.fillText(beds[i], 842, y);
    g.font = "19px system-ui";
    g.fillText("生长 " + Math.round(m.sprouts[i] * 100) + "%", 842, y + 32);
    g.font = "22px system-ui";
  }
  g.fillText("闸门 · " + gates[m.gate], 65, 669);
  g.fillText(
    "已开花 " + m.sprouts.filter((v) => v >= 1).length + " / 3",
    826,
    669,
  );
  return c;
}
export function makeMillGarden({
  refresh,
  hint,
  tone,
  stamp,
  showPanel,
  photo,
}) {
  const art = makeMillGardenModel(),
    v = new T.Vector3();
  let m,
    sel = 1,
    close = false,
    flower = -1,
    portrait = false,
    time = 0,
    saveTime = 0,
    complete = false,
    active = false;
  function save() {
    if (!active) return;
    try {
      localStorage.setItem(
        store,
        JSON.stringify({
          board: m.pieces,
          sprouts: [...m.sprouts],
          gate: m.gate,
          complete,
        }),
      );
    } catch {}
  }
  function start() {
    const data = load();
    m = newMill(validBoard(data.board) ? data.board : undefined, data.sprouts);
    if (Number.isInteger(data.gate)) m.setGate(data.gate);
    sel = 1;
    close = false;
    flower = -1;
    time = saveTime = 0;
    complete = data.complete === true;
    active = true;
    window.addEventListener("pagehide", save);
    art.update(m, sel, time);
    hint("转一转水槽，让溪水流向三块花圃");
    refresh();
  }
  function stop() {
    save();
    active = false;
    window.removeEventListener("pagehide", save);
  }
  function name() {
    return (
      ["上", "中", "下"][Math.floor(sel / 4)] +
      "排第" +
      ((sel % 4) + 1) +
      "格 · " +
      channels[m.pieces[sel][0]]
    );
  }
  function select(i) {
    sel = i;
    hint(name());
    refresh();
  }
  function rotate() {
    m.rotate(sel);
    tone(442 + sel * 17, 0, 0.05);
    hint(name() + "转了一格");
    save();
    refresh();
  }
  function replace() {
    m.replace(sel);
    hint("换成" + channels[m.pieces[sel][0]]);
    save();
    refresh();
  }
  function help() {
    const i = m.help();
    if (i >= 0) {
      select(i);
      hint("接好了" + name() + "，沿着水看看");
      save();
    } else hint("每一段都接好了，放水看看");
  }
  function gate() {
    m.setGate((m.gate + 1) % 3);
    hint("闸门 · " + gates[m.gate]);
    save();
    refresh();
  }
  function view() {
    close = !close;
    flower = -1;
    hint(close ? "看看木斗和提水泵" : "回到花园水道");
    refresh();
  }
  function visitFlower() {
    close = true;
    flower = (flower + 1) % 3;
    hint(
      beds[flower] +
        " · " +
        (m.sprouts[flower] >= 1
          ? "开花啦"
          : m.wet[flower] > 0.025
            ? "正在喝水"
            : "等溪水流过来"),
    );
    refresh();
  }
  function book() {
    const c = chart(m);
    showPanel(
      "我的水道图",
      '<div class="flight-chart"><div data-mill-plan></div><div class="track-actions"><a class="save-art" data-mill-save download="溪谷水车园.png">保存水道图</a></div></div>',
    );
    document.querySelector("[data-mill-plan]").append(c);
    document.querySelector("[data-mill-save]").href = c.toDataURL("image/png");
  }
  function key(k) {
    if (close) {
      if (flower >= 0 && [" ", "e", "arrowright"].includes(k)) visitFlower();
      return;
    }
    const dx =
        k === "arrowleft" || k === "a"
          ? -1
          : k === "arrowright" || k === "d"
            ? 1
            : 0,
      dz =
        k === "arrowup" || k === "w"
          ? -1
          : k === "arrowdown" || k === "s"
            ? 1
            : 0;
    if (dx || dz)
      select(
        T.MathUtils.clamp((sel % 4) + (portrait ? dz : dx), 0, 3) +
          4 *
            T.MathUtils.clamp(
              Math.floor(sel / 4) + (portrait ? -dx : dz),
              0,
              2,
            ),
      );
    else if (k === " " || k === "e") rotate();
  }
  function pick(ray) {
    if (close) return;
    const hit = ray.intersectObjects(art.targets, false)[0];
    if (hit) {
      sel = hit.object.userData.tile;
      rotate();
    }
  }
  function update(dt) {
    time += dt;
    m.step(dt);
    art.update(m, sel, time);
    if (
      !complete &&
      m.sprouts.every((n) => n === 1) &&
      m.wet.every((n) => n > 0.05)
    ) {
      complete = true;
      stamp("millgarden");
      tone(784, 0, 0.35);
      tone(988, 0.14, 0.42);
      hint("三块花圃一起开花了！");
      save();
      refresh();
    }
    if (time - saveTime >= 4) {
      saveTime = time;
      save();
    }
  }
  function camera(pos, aim, aspect) {
    portrait = aspect < 0.85;
    if (flower >= 0) {
      aim.set(3.72, 0.8, (flower - 1) * 1.48);
      const d = Math.max(1, 0.79 / aspect);
      pos.copy(aim).add(v.set(0.83, 0.82, 1.85).multiplyScalar(d));
    } else if (close) {
      aim.set(-4.25, 1.35, 0.03);
      const d = Math.max(1, 0.82 / aspect);
      pos.copy(aim).add(v.set(1.25, 1.3, 4.3).multiplyScalar(d));
    } else if (portrait) {
      aim.set(
        innerWidth <= 350 ? 0.12 : -0.66,
        innerWidth <= 350 ? 0.45 : 0.68,
        0,
      );
      const d = Math.max(1, 0.79 / aspect);
      pos.copy(aim).add(v.set(5.25, 7.65, 0.15).multiplyScalar(d));
    } else {
      aim.set(-0.45, 0.66, innerHeight < 440 ? 0.73 : -0.05);
      const d = Math.max(1, 1.5 / aspect);
      pos.copy(aim).add(v.set(0.7, 8.27, 6.02).multiplyScalar(d));
    }
  }
  return {
    scene: art.scene,
    start,
    stop,
    update,
    key,
    pick,
    rotate,
    replace,
    help,
    gate,
    view,
    book,
    visitFlower,
    get flower() {
      return flower;
    },
    snap: () => photo("millgarden"),
    camera,
    get flowing() {
      return m?.tail > 0.02 || m?.gate > 0;
    },
    get close() {
      return close;
    },
    get label() {
      return name();
    },
    get gateLabel() {
      return gates[m.gate];
    },
    read(cam) {
      return {
        ...m.read(),
        selection: sel,
        close,
        flower,
        complete,
        screens: m.pieces.map((_, i) => {
          const p = v.set(...center(i));
          p.y += 0.09;
          p.project(cam);
          return [p.x, p.y];
        }),
      };
    },
  };
}
