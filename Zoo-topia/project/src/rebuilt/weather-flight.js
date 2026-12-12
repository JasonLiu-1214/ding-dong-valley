import * as T from "three";
import { groundY } from "./garden-terrain.js";
import { makeAirspace } from "./weather-airspace.js";
import { makeWeatherSky } from "./airborne-weather.js";
import { drawFlightChart } from "./flight-chart.js";
const marksKey = "zoo-topia.weather-samples.v1",
  logKey = "zoo-topia.weather-flight-log.v1";
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function marks() {
  const stored = read(marksKey);
  return Array.isArray(stored)
    ? stored.filter((i) => [0, 1, 2].includes(i))
    : [];
}
export function makeWeatherFlight(
  parent,
  plane,
  prop,
  { landmarks, openSoaring, showPanel, closePanel, refresh, hint, stamp, tone, photo },
) {
  const boxes = landmarks.map((obj) => new T.Box3().setFromObject(obj)),
    sim = makeAirspace(groundY, boxes),
    art = makeWeatherSky(parent, plane, sim.sites);
  let active = false,
    lastHint = "",
    meters = 0,
    clock = 0,
    messageUntil = 0,
    changed = false,
    log = null;
  function label(s = sim.read()) {
    if (s.stage === "runway") return "从草地跑道出发 · 方向键能自己驾驶";
    if (s.stage === "takeoff") return "正在滑跑起飞";
    if (s.stage === "return") return "正对准草地跑道返航";
    if (s.stage === "landed") return "平稳着陆 · 飞行图已画好";
    if (s.turning) return "到了园区边缘，机翼正在转回乐园";
    const i = s.target ?? s.nearest,
      q = sim.sites[i],
      remain = Math.round(Math.hypot(s.x - q.x, s.z - q.z));
    return (
      (s.target === null ? "自由飞行" : "领航中") +
      " · " +
      q.title +
      " " +
      remain +
      " 米 · 样本 " +
      s.sampled.length +
      " / 3"
    );
  }
  function pose(s) {
    plane.position.set(s.x, s.h, s.z);
    plane.rotation.set(s.pitch, s.heading, s.bank, "YXZ");
  }
  function report() {
    if (clock < messageUntil) return;
    const text = label();
    if (text !== lastHint) {
      hint(text);
      lastHint = text;
    }
  }
  function start() {
    active = true;
    meters = clock = messageUntil = 0;
    const saved = read(logKey);
    log =
      Array.isArray(saved?.points) &&
      saved.points.length <= 3500 &&
      saved.points.every(
        (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite),
      ) &&
      Array.isArray(saved.sampled) &&
      Number.isFinite(saved.meters)
        ? {
            points: saved.points,
            sampled: saved.sampled.filter((i) => [0, 1, 2].includes(i)),
            meters: saved.meters,
            sites: sim.sites,
          }
        : null;
    changed = false;
    lastHint = "";
    sim.reset(marks());
    art.visible(true);
    pose(sim.read());
    report();
  }
  function stop() {
    active = false;
    art.visible(false);
  }
  function record(s) {
    return { sites: sim.sites, points: sim.trace, sampled: s.sampled, meters };
  }
  function step(dt, axes) {
    clock += dt;
    const prior = sim.read(),
      result = sim.step(dt, axes),
      s = sim.read();
    pose(s);
    prop.rotation.z +=
      dt *
      (s.stage === "runway" || s.stage === "landed" ? 1.4 : 25 + s.speed * 2.4);
    art.update(clock, s, dt);
    meters += Math.hypot(s.x - prior.x, s.z - prior.z, s.h - prior.h);
    if (result.collected !== null) {
      const merged = [...new Set([...marks(), ...s.sampled])];
      try {
        localStorage.setItem(marksKey, JSON.stringify(merged));
      } catch {}
      messageUntil = clock + 2.1;
      lastHint = "";
      hint(
        "收到了" +
          sim.sites[result.collected].sample +
          " · " +
          s.sampled.length +
          " / 3",
      );
      tone(660 + result.collected * 85, 0, 0.33);
      changed = true;
      if (s.target !== null) {
        const next = [0, 1, 2].find((i) => !s.sampled.includes(i));
        if (next !== undefined) sim.guide(next);
        else sim.release();
      }
    }
    if (s.stage === "landed" && result.stageChanged) {
      log = record(s);
      try {
        localStorage.setItem(logKey, JSON.stringify(log));
      } catch {}
      if (s.sampled.length === 3) {
        stamp("weatherflight");
        tone(880, 0, 0.44);
      }
    }
    if (changed || result.stageChanged || prior.target !== s.target) {
      changed = false;
      refresh();
    }
    report();
  }
  function guide(i) {
    if (sim.read().stage === "landed") {
      sim.reset(marks());
      meters = 0;
    }
    sim.guide(i);
    if (sim.read().stage === "runway") sim.launch();
    closePanel();
    report();
    refresh();
  }
  function main() {
    const s = sim.read();
    if (s.stage === "runway" || s.stage === "landed") {
      if (s.stage === "landed") {
        sim.reset(marks());
        meters = 0;
      }
      sim.launch();
    } else if (s.stage === "air") {
      if (s.target !== null) sim.release();
      else
        sim.guide([0, 1, 2].find((i) => !s.sampled.includes(i)) ?? s.nearest);
    }
    refresh();
    report();
  }
  function home() {
    if (sim.returnHome()) {
      refresh();
      report();
    }
  }
  function chart() {
    const s = sim.read(),
      current = record(s),
      canLog = log && Array.isArray(log.points) && Array.isArray(log.sampled);
    showPanel(
      "气象飞行图",
      '<div class="flight-chart"><canvas width="1160" height="790" aria-label="园区航线和飞行高度"></canvas><div class="flight-chart-stops"></div><div class="track-actions"><button data-open-soaring>去滑翔机库</button><button data-flight-speed></button><button data-flight-shoot>拍飞行明信片</button><a class="save-art" download="兔芽的气象飞行图.png">保存飞行图</a></div></div>',
    );
    const root = document.querySelector(".flight-chart"),
      c = root.querySelector("canvas"),
      list = root.querySelector(".flight-chart-stops");
    const finalized = (s.stage === "runway" || s.stage === "landed") && canLog;
    drawFlightChart(c, finalized ? log : current, finalized ? null : s);
    for (const [i, q] of sim.sites.entries()) {
      const b = document.createElement("button");
      b.textContent = "飞往" + q.title + (s.sampled.includes(i) ? " ✓" : "");
      b.disabled = s.stage === "return";
      b.onclick = () => guide(i);
      list.append(b);
    }
    const hangar=root.querySelector("[data-open-soaring]");hangar.hidden=!["runway","landed"].includes(s.stage);hangar.onclick=openSoaring;
    const speed = root.querySelector("[data-flight-speed]");
    speed.textContent =
      "巡航速度 · " +
      (s.cruiseSpeed < 8 ? "慢" : s.cruiseSpeed < 10 ? "中" : "快");
    speed.onclick = () => {
      sim.throttle();
      chart();
    };
    speed.disabled = s.stage === "return";
    const shot = root.querySelector("[data-flight-shoot]");
    shot.disabled = !["takeoff", "air", "return"].includes(s.stage);
    shot.onclick = () => {
      closePanel();
      photo("weatherflight");
    };
    root.querySelector("a").href = c.toDataURL("image/png");
  }
  return {
    start,
    stop,
    step,
    guide,
    main,
    home,
    chart,
    get active() {
      return active;
    },
    get power() {
      const s = sim.read();
      return s.stage === "runway" || s.stage === "landed"
        ? 0
        : 0.45 + Math.min(1.8, s.speed / 6);
    },
    get stage() {
      return sim.read().stage;
    },
    get guiding() {
      return sim.read().target !== null;
    },
    read() {
      return { ...sim.read(), meters, sites: sim.sites };
    },
  };
}
