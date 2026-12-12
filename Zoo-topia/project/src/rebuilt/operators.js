import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { piece, finish, lathe, box, oval, wire, ring, bake } from "./craft.js";

const brass = finish("#b79653", 0.62, 0.34),
  trim = finish("#6e6048", 0.44, 0.46),
  green = finish("#36726b", 0.13, 0.54);
function enamelLabel(title) {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 208;
  const d = cv.getContext("2d");
  d.fillStyle = "#24544e";
  d.fillRect(0, 0, 512, 208);
  d.strokeStyle = "#dbb367";
  d.lineWidth = 9;
  d.strokeRect(9, 9, 494, 190);
  d.lineWidth = 2;
  d.strokeRect(22, 22, 468, 164);
  d.fillStyle = "#fff0bc";
  d.font = 'bold 66px "Songti SC", serif';
  d.textAlign = "center";
  d.textBaseline = "middle";
  d.fillText(title, 256, 105);
  const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: t, roughness: 0.58 });
}
export function makeOperatorStand(name) {
  const stand = new T.Group(),
    body = new T.Group(),
    lever = new T.Group();
  lathe(
    body,
    trim,
    0,
    0,
    0,
    [
      [0, 0],
      [0.46, 0],
      [0.51, 0.09],
      [0.46, 0.15],
      [0.34, 0.2],
      [0.3, 0.29],
      [0.21, 0.93],
      [0.33, 1.01],
    ],
    28,
  );
  piece(
    body,
    new RoundedBoxGeometry(0.87, 0.69, 0.4, 3, 0.086),
    green,
    0,
    1.25,
    0,
  );
  piece(
    body,
    new T.PlaneGeometry(0.72, 0.29),
    enamelLabel(name),
    0,
    1.4,
    0.212,
  );
  for (const s of [-1, 1]) {
    oval(body, brass, s * 0.353, 1.49, 0.208, 0.027, 0.027, 0.018);
    oval(body, brass, s * 0.353, 1.02, 0.208, 0.027, 0.027, 0.018);
  }
  ring(body, brass, -0.17, 1.11, 0.217, 0.108, 0.015);
  const lens = new T.MeshStandardMaterial({ roughness: 0.25 });
  oval(body, lens, -0.17, 1.11, 0.23, 0.087, 0.087, 0.039);
  for (const x of [0.083, 0.275])
    box(body, brass, x, 1.05, 0.246, 0.049, 0.13, 0.12);
  lever.position.set(0.18, 1.09, 0.285);
  wire(
    lever,
    brass,
    [
      [0, 0, 0],
      [0, 0.1, 0.09],
      [0, 0.27, 0.13],
    ],
    0.023,
  );
  oval(lever, trim, 0, 0.295, 0.144, 0.054, 0.055, 0.054);
  stand.add(bake(body), lever);
  let destination = 0;
  return {
    stand,
    set(on) {
      destination = on ? -0.5 : 1.34;
      lens.color.set(on ? "#76b990" : "#d58c7a");
      lens.emissive.set(on ? "#80d7a2" : "#ec7453");
      lens.emissiveIntensity = on ? 1 : 0.8;
    },
    frame(dt) {
      lever.rotation.x = T.MathUtils.damp(
        lever.rotation.x,
        destination,
        10,
        dt,
      );
    },
  };
}
