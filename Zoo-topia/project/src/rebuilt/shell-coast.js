import * as T from "three";
import {harbourSignal,lanternGlass,lanternPhase,lampStrength} from "./beacon-signal.js";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
export const lighthouseSite = [4.7, -3.3];
export const shellSites = [
  {
    id: "fan",
    name: "扇贝",
    place: "漂木滩",
    x: -4.7,
    z: -3.0,
    color: 0xe99e93,
  },
  {
    id: "spiral",
    name: "螺壳",
    place: "潮水池",
    x: 0.58,
    z: 4.03,
    color: 0xe8af72,
  },
  {
    id: "star",
    name: "星纹贝",
    place: "螃蟹礁",
    x: 5.94,
    z: 1.8,
    color: 0xa88cc2,
  },
];
export function radius(x, z) {
  return (
    Math.hypot(x / 9.8, z / 7.7) +
    0.052 * Math.sin(x * 0.55 + z * 0.18) +
    0.027 * Math.sin(z * 0.82)
  );
}
export function landY(x, z) {
  const r = radius(x, z);
  return (
    0.12 +
    (1 - r) * 1.3 +
    0.88 * Math.exp(-((x - 4.7) ** 2 + (z + 3.3) ** 2) / 8) -
    0.78 * Math.exp(-((x + 0.68) ** 2 + (z - 3.6) ** 2) / 1.04) +
    0.064 * Math.sin(x * 1.21 + z * 0.62) * Math.min(1, r)
  );
}
const palettes = {
  day: [0x75b7d1, 0xb9dce1, 0x368f9a, 0x91d4ca, 0xffedca, 2.1, 2.25],
  dusk: [0x7381aa, 0xeeb68b, 0x376f85, 0x9dc5b7, 0xffc998, 1.7, 2.0],
  night: [0x152440, 0x465879, 0x1c455a, 0x528f95, 0xa0b6e3, 0.88, 0.97],
  dawn: [0xa0b8ce, 0xfad6b6, 0x648c9a, 0xb1d9cc, 0xffdfba, 1.9, 1.75],
};
const elevationGL = `float land(vec2 p){float r=length(p/vec2(9.8,7.7))+.052*sin(p.x*.55+p.y*.18)+.027*sin(p.y*.82);
return .12+(1.-r)*1.30+.88*exp(-dot(p-vec2(4.7,-3.3),p-vec2(4.7,-3.3))/8.)-.78*exp(-dot(p-vec2(-.68,3.6),p-vec2(-.68,3.6))/1.04)+.064*sin(p.x*1.21+p.y*.62)*min(1.,r);}`;
function beach(scene) {
  const pos = [],
    uv = [],
    cols = [],
    idx = [],
    c = new T.Color(),
    sand = new T.Color(0xe5c48c),
    wet = new T.Color(0xa9a584),
    grass = new T.Color(0x9bb46e),
    nx = 120,
    nz = 94;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * 28,
        z = (j / nz - 0.5) * 22,
        y = landY(x, z);
      pos.push(x, y, z);
      uv.push(x, z);
      c.copy(wet)
        .lerp(sand, T.MathUtils.smoothstep(y, 0.12, 0.5))
        .lerp(
          grass,
          T.MathUtils.smoothstep(y, 1.06, 1.78) *
            (0.7 + 0.11 * Math.sin(x * 2.4 + z)),
        );
      c.multiplyScalar(0.97 + 0.025 * Math.sin(x * 2.3 + z * 1.4));
      cols.push(c.r, c.g, c.b);
      if (i < nx && j < nz) {
        const n = j * (nx + 1) + i;
        idx.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 shoreXY;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nshoreXY=position.xz;",
      );
    shader.fragmentShader =
      "varying vec2 shoreXY;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float ripple=sin(shoreXY.y*12.+1.5*sin(shoreXY.x*1.6)+shoreXY.x*.9);
 diffuseColor.rgb*=.968+.032*ripple+.025*sin(shoreXY.x*67.+shoreXY.y*41.);`,
      );
  };
  const mesh = new T.Mesh(g, mat);
  scene.add(mesh);
  return mesh;
}
function seaSky(scene) {
  scene.userData.waterReflectionLevel=0;
  const uniforms = {
    t: { value: 0 },
    deep: { value: new T.Color() },
    shallows: { value: new T.Color() },
    top: { value: new T.Color() },
    horizon: { value: new T.Color() },
    night: { value: 0 },
  };
  const sea = new T.Mesh(
    new T.PlaneGeometry(300, 300),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:
        `varying vec2 p;uniform float t,night;uniform vec3 deep,shallows,horizon;` +
        elevationGL +
        `
 void main(){float y=land(p),distanceToShore=-y;
 float w=sin(p.x*1.64+p.y*.85+t*1.08+.7*sin(p.y*2.4-t*.52));
 float fine=sin(p.y*6.3-p.x*.61+t*1.54+.55*w);
 vec3 c=mix(shallows,deep,smoothstep(.0,2.65,distanceToShore));
 float detail=(1.-smoothstep(10.,42.,length(p)))*(1.-smoothstep(.09,.6,length(fwidth(p))));
 c*=1.+.095*w*detail; c+=vec3(.018,.036,.039)*pow(max(0.,fine),10.)*detail*(1.-night*.69);
 float foam=1.-smoothstep(.009,.069,abs(distanceToShore-.085-.044*w-.023*sin(t*1.45+p.y*2.)));
 float lace=(1.-smoothstep(.01,.064,abs(distanceToShore-.26-.035*w)))*(.3+.25*fine);
 c=mix(c,vec3(.87,.92,.79),clamp(foam*.89+lace,0.,1.));
 c=mix(c,horizon,smoothstep(22.,105.,length(p))*.78);gl_FragColor=vec4(c,.4375);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  const dome = new T.Mesh(
    new T.SphereGeometry(125, 32, 18),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 d;uniform vec3 horizon,top;uniform float night,t;
 void main(){vec3 n=normalize(d);float h=max(0.,n.y);vec3 c=mix(horizon,top,smoothstep(-.02,.78,h));
 vec2 q=n.xz/max(.10,n.y+.17);float clouds=sin(q.x*1.54+sin(q.y*2.)+t*.018)*.39+cos(q.y*2.2-q.x*.55)*.26+sin(q.x*4.4+q.y*3.5)*.09;
 c=mix(c,mix(vec3(.97,.89,.74),vec3(.36,.42,.52),night),smoothstep(.31,.56,clouds)*smoothstep(.01,.18,h)*.56);
 float sun=max(0.,dot(n,normalize(vec3(-.60,.39,-.70))));c+=mix(vec3(1.5,.92,.37),vec3(.48,.64,.87),night)*pow(sun,80.)+vec3(1.8)*smoothstep(.9989,.99935,sun);
 vec2 uv=vec2(atan(n.z,n.x),asin(n.y))*137.;vec2 cell=floor(uv);float seed=fract(sin(dot(cell,vec2(13.1,73.6)))*4183.93);c+=vec3(.7)*night*step(.974,seed)*(1.-smoothstep(.03,.13,length(fract(uv)-.5)))*smoothstep(.05,.3,h);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  dome.renderOrder = -100;
  scene.add(dome);
  return uniforms;
}
function palm(g, x, z, h, rotation) {
  const tree = new T.Group();
  tree.position.set(x, landY(x, z), z);
  tree.rotation.y = rotation;
  g.add(tree);
  wire(
    tree,
    0xa38458,
    [
      [0, 0, 0],
      [0.035, h * 0.25, 0],
      [0.12, h * 0.55, 0.05],
      [0.3, h * 0.8, 0.1],
      [0.43, h, 0.09],
    ],
    h * 0.04,
  );
  for (let j = 0; j < 8; j++) {
    const blade = new T.Group();
    blade.position.set(0.43, h, 0.09);
    blade.rotation.y = (j * Math.PI) / 4;
    tree.add(blade);
    const green = j % 2 ? 0x6c9e60 : 0x548b65,
      L = h * (0.44 + 0.04 * Math.sin(j));
    wire(
      blade,
      green,
      [
        [0, 0, 0],
        [L * 0.43, L * 0.24, 0],
        [L * 0.77, L * 0.17, 0],
        [L, -L * 0.06, 0],
      ],
      0.024,
    );
    const pos = [],
      indices = [];
    for (let k = 0; k < 10; k++) {
      const t = 0.08 + k * 0.09,
        top = 0.22 * Math.sin(Math.PI * t) - 0.065 * t * t;
      for (const side of [-1, 1]) {
        const j = pos.length / 3,
          w = L * 0.21 * Math.sin(Math.PI * t);
        pos.push(
          t * L,
          top * L,
          0,
          (t + 0.055) * L,
          top * L,
          side * w * 0.29,
          (t + 0.12) * L,
          (top - 0.105) * L,
          side * w,
        );
        indices.push(j, j + 1, j + 2);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ color: green, side: T.DoubleSide });
    piece(blade, geo, mat);
  }
  for (const dx of [-0.1, 0.1])
    oval(tree, 0x938458, 0.43 + dx, h - 0.09, 0.1, 0.116, 0.14, 0.11);
}
function station(g) {
  const [x, z] = lighthouseSite,
    y = landY(x, z);
  const tower = new T.Group();
  g.add(tower);
  tower.position.set(x, y, z);
  const ivory = 0xf2e4c5,
    red = 0xb8664e,
    teal = 0x50827d,
    brass = finish(0xc69a55, 0.48, 0.38);
  lathe(
    tower,
    0xb49e80,
    0,
    -0.12,
    0,
    [
      [1.27, 0],
      [1.22, 0.27],
      [1.09, 0.36],
    ],
    36,
  );
  for (let i = 0; i < 5; i++) {
    const lo = 1.04 - i * 0.075,
      hi = lo - 0.075;
    lathe(
      tower,
      i % 2 ? red : ivory,
      0,
      0.18 + i * 0.71,
      0,
      [
        [lo, 0],
        [hi, 0.71],
      ],
      36,
    );
  }
  lathe(
    tower,
    ivory,
    0,
    3.71,
    0,
    [
      [0.75, 0],
      [0.94, 0.11],
      [0.93, 0.21],
      [0.78, 0.24],
    ],
    36,
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    wire(
      tower,
      teal,
      [
        [Math.sin(a) * 0.86, 3.91, Math.cos(a) * 0.86],
        [Math.sin(a) * 0.86, 4.21, Math.cos(a) * 0.86],
      ],
      0.018,
    );
  }
  ring(tower, brass, 0, 4.21, 0, 0.86, 0.023, true);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    wire(
      tower,
      teal,
      [
        [Math.sin(a) * 0.52, 3.96, Math.cos(a) * 0.52],
        [Math.sin(a) * 0.52, 4.73, Math.cos(a) * 0.52],
      ],
      0.032,
    );
  }
  lathe(
    tower,
    teal,
    0,
    4.7,
    0,
    [
      [0.69, 0],
      [0.71, 0.06],
      [0.2, 0.39],
      [0.03, 0.44],
    ],
    8,
  );
  oval(tower, brass, 0, 5.21, 0, 0.08, 0.15, 0.08);
  for (let i = 0; i < 3; i++) {
    const a = i * 1.6 + 0.64,
      r = 0.94 - i * 0.095,
      ox = Math.sin(a) * r,
      oz = Math.cos(a) * r;
    const w = ring(tower, brass, ox, 1.13 + i * 0.79, oz, 0.135, 0.025);
    w.rotation.y = a;
    const pane = oval(
      tower,
      0x628e91,
      ox,
      1.13 + i * 0.79,
      oz,
      0.125,
      0.125,
      0.037,
    );
    pane.rotation.y = a;
  }
  box(tower, 0x679083, 0, 0.66, 1.01, 0.48, 0.94, 0.08);
  for (let i = 0; i < 3; i++)
    box(tower, 0xbba68a, 0, (2 - i) * 0.07, 1.12 + i * 0.19, 0.77, 0.12, 0.24);
  const lamp = finish(0xf4d58b, 0.15, 0.3).clone();
  lamp.emissive.setHex(0xffc05d);
  lamp.emissiveIntensity = 0.27;
  oval(tower, lamp, 0, 4.33, 0, 0.23, 0.29, 0.23);
  return { lamp, y: y + 4.34 };
}
function fanShell(color, variant) {
  const g = new T.Group(),
    pos = [],
    cols = [],
    indices = [],
    n = 48,
    k = 12,
    c = new T.Color(color);
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const r = j / k,
        a = -1.07 + (2.14 * i) / n,
        rib = 0.5 + 0.5 * Math.cos(a * 27);
      const len = 0.67 * (0.9 + 0.1 * rib) * r;
      pos.push(
        Math.sin(a) * len,
        Math.cos(a) * len - 0.23,
        0.19 * Math.sin(r * Math.PI * 0.77) * (1 - (a / 1.3) ** 2) +
          0.037 * rib * r,
      );
      const shade = 0.73 + 0.27 * rib;
      cols.push(c.r * shade, c.g * shade, c.b * shade);
      if (j < k && i < n) {
        const h = j * (n + 1) + i;
        indices.push(h, h + 1, h + n + 1, h + 1, h + n + 2, h + n + 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  piece(
    g,
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.39,
      metalness: 0.12,
    }),
  );
  if (variant === "star") {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2,
        r = i % 2 ? 0.058 : 0.132;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    piece(g, new T.ShapeGeometry(s), 0xf4da9c, 0, 0.07, 0.194);
  }
  oval(g, color, 0, -0.22, 0.02, 0.087, 0.064, 0.068);
  return g;
}
function spiralShell() {
  const g = new T.Group();
  lathe(
    g,
    0xe9bb89,
    0,
    0,
    0,
    [
      [0.03, -0.32],
      [0.21, -0.25],
      [0.28, -0.04],
      [0.25, 0.13],
      [0.15, 0.25],
      [0.04, 0.4],
      [0.007, 0.45],
    ],
    26,
  );
  const path = [];
  for (let i = 0; i <= 70; i++) {
    const t = i / 70,
      a = t * Math.PI * 7,
      r = 0.28 * (1 - t) ** 0.83 + 0.012;
    path.push([Math.cos(a) * r, -0.12 + t * 0.55, Math.sin(a) * r]);
  }
  wire(g, 0xc68e78, path, 0.021);
  oval(g, 0x9d7660, 0.14, -0.15, 0.14, 0.16, 0.12, 0.08);
  return bake(g);
}
function seabird() {
  const g = new T.Group(),
    wing = [];
  oval(g, 0xf5eee2, 0, 0, 0, 0.085, 0.075, 0.23);
  oval(g, 0xe6b562, 0, 0.015, 0.245, 0.04, 0.033, 0.09);
  for (const s of [-1, 1]) {
    const w = new T.Group();
    g.add(w);
    oval(w, 0xf4ebdd, s * 0.22, 0.025, -0.015, 0.25, 0.029, 0.098).rotation.y =
      -s * 0.18;
    oval(w, 0x646c70, s * 0.43, 0.022, -0.065, 0.18, 0.022, 0.057).rotation.y =
      s * 0.36;
    wing.push(w);
  }
  return { g, wing };
}
export const hutSite = [-1.25, -3.98];

function beachHut(setting) {
  const hut = new T.Group(),
    [x, z] = hutSite;
  setting.add(hut);
  hut.position.set(x, landY(x, z) - 0.06, z);
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 0.171;
    box(hut, i % 2 ? 0x6b9f9b : 0xa8c4af, dx, 0.72, 0, 0.17, 1.4, 1.12);
    box(
      hut,
      i % 2 ? 0xf9d49a : 0xe9a670,
      dx,
      1.22,
      0.76,
      0.172,
      0.055,
      0.51,
    ).rotation.x = 0.17;
  }
  for (const side of [-1, 1]) {
    box(hut, 0xb07656, side * 0.41, 1.6, 0, 0.91, 0.1, 1.4).rotation.z =
      -side * 0.39;
    box(hut, 0xead9b4, side * 0.76, 0.66, 0.98, 0.052, 1.33, 0.052);
  }
  box(hut, 0x416e70, -0.25, 0.55, 0.577, 0.43, 1.03, 0.044);
  oval(hut, 0xe8c37a, -0.103, 0.56, 0.612, 0.029, 0.029, 0.016);
  ring(hut, 0xeea073, 0.36, 0.82, 0.606, 0.199, 0.05);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    box(
      hut,
      0xf6dbaf,
      0.36 + 0.195 * Math.cos(a),
      0.82 + 0.195 * Math.sin(a),
      0.61,
      0.11,
      0.092,
      0.091,
    ).rotation.z = a;
  }
  box(hut, 0xba9772, 0, 0.075, 0.72, 1.62, 0.12, 0.45);
}
function sandCrab() {
  const group = new T.Group(),
    body = new T.Group(),
    claws = [];
  const shell = 0xcf765b,
    coral = 0xe48f68,
    cream = 0xf8dcad;
  oval(body, shell, 0, 0.165, 0, 0.3, 0.139, 0.204);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const z = 0.02 - j * 0.077;
      wire(
        body,
        shell,
        [
          [side * 0.2, 0.14, z],
          [side * (0.34 + 0.019 * j), 0.107, z - 0.05],
          [side * (0.4 + 0.015 * j), 0.022, z - 0.105],
        ],
        0.024,
      );
    }
    oval(body, cream, side * 0.12, 0.27, 0.116, 0.043, 0.081, 0.04);
    oval(body, 0x50413b, side * 0.12, 0.317, 0.146, 0.034, 0.036, 0.025);
    const arm = new T.Group();
    wire(
      arm,
      shell,
      [
        [0, 0, 0],
        [side * 0.06, 0.05, 0.1],
        [side * 0.104, 0.12, 0.14],
      ],
      0.04,
    );
    oval(arm, coral, side * 0.12, 0.14, 0.16, 0.085, 0.073, 0.068);
    for (const j of [-1, 1])
      oval(
        arm,
        coral,
        side * 0.12 + j * 0.046,
        0.189,
        0.175,
        0.03,
        0.065,
        0.037,
      ).rotation.z = -j * 0.22;
    const claw = bake(arm);
    claw.position.set(side * 0.19, 0.15, 0.03);
    group.add(claw);
    claws.push(claw);
  }
  group.add(bake(body));
  return { group, claws };
}
function tideGarden(setting, pool) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      x = pool.position.x + 0.78 * Math.cos(a),
      z = pool.position.z + 0.51 * Math.sin(a);
    for (let j = 0; j < 5; j++) {
      const b = j * Math.PI * 0.4;
      oval(
        setting,
        i % 2 ? 0xa37880 : 0xc7836f,
        x + 0.09 * Math.cos(b),
        landY(x, z) + 0.07,
        z + 0.09 * Math.sin(b),
        0.036,
        0.087,
        0.04,
      ).rotation.z = -0.5 * Math.cos(b);
    }
  }
  const water = new T.Group();
  water.position.copy(pool.position);
  water.position.y += 0.009;
  for (let i = 0; i < 2; i++) {
    const ringMesh = new T.Mesh(
      new T.RingGeometry(0.245, 0.254, 36),
      new T.MeshBasicMaterial({
        color: 0xc2e9d7,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    );
    ringMesh.rotation.x = -Math.PI / 2;
    water.add(ringMesh);
  }
  return water;
}
export function makeShellCoast() {
  const scene = new T.Scene(),
    rng = seeded(84238),
    uniforms = seaSky(scene),
    ground = beach(scene);
  const ambient = new T.HemisphereLight(0xfff2dc, 0x9baf9d, 2.1),
    sun = new T.DirectionalLight(0xffe0aa, 2.25);
  sun.position.set(-12, 19, 8);
  scene.add(ambient, sun);
  const setting = new T.Group(),
    sandstone = [0xa1a598, 0xa2adaa, 0xb7a798, 0x8e9c95];
  for (let i = 0; i < 130; i++) {
    const a = rng() * Math.PI * 2,
      r = 0.77 + rng() * 0.4,
      x = Math.cos(a) * 9.8 * r,
      z = Math.sin(a) * 7.7 * r;
    const s = 0.055 + rng() ** 3 * 0.4;
    oval(
      setting,
      sandstone[i % 4],
      x,
      landY(x, z) + 0.04,
      z,
      s,
      0.52 * s,
      0.78 * s,
    ).rotation.y = rng() * 3.14;
  }
  for (const [x, z, h, a] of [
    [-2.43, -4.06, 2.55, 1.8],
    [-3.52, -4.4, 1.85, 0.35],
    [2.64, -5.1, 2.66, 3.3],
    [3.53, -5.22, 2.25, 2.7],
    [-6.4, 0.3, 2.2, 0.25],
  ])
    palm(setting, x, z, h, a);
  for (const [x, z] of [
    [-4.9, -3.62],
    [-5.65, -4.05],
  ])
    wire(
      setting,
      0xa4896c,
      [
        [x - 0.62, landY(x, z) + 0.17, z + 0.12],
        [x, landY(x, z) + 0.2, z],
        [x + 0.58, landY(x, z) + 0.26, z - 0.16],
      ],
      0.12,
    );
  for (let i = 0; i < 11; i++) {
    const a = (i * 2 * Math.PI) / 11,
      x = -0.73 + 1.1 * Math.cos(a),
      z = 3.6 + 0.79 * Math.sin(a);
    oval(
      setting,
      sandstone[i % 4],
      x,
      landY(x, z) + 0.045,
      z,
      0.17 + rng() * 0.15,
      0.12,
      0.18,
    );
  }
  const pool = new T.Mesh(
    new T.CircleGeometry(1, 38),
    new T.MeshStandardMaterial({
      color: 0x68b6a9,
      roughness: 0.2,
      metalness: 0.13,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.03, 0.72, 1);
  pool.position.set(-0.68, landY(-0.68, 3.6) + 0.3, 3.6);
  scene.add(pool);
  const ripples = tideGarden(setting, pool);
  scene.add(ripples);
  beachHut(setting);
  const crabs = [
    [5.25, 2.78, 0.95],
    [6.49, 1.28, 0.74],
    [4.89, 0.85, 0.65],
  ].map(([x, z, size], i) => {
    const c = sandCrab();
    c.group.scale.setScalar(size);
    c.group.rotation.y = -1 + i * 0.67;
    scene.add(c.group);
    return { ...c, x, z };
  });
  for (let i = 0; i < 5; i++) {
    const x = 6.35 + (rng() - 0.5) * 1.28,
      z = 2.48 + (rng() - 0.5) * 0.86;
    oval(
      setting,
      sandstone[i % 4],
      x,
      landY(x, z) + 0.09,
      z,
      0.31 + rng() * 0.26,
      0.24,
      0.37,
    );
  }
  // The pier meets the boardwalk at the island's western edge.
  const quayY = landY(-7.3, 1.85) + 0.065;
  for (let i = 0; i < 16; i++) {
    const x = -10.12 + i * 0.192;
    box(setting, i % 3 ? 0xb99870 : 0xc5a37c, x, quayY, 1.88, 0.18, 0.09, 1.04);
  }
  for (const x of [-10.15, -8.85, -7.5])
    for (const z of [1.37, 2.4])
      lathe(
        setting,
        0x846f56,
        x,
        -0.5,
        z,
        [
          [0.065, 0],
          [0.065, quayY + 0.8],
          [0.045, quayY + 0.84],
        ],
        9,
      );
  for (const z of [1.39, 2.37])
    wire(
      setting,
      0xccaf79,
      [
        [-10.15, quayY + 0.24, z],
        [-9.51, quayY + 0.12, z],
        [-8.85, quayY + 0.25, z],
      ],
      0.019,
    );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.86 + 0.2,
      d = 31 + rng() * 19,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    oval(
      setting,
      0x7e9b91,
      x,
      -1.16,
      z,
      3 + rng() * 7,
      2.25 + rng() * 2.8,
      2.5 + rng() * 3.4,
    );
  }
  const tower = station(setting);
  scene.add(bake(setting));
  const shells = shellSites.map((s) => {
    const mesh = s.id === "spiral" ? spiralShell() : fanShell(s.color, s.id);
    const g = new T.Group();
    g.position.set(s.x, landY(s.x, s.z) + 0.26, s.z);
    g.add(mesh);
    mesh.rotation.x = -0.33;
    ring(g, 0xf6d69d, 0, -0.17, 0, 0.52, 0.028, true);
    scene.add(g);
    return { g, mesh };
  });
  const birds = Array.from({ length: 4 }, seabird);
  birds.forEach((b) => scene.add(b.g));
  const beacon = new T.Group();
  beacon.position.set(lighthouseSite[0], tower.y, lighthouseSite[1]);
  scene.add(beacon);
  const beam = new T.Mesh(
    new T.ConeGeometry(1.0, 9.6, 20, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffdc91,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.x = 4.8;
  beacon.add(beam);
  beacon.visible = false;
  let last = "",
    lit = false;
  function light(on) {
    lit = on;
    tower.lamp.emissiveIntensity = on ? 3.7 : 0.27;
    beacon.visible = on;
  }
  function frame(t, key) {
    const variant = ["night", "fireflies", "aurora", "meteors"].includes(key)
      ? "night"
      : key === "dusk"
        ? "dusk"
        : key === "dawn"
          ? "dawn"
          : "day";
    if (last !== variant) {
      last = variant;
      const [top, horizon, deep, shallows, sunColor, skyPower, power] =
        palettes[variant];
      for (const [k, c] of Object.entries({ top, horizon, deep, shallows }))
        uniforms[k].value.setHex(c);
      uniforms.night.value = variant === "night" ? 1 : 0;
      ambient.color.setHex(variant === "night" ? 0xa5bce9 : 0xfff2dc);
      ambient.groundColor.setHex(variant === "night" ? 0x566d91 : 0x9baf9d);
      ambient.intensity = skyPower;
      sun.color.setHex(sunColor);
      sun.intensity = power;
      scene.fog = new T.FogExp2(horizon, 0.016);
    }
    uniforms.t.value = t;
    ripples.children.forEach((r, i) => {
      const phase = (t * 0.37 + i * 0.5) % 1;
      r.scale.setScalar(0.45 + 1.4 * phase);
      r.material.opacity = 0.43 * Math.sin(phase * Math.PI);
    });
    crabs.forEach(({ group, claws, x, z }, i) => {
      const phase = t * (0.58 + i * 0.08) + i * 1.8;
      const dx = 0.26 * Math.sin(phase),
        dz = 0.09 * Math.sin(phase * 1.8);
      group.position.set(
        x + dx,
        landY(x + dx, z + dz) + 0.012 + 0.012 * Math.abs(Math.sin(phase * 7)),
        z + dz,
      );
      claws.forEach(
        (claw, j) => (claw.rotation.x = -0.18 - 0.3 * Math.sin(phase * 3 + j)),
      );
    });
    if(lit){
      const design=harbourSignal(),phase=lanternPhase(t),strength=lampStrength(design.mask,phase);
      beacon.rotation.y=phase*Math.PI/3;
      tower.lamp.emissive.setHex(lanternGlass[design.glass].color);
      tower.lamp.emissiveIntensity=.29+strength*3.7;
      beam.material.color.setHex(lanternGlass[design.glass].color);beam.material.opacity=strength*.105;
    }
    birds.forEach(({ g, wing }, i) => {
      const a = t * (0.16 + i * 0.013) + i * 1.54;
      g.position.set(
        2 + Math.cos(a) * 6,
        4.5 + i * 0.51 + Math.sin(t * 0.81 + i) * 0.18,
        -2 + Math.sin(a) * 3.3,
      );
      g.rotation.y = Math.atan2(-6 * Math.sin(a), 3.3 * Math.cos(a));
      wing.forEach(
        (w, j) => (w.rotation.z = (j ? 1 : -1) * Math.sin(t * 4.5 + i) * 0.43),
      );
    });
    shells.forEach(({ g, mesh }, i) => {
      if (g.visible) mesh.rotation.y = Math.sin(t * 0.7 + i) * 0.26;
    });
  }
  return { scene, ground, shells, light, frame, quayY };
}
