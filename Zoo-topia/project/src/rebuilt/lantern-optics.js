import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { lanternGlass } from "./beacon-signal.js";

const brass = finish(0xaf8350, 0.56, 0.34),
  edge = finish(0xebc985, 0.5, 0.29),
  iron = finish(0x456760, 0.38, 0.36),
  wood = 0x906849,
  cream = 0xe2d4b3;
function labelTexture(i) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#35564f";
  ctx.fillRect(6, 6, 84, 84);
  ctx.strokeStyle = "#dac69a";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 76, 76);
  ctx.fillStyle = "#ffedc8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 58px Georgia";
  ctx.fillText(String(i + 1), 48, 52);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function makeLanternOptics() {
  const shell = new T.Group();
  for (let i = -9; i <= 9; i++) {
    const z = i * 0.39,
      r = 3.88,
      half = Math.sqrt(r * r - z * z);
    box(
      shell,
      [0xa8886b, 0xad8b6e, 0x997759][(i + 9) % 3],
      0,
      -0.09,
      z,
      half * 2,
      0.17,
      0.38,
    );
  }
  const frontGap = 1.04;
  const shellArc = (r, y, mat, width) => {
    const points = Array.from({ length: 65 }, (_, i) => {
      const a = frontGap + ((Math.PI * 2 - 2 * frontGap) * i) / 64;
      return [r * Math.sin(a), y, r * Math.cos(a)];
    });
    wire(shell, mat, points, width);
  };
  const ringWall = (r, y, h, c) =>
    piece(
      shell,
      new T.LatheGeometry(
        [
          [r, 0],
          [r, h],
          [r - 0.11, h],
          [r - 0.11, 0.01],
        ].map(([x, z]) => new T.Vector2(x, z)),
        64,
        frontGap,
        Math.PI * 2 - 2 * frontGap,
      ),
      c,
      0,
      y,
      0,
    );
  ringWall(3.82, 0.01, 0.12, iron);
  ringWall(3.8, 0.16, 0.64, cream);
  ringWall(3.83, 0.8, 0.1, brass);
  ringWall(3.8, 3.24, 0.13, iron);
  ringWall(3.74, 3.45, 0.12, wood);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = 3.7 * Math.sin(a),
      z = 3.7 * Math.cos(a);
    if (Math.cos(a) > Math.cos(frontGap)) continue;
    lathe(
      shell,
      iron,
      x,
      0.78,
      z,
      [
        [0.055, 0],
        [0.051, 2.52],
      ],
      10,
    );
    lathe(
      shell,
      edge,
      x,
      0.78,
      z,
      [
        [0.12, 0],
        [0.11, 0.13],
        [0.064, 0.2],
      ],
      12,
    );
    if (i % 2 === 0)
      wire(
        shell,
        brass,
        [
          [x, 0.84, z],
          [3.72 * Math.sin(a + 0.255), 1.36, 3.72 * Math.cos(a + 0.255)],
          [3.7 * Math.sin(a + 0.52), 0.84, 3.7 * Math.cos(a + 0.52)],
        ],
        0.024,
      );
  }
  for (const [r, y, c] of [
    [3.7, 1.39, brass],
    [3.71, 3.09, iron],
    [3.63, 3.42, edge],
  ])
    shellArc(r, y, c, 0.037);
  // Cast-iron stand and brass rollers carry the revolving drum.
  lathe(
    shell,
    iron,
    0,
    0.01,
    0,
    [
      [0.91, 0],
      [1, 0.09],
      [0.97, 0.18],
      [0.65, 0.23],
      [0.55, 0.35],
      [0.43, 0.82],
      [0.58, 0.93],
      [0.82, 1.01],
      [0.86, 1.12],
    ],
    58,
  );
  for (const [r, y] of [
    [0.95, 0.13],
    [0.58, 0.34],
    [0.51, 0.84],
    [0.82, 1.15],
    [0.68, 1.26],
  ])
    ring(shell, edge, 0, y, 0, r, 0.033, true);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    oval(
      shell,
      brass,
      0.71 * Math.sin(a),
      1.2,
      0.71 * Math.cos(a),
      0.081,
      0.065,
      0.081,
    );
  }
  const room = bake(shell),
    cage = new T.Group(),
    optics = new T.Group(),
    crown = new T.Group();
  lathe(
    cage,
    brass,
    0,
    1.25,
    0,
    [
      [0.73, 0],
      [0.76, 0.08],
      [0.72, 0.15],
      [0.65, 0.18],
    ],
    64,
  );
  lathe(
    cage,
    brass,
    0,
    2.59,
    0,
    [
      [0.71, 0],
      [0.73, 0.07],
      [0.63, 0.12],
      [0.32, 0.21],
      [0.19, 0.22],
    ],
    64,
  );
  lathe(
    cage,
    edge,
    0,
    2.8,
    0,
    [
      [0.16, 0],
      [0.12, 0.1],
      [0.06, 0.17],
      [0, 0.23],
    ],
    32,
  );
  const lens = new T.MeshPhysicalMaterial({
    color: 0xccede1,
    metalness: 0.1,
    roughness: 0.12,
    transparent: true,
    opacity: 0.34,
    side: T.DoubleSide,
    depthWrite: false,
    clearcoat: 0.8,
  });
  for (let i = 0; i < 15; i++) {
    const u = i / 14,
      y = 1.39 + u * 1.11,
      r = 0.47 + 0.21 * Math.sin(u * Math.PI);
    lathe(
      optics,
      lens,
      0,
      y,
      0,
      [
        [r - 0.035, 0],
        [r + 0.027, 0.039],
        [r + 0.028, 0.049],
        [r - 0.024, 0.072],
      ],
      56,
    );
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    wire(
      cage,
      edge,
      [
        [Math.sin(a) * 0.54, 1.38, Math.cos(a) * 0.54],
        [Math.sin(a) * 0.71, 1.9, Math.cos(a) * 0.71],
        [Math.sin(a) * 0.55, 2.61, Math.cos(a) * 0.55],
      ],
      0.023,
    );
  }
  const lamp = new T.MeshStandardMaterial({
    color: 0xfce9cb,
    emissive: 0xffc77c,
    emissiveIntensity: 1.8,
    roughness: 0.24,
  });
  oval(crown, lamp, 0, 1.93, 0, 0.262, 0.44, 0.262);
  lathe(
    cage,
    brass,
    0,
    1.42,
    0,
    [
      [0.23, 0],
      [0.26, 0.1],
      [0.14, 0.15],
    ],
    32,
  );
  const drum = bake(cage);
  drum.add(bake(optics));
  room.add(drum, crown);
  const slatPaint = finish(0x738883, 0.43, 0.34),
    leaf = new T.Group();
  for (const side of [-1, 1])
    box(leaf, brass, side * 0.113, 0, 0, 0.017, 0.7, 0.022);
  for (let j = 0; j < 7; j++) {
    const slat = box(leaf, slatPaint, 0, (j - 3) * 0.1, 0, 0.24, 0.057, 0.028);
    slat.rotation.x = 0.27;
  }
  const blade = bake(leaf),
    shutters = [];
  for (let i = 0; i < 6; i++) {
    const cell = new T.Group(),
      a = (i * Math.PI) / 3;
    cell.position.set(Math.sin(a) * 0.716, 1.98, Math.cos(a) * 0.716);
    cell.rotation.y = a;
    drum.add(cell);
    const pair = [];
    for (const side of [-1, 1]) {
      const pin = new T.Group(),
        copy = blade.clone();
      pin.position.x = side * 0.252;
      copy.position.x = -side * 0.122;
      pin.add(copy);
      cell.add(pin);
      pair.push(pin);
    }
    shutters.push(pair);
  }
  const glow = new T.PointLight(0xffbf77, 3.6, 5, 2);
  glow.position.set(0, 1.93, 0);
  room.add(glow);
  const consoleBase = new T.Group();
  box(consoleBase, wood, 0, 0.56, 1.77, 2.33, 0.34, 0.63);
  box(consoleBase, iron, 0, 0.745, 1.77, 2.38, 0.095, 0.69);
  for (const x of [-1.03, 1.03])
    for (const z of [1.58, 2.0])
      lathe(
        consoleBase,
        brass,
        x,
        0.02,
        z,
        [
          [0.07, 0],
          [0.055, 0.52],
        ],
        12,
      );
  const controls = [],
    selectors = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.36;
    const paint = new T.MeshStandardMaterial({
        color: 0x7f9d92,
        roughness: 0.34,
        metalness: 0.2,
      }),
      key = box(room, paint, x, 0.84, 1.77, 0.297, 0.1, 0.49);
    key.userData.windowNumber = i;
    controls.push(key);
    const tag = piece(
      key,
      new T.PlaneGeometry(0.78, 0.53),
      new T.MeshBasicMaterial({
        map: labelTexture(i),
        transparent: true,
        depthWrite: false,
      }),
      0,
      0.516,
      -0.015,
    );
    tag.rotation.x = -Math.PI / 2;
    tag.userData.windowNumber = i;
    selectors.push(key, tag);
  }
  room.add(bake(consoleBase));
  let renderGlass = -1;
  function update(design, phase, strength) {
    if (renderGlass !== design.glass) {
      renderGlass = design.glass;
      const hex = lanternGlass[design.glass].color;
      lamp.emissive.setHex(hex);
      glow.color.setHex(hex);
    }
    drum.rotation.y = (phase * Math.PI) / 3;
    for (let i = 0; i < 6; i++) {
      const angle = design.mask & (1 << i) ? 1.28 : 0.06;
      shutters[i][0].rotation.y = -angle;
      shutters[i][1].rotation.y = angle;
    }
    lamp.emissiveIntensity = 0.24 + strength * 2.6;
    glow.intensity = 0.23 + strength * 5;
    controls.forEach((k, i) => {
      const on = !!(design.mask & (1 << i));
      k.material.color.setHex(on ? lanternGlass[design.glass].color : 0x42675f);
      k.material.emissive.setHex(on ? lanternGlass[design.glass].color : 0);
      k.material.emissiveIntensity = Math.floor(phase) === i ? 0.42 : 0.11;
      k.position.y = on ? 0.865 : 0.805;
    });
  }
  return { room, selectors, update };
}
