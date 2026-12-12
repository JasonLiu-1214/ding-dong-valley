import * as T from "three";
import {
  cableHeight,
  carFloor,
  lineLength,
  lineHeading,
  laneSpacing,
  worldOnLine,
  cableStops,
} from "./cable-route.js";
import { groundY } from "./garden-terrain.js";
import { makeTramCabin } from "./tram-cabin.js";
const moods = [
  { key: "dawn", name: "清晨雾海", photo: "tramdawn" },
  { key: "autumn", name: "秋日枫林", photo: "tramfall" },
  { key: "snow", name: "冬日飘雪", photo: "tramsnow" },
];
const tripTime = 24,
  doorsTime = 0.82;
export function makeSeasonTram(
  route,
  avatar,
  { hint, refresh, cutCamera, tone, stamp, photo, readSky, scopeSky },
) {
  const cars = [makeTramCabin(1), makeTramCabin(-1)],
    foot = new T.Vector3(),
    view = new T.Vector3();
  for (const [i, car] of cars.entries()) {
    car.root.name = i ? "青叶缆车" : "枫糖缆车";
    route.add(car.root);
  }
  let u = 0,
    from = 0,
    elapsed = 0,
    door = 1,
    stage = "platform",
    windowView = false,
    savedSky = null,
    chosenSky = null,
    previousPhoto = "",
    active = false,
    trips = 0;
  // Keep a separate orientation for each lens so switching back restores its framing.
  const exterior = { yaw: 0, pitch: 0 };
  const interior = { yaw: 0, pitch: 0 };
  function pan(dx, dy) {
    const lens = windowView ? interior : exterior;
    const angle = lens.yaw + dx * (windowView ? 0.006 : -0.006);
    lens.yaw = Math.atan2(Math.sin(angle), Math.cos(angle));
    lens.pitch = T.MathUtils.clamp(lens.pitch + dy * 0.005,
      windowView ? -1.05 : -0.48, windowView ? 1.10 : 1.12);
  }
  const destination = () => (from ? "溪畔站" : "枫岭站");
  function pose() {
    const snow = readSky() === "snow";
    for (let i = 0; i < 2; i++) {
      const car = cars[i],
        f = i ? 1 - u : u,
        side = i ? -1 : 1;
      const a = Math.max(0, f - 0.001),
        b = Math.min(1, f + 0.001),
        slope = (cableHeight(b) - cableHeight(a)) / ((b - a) * lineLength);
      car.root.position.set(side * laneSpacing, carFloor(f), lineLength * f);
      car.update(door, slope, (f * lineLength) / 0.098);
      car.cap.visible = snow;
    }
    if (active) {
      worldOnLine(
        avatar.position,
        laneSpacing + 0.12,
        carFloor(u) + 0.38,
        u * lineLength - 0.64,
      );
      avatar.rotation.set(0, lineHeading + Math.PI * 0.22, 0);
      avatar.visible = !windowView;
    }
  }
  function start(summit = false) {
    active = true;
    from = u = summit ? 1 : 0;
    trips = 0;
    elapsed = 0;
    stage = "platform";
    windowView = false;
    exterior.yaw = exterior.pitch = interior.yaw = interior.pitch = 0;
    door = 1;
    chosenSky = savedSky = null;
    previousPhoto = "";
    avatar.userData.sit?.(true);
    pose();
    hint("车门开好了，挑一种天色出发");
    cutCamera();
    refresh();
  }
  function stop() {
    if (!active) return;
    active = false;
    avatar.visible = true;
    avatar.userData.sit?.(false);
    const nearest = u < 0.5 ? 0 : 1,
      [x, z] = cableStops[nearest];
    avatar.position.set(x, groundY(x, z), z);
    u = nearest;
    door = 1;
    pose();
    if (chosenSky && readSky() === chosenSky && savedSky != null)
      scopeSky(savedSky);
    chosenSky = savedSky = null;
  }
  function mood(i) {
    const m = moods[i];
    if (!m) return;
    const old = scopeSky(m.key);
    if (!chosenSky || old !== chosenSky) savedSky = old;
    chosenSky = m.key;
    hint(m.name + " · 从缆车看乐园");
    pose();
    refresh();
  }
  function main() {
    if (stage === "platform") {
      stage = "closing";
      hint("关好车门，前往" + destination());
      tone?.(622, 0, 0.15);
      tone?.(830, 0.18, 0.22);
    } else if (stage === "travel") {
      stage = "paused";
      hint("缆车停稳啦，看看车窗外");
    } else if (stage === "paused") {
      stage = "travel";
      hint("继续前往" + destination());
    }
    refresh();
  }
  function flip() {
    windowView = !windowView;
    avatar.visible = !windowView;
    cutCamera();
    refresh();
  }
  function availablePhoto() {
    return (stage === "travel" || stage === "paused") && u > 0.12 && u < 0.9;
  }
  function snap() {
    const m = moods.find((m) => m.key === readSky());
    if (!availablePhoto()) {
      hint("等缆车离开站台，再拍空中风景");
      return;
    }
    previousPhoto = m?.photo ?? "tramscenery";
    photo(previousPhoto);
  }
  function update(dt) {
    if (stage === "closing") {
      door = Math.max(0, door - dt / doorsTime);
      if (door === 0) {
        stage = "travel";
        elapsed = 0;
        hint("前往" + destination());
        refresh();
      }
    } else if (stage === "travel") {
      const was = availablePhoto();
      elapsed = Math.min(tripTime, elapsed + dt);
      const f = (1 - Math.cos((Math.PI * elapsed) / tripTime)) * 0.5;
      u = from ? 1 - f : f;
      if (elapsed === tripTime) {
        u = 1 - from;
        stage = "opening";
        hint("到" + destination() + "啦");
        tone?.(698, 0, 0.22);
        refresh();
      } else if (was !== availablePhoto()) refresh();
    } else if (stage === "opening") {
      door = Math.min(1, door + dt / doorsTime);
      if (door === 1) {
        from = u;
        trips++;
        stage = "platform";
        stamp("cablecar");
        hint("站台到了，可以下车，也可以坐回去");
        refresh();
      }
    }
    pose();
  }
  function camera(pos, aim, aspect) {
    const h = carFloor(u),
      z = u * lineLength,
      w = Math.max(1, Math.min(2.2, 1.04 / aspect));
    if (windowView) {
      const x = laneSpacing + 0.12, y = h + 1.32, eyeZ = z - 0.56;
      const azimuth = Math.atan2(12.88, 1.30) + interior.yaw;
      const elevation = -0.141 + interior.pitch;
      const reach = 13 * Math.cos(elevation);
      worldOnLine(pos, x, y, eyeZ);
      worldOnLine(aim, x + reach * Math.sin(azimuth), y + 13 * Math.sin(elevation),
        eyeZ + reach * Math.cos(azimuth));
    } else {
      const horizontal = Math.hypot(3.3, 6) * w;
      const rise = 1.11 + 0.64 * (w - 1);
      const azimuth = Math.atan2(3.3, 6) + exterior.yaw;
      const elevation = Math.atan2(rise, horizontal) + exterior.pitch;
      const radius = Math.hypot(horizontal, rise);
      const reach = radius * Math.cos(elevation);
      worldOnLine(pos, laneSpacing + reach * Math.sin(azimuth),
        h + 1.46 + radius * Math.sin(elevation), z + reach * Math.cos(azimuth));
      pos.y = Math.max(pos.y, groundY(pos.x, pos.z) + 1.5);
      worldOnLine(aim, laneSpacing, h + 1.46, z);
    }
  }
  return {
    start,
    stop,
    main,
    flip,
    pan,
    snap,
    mood,
    moods,
    update,
    camera,
    get windowView() {
      return windowView;
    },
    get stage() {
      return stage;
    },
    get photoReady() {
      return availablePhoto();
    },
    get previousPhoto() {
      return previousPhoto;
    },
    get action() {
      return stage === "platform"
        ? "发车去" + destination()
        : stage === "travel"
          ? "停下看风景"
          : stage === "paused"
            ? "继续行驶"
            : stage === "closing"
              ? "正在关门"
              : "正在开门";
    },
    get seat() {
      worldOnLine(foot, laneSpacing, carFloor(u), u * lineLength);
      return foot;
    },
    read() {
      return {
        stage,
        u,
        from,
        door,
        windowView,
        trips,
        sky: readSky(),
        seat: this.seat.toArray(),
        counter: worldOnLine(
          view,
          -laneSpacing,
          carFloor(1 - u),
          (1 - u) * lineLength,
        ).toArray(),
        photoReady: availablePhoto(),
      };
    },
  };
}
