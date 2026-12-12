import * as T from "three";
import { mergeStaticGeometry, staticPart } from "./merge-static-geometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { T };
export const TAU = 2 * Math.PI,
  pt = (x, y, z) => new T.Vector3(x, y, z);
const pigment = new Map(),
  textures = new Map();
export function texture(name, repeat = 1) {
  const key = name + repeat;
  if (!textures.has(key)) {
    const tx = new T.TextureLoader().load(
      import.meta.env.BASE_URL + "rebuilt/landmarks/" + name + ".webp",
    );
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 8;
    if (repeat !== 1) {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.setScalar(repeat);
    }
    textures.set(key, tx);
  }
  return textures.get(key);
}
export function paint(color, tile, repeat = 1, metal = 0) {
  const key = [color, tile, repeat, metal].join("/");
  if (!pigment.has(key)) {
    const map = tile ? texture(tile, repeat) : null;
    pigment.set(
      key,
      new T.MeshStandardMaterial({
        color,
        map,
        roughness: metal ? 0.48 : 0.78,
        metalness: metal,
        side: T.DoubleSide,
      }),
    );
  }
  return pigment.get(key);
}
function windowGlass() {
  const key = "warm drawn glass";
  if (textures.has(key)) return textures.get(key);
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d"),
    wash = c.createLinearGradient(0, 0, 190, 256);
  wash.addColorStop(0, "#bd985c");
  wash.addColorStop(0.23, "#e0b976");
  wash.addColorStop(0.57, "#ffe6ae");
  wash.addColorStop(0.84, "#e9b766");
  wash.addColorStop(1, "#c6995f");
  c.fillStyle = wash;
  c.fillRect(0, 0, 256, 256);
  let s = 64367;
  const r = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let j = 0; j < 110; j++) {
    const x = r() * 256,
      y = r() * 256,
      alpha = 0.025 + 0.065 * r();
    c.fillStyle =
      j % 3
        ? "rgba(255,237,186," + alpha + ")"
        : "rgba(100,104,68," + alpha + ")";
    c.beginPath();
    c.ellipse(x, y, 2 + r() * 19, 2 + r() * 11, r() * Math.PI, 0, TAU);
    c.fill();
  }
  for (let k = 0; k < 6; k++) {
    const x = 25 + k * 43 + r() * 12,
      y = 167 + r() * 41;
    c.fillStyle = "rgba(127,101,68,.19)";
    c.fillRect(x, y, 11 + r() * 18, 256 - y);
  }
  c.lineWidth = 2;
  for (let k = 0; k < 10; k++) {
    const xx = r() * 256,
      yy = 50 + r() * 150;
    c.strokeStyle = "rgba(255,247,212,.13)";
    c.beginPath();
    c.moveTo(xx, yy);
    c.lineTo(xx + 27, yy + 59);
    c.stroke();
  }
  const tx = new T.CanvasTexture(cv);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  textures.set(key, tx);
  return tx;
}

