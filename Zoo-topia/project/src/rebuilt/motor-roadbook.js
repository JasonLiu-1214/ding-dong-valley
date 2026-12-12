import * as T from "three";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import { groundY } from "./garden-terrain.js";

export const milestones = [
  {
    id: "roadcrown",
    name: "城堡皇冠",
    at: 0.076,
    side: 1,
    symbol: "castle",
    color: 0xc78076,
  },
  {
    id: "roadbell",
    name: "林间双铃",
    at: 0.252,
    side: 1,
    symbol: "bell",
    color: 0x689c87,
  },
  {
    id: "roadwheel",
    name: "山谷风轮",
    at: 0.605,
    side: 1,
    symbol: "ferris-wheel",
    color: 0x698ea0,
  },
];
function plaque(mark) {
  const g = new T.Group(),
    brass = 0xe2bb79,
    ink = 0xf6deb0;
  for (const s of [-1, 1]) box(g, 0x946f52, s * 0.35, 0.62, 0, 0.1, 1.31, 0.12);
  const disk = lathe(
    g,
    mark.color,
    0,
    1.4,
    0,
    [
      [0.0, -0.07],
      [0.57, -0.07],
      [0.58, -0.051],
      [0.58, 0.051],
      [0.57, 0.07],
      [0, 0.07],
    ],
    48,
  );
  disk.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const face = new T.Group();
    g.add(face);
    face.position.set(0, 1.4, side * 0.074);
    face.rotation.y = side < 0 ? Math.PI : 0;
    ring(face, brass, 0, 0, 0.017, 0.512, 0.021);
    if (mark.id === "roadcrown") {
      const shape = new T.Shape();
      [
        [-0.31, 0.14],
        [-0.126, 0.03],
        [0, 0.28],
        [0.126, 0.03],
        [0.31, 0.14],
        [0.248, -0.17],
        [-0.248, -0.17],
      ].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      shape.closePath();
      piece(
        face,
        new T.ExtrudeGeometry(shape, { depth: 0.028, bevelEnabled: false }),
        ink,
        0,
        -0.013,
        0.024,
      );
      for (const [x, y] of [
        [-0.31, 0.14],
        [0, 0.28],
        [0.31, 0.14],
      ])
        oval(face, brass, x, y, 0.058, 0.043, 0.043, 0.026);
      box(face, brass, 0, -0.218, 0.061, 0.5, 0.048, 0.033);
    } else if (mark.id === "roadbell") {
      wire(
        face,
        brass,
        [
          [-0.25, 0.12, 0.034],
          [-0.22, 0.26, 0.034],
          [0, 0.3, 0.034],
          [0.22, 0.21, 0.034],
          [0.23, 0.11, 0.034],
        ],
        0.024,
      );
      for (const s of [-1, 1]) {
        const b = lathe(
          face,
          ink,
          s * 0.17,
          0.025,
          0.05,
          [
            [0.16, -0.13],
            [0.105, -0.05],
            [0.08, 0.1],
            [0.025, 0.13],
          ],
          18,
        );
        b.rotation.z = s * 0.19;
        oval(face, brass, s * 0.17, -0.112, 0.052, 0.047, 0.051, 0.045);
      }
    } else {
      ring(face, ink, 0, 0.05, 0.047, 0.267, 0.026);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        box(face, brass, 0, 0.05, 0.041, 0.014, 0.53, 0.019).rotation.z = a;
        oval(
          face,
          j % 2 ? 0xe9b291 : ink,
          Math.sin(a) * 0.276,
          0.05 + Math.cos(a) * 0.276,
          0.08,
          0.045,
          0.037,
          0.026,
        );
      }
      for (const s of [-1, 1])
        box(face, ink, s * 0.083, -0.108, 0.095, 0.043, 0.4, 0.035).rotation.z =
          -s * 0.44;
      box(face, brass, 0, -0.3, 0.078, 0.46, 0.048, 0.05);
    }
  }
  return bake(g);
}
export function makeRoadbook(
  outdoors,
  outings,
  { getPhoto, snapshot, award, refresh },
) {
  let signs,
    active = false,
    seen = new Set(),
    next = null,
    waiting = false,
    settled = false,
    done = false;
  function start() {
    if (!signs) {
      signs = milestones.map((m) => {
        const site = outings.routePoint(m.at),
          mesh = plaque(m),
          side = 1.37 * m.side;
        const x = site.x + site.dz * side,
          z = site.z - site.dx * side;
        mesh.position.set(x, groundY(x, z) + 0.06, z);
        mesh.rotation.y = Math.atan2(site.dx, site.dz) + m.side * 0.32;
        outdoors.add(mesh);
        return { mesh, site };
      });
    }
    seen = new Set(milestones.filter((m) => getPhoto(m.id)).map((m) => m.id));
    if (seen.size === milestones.length) seen.clear();
    active = true;
    done = waiting = settled = false;
    next = milestones.find((m) => !seen.has(m.id));
    signs.forEach((s) => (s.mesh.visible = true));
    refresh();
  }
  function stop() {
    signs?.forEach((s) => (s.mesh.visible = false));
    active = done = waiting = settled = false;
    next = null;
  }
  function update(position) {
    if (!active || done || !next) return;
    const { site } = signs[milestones.indexOf(next)];
    if (
      !waiting &&
      Math.hypot(position.x - site.x, position.z - site.z) < 1.85
    ) {
      waiting = true;
      if (!outings.paused) outings.toggle();
      refresh();
    }
    if (waiting && !settled && Math.abs(outings.speed) < 0.3) {
      settled = true;
      refresh();
    }
  }
  function shutter() {
    if (active && settled && next) snapshot(next.id);
  }
  function saved(id) {
    if (!active || !settled || next?.id !== id) return;
    seen.add(id);
    next = milestones.find((m) => !seen.has(m.id));
    waiting = settled = false;
    done = !next;
    if (done) award("motortrail");
    else if (outings.paused) outings.toggle();
    refresh();
  }
  return {
    start,
    stop,
    update,
    shutter,
    saved,
    get active() {
      return active;
    },
    get complete() {
      return done;
    },
    get waiting() {
      return waiting;
    },
    get settled() {
      return settled;
    },
    get next() {
      return next;
    },
    read() {
      return active
        ? { visited: [...seen], next: next?.id ?? null, waiting, settled, done }
        : null;
    },
    hint() {
      if (done) return "三张风景照都收好啦";
      return (
        (waiting ? (settled ? "到站啦 · " : "慢慢停靠 · ") : "下一站 · ") +
        next.name +
        "　" +
        seen.size +
        " / 3"
      );
    },
  };
}
