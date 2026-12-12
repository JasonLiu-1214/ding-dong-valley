import { glassPane } from "./window-glass.js";
const clamp = (v) => Math.min(1, Math.max(0, v));
function trace(pane, kind) {
  const op = pane.add(0.018);
  const lines = [];
  if (kind === "ship") {
    lines.push(
      [
        [0.25, 0.58],
        [0.76, 0.58],
        [0.65, 0.73],
        [0.38, 0.73],
        [0.25, 0.58],
      ],
      [
        [0.49, 0.56],
        [0.49, 0.24],
        [0.32, 0.53],
        [0.49, 0.53],
      ],
      [
        [0.53, 0.3],
        [0.69, 0.53],
        [0.53, 0.53],
      ],
    );
  } else if (kind === "bus") {
    lines.push([
      [0.49, 0.72],
      [0.48, 0.54],
      [0.32, 0.46],
      [0.36, 0.43],
      [0.28, 0.31],
      [0.41, 0.35],
      [0.42, 0.28],
      [0.48, 0.35],
      [0.53, 0.18],
      [0.58, 0.34],
      [0.65, 0.29],
      [0.62, 0.4],
      [0.74, 0.36],
      [0.68, 0.46],
      [0.71, 0.48],
      [0.54, 0.56],
      [0.49, 0.72],
    ]);
  } else {
    // Sample joined cubic curves so the stencil uses the same soft finger as freehand.
    const pts = [[0.26, 0.61]],
      curves = [
        [
          [0.15, 0.6],
          [0.19, 0.42],
          [0.31, 0.45],
        ],
        [
          [0.31, 0.29],
          [0.49, 0.23],
          [0.55, 0.39],
        ],
        [
          [0.66, 0.31],
          [0.76, 0.41],
          [0.71, 0.5],
        ],
        [
          [0.83, 0.5],
          [0.84, 0.63],
          [0.71, 0.63],
        ],
        [
          [0.55, 0.65],
          [0.42, 0.62],
          [0.26, 0.61],
        ],
      ];
    for (const [c, d, end] of curves) {
      const a = pts.at(-1);
      for (let i = 1; i <= 14; i++) {
        const t = i / 14,
          u = 1 - t;
        pts.push(
          [0, 1].map(
            (j) =>
              u ** 3 * a[j] +
              3 * u * u * t * c[j] +
              3 * u * t * t * d[j] +
              t ** 3 * end[j],
          ),
        );
      }
    }
    lines.push(pts);
  }
  for (const line of lines) line.forEach((p, i) => pane.move(op, p, !i));
}
export function openWindowArt(
  source,
  { kind, name, snow, showPanel, compose },
) {
  const pane = glassPane(source, snow),
    stencil =
      kind === "ship"
        ? "描一艘小船"
        : kind === "bus"
          ? "描一片枫叶"
          : "描一朵云";
  showPanel(
    name + " · 旅行雾窗",
    `<div class="window-art"><div class="glass-frame"><canvas tabindex="0" role="img" aria-label="起雾的窗玻璃，用手指擦，或用方向键移动、空格擦窗"></canvas><i class="glass-pointer" hidden></i></div><div class="glass-tools"><div role="group" aria-label="擦窗工具"><button data-glass="finger" aria-pressed="true">指尖</button><button data-glass="mitten" aria-pressed="false">手套</button></div><button data-glass="breath">呼一口气</button><button data-glass="trace">` +
      stencil +
      `</button><button data-glass="undo" disabled>撤回</button><button data-glass="save">拍下窗画</button></div></div>`,
  );
  const root = document.querySelector(".window-art"),
    paper = root.querySelector("canvas"),
    cursor = root.querySelector(".glass-pointer"),
    b = (id) => root.querySelector('[data-glass="' + id + '"]');
  paper.width = pane.w;
  paper.height = pane.h;
  paper.parentElement.style.setProperty("--glass-ratio", pane.w / pane.h);
  let point = [0.5, 0.52],
    radius = 0.03,
    active = null,
    op = null,
    keyDown = false,
    queued = 0;
  function draw() {
    queued = 0;
    if (root.isConnected) {
      pane.paint(paper);
      b("undo").disabled = !pane.canUndo;
    }
  }
  function schedule() {
    if (!queued) queued = requestAnimationFrame(draw);
  }
  function press(v) {
    radius = v === "finger" ? 0.03 : 0.085;
    for (const id of ["finger", "mitten"])
      b(id).setAttribute("aria-pressed", String(id === v));
  }
  for (const id of ["finger", "mitten"]) b(id).onclick = () => press(id);
  b("breath").onclick = () => {
    pane.move(pane.add(0.32, true), point, true);
    draw();
  };
  b("trace").onclick = () => {
    trace(pane, kind);
    draw();
  };
  b("undo").onclick = () => {
    op = null;
    pane.undo();
    draw();
  };
  b("save").onclick = () => {
    draw();
    compose(paper, name + "的窗画");
  };
  function coords(e) {
    const r = paper.getBoundingClientRect();
    return [
      clamp((e.clientX - r.x) / r.width),
      clamp((e.clientY - r.y) / r.height),
    ];
  }
  function stroke(p, start = false) {
    point = p;
    if (start) op = pane.add(radius);
    op = pane.move(op, point, start) || op;
    schedule();
  }
  paper.onpointerdown = (e) => {
    if (active !== null || e.button !== 0) return;
    e.preventDefault();
    paper.focus({ preventScroll: true });
    cursor.hidden = true;
    active = e.pointerId;
    paper.setPointerCapture(active);
    stroke(coords(e), true);
  };
  paper.onpointermove = (e) => {
    if (e.pointerId !== active) return;
    const samples = e.getCoalescedEvents?.() || [];
    for (const sample of samples) stroke(coords(sample));
    stroke(coords(e));
  };
  paper.onpointerup = (e) => {
    if (e.pointerId === active) {
      stroke(coords(e));
      active = null;
      op = null;
    }
  };
  paper.onpointercancel = paper.onlostpointercapture = (e) => {
    if (e.pointerId === active) {
      active = null;
      op = null;
    }
  };
  function marker() {
    cursor.hidden = false;
    cursor.style.left = point[0] * 100 + "%";
    cursor.style.top = point[1] * 100 + "%";
  }
  paper.onkeydown = (e) => {
    const d = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!d && e.code !== "Space") return;
    e.preventDefault();
    e.stopPropagation();
    if (d) {
      point = [clamp(point[0] + d[0] * 0.025), clamp(point[1] + d[1] * 0.025)];
      if (keyDown) stroke(point);
    } else if (!keyDown) {
      keyDown = true;
      stroke(point, true);
    }
    marker();
  };
  paper.onkeyup = (e) => {
    if (e.code === "Space") {
      keyDown = false;
      op = null;
      e.preventDefault();
      e.stopPropagation();
    }
  };
  paper.onblur = () => {
    keyDown = false;
    op = null;
    cursor.hidden = true;
  };
  draw();
}
