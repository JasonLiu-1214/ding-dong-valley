import * as T from "three";
import { bake, oval, piece, lathe, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { gardenTexture } from "./garden-terrain.js";
import { contactShadow } from "./orchard-garden.js";
import { makeFallingWeather } from "./falling-weather.js";
import { forestY, nutSites, hazelPile } from "./squirrel-cache.js";
import { hazelnut } from "./red-squirrel.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
function mapleLeaf() {
  const outline = [
    [0, 0.12],
    [-0.18, 0.32],
    [-0.43, 0.3],
    [-0.39, 0.39],
    [-0.78, 0.52],
    [-0.67, 0.58],
    [-0.79, 0.77],
    [-0.51, 0.7],
    [-0.48, 0.8],
    [-0.29, 0.66],
    [-0.31, 0.94],
    [-0.19, 0.87],
    [0, 1.2],
  ];
  const rim = [
    ...outline,
    ...outline
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const p = [0, 0.025, 0.51],
    c = [0.85, 0.66, 0.35],
    ix = [];
  rim.forEach(([x, z], i) => {
    p.push(x, 0.11 * Math.abs(x) - 0.09 * (z - 0.55) ** 2, z);
    c.push(0.92 + 0.075 * Math.cos(i), 0.85, 0.7);
    ix.push(0, i + 1, ((i + 1) % rim.length) + 1);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function floor(scene, snow) {
  const g = new T.PlaneGeometry(59, 59, 128, 128).rotateX(-Math.PI / 2),
    a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i);
    a.setY(i, forestY(x, z));
  }
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map: gardenTexture("woodland-leaf-floor", 28),
    normalMap: gardenTexture("woodland-leaf-normal", 28),
    normalScale: new T.Vector2(0.52, 0.52),
    roughness: 0.97,
  });
  mat.normalMap.colorSpace = T.NoColorSpace;
  mat.onBeforeCompile = (s) => {
    s.uniforms.groveSnow = snow;
    s.vertexShader =
      "varying vec2 floorPlace;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n floorPlace=position.xz;",
      );
    s.fragmentShader =
      "uniform float groveSnow;varying vec2 floorPlace;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
    vec2 uv=floorPlace;float scatter=.5+.5*sin(uv.x*2.+sin(uv.y*2.1))*cos(uv.y*1.7+sin(uv.x*.9));
    float sun=.5+.5*cos(uv.x*1.18+uv.y*1.05+.5*sin(uv.y*1.3));
    vec3 soil=diffuseColor.rgb*vec3(1.12,.98,.87)+vec3(.016,.011,.007);
    vec3 moss=mix(soil,soil*vec3(.72,1.39,.85),smoothstep(.36,.88,scatter)*.81);
    vec3 fresh=mix(vec3(.63,.72,.76),vec3(.91,.925,.90),clamp(.46*sun+.39*scatter+.16*diffuseColor.g,0.,1.));
    diffuseColor.rgb=mix(moss*(.81+.19*sun),fresh,smoothstep(0.,1.,groveSnow*1.16-.13*(1.-scatter)));`,
      );
  };
  const mesh = new T.Mesh(g, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mat;
}
function stick(group, mat, a, b, base, tip) {
  const delta = V().subVectors(b, a),
    m = piece(group, new T.CylinderGeometry(tip, base, delta.length(), 9), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
  return m;
}
function woodland(scene, rng) {
  const bark = new T.MeshStandardMaterial({
    map: gardenTexture("bark", 1, 2),
    color: 0xa48b75,
    roughness: 0.99,
  });
  const birch = new T.MeshStandardMaterial({
    color: 0xe2d3b6,
    roughness: 0.95,
  });
  const raw = new T.Group(),
    sprays = [],
    floorLeaves = [],
    color = new T.Color(),
    o = new T.Object3D(),
    warm = [0xa94028, 0xc35429, 0xd98432, 0xdfa23f, 0xd5b455, 0xb95e26];
  const leaf = mapleLeaf(),
    mat = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.89,
    });
  function tree(x, z, H, species, spread) {
    const y = forestY(x, z),
      a = V(x, y - 0.06, z),
      top = V(x + 0.19, y + H * 0.77, z - 0.09),
      r = H * 0.054;
    stick(raw, species ? birch : bark, a, top, r, r * 0.34);
    for (let j = 0; j < 6; j++) {
      const ang = j * 1.047 + 0.25 * rng(),
        d = r * (2.15 + rng() * 2),
        rx = x + Math.sin(ang) * d,
        rz = z + Math.cos(ang) * d;
      stick(
        raw,
        species ? birch : bark,
        V(x, y + r * 0.83, z),
        V(rx, forestY(rx, rz) + 0.01, rz),
        r * 0.5,
        0.014,
      );
    }
    if (species)
      for (let j = 0; j < 20; j++) {
        const u = rng(),
          angle = rng() * 6.28,
          rr = r * (1 - u * 0.67);
        const patch = oval(
          raw,
          0x605853,
          x + 0.19 * u + Math.sin(angle) * rr,
          y + u * H * 0.76,
          z - 0.09 * u + Math.cos(angle) * rr,
          0.032 + rr * 0.35,
          0.009 + rng() * 0.018,
          0.011,
        );
        patch.rotation.y = angle;
      }
    for (let j = 0; j < 10; j++) {
      const H0 = 0.41 + j * 0.049,
        dir = j * 2.399 + rng() * 0.41,
        reach = spread * (0.67 + rng() * 0.39) * (1.13 - (H0 - 0.41) * 0.8);
      const b = V(x + 0.19 * H0, y + H * H0, z - 0.09 * H0),
        joint = b
          .clone()
          .add(
            V(
              Math.cos(dir) * reach * 0.51,
              H * 0.12,
              Math.sin(dir) * reach * 0.51,
            ),
          );
      stick(raw, species ? birch : bark, b, joint, r * 0.34, r * 0.16);
      for (let k = -1; k <= 1; k++) {
        const ang = dir + k * 0.65,
          tip = joint
            .clone()
            .add(
              V(
                Math.cos(ang) * reach * 0.56,
                H * (0.08 + rng() * 0.09),
                Math.sin(ang) * reach * 0.56,
              ),
            );
        stick(raw, bark, joint, tip, r * 0.165, 0.012);
        for (let q = 0; q < (Math.hypot(x, z) < 7 ? 17 : 7); q++) {
          const u = 0.2 + 0.89 * rng(),
            p = joint.clone().lerp(tip, u);
          p.x += (rng() - 0.5) * 0.89;
          p.z += (rng() - 0.5) * 0.89;
          p.y += (rng() - 0.5) * 0.39;
          sprays.push([
            p.x,
            p.y,
            p.z,
            0.12 + rng() * 0.18,
            rng() * 6.28,
            rng() - 0.43,
            warm[(j + k + q + 9) % warm.length],
          ]);
        }
      }
    }
  }
  tree(-2.72, -1.22, 3.35, 1, 1.19);
  tree(3.26, -2.6, 3.84, 0, 1.67);
  for (let j = 0; j < 35; j++) {
    const an = rng() * 6.28,
      rd = 5.35 + rng() * 13.8,
      x = Math.cos(an) * rd,
      z = Math.sin(an) * rd;
    tree(x, z, 3.9 + rng() * 3.8, j % 5 === 0, 1.45 + rng() * 1.05);
  }
  for (let j = 0; j < 1500; j++) {
    const a = rng() * 6.28,
      r = Math.sqrt(rng()) * 12,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    floorLeaves.push([
      x,
      forestY(x, z) + 0.012,
      z,
      0.052 + rng() * 0.092,
      rng() * 6.28,
      (rng() - 0.5) * 0.55,
      warm[j % warm.length],
    ]);
  }
  function inst(points) {
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }
    const m = new T.InstancedMesh(leaf, mat, points.length);
    for (const [i, [x, y, z, s, yaw, pitch, tint]] of points.entries()) {
      o.position.set(x, y, z);
      o.rotation.set(pitch, yaw, 0.18 * Math.sin(i), "YXZ");
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(
        i,
        color.set(tint).multiplyScalar(0.85 + 0.18 * Math.cos(i)),
      );
    }
    scene.add(m);
    return m;
  }
  const hanging = inst(sprays),
    fallen = inst(floorLeaves);
  scene.add(bake(raw));
  let shown = -1;
  return (v) => {
    // One stable fraction of the summer leaf instances remains during leaf fall.
    const amount = Math.round((1 - v) * 32);
    if (amount === shown) return;
    shown = amount;
    hanging.count = Math.round(sprays.length * (amount / 32) ** 2);
    fallen.count = Math.round(floorLeaves.length * (amount / 32) ** 1.15);
    hanging.visible = hanging.count > 0;
    fallen.visible = fallen.count > 0;
  };
}
function landmarks(scene, rng) {
  const g = new T.Group(),
    white = new T.MeshStandardMaterial({ color: 0xe6efee, roughness: 0.94 }),
    snowCaps = new T.Group(),
    mounds = [],
    markers = [],
    bark = new T.MeshStandardMaterial({
      map: gardenTexture("bark"),
      color: 0xb09877,
      roughness: 0.96,
    });
  nutSites.forEach(({ x, z }, i) => {
    const y = forestY(x, z),
      at = new T.Group();
    at.position.set(x, y, z);
    g.add(at);
    const shade = contactShadow(0.64, 0.39);
    shade.position.set(x, y + 0.008, z - 0.11);
    scene.add(shade);
    const mound = oval(at, 0x665033, 0, 0.003, 0, 0.18, 0.039, 0.14);
    at.remove(mound);
    mound.position.add(at.position);
    scene.add(mound);
    mounds.push(mound);
    const marker = V(x, y + 0.1, z);
    markers.push(marker);
    if (i === 1) {
      const stone = piece(
        at,
        new T.IcosahedronGeometry(1, 1),
        0x797e69,
        0.13,
        0.16,
        -0.26,
      );
      stone.scale.set(0.42, 0.23, 0.28);
      const moss = oval(at, 0x7b8b4e, 0.12, 0.285, -0.27, 0.32, 0.11, 0.23);
      const cap = oval(
        snowCaps,
        white,
        x + 0.12,
        y + 0.333,
        z - 0.26,
        0.32,
        0.093,
        0.23,
      );
      cap.rotation.z = moss.rotation.z;
    } else if (i === 2 || i === 4) {
      const log = new T.Group();
      log.position.set(0.08, i === 2 ? 0 : 0.17, -0.31);
      if (i === 4) log.rotation.z = 1.37;
      at.add(log);
      const radius = i === 2 ? 0.29 : 0.19,
        H = i === 2 ? 0.49 : 1.12;
      lathe(
        log,
        bark,
        0,
        0,
        0,
        [
          [radius * 1.18, 0],
          [radius * 1.05, H * 0.15],
          [radius * 0.91, H * 0.91],
          [radius * 0.87, H],
        ],
        24,
      );
      piece(
        log,
        new T.CylinderGeometry(radius * 0.87, radius * 0.87, 0.013, 32),
        0xc7a175,
        0,
        H,
        0,
      );
      for (let k = 1; k <= 4; k++) {
        const ring = piece(
          log,
          new T.TorusGeometry(radius * 0.16 * k, 0.003, 5, 30),
          0xa27c52,
          0,
          H + 0.009,
          0,
        );
        ring.rotation.x = Math.PI / 2;
      }
      if (i === 2)
        oval(
          snowCaps,
          white,
          x + 0.08,
          y + H + 0.018,
          z - 0.31,
          radius * 0.94,
          0.041,
          radius * 0.9,
        );
      else
        oval(
          snowCaps,
          white,
          x - 0.39,
          y + 0.29,
          z - 0.31,
          0.55,
          0.072,
          0.168,
        ).rotation.z = -0.19;
    } else if (i === 3) {
      for (let j = 0; j < 4; j++) {
        const px = -0.23 + j * 0.125,
          pz = -0.25 + 0.095 * Math.sin(j * 2.5),
          h = 0.107 + 0.043 * (j % 3);
        lathe(
          at,
          0xe6cdb0,
          px,
          0,
          pz,
          [
            [0.029, 0],
            [0.027, h * 0.7],
            [0.021, h],
          ],
          12,
        );
        lathe(
          at,
          0xb95438,
          px,
          h,
          pz,
          [
            [0.079, 0],
            [0.084, 0.015],
            [0.064, 0.056],
            [0.026, 0.081],
            [0.006, 0.082],
          ],
          18,
        );
        for (let k = 0; k < 6; k++) {
          const a = k * 2.399;
          oval(
            at,
            0xf3dfb7,
            px + 0.045 * Math.cos(a),
            h + 0.068,
            pz + 0.045 * Math.sin(a),
            0.008,
            0.004,
            0.008,
          );
        }
        oval(
          snowCaps,
          white,
          x + px,
          y + h + 0.064,
          z + pz,
          0.065,
          0.034,
          0.064,
        );
      }
    }
  });
  const finished = bake(g);
  scene.add(finished, snowCaps);
  return { mounds, markers, snowCaps };
}
export function squirrelGrove() {
  const scene = new T.Scene(),
    rng = seeded(90671),
    snow = { value: 0 };
  const sky = new T.Color(0xcbbd9c),
    winterSky = new T.Color(0xcddde7),
    hemi = new T.HemisphereLight(0xffe8cc, 0xb7ac8e, 1.97),
    sun = new T.DirectionalLight(0xffdb9c, 2.35);
  sun.position.set(-5, 9, 4);
  scene.background = sky.clone();
  scene.fog = new T.FogExp2(sky, 0.05);
  scene.add(hemi, sun);
  const surface = floor(scene, snow);
  const leaves = woodland(scene, rng),
    sites = landmarks(scene, rng),
    fallingZone = new T.Group(),
    fall = makeFallingWeather(fallingZone),
    nuts = [],
    deposit = hazelnut(),
    focus = V();
  for (let i = 0; i < 3; i++) {
    const n = deposit.clone();
    n.position.set(
      hazelPile.x + (i - 1) * 0.132,
      forestY(hazelPile.x, hazelPile.z) + 0.068,
      hazelPile.z + 0.042 * Math.cos(i * 2),
    );
    n.rotation.z = (i - 1) * 0.37;
    scene.add(n);
    nuts.push(n);
  }
  fallingZone.scale.setScalar(0.44);
  scene.add(fallingZone);
  const furShadow = contactShadow(0.4, 0.34);
  scene.add(furShadow);
  const pawmat = new T.MeshBasicMaterial({
    color: 0x9ab0b9,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const tracks = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    pawmat,
    216,
  );
  tracks.count = 0;
  tracks.frustumCulled = false;
  scene.add(tracks);
  const foot = new T.Object3D();
  let lastStep = 0,
    ring = 0,
    lastSeason = null,
    oldSnow = -1;
  function update(s) {
    const w = s.snow;
    snow.value = w;
    if (oldSnow !== w) {
      oldSnow = w;
      surface.normalScale.setScalar(0.52 - 0.46 * w);
      scene.background.copy(sky).lerp(winterSky, w);
      scene.fog.color.copy(scene.background);
      sun.color.set(0xffdb9c).lerp(new T.Color(0xf4faff), w);
      hemi.color.set(0xffe8cc).lerp(new T.Color(0xdceeff), w);
      leaves(w);
      sites.snowCaps.visible = w > 0.04;
      for (const n of sites.snowCaps.children) {
        n.userData.height ??= n.scale.y;
        n.scale.y = n.userData.height * Math.max(0.011, w);
      }
    }
    const season = w > 0.5 ? "snow" : "autumn";
    if (season !== lastSeason) {
      lastSeason = season;
      fall.select(season);
    }
    focus.set(s.x, forestY(s.x, s.z) + 0.4, s.z);
    fall.update(s.time, focus.multiplyScalar(1 / 0.44), 25, 14.55);
    furShadow.position.set(s.x, forestY(s.x, s.z) + 0.014, s.z);
    furShadow.rotation.z = -s.h;
    nuts.forEach(
      (n, i) =>
        (n.visible = i >= s.cached.length + (!s.winter && s.holding ? 1 : 0)),
    );
    sites.mounds.forEach((m, i) => {
      m.visible =
        (s.cached.includes(i) && !s.found.includes(i) && w < 0.65) ||
        s.found.includes(i);
    });
    if (s.winter && s.feet !== lastStep) {
      for (const side of [-1, 1])
        for (const rear of [0, 1]) {
          const dx = side * (rear ? 0.075 : 0.044),
            dz = rear ? -0.13 : 0.045,
            x = s.x + Math.cos(s.h) * dx + Math.sin(s.h) * dz,
            z = s.z - Math.sin(s.h) * dx + Math.cos(s.h) * dz;
          foot.position.set(x, forestY(x, z) + 0.016, z);
          foot.rotation.set(0, s.h, 0);
          foot.scale.set(rear ? 0.019 : 0.014, 1, rear ? 0.045 : 0.024);
          foot.updateMatrix();
          tracks.setMatrixAt(ring++ % 216, foot.matrix);
          tracks.count = Math.min(ring, 216);
        }
      tracks.instanceMatrix.needsUpdate = true;
    }
    lastStep = s.feet;
  }
  return {
    scene,
    markers: sites.markers,
    update,
    reset() {
      ring = 0;
      lastStep = 0;
      tracks.count = 0;
    },
  };
}
