import * as T from "three";
import { seeded } from "./sculpt.js";
import { halfBeam, lowerFloor, upperFloor } from "./promenade-walk.js";
import { box, lathe, oval, piece, wire } from "./craft.js";

function deckMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const c = canvas.getContext("2d"),
    rng = seeded(29073);
  for (let lane = 0; lane < 16; lane++) {
    const x = lane * 32,
      light = 54 + rng() * 11;
    c.fillStyle = "hsl(31 40% " + light + "%)";
    c.fillRect(x, 0, 32, 512);
    for (let j = 0; j < 23; j++) {
      c.strokeStyle =
        rng() < 0.5 ? "rgba(95,65,38,.14)" : "rgba(255,236,195,.16)";
      const x0 = x + 1 + rng() * 29,
        y = rng() * 512,
        range = 35 + rng() * 280;
      c.beginPath();
      c.moveTo(x0, y);
      c.bezierCurveTo(
        x0 + 2,
        y + range * 0.33,
        x0 - 1.8,
        y + range * 0.66,
        x0 + 1,
        y + range,
      );
      c.stroke();
    }
    c.fillStyle = "#866d53";
    c.fillRect(x, 0, 1.2, 512);
    const y = (lane % 4) * 128 + 25;
    c.fillRect(x, y, 32, 1.6);
    c.fillStyle = "#957650";
    for (const x1 of [5, 27])
      for (const y1 of [y - 4, y + 5]) {
        c.beginPath();
        c.arc(x + x1, y1, 1.1, 0, Math.PI * 2);
        c.fill();
      }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.79 });
}
function deck(g, paint, low) {
  const v = [],
    uv = [],
    idx = [],
    start = low ? -8.4 : -4.36,
    end = low ? 8.45 : 1.68,
    y = low ? lowerFloor : upperFloor;
  for (let i = 0; i <= 64; i++) {
    const z = start + ((end - start) * i) / 64,
      w = low ? halfBeam(z) : 1.995;
    for (const x of [-w, w]) {
      v.push(x, y, z);
      uv.push(x / 3.3, z / 3.8);
    }
    if (i) {
      const k = 2 * i;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  piece(g, geo, paint);
}
function ensign() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 104;
  const g = c.getContext("2d");
  g.fillStyle = "#27555c";
  g.fillRect(0, 0, 512, 104);
  g.strokeStyle = "#ceb682";
  g.lineWidth = 4;
  g.strokeRect(4, 4, 504, 96);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff1d3";
  g.font = "bold 68px serif";
  g.fillText("云 汐 号", 256, 52);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.53 });
}
export function finishPromenade(g) {
  const planks = deckMaterial();
  deck(g, planks, true);
  deck(g, planks, false);
  const plate = ensign();
  for (const side of [-1, 1]) {
    const sign = piece(
      g,
      new T.PlaneGeometry(1.56, 0.32),
      plate,
      side * 1.246,
      1.78,
      -1.46,
    );
    sign.rotation.y = (side * Math.PI) / 2;
    for (const z of [-5.85, -2.9, 1.3, 4.1]) {
      const x = side * (halfBeam(z) + 0.07);
      const f = lathe(
        g,
        0x4c6467,
        x,
        0.32,
        z,
        [
          [0.032, 0],
          [0.12, 0.09],
          [0.14, 0.19],
          [0.14, 0.55],
          [0.105, 0.64],
          [0.046, 0.684],
        ],
        14,
      );
      f.rotation.z = side * 0.1;
      wire(
        g,
        0xd6b991,
        [
          [x, 1.6, z + 0.15],
          [x, 0.99, z + 0.072],
          [x, 0.98, z],
        ],
        0.016,
      );
    }
    for (const z of [-3.66, -2.97])
      box(g, 0xd8c6a3, side * 1.68, upperFloor + 0.88, z, 0.047, 1.76, 0.047);
    wire(
      g,
      0x8f7656,
      [
        [side * 1.68, upperFloor + 1.7, -3.7],
        [side * 1.69, upperFloor + 1.72, -2.9],
      ],
      0.029,
    );
  }
  // A taut striped sunshade has a curved crown and ends above the aft landing.
  const awning = [0x72a399, 0xe8dcc0].map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        roughness: 0.91,
      }),
  );
  for (let i = 0; i < 12; i++) {
    const z = -4.02 + i * 0.119,
      geo = new T.PlaneGeometry(3.6, 0.124, 12, 1);
    geo.rotateX(-Math.PI / 2);
    const a = geo.attributes.position;
    for (let j = 0; j < a.count; j++)
      a.setY(j, 0.22 * (1 - (a.getX(j) / 1.8) ** 2));
    geo.computeVertexNormals();
    piece(g, geo, awning[i % 2], 0, upperFloor + 1.76, z);
  }
  for (const z of [-8.4, 8.45]) {
    const w = halfBeam(z);
    // Close the transom and stem down to the waterline.
    const shape = new T.Shape();
    shape.moveTo(-w, 1.33);
    shape.lineTo(w, 1.33);
    shape.lineTo(w * 0.89, -0.02);
    shape.lineTo(w * 0.57, -1.05);
    shape.lineTo(-w * 0.57, -1.05);
    shape.lineTo(-w * 0.89, -0.02);
    shape.closePath();
    const cap = piece(g, new T.ShapeGeometry(shape), 0x285f66, 0, 0, z);
    if (z < 0) cap.rotation.y = Math.PI;
  }
  // Fore and aft doors face the passengers' walk, with transom windows and brass pulls.
  for (const [z, s] of [
    [1.18, 1],
    [-3.96, -1],
  ]) {
    box(g, 0x8b644b, -0.42, 2.09, z, 0.65, 1.44, 0.06);
    box(g, 0x547886, -0.42, 2.38, z + s * 0.043, 0.45, 0.53, 0.025);
    oval(g, 0xd9b67d, -0.2, 2.01, z + s * 0.077, 0.039, 0.035, 0.03);
    box(g, 0xb99563, 0.45, 2.46, z + s * 0.008, 0.79, 0.67, 0.08);
    box(g, 0x668b98, 0.45, 2.46, z + s * 0.06, 0.7, 0.56, 0.025);
    box(g, 0xf1dfb8, 0.45, 2.46, z + s * 0.082, 0.033, 0.58, 0.018);
  }
}
