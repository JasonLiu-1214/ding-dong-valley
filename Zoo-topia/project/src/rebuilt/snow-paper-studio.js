import * as T from "three";
import { makeSnowCraftTable } from "./snow-craft-table.js";
import { makeFoldedPaper } from "./folded-paper.js";
import {
  tools,
  papers,
  blank,
  draft,
  recipe,
  saveDraft,
  saveWork,
  works,
  chooseSnow,
  currentSnow,
  fromFace,
  paintFlake,
} from "./paper-snow-pattern.js";
const positions = [
    [0.66, 0.71],
    [0.84, 0],
    [0.49, 0.3],
    [0.96, 0.88],
    [0.72, 0.19],
    [0.32, 0.66],
    [0.88, 0.52],
    [0.61, 1],
  ],
  sizes = [0.052, 0.089, 0.144];
export function makeSnowPaperStudio({
  refresh,
  hint,
  tone,
  showPanel,
  closePanel,
  stamp,
  letSnow,
}) {
  const table = makeSnowCraftTable(),
    sheet = makeFoldedPaper(),
    v = new T.Vector3(),
    target = new T.Vector3();
  table.scene.add(sheet.root);
  let pattern,
    tool = 0,
    size = 1,
    fold = 1,
    goal = 1,
    cursor = [...positions[0]],
    number = 0,
    clock = 0,
    snip = -3,
    cutAt,
    selected = null,
    page = 0;
  function settled() {
    return Math.abs(goal - fold) < 0.0001;
  }
  function repaint() {
    sheet.paint(pattern);
    saveDraft(pattern);
    selected = null;
  }
  function start() {
    pattern = draft();
    tool = 0;
    size = 1;
    fold = goal = 1;
    clock = 0;
    snip = -3;
    page = 0;
    selected = null;
    number = pattern.cuts.length;
    cursor = [...positions[number % positions.length]];
    sheet.paint(pattern);
    sheet.place(1);
    hint("点折好的纸剪一处，也可以先选剪口形状");
    refresh();
  }
  function cut(pair = cursor) {
    if (goal !== 1 || !settled()) return;
    if (pattern.cuts.length >= 24) {
      hint("这一张已经剪了二十四处，可以展开看看");
      return;
    }
    const [t, a] = pair;
    if (
      pattern.cuts.some(
        (p) =>
          p[0] === tool &&
          Math.abs(p[1] - t) < 0.014 &&
          Math.abs(p[2] - a) < 0.023 &&
          p[3] === sizes[size],
      )
    ) {
      hint("这里已经剪过了，换个位置吧");
      return;
    }
    cutAt = sheet.point(t, a);
    snip = clock;
    pattern.cuts.push([tool, +t.toFixed(4), +a.toFixed(4), sizes[size]]);
    number++;
    cursor = [...positions[number % positions.length]];
    repaint();
    tone(880 + tool * 80, 0, 0.055);
    hint("剪好" + tools[tool] + "了 · " + pattern.cuts.length + " 处");
    refresh();
  }
  function pick(ray) {
    if (goal !== 1 || !settled()) return;
    const hit = ray.intersectObject(sheet.mesh[0], false)[0];
    if (!hit) return;
    const local = sheet.mesh[0].worldToLocal(hit.point.clone()),
      pair = fromFace(local.x, local.y);
    if (pair) cut(pair);
  }
  function toggle() {
    if (!settled()) return;
    goal = goal ? 0 : 1;
    table.scissors.visible = false;
    sheet.stencil(false);
    hint(goal ? "沿着折痕合起来" : "十二片纸面正在慢慢展开");
    refresh();
  }
  function select(i) {
    tool = i;
    hint("剪口 · " + tools[i]);
    refresh();
  }
  function changeSize() {
    size = (size + 1) % sizes.length;
    refresh();
  }
  function color() {
    pattern.paper = (pattern.paper + 1) % papers.length;
    repaint();
    hint(papers[pattern.paper][0] + "色纸");
    refresh();
  }
  function undo() {
    if (!pattern.cuts.length) return;
    pattern.cuts.pop();
    number = pattern.cuts.length;
    cursor = [...positions[number % positions.length]];
    repaint();
    hint("已撤回上一剪");
    refresh();
  }
  function key(k) {
    if (goal !== 1 || !settled()) return;
    const offsets = {
      arrowup: [0.06, 0],
      w: [0.06, 0],
      arrowdown: [-0.06, 0],
      s: [-0.06, 0],
      arrowleft: [0, -0.12],
      a: [0, -0.12],
      arrowright: [0, 0.12],
      d: [0, 0.12],
    };
    if (offsets[k]) {
      cursor = [
        T.MathUtils.clamp(cursor[0] + offsets[k][0], 0.18, 1),
        T.MathUtils.clamp(cursor[1] + offsets[k][1], 0, 1),
      ];
    }
    if (k === " " || k === "e") cut();
  }
  function apply() {
    if (!settled() || !pattern.cuts.length) return;
    const chosen = selected ?? { name: "我剪的雪花", pattern: recipe(pattern) };
    chooseSnow(chosen);
    letSnow(chosen.name);
  }
  function save() {
    if (goal || !settled() || !pattern.cuts.length) return;
    showPanel(
      "收藏纸雪花",
      '<form class="snow-paper-save"><div class="paper-proof"><canvas width="1200" height="1200"></canvas></div><label>雪花名字 <input maxlength="24" aria-label="雪花名字" autocomplete="off"></label><div class="track-actions"><button class="primary" type="submit">收进雪花册</button><a class="save-art" download="我的纸雪花.png">保存透明贴纸</a></div></form>',
    );
    const f = document.querySelector(".snow-paper-save"),
      c = f.querySelector("canvas"),
      input = f.querySelector("input");
    input.value = selected?.name ?? "窗边的雪";
    paintFlake(c, pattern);
    f.querySelector("a").href = c.toDataURL("image/png");
    f.onsubmit = (e) => {
      e.preventDefault();
      const { row, saved } = saveWork(pattern, input.value);
      selected = row;
      if (row.pattern.cuts.length >= 3) stamp("papersnow");
      closePanel();
      hint(
        saved
          ? "《" + row.name + "》收好了"
          : "这次浏览可以继续使用，也能下载透明贴纸",
      );
      refresh();
    };
  }
  function book() {
    const rows = works();
    page = Math.max(0, Math.min(page, Math.ceil(rows.length / 6) - 1));
    const active = currentSnow();
    showPanel(
      "我的雪花册",
      '<div class="snow-paper-book"><div class="track-actions"><button data-new-paper>换张新纸</button>' +
        (active ? "<button data-plain-snow>恢复普通雪花</button>" : "") +
        '</div><div class="paper-book-grid"></div><div class="track-actions" data-paper-pages></div></div>',
    );
    const root = document.querySelector(".snow-paper-book"),
      grid = root.querySelector(".paper-book-grid");
    root.querySelector("[data-new-paper]").onclick = () => {
      if (pattern.cuts.length) {
        showPanel(
          "换张新纸",
          '<p>换纸会替换桌上还没收藏的剪纸。</p><div class="track-actions"><button data-keep-paper>继续剪这张</button><button data-start-paper>换张新纸</button></div>',
        );
        document.querySelector("[data-keep-paper]").onclick = closePanel;
        document.querySelector("[data-start-paper]").onclick = newSheet;
      } else newSheet();
    };
    if (active)
      root.querySelector("[data-plain-snow]").onclick = () => {
        chooseSnow(null);
        book();
        hint("乐园恢复了普通雪花");
      };
    for (const row of rows.slice(page * 6, page * 6 + 6)) {
      const b = document.createElement("button"),
        c = document.createElement("canvas"),
        n = document.createElement("span");
      c.width = c.height = 180;
      paintFlake(c, row.pattern);
      n.textContent = row.name;
      b.append(c, n);
      b.onclick = () => {
        pattern = recipe(row.pattern);
        selected = row;
        saveDraft(pattern);
        fold = goal = 0;
        sheet.place(0);
        sheet.paint(pattern);
        closePanel();
        hint(row.name);
        refresh();
      };
      grid.append(b);
    }
    if (!rows.length) grid.textContent = "展开剪纸后，可以把它收在这里。";
    for (const [label, dir] of [
      ["上一页", -1],
      ["下一页", 1],
    ])
      if (page + dir >= 0 && (page + dir) * 6 < rows.length) {
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = () => {
          page += dir;
          book();
        };
        root.querySelector("[data-paper-pages]").append(b);
      }
  }
  function newSheet() {
    pattern = blank();
    number = 0;
    cursor = [...positions[0]];
    fold = goal = 1;
    sheet.place(1);
    repaint();
    closePanel();
    hint("一张新的折纸");
    refresh();
  }
  function update(dt) {
    clock += dt;
    if (!settled()) {
      fold = T.MathUtils.clamp(fold + Math.sign(goal - fold) * dt * 0.67, 0, 1);
      sheet.place(fold);
      if (settled()) {
        hint(goal ? "点折纸剪一处" : "纸雪花展开啦");
        refresh();
      }
    }
    table.scissors.visible = goal === 1 && settled();
    sheet.stencil(table.scissors.visible, ...cursor, tool, sizes[size]);
    if (table.scissors.visible) {
      const t = clock - snip,
        rest = v.set(0.68, 1.115, -0.48);
      if (cutAt && t < 0.65) {
        const z = Math.sin(Math.PI * Math.min(1, t / 0.65));
        target.copy(cutAt);
        target.z += 0.34;
        target.y += 0.06;
        table.scissors.position.copy(rest).lerp(target, z);
      } else table.scissors.position.copy(rest);
      table.scissors.rotation.y = cutAt && t < 0.65 ? -0.11 : 0.28;
      table.blades.forEach(
        (b, i) =>
          (b.rotation.y =
            (i ? 1 : -1) *
            (0.23 - (t < 0.65 ? 0.2 * Math.sin((t / 0.65) * Math.PI) : 0))),
      );
    }
  }
  function camera(pos, aim, aspect) {
    const folded = T.MathUtils.smoothstep(fold, 0, 1),
      wide = Math.max(1, 0.83 / aspect);
    aim.set(0.2 * folded, 1.12 + sheet.lift * 0.53, -0.65 * folded);
    const dist = (2.9 - 1.56 * folded) * wide;
    pos.copy(aim).add(v.set(0.02, dist * 1.22, dist * 0.65));
  }
  return {
    scene: table.scene,
    start,
    update,
    camera,
    pick,
    key,
    cut,
    toggle,
    select,
    changeSize,
    color,
    undo,
    book,
    apply,
    save,
    get folded() {
      return goal === 1;
    },
    get busy() {
      return !settled();
    },
    get tool() {
      return tool;
    },
    get size() {
      return ["小", "中", "大"][size];
    },
    get paper() {
      return papers[pattern.paper][0];
    },
    get count() {
      return pattern.cuts.length;
    },
    read(camera) {
      const q = sheet.point(...cursor).project(camera);
      return {
        fold,
        goal,
        ready: settled(),
        tool,
        cuts: pattern.cuts.map((p) => [...p]),
        color: pattern.paper,
        cursor: [...cursor],
        screen: [q.x, q.y],
        name: selected?.name ?? "",
        activeSnow: currentSnow()?.name ?? null,
      };
    },
  };
}
