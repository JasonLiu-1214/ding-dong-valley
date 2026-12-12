import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { diveSpots, sandHeight, mooring } from "./reef-pilot.js";
const tau = 2 * Math.PI;
function waterFloor(scene, time) {
  const geo = new T.PlaneGeometry(114, 122, 110, 112);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -17);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, sandHeight(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const sand = new T.MeshStandardMaterial({ color: 0xc1b58c, roughness: 0.96 });
  sand.onBeforeCompile = (s) => {
    s.uniforms.reefTime = time;
    s.vertexShader =
      "varying vec3 reefP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n reefP=position;",
      );
    s.fragmentShader =
      "varying vec3 reefP;uniform float reefTime;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 a=reefP.xz; float rip=sin(a.y*5.+a.x*.82+sin(a.x*1.3)*.6);
 float ca=abs(sin(a.x*1.6+sin(a.y*1.4+reefTime*.4))+.55*sin(a.y*2.5+sin(a.x*2.4-reefTime*.38)));
 diffuseColor.rgb*=.85+.075*rip+.12*sin(a.x*.38+a.y*.27);
 diffuseColor.rgb+=vec3(.27,.32,.21)*(1.-smoothstep(.018,.18,ca))*(.65+.35*sin(a.x*.8+reefTime*.45));`,
      );
  };
  scene.add(new T.Mesh(geo, sand));
}
function weeds(scene, rng, time) {
  const xyz = [],
    colors = [],
    indices = [],
    color = new T.Color();
  for (let i = 0; i < 1350; i++) {
    const s = diveSpots[i % 3],
      x = s.x + (rng() - 0.5) * 22,
      z = s.z + (rng() - 0.5) * 17,
      y = sandHeight(x, z);
    const h = (0.33 + rng() ** 2 * 3.75) * (i % 3 === 0 ? 1.3 : 0.8),
      w = 0.035 + h * 0.035,
      a = rng() * tau;
    color.setHex([0x497f6a, 0x648c6a, 0x4a9786, 0x819e67][i % 4]);
    const start = xyz.length / 3;
    for (let j = 0; j <= 10; j++) {
      const u = j / 10,
        b = 0.25 * u * Math.sin(a + u * 4),
        fx = x + 0.12 * Math.cos(a) * u + b,
        fz = z + 0.15 * u * Math.sin(a),
        ww = w * (0.11 + 0.89 * Math.sin(Math.PI * u) ** 0.65);
      for (const sign of [-1, 1]) {
        xyz.push(
          fx + sign * ww * Math.cos(a + u * 0.63),
          y + u * h,
          fz + sign * ww * Math.sin(a + u * 0.63),
        );
        colors.push(
          color.r * (0.7 + 0.3 * u),
          color.g * (0.7 + 0.3 * u),
          color.b,
        );
      }
      if (j) {
        const k = start + j * 2;
        indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.reefTime = time;
    s.vertexShader =
      "uniform float reefTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x+=.064*sin(reefTime*1.3+position.z*.6+position.y*2.0); transformed.z+=.04*cos(reefTime+position.x+.8*position.y);",
      );
  };
  scene.add(new T.Mesh(geo, mat));
}
function corals(scene, rng) {
  const dom = new T.Object3D(),
    c = new T.Color(),
    branchGeo = new T.CylinderGeometry(0.65, 1, 1, 7),
    branches = [],
    tips = [];
  function grow(x, y, z, height, angle, level, phase, col) {
    const nx = x + Math.sin(angle) * height,
      ny = y + Math.cos(angle) * height,
      nz = z + Math.sin(phase) * height * 0.27;
    const from = new T.Vector3(x, y, z),
      to = new T.Vector3(nx, ny, nz),
      dir = to.clone().sub(from);
    dom.position.copy(from).lerp(to, 0.5);
    dom.scale.set(0.035 + 0.023 * level, dir.length(), 0.035 + 0.023 * level);
    dom.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, dir.normalize());
    dom.updateMatrix();
    branches.push([dom.matrix.clone(), col]);
    if (level) {
      grow(
        nx,
        ny,
        nz,
        height * 0.7,
        angle - 0.28 - rng() * 0.48,
        level - 1,
        phase + 0.4,
        col,
      );
      grow(
        nx,
        ny,
        nz,
        height * 0.67,
        angle + 0.24 + rng() * 0.43,
        level - 1,
        phase - 0.6,
        col,
      );
    } else {
      dom.rotation.set(0, 0, 0);
      dom.position.copy(to);
      dom.scale.set(0.055, 0.07, 0.055);
      dom.updateMatrix();
      tips.push([dom.matrix.clone(), col]);
    }
  }
  function instances(geo, list) {
    const m = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ roughness: 0.79 }),
      list.length,
    );
    list.forEach(([t, color], i) => {
      m.setMatrixAt(i, t);
      m.setColorAt(i, c.setHex(color));
    });
    m.computeBoundingSphere();
    scene.add(m);
  }
  const rocks = [],
    sponges = [];
  for (let i = 0; i < 148; i++) {
    const site = diveSpots[i % 3],
      a = rng() * tau,
      dist = 1.6 + rng() * 8.7,
      x = site.x + dist * Math.sin(a),
      z = site.z + dist * Math.cos(a),
      ground = sandHeight(x, z),
      h = 0.17 + rng() ** 2 * 1.03;
    dom.position.set(x, ground + 0.09, z);
    dom.rotation.set(rng() * 0.4, a, rng() * 0.25);
    dom.scale.set(h * 1.6, h * 0.75, h * 1.13);
    dom.updateMatrix();
    rocks.push([dom.matrix.clone(), [0x889b90, 0x9ba099, 0x9a9783][i % 3]]);
    if (i % 3 === 0) {
      const col = [0xe1a477, 0xcd8584, 0xb184a2, 0xd4a26e][i % 4];
      grow(
        x,
        ground + h * 0.24,
        z,
        0.4 + rng() * 0.55,
        (rng() - 0.5) * 0.5,
        3,
        a,
        col,
      );
    }
    if (i % 4 === 0)
      for (let n = 0; n < 4; n++) {
        const hh = 0.27 + rng() * 0.72;
        dom.position.set(
          x + 0.26 * Math.sin(n * 2),
          ground + 0.1,
          z + 0.26 * Math.cos(n * 2),
        );
        dom.rotation.set(0.08 * Math.sin(n * 2), a, 0.17 * Math.cos(n * 2));
        dom.scale.set(hh * 0.57, hh, hh * 0.57);
        dom.updateMatrix();
        sponges.push([
          dom.matrix.clone(),
          [0xaa8dbc, 0xce9e68, 0x9994c0][i % 3],
        ]);
      }
  }
  instances(branchGeo, branches);
  instances(new T.IcosahedronGeometry(1, 0), tips);
  instances(new T.IcosahedronGeometry(1, 1), rocks);
  const sponge = new T.LatheGeometry(
    [
      [0.22, 0],
      [0.27, 0.44],
      [0.215, 0.95],
      [0.158, 1],
      [0.119, 0.93],
      [0.1, 0.64],
      [0.01, 0.63],
    ].map((p) => new T.Vector2(...p)),
    11,
  );
  instances(sponge, sponges);
}
function mooredTender(scene) {
  const g = new T.Group(),
    cream = 0xe4dab7,
    teal = 0x456e70;
  const hull = lathe(
    g,
    teal,
    0,
    0.17,
    0,
    [
      [0, -0.52],
      [0.67, -0.34],
      [1, 0.04],
      [1.03, 0.19],
      [0.93, 0.23],
      [0, 0.23],
    ],
    36,
  );
  hull.scale.set(1.6, 1, 3.2);
  box(g, cream, 0, 0.76, -0.25, 1.73, 0.89, 2.71);
  box(g, teal, 0, 1.28, -0.25, 1.97, 0.18, 2.98);
  for (const s of [-1, 1])
    for (const z of [-1.1, -0.43, 0.25, 0.91])
      box(g, 0x466b73, s * 0.873, 0.88, z, 0.026, 0.36, 0.41);
  for (const x of [-1.35, 1.35]) {
    wire(
      g,
      cream,
      [
        [x, 0.32, 1.45],
        [x, 1.57, 1.45],
        [x * 0.47, 2.01, 1.45],
      ],
      0.071,
    );
  }
  wire(
    g,
    0xac946b,
    [
      [0.55, 1.97, 1.45],
      [0.55, 0.98, 1.47],
      [0.55, -0.14, 1.49],
    ],
    0.027,
  );
  const model = bake(g);
  model.position.set(mooring[0] - 2.45, 0, mooring[2] + 0.75);
  scene.add(model);
  return model;
}
export function makeReefWater() {
  const scene = new T.Scene(),
    time = { value: 0 },
    rng = seeded(4481);
  scene.background = new T.Color(0x66acaf);
  scene.fog = new T.FogExp2(0x599fa3, 0.066);
  const hemi = new T.HemisphereLight(0xcbe4d9, 0x739489, 1.83),
    sun = new T.DirectionalLight(0xffecbd, 2.44);
  sun.position.set(-11, 22, 6);
  scene.add(hemi, sun);
  waterFloor(scene, time);
  weeds(scene, rng, time);
  corals(scene, rng);
  const tender = mooredTender(scene);
  const surface = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    color: 0x9bd5cc,
  });
  surface.onBeforeCompile = (s) => {
    s.uniforms.reefTime = time;
    s.vertexShader =
      "varying vec3 surf;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n surf=position;",
      );
    s.fragmentShader =
      "varying vec3 surf;uniform float reefTime;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n float w=sin(surf.x*1.3+.6*sin(surf.y*1.8+reefTime*.68)+reefTime*.65)+.6*cos(surf.y*2.4+reefTime*.42); diffuseColor.rgb*=.83+.13*w; diffuseColor.rgb+=vec3(.12,.13,.10)*smoothstep(.96,1.32,w);",
      );
  };
  const ceiling = new T.Mesh(new T.PlaneGeometry(116, 124), surface);
  ceiling.rotation.x = -Math.PI / 2;
  ceiling.position.set(0, 0.08, -17);
  scene.add(ceiling);
  const glow = new T.MeshBasicMaterial({
    color: 0xbfe8db,
    transparent: true,
    opacity: 0.085,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  glow.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 rayUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n rayUV=uv;",
      );
    shader.fragmentShader =
      "varying vec2 rayUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.a*=pow(max(0.,sin(3.14159*rayUV.x)),3.)*pow(max(0.,sin(3.14159*rayUV.y)),.78);",
      );
  };
  const shafts = new T.Group();
  for (let i = 0; i < 34; i++) {
    const h = 9 + rng() * 3.5,
      o = piece(
        shafts,
        new T.PlaneGeometry(0.9 + rng() * 3, h),
        glow,
        (rng() - 0.5) * 43,
        -h * 0.48,
        -rng() * 46 + 8,
      );
    o.rotation.set(0.11, rng() * Math.PI, 0.23);
  }
  scene.add(bake(shafts));
  const wave = new T.Group(),
    ripple = new T.MeshBasicMaterial({
      color: 0xb2eee4,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
  for (const angle of [0, Math.PI / 2, -Math.PI / 2]) {
    const o = ring(wave, ripple, 0, 0, 0, 1, 0.0045);
    o.rotation.set(angle, angle < 0 ? Math.PI / 2 : 0, 0, "YXZ");
  }
  scene.add(wave);
  const bubbleSkin = new T.MeshPhongMaterial({
    color: 0xb4dfdc,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    shininess: 110,
  });
  bubbleSkin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a*=.11+.86*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.75);\n #include <opaque_fragment>",
    );
  };
  const bubbles = new T.InstancedMesh(
      new T.SphereGeometry(1, 12, 8),
      bubbleSkin,
      84,
    ),
    dummy = new T.Object3D(),
    pool = Array.from({ length: 84 }, () => ({ y: 1 }));
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  let at = 0,
    carry = 0,
    night = false;
  const dayColor = new T.Color(0x68a9b2),
    deep = new T.Color(0x337d85),
    moon = new T.Color(0x253e66);
  function mode(on) {
    night = on;
    surface.color.setHex(on ? 0x658ca4 : 0x9bd5cc);
    hemi.intensity = on ? 1.39 : 1.83;
    sun.intensity = on ? 1.2 : 2.44;
    sun.color.setHex(on ? 0x9cd0f8 : 0xffecbd);
    glow.opacity = on ? 0.064 : 0.085;
  }
  function update(s, dt) {
    time.value = s.time;
    scene.background
      .copy(dayColor)
      .lerp(deep, Math.min(1, -s.y / 11))
      .lerp(moon, night ? 0.79 : 0);
    scene.fog.color.copy(scene.background);
    scene.fog.density = night ? 0.079 : 0.064;
    tender.rotation.z = 0.025 * Math.sin(s.time * 0.75);
    tender.position.y = 0.06 * Math.sin(s.time);
    wave.visible = !!s.wave;
    if (s.wave) {
      wave.position.set(s.wave.x, s.wave.y, s.wave.z);
      wave.scale.setScalar(Math.max(0.01, s.wave.r));
      ripple.opacity = 0.58 * (1 - s.wave.r / 28);
    }
    carry += dt * (3 + s.speed * 3 + Math.abs(s.climb) * 7);
    while (carry >= 1) {
      carry--;
      const b = pool[at++ % pool.length];
      b.x = s.x - 1.34 * Math.sin(s.heading) + (rng() - 0.5) * 0.35;
      b.z = s.z - 1.34 * Math.cos(s.heading) + (rng() - 0.5) * 0.35;
      b.y = s.y + 0.2;
      b.r = 0.026 + rng() * 0.06;
      b.speed = 0.58 + rng() * 0.7;
      b.p = rng() * tau;
    }
    let n = 0;
    for (const b of pool) {
      if (b.y > 0.07) continue;
      b.y += b.speed * dt;
      dummy.position.set(
        b.x + 0.08 * Math.sin(s.time * 1.5 + b.p),
        b.y,
        b.z + 0.07 * Math.cos(s.time + b.p),
      );
      dummy.scale.setScalar(b.r);
      dummy.updateMatrix();
      bubbles.setMatrixAt(n++, dummy.matrix);
    }
    bubbles.count = n;
    bubbles.instanceMatrix.needsUpdate = true;
  }
  return { scene, mode, update };
}
