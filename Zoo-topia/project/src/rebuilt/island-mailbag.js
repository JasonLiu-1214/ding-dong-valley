import * as T from "three";
import { box, bake, wire, piece, oval } from "./craft.js";
import { sealShape } from "../island-mail.js";
import { mailStops } from "../island-mail-store.js";
// One physical design follows the parcel through both stations. The canvas
// stays with this scene and is repainted only when its order changes.
export function mailbag() {
  const g = new T.Group(),
    trim = 0x795735;
  box(g, 0xc69c68, 0, 0.205, 0, 0.64, 0.38, 0.48);
  box(g, 0xcaa976, 0, 0.402, 0.017, 0.65, 0.074, 0.47);
  for (const x of [-0.225, 0.225]) {
    box(g, trim, x, 0.206, 0, 0.048, 0.417, 0.49);
    for (const sign of [-1, 1])
      box(g, 0xc8b36d, x, 0.29, sign * 0.252, 0.078, 0.071, 0.016);
  }
  wire(
    g,
    trim,
    [
      [-0.12, 0.43, 0],
      [-0.1, 0.54, 0],
      [0.1, 0.54, 0],
      [0.12, 0.43, 0],
    ],
    0.023,
  );
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 216;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  for (const side of [-1, 1])
    piece(
      g,
      new T.PlaneGeometry(0.395, 0.239),
      mat,
      0,
      0.237,
      side * 0.256,
    ).rotation.y = side < 0 ? Math.PI : 0;
  const top = piece(g, new T.PlaneGeometry(0.35, 0.204), mat, 0, 0.445, -0.096);
  top.rotation.x = -Math.PI / 2;
  oval(g, 0xc6a868, 0, 0.283, 0.275, 0.037, 0.037, 0.015);
  const root = bake(g);
  root.visible = false;
  let last = null;
  function apply(order) {
    root.visible = !!order;
    if (!order || last === order.id) return;
    last = order.id;
    const c = canvas.getContext("2d");
    c.fillStyle = "#f4e9c7";
    c.fillRect(0, 0, 384, 216);
    c.strokeStyle = "#7e997e";
    c.lineWidth = 5;
    c.strokeRect(6, 6, 372, 204);
    c.fillStyle = "#305441";
    c.font = "bold 37px system-ui";
    c.fillText("兔芽岛邮", 18, 60);
    c.font = "bold 31px system-ui";
    c.fillText(mailStops[order.route], 18, 118);
    c.font = "22px monospace";
    c.fillText(order.id.slice(0, 8).toUpperCase(), 18, 175);
    sealShape(c, order.seal, 291, 108, 77);
    tex.needsUpdate = true;
  }
  return { root, apply };
}
