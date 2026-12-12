import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const directory = import.meta.env.BASE_URL + "rebuilt/rabbit-family/";
const loader = new GLTFLoader();
const roles = ["child", "mother", "father"];
async function loadToy(role) {
  const path = directory + role + ".glb";
  if (typeof DecompressionStream === "function") {
    try {
      const response = await fetch(path + ".gz");
      if (!response.ok) throw new Error("Compressed model unavailable");
      let data = await response.arrayBuffer();
      // Hosts may already have decoded a file served with Content-Encoding: gzip.
      const header = new Uint8Array(data, 0, 2);
      if (header[0] === 0x1f && header[1] === 0x8b) {
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
        data = await new Response(stream).arrayBuffer();
      }
      return (await loader.parseAsync(data, directory)).scene;
    } catch {
      // The standalone GLB is also the fallback for older browsers and static hosts.
    }
  }
  return (await loader.loadAsync(path)).scene;
}
const loaded = await Promise.allSettled(roles.map(loadToy));
const toys = new Map();
loaded.forEach((result, i) => {
  if (result.status === "fulfilled") toys.set(roles[i], result.value);
});
export const hasDesignedRabbit = role => toys.has(role);
const normalMaps = new WeakMap();
const pileMaterials = new WeakMap();

const geometryCache = new WeakMap();
const hairTint = new T.Color();
function groom(mesh, count, length, face = false) {
  let geometry = geometryCache.get(mesh.geometry);
  if (!geometry) {
    const source = mesh.geometry,
      p = source.attributes.position,
      n = source.attributes.normal,
      uv = source.attributes.uv;
    const idx = source.index,
      weight = [],
      a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3(),
      cross = new T.Vector3();
    let area = 0,
      seed = 21971;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(p, idx.getX(i));
      b.fromBufferAttribute(p, idx.getX(i + 1));
      c.fromBufferAttribute(p, idx.getX(i + 2));
      area += cross.crossVectors(b.sub(a), c.sub(a)).length();
      weight.push(area);
    }
    const pos = [],
      normal = [],
      tex = [],
      colors = [],
      tri = [];
    const root = new T.Vector3(),
      up = new T.Vector3(),
      comb = new T.Vector3(),
      width = new T.Vector3(),
      v = new T.Vector3(),
      coord = new T.Vector2(),
      temp = new T.Vector2();
    for (let i = 0; i < count; i++) {
      const pick = random() * area;
      let lo = 0,
        hi = weight.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >>> 1;
        if (weight[m] < pick) lo = m + 1;
        else hi = m;
      }
      const s = Math.sqrt(random()),
        f = random(),
        bary = [1 - s, s * (1 - f), s * f];
      root.set(0, 0, 0);
      up.set(0, 0, 0);
      coord.set(0, 0);
      for (let k = 0; k < 3; k++) {
        const j = idx.getX(lo * 3 + k);
        root.addScaledVector(v.fromBufferAttribute(p, j), bary[k]);
        up.addScaledVector(v.fromBufferAttribute(n, j), bary[k]);
        coord.addScaledVector(temp.fromBufferAttribute(uv, j), bary[k]);
      }
      up.normalize();
      // Ease the short nap into the muzzle. Dense long strands across the
      // forward-facing eye sockets would obscure the painted lashes.
      const muzzle = face ? T.MathUtils.smoothstep(up.z, .45, .88) : 0;
      if (muzzle > .94) continue;
      comb
        .set(up.x * 0.36, -0.78, -0.21)
        .addScaledVector(up, -(up.x * up.x * 0.36 - up.y * 0.78 - up.z * 0.21))
        .normalize();
      width
        .crossVectors(comb, up)
        .normalize()
        .multiplyScalar(0.00043 + random() * 0.00048);
      const l = length * (1 - muzzle * .87) * (0.55 + random() * 0.8),
        start = pos.length / 3;
      for (const [t, w] of [
        [0, -1],
        [0, 1],
        [0.48, -0.63],
        [0.48, 0.63],
        [1, 0],
      ]) {
        v.copy(root)
          .addScaledVector(up, l * (0.8 * t - 0.32 * t * t) - 0.00022)
          .addScaledVector(comb, l * t * t)
          .addScaledVector(width, w);
        pos.push(...v.toArray());
        normal.push(...up.toArray());
        tex.push(coord.x, coord.y);
        hairTint.setScalar(0.92 + 0.12 * t);
        colors.push(hairTint.r, hairTint.g, hairTint.b);
      }
      tri.push(
        start,
        start + 1,
        start + 2,
        start + 2,
        start + 1,
        start + 3,
        start + 2,
        start + 3,
        start + 4,
      );
    }
    geometry = new T.BufferGeometry();
    for (const [name, data, size] of [
      ["position", pos, 3],
      ["normal", normal, 3],
      ["uv", tex, 2],
      ["color", colors, 3],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(data, size));
    geometry.setIndex(tri);
    geometryCache.set(source, geometry);
  }
  const mat = new T.MeshStandardMaterial({
    map: mesh.material.map,
    vertexColors: true,
    roughness: 0.97,
    transparent: true,
    opacity: 0.47,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal=normalize(vNormal);",
    );
  };
  const strands = new T.Mesh(geometry, mat);
  strands.name = "轮廓绒";
  // Once individual fibres project to a subpixel the underlying pile map carries the coat.
  const detail = new T.LOD();
  detail.addLevel(strands, 0);
  detail.addLevel(new T.Object3D(), 10, .12);
  mesh.add(detail);
}

