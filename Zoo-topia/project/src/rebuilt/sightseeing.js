import { makeTetherBalloon } from "./tether-balloon.js";
import { makeFlightSchool } from "./flight-school.js";
import * as T from "three";
import { makeShipWake } from "./ship-wake.js";
import { makeCloudHunt } from "./cloud-hunt.js";
import {
  bake,
  box,
  finish,
  lathe,
  oval,
  piece,
  ring,
  v,
  wire,
} from "./craft.js";
import { channelWidth, groundY, riverZ, WATER_Y } from "./garden-terrain.js";

const cream = 0xffeac5,
  teal = 0x3c8987,
  red = 0xcb564e,
  wood = 0x98684c;
const gold = finish(0xe6b867, 0.42, 0.39);
const ends = [-14.9, -1.5];
const bankSide = (x) => (x === ends[0] ? 1 : -1);
const pierStop = (x) => [x, riverZ(x) + bankSide(x) * (channelWidth(x) + 1)];
const runwayZ = 32.5;
export const flightStop = [-9, runwayZ - 1.85];

export function riverLiner() {
  const g = new T.Group();
  // Vary width and freeboard along the keel to give both ends a pointed bow.
  const pos = [],
    indices = [];
  for (const [z, w] of [
    [-1.85, 0.035],
    [-1.48, 0.41],
    [-0.95, 0.58],
    [0.95, 0.58],
    [1.48, 0.41],
    [1.85, 0.035],
  ]) {
    const i = pos.length / 3;
    for (const [x, y] of [
      [-w, 0.36],
      [-w * 0.8, 0.04],
      [0, -0.16],
      [w * 0.8, 0.04],
      [w, 0.36],
    ])
      pos.push(x, y, z);
    if (i)
      for (let j = 0; j < 4; j++)
        indices.push(
          i + j - 5,
          i + j,
          i + j + 1,
          i + j - 5,
          i + j + 1,
          i + j - 4,
        );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const hull = new T.MeshStandardMaterial({ color: teal, side: T.DoubleSide });
  piece(g, geo, hull);
  oval(g, cream, 0, 0.35, 0, 0.6, 0.09, 1.85);
  box(g, cream, 0, 0.66, -0.2, 0.88, 0.57, 1.8);
  box(g, wood, 0, 0.96, -0.2, 1.13, 0.08, 2.03);
  for (const x of [-0.446, 0.446])
    for (const z of [-0.81, -0.43, -0.05, 0.33]) {
      box(g, 0x416978, x, 0.68, z, 0.023, 0.3, 0.27);
      box(g, gold, x, 0.5, z, 0.028, 0.035, 0.29);
    }
  box(g, cream, 0, 1.18, -0.6, 0.61, 0.38, 0.65);
  box(g, teal, 0, 1.4, -0.6, 0.78, 0.09, 0.83);
  box(g, 0x426b7e, 0, 1.22, -0.264, 0.48, 0.18, 0.02);
  lathe(
    g,
    red,
    0,
    0.99,
    -0.02,
    [
      [0.15, 0],
      [0.13, 0.44],
      [0.16, 0.44],
      [0.16, 0.48],
    ],
    18,
  );
  for (const x of [-0.47, 0.47]) {
    for (const z of [0.68, 0.95, 1.22])
      box(g, gold, x, 0.55, z, 0.024, 0.35, 0.024);
    wire(
      g,
      gold,
      [
        [x, 0.72, 0.63],
        [x, 0.72, 1.14],
        [x * 0.58, 0.7, 1.55],
        [0, 0.69, 1.71],
      ],
      0.022,
    );
    const buoy = ring(g, red, x * 1.08, 0.71, -0.27, 0.147, 0.037);
    buoy.rotation.y = Math.PI / 2;
  }
  for (const x of [-0.52, 0.52]) {
    for (const z of [-1.1, -0.66, -0.22, 0.24, 0.66])
      box(g, gold, x, 1.11, z, 0.019, 0.27, 0.019);
    wire(
      g,
      cream,
      [
        [x, 1.23, -1.14],
        [x, 1.23, -0.2],
        [x, 1.23, 0.69],
      ],
      0.024,
    );
  }
  lathe(
    g,
    cream,
    0,
    1.32,
    -0.02,
    [
      [0.142, 0],
      [0.142, 0.095],
    ],
    18,
  );
  box(g, wood, 0, 0.47, 0.91, 0.56, 0.12, 0.28);
  return bake(g);
}

export function biplane() {
  const body = new T.Group();
  oval(body, teal, 0, 0.69, -0.13, 0.38, 0.38, 1.56);
  oval(body, gold, 0, 0.7, 1.18, 0.39, 0.39, 0.28);
  oval(body, wood, 0, 0.99, -0.16, 0.28, 0.09, 0.38);
  box(body, red, 0, 1.11, -0.48, 0.37, 0.34, 0.13);
  for (const [y, z] of [
    [0.53, 0.15],
    [1.69, 0.86],
  ]) {
    oval(body, cream, 0, y, z, 2.58, 0.095, 0.47);
    for (const x of [-2.22, 2.22])
      oval(body, red, x, y + 0.006, z, 0.32, 0.086, 0.32);
  }
  for (const x of [-1.7, 1.7]) {
    wire(
      body,
      teal,
      [
        [x, 1.67, 0.6],
        [x, 0.56, 0.16],
        [x, 1.67, 1.08],
      ],
      0.042,
    );
    wire(
      body,
      gold,
      [
        [x * 0.16, 1, 0.25],
        [x * 0.4, 1.67, 0.73],
      ],
      0.037,
    );
  }
  for (const x of [-0.35, 0.35]) {
    oval(body, gold, x, 0.7, 0.15, 0.031, 0.036, 0.74);
    const badge = ring(body, cream, x, 0.72, 0.48, 0.13, 0.025);
    badge.rotation.y = Math.PI / 2;
  }
  oval(body, red, 0, 0.72, -1.33, 0.88, 0.065, 0.35);
  oval(body, teal, 0, 0.96, -1.39, 0.06, 0.48, 0.31);
  for (const x of [-0.41, 0.41]) {
    wire(
      body,
      wood,
      [
        [x * 0.43, 0.47, 0.53],
        [x, 0.2, 0.38],
        [x * 0.43, 0.44, 0.04],
      ],
      0.046,
    );
    const wheel = lathe(
      body,
      0x383c42,
      x,
      0.19,
      0.38,
      [
        [0.13, -0.068],
        [0.18, -0.045],
        [0.18, 0.045],
        [0.13, 0.068],
      ],
      20,
    );
    wheel.rotation.z = Math.PI / 2;
  }
  oval(body, 0x383c42, 0, 0.24, -1.17, 0.07, 0.11, 0.1);
  const plane = bake(body),
    prop = new T.Group();
  prop.position.set(0, 0.7, 1.5);
  plane.add(prop);
  oval(prop, wood, 0, 0, 0, 0.076, 0.7, 0.045);
  oval(prop, gold, 0, 0, 0.055, 0.12, 0.12, 0.1);
  return { plane, prop };
}

function buildStops(parent) {
  const g = new T.Group();
  for (const x of ends) {
    const bank = pierStop(x)[1],
      shore = riverZ(x) + bankSide(x) * 1.05;
    for (let i = 0; i < 10; i++) {
      const z = T.MathUtils.lerp(bank, shore, i / 9);
      box(g, wood, x, 0.22, z, 2.2, 0.14, Math.abs(shore - bank) / 9 + 0.015);
    }
    for (const side of [-1, 1]) {
      box(g, teal, x + side, 0.03, shore, 0.13, 0.73, 0.13);
      oval(g, gold, x + side, 0.44, shore, 0.1, 0.09, 0.1);
    }
  }
  for (let x = -18; x <= 0; x += 1) {
    for (const z of [runwayZ - 1.32, runwayZ + 1.32]) {
      oval(g, cream, x, groundY(x, z) + 0.025, z, 0.16, 0.035, 0.085);
    }
  }
  const [x, z] = flightStop,
    y = groundY(x, z);
  box(g, wood, x - 1.65, y + 1, z, 0.09, 2, 0.09);
  const sock = lathe(
    g,
    red,
    x - 1.23,
    y + 1.89,
    z,
    [
      [0.18, -0.42],
      [0.09, 0.42],
    ],
    20,
  );
  sock.rotation.z = -Math.PI * 0.53;
  parent.add(bake(g));
}

export function makeSightseeing(parent) {
  const balloon = makeTetherBalloon(parent);
  const ship = riverLiner(),
    { plane, prop } = biplane();
  const parcel = new T.Group();
  box(parcel, 0xb56a48, 0, 0.14, 0, 0.34, 0.27, 0.19);
  box(parcel, cream, 0, 0.215, 0.097, 0.31, 0.14, 0.027);
  wire(
    parcel,
    wood,
    [
      [-0.14, 0.27, 0.116],
      [0, 0.18, 0.116],
      [0.14, 0.27, 0.116],
    ],
    0.01,
  );
  oval(parcel, red, 0, 0.185, 0.12, 0.032, 0.032, 0.012);
  wire(
    parcel,
    gold,
    [
      [-0.1, 0.285, -0.015],
      [-0.08, 0.37, -0.015],
      [0.08, 0.37, -0.015],
      [0.1, 0.285, -0.015],
    ],
    0.014,
  );
  const mailbag = bake(parcel);
  mailbag.position.set(0.33, 0.44, 1.26);
  ship.add(mailbag);
  mailbag.visible = false;
  ship.scale.setScalar(1.5);
  const vaporMat = new T.MeshBasicMaterial({
    color: 0xfff1da,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const steam = Array.from({ length: 6 }, () =>
    oval(ship, vaporMat, 0, 0, 0, 0.01, 0.01, 0.01),
  );
  steam.forEach((p) => {
    p.visible = false;
    p.castShadow = false;
  });
  let whistleTime = 2;
  const wake = makeShipWake();
  parent.add(ship, plane, wake);
  buildStops(parent);
  const flightRoute = new T.CatmullRomCurve3(
    [
      [-9, 0.01, runwayZ],
      [-4, 0.01, runwayZ],
      [1, 0.75, 32.4],
      [9, 6, 31],
      [28, 16, 23],
      [41, 24, 0],
      [30, 27, -30],
      [2, 30, -44],
      [-29, 25, -32],
      [-42, 19, 0],
      [-40, 13, 23],
      [-30, 7, 32],
      [-22, 2.5, runwayZ],
      [-16, 0.04, runwayZ],
    ].map(([x, h, z]) => v(x, h + groundY(x, z), z)),
    true,
    "centripetal",
  );
  const flightLength = flightRoute.getLength();
  const dock = pierStop(ends[0]);
  let id = null,
    elapsed = 0,
    berth = 0,
    onboardView = false;
  let weatherFlight = null;
  let hunt = null,
    school = null;
  const observationStops = [0.19, 0.47, 0.71];
  const tangent = v(),
    ahead = v(),
    seat = v();
  const riverHeading = (x) =>
    Math.atan2(0.1, riverZ(x + 0.05) - riverZ(x - 0.05));
  let mooredHeading = riverHeading(ends[0]);
  let departureTurn = 0;
  let turnDuration = 0;
  function layShip(x, heading) {
    ship.position.set(x, WATER_Y, riverZ(x));
    ship.rotation.y = heading;
  }
  function layPlane(fraction) {
    flightRoute.getPointAt(fraction, plane.position);
    flightRoute.getTangentAt(fraction, tangent);
    flightRoute.getTangentAt((fraction + 0.015) % 1, ahead);
    const turn = tangent.z * ahead.x - tangent.x * ahead.z;
    const airborne = T.MathUtils.smoothstep(
      plane.position.y - groundY(plane.position.x, plane.position.z),
      1,
      6,
    );
    plane.rotation.set(
      -Math.asin(T.MathUtils.clamp(tangent.y, -1, 1)) * airborne,
      Math.atan2(tangent.x, tangent.z),
      T.MathUtils.clamp(turn * 1.2, -0.32, 0.32) * airborne,
      "YXZ",
    );
  }
  function park() {
    layShip(ends[berth], mooredHeading);
    wake.visible = false;
    ship.rotation.z = 0;
    whistleTime = 2;
    steam.forEach((p) => (p.visible = false));
    layPlane(0);
  }
  park();
  function seatPosition(out) {
    return id === "cruise"
      ? ship.localToWorld(out.set(0, 0.54, 0.91))
      : plane.localToWorld(out.set(0, 0.99, -0.16));
  }
  return {
    dock,
    get id() {
      return id;
    },
    get balloon() {
      return id === "balloonride" ? balloon : null;
    },
    get hunt() {
      return hunt;
    },
    get school() {
      return school?.active ? school : null;
    },
    get weatherFlight(){return weatherFlight?.active?weatherFlight:null;},
    beginWeatherFlight(factory,host){
      weatherFlight??=factory(parent,plane,prop,host);
      weatherFlight.start();
    },
    beginSchool() {
      school ??= makeFlightSchool(parent, flightRoute, flightLength);
      school.start();
    },
    beginHunt() {
      hunt ??= makeCloudHunt(parent);
      hunt.begin();
    },
    get soundLoad() {
      if (id === "cruise") {
        const t = Math.min(1, Math.max(0, elapsed - turnDuration) / 17);
        return elapsed < turnDuration ? .26 : 4 * t * (1 - t);
      }
      if (weatherFlight?.active) return Math.min(1, weatherFlight.power / 1.8);
      if (hunt?.ready || (school?.active && school.waiting)) return .24;
      const t = Math.min(1, elapsed / (flightLength / 7));
      return .18 + .82 * Math.sin(Math.PI * t);
    },
    get onboardView() {
      return onboardView;
    },
    toggleView() {
      onboardView = !onboardView;
    },
    showMail() {
      mailbag.visible = true;
    },
    whistle() {
      whistleTime = 0;
    },
    board(kind) {
      id = kind;
      if (kind === "balloonride") balloon.reset();
      if (kind === "cruise") {
        const target = riverHeading(ends[berth]) + (berth === 1 ? Math.PI : 0);
        const difference = target - mooredHeading;
        departureTurn = Math.atan2(Math.sin(difference), Math.cos(difference));
        turnDuration = Math.abs(departureTurn) / 1.15;
      }
      elapsed = 0;
      onboardView = false;
    },
    cancel() {
      weatherFlight?.stop();
      hunt?.stop();
      school?.stop();
      if (id === "balloonride") balloon.reset();
      mailbag.visible = false;
      id = null;
      onboardView = false;
      park();
    },
    step(dt, avatar, controls) {
      if (id === "balloonride") return balloon.step(dt, avatar);
      if(weatherFlight?.active){
        weatherFlight.step(dt,controls);
        avatar.position.copy(seatPosition(seat));
        avatar.rotation.y=plane.rotation.y;
        return false;
      }
      const observing = hunt?.ready;
      if (school?.active) elapsed = school.advance(elapsed, dt, controls);
      else if (!observing) elapsed += dt;
      const flying = id === "plane",
        duration = flying ? flightLength / 7 : 17;
      const nextStop =
        hunt?.active && hunt.round < observationStops.length
          ? observationStops[hunt.round] * duration
          : Infinity;
      if (Number.isFinite(nextStop)) elapsed = Math.min(elapsed, nextStop);
      const movingTime = flying ? elapsed : Math.max(0, elapsed - turnDuration);
      const t = Math.min(1, movingTime / duration);
      const u = t * t * (3 - 2 * t);
      if (flying) {
        layPlane(u);
        if (school?.active) school.pose(plane, t);
        if (!observing && elapsed >= nextStop) hunt.show(plane);
        hunt?.animate(dt);
        prop.rotation.z += dt * (32 + 36 * Math.sin(Math.PI * t));
      } else {
        whistleTime += dt;
        vaporMat.opacity =
          0.6 * (1 - T.MathUtils.smoothstep(whistleTime, 1, 1.9));
        steam.forEach((p, i) => {
          const age = whistleTime - i * 0.095;
          p.visible = age >= 0 && whistleTime < 1.9;
          if (p.visible) {
            p.position.set(
              0.12 * Math.sin(i + age) * age,
              1.51 + age * 0.75,
              -0.02 - age * 0.53,
            );
            p.scale.setScalar(0.035 + 0.14 * age);
          }
        });
        const x = T.MathUtils.lerp(ends[berth], ends[1 - berth], u);
        const turning = elapsed < turnDuration;
        const heading = turning
          ? mooredHeading +
            departureTurn * T.MathUtils.smoothstep(elapsed, 0, turnDuration)
          : riverHeading(x) + (berth === 1 ? Math.PI : 0);
        layShip(x, heading);
        const speedFraction = 4 * t * (1 - t);
        wake.visible = speedFraction > 0.02;
        if (wake.visible) {
          wake.position.set(x, WATER_Y + 0.045, ship.position.z);
          wake.rotation.y = heading;
          wake.material.opacity = speedFraction * 0.55;
        }
        ship.rotation.z =
          0.023 * Math.sin(elapsed * 1.9) * Math.sin(Math.PI * t);
      }
      avatar.position.copy(seatPosition(seat));
      avatar.rotation.y = flying ? plane.rotation.y : ship.rotation.y;
      if (t < 1) return false;
      if (!flying) {
        mooredHeading = ship.rotation.y;
        berth = 1 - berth;
        dock.splice(0, 2, ...pierStop(ends[berth]));
      }
      return true;
    },
    camera(pos, aim, yaw, pitch, zoom, aspect) {
      if (id === "balloonride") {
        balloon.camera(pos, aim, yaw, pitch, zoom, aspect, onboardView);
        return;
      }
      if (school?.active) {
        school.camera(plane, pos, aim, aspect);
        return;
      }
      const flying = id === "plane",
        obj = flying ? plane : ship;
      const h = obj.rotation.y,
        a = h + yaw;
      if (onboardView) {
        obj.localToWorld(
          pos.set(0, flying ? 1.43 : 1.25, flying ? (weatherFlight?.active ? -.07 : .23) : 1.32),
        );
        aim.set(
          pos.x + 5 * Math.sin(a),
          pos.y + 5 * Math.sin(pitch - 0.12),
          pos.z + 5 * Math.cos(a),
        );
      } else {
        aim.copy(obj.position);
        aim.y += flying ? 0.78 : 0.9;
        const radius = zoom * (flying ? 1.58 : 1.1);
        const az = a + (flying ? -2.18 : -0.36);
        pos.set(
          aim.x + radius * Math.sin(az),
          aim.y + radius * (0.36 + Math.sin(pitch)),
          aim.z + radius * Math.cos(az),
        );
        pos.y = Math.max(pos.y, groundY(pos.x, pos.z) + 0.7);
      }
    },
  };
}