export function glazing(name = "#ffdb8a", night = 1.7) {
  const key = "glass" + name + night;
  if (!pigment.has(key)) {
    const m = new T.MeshStandardMaterial({
      color: name,
      map: windowGlass(),
      emissive: name,
      emissiveMap: windowGlass(),
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.11,
      side: T.DoubleSide,
    });
    m.name = "灯窗 " + name;
    m.userData.architecturalGlass = true;
    m.userData.dayEmission = m.userData.dayGlow = 0.38;
    m.userData.nightEmission = m.userData.nightGlow = night;
    pigment.set(key, m);
  }
  return pigment.get(key);
}
export const palette = {
  get rose() {
    return paint("#dfa796", "rose-limewash", 1.5);
  },
  get ivory() {
    return paint("#f4d9bd", "petal-stone", 2);
  },
  get jade() {
    return paint("#508e84", "ceramic-grain", 2);
  },
  get deep() {
    return paint("#2e625e", "ceramic-grain", 2);
  },
  get aqua() {
    return paint("#73a49a", "ceramic-grain", 2);
  },
  get brass() {
    return paint("#d6ad62", null, 1, 0.46);
  },
  get walnut() {
    return paint("#89634b");
  },
  get brassDark() {
    return paint("#92714e", null, 1, 0.31);
  },
};
export function add(g, geom, mat, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
export function part(g, x = 0, y = 0, z = 0, turn = 0) {
  const sub = new T.Group();
  sub.position.set(x, y, z);
  sub.rotation.y = turn;
  g.add(sub);
  return sub;
}
export function block(g, m, x, y, z, w, h, d, r = 0) {
  return add(
    g,
    r
      ? new RoundedBoxGeometry(
          w,
          h,
          d,
          Math.min(w, h, d) < 0.245 ? 1 : 2,
          Math.min(r, h / 2, d / 2, w / 2),
        )
      : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
const seeds = [new T.SphereGeometry(1, 12, 8), new T.SphereGeometry(1, 22, 15)];
export function oval(g, m, x, y, z, w, h, d) {
  const o = add(g, seeds[Math.max(w, h, d) > 0.45 ? 1 : 0], m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function turned(g, m, x, y, z, profile, n = 32) {
  return add(
    g,
    new T.LatheGeometry(
      profile.map(([r, v]) => new T.Vector2(Math.max(0.001, r), v)),
      n,
    ),
    m,
    x,
    y,
    z,
  );
}
export function band(g, m, x, y, z, r, b) {
  const o = add(g, new T.TorusGeometry(r, b, 8, 42), m, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
}
export function wire(g, m, path, r, loop = false, n = 7) {
  const curve = new T.CatmullRomCurve3(
    path.map((p) => (Array.isArray(p) ? pt(...p) : p)),
    loop,
  );
  return add(
    g,
    new T.TubeGeometry(
      curve,
      Math.max(Math.ceil(path.length * 1.25), 10),
      r,
      n,
      loop,
    ),
    m,
  );
}
export function stick(g, m, a, b, r, end = r, sides = 9) {
  a = Array.isArray(a) ? pt(...a) : a;
  b = Array.isArray(b) ? pt(...b) : b;
  const diff = b.clone().sub(a),
    o = add(g, new T.CylinderGeometry(end, r, diff.length(), sides), m);
  o.position.copy(a).lerp(b, 0.5);
  o.quaternion.setFromUnitVectors(pt(0, 1, 0), diff.normalize());
  return o;
}
export function plate(g, m, shape, thickness, x, y, z, bevel = 0.022) {
  const geom = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 22,
  });
  if (m.userData.architecturalGlass || m.userData.fittedUV) {
    geom.computeBoundingBox();
    const bounds = geom.boundingBox,
      uv = geom.attributes.uv,
      p = geom.attributes.position;
    for (let i = 0; i < p.count; i++)
      uv.setXY(
        i,
        (p.getX(i) - bounds.min.x) / (bounds.max.x - bounds.min.x || 1),
        (p.getY(i) - bounds.min.y) / (bounds.max.y - bounds.min.y || 1),
      );
  }
  return add(g, geom, m, x, y, z);
}
export function path2(points) {
  const s = new T.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
export function arch(w, h) {
  const a = new T.Shape();
  a.moveTo(-w / 2, 0);
  a.lineTo(w / 2, 0);
  a.lineTo(w / 2, h - w / 2);
  a.bezierCurveTo(w / 2, h - w * 0.22, w * 0.275, h, 0, h);
  a.bezierCurveTo(-w * 0.275, h, -w / 2, h - w * 0.22, -w / 2, h - w / 2);
  a.closePath();
  return a;
}
export function heart(w, h) {
  const a = new T.Shape();
  a.moveTo(0, 0);
  a.bezierCurveTo(-w * 0.16, h * 0.18, -w * 0.53, h * 0.51, -w * 0.5, h * 0.76);
  a.bezierCurveTo(-w * 0.48, h * 1.08, -w * 0.13, h * 1.09, 0, h * 0.78);
  a.bezierCurveTo(w * 0.14, h * 1.09, w * 0.48, h * 1.08, w * 0.5, h * 0.76);
  a.bezierCurveTo(w * 0.55, h * 0.48, w * 0.15, h * 0.17, 0, 0);
  return a;
}
export function trim(g, m, s, x, y, z, r) {
  const points = s.getSpacedPoints(36);
  if (points[0].distanceTo(points.at(-1)) < 0.001) points.pop();
  return wire(
    g,
    m,
    points.map((p) => [x + p.x, y + p.y, z]),
    r,
    true,
  );
}
export function grid(g, m, rows, cols, sample, coords) {
  const pos = [],
    uv = [],
    index = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const v = i / rows,
        u = j / cols;
      pos.push(...sample(u, v));
      uv.push(...(coords ? coords(u, v) : [u, v]));
      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j;
        index.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return add(g, geo, m);
}
export function photo(g, name, x, y, z, w, h, depth = 0.03) {
  return grid(
    g,
    paint("#ffffff", name),
    12,
    28,
    (u, v) => {
      const a = u * TAU;
      return [
        x + w * v * Math.cos(a),
        y + h * v * Math.sin(a),
        z + depth * Math.sqrt(1 - v * v),
      ];
    },
    (u, v) => [
      (1 + v * Math.cos(u * TAU)) / 2,
      (1 + v * Math.sin(u * TAU)) / 2,
    ],
  );
}
export function bake(group) {
  group.updateWorldMatrix(true, true);
  const buckets = new Map(),
    output = new T.Group();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = staticPart(o.geometry,o.matrixWorld);
    const attrs = Object.keys(g.attributes).sort().join(",");
    const key = o.material.uuid + attrs;
    if (!buckets.has(key))
      buckets.set(key, { material: o.material, geometries: [] });
    buckets.get(key).geometries.push(g);
  });
  for (const { material, geometries } of buckets.values()) {
    const mesh = new T.Mesh(mergeStaticGeometry(geometries), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    output.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  return output;
}
