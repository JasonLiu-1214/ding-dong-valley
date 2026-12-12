import { inks, motif, stroke, smoothInk } from "./sky-pattern.js";
export function editSkyDrawing({ showPanel, closePanel, read, change, fly }) {
  showPanel(
    "画一条飞行路线",
    `<div class="sky-pencil">
 <div class="sky-stencils" aria-label="添加图案"><button data-stencil="heart">爱心</button><button data-stencil="star">星星</button><button data-stencil="wings">蝴蝶</button><button data-undo-ink>撤一笔</button></div>
 <canvas tabindex="0" aria-label="飞行画板。拖动画线，或用方向键移动、空格落笔或抬笔。"></canvas>
 <div class="sky-inks" role="group" aria-label="烟带颜色">${inks.map((c, i) => '<button aria-label="' + c.name + '" data-ink="' + i + '" style="--ink:' + c.hex + '"><i></i>' + c.name + "</button>").join("")}</div>
 <div class="sky-paper-actions"><span role="status"></span><button class="primary" data-launch-show>让飞机来画</button></div></div>`,
  );
  const root = document.querySelector(".sky-pencil"),
    board = root.querySelector("canvas"),
    g = board.getContext("2d"),
    status = root.querySelector("[role=status]"),
    undo = root.querySelector("[data-undo-ink]"),
    launch = root.querySelector("[data-launch-show]");
  let current = null,
    pointer = null,
    keyboard = false,
    color = read().at(-1)?.color ?? 0,
    cursor = [0.5, 0.5],
    dirty = false;
  function line(s, w, h) {
    const pts = smoothInk(s.points);
    if (!pts.length) return;
    g.strokeStyle = g.fillStyle = inks[s.color].hex;
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = Math.max(3, w * 0.011);
    g.beginPath();
    g.moveTo(pts[0][0] * w, pts[0][1] * h);
    for (const [x, y] of pts) g.lineTo(x * w, y * h);
    g.stroke();
    if (pts.length === 1) {
      g.beginPath();
      g.arc(pts[0][0] * w, pts[0][1] * h, g.lineWidth * 0.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  function draw() {
    const w = board.clientWidth,
      h = board.clientHeight;
    if (!w || !h) return;
    const d = Math.min(2, devicePixelRatio);
    if (
      board.width !== Math.round(w * d) ||
      board.height !== Math.round(h * d)
    ) {
      board.width = Math.round(w * d);
      board.height = Math.round(h * d);
    }
    g.setTransform(board.width / w, 0, 0, board.height / h, 0, 0);
    const gradient = g.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#d2e7e8");
    gradient.addColorStop(1, "#faf2db");
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#5b817f55";
    for (let j = 1; j < 9; j++)
      for (let i = 1; i < 14; i++) {
        g.beginPath();
        g.arc((i * w) / 14, (j * h) / 9, 0.85, 0, 2 * Math.PI);
        g.fill();
      }
    for (const s of read()) line(s, w, h);
    if (current) line(current, w, h);
    if (keyboard) {
      g.beginPath();
      g.arc(cursor[0] * w, cursor[1] * h, 7, 0, 2 * Math.PI);
      g.strokeStyle = "#365d56";
      g.lineWidth = 1.8;
      g.stroke();
    }
    launch.disabled = !read().length && !current;
    undo.disabled = !read().length && !current;
    for (const b of root.querySelectorAll("[data-ink]"))
      b.setAttribute("aria-pressed", String(Number(b.dataset.ink) === color));
  }
  function cap() {
    if (read().length < 48) return false;
    status.textContent = "这张画纸画满啦，可以放飞或撤一笔";
    return true;
  }
  function finish() {
    if (!current) return;
    const next = stroke(current.color, current.points);
    current = null;
    pointer = null;
    if (next) {
      const saved = change([...read(), next]);
      status.textContent = saved ? "" : "这幅画可以试飞，本次未能存档";
    }
    draw();
  }
  function point(e) {
    const b = board.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)),
      Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)),
    ];
  }
  function extend(p) {
    if (!current) return;
    const last = current.points.at(-1);
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.004) return;
    if (current.points.length > 850)
      current = stroke(current.color, current.points);
    current.points.push(p);
  }
  function paintSoon() {
    if (dirty) return;
    dirty = true;
    requestAnimationFrame(() => {
      dirty = false;
      if (root.isConnected) draw();
    });
  }
  board.onpointerdown = (e) => {
    if (pointer !== null || cap()) return;
    finish();
    keyboard = false;
    board.focus({ preventScroll: true });
    pointer = e.pointerId;
    board.setPointerCapture(pointer);
    current = { color, points: [point(e)] };
    draw();
  };
  board.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    const events = e.getCoalescedEvents?.();
    for (const sample of events?.length ? events : [e]) extend(point(sample));
    paintSoon();
  };
  board.onpointerup = (e) => {
    if (e.pointerId === pointer) {
      extend(point(e));
      finish();
    }
  };
  board.onlostpointercapture = board.onpointercancel = (e) => {
    if (e.pointerId === pointer) finish();
  };
  board.onkeydown = (e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (e.repeat) return;
      keyboard = true;
      if (current) finish();
      else if (!cap()) {
        current = { color, points: [[...cursor]] };
        status.textContent = "方向键画线，空格抬笔";
      }
      draw();
      return;
    }
    const dir = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!dir) return;
    e.preventDefault();
    keyboard = true;
    cursor = cursor.map((n, i) =>
      Math.max(
        0.015,
        Math.min(0.985, n + dir[i] * (e.shiftKey ? 0.09 : 0.025)),
      ),
    );
    extend(cursor);
    draw();
  };
  board.onblur = () => {
    if (keyboard) {
      finish();
      keyboard = false;
      draw();
    }
  };
  for (const b of root.querySelectorAll("[data-ink]"))
    b.onclick = () => {
      finish();
      color = Number(b.dataset.ink);
      draw();
    };
  for (const b of root.querySelectorAll("[data-stencil]"))
    b.onclick = () => {
      finish();
      if (cap()) return;
      const ok = change([
        ...read(),
        motif(b.dataset.stencil, color, read().length),
      ]);
      status.textContent = ok ? "" : "本次未能存档";
      draw();
    };
  undo.onclick = () => {
    if (current) {
      current = null;
      pointer = null;
    } else change(read().slice(0, -1));
    status.textContent = "";
    draw();
  };
  const dialog = root.closest("dialog"),
    observer = new ResizeObserver(draw);
  observer.observe(board);
  function detach() {
    finish();
    observer.disconnect();
    dialog.removeEventListener("close", detach);
  }
  dialog.addEventListener("close", detach, { once: true });
  launch.onclick = () => {
    finish();
    if (!read().length) return;
    detach();
    closePanel();
    fly();
  };
  draw();
  return detach;
}
