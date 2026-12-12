import * as T from "three";
import { piece, box, bake, finish, oval } from "./craft.js";
import { seeded } from "./sculpt.js";
import { weatherDot } from "./falling-weather.js";

export function meadowSurface() {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#faf9f2";
  ctx.fillRect(0, 0, 192, 192);
  const rand = seeded(713);
  for (let i = 0; i < 3900; i++) {
    const x = rand() * 192,
      y = rand() * 192;
    ctx.fillStyle =
      rand() > 0.5 ? "rgba(71,96,63,.12)" : "rgba(215,212,168,.68)";
    ctx.fillRect(x, y, 1 + rand() * 3, 1 + rand());
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  const mat = finish(0x95ab70).clone();
  mat.map = map;
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      "#include <uv_vertex>\n vMapUv=position.xz*.26;",
    );
  };
  return mat;
}
export function contactShadow(w, d) {
  const mat = new T.MeshBasicMaterial({
    map: weatherDot(),
    color: 0x383e30,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}
export function stationBoard(g, x, z, far) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = far ? "#366359" : "#883d38";
  ctx.fillRect(0, 0, 480, 128);
  ctx.strokeStyle = "#eed8a2";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 464, 112);
  ctx.fillStyle = "#fff1cc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 78px sans-serif";
  ctx.fillText(far ? "果 园 站" : "小 溪 红 站", 240, 69);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const board = piece(
    g,
    new T.PlaneGeometry(1.93, 0.515),
    new T.MeshBasicMaterial({ map }),
    x - 0.84,
    2.78,
    z - 1.47,
  );
  board.rotation.x = -0.035;
}
export function tracksideGarden(line, samples) {
  const g = new T.Group(),
    rng = seeded(519),
    petal = new T.IcosahedronGeometry(1, 0),
    leaf = new T.SphereGeometry(1, 7, 4);
  for (let i = 0; i < 460; i++) {
    const x = (rng() - 0.5) * 64,
      z = (rng() - 0.5) * 39;
    if (
      Math.abs(x) < 2.7 ||
      samples.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 1.41)
    )
      continue;
    const reedy = Math.abs(x) < 3.9;
    for (let j = 0; j < 3; j++) {
      const cx = x + rng() * 0.34,
        cz = z + rng() * 0.32,
        h = (reedy ? 0.39 : 0.13) + rng() * 0.14;
      const blade = piece(
        g,
        leaf,
        reedy ? 0x668b70 : 0x78945b,
        cx,
        h * 0.5 - 0.056,
        cz,
      );
      blade.scale.set(0.042, h * 0.59, 0.03);
      blade.rotation.z = rng() - 0.5;
      if (j === 0 && !reedy && i % 3 === 0) {
        const flower = piece(
          g,
          petal,
          i % 2 ? 0xf1d390 : 0xe4a484,
          cx,
          h - 0.055,
          cz,
        );
        flower.scale.set(0.068, 0.044, 0.061);
      }
    }
  }
  for (const p of [line.points[0], line.points.at(-1)]) {
    for (let i = 0; i < 8; i++) {
      const x = p.x - 6 + i * 1.6,
        z = p.z - 5.6;
      box(g, 0xd8c39a, x, 0.48, z, 0.15, 1.05, 0.16);
      if (i < 7) {
        box(g, 0xdeca9f, x + 0.8, 0.36, z, 1.65, 0.13, 0.08);
        box(g, 0xdeca9f, x + 0.8, 0.76, z, 1.65, 0.12, 0.08);
      }
    }
    for (const dx of [-2.5, 0.8]) {
      box(g, 0xa36649, p.x + dx, 0.7, p.z - 2.64, 1.05, 0.29, 0.31);
      for (let j = 0; j < 8; j++) {
        const x = p.x + dx - 0.45 + j * 0.13,
          h = 0.94 + (j % 3) * 0.045;
        const flora = piece(
          g,
          petal,
          j % 3 ? 0xeab674 : 0xdf7e72,
          x,
          h,
          p.z - 2.57,
        );
        flora.scale.set(0.086, 0.071, 0.07);
      }
    }
  }
  return bake(g);
}
