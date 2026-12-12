import * as T from "three";
import { bake, box, finish, oval, lathe } from "./craft.js";
export const leafStop = [-18.2, 3.2];

export function makeLeafTable(parent, heightAt) {
  const group = new T.Group(),
    oak = finish(0xae805a),
    jade = finish(0x45786b),
    linen = finish(0xf7e4c3);
  box(group, oak, 0, 0.79, 0, 1.78, 0.14, 0.95);
  box(group, jade, 0, 0.64, 0, 1.56, 0.15, 0.74);
  for (const x of [-0.68, 0.68])
    for (const z of [-0.3, 0.3])
      box(group, jade, x, 0.34, z, 0.095, 0.68, 0.095);
  for (let i = 0; i < 3; i++)
    box(
      group,
      linen,
      -0.28,
      0.87 + i * 0.008,
      0,
      0.76,
      0.012,
      0.59,
    ).rotation.y = 0.02 * i;
  const leaf = oval(group, 0xbc743a, -0.3, 0.91, 0, 0.2, 0.015, 0.12);
  leaf.rotation.y = -0.62;
  box(group, oak, 0.46, 0.89, -0.04, 0.42, 0.055, 0.47);
  for (const [i, c] of [0xb25946, 0xcba24d, 0x739470, 0x6891a4].entries()) {
    const wax = lathe(
      group,
      c,
      0.315 + i * 0.09,
      0.94,
      -0.03,
      [
        [0.036, -0.16],
        [0.036, 0.13],
        [0.009, 0.18],
      ],
      10,
    );
    wax.rotation.x = Math.PI / 2;
  }
  const table = bake(group);
  table.position.set(
    leafStop[0],
    heightAt(leafStop[0], leafStop[1] - 1),
    leafStop[1] - 1,
  );
  parent.add(table);
}
