import * as T from "three";
import {
  corner,
  halfSector,
  paintFace,
  onFace,
  cutPath,
} from "./paper-snow-pattern.js";

export function snowFaces() {
  return Array.from({ length: 12 }, (_, i) => {
    const vertex = (i % 2 ? i + 1 : i) * halfSector,
      mid = (i % 2 ? i : i + 1) * halfSector;
    const b = new T.Vector3(Math.sin(vertex), Math.cos(vertex), 0),
      c = new T.Vector3(
        Math.sin(mid) * Math.cos(halfSector),
        Math.cos(mid) * Math.cos(halfSector),
        0,
      );
    return {
      axis: new T.Vector3(
        Math.sin(i * halfSector),
        Math.cos(i * halfSector),
        0,
      ),
      b,
      c,
    };
  });
}
export function foldPoses(faces, fold, write) {
  const rotation = new T.Quaternion(),
    step = new T.Quaternion(),
    p = new T.Vector3();
  let bottom = 0;
  for (let i = 0; i < 12; i++) {
    if (i)
      rotation.multiply(
        step.setFromAxisAngle(faces[i].axis, (i % 2 ? 1 : -1) * Math.PI * fold),
      );
    bottom = Math.min(
      bottom,
      p.copy(faces[i].b).applyQuaternion(rotation).z,
      p.copy(faces[i].c).applyQuaternion(rotation).z,
    );
    write(i, rotation);
  }
  return -bottom;
}
export function makeFoldedPaper() {
  const root = new T.Group(),
    paper = new T.Group(),
    faces = snowFaces(),
    radius = 1.25;
  root.add(paper);
  paper.rotation.x = -Math.PI / 2;
  paper.scale.setScalar(radius);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = faces.map(({ b, c }, i) => {
    const g = new T.BufferGeometry(),
      coords = [0, 0, 0, ...b.toArray(), ...c.toArray()];
    g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        [
          0.08,
          0.06,
          0.08,
          0.9,
          0.08 + corner[0] * 0.84,
          0.06 + corner[1] * 0.84,
        ],
        2,
      ),
    );
    g.setIndex(i % 2 ? [0, 1, 2] : [0, 2, 1]);
    g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({
      map: texture,
      color: i % 2 ? 0xf7f6f4 : 0xffffff,
      side: T.DoubleSide,
      alphaTest: 0.36,
      roughness: 0.93,
      polygonOffset: true,
      polygonOffsetFactor: -i * 0.11,
      polygonOffsetUnits: -i,
    });
    const node = new T.Mesh(g, m);
    node.castShadow = node.receiveShadow = true;
    paper.add(node);
    node.renderOrder = i;
    return node;
  });
  const guideCanvas = document.createElement("canvas");
  guideCanvas.width = guideCanvas.height = 384;
  const guideMap = new T.CanvasTexture(guideCanvas);
  guideMap.colorSpace = T.SRGBColorSpace;
  const guide = new T.Mesh(
    mesh[0].geometry,
    new T.MeshBasicMaterial({
      map: guideMap,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  guide.position.z = 0.012;
  guide.renderOrder = 14;
  paper.add(guide);
  let lastT, lastA, lastTool, lastSize;
  function stencil(show, t, a, tool, size) {
    guide.visible = show;
    if (
      !show ||
      (t === lastT && a === lastA && tool === lastTool && size === lastSize)
    )
      return;
    lastT = t;
    lastA = a;
    lastTool = tool;
    lastSize = size;
    const c = guideCanvas.getContext("2d"),
      w = guideCanvas.width,
      [x, y] = onFace(t, a);
    c.clearRect(0, 0, w, w);
    c.save();
    c.translate(w * 0.08, w * 0.94);
    c.scale(w * 0.84, -w * 0.84);
    c.fillStyle = "#b17950";
    cutPath(c, tool, x, y, size);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "rgba(0,0,0,.80)";
    cutPath(c, tool, x, y, size * 0.88);
    c.restore();
    guideMap.needsUpdate = true;
  }
  const border = 1.095;
  let lift = 0;
  function place(fold) {
    lift = foldPoses(faces, fold, (i, q) => {
      mesh[i].quaternion.copy(q);
      mesh[i].position.z = i * 0.00064 * fold;
    });
    root.position.y = border + radius * lift;
    root.updateMatrixWorld(true);
  }
  function point(along, across) {
    const [x, y] = onFace(along, across);
    return mesh[0].localToWorld(new T.Vector3(x, y, 0));
  }
  return {
    root,
    mesh,
    texture,
    point,
    place,
    stencil,
    paint(pattern) {
      paintFace(canvas, pattern);
      texture.needsUpdate = true;
    },
    get lift() {
      return lift;
    },
  };
}
