import * as T from "three";
import { wrap } from "./sailing-course.js";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { makeShipWake } from "./ship-wake.js";
const wood = 0xb98c5f,
  teak = 0xb38353,
  ivory = 0xf3e4c6,
  steel = finish(0x9caaa8, 0.64, 0.32);
export const sailStyles = [
  ["杏橙帆", "#c46f4c", "#e8b060"],
  ["海青帆", "#458a91", "#83bfa9"],
  ["莓果帆", "#97647d", "#d59caa"],
];
const fabrics = new Map();
function cloth(style, jib) {
  const key = style + "-" + Number(jib);
  if (fabrics.has(key)) return fabrics.get(key);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d"),
    [, paint, second] = sailStyles[style];
  g.fillStyle = "#f7edd3";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = paint;
  g.fillRect(0, 382, 512, 35);
  g.fillStyle = second;
  g.fillRect(0, 421, 512, 18);
  g.strokeStyle = "rgba(105,86,66,.41)";
  g.lineWidth = 1.6;
  for (let k = 0; k < 10; k++) {
    g.beginPath();
    g.moveTo(0, k * 57);
    g.quadraticCurveTo(268, k * 57 + 16, 512, k * 57 - 19);
    g.stroke();
  }
  if (!jib) {
    g.fillStyle = paint;
    g.beginPath();
    g.arc(150, 190, 37, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#fff2d8";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(122, 193);
    g.quadraticCurveTo(141, 179, 150, 194);
    g.quadraticCurveTo(162, 177, 179, 180);
    g.stroke();
  }
  for (let i = 0; i < 512; i += 3) {
    g.fillStyle = i % 2 ? "rgba(128,99,75,.055)" : "rgba(115,100,76,.048)";
    g.fillRect(i, 0, 1, 512);
    g.fillRect(0, i, 512, 1);
  }
  // A sewn transparent sight window in the lower sail lets the helm see ahead.
  g.clearRect(52, 375, 308, 104);
  g.strokeStyle = "#9a8f71";
  g.lineWidth = 3;
  g.strokeRect(50, 373, 312, 108);
  g.setLineDash([4, 4]);
  g.lineWidth = 1;
  g.strokeStyle = "#fff1ce";
  g.strokeRect(48, 371, 316, 112);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  fabrics.set(key, map);
  return map;
}
function canvasSail(jib) {
  const rows = 15,
    positions = [],
    uv = [],
    indices = [],
    coords = [],
    width = jib ? 1.2 : 2.04,
    height = jib ? 2.7 : 3.15;
  for (let y = 0; y <= rows; y++) {
    const f = y / rows;
    for (let x = 0; x <= rows - y; x++) {
      const u = x / rows;
      coords.push([u, f]);
      positions.push(0, f * height, -u * width - (jib ? f * 1.19 : 0));
      uv.push(u, f);
      if (y < rows && x < rows - y) {
        const a = coords.length - 1,
          b = a + 1,
          c = a + (rows - y + 1);
        indices.push(a, b, c);
        if (x < rows - y - 1) indices.push(b, c + 1, c);
      }
    }
  }
  const geo = new T.BufferGeometry(),
    pos = new T.Float32BufferAttribute(positions, 3);
  pos.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map: cloth(0, jib),
    roughness: 0.86,
    alphaTest: 0.48,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const foil = new T.ShaderMaterial({
    vertexShader:
      "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 at;void main(){
      if(at.x<52./512.||at.x>360./512.||at.y<33./512.||at.y>137./512.)discard;
      float gleam=smoothstep(.96,1.,sin((at.x+at.y*.56)*26.));
      gl_FragColor=vec4(.64,.82,.80,.075+.06*gleam);
      #include <colorspace_fragment>
    }`,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const windowPane = new T.Mesh(geo, foil);
  windowPane.frustumCulled = false;
  mesh.add(windowPane);
  return {
    mesh,
    style: (i) => {
      mat.map = cloth(i, jib);
    },
    set(t, billow, side) {
      for (let i = 0; i < coords.length; i++) {
        const [u, v] = coords[i],
          widthAt = Math.max(0.001, 1 - v),
          curve = Math.sin((Math.PI * u) / widthAt) * Math.sqrt(widthAt);
        pos.setX(
          i,
          side *
            (-0.33 * billow * curve +
              (1 - billow) * 0.06 * Math.sin(t * 14 + v * 9 + u * 11) * u),
        );
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}
function body() {
  const g = new T.Group(),
    navy = finish(0x326273, 0.13, 0.43);
  const frames = [
    [-1.62, 0.55, 0.48],
    [-1.21, 0.76, 0.48],
    [-0.52, 0.85, 0.48],
    [0.24, 0.82, 0.46],
    [0.89, 0.67, 0.48],
    [1.43, 0.39, 0.55],
    [1.88, 0.025, 0.68],
  ];
  // Outer lapstrake planking and an open inner cockpit share each sheer line.
  for (const side of [-1, 1]) {
    for (const [r0, h0, r1, h1, mat] of [
      [0.1, -0.22, 0.65, -0.11, navy],
      [0.65, -0.11, 0.88, 0.14, navy],
      [0.88, 0.14, 0.97, 0.33, ivory],
      [0.97, 0.33, 1, 0.48, navy],
      [1, 0.48, 0.94, 0.48, wood],
      [0.94, 0.48, 0.74, 0.075, ivory],
    ]) {
      const p = [],
        idx = [];
      for (const [z, w, h] of frames) {
        const rise = h - 0.48;
        p.push(side * w * r0, h0 + rise, z, side * w * r1, h1 + rise, z);
      }
      for (let i = 0; i < frames.length - 1; i++) {
        const j = i * 2;
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geometry.setIndex(idx);
      geometry.computeVertexNormals();
      const m = (mat.isMaterial ? mat : finish(mat)).clone();
      m.side = T.DoubleSide;
      piece(g, geometry, m);
    }
    wire(
      g,
      teak,
      frames.map(([z, w, h]) => [side * w, h + 0.01, z]),
      0.042,
    );
    for (const z of [-1.25, -0.55, 0.12, 0.8]) {
      box(g, 0xa67f59, side * 0.52, 0.17, z, 0.13, 0.21, 0.09);
    }
  }
  // Seats, grate, centreboard case, foredeck and transom.
  for (let j = -2; j <= 2; j++)
    box(g, teak, j * 0.18, 0.05, 0, 0.171, 0.065, 2.53);
  for (const z of [-1.09, -0.2, 0.59])
    box(g, wood, 0, 0.36, z, z > 0.5 ? 1.18 : 1.43, 0.098, 0.29);
  box(g, ivory, 0, 0.22, -1.59, 1.08, 0.47, 0.095);
  box(g, teak, 0, 0.25, 0.04, 0.18, 0.34, 0.95);
  const cover = new T.Shape();
  cover.moveTo(-0.65, 0.91);
  cover.quadraticCurveTo(-0.39, 1.52, 0, 1.86);
  cover.quadraticCurveTo(0.46, 1.48, 0.65, 0.91);
  cover.lineTo(-0.65, 0.91);
  const deck = piece(g, new T.ShapeGeometry(cover, 16), ivory, 0, 0.515, 0);
  deck.rotation.x = Math.PI / 2;
  deck.material = deck.material.clone();
  deck.material.side = T.DoubleSide;
  lathe(
    g,
    wood,
    0,
    0.32,
    0.46,
    [
      [0.05, 0],
      [0.041, 1.98],
      [0.028, 3.95],
    ],
    18,
  );
  wire(
    g,
    steel,
    [
      [0, 4.17, 0.46],
      [0, 0.64, 1.82],
    ],
    0.012,
  );
  for (const side of [-1, 1]) {
    wire(
      g,
      steel,
      [
        [side * 0.7, 0.46, -0.05],
        [0, 4.07, 0.46],
      ],
      0.01,
    );
    oval(g, steel, side * 0.73, 0.46, -0.05, 0.057, 0.035, 0.072);
  }
  ring(g, steel, 0, 0.42, -1.63, 0.073, 0.014);
  return bake(g);
}
export function makeDinghy() {
  const root = new T.Group(),
    rolling = new T.Group(),
    mainPivot = new T.Group(),
    jibPivot = new T.Group(),
    tiller = new T.Group(),
    flag = new T.Group();
  root.add(rolling);
  rolling.add(body(), mainPivot, jibPivot, tiller, flag);
  mainPivot.position.set(0, 1.03, 0.46);
  jibPivot.position.set(0, 0.65, 1.67);
  const main = canvasSail(false),
    jib = canvasSail(true);
  mainPivot.add(main.mesh);
  jibPivot.add(jib.mesh);
  box(mainPivot, wood, 0, -0.03, -1.01, 0.057, 0.065, 2.11);
  box(tiller, wood, 0, 0.64, 0.29, 0.073, 0.073, 0.71);
  tiller.position.z = -1.61;
  const blade = oval(tiller, 0x4e756e, 0, 0.1, -0.16, 0.046, 0.38, 0.19);
  blade.rotation.x = -0.28;
  flag.position.set(0, 4.33, 0.46);
  const pennant = new T.Shape();
  pennant.moveTo(0, 0);
  pennant.lineTo(0.55, 0.055);
  pennant.lineTo(0, 0.152);
  pennant.closePath();
  const fabric = finish(0xc56853).clone();
  fabric.side = T.DoubleSide;
  piece(flag, new T.ShapeGeometry(pennant), fabric);
  const wake = makeShipWake();
  root.add(wake);
  wake.position.set(0, 0.061, 0.6);
  wake.scale.set(0.9, 1, 1.1);
  const clew = new T.Vector3(),
    deck = new T.Vector3(),
    middle = new T.Vector3(),
    direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const sheet = piece(
    rolling,
    new T.CylinderGeometry(0.012, 0.012, 1, 6),
    0xe3d0ab,
  );
  let boomAngle = 0;
  function pose(s, t, dt) {
    root.position.set(s.x, 0.046 * Math.sin(t * 1.37 + 0.11 * s.z), s.z);
    root.rotation.y = s.heading;
    rolling.rotation.z = -s.bank + 0.014 * Math.sin(t * 1.28);
    rolling.rotation.x = 0.014 * Math.cos(t * 1.36);
    const side = Math.sin(s.relative) >= 0 ? 1 : -1;
    boomAngle +=
      (side * (0.12 + s.sheet * 1.25) - boomAngle) * (1 - Math.exp(-4.7 * dt));
    mainPivot.rotation.y = boomAngle;
    jibPivot.rotation.y = boomAngle * 0.54;
    main.set(t, s.pressure, side);
    jib.set(t + 0.16, s.pressure * 0.83, side);
    tiller.rotation.y = -s.turn * 0.48;
    flag.rotation.y = Math.PI / 2 + wrap(s.wind - s.heading);
    flag.rotation.z = 0.04 * Math.sin(t * 8);
    clew
      .set(0, -0.025, -1.96)
      .applyQuaternion(mainPivot.quaternion)
      .add(mainPivot.position);
    deck.set(0, 0.43, -0.99);
    middle.addVectors(clew, deck).multiplyScalar(0.5);
    direction.subVectors(clew, deck);
    sheet.position.copy(middle);
    sheet.scale.y = direction.length();
    sheet.quaternion.setFromUnitVectors(up, direction.normalize());
    wake.visible = s.speed > 0.26;
    wake.material.opacity = Math.min(0.68, s.speed * 0.14);
    wake.scale.z = 0.71 + Math.min(0.85, s.speed * 0.14);
  }
  return {
    root,
    rolling,
    pose,
    style(i) {
      main.style(i);
      jib.style(i);
    },
  };
}
