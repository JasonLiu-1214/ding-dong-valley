import * as T from "three";
import { groundY } from "./garden-terrain.js";
import { bake, finish, lathe, oval, wire } from "./craft.js";
export const telescopeSite = [28, -27.6];
export function makeTelescope(park) {
  const frame = new T.Group(),
    brass = finish(0xc99d59, 0.52, 0.3),
    teal = finish(0x436f6b, 0.34, 0.38);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    wire(
      frame,
      brass,
      [
        [0.38 * Math.cos(a), 0.02, 0.38 * Math.sin(a)],
        [0.21 * Math.cos(a), 0.53, 0.21 * Math.sin(a)],
        [0, 0.87, 0],
      ],
      0.035,
    );
  }
  oval(frame, brass, 0, 0.84, 0, 0.1, 0.12, 0.1);
  const axis = new T.Vector3(0, 0.47, 0.88).normalize(),
    barrel = new T.Group();
  lathe(
    barrel,
    teal,
    0,
    0,
    0,
    [
      [0.066, -0.38],
      [0.078, -0.24],
      [0.106, -0.19],
      [0.121, 0.32],
      [0.144, 0.34],
      [0.144, 0.44],
    ],
    24,
  );
  for (const [y, r] of [
    [-0.35, 0.077],
    [-0.16, 0.112],
    [0.31, 0.137],
    [0.43, 0.148],
  ])
    lathe(
      barrel,
      brass,
      0,
      y,
      0,
      [
        [r, 0],
        [r, 0.028],
      ],
      24,
    );
  oval(barrel, 0x6fabb0, 0, 0.453, 0, 0.132, 0.018, 0.132);
  barrel.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
  barrel.position.set(0, 0.99, 0);
  frame.add(barrel);
  const model = bake(frame);
  model.position.set(
    telescopeSite[0],
    groundY(...telescopeSite) + 0.15,
    telescopeSite[1],
  );
  park.add(model);
}

