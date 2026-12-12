import {makeParkAmbience} from "./park-ambience.js";
import { makeVehicleAudio } from "./vehicle-audio.js";
import { startMotorcycleEngine } from "./motorcycle-audio.js";
const TRACKS = {
  meadow: "石桥上的早晨",
  parlour: "兔兔的午后茶会",
  roundabout: "转呀转，金木马",
  lanterns: "一盏一盏星星灯",
};
export function makeSoundtrack(onChange) {
  let ctx,
    motorVoice,
    vehicleVoice,
    ambience,
    motorMounted = false,
    master,
    music,
    generation = 0,
    current = null,
    desired = "meadow",
    enabled = false,
    ducked = false,
    speaking = false,
    graphicsPaused = false,
    stored = null;
  try {
    stored = localStorage.getItem("zootopia.music-enabled");
  } catch {}
  const buffers = new Map();
  function gainTo(node, value, seconds) {
    const now = ctx.currentTime;
    node.gain.cancelScheduledValues(now);
    node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
    node.gain.linearRampToValueAtTime(value, now + seconds);
  }
  function graph() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    music = ctx.createGain();
    master.gain.value = 0.8;
    music.gain.value = ducked || speaking ? 0.14 : 0.55;
    music.connect(master);
    master.connect(ctx.destination);
  }
  function retire(channel, seconds) {
    if (!channel) return;
    gainTo(channel.gain, 0.0001, seconds);
    try {
      channel.source.stop(ctx.currentTime + seconds + 0.02);
    } catch {}
  }
  async function play() {
    if (!enabled || !ctx || document.hidden || graphicsPaused) return;
    const token = ++generation,
      id = desired;
    if (current?.id === id) return;
    try {
      if (!buffers.has(id))
        buffers.set(
          id,
          fetch("/audio/" + id + ".m4a")
            .then((r) => {
              if (!r.ok) throw Error("乐曲加载失败");
              return r.arrayBuffer();
            })
            .then((b) => ctx.decodeAudioData(b))
            .catch((err) => {
              buffers.delete(id);
              throw err;
            }),
        );
      const buffer = await buffers.get(id);
      if (!enabled || token !== generation || document.hidden || graphicsPaused) return;
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0.0001;
      source.connect(gain).connect(music);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.start();
      retire(current, 0.75);
      current = { source, gain, id };
      gainTo(gain, 1, 0.8);
      onChange(enabled, TRACKS[id]);
    } catch {
      if (token === generation) onChange(enabled, "乐曲暂未载入");
    }
  }
  async function enable(on, save = true) {
    enabled = on;
    if (save) {
      stored = on ? "on" : "off";
      try {
        localStorage.setItem("zootopia.music-enabled", stored);
      } catch {}
    }
    generation++;
    onChange(on, on ? TRACKS[desired] : "");
    if (!on) {
      if (ctx) {
        ambience?.clear();
        vehicleVoice?.clear();
        gainTo(master, 0.0001, 0.08);
        retire(current, 0.12);
        current = null;
      }
      return;
    }
    try {
      graph();
      gainTo(master, 0.8, 0.07);
      await ctx.resume();
      await play();
    } catch {
      enabled = false;
      onChange(false, "");
    }
  }
  function syncPause() {
    if (!ctx || !enabled) return;
    if (document.hidden || graphicsPaused) {
      generation++;
      ambience?.clear();
      vehicleVoice?.clear();
      ctx.suspend().catch(() => {});
    } else {
      ctx
        .resume()
        .then(play)
        .catch(() => {});
    }
  }
  document.addEventListener("visibilitychange",syncPause);
  return {
    pauseGraphics(on){graphicsPaused=on;syncPause();},
    get enabled() {
      return enabled;
    },
    enable,
    outdoors(key,dt,walked){
      if(!enabled || !ctx || document.hidden)return;
      if(!key && !ambience)return;
      ambience??=makeParkAmbience(ctx,master);
      ambience.update(key,dt,walked);
    },
    whistle(){
      if(!enabled || !ctx || document.hidden)return;
      ambience??=makeParkAmbience(ctx,master);
      ambience.whistle();
    },
    vehicle(kind, load, cabin) {
      if (!enabled || !ctx || document.hidden || graphicsPaused || !kind) {
        vehicleVoice?.clear();
        return;
      }
      vehicleVoice ??= makeVehicleAudio(ctx, master);
      vehicleVoice.update(kind, load, cabin);
    },
    vehicleCall(kind) {
      if (!enabled || !ctx || document.hidden || graphicsPaused) return;
      vehicleVoice ??= makeVehicleAudio(ctx, master);
      vehicleVoice.call(kind);
    },
    motorcycle(mounted, speed, grade, coasting) {
      if (mounted && enabled && ctx && !document.hidden) {
        motorVoice ??= startMotorcycleEngine(ctx, master, !motorMounted);
        motorVoice.update(speed, grade, coasting);
      } else if (motorVoice) {
        motorVoice.stop();
        motorVoice = null;
      }
      motorMounted = mounted;
    },
    enter() {
      if (!enabled && stored !== "off") enable(true, false);
    },
    scene(zone, ride, night) {
      const id =
        zone === "house"
          ? "parlour"
          : ride === "carousel" || ride === "coaster"
            ? "roundabout"
            : zone === "museum" || night
              ? "lanterns"
              : "meadow";
      if (id !== desired) {
        desired = id;
        play();
      }
    },
    narrate(on){
      if(speaking===on)return;
      speaking=on;if(music)gainTo(music,(ducked||speaking) ? .14 : .55,.16);
    },
    duck(on) {
      if (ducked === on) return;
      ducked = on;
      if (music) gainTo(music, ducked || speaking ? 0.14 : 0.55, 0.22);
    },
    paper(samples,sampleRate){
      if(!enabled || !ctx || document.hidden)return null;
      const buffer=ctx.createBuffer(1,samples.length,sampleRate);
      buffer.copyToChannel(samples,0);
      const source=ctx.createBufferSource(), gain=ctx.createGain();
      source.buffer=buffer;gain.gain.value=.72;source.connect(gain);gain.connect(master);
      source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
      let stopped=false;
      return ()=>{if(stopped)return;stopped=true;const t=ctx.currentTime;
        gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.00001,t,.007);
        try{source.stop(t+.035);}catch{}};
    },
    note(freq, delay = 0, length = 0.34, volume = 1) {
      if (!enabled || !ctx || graphicsPaused || volume <= 0) return;
      const start = ctx.currentTime + delay;
      for (const [ratio, velocity] of [
        [1, 0.16],
        [2.01, 0.037],
        [3.96, 0.013],
      ]) {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.frequency.value = freq * ratio;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(Math.max(.0001,velocity*volume), start + 0.013);
        g.gain.exponentialRampToValueAtTime(
          0.0001,
          start + length * (ratio === 1 ? 1 : 0.72),
        );
        o.connect(g).connect(master);
        o.onended = () => {
          o.disconnect();
          g.disconnect();
        };
        o.start(start);
        o.stop(start + length + 0.03);
      }
    },
  };
}
