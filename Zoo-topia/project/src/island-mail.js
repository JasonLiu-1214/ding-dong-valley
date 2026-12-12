import {
  mailStops,
  mailCargo,
  mailSeals,
  mailOrder,
  receiptList,
} from "./island-mail-store.js";
const inks = ["#be6043", "#337b83", "#6876a0"];
export function sealShape(g, i, x, y, r) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.strokeStyle = g.fillStyle = inks[i];
  g.lineWidth = 0.065;
  g.beginPath();
  g.arc(0, 0, 0.91, 0, 2 * Math.PI);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 0.79, 0, 2 * Math.PI);
  g.lineWidth = 0.018;
  g.stroke();
  g.beginPath();
  if (i === 0) {
    const leaf = [
      [0, -0.65],
      [0.13, -0.33],
      [0.26, -0.43],
      [0.23, -0.1],
      [0.53, -0.29],
      [0.49, -0.06],
      [0.63, -0.08],
      [0.46, 0.18],
      [0.52, 0.24],
      [0.1, 0.34],
      [0.04, 0.58],
      [-0.02, 0.58],
      [-0.04, 0.33],
      [-0.48, 0.26],
      [-0.42, 0.14],
      [-0.62, -0.08],
      [-0.46, -0.04],
      [-0.49, -0.28],
      [-0.2, -0.1],
      [-0.25, -0.43],
      [-0.1, -0.33],
    ];
    leaf.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b)));
    g.closePath();
    g.fill();
  } else if (i === 1) {
    g.lineWidth = 0.057;
    for (let n = 0; n < 118; n++) {
      const a = n * 0.069,
        rr = 0.021 + 0.066 * a;
      const q = rr * Math.cos(a),
        v = rr * Math.sin(a);
      n ? g.lineTo(q, v) : g.moveTo(q, v);
    }
    g.stroke();
    g.beginPath();
    g.moveTo(-0.19, 0.51);
    g.quadraticCurveTo(0.01, 0.64, 0.48, 0.43);
    g.stroke();
  } else {
    g.moveTo(-0.47, 0.26);
    g.bezierCurveTo(-0.77, 0.23, -0.68, -0.14, -0.43, -0.18);
    g.bezierCurveTo(-0.38, -0.54, 0.13, -0.55, 0.24, -0.25);
    g.bezierCurveTo(0.64, -0.39, 0.79, 0.23, 0.47, 0.26);
    g.closePath();
    g.fill();
  }
  g.restore();
}
function receiptCanvas(o) {
  const c = document.createElement("canvas");
  c.width = 1240;
  c.height = 820;
  const g = c.getContext("2d");
  g.fillStyle = "#f6eed8";
  g.fillRect(0, 0, c.width, c.height);
  for (let i = -60; i < 1300; i += 50) {
    g.fillStyle = i % 100 ? "#4c817a" : "#b86b54";
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 23, 0);
    g.lineTo(i + 6, 15);
    g.lineTo(i - 18, 15);
    g.fill();
  }
  const write = (t, x, y, size, color = "#325346", weight = 500) => {
    g.fillStyle = color;
    g.font = weight + " " + size + "px system-ui";
    g.fillText(t, x, y);
  };
  write("风铃谷 · Ding-Dong Valley · 岛邮局", 65, 84, 26);
  write("海陆空联运邮单", 60, 181, 73, "#25483f", 700);
  write("收件地", 69, 256, 23);
  write(mailStops[o.route], 66, 322, 53, "#25483f", 650);
  write("随袋物品  ·  " + mailCargo[o.route], 67, 380, 27);
  sealShape(g, o.seal, 1048, 238, 111);
  g.strokeStyle = "#b9b497";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(65, 425);
  g.lineTo(1170, 425);
  g.stroke();
  const marks = [
    ["灯塔港装车", "摩托 " + Math.round(o.road) + " 米"],
    ["枫叶岛换乘", "渡轮 " + Math.round(o.sea) + " 米"],
    ["水上邮机送达", "航程 " + Math.round(o.air) + " 米"],
  ];
  g.strokeStyle = "#699081";
  g.lineWidth = 5;
  g.setLineDash([11, 9]);
  g.beginPath();
  g.moveTo(143, 492);
  g.lineTo(1025, 492);
  g.stroke();
  g.setLineDash([]);
  marks.forEach(([a, b], i) => {
    const x = 148 + i * 435;
    g.fillStyle = ["#55806c", "#438893", "#b26d4b"][i];
    g.beginPath();
    g.arc(x, 492, 22, 0, Math.PI * 2);
    g.fill();
    g.textAlign = "center";
    write(a, x, 572, 33, "#2e5147", 650);
    write(b, x, 625, 27);
  });
  g.textAlign = "left";
  write(
    new Date(o.delivered).toLocaleDateString("zh-CN") + " 签收",
    66,
    752,
    26,
  );
  g.textAlign = "right";
  write("邮袋 " + o.id.slice(0, 8).toUpperCase(), 1171, 752, 22);
  return c;
}
export function mailDesk(showPanel, onPack) {
  let route = 0,
    seal = 0;
  showPanel(
    "给小岛装一份邮袋",
    '<div class="mail-desk"><fieldset><legend>送到哪里</legend>' +
      mailStops
        .map(
          (n, i) =>
            '<button data-mail-route="' +
            i +
            '">' +
            n +
            " · " +
            mailCargo[i] +
            "</button>",
        )
        .join("") +
      "</fieldset><fieldset><legend>选一枚邮戳</legend>" +
      mailSeals
        .map(
          (n, i) =>
            '<button data-mail-seal="' +
            i +
            '"><canvas width="72" height="72" aria-hidden="true"></canvas>' +
            n +
            "</button>",
        )
        .join("") +
      '</fieldset><button class="primary" data-mail-pack>装上摩托</button></div>',
  );
  const root = document.querySelector(".mail-desk");
  const routes = [...root.querySelectorAll("[data-mail-route]")],
    seals = [...root.querySelectorAll("[data-mail-seal]")];
  function paint() {
    routes.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(route === i)),
    );
    seals.forEach((b, i) => b.setAttribute("aria-pressed", String(seal === i)));
  }
  routes.forEach(
    (b, i) =>
      (b.onclick = () => {
        route = i;
        paint();
      }),
  );
  seals.forEach((b, i) => {
    sealShape(b.querySelector("canvas").getContext("2d"), i, 36, 36, 34);
    b.onclick = () => {
      seal = i;
      paint();
    };
  });
  root.querySelector("[data-mail-pack]").onclick = () => onPack(route, seal);
  paint();
}
export function mailLedger(showPanel, resume, selected) {
  const recent = receiptList(),
    current = mailOrder(),
    chosen = recent.find((r) => r.id === selected) || recent[0];
  showPanel(
    "岛邮投递簿",
    '<div class="mail-ledger"><div data-mail-live></div><div data-mail-records></div><div data-mail-print></div></div>',
  );
  const root = document.querySelector(".mail-ledger"),
    live = root.querySelector("[data-mail-live]"),
    records = root.querySelector("[data-mail-records]"),
    print = root.querySelector("[data-mail-print]");
  function button(target, label, action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = action;
    target.append(b);
    return b;
  }
  if (current && current.phase !== "delivered") {
    const p = document.createElement("p");
    p.textContent = mailCargo[current.route] + " → " + mailStops[current.route];
    live.append(p);
    const land = current.phase === "packed",
      port = current.phase === "island";
    button(
      live,
      land ? "回灯塔港骑车" : port ? "回枫叶岛换乘" : "回水上邮机",
      () => resume(land || port ? "motorferry" : "seaplane"),
    );
  } else button(live, "去灯塔港装邮袋", () => resume("motorferry"));
  for (const o of recent)
    button(records, mailStops[o.route] + " · " + mailSeals[o.seal], () =>
      mailLedger(showPanel, resume, o.id),
    ).setAttribute("aria-pressed", String(chosen?.id === o.id));
  if (chosen) {
    const c = receiptCanvas(chosen);
    c.setAttribute("aria-label", mailStops[chosen.route] + "的海陆空联运邮单");
    print.append(c);
    const a = document.createElement("a");
    a.textContent = "保存联运邮单";
    a.className = "save-art";
    a.download = mailStops[chosen.route] + "-联运邮单.png";
    a.href = c.toDataURL("image/png");
    print.append(a);
  }
}
