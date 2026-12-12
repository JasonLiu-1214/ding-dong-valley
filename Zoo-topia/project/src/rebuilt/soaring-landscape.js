import * as T from "three";
import {
  fields,
  currents,
  valleyY,
  fieldCoords,
  runwayPoint,
} from "./soaring-valley.js";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { gardenTexture } from "./garden-terrain.js";
import { morningMist } from "./morning-mist.js";
import { makeFallingWeather } from "./falling-weather.js";
const tan = 0xb09068,
  green = 0x668a7c,
  cream = 0xeddfbc,
  brick = 0xae7655;
function terrain(scene) {
  const p = [],
    c = [],
    uv = [],
    idx = [],
    n = 124,
    m = 102,
    num = n + 1,
    col = new T.Color();
  const meadow = new T.Color(0xa5b979),
    hedge = new T.Color(0x718961),
    wheat = new T.Color(0xc5ad74),
    ridge = new T.Color(0x849487),
    rock = new T.Color(0x978979);
  const sky = { value: 0 },
    autumn = { value: 0 };
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const x = (i / n - 0.5) * 420,
        z = (j / m - 0.5) * 345,
        r = Math.hypot(x / 99, z / 78),
        a = Math.atan2(z, x);
      const range = T.MathUtils.smoothstep(r, 1.0, 1.9),
        peaks =
          0.52 +
          0.2 * Math.sin(a * 9 + 1.0) +
          0.14 * Math.cos(a * 17.0 + 0.4) +
          0.09 * Math.sin(x * 0.11 + z * 0.036);
      const y =
        valleyY(x, z) +
        range *
          (18 +
            43 * peaks +
            5 * Math.abs(Math.sin(a * 32 + Math.cos(z * 0.066))) +
            3 * Math.cos(x * 0.27 + z * 0.13));
      p.push(x, y, z);
      uv.push(x / 10, z / 10);
      const plots =
        Math.sin(x * 0.066 + z * 0.035) +
        Math.sin(z * 0.14 + 0.64 * Math.sin(x * 0.061));
      col
        .copy(meadow)
        .lerp(plots > 0 ? wheat : hedge, 0.19 + 0.22 * Math.abs(plots) * 0.5)
        .lerp(ridge, range * 0.86)
        .lerp(rock, T.MathUtils.smoothstep(y, 22, 48) * 0.7);
      col.multiplyScalar(
        0.957 +
          0.035 * Math.sin(x * 0.51 + z * 0.25) +
          0.032 * Math.cos(z * 0.19),
      );
      c.push(col.r, col.g, col.b);
      if (i < n && j < m) {
        const k = j * num + i;
        idx.push(k, k + num, k + 1, k + 1, k + num, k + num + 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    map: gardenTexture("meadow-floor"),
    roughness: 0.99,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.frost = sky;
    s.uniforms.copper = autumn;
    s.vertexShader =
      "varying vec3 meadowAt;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nmeadowAt=position;",
      );
    s.fragmentShader =
      "uniform float frost,copper;varying vec3 meadowAt;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*vec3(.72,.70,.65),.55);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.23,.90,.72),copper*.7);
 float crag=smoothstep(36.,57.,meadowAt.y+1.4*sin(meadowAt.x*.37)+2.1*cos(meadowAt.z*.35));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.84),max(frost*.74,crag*.28));`,
      );
  };
  scene.add(new T.Mesh(geo, mat));
  return (k) => {
    sky.value = k === "snow" ? 1 : 0;
    autumn.value = k === "autumn" ? 1 : 0;
  };
}
function grove(scene) {
  const rng = seeded(40586),
    placements = [];
  for (let row = 0; row < 30; row++) {
    const originX = -97 + rng() * 192,
      originZ = -84 + rng() * 172,
      h = rng() * Math.PI,
      n = 5 + Math.floor(rng() * 15);
    for (let j = 0; j < n; j++) {
      const x = originX + Math.cos(h) * j * 1.85,
        z = originZ + Math.sin(h) * j * 1.85;
      if (
        Math.abs(x) > 99 ||
        Math.abs(z) > 78 ||
        fields.some((f) => {
          const q = fieldCoords(f, x, z);
          return Math.abs(q.c) < 8 && Math.abs(q.l) < f.length * 0.5 + 7;
        }) ||
        currents.some((q) => Math.hypot(x - q.x, z - q.z) < 8)
      )
        continue;
      placements.push([x, z, 1.2 + rng() * 2.15, rng() * 6.28]);
    }
  }
  const foliageMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    flatShading: true,
  });
  const leaves = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      foliageMat,
      placements.length * 3,
    ),
    trunks = new T.InstancedMesh(
      new T.CylinderGeometry(0.075, 0.125, 1, 7),
      new T.MeshStandardMaterial({ color: 0x927655 }),
      placements.length,
    ),
    o = new T.Object3D(),
    colors = new T.Color();
  for (const [i, [x, z, h, a]] of placements.entries()) {
    const y = valleyY(x, z);
    o.position.set(x, y + h * 0.26, z);
    o.scale.set(1, h * 0.53, 1);
    o.rotation.set(0, a, 0);
    o.updateMatrix();
    trunks.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 3; k++) {
      o.position.set(
        x + Math.sin(a + 2.1 * k) * h * 0.14,
        y + h * (k === 0 ? 0.78 : 0.57),
        z + Math.cos(a + 2.1 * k) * h * 0.16,
      );
      o.scale.set(h * 0.29, h * (k === 0 ? 0.42 : 0.33), h * 0.28);
      o.rotation.set(0.08 * Math.cos(a), a + k, 0.09 * Math.sin(a));
      o.updateMatrix();
      leaves.setMatrixAt(i * 3 + k, o.matrix);
    }
  }
  scene.add(trunks, leaves);
  return (sky) => {
    const pal =
      sky === "autumn"
        ? [0xb76f48, 0xcb8f4a, 0xb2985c, 0xc9794b]
        : sky === "snow"
          ? [0xc4d1b4, 0xadc4ae, 0xcbcfbb, 0xb7c7af]
          : [0x70905c, 0x849b60, 0x749167, 0x929e69];
    for (let i = 0; i < leaves.count; i++) {
      colors
        .setHex(pal[Math.floor(i / 3) % 4])
        .multiplyScalar(0.92 + 0.08 * Math.sin(i * 2.4));
      leaves.setColorAt(i, colors);
    }
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  };
}
function hangar(g, x, z, h = 0) {
  const shed = new T.Group();
  shed.position.set(x, valleyY(x, z), z);
  shed.rotation.y = h;
  box(shed, 0xb5aa94, 0, 0.065, 0, 7.1, 0.12, 5.6);
  box(shed, green, 0, 1.02, -2.65, 6.94, 2.0, 0.13);
  for (const s of [-1, 1]) {
    box(shed, green, s * 3.44, 1.02, 0, 0.13, 2.0, 5.35);
    for (let j = 0; j < 12; j++)
      box(
        shed,
        0xc5c4ac,
        s * 3.52,
        1.03,
        -2.48 + j * 0.442,
        0.045,
        1.96,
        0.042,
      );
  }
  function roofY(u) {
    return 2.01 + 1.42 * Math.sqrt(Math.max(0, 1 - u * u));
  }
  const p = [],
    ix = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 16 - 1;
    for (const v of [-1, 1]) p.push(u * 3.61, roofY(u), v * 2.8);
    if (i < 32) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  piece(
    shed,
    geo,
    new T.MeshStandardMaterial({
      color: 0xa7b0a1,
      metalness: 0.24,
      roughness: 0.66,
      side: T.DoubleSide,
    }),
  );
  for (let i = 0; i <= 10; i++) {
    const u = -1 + i * 0.2;
    box(shed, 0x889789, u * 3.6, roofY(u) + 0.005, 0, 0.037, 0.05, 5.65);
  }
  for (const z of [-2.79, 0.02, 2.79])
    wire(
      shed,
      cream,
      Array.from({ length: 19 }, (_, i) => {
        const u = i / 9 - 1;
        return [3.63 * u, roofY(u) + 0.032, z];
      }),
      0.048,
    );
  for (const side of [-1, 1]) {
    box(shed, cream, side * 3.4, 1.04, 2.69, 0.13, 2.08, 0.14);
    for (let j = 0; j < 6; j++)
      box(
        shed,
        0x6e8882,
        side * (2.95 + j * 0.076),
        1.02,
        2.65,
        0.068,
        1.91,
        0.1,
      );
  }
  g.add(shed);
}
function flightLine(raw, f) {
  // Keep the marked strip clear. Waiting pilots can see the wing cradle and
  // the launch marshal's board from the threshold.
  const hub = runwayPoint(f, -f.length * 0.37, 7.8),
    g = new T.Group();
  g.position.set(hub.x, valleyY(hub.x, hub.z), hub.z);
  g.rotation.y = f.h;
  raw.add(g);
  for (const z of [-1.55, 1.55]) {
    for (const side of [-1, 1]) {
      const leg = box(g, tan, side * 0.29, 0.43, z, 0.085, 0.9, 0.1);
      leg.rotation.z = side * 0.26;
      box(g, cream, side * 0.32, 0.12, z, 0.16, 0.09, 0.31);
    }
    box(g, green, 0, 0.75, z, 0.64, 0.12, 0.2);
  }
  const wing = new T.Group();
  g.add(wing);
  wing.position.y = 0.92;
  const xs = [-0.43, -0.28, 0.04, 0.39, 0.45],
    ys = [-0.023, 0.056, 0.061, 0.023, -0.018],
    verts = [],
    indices = [];
  for (let j = 0; j <= 7; j++) {
    const t = j / 7,
      k = 1 - t * 0.54;
    for (let i = 0; i < xs.length; i++) {
      verts.push(xs[i] * k + 0.14 * t, ys[i] * k + 0.24 * t, -2.35 + t * 4.7);
      if (j < 7 && i < xs.length - 1) {
        const a = j * 5 + i;
        indices.push(a, a + 5, a + 1, a + 1, a + 5, a + 6);
      }
    }
  }
  const shell = new T.BufferGeometry();
  shell.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  piece(
    wing,
    shell,
    new T.MeshStandardMaterial({
      color: cream,
      roughness: 0.52,
      side: T.DoubleSide,
    }),
  );
  for (const z of [-1.8, 1.8]) {
    box(g, tan, 1.85, 0.4, z, 1.45, 0.13, 0.44);
    for (const side of [-1, 1])
      box(g, green, 1.85 + side * 0.52, 0.19, z, 0.11, 0.38, 0.38);
  }
  for (let j = 0; j < 6; j++) {
    const p = runwayPoint(f, -f.length * 0.43 + j * 2.9, -5.1);
    const cone = new T.Group();
    cone.position.set(p.x, valleyY(p.x, p.z), p.z);
    box(cone, brick, 0, 0.018, 0, 0.28, 0.036, 0.28);
    lathe(
      cone,
      brick,
      0,
      0,
      0,
      [
        [0.115, 0.036],
        [0.034, 0.285],
        [0.016, 0.307],
      ],
      14,
    );
    lathe(
      cone,
      cream,
      0,
      0,
      0,
      [
        [0.075, 0.165],
        [0.059, 0.212],
      ],
      14,
    );
    raw.add(cone);
  }
}
function windSock(g, field) {
  const a = runwayPoint(field, 6, 4.85),
    pole = new T.Group(),
    sock = new T.Group();
  pole.position.set(a.x, valleyY(a.x, a.z), a.z);
  lathe(
    pole,
    cream,
    0,
    0,
    0,
    [
      [0.13, 0],
      [0.1, 0.08],
      [0.04, 0.1],
      [0.03, 2.53],
      [0.015, 2.59],
    ],
    14,
  );
  oval(pole, brick, 0, 2.66, 0, 0.06, 0.061, 0.06);
  sock.position.y = 2.55;
  for (let i = 0; i < 6; i++) {
    const r0 = 0.2 - i * 0.018,
      r1 = r0 - 0.018,
      seg = piece(
        sock,
        new T.CylinderGeometry(r1, r0, 0.202, 20, 1, true),
        i % 2 ? cream : brick,
        0,
        -i * 0.027,
        -0.1 - i * 0.193,
      );
    seg.rotation.x = -Math.PI / 2 + 0.13;
  }
  pole.add(sock);
  g.add(pole);
  return sock;
}
function airfield(scene, f, i) {
  const group = new T.Group(),
    raw = new T.Group(),
    grass = i ? 0xb6b579 : 0xa1aa70;
  group.position.set(f.x, valleyY(f.x, f.z) + 0.05, f.z);
  group.rotation.y = f.h;
  const turfGeo = new T.PlaneGeometry(7.3, f.length + 0.8);
  turfGeo.rotateX(-Math.PI / 2);
  const turf = new T.MeshStandardMaterial({
    color: grass,
    map: gardenTexture("meadow-floor"),
    transparent: true,
    roughness: 0.98,
  });
  turf.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 runwayAt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrunwayAt=position.xz;",
      );
    shader.fragmentShader =
      "varying vec2 runwayAt;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
    vec3 cutGrass=texture2D(map,runwayAt*.18).rgb;
    float mow=.94+.06*sin(runwayAt.y*1.28);
    diffuseColor.rgb*=mix(cutGrass,vec3(.68,.65,.62),.51)*mow;
    float margin=min(3.65-abs(runwayAt.x),${(f.length / 2 + 0.4).toFixed(1)}-abs(runwayAt.y));
    diffuseColor.a*=smoothstep(.02,.64,margin+.065*sin(runwayAt.y*3.));
    #endif`,
      );
  };
  group.add(new T.Mesh(turfGeo, turf));
  for (let j = 0; j < 7; j++) {
    box(raw, cream, 0, 0.023, ((j - 3) * f.length) / 8, 0.11, 0.009, 1.17);
    for (const s of [-1, 1]) {
      box(
        raw,
        cream,
        s * 3.15,
        0.03,
        ((j - 3) * f.length) / 7,
        0.21,
        0.029,
        0.31,
      );
    }
  }
  for (const side of [-1, 1])
    for (const x of [-1.8, -0.9, 0, 0.9, 1.8])
      box(
        raw,
        cream,
        x,
        0.026,
        side * (f.length * 0.5 - 1.75),
        0.32,
        0.014,
        1.69,
      );
  for (const side of [-1, 1]) {
    box(raw, cream, side * 3.49, 0.52, -f.length * 0.48, 0.053, 1.04, 0.054);
    box(
      raw,
      i ? brick : green,
      side * 3.49 + 0.25,
      0.9,
      -f.length * 0.48,
      0.54,
      0.25,
      0.03,
    );
  }
  group.add(bake(raw));
  scene.add(group);
}
function winch(scene) {
  const p = runwayPoint(fields[0], 27),
    g = new T.Group(),
    raw = new T.Group(),
    drum = new T.Group();
  g.position.set(p.x, valleyY(p.x, p.z), p.z);
  g.rotation.y = fields[0].h;
  box(raw, green, 0, 0.42, 0, 1.22, 0.54, 1.79);
  box(raw, tan, 0, 0.72, 0.37, 1.17, 0.1, 0.93);
  for (const s of [-1, 1]) {
    const tire = ring(raw, 0x444b49, s * 0.64, 0.28, -0.19, 0.216, 0.083);
    tire.rotation.y = Math.PI / 2;
    box(raw, cream, s * 0.51, 0.86, -0.48, 0.12, 0.76, 0.58);
  }
  const core = piece(
    drum,
    new T.CylinderGeometry(0.236, 0.236, 0.87, 28),
    0x8c8880,
  );
  core.rotation.z = Math.PI / 2;
  for (let j = 0; j < 13; j++) {
    const rim = ring(drum, 0x76796e, -0.38 + j * 0.061, 0, 0, 0.233, 0.018);
    rim.rotation.y = Math.PI / 2;
  }
  drum.position.set(0, 1.01, -0.48);
  g.add(bake(raw), drum);
  scene.add(g);
  const anchor = new T.Vector3();
  g.localToWorld(anchor.set(0, 1.01, -0.7));
  return { anchor, drum };
}
function gliderShadow(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const g = canvas.getContext("2d");
  g.translate(128, 80);
  g.filter = "blur(3px)";
  g.fillStyle = "#312e25";
  g.beginPath();
  for (const [i, [x, z]] of [
    [0, 1.45],
    [0.19, 0.96],
    [0.25, 0.4],
    [3.25, -0.03],
    [3.32, -0.18],
    [1.37, -0.38],
    [0.22, -0.44],
    [0.1, -1.3],
    [0.92, -1.47],
    [0.87, -1.66],
    [0.04, -1.71],
    [-0.87, -1.66],
    [-0.92, -1.47],
    [-0.1, -1.3],
    [-0.22, -0.44],
    [-1.37, -0.38],
    [-3.32, -0.18],
    [-3.25, -0.03],
    [-0.25, 0.4],
    [-0.19, 0.96],
  ].entries()) {
    if (i) g.lineTo(x * 35, z * 35);
    else g.moveTo(x * 35, z * 35);
  }
  g.closePath();
  g.fill();
  const tex = new T.CanvasTexture(canvas),
    mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  const m = new T.Mesh(
    new T.PlaneGeometry(7.32, 4.57).rotateX(-Math.PI / 2),
    mat,
  );
  m.renderOrder = 2;
  scene.add(m);
  return (s) => {
    const h = Math.max(0, s.y - valleyY(s.x, s.z)),
      x = s.x + h * 0.22,
      z = s.z - h * 0.17;
    m.position.set(x, valleyY(x, z) + 0.082, z);
    m.rotation.y = s.h;
    mat.opacity = 0.23 * Math.exp(-h * 0.12);
    m.visible = mat.opacity > 0.013;
  };
}
function liftSeeds(scene) {
  const rng = seeded(4629),
    p = [],
    meta = [];
  currents.forEach((q, i) => {
    for (let j = 0; j < 90; j++) {
      p.push(q.x, valleyY(q.x, q.z), q.z);
      meta.push(3.2 + 7.1 * rng(), rng() * 6.283, rng(), i);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("seed", new T.Float32BufferAttribute(meta, 4));
  const clock = { value: 0 },
    material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock },
      vertexShader: `attribute vec4 seed;uniform float clock;varying float kind,fade;void main(){float t=fract(seed.z+clock*.057);float a=seed.y+t*5.7;vec3 p=position+vec3(sin(a)*seed.x,1.+t*24.,cos(a)*seed.x);vec4 eye=modelViewMatrix*vec4(p,1.);kind=seed.w;fade=smoothstep(0.,.15,t)*(1.-smoothstep(.8,1.,t))*smoothstep(1.,3.,-eye.z);gl_PointSize=clamp(47./max(1.,-eye.z),1.3,5.);gl_Position=projectionMatrix*eye;}`,
      fragmentShader: `varying float kind,fade;void main(){vec2 q=gl_PointCoord*2.-1.;float a=1.-smoothstep(.24,1.,dot(q,q));if(a*fade<.017)discard;gl_FragColor=vec4(mix(vec3(.85,.80,.57),vec3(.95,.58,.25),kind),a*fade*.68);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    });
  const seeds = new T.Points(geo, material);
  seeds.frustumCulled = false;
  scene.add(seeds);
  return clock;
}
export function soaringLandscape(backdrop) {
  const scene = new T.Scene(),
    atmosphere = backdrop(scene),
    floor = terrain(scene),
    trees = grove(scene),
    raw = new T.Group(),
    socks = [];
  for (const [i, f] of fields.entries()) {
    airfield(scene, f, i);
    flightLine(raw, f);
    const b = runwayPoint(f, -6, -9);
    hangar(raw, b.x, b.z, f.h + Math.PI / 2);
    socks.push(windSock(scene, f));
  }
  scene.add(bake(raw));
  const cast = gliderShadow(scene);
  const machine = winch(scene),
    seeds = liftSeeds(scene),
    weather = makeFallingWeather(scene),
    focus = new T.Vector3();
  const track = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(25 * 3), 3).setUsage(
      T.DynamicDrawUsage,
    );
  track.setAttribute("position", positions);
  const cable = new T.Line(
    track,
    new T.LineBasicMaterial({
      color: 0x646653,
      transparent: true,
      opacity: 0.84,
    }),
  );
  cable.frustumCulled = false;
  scene.add(cable);
  let mist = null,
    sky = null,
    lastWire = null;
  function update(s, weatherKey) {
    atmosphere(s.time);
    cast(s);
    if (sky !== weatherKey) {
      sky = weatherKey;
      floor(sky);
      trees(sky);
      weather.select(sky === "snow" || sky === "rain" ? sky : "");
      if (sky === "dawn" && !mist) {
        mist = morningMist([
          [-28, 1.7, 25, 26, 2.3],
          [15, 3.4, 11, 30, 3],
          [-42, 5.8, -26, 34, 3.8],
          [45, 2.2, -31, 35, 3.3],
          [1, 2.1, -4, 38, 3.1],
        ]);
        scene.add(mist.mesh);
      }
      mist?.setStrength(sky === "dawn" ? 1 : 0);
    }
    scene.fog.density =
      sky === "dawn" ? 0.0041 : sky === "snow" ? 0.0038 : 0.0029;
    seeds.value = s.time;
    mist?.update(s.time);
    focus.set(s.x, s.y, s.z);
    weather.update(s.time, focus, 39, 21);
    socks.forEach((sock, i) => {
      sock.rotation.set(
        0.05 * Math.sin(s.time * 2 + i),
        Math.atan2(-0.28, 0.09) + 0.12 * Math.sin(s.time * 0.63 + i),
        0.04 * Math.sin(s.time * 1.85),
      );
    });
    cable.visible = s.stage === "parked" || s.stage === "tow" || s.cable > 0;
    if (s.stage === "parked" || s.stage === "tow")
      lastWire = { x: s.x, y: s.y + 0.13, z: s.z };
    const a = lastWire ?? s;
    if (cable.visible) {
      const f = s.stage === "flight" ? s.cable : 1,
        ax = T.MathUtils.lerp(machine.anchor.x, a.x, f),
        az = T.MathUtils.lerp(machine.anchor.z, a.z, f),
        ground = valleyY(ax, az) + 0.05,
        ay = T.MathUtils.lerp(ground, a.y, f);
      for (let j = 0; j < 25; j++) {
        const u = j / 24,
          x = T.MathUtils.lerp(ax, machine.anchor.x, u),
          z = T.MathUtils.lerp(az, machine.anchor.z, u);
        const y = Math.max(
          valleyY(x, z) + 0.052,
          T.MathUtils.lerp(ay, machine.anchor.y, u) -
            Math.sin(u * Math.PI) *
              (s.stage === "parked" ? 2 : 0.43 + 1.8 * (1 - f)),
        );
        positions.setXYZ(j, x, y, z);
      }
      positions.needsUpdate = true;
    }
    machine.drum.rotation.x = s.meters * 2.9;
  }
  return { scene, update };
}
