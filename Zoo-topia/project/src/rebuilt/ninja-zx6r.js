// Coordinates are in park metres, with the front axle along positive Z.
import * as T from "three";
import { mergeStaticGeometry } from "./merge-static-geometry.js";

const tau = 2 * Math.PI;
const vec = (p) => new T.Vector3(...p);
const finish = (color, metalness = 0, roughness = 0.47) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
const lime = new T.MeshPhysicalMaterial({
  color: 0x78c917,
  roughness: 0.27,
  metalness: 0.16,
  clearcoat: 0.85,
  clearcoatRoughness: 0.18,
  side: T.DoubleSide,
});
const white = finish(0xeeefec, 0.16, 0.33),
  ebony = finish(0x202528, 0.26, 0.36),
  rubber = finish(0x201f20, 0.03, 0.84),
  leather = finish(0x282827, 0.02, 0.78),
  alloy = finish(0x8e989c, 0.69, 0.32),
  steel = finish(0xbdc6c9, 0.48, 0.28),
  gold = finish(0xba934e, 0.66, 0.32),
  grille = finish(0x343a3c, 0.33, 0.54);
const lamp = finish(0xf0faff, 0.18);
lamp.emissive.setHex(0xd9f4ff);
lamp.emissiveIntensity = 0.78;
const rearLamp = finish(0x992122);
rearLamp.emissive.setHex(0xe02119);
rearLamp.emissiveIntensity = 0.42;
const glass = new T.MeshPhysicalMaterial({
  color: 0x768995,
  roughness: 0.13,
  transparent: true,
  opacity: 0.49,
  depthWrite: false,
  side: T.DoubleSide,
  clearcoat: 1,
});

