import * as T from "three";
import { bake, lathe, oval, wire } from "./craft.js";

export const umbrellaColors = [
  ["mint", "薄荷绿", 0x588e83, 0xb2c997],
  ["peach", "蜜桃粉", 0xcd858c, 0xf3c8a2],
  ["sky", "晴空蓝", 0x6c9cb6, 0xc6d9cf],
  ["closed", "收好雨伞", 0, 0],
];
const storageKey = "zoo-topia.rain-umbrella.v1";
function createModel() {
  const group = new T.Group(),
    fixed = new T.Group(),
    cap = new T.Group();
  const shades = [0, 1].map(
    () => new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.61 }),
  );
  const crown = 1.5,
    radius = 0.66,
    panels = 8,
    radial = 6,
    angular = 10;
  function surface(panel, u, v) {
    const theta = ((panel + v) * Math.PI * 2) / panels;
    const drape = Math.sin(Math.PI * v),
      r = radius * u * (1 - 0.057 * drape * u);
    return [
      r * Math.cos(theta),
      crown + 0.22 * (1 - u * u) - 0.055 * u * u * drape,
      r * Math.sin(theta),
    ];
  }
  for (let panel = 0; panel < panels; panel++) {
    const positions = [],
      idx = [];
    for (let i = 0; i <= radial; i++)
      for (let j = 0; j <= angular; j++) {
        positions.push(...surface(panel, i / radial, j / angular));
        if (i < radial && j < angular) {
          const a = i * (angular + 1) + j;
          idx.push(
            a,
            a + 1,
            a + angular + 1,
            a + 1,
            a + angular + 2,
            a + angular + 1,
          );
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    cap.add(new T.Mesh(geo, shades[panel % 2]));
    const seam = Array.from({ length: 6 }, (_, j) => surface(panel, j / 5, 0));
    wire(fixed, 0xeddfbd, seam, 0.005);
    const tip = seam.at(-1);
    oval(fixed, 0xb89b66, ...tip, 0.014, 0.014, 0.014);
    const rib = surface(panel, 0.61, 0);
    wire(
      fixed,
      0x8b7c63,
      [
        [0, crown - 0.18, 0],
        [rib[0] * 0.54, crown - 0.115, rib[2] * 0.54],
        rib,
      ],
      0.0045,
    );
  }
  wire(
    fixed,
    0xa98e63,
    [
      [0, 0.56, 0],
      [0, 1.18, 0],
      [0, crown + 0.22, 0],
    ],
    0.012,
  );
  wire(
    fixed,
    0x86563e,
    [
      [-0.082, 0.56, 0],
      [-0.077, 0.51, 0],
      [-0.042, 0.492, 0],
      [-0.007, 0.512, 0],
      [0, 0.59, 0],
      [0, 0.7, 0],
    ],
    0.019,
  );
  lathe(
    fixed,
    0x8b6e4e,
    0,
    crown + 0.205,
    0,
    [
      [0.026, 0],
      [0.018, 0.04],
      [0.008, 0.065],
    ],
    12,
  );
  group.position.set(0.19, 0, 0.125);
  group.rotation.z = 0.066;
  group.add(bake(fixed), bake(cap));
  const grip = new T.Object3D();
  grip.position.set(0, 0.602, 0);
  group.add(grip);
  return { group, grip, shades, crown: new T.Vector3(0, crown, 0) };
}
export function makeUmbrella(avatar) {
  let id = "mint",
    model = null,
    on = false;
  try {
    const stored = localStorage.getItem(storageKey);
    if (umbrellaColors.some((c) => c[0] === stored)) id = stored;
  } catch {}
  function paint() {
    if (!model || id === "closed") return;
    const color = umbrellaColors.find((c) => c[0] === id);
    model.shades.forEach((m, i) => m.color.setHex(color[2 + i]));
  }
  return {
    get color() {
      return id;
    },
    get open() {
      return on;
    },
    set(value) {
      if (!umbrellaColors.some((c) => c[0] === value)) return;
      id = value;
      paint();
      try {
        localStorage.setItem(storageKey, id);
      } catch {}
    },
    carry(allowed) {
      const next = allowed && id !== "closed";
      if (next === on) return;
      on = next;
      if (!model) {
        model = createModel();
        avatar.add(model.group);
        paint();
      }
      model.group.visible = on;
      avatar.userData.carryInPaw(on ? model.grip : null);
    },
    shelter(out) {
      if (!on) {
        out.set(0, 0, 0, 0);
        return;
      }
      model.group.updateWorldMatrix(true, false);
      const e = model.group.matrixWorld.elements,
        y = model.crown.y;
      out.set(e[12] + y * e[4], e[13] + y * e[5], e[14] + y * e[6], 0.62);
    },
  };
}
