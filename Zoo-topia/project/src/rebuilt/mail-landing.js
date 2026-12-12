import * as T from "three";
import { bake, box, lathe, ring, wire } from "./craft.js";
import { groundY, channelWidth, riverZ, WATER_Y } from "./garden-terrain.js";
const edgeX = -5.8,
  bank = riverZ(edgeX) + channelWidth(edgeX);
export const mailLanding = [edgeX, bank + 0.93];
export function makeMailLanding(outdoors) {
  const wharf = new T.Group(),
    y = groundY(...mailLanding) + 0.034;
  for (let i = 0; i < 12; i++)
    box(
      wharf,
      i % 3 ? 0xba9570 : 0xc9a985,
      0,
      -0.021,
      -0.17 - i * 0.155,
      1.25,
      0.086,
      0.144,
    );
  for (const x of [-0.57, 0.57])
    for (const z of [-0.22, -1.89])
      lathe(
        wharf,
        0x806953,
        x,
        -1.31,
        z,
        [
          [0.056, 0],
          [0.056, 1.54],
        ],
        10,
      );
  for (let i = 0; i < 3; i++)
    box(wharf, 0xab8766, 0.58, -0.1 - i * 0.15, -1.55, 0.09, 0.026, 0.27);
  box(wharf, 0x886d53, -0.78, 0.46, -0.19, 0.072, 0.92, 0.072);
  box(wharf, 0x51897c, -0.78, 0.84, -0.15, 0.51, 0.344, 0.069);
  for (const z of [-0.195, -0.103]) {
    box(wharf, 0xf8e4bb, -0.78, 0.84, z, 0.3, 0.182, 0.018);
    wire(
      wharf,
      0xa86c4b,
      [
        [-0.92, 0.9, z + 0.017],
        [-0.78, 0.8, z + 0.017],
        [-0.64, 0.9, z + 0.017],
      ],
      0.012,
    );
  }
  ring(wharf, 0xd98959, 0.58, 0.225, -0.73, 0.139, 0.029);
  const pier = bake(wharf);
  pier.name = "水上邮站栈桥";
  pier.position.set(mailLanding[0], y, mailLanding[1]);
  outdoors.add(pier);
  let parked,
    loading = false,
    retryAt = 0;
  function update(p, t, nearby) {
    const close = nearby && (p.x - edgeX) ** 2 + (p.z - bank) ** 2 < 16 * 16;
    if (close && !loading && !parked && t > retryAt) {
      loading = true;
      import("./floatplane-model.js")
        .then(({ makeFloatplane }) => {
          parked = makeFloatplane().root;
          parked.scale.setScalar(0.53);
          parked.name = "水面停泊的邮机";
          parked.rotation.y = -Math.PI * 0.43;
          parked.position.set(edgeX + 1.07, WATER_Y + 0.02, bank - 1.38);
          outdoors.add(parked);
        })
        .catch(() => {
          retryAt = t + 8;
        })
        .finally(() => {
          loading = false;
        });
    }
    if (parked) {
      parked.visible = close;
      if (close) {
        parked.position.y = WATER_Y + 0.02 + 0.019 * Math.sin(t * 1.16);
        parked.rotation.z = 0.012 * Math.sin(t * 0.9);
      }
    }
  }
  return { update };
}
