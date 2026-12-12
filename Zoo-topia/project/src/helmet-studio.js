import * as T from "three";
import { makeHeroRabbit } from "./hero-rabbit.js";
import {
  makeRidingHelmet,
  helmetMarks,
  shellPaints,
} from "./rebuilt/riding-helmet.js";
import { bake, box, lathe, wire } from "./rebuilt/craft.js";

function fittingRoom() {
  const scene = new T.Scene(),
    display = new T.Group(),
    room = new T.Group(),
    paper = 0xf2ddba;
  scene.background = new T.Color(0xc6d3cb);
  scene.fog = new T.Fog(0xc6d3cb, 4, 7);
  scene.add(new T.HemisphereLight(0xfff1d9, 0xd0bda7, 1.9));
  const light = new T.DirectionalLight(0xffe4bc, 2.4);
  light.position.set(-2.4, 3.4, 3.5);
  scene.add(light);
  const rim = new T.DirectionalLight(0xd5edff, 1.5);
  rim.position.set(2, 2.2, -2.2);
  scene.add(rim);
  box(room, 0x99aca0, 0, -0.16, 0, 11, 0.22, 8);
  box(room, 0x88a69e, 0, 1.4, -2.2, 12, 4, 0.08);
  for (let i = -12; i <= 12; i++)
    box(room, 0x98b0a6, i * 0.34, 1.4, -2.14, 0.013, 4, 0.013);
  for (const y of [0.46, 1.55])
    for (const x of [-1.6, 1.6]) {
      box(room, paper, x, y, -2.0, 1.72, 0.05, 0.27);
      box(room, 0xb58261, x, y - 0.053, -2.06, 1.68, 0.052, 0.15);
      for (const dir of [-1, 1])
        wire(
          room,
          0xaa976f,
          [
            [x + dir * 0.54, y - 0.2, -2.1],
            [x + dir * 0.54, y - 0.055, -1.91],
            [x + dir * 0.54, y - 0.042, -1.9],
          ],
          0.014,
        );
    }
  for (const [x, y] of [
    [-1.87, 0.49],
    [1.84, 1.58],
  ]) {
    lathe(
      room,
      0xd5af78,
      x,
      y,
      -1.99,
      [
        [0.1, 0],
        [0.095, 0.1],
        [0.087, 0.16],
        [0.08, 0.17],
      ],
      20,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.035;
      wire(
        room,
        0xa88a68,
        [
          [x + a * 0.25, y + 0.08, -1.99],
          [x + a, y + 0.28 + i * 0.018, -1.99],
          [x + a * 1.25, y + 0.32 + i * 0.018, -2.0],
        ],
        0.008,
      );
    }
  }
  for (let j = 0; j < 2; j++)
    for (const [i, color] of shellPaints.entries()) {
      const x = (i < 2 ? -1.48 : 1.18) + (i % 2) * 0.255,
        y = j ? 1.58 : 0.49;
      lathe(
        room,
        color[2],
        x,
        y,
        -2.01,
        [
          [0.075, 0],
          [0.077, 0.145],
          [0.064, 0.16],
          [0.055, 0.16],
        ],
        18,
      );
      lathe(
        room,
        0xcbad7b,
        x,
        y + 0.16,
        -2.01,
        [
          [0.065, 0],
          [0.065, 0.015],
        ],
        18,
      );
    }
  lathe(
    room,
    0x9e7151,
    0,
    -0.12,
    0,
    [
      [0.82, 0],
      [0.85, 0.07],
      [0.82, 0.14],
      [0.74, 0.16],
    ],
    64,
  );
  lathe(
    room,
    paper,
    0,
    0.044,
    0,
    [
      [0.75, 0],
      [0.76, 0.021],
      [0.73, 0.037],
      [0, 0.037],
    ],
    64,
  );
  scene.add(bake(room), display);
  const model = makeHeroRabbit({ character: "child" }),
    helmet = makeRidingHelmet();
  model.userData.fitRidingHelmet(helmet.group)(true);
  model.position.y = 0.081;
  display.add(model);
  model.userData.update(0.5, 0, false);
  return { scene, display, helmet };
}
export function makeHelmetStudio({
  renderer,
  environment,
  showPanel,
  closePanel,
  load,
  wear,
  ride,
}) {
  let studio,
    view = null,
    cam,
    drawFrame = 0,
    observer,
    canvas,
    g,
    turn = 0.32,
    wide = false,
    draft,
    grab = null,
    pixels = null,
    image = null;
  function stop() {
    cancelAnimationFrame(drawFrame);
    drawFrame = 0;
    observer?.disconnect();
    observer = null;
    view?.dispose();
    view = null;
    pixels = image = null;
    canvas = null;
    g = null;
    grab = null;
  }
  function redraw() {
    if (!canvas?.isConnected || !view || renderer.getContext().isContextLost())
      return;
    const w = Math.max(
        1,
        Math.min(
          660,
          Math.round(canvas.clientWidth * Math.min(1.65, devicePixelRatio)),
        ),
      ),
      h = Math.max(
        1,
        Math.round((w * canvas.clientHeight) / Math.max(1, canvas.clientWidth)),
      );
    if (
      canvas.width !== w ||
      canvas.height !== h ||
      view.width !== w ||
      view.height !== h
    ) {
      canvas.width = w;
      canvas.height = h;
      view.setSize(w, h);
      pixels = new Uint8Array(w * h * 4);
      image = g.createImageData(w, h);
    }
    cam.aspect = w / h;
    const focal = wide ? 0.73 : 1.15,
      dist = wide ? 2.52 : 1.59;
    cam.position.set(0, focal + (wide ? 0.18 : 0.075), dist);
    cam.lookAt(0, focal, 0);
    cam.updateProjectionMatrix();
    studio.display.rotation.y = turn;
    studio.scene.environment = environment();
    studio.scene.environmentIntensity = 0.31;
    const old = renderer.getRenderTarget(),
      face = renderer.getActiveCubeFace(),
      level = renderer.getActiveMipmapLevel();
    try {
      renderer.setRenderTarget(view);
      renderer.render(studio.scene, cam);
      renderer.readRenderTargetPixels(view, 0, 0, w, h, pixels);
      const stride = w * 4;
      for (let y = 0; y < h; y++)
        image.data.set(
          pixels.subarray(y * stride, (y + 1) * stride),
          (h - y - 1) * stride,
        );
      g.putImageData(image, 0, 0);
    } finally {
      renderer.setRenderTarget(old, face, level);
    }
  }
  function schedule() {
    if (!drawFrame)
      drawFrame = requestAnimationFrame(() => {
        drawFrame = 0;
        redraw();
      });
  }
  function open() {
    showPanel(
      "骑行头盔工坊",
      '<div class="helmet-studio"><div class="helmet-preview"><canvas tabindex="0" aria-label="三维试戴，按左右键转动"></canvas><div><button data-turn="-1" aria-label="向左转">←</button><button data-size>看全身</button><button data-turn="1" aria-label="向右转">→</button></div></div><fieldset class="helmet-paints"><legend>盔壳颜色</legend></fieldset><fieldset class="helmet-marks"><legend>两侧贴花</legend></fieldset><div class="helmet-finish"><button data-visor></button><button data-save>保存涂装</button><button class="primary" data-ride>戴好去骑车</button></div><span class="helmet-status" role="status"></span></div>',
    );
    stop();
    studio ??= fittingRoom();
    cam ??= new T.PerspectiveCamera(36, 1, 0.02, 10);
    draft = { ...load() };
    wide = false;
    turn = 0.5;
    const body = document.querySelector(".helmet-studio"),
      stat = body.querySelector("[role=status]"),
      visor = body.querySelector("[data-visor]");
    canvas = body.querySelector("canvas");
    g = canvas.getContext("2d", { alpha: false });
    view = new T.WebGLRenderTarget(1, 1, {
      colorSpace: T.SRGBColorSpace,
      depthBuffer: true,
    });
    view.texture.colorSpace = T.SRGBColorSpace;
    function paint() {
      studio.helmet.apply(draft);
      for (const b of body.querySelectorAll("[data-paint],[data-mark]"))
        b.setAttribute(
          "aria-pressed",
          String(
            b.dataset.paint === draft.paint || b.dataset.mark === draft.mark,
          ),
        );
      visor.textContent = draft.visor ? "抬起镜片" : "放下镜片";
      stat.textContent = "";
      schedule();
    }
    function choices(rows, field, selector) {
      for (const [id, name, color] of rows) {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset[field] = id;
        b.textContent = name;
        if (color) b.style.setProperty("--shell-paint", color);
        b.onclick = () => {
          draft[field] = id;
          paint();
        };
        body.querySelector(selector).append(b);
      }
    }
    choices(shellPaints, "paint", ".helmet-paints");
    choices(helmetMarks, "mark", ".helmet-marks");
    const rotate = (d) => {
      turn += d;
      schedule();
    };
    body
      .querySelectorAll("[data-turn]")
      .forEach(
        (b) =>
          (b.onclick = () => rotate((Number(b.dataset.turn) * Math.PI) / 6)),
      );
    const size = body.querySelector("[data-size]");
    size.onclick = () => {
      wide = !wide;
      size.textContent = wide ? "看头盔" : "看全身";
      schedule();
    };
    visor.onclick = () => {
      draft.visor = !draft.visor;
      paint();
    };
    body.querySelector("[data-save]").onclick = () => {
      stat.textContent = wear(draft) ? "涂装已保存" : "本次游园已换好头盔";
    };
    body.querySelector("[data-ride]").onclick = () => {
      wear(draft);
      closePanel();
      stop();
      ride();
    };
    canvas.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        rotate(e.key === "ArrowLeft" ? -0.17 : 0.17);
      }
    };
    canvas.onpointerdown = (e) => {
      if (grab || e.button !== 0) return;
      grab = { id: e.pointerId, x: e.clientX };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (grab?.id !== e.pointerId) return;
      rotate((e.clientX - grab.x) * 0.014);
      grab.x = e.clientX;
    };
    canvas.onlostpointercapture =
      canvas.onpointercancel =
      canvas.onpointerup =
        (e) => {
          if (grab?.id === e.pointerId) grab = null;
        };
    observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    paint();
  }
  return { open, stop };
}
