import * as T from "three";
import { bake, finish, lathe, oval, ring, wire } from "./craft.js";
import { riverZ, channelWidth, WATER_Y } from "./garden-terrain.js";

const bankX = 13.7;
export const pondStop = [bankX, riverZ(bankX) + channelWidth(bankX) + 0.85];
export const habitats = [
  { spot: "水草丛", animal: "金鱼", photo: "pondfish", x: -6 },
  { spot: "沉木旁", animal: "河虾", photo: "pondshrimp", x: 0 },
  { spot: "卵石滩", animal: "小龟", photo: "pondturtle", x: 6 },
];
export function makePondHatch(park) {
  const g = new T.Group(),
    copper = finish(0xc48b50, 0.4, 0.45);
  oval(g, 0x487f79, 0, 0.27, 0, 0.81, 0.53, 0.62);
  lathe(
    g,
    copper,
    0,
    0.46,
    0,
    [
      [0.45, 0],
      [0.48, 0.12],
      [0.38, 0.22],
    ],
    20,
  );
  oval(g, 0x86bec0, 0, 0.76, 0, 0.36, 0.11, 0.36);
  for (const side of [-1, 1]) {
    const r = ring(g, copper, side * 0.73, 0.3, 0, 0.16, 0.033);
    r.rotation.y = Math.PI / 2;
    oval(g, 0x7fbfc1, side * 0.748, 0.3, 0, 0.034, 0.143, 0.143);
  }
  wire(
    g,
    copper,
    [
      [0, 0.68, -0.27],
      [0, 1.13, -0.27],
      [0, 1.29, -0.19],
      [0, 1.29, 0.06],
    ],
    0.057,
  );
  const hut = bake(g);
  hut.position.set(bankX, WATER_Y, riverZ(bankX) + channelWidth(bankX) * 0.66);
  park.add(hut);
}