// Child-sized finder charts. Offsets depict the patterns; the park sky is an illustration.
const charts = [
  {
    id: "dipper",
    name: "北斗七星",
    clue: "七颗星连成一把勺子",
    yaw: -0.57,
    elevation: 0.4,
    points: [
      [-0.96, 0.08],
      [-0.63, 0.25],
      [-0.32, 0.21],
      [-0.04, 0.02],
      [0.48, 0.15],
      [0.68, -0.36],
      [0.1, -0.43],
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: "cassiopeia",
    name: "仙后座",
    clue: "五颗星排成 W",
    yaw: 0,
    elevation: 0.63,
    points: [
      [-0.87, 0.45],
      [-0.43, -0.35],
      [-0.06, 0.18],
      [0.4, -0.42],
      [0.86, 0.33],
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: "triangle",
    name: "夏季大三角",
    clue: "织女星、天津四和牛郎星围成三角形",
    yaw: 0.59,
    elevation: 0.43,
    points: [
      [-0.72, 0.38],
      [0.63, 0.64],
      [0.27, -0.65],
    ],
    segments: [
      [0, 1],
      [1, 2],
      [2, 0],
    ],
  },
];
const chartIcons = charts.map((chart) => {
  const dots = chart.points.map(([x, y]) => [23 + x * 21, 15 - y * 19]);
  const paths = chart.segments
    .map(
      ([i, j]) =>
        '<path d="M' + dots[i].join(" ") + " L" + dots[j].join(" ") + '"/>',
    )
    .join("");
  const stars = dots
    .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.3"/>')
    .join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 30"><g stroke="white" stroke-width="1.35">' +
    paths +
    '</g><g fill="white">' +
    stars +
    "</g></svg>";
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
});
const key = "zoo-topia.star-scope.v1";
function progress() {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    return new Set(
      Array.isArray(ids)
        ? ids.filter((id) => charts.some((c) => c.id === id))
        : [],
    );
  } catch {
    return new Set();
  }
}
function direction(yaw, elevation, target = new T.Vector3()) {
  return target.set(
    -Math.sin(yaw) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(yaw) * Math.cos(elevation),
  );
}
function constellation(chart) {
  const root = new T.Group(),
    center = direction(chart.yaw, chart.elevation);
  const right = new T.Vector3(-Math.cos(chart.yaw), 0, -Math.sin(chart.yaw)),
    up = right.clone().cross(center).normalize();
  const points = chart.points.map(([x, y]) =>
    center
      .clone()
      .multiplyScalar(80)
      .addScaledVector(right, x * 11)
      .addScaledVector(up, y * 11),
  );
  const lines = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(
      chart.segments.flatMap(([i, j]) => [points[i], points[j]]),
    ),
    new T.LineBasicMaterial({
      color: 0xa4a7b1,
      transparent: true,
      opacity: 0.32,
      fog: false,
      depthWrite: false,
    }),
  );
  root.add(lines);
  const stars = new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.ShaderMaterial({
      uniforms: { light: { value: 0 }, pixel: { value: 1 } },
      vertexShader: `uniform float pixel;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=20.*pixel;}`,
      fragmentShader: `uniform float light;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
      float halo=exp(-5.2*r),ray=exp(-20.*min(abs(p.x),abs(p.y)))*pow(max(0.,1.-r),2.5);
      float alpha=max(halo+ray*.58,1.-smoothstep(.12,.27,r));if(alpha<.025)discard;
      gl_FragColor=vec4(mix(vec3(.83,.94,1.),vec3(1.,.78,.40),light)*1.7,min(1.,alpha));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(stars);
  return { root, center, lines, stars };
}
export function makeStarScope(outdoors, { hint, tone, finish, refresh }) {
  const root = new T.Group(),
    sites = charts.map(constellation);
  sites.forEach((s) => root.add(s.root));
  outdoors.add(root);
  const eye = new T.Vector3(
    telescopeSite[0],
    groundY(...telescopeSite) + 1.39,
    telescopeSite[1] + 0.51,
  );
  root.position.copy(eye);
  root.visible = false;
  let yaw = 0,
    elevation = 0.33,
    guide = null,
    found = new Set(),
    finished = false;
  const sight = new T.Vector3();
  function colorSites() {
    sites.forEach((s, i) => {
      const on = found.has(charts[i].id);
      s.lines.material.color.setHex(on ? 0xffca73 : 0xa4a7b1);
      s.lines.material.opacity = on ? 0.85 : 0.32;
      s.stars.material.uniforms.light.value = on ? 1 : 0;
    });
  }
  function next() {
    return charts.findIndex((c) => !found.has(c.id));
  }
  function clue() {
    const i = next();
    return i < 0
      ? "三幅星图都亮啦"
      : charts[i].clue + " · " + found.size + " / 3";
  }
  function start() {
    root.visible = true;
    found = progress();
    if (found.size === 3) found.clear();
    finished = false;
    guide = null;
    yaw = -0.29;
    elevation = 0.3;
    colorSites();
    hint(clue());
  }
  function pan(dx, dy) {
    guide = null;
    yaw = T.MathUtils.clamp(yaw + dx, -0.96, 0.96);
    elevation = T.MathUtils.clamp(elevation + dy, 0.1, 0.92);
  }
  function guideNext() {
    const i = next();
    if (i < 0) return;
    guide = i;
    hint("跟着望远镜，看看" + charts[i].name);
  }
  function recognize(ray = null) {
    if (finished) return;
    const d = ray || direction(yaw, elevation, sight);
    let best = -1,
      angle = Infinity;
    sites.forEach((s, i) => {
      const a = s.center.angleTo(d);
      if (a < angle) {
        best = i;
        angle = a;
      }
    });
    if (angle > (ray ? 0.155 : 0.118)) {
      hint("再挪一点，让星图靠近准星");
      return;
    }
    const chart = charts[best];
    if (found.has(chart.id)) {
      hint(chart.name + "已经亮啦 · " + clue());
      return;
    }
    found.add(chart.id);
    try {
      const saved = progress();
      saved.add(chart.id);
      localStorage.setItem(key, JSON.stringify([...saved]));
    } catch {}
    colorSites();
    tone([620, 780, 930][found.size - 1], 0, 0.42);
    guide = null;
    if (found.size === 3) {
      finished = true;
      finish();
    } else {
      hint("找到" + chart.name + "啦 · " + clue());
      refresh();
    }
  }
  function update(dt, input) {
    const dx = input?.x || 0,
      dy = input?.y || 0;
    if (dx || dy) pan(dx * dt * 0.53, dy * dt * 0.44);
    if (guide !== null) {
      const c = charts[guide];
      yaw = T.MathUtils.damp(yaw, c.yaw, 4.4, dt);
      elevation = T.MathUtils.damp(elevation, c.elevation, 4.4, dt);
    }
  }
  return {
    start,
    stop() {
      root.visible = false;
      guide = null;
    },
    update,
    guideNext,
    recognize,
    pan,
    camera(pos, aim) {
      pos.copy(eye);
      aim.copy(eye).addScaledVector(direction(yaw, elevation, sight), 80);
    },
    get icon() {
      return chartIcons[next()];
    },
    read() {
      return {
        yaw,
        elevation,
        found: [...found],
        guide: guide === null ? null : charts[guide].id,
      };
    },
  };
}