export function designedRabbit(role, plush, teddy) {
  const toy = clone(toys.get(role));
  const group = (name) => toy.getObjectByName(name);
  if (!normalMaps.has(plush)) {
    const normal = plush.normalMap.clone();
    normal.channel = 1;
    normal.repeat.set(1, 1);
    normal.flipY = false;
    normalMaps.set(plush, normal);
  }
  toy.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material.name === "pile" && !pileMaterials.has(o.material)) {
      const painted = o.material;
      const mat = new T.MeshPhysicalMaterial({
        map: painted.map,
        roughness: 0.91,
        side: T.DoubleSide,
        normalMap: normalMaps.get(plush),
        normalScale: new T.Vector2(0.31, 0.31),
        sheen: 0.63,
        sheenColor: new T.Color(0xffdfae),
        sheenRoughness: 0.9,
      });
      pileMaterials.set(painted, mat);
    }
    if (pileMaterials.has(o.material))
      o.material = pileMaterials.get(o.material);
  });
  const body = group("root");
  const head = group("head"),
    ears = [group("earL"), group("earR")];
  for (const carrier of [head, ...ears]) {
    const skin = carrier.children.find(
      (o) => o.isMesh && o.material.isMeshPhysicalMaterial,
    );
    if (skin)
      groom(
        skin,
        carrier === head ? 11000 : 2100,
        carrier === head ? 0.0085 : 0.006,
        carrier === head,
      );
  }
  const pom = toy.getObjectByName("cotton-pom");
  if (pom?.isMesh) {
    const mat = teddy.clone();
    mat.vertexColors = false;
    mat.map = pom.material.map;
    mat.normalMap = teddy.normalMap.clone();
    mat.normalMap.channel = 1;
    mat.normalMap.flipY = false;
    pom.material = mat;
    groom(pom, 1300, 0.01);
  }
  const neckMat = plush.clone();
  neckMat.vertexColors = false;
  neckMat.color.set(
    role === "father" ? 0xc18e65 : role === "mother" ? 0xe9c493 : 0xffe4c5,
  );
  const neck = new T.Mesh(new T.SphereGeometry(1, 28, 20), neckMat);
  neck.position.set(0, -0.019, 0);
  neck.scale.set(0.087, 0.061, 0.078);
  head.add(neck);
  const eyes = [0, 1].map((i) => ({ lid: group("lid" + i) }));
  const arms = [0, 1].map((i) => ({
    shoulder: group("arm" + i),
    elbow: group("elbow" + i),
    palm: group("hand" + i),
  }));
  const feet = [0, 1].map((i) => ({
    hip: group("hip" + i),
    knee: group("knee" + i),
    foot: group("foot" + i),
  }));
  for (const arm of arms) arm.palm.name = "手掌";
  for (const leg of feet) {
    leg.foot.name = "跗";
    leg.rest = leg.hip.position.clone();
  }
  return {
    body,
    head,
    ears,
    eyes,
    arms,
    feet,
    tail: group("cottonTail"),
    pack: group("satchel"),
  };
}
