import { makeFireflyStage } from "./firefly-stage.js";
import {
  songs,
  instrumentSample,
  sampleRate,
  readPerformance,
  savePerformance,
} from "./firefly-score.js";

export function makeFireflyDuet({
  play,
  hint,
  refresh,
  stamp,
  showPanel,
  closePanel,
}) {
  const field = makeFireflyStage(),
    names = ["月牙鼓", "花瓣铃"];
  let song = 0,
    partner = false,
    beat = 0,
    mask = 0,
    stage = "playing",
    elapsed = 0,
    first = 0,
    wait = 0,
    events = [],
    last = null,
    replayIndex = 0,
    previousStage,
    freeNotes = [0, 0];
  function prompt() {
    if (stage === "replay")
      return (
        "正在重听 · " + (last.song < 0 ? "我们的即兴曲" : songs[last.song].name)
      );
    if (stage === "done")
      return "演奏结束 · " + (song < 0 ? "我们的即兴曲" : songs[song].name);
    if (song < 0) return "自由敲奏 · " + events.length + " / 64 音";
    const target = songs[song].beats[beat] & ~mask;
    return (
      songs[song].name +
      " · 第 " +
      (beat + 1) +
      " / 8 拍 · " +
      (target === 3
        ? "鼓和铃一起响"
        : target === 1
          ? partner
            ? "小兔敲鼓"
            : "敲月牙鼓"
          : "敲花瓣铃")
    );
  }
  function announce() {
    hint(prompt());
    refresh();
  }
  function reset(id) {
    song = id;
    beat = mask = elapsed = first = 0;
    wait = 0.6;
    events = [];
    freeNotes = [0, 0];
    stage = "playing";
    field.reset();
    announce();
  }
  function start() {
    partner = false;
    last = readPerformance() || last;
    reset(0);
  }
  function sound(side, pitch) {
    play(instrumentSample(side, pitch), sampleRate);
    field.hit(side, pitch);
  }
  function finish() {
    stage = "done";
    last = { song, events: events.map((e) => [...e]) };
    const saved = savePerformance(last);
    if (song >= 0) stamp("fireduet");
    announce();
    if (!saved) hint("合奏完成，本次游园还可以重听");
  }
  function hit(side) {
    if (stage !== "playing") return;
    const pitch =
      song < 0
        ? [0, 2, 1, 3, 4, 2, 3, 1][freeNotes[side]++ % 8]
        : songs[song].notes[beat];
    sound(side, pitch);
    const bit = 1 << side;
    if (song >= 0 && (!(songs[song].beats[beat] & bit) || mask & bit)) return;
    if (events.length === 0) first = elapsed;
    events.push([Math.round((elapsed - first) * 1000) / 1000, side, pitch]);
    if (song < 0) {
      field.progress(Math.min(8, Math.ceil(events.length / 4)));
      if (events.length === 64) finish();
      else announce();
      return;
    }
    mask |= bit;
    if (mask === songs[song].beats[beat]) {
      beat++;
      mask = 0;
      wait = 0.52;
      field.progress(beat);
    }
    if (beat === 8) finish();
    else announce();
  }
  function replay() {
    if (stage === "replay") {
      stage = previousStage;
      elapsed = resumeTime;
      field.progress(
        song < 0 ? Math.min(8, Math.ceil(events.length / 4)) : beat,
      );
      announce();
      return;
    }
    if (!last?.events.length) return;
    previousStage = stage;
    resumeTime = elapsed;
    stage = "replay";
    elapsed = 0;
    replayIndex = 0;
    field.progress(0);
    announce();
  }
  let resumeTime = 0;
  function options() {
    const options = songs
      .map(
        (s, i) => '<button data-duet-song="' + i + '">' + s.name + "</button>",
      )
      .join("");
    showPanel(
      "选一首合奏",
      '<div class="duet-songs">' +
        options +
        '<button data-duet-song="-1">即兴敲一曲</button></div>',
    );
    for (const b of document.querySelectorAll("[data-duet-song]"))
      b.onclick = () => {
        closePanel();
        reset(Number(b.dataset.duetSong));
      };
  }
  function main() {
    if (stage === "replay") replay();
    else if (song < 0 && stage === "playing" && events.length) finish();
    else if (stage === "done") reset(song);
    else options();
  }
  function assist() {
    partner = !partner;
    wait = 0.55;
    announce();
  }
  function update(dt, t) {
    elapsed += dt;
    field.update(dt, t);
    if (stage === "replay") {
      while (
        replayIndex < last.events.length &&
        last.events[replayIndex][0] <= elapsed
      ) {
        const [, side, note] = last.events[replayIndex++];
        sound(side, note);
        field.progress(Math.floor((8 * replayIndex) / last.events.length));
      }
      if (
        replayIndex === last.events.length &&
        elapsed >= last.events.at(-1)[0] + 1
      )
        replay();
    } else if (
      stage === "playing" &&
      partner &&
      song >= 0 &&
      songs[song].beats[beat] & 1 &&
      !(mask & 1)
    ) {
      wait -= dt;
      if (wait <= 0) hit(0);
    }
  }
  return {
    scene: field.scene,
    camera: field.camera,
    start,
    stop() {
      stage = "off";
    },
    hit,
    main,
    assist,
    replay,
    options,
    update,
    pick(ray) {
      const side = field.pick(ray);
      if (side !== null) hit(side);
    },
    key(k) {
      if (k === "a") hit(0);
      else if (k === "l") hit(1);
    },
    get mainLabel() {
      return stage === "replay"
        ? "停止重听"
        : stage === "done"
          ? "再奏一遍"
          : song < 0 && events.length
            ? "录好了"
            : "换首曲子";
    },
    get partner() {
      return partner;
    },
    get assistable() {
      return song >= 0 && stage === "playing";
    },
    cue(side) {
      return (
        stage === "playing" &&
        song >= 0 &&
        !!(songs[song].beats[beat] & ~mask & (1 << side))
      );
    },
    get playable() {
      return stage === "playing";
    },
    get replayable() {
      return !!last && stage !== "replay";
    },
    names,
    read() {
      return {
        stage,
        song,
        partner,
        beat,
        mask,
        notes: events.length,
        recorded: last?.events.length || 0,
        next: song >= 0 && beat < 8 ? songs[song].beats[beat] & ~mask : 0,
        replayIndex,
      };
    },
  };
}
