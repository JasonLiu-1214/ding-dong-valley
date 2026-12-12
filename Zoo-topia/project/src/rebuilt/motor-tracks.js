import {
  maxTime,
  trackTime,
  trackPose,
  nameTrack,
  saveDraft,
  tracks,
  draftTracks,
} from "./motor-track-store.js";
import { makeTrackMap } from "./motor-track-map.js";
const looks = [
  ["当前天色", null],
  ["清晨薄雾", "dawn"],
  ["秋日枫叶", "autumn"],
  ["漫天飞雪", "snow"],
];
export function makeMotorTracks({
  outings,
  places,
  board,
  showPanel,
  closePanel,
  refresh,
  hint,
  cutCamera,
  getSky,
  setSky,
}) {
  let mode = "idle",
    current = null,
    elapsed = 0,
    checkpoint = 0,
    priorSky = null,
    replaySky = null,
    selectedLook = 0,
    page = 0,
    lastReport = -1;
  const drawTrack = makeTrackMap(outings, places);
  const rounded = (n, places) => Number(n.toFixed(places));
  function push(t) {
    const p = outings.captureMotor(),
      frames = current.frames,
      prev = frames.at(-1),
      stamp = rounded(t, 3);
    if (prev && stamp <= prev[0]) return;
    const f = [
      stamp,
      rounded(p.x, 4),
      rounded(p.z, 4),
      rounded(p.heading, 5),
      rounded(p.steer, 5),
      rounded(p.speed, 4),
    ];
    if (prev) current.meters += Math.hypot(f[1] - prev[1], f[2] - prev[2]);
    frames.push(f);
  }
  function recordable() {
    return current?.frames.length >= 2 && current.meters >= 0.35;
  }
  function store() {
    if (mode === "record" && recordable()) saveDraft(current);
  }
  function restoreLook() {
    if (priorSky !== null) {
      if (getSky() === replaySky) setSky(priorSky);
      priorSky = null;
      replaySky = null;
    }
  }
  function stop() {
    if (mode === "record") {
      push(elapsed);
      store();
    }
    restoreLook();
    mode = "idle";
    current = null;
    lastReport = -1;
  }
  window.addEventListener("pagehide", store);
  function record() {
    stop();
    board();
    closePanel();
    outings.holdMotor(false);
    mode = "record";
    current = {
      id:
        globalThis.crypto?.randomUUID?.() ||
        Date.now().toString(36) + Math.random().toString(36).slice(2),
      created: Date.now(),
      name: "还没命名的小路",
      frames: [],
      meters: 0,
    };
    elapsed = checkpoint = 0;
    push(0);
    lastReport = -1;
    hint("开始记小路了 · 可以自己转向，也可以让爸爸沿路骑");
    refresh();
  }
  function replay(item) {
    stop();
    board();
    closePanel();
    outings.holdMotor(false);
    current = item;
    mode = "replay";
    elapsed = 0;
    lastReport = -1;
    const look = looks[selectedLook][1];
    if (look) {
      priorSky = getSky();
      replaySky = look;
      setSky(look);
    }
    const p = trackPose(item.frames, 0);
    outings.restoreMotor(p);
    cutCamera();
    hint("沿着《" + item.name + "》出发");
    refresh();
  }
  function resume() {
    stop();
    outings.holdMotor(false);
    refresh();
  }
  function pause() {
    outings.holdMotor(!outings.paused);
    refresh();
  }
  function before(dt, fw, turn) {
    if (mode !== "replay") return null;
    if (fw || turn) {
      resume();
      return null;
    }
    if (!outings.paused) elapsed = Math.min(trackTime(current), elapsed + dt);
    const p = trackPose(current.frames, elapsed);
    if (outings.paused) p.speed = 0;
    return p;
  }
  function after(dt) {
    if (mode === "record") {
      elapsed = Math.min(maxTime, elapsed + dt);
      if (elapsed - current.frames.at(-1)[0] >= 0.118 || elapsed === maxTime)
        push(elapsed);
      if (elapsed - checkpoint >= 3) {
        store();
        checkpoint = elapsed;
      }
      if (elapsed === maxTime) {
        outings.holdMotor(true);
        if (recordable()) finish();
        else {
          stop();
          refresh();
          hint("还没有骑出一段路。准备好以后可以再出发。");
        }
        return;
      }
      const s = Math.floor(elapsed);
      if (s !== lastReport) {
        lastReport = s;
        hint("正在记小路 · " + Math.round(current.meters) + " 米");
      }
    } else if (mode === "replay" && elapsed >= trackTime(current)) {
      mode = "arrived";
      outings.holdMotor(true);
      hint("《" + current.name + "》回放完啦");
      refresh();
    }
  }
  function finish() {
    if (mode !== "record") return;
    push(elapsed);
    if (!recordable()) {
      hint("再向前骑一点，就能保存这条小路");
      return;
    }
    store();
    const item = current;
    mode = "idle";
    current = null;
    outings.holdMotor(true);
    refresh();
    editName(item);
  }
  function editName(t) {
    showPanel(
      "给骑行线起个名字",
      '<form class="track-name"><canvas width="760" height="440"></canvas><label>小路名字 <input maxlength="28" aria-label="小路名字" autocomplete="off"></label><button class="primary" type="submit">收好小路</button></form>',
    );
    const form = document.querySelector(".track-name"),
      name = form.querySelector("input");
    name.value = "我的园路";
    drawTrack(form.querySelector("canvas"), t);
    form.onsubmit = (e) => {
      e.preventDefault();
      const { item, saved } = nameTrack(t, name.value);
      detail(item);
      if (!saved) {
        const msg = document.createElement("p");
        msg.textContent = "这次浏览可以继续回放，也可以下载路线图。";
        document.querySelector(".motor-track-detail").append(msg);
      }
    };
  }
  function detail(item) {
    showPanel(
      item.name,
      '<div class="motor-track-detail"><canvas width="1200" height="750" aria-label="实际骑行路线"></canvas><div class="track-looks" role="group" aria-label="回放天色"></div><div class="track-actions"><button type="button" class="primary" data-track-play>从起点回放</button><a class="save-art" download="我的骑行路线.png">保存路线图</a><button type="button" data-track-back>我的小路</button></div></div>',
    );
    const root = document.querySelector(".motor-track-detail"),
      c = root.querySelector("canvas");
    drawTrack(c, item);
    for (const [i, [name]] of looks.entries()) {
      const b = document.createElement("button");
      b.textContent = name;
      b.setAttribute("aria-pressed", String(i === selectedLook));
      b.onclick = () => {
        selectedLook = i;
        for (const [j, bt] of [...b.parentNode.children].entries())
          bt.setAttribute("aria-pressed", String(i === j));
      };
      root.querySelector(".track-looks").append(b);
    }
    root.querySelector("a").href = c.toDataURL("image/png");
    root.querySelector("[data-track-play]").onclick = () => replay(item);
    root.querySelector("[data-track-back]").onclick = library;
  }
  function library() {
    const all = [
      ...draftTracks().map((item) => ({ item, draft: true })),
      ...tracks().map((item) => ({ item })),
    ].filter((r) => mode !== "record" || r.item.id !== current?.id);
    page = Math.max(0, Math.min(page, Math.ceil(all.length / 5) - 1));
    showPanel(
      "我的四季骑行线",
      '<div class="track-library"><div class="track-actions"><button data-new-track class="primary">' +
        (mode === "record" ? "继续记小路" : "记一条小路") +
        "</button>" +
        (mode === "record"
          ? "<button data-track-finish>保存这条小路</button>"
          : "") +
        '</div><p>最多记录三分钟。回放时可以换天色、拖动镜头或自己接手骑。</p><div class="track-cards"></div><div class="track-actions" data-track-pages></div></div>',
    );
    const root = document.querySelector(".track-library");
    root.querySelector("[data-new-track]").onclick =
      mode === "record" ? closePanel : record;
    if (mode === "record")
      root.querySelector("[data-track-finish]").onclick = () => {
        closePanel();
        finish();
      };
    for (const { item, draft } of all.slice(page * 5, page * 5 + 5)) {
      const b = document.createElement("button"),
        label = document.createElement("strong"),
        distance = document.createElement("span");
      label.textContent = draft ? "给小路起名字" : item.name;
      distance.textContent =
        Math.round(item.meters) + " 米 · " + trackTime(item).toFixed(1) + " 秒";
      b.type = "button";
      b.append(label, distance);
      b.onclick = () => (draft ? editName(item) : detail(item));
      root.querySelector(".track-cards").append(b);
    }
    for (const [n, d] of [
      ["上一页", -1],
      ["下一页", 1],
    ])
      if (page + d >= 0 && (page + d) * 5 < all.length) {
        const b = document.createElement("button");
        b.textContent = n;
        b.onclick = () => {
          page += d;
          library();
        };
        root.querySelector("[data-track-pages]").append(b);
      }
  }
  return {
    record,
    replay,
    library,
    before,
    after,
    finish,
    resume,
    stop,
    pause,
    get mode() {
      return mode;
    },
    get name() {
      return current?.name ?? "";
    },
    read() {
      return {
        mode,
        elapsed,
        meters: current?.meters ?? 0,
        samples: current?.frames.length ?? 0,
        look: looks[selectedLook][1],
        name: current?.name ?? "",
      };
    },
  };
}
