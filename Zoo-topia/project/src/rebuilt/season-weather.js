import { makeBlossomGrove } from "./blossom-grove.js";
import { makeSeasonTrail } from "./season-trail.js";
import { makeFireflies } from "./fireflies.js";
import * as T from "three";
import { morningMist } from "./morning-mist.js";
import { riverZ, brookX, soilY, WATER_Y } from "./garden-terrain.js";
import { makeFallingWeather } from "./falling-weather.js";
import { seeded } from "./sculpt.js";

export function makeSeasonWeather(parent) {
  const rng = seeded(5814);
  let mist;
  function mistLevel(n) {
    if (n > 0.005 && !mist) {
      const banks = [];
      for (let i = 0; i < 14; i++) {
        const x = -51 + i * 7.6,
          z = riverZ(x) + (rng() - 0.5) * 4;
        banks.push([
          x,
          WATER_Y + 0.71 + rng() * 0.58,
          z,
          13 + rng() * 9,
          1.5 + rng() * 1.7,
        ]);
      }
      for (let i = 0; i < 8; i++) {
        const z = -27 + i * 6.1,
          x = brookX(z) + (rng() - 0.5) * 3;
        banks.push([
          x,
          Math.max(WATER_Y, soilY(x, z)) + 0.86,
          z,
          10 + rng() * 9,
          1.45 + rng(),
        ]);
      }
      for (const [x, z] of [
        [-26, -15],
        [-19, -22],
        [-15, 6],
        [25, -18],
        [30, -12],
        [31, 12],
        [-40, 10],
      ]) {
        banks.push([x, soilY(x, z) + 1.17, z, 17 + rng() * 10, 2.54]);
      }
      mist = morningMist(banks);
      parent.add(mist.mesh);
    }
    mist?.setStrength(n);
  }
  const falling = makeFallingWeather(parent, rng),
    origin = new T.Vector3();
  let colony, trail, grove;
  function select(key) {
    falling.select(key);
    if (key !== "rain") falling.shelter.w = 0;
    if (!trail && ["snow", "autumn", "rainbow", "rain"].includes(key))
      trail = makeSeasonTrail(parent, falling.maple());
    trail?.select(key);
    if (key === "fireflies" && !colony) {
      colony = makeFireflies();
      parent.add(colony.points);
    }
    if (key === "spring" && !grove) {
      grove = makeBlossomGrove(parent, falling.petal());
    }
    if (grove) grove.visible = key === "spring";
    if (colony) colony.points.visible = key === "fireflies";
    mistLevel(key === "dawn" ? 1 : 0);
  }
  select("");
  function update(t, anchor, aerial) {
    trail?.update(t);
    if (colony?.points.visible) colony.setTime(t);
    if (mist?.mesh.visible) mist.update(t);
    falling.update(
      t,
      aerial ? origin : anchor,
      aerial ? 72 : 26,
      aerial ? 24 : 16,
    );
  }
  return {
    select,
    update,
    shelter: falling.shelter,
    clockMist: mistLevel,
    ride: (t, id, wheels) => trail?.ride(t, id, wheels),
    endRide: () => trail?.endRide(),
    walk: (...args) => trail?.walk(...args),
    readTrail: () => trail?.read() ?? null,
  };
}
