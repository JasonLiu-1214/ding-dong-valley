import { sailCourses, sailDock, markNames } from "./sailing-course.js";
const paints = ["#ce8060", "#669caa", "#cda246", "#72866c"];
export function chart(canvas, state, large = false) {
  const c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height,
    margin = large ? 64 : 14;
  const top = large ? 110 : margin,
    bottom = large ? 77 : margin,
    scale = Math.min((w - margin * 2) / 94, (h - top - bottom) / 81);
  const X = (x) => (w - 94 * scale) / 2 + (x + 54) * scale,
    Y = (z) => (h - top - bottom - 81 * scale) / 2 + top + (z + 40) * scale;
  c.fillStyle = "#e8eddb";
  c.fillRect(0, 0, w, h);
  const grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#c0ddd6");
  grad.addColorStop(1, "#a9cfca");
  c.fillStyle = grad;
  c.fillRect(X(-54), Y(-40), 94 * scale, 81 * scale);
  c.save();
  c.beginPath();
  c.rect(X(-54), Y(-40), 94 * scale, 81 * scale);
  c.clip();
  for (let x = -50; x <= 40; x += 10) {
    c.beginPath();
    c.moveTo(X(x), Y(-40));
    c.lineTo(X(x), Y(41));
    c.strokeStyle = "#8dbdb548";
    c.lineWidth = 1;
    c.stroke();
  }
  for (let z = -40; z <= 40; z += 10) {
    c.beginPath();
    c.moveTo(X(-54), Y(z));
    c.lineTo(X(40), Y(z));
    c.stroke();
  }
  for (const [x, z, rx, rz] of [
    [-69, 11, 17, 12],
    [-37, 47, 16, 10],
    [63, 18, 18, 16],
  ]) {
    c.beginPath();
    c.ellipse(X(x), Y(z), rx * scale, rz * scale, 0, 0, 2 * Math.PI);
    c.fillStyle = "#a5b38c";
    c.fill();
    c.lineWidth = scale * 0.87;
    c.strokeStyle = "#e2cca2";
    c.stroke();
  }
  const course = sailCourses[state.route],
    path = [sailDock, ...course.marks];
  c.beginPath();
  path.forEach(([x, z], i) =>
    i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z)),
  );
  c.setLineDash([scale * 1.5, scale * 1.5]);
  c.strokeStyle = "#68887d";
  c.lineWidth = Math.max(1, scale * 0.34);
  c.stroke();
  c.setLineDash([]);
  if (state.track.length) {
    c.beginPath();
    state.track.forEach(([x, z], i) =>
      i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z)),
    );
    c.strokeStyle = "#2b736d";
    c.lineWidth = scale * 0.63;
    c.stroke();
  }
  course.marks.forEach(([x, z], i) => {
    const px = X(x),
      py = Y(z),
      r = scale * (i === state.leg ? 2.62 : 1.85);
    c.beginPath();
    c.arc(px, py, r, 0, 2 * Math.PI);
    c.fillStyle = paints[i];
    c.fill();
    c.strokeStyle = "#fdf3d5";
    c.lineWidth = scale * 0.54;
    c.stroke();
    if (large) {
      c.font = "bold 21px sans-serif";
      c.fillStyle = "#314f4c";
      c.fillText(markNames[i], px + 13, py - 12);
    }
  });
  c.save();
  c.translate(X(state.x), Y(state.z));
  c.rotate(-state.heading);
  c.fillStyle = "#344f4d";
  c.beginPath();
  c.moveTo(0, scale * 3.4);
  c.lineTo(scale * 1.9, -scale * 2.0);
  c.lineTo(0, -scale * 1.35);
  c.lineTo(-scale * 1.9, -scale * 2);
  c.closePath();
  c.fill();
  c.restore();
  c.restore();
  if (large) {
    c.fillStyle = "#365949";
    c.font = "bold 41px sans-serif";
    c.fillText(course.name, margin, 62);
    c.font = "23px sans-serif";
    c.fillText(
      Math.round(state.sailed) + " 米 · 转向穿过来风 " + state.tacks + " 次",
      margin,
      h - 31,
    );
  }
}
export function sailMap() {
  const root = document.createElement("aside");
  root.className = "sail-dial";
  root.setAttribute("aria-label", "帆船航线与风向");
  root.innerHTML =
    '<canvas width="320" height="188" aria-label="浮标与小船的位置"></canvas><div><b></b><span></span></div>';
  const canvas = root.querySelector("canvas"),
    name = root.querySelector("b"),
    trim = root.querySelector("span");
  let last = -1;
  return {
    root,
    update(t, state, route, force = false) {
      if (!force && t - last < 0.16) return;
      last = t;
      chart(canvas, { ...state, route });
      name.textContent = markNames[Math.min(3, state.leg)];
      trim.textContent =
        state.pressure < 0.1
          ? "帆在抖"
          : state.autoSheet
            ? "自动调帆"
            : state.sheet < 0.3
              ? "收紧帆"
              : state.sheet > 0.68
                ? "放开帆"
                : "半开帆";
    },
  };
}
function receiptKey(route) {
  return "zoo-topia.sailing-track." + route + ".v1";
}
export function savePassage(route, s) {
  const data = {
    route,
    x: s.x,
    z: s.z,
    heading: s.heading,
    leg: 4,
    tacks: s.tacks,
    sailed: s.sailed,
    track: s.track.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]),
  };
  try {
    localStorage.setItem(receiptKey(route), JSON.stringify(data));
  } catch {}
  return data;
}
export function readPassage(route) {
  try {
    const v = JSON.parse(localStorage.getItem(receiptKey(route)));
    if (
      v?.route === route &&
      v.leg === 4 &&
      [v.x, v.z, v.heading, v.tacks, v.sailed].every(Number.isFinite) &&
      Array.isArray(v.track) &&
      v.track.length <= 768 &&
      v.track.every(
        (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
      )
    )
      return v;
  } catch {}
  return null;
}
export function showPassage(data, showPanel) {
  showPanel(
    sailCourses[data.route].name,
    "<div class='sail-log'><canvas width='1200' height='790' aria-label='这次实航的海图'></canvas><a class='save-art' download='我的海湾航海图.png'>保存航海图</a></div>",
  );
  const canvas = document.querySelector(".sail-log canvas");
  chart(canvas, data, true);
  document.querySelector(".sail-log a").href = canvas.toDataURL("image/png");
}
