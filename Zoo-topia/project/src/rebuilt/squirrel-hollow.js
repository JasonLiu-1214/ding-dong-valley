import * as T from "three";
import { redSquirrel } from "./red-squirrel.js";
import { squirrelGrove } from "./squirrel-grove.js";
import { forestY, nutSites, squirrelCache } from "./squirrel-cache.js";
import { forestNotebook } from "./squirrel-notebook.js";
const key = "zoo-topia.squirrel-hollow.v1";
export function squirrelHollow({
  refresh,
  hint,
  tone,
  stamp,
  photo,
  getPhoto,
  showPanel,
  closePanel,
}) {
  const grove = squirrelGrove(),
    animal = redSquirrel(),
    v = new T.Vector3();
  grove.scene.add(animal.root);
  let sim,
    wide = false,
    angle = 0.67,
    tilt = 0.15;
  function settled(event, draft) {
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {}
    const s = sim.s;
    if (event === "complete") stamp("squirrel");
    if (event === "buried" || event === "found" || event === "complete")
      tone(event === "buried" ? 523 : 659, 0, 0.15);
    const msg =
      event === "buried"
        ? s.cached.length === 3
          ? "三颗榛子都藏好啦，等到下雪再来找"
          : "藏好了，再选一个地方"
        : event === "winter"
          ? "雪落下了，还记得榛子藏在哪儿吗"
          : event === "empty"
            ? "这里没有榛子，再闻闻别处"
            : event === "complete"
              ? "三颗都找到了，红松鼠的冬日午餐准备好了"
              : "找到一颗啦，还有 " + (3 - s.found.length) + " 颗";
    hint(msg);
    refresh();
  }
  function start(reset = false) {
    let previous;
    if (!reset)
      try {
        previous = JSON.parse(localStorage.getItem(key));
      } catch {}
    sim = squirrelCache(previous, settled);
    wide = false;
    angle = 0.67;
    tilt = 0.15;
    grove.reset();
    if (reset)
      try {
        localStorage.setItem(key, JSON.stringify(sim.exportDraft()));
      } catch {}
    update(0);
    hint(
      sim.s.winter
        ? sim.s.phase === "finished"
          ? "三颗榛子都找回来了"
          : "雪把藏果的地方盖住啦"
        : "记住一个地标，看松鼠把榛子藏进去",
    );
    refresh();
  }
  function go(i) {
    if (!sim.visit(i)) return;
    closePanel();
    hint(
      sim.s.winter
        ? "红松鼠去" + nutSites[i].name + "闻一闻"
        : "它叼起榛子，准备藏到" + nutSites[i].name,
    );
    refresh();
  }
  function notebook() {
    const s = sim.s;
    showPanel(
      "红松鼠的藏果手记",
      '<div class="nut-notebook"><img alt="藏果地标和本次藏果路线"><div class="nut-sites"></div><div class="camera-tools"><button data-autumn-page hidden>翻看秋日手记</button><a class="save-art" download="红松鼠的藏果手记.png">保存藏果图</a><button data-portraits hidden>看两季观察照</button></div></div>',
    );
    const root = document.querySelector(".nut-notebook"),
      page = root.querySelector("[data-autumn-page]"),
      portraits = root.querySelector("[data-portraits]");
    let recall = false;
    function redraw() {
      const url = forestNotebook(s, recall).toDataURL("image/png");
      root.querySelector("img").src = url;
      root.querySelector("a").href = url;
      page.setAttribute("aria-pressed", String(recall));
      page.textContent = recall ? "翻回雪地这页" : "翻看秋日手记";
    }
    page.hidden = !s.winter;
    page.onclick = () => {
      recall = !recall;
      redraw();
    };
    redraw();
    const autumn = getPhoto("squirrelfall"),
      winter = getPhoto("squirrelwinter");
    portraits.hidden = !(autumn && winter);
    portraits.onclick = () => observations(autumn, winter);
    nutSites.forEach((q, i) => {
      const b = document.createElement("button");
      b.textContent = q.name;
      b.disabled =
        s.phase !== "ready" ||
        (s.winter
          ? s.found.includes(i)
          : s.cached.includes(i) || s.cached.length >= 3);
      b.onclick = () => go(i);
      root.querySelector(".nut-sites").append(b);
    });
  }
  async function observations(autumn, winter) {
    showPanel(
      "两季的红松鼠",
      '<div class="nut-notebook"><canvas aria-label="我拍的秋冬红松鼠观察卡"></canvas><div class="camera-tools"><button data-back-notes>回藏果手记</button><a class="save-art" download="两季的红松鼠.png" hidden>保存两季观察卡</a></div><p role="status"></p></div>',
    );
    const root = document.querySelector(".nut-notebook"),
      card = root.querySelector("canvas");
    root.querySelector("button").onclick = notebook;
    try {
      const images = await Promise.all(
        [autumn, winter].map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return image;
        }),
      );
      if (!root.isConnected) return;
      card.width = 1200;
      card.height = 850;
      const g = card.getContext("2d");
      g.fillStyle = "#f3ead4";
      g.fillRect(0, 0, 1200, 850);
      g.fillStyle = "#364f43";
      g.font = "bold 54px system-ui";
      g.fillText("两季的红松鼠", 55, 98);
      for (const [i, img] of images.entries()) {
        const x = 48 + i * 565,
          y = 165,
          w = 536,
          h = 480,
          sw = Math.min(img.naturalWidth, (img.naturalHeight * w) / h),
          sh = (sw * h) / w;
        g.save();
        g.beginPath();
        g.roundRect(x, y, w, h, 19);
        g.clip();
        g.drawImage(
          img,
          (img.naturalWidth - sw) / 2,
          (img.naturalHeight - sh) / 2,
          sw,
          sh,
          x,
          y,
          w,
          h,
        );
        g.restore();
        g.font = "bold 34px system-ui";
        g.fillText(i ? "冬日找果" : "秋日藏果", x, 708);
      }
      g.font = "25px system-ui";
      g.fillText(
        "我的观察地点　" + sim.s.cached.map((i) => nutSites[i].name).join("、"),
        51,
        788,
      );
      const link = root.querySelector("a");
      link.href = card.toDataURL("image/png");
      link.hidden = false;
    } catch {
      if (root.isConnected)
        root.querySelector("p").textContent =
          "观察照暂时没能打开，可以回手记再试。";
    }
  }
  function main() {
    const s = sim.s;
    if (s.phase === "finished") {
      start(true);
      return;
    }
    if (s.phase !== "ready") return;
    if (!s.winter && s.cached.length === 3) {
      sim.snow();
      hint("第一片雪落下来了");
      refresh();
    } else notebook();
  }
  function assist() {
    if (sim.assist()) {
      hint("跟着红松鼠走");
      refresh();
    }
  }
  function view() {
    wide = !wide;
    refresh();
  }
  function update(dt) {
    sim.step(dt);
    const s = sim.s;
    animal.root.position.set(s.x, forestY(s.x, s.z), s.z);
    animal.root.rotation.y = s.h;
    animal.update(s);
    grove.update(s);
  }
  function camera(pos, aim, aspect) {
    const s = sim.s;
    if (wide) {
      aim.set(0, 0.16, -0.14);
      const distance = 6.55 * Math.max(1, 1.27 / aspect);
      pos
        .copy(aim)
        .add(
          v.set(
            Math.sin(angle * 0.45) * distance,
            distance * (0.91 + tilt),
            Math.cos(angle * 0.45) * distance,
          ),
        );
    } else {
      aim.set(s.x, forestY(s.x, s.z) + 0.338, s.z);
      const d = 1.78 * Math.max(1, 0.9 / aspect);
      pos
        .copy(aim)
        .add(
          v.set(d * Math.sin(angle), d * (0.22 + tilt), d * Math.cos(angle)),
        );
      pos.y = Math.max(pos.y, forestY(pos.x, pos.z) + 0.32);
    }
  }
  function pick(ray) {
    if (sim.s.phase !== "ready") return;
    let best = -1,
      dist = Infinity;
    grove.markers.forEach((m, i) => {
      const d = ray.ray.distanceToPoint(m);
      if (d < 0.53 && d < dist) {
        dist = d;
        best = i;
      }
    });
    if (best >= 0) go(best);
  }
  return {
    scene: grove.scene,
    start,
    update,
    camera,
    pick,
    notebook,
    main,
    assist,
    view,
    pan(dx, dy) {
      angle -= dx * 0.006;
      tilt = T.MathUtils.clamp(tilt + dy * 0.0022, -0.11, 0.74);
    },
    shot() {
      photo(sim.s.winter ? "squirrelwinter" : "squirrelfall");
    },
    get wide() {
      return wide;
    },
    get state() {
      return sim.s;
    },
    read() {
      const s = sim.s;
      return {
        ...sim.exportDraft(),
        phase: s.phase,
        wide,
        holding: s.holding,
        target: s.target,
        meters: s.meters,
        snow: s.snow,
        feet: s.feet,
        wrong: [...s.wrong],
        at: [s.x, s.z],
      };
    },
  };
}