function add(g, geo, mat) {
  const o = new T.Mesh(geo, mat);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
function pipe(g, m, points, r) {
  const c = new T.CatmullRomCurve3(points.map(vec));
  return add(
    g,
    new T.TubeGeometry(c, Math.max(3, (points.length - 1) * 7), r, 8, false),
    m,
  );
}
function bar(g, m, a, b, r, r2 = r) {
  const start = vec(a),
    end = vec(b),
    d = end.clone().sub(start);
  const o = add(g, new T.CylinderGeometry(r2, r, d.length(), 16), m);
  o.position.copy(start.lerp(end, 0.5));
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return o;
}
function indexed(g, m, positions, indices) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return add(g, geo, m);
}
// Rounded cross sections define the tank shoulders, saddles and tapered tail shell.
function body(g, m, sections, n = 20) {
  const pos = [],
    ids = [];
  for (const [z, y, w, h] of sections)
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      pos.push(
        w * Math.sign(c) * Math.pow(Math.abs(c), 0.72),
        y + h * Math.sign(s) * Math.pow(Math.abs(s), 0.78),
        z,
      );
    }
  for (let j = 1; j < sections.length; j++)
    for (let i = 0; i < n; i++) {
      const a = (j - 1) * n + i,
        b = (j - 1) * n + ((i + 1) % n);
      ids.push(a, b, b + n, a, b + n, a + n);
    }
  for (let i = 1; i < n - 1; i++) {
    const b = (sections.length - 1) * n;
    ids.push(0, i + 1, i, b, b + i, b + i + 1);
  }
  return indexed(g, m, pos, ids);
}
// Polygon rows are [distance along bike, height, distance out from centerline].
function panel(g, m, side, rows) {
  const xy = rows.map(([z, y]) => new T.Vector2(z, y));
  const faces = T.ShapeUtils.triangulateShape(xy, []);
  return indexed(
    g,
    m,
    rows.flatMap(([z, y, x]) => [side * x, y, z]),
    faces.flatMap((f) => (side > 0 ? f.reverse() : f)),
  );
}
function batch(g) {
  const buckets = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh || o.material.transparent) continue;
    o.updateMatrix();
    const geom = o.geometry.clone();
    geom.applyMatrix4(o.matrix);
    if (!geom.attributes.uv)
      geom.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          new Float32Array(geom.attributes.position.count * 2),
          2,
        ),
      );
    const group = buckets.get(o.material) || [];
    group.push(geom);
    buckets.set(o.material, group);
    g.remove(o);
    o.geometry.dispose();
  }
  for (const [m, gs] of buckets) {
    add(g, mergeStaticGeometry(gs), m);
    gs.forEach((x) => x.dispose());
  }
}
function brake(g, x, r) {
  const disc = new T.Shape();
  disc.absarc(0, 0, r, 0, tau, false);
  const hole = (cx, cy, rad) => {
    const h = new T.Path();
    h.absarc(cx, cy, rad, 0, tau, true);
    disc.holes.push(h);
  };
  hole(0, 0, r * 0.7);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      rad = r * (i % 2 ? 0.82 : 0.92);
    hole(rad * Math.cos(a), rad * Math.sin(a), 0.0048);
  }
  const geo = new T.ShapeGeometry(disc, 16);
  geo.rotateY(Math.PI / 2);
  geo.translate(x, 0, 0);
  add(g, geo, steel);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    bar(
      g,
      alloy,
      [x, 0.04 * Math.cos(a), 0.04 * Math.sin(a)],
      [x, r * 0.75 * Math.cos(a + 0.17), r * 0.75 * Math.sin(a + 0.17)],
      0.011,
    );
  }
}
function sportWheel(parent, z, rear) {
  const g = new T.Group();
  g.position.set(0, 0.32, z);
  parent.add(g);
  const w = rear ? 0.098 : 0.068;
  const profile = [
    [-1, 0.239],
    [-1, 0.273],
    [-0.81, 0.302],
    [-0.42, 0.318],
    [0, 0.323],
    [0.42, 0.318],
    [0.81, 0.302],
    [1, 0.273],
    [1, 0.239],
    [-1, 0.239],
  ];
  const tire = new T.LatheGeometry(
    profile.map(([x, r]) => new T.Vector2(r, x * w)),
    64,
  );
  tire.rotateZ(-Math.PI / 2);
  add(g, tire, rubber);
  for (const s of [-1, 1]) {
    const rim = add(g, new T.TorusGeometry(0.233, 0.014, 8, 60), ebony);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = s * w * 0.7;
    const stripe = add(g, new T.TorusGeometry(0.244, 0.0029, 6, 64), lime);
    stripe.rotation.y = Math.PI / 2;
    stripe.position.x = s * w * 0.78;
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    for (const fork of [-1, 1])
      pipe(
        g,
        ebony,
        [
          [0, 0.04 * Math.cos(a), 0.04 * Math.sin(a)],
          [0, 0.125 * Math.cos(a + 0.11), 0.125 * Math.sin(a + 0.11)],
          [
            0,
            0.228 * Math.cos(a + 0.18 + fork * 0.14),
            0.228 * Math.sin(a + 0.18 + fork * 0.14),
          ],
        ],
        0.013,
      );
  }
  bar(g, alloy, [-w - 0.015, 0, 0], [w + 0.015, 0, 0], 0.034);
  brake(g, w + 0.004, rear ? 0.119 : 0.173);
  if (!rear) brake(g, -w - 0.004, 0.173);
  batch(g);
  return g;
}
function sideFairing(g, s) {
  // Draw the stripes in the same side elevation used to cut the painted panels.
  const cv = document.createElement("canvas");
  cv.width = 1280;
  cv.height = 768;
  const c = cv.getContext("2d"),
    zMin = -0.46,
    zMax = 0.96,
    yMin = 0.2,
    yMax = 1.05;
  const uv = (z, y) => [
    s > 0 ? (zMax - z) / (zMax - zMin) : (z - zMin) / (zMax - zMin),
    (y - yMin) / (yMax - yMin),
  ];
  const pixel = (z, y) => {
    const [u, v] = uv(z, y);
    return [u * cv.width, (1 - v) * cv.height];
  };
  function patch(color, points) {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([z, y], i) => c[i ? "lineTo" : "moveTo"](...pixel(z, y)));
    c.closePath();
    c.fill();
  }
  function lettering(text, z, y, size, face) {
    c.fillStyle = "#18201e";
    c.font = face + " " + size + "px Arial";
    c.textAlign = "center";
    c.fillText(text, ...pixel(z, y));
  }
  c.fillStyle = "#79d512";
  c.fillRect(0, 0, cv.width, cv.height);
  patch("#202527", [
    [-0.46, 0.92],
    [0.13, 0.817],
    [0.272, 0.762],
    [0.347, 0.663],
    [0.26, 0.614],
    [-0.46, 0.732],
  ]);
  patch("#efca16", [
    [-0.46, 0.858],
    [0.112, 0.787],
    [0.258, 0.734],
    [0.321, 0.661],
    [0.304, 0.647],
    [0.232, 0.7],
    [-0.46, 0.813],
  ]);
  patch("#f4f5e8", [
    [-0.46, 0.831],
    [0.1, 0.763],
    [0.237, 0.709],
    [0.295, 0.648],
    [0.259, 0.632],
    [-0.46, 0.757],
  ]);
  patch("#212728", [
    [-0.46, 0.347],
    [0.17, 0.417],
    [0.424, 0.51],
    [0.346, 0.349],
    [0.385, 0.205],
    [-0.46, 0.205],
  ]);
  patch("#f2f2e8", [
    [-0.273, 0.32],
    [0.149, 0.357],
    [0.232, 0.287],
    [-0.22, 0.275],
  ]);
  patch("#e7c417", [
    [-0.291, 0.324],
    [-0.264, 0.32],
    [-0.222, 0.277],
    [-0.25, 0.276],
  ]);
  lettering("Ninja", 0.457, 0.804, 52, "bold italic");
  lettering("ZX-6R", 0.147, 0.704, 34, "bold italic");
  lettering("Kawasaki", -0.007, 0.301, 36, "bold");
  const tx = new T.CanvasTexture(cv);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 8;
  const paint = lime.clone();
  paint.color.setHex(0xffffff);
  paint.map = tx;
  function shell(rows) {
    const o = panel(g, paint, s, rows);
    o.geometry.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        rows.flatMap(([z, y]) => uv(z, y)),
        2,
      ),
    );
  }
  // A continuous folded blade borders the black knee pocket and exhaust headers.
  shell([
    [-0.36, 0.784, 0.141],
    [-0.18, 0.8, 0.177],
    [0.112, 0.863, 0.234],
    [0.42, 0.985, 0.243],
    [0.645, 0.975, 0.259],
    [0.874, 0.884, 0.234],
    [0.73, 0.8, 0.264],
    [0.56, 0.752, 0.288],
    [0.407, 0.685, 0.278],
    [0.28, 0.528, 0.254],
    [0.264, 0.444, 0.249],
    [0.087, 0.4, 0.235],
    [-0.168, 0.361, 0.192],
    [0.006, 0.509, 0.243],
    [0.046, 0.63, 0.268],
    [0.103, 0.707, 0.275],
    [-0.192, 0.737, 0.203],
  ]);
  shell([
    [-0.39, 0.325, 0.162],
    [-0.16, 0.37, 0.197],
    [0.1, 0.408, 0.24],
    [0.264, 0.451, 0.252],
    [0.321, 0.484, 0.247],
    [0.299, 0.386, 0.23],
    [0.359, 0.226, 0.187],
    [-0.27, 0.235, 0.172],
    [-0.405, 0.258, 0.139],
  ]);
  panel(g, ebony, s, [
    [0.304, 0.479, 0.25],
    [0.425, 0.669, 0.279],
    [0.563, 0.736, 0.288],
    [0.49, 0.64, 0.263],
    [0.408, 0.493, 0.25],
  ]);
  bar(g, grille, [s * 0.147, 0.452, -0.146], [s * 0.202, 0.452, -0.146], 0.102);
  bar(g, alloy, [s * 0.204, 0.452, -0.146], [s * 0.21, 0.452, -0.146], 0.074);
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7,
      y = 0.452 + 0.085 * Math.sin(a),
      z = -0.146 + 0.085 * Math.cos(a);
    bar(g, alloy, [s * 0.193, y, z], [s * 0.208, y, z], 0.009);
  }
  bar(g, ebony, [s * 0.128, 0.778, -0.43], [s * 0.121, 0.916, -0.91], 0.019);
  bar(g, ebony, [s * 0.139, 0.65, -0.35], [s * 0.122, 0.913, -0.91], 0.017);
}
export function makeNinjaZX6R() {
  const g = new T.Group();
  g.name = "Kawasaki Ninja ZX-6R KRT";
  const wheels = [sportWheel(g, -0.77, true), sportWheel(g, 0.77, false)];
  const fork=new T.Group(), assembly=new T.Group();
  fork.position.set(0,.94,.49);assembly.position.copy(fork.position).negate();
  g.add(fork);fork.add(assembly);assembly.add(wheels[1]);
  body(g, ebony, [
    [-0.42, 0.51, 0.075, 0.1],
    [-0.27, 0.52, 0.19, 0.2],
    [0.17, 0.53, 0.219, 0.23],
    [0.36, 0.51, 0.19, 0.17],
  ]);
  body(g, lime, [
    [-0.32, 0.785, 0.075, 0.045],
    [-0.22, 0.835, 0.172, 0.09],
    [-0.04, 0.87, 0.228, 0.136],
    [0.15, 0.873, 0.241, 0.151],
    [0.27, 0.851, 0.202, 0.137],
    [0.38, 0.8, 0.125, 0.059],
  ]);
  body(g, leather, [
    [-0.59, 0.826, 0.126, 0.03],
    [-0.46, 0.807, 0.157, 0.038],
    [-0.24, 0.784, 0.151, 0.042],
    [-0.16, 0.801, 0.113, 0.029],
  ]);
  body(g, ebony, [
    [-1.1, 0.933, 0.026, 0.018],
    [-0.98, 0.929, 0.112, 0.053],
    [-0.77, 0.879, 0.151, 0.073],
    [-0.57, 0.798, 0.153, 0.074],
    [-0.39, 0.768, 0.122, 0.029],
  ]);
  body(g, leather, [
    [-1.01, 0.965, 0.084, 0.019],
    [-0.91, 0.97, 0.124, 0.027],
    [-0.78, 0.951, 0.139, 0.029],
    [-0.66, 0.902, 0.122, 0.02],
  ]);
  body(g, rearLamp, [
    [-1.106, 0.933, 0.02, 0.009],
    [-1.078, 0.931, 0.079, 0.015],
    [-1.06, 0.927, 0.084, 0.012],
  ]);
  const cap = add(g, new T.CylinderGeometry(0.05, 0.05, 0.006, 24), alloy);
  cap.position.set(0.0, 1.022, 0.14);
  body(g, ebony, [
    [-0.37, 0.277, 0.14, 0.038],
    [-0.18, 0.275, 0.175, 0.049],
    [0.15, 0.283, 0.184, 0.065],
    [0.315, 0.295, 0.16, 0.053],
  ]);
  // Chain, shock and radiator can be seen through the open sides of the frame.
  bar(g, alloy, [-0.118, 0.32, -0.77], [-0.112, 0.32, -0.77], 0.121);
  pipe(
    g,
    grille,
    [
      [-0.123, 0.429, -0.79],
      [-0.123, 0.48, -0.225],
      [-0.123, 0.432, -0.19],
      [-0.123, 0.226, -0.77],
      [-0.123, 0.229, -0.816],
      [-0.123, 0.33, -0.878],
      [-0.123, 0.429, -0.79],
    ],
    0.009,
  );
  bar(g, steel, [0, 0.44, -0.47], [0, 0.715, -0.36], 0.028);
  const spring = [];
  for (let j = 0; j <= 70; j++) {
    const u = j / 70,
      a = u * tau * 7;
    spring.push([
      0.043 * Math.cos(a),
      0.46 + 0.234 * u,
      -0.465 + 0.1 * u + 0.04 * Math.sin(a),
    ]);
  }
  pipe(g, gold, spring, 0.007);
  for (let j = 0; j < 11; j++)
    bar(
      g,
      grille,
      [-0.15, 0.567 + j * 0.017, 0.377],
      [0.15, 0.567 + j * 0.017, 0.377],
      0.005,
    );
  const instrument = add(g, new T.BoxGeometry(0.196, 0.095, 0.023), ebony);
  instrument.position.set(0, 0.971, 0.515);
  instrument.rotation.x = -0.42;
  // Exposed hardware occupies the cutouts between the side fairings.
  for (const s of [-1, 1]) {
    bar(
      g,
      ebony,
      [s * 0.145, 0.46, -0.31],
      [s * 0.129, 0.85, 0.38],
      0.06,
      0.044,
    );
    bar(
      g,
      alloy,
      [s * 0.09, 0.321, -0.77],
      [s * 0.135, 0.439, -0.24],
      0.048,
      0.066,
    );
    bar(assembly, steel, [s * 0.113, 0.32, 0.77], [s * 0.127, 0.67, 0.632], 0.026);
    bar(
      assembly,
      gold,
      [s * 0.127, 0.6, 0.656],
      [s * 0.14, 0.991, 0.475],
      0.036,
      0.04,
    );
    bar(assembly, ebony, [s * 0.1, 0.912, 0.48], [s * 0.29, 0.899, 0.315], 0.018);
    bar(assembly, rubber, [s * 0.222, 0.9, 0.35], [s * 0.307, 0.892, 0.3], 0.024);
    bar(g, alloy, [s * 0.134, 0.47, -0.2], [s * 0.23, 0.46, -0.22], 0.016);
    bar(g, alloy, [s * 0.1, 0.79, -0.58], [s * 0.195, 0.62, -0.59], 0.017);
    bar(g, steel, [s * 0.19, 0.62, -0.59], [s * 0.245, 0.62, -0.59], 0.015);
    panel(g, lime, s, [
      [-1.09, 0.941, 0.03],
      [-0.95, 0.945, 0.133],
      [-0.68, 0.892, 0.151],
      [-0.45, 0.8, 0.135],
      [-0.72, 0.826, 0.157],
      [-0.97, 0.885, 0.103],
    ]);
    sideFairing(g, s);
    pipe(
      g,
      ebony,
      [
        [s * 0.22, 1.0, 0.62],
        [s * 0.3, 1.1, 0.57],
        [s * 0.365, 1.125, 0.53],
      ],
      0.012,
    );
    const mirror = add(g, new T.SphereGeometry(1, 14, 9), ebony);
    mirror.position.set(s * 0.37, 1.13, 0.53);
    mirror.scale.set(0.07, 0.032, 0.042);
    const caliper = add(assembly, new T.BoxGeometry(0.043, 0.094, 0.063), ebony);
    caliper.position.set(s * 0.101, 0.35, 0.637);
    caliper.rotation.x = -0.22;
  }
  // Two swept LED apertures flank the central ram-air intake.
  body(g, lime, [
    [0.55, 0.911, 0.22, 0.104],
    [0.69, 0.939, 0.27, 0.12],
    [0.85, 0.924, 0.242, 0.106],
    [0.965, 0.919, 0.143, 0.063],
    [1.003, 0.921, 0.034, 0.025],
  ]);
  for (const s of [-1, 1]) {
    panel(g, ebony, s, [
      [1.01, 0.928, 0.041],
      [0.982, 0.949, 0.125],
      [0.877, 0.988, 0.219],
      [0.805, 0.995, 0.246],
      [0.858, 0.931, 0.249],
      [0.968, 0.891, 0.14],
    ]);
    panel(g, lamp, s, [
      [0.995, 0.928, 0.082],
      [0.96, 0.936, 0.145],
      [0.835, 0.976, 0.246],
      [0.858, 0.95, 0.244],
      [0.962, 0.916, 0.145],
    ]);
    panel(g, lime, s, [
      [0.982, 0.889, 0.103],
      [0.901, 0.927, 0.227],
      [0.808, 0.941, 0.26],
      [0.737, 0.897, 0.279],
      [0.865, 0.884, 0.24],
      [0.96, 0.866, 0.113],
    ]);
  }
  // Recessed air duct on the sloping forehead, above the headlight housings.
  const duct = [
    [-0.079, 1.026, 0.848],
    [0.079, 1.026, 0.848],
    [0.055, 0.992, 0.95],
    [0, 0.984, 0.965],
    [-0.055, 0.992, 0.95],
  ];
  indexed(g, ebony, duct.flat(), [0, 1, 2, 0, 2, 3, 0, 3, 4]);
  pipe(g, lime, [duct[4], duct[3], duct[2]], 0.005);
  // The tail tidy and rear indicators sit clear of the pillion pad.
  bar(g, ebony, [0, 0.9, -0.98], [0, 0.71, -1.12], 0.019);
  const plate = add(g, new T.BoxGeometry(0.19, 0.1, 0.012), grille);
  plate.position.set(0, 0.705, -1.12);
  plate.rotation.x = -0.28;
  for (const s of [-1, 1]) {
    bar(g, ebony, [0, 0.77, -1.067], [s * 0.155, 0.772, -1.059], 0.009);
    const signal = add(g, new T.SphereGeometry(1, 12, 8), white);
    signal.position.set(s * 0.157, 0.773, -1.059);
    signal.scale.set(0.03, 0.011, 0.014);
  }
  const wind = [],
    windIdx = [];
  for (let j = 0; j <= 7; j++)
    for (let i = 0; i <= 16; i++) {
      const u = i / 8 - 1,
        v = j / 7;
      wind.push(
        u * (0.199 - 0.04 * v),
        1.009 + 0.183 * v + 0.028 * (1 - u * u),
        0.823 - 0.292 * v - 0.075 * u * u,
      );
      if (j && i) {
        const k = j * 17 + i;
        windIdx.push(k - 18, k - 17, k, k - 18, k, k - 1);
      }
    }
  indexed(g, glass, wind, windIdx);
  for (let i = 0; i < 4; i++)
    pipe(
      g,
      alloy,
      [
        [(i - 1.5) * 0.075, 0.65, 0.291],
        [(i - 1.5) * 0.077, 0.53, 0.357],
        [(i - 1.5) * 0.069, 0.32, 0.296],
        [(i - 1.5) * 0.046, 0.24, -0.022],
        [0.105, 0.248, -0.3],
      ],
      0.022,
    );
  pipe(
    g,
    steel,
    [
      [0.1, 0.247, -0.26],
      [0.18, 0.27, -0.4],
      [0.215, 0.34, -0.48],
    ],
    0.042,
  );
  bar(g, grille, [0.22, 0.344, -0.47], [0.248, 0.505, -0.865], 0.074, 0.098);
  bar(g, alloy, [0.248, 0.505, -0.865], [0.25, 0.515, -0.892], 0.099, 0.091);
  bar(g, rubber, [0.25, 0.516, -0.892], [0.25, 0.52, -0.901], 0.062, 0.056);
  const fender = [],
    ix = [];
  for (let j = 0; j <= 18; j++)
    for (let i = 0; i <= 6; i++) {
      const a = -1.04 + (j * 1.93) / 18,
        u = i / 3 - 1,
        r = 0.349 + 0.019 * (1 - u * u);
      fender.push(u * 0.083, 0.32 + r * Math.cos(a), 0.77 + r * Math.sin(a));
      if (i && j) {
        const k = j * 7 + i;
        ix.push(k - 8, k - 7, k, k - 8, k, k - 1);
      }
    }
  indexed(assembly, lime, fender, ix);
  batch(assembly);
  batch(g);
  return { g, wheels, fork, assembly };
}
