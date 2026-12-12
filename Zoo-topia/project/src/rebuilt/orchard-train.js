import * as T from "three";
import { contactShadow } from "./orchard-garden.js";
import { orchardLine } from "./orchard-line.js";
import { orchardYard } from "./orchard-yard.js";
import { basket, carriage, locomotive } from "./orchard-locomotive.js";
import { box, finish } from "./craft.js";
import { readTrack } from "./rail-layout.js";
export { readTrack };
export function makeOrchardTrain(
  avatar,
  { backdrop, readSky, stamp, photo, hint, refresh, cutCamera, tone },
  layout = readTrack(),
) {
  const line = orchardLine(layout),
    yard = orchardYard(line, backdrop, readSky),
    scene = yard.scene;
  const cars = [locomotive(), carriage(true), carriage(false)],
    offsets = [0, 3.52, 6.65],
    wheelbases = [0.78, 0.82, 0.82];
  const joints = [0, 1].map(() =>
    box(scene, finish(0x514d45, 0.4), 0, 0.52, 0, 1, 0.075, 0.095),
  );
  const stock = [basket(false), basket(true)],
    crates = [];
  cars.forEach((c, i) => {
    const shadow = contactShadow(i ? 3.5 : 4.1, 1.9);
    shadow.position.y = -0.049;
    c.model.add(shadow);
    scene.add(c.model);
  });
  const a = new T.Vector3(),
    b = new T.Vector3(),
    anchor = new T.Vector3(),
    tip = new T.Vector3(),
    smokeShape = new T.Object3D();
  const steam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xfff4da,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    12,
  );
  steam.frustumCulled = false;
  scene.add(steam);
  const puffs = Array.from({ length: 12 }, () => ({
    origin: new T.Vector3(),
    age: 3,
  }));
  let stage = "red",
    distance = 0,
    direction = 1,
    speed = 0,
    power = 1,
    cockpit = false,
    prior,
    age = 0,
    puffIndex = 0,
    cargo = [],
    delivered = false;
  function pose() {
    cars.forEach((c, i) => {
      const m = distance - offsets[i],
        wb = wheelbases[i];
      line.at(m - wb, a);
      line.at(m + wb, b);
      c.model.position.addVectors(a, b).multiplyScalar(0.5);
      c.model.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      c.roll(m);
      c.model.updateMatrixWorld(true);
    });
    for (let i = 0; i < 2; i++) {
      a.set(i ? -1.29 : -1.75, 0.5, 0);
      cars[i].model.localToWorld(a);
      b.set(1.29, 0.5, 0);
      cars[i + 1].model.localToWorld(b);
      joints[i].position.addVectors(a, b).multiplyScalar(0.5);
      joints[i].scale.x = a.distanceTo(b);
      joints[i].rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    }
  }
  function steamAt(dt) {
    age += dt;
    if (age > Math.max(0.12, 0.55 - speed * 0.06)) {
      age = 0;
      const puff = puffs[puffIndex];
      puffIndex = (puffIndex + 1) % puffs.length;
      puff.age = 0;
      puff.origin.set(1.0, 2.32, 0);
      cars[0].model.localToWorld(puff.origin);
    }
    puffs.forEach((p, i) => {
      p.age += dt;
      const f = Math.min(1, p.age / 1.8);
      smokeShape.position.copy(p.origin);
      smokeShape.position.x += f * (0.44 + (i % 3) * 0.1);
      smokeShape.position.y += 1.65 * f;
      smokeShape.position.z += Math.sin(i) * f * 0.24;
      smokeShape.scale.setScalar(
        0.21 * Math.sin(f * Math.PI) * (0.9 + f * 1.4),
      );
      smokeShape.updateMatrix();
      steam.setMatrixAt(i, smokeShape.matrix);
    });
    steam.instanceMatrix.needsUpdate = true;
  }
  function showCargo() {
    while (crates.length) crates.pop().removeFromParent();
    cargo.forEach((kind, i) => {
      const c = stock[kind].clone();
      c.position.set(-0.74 + i * 0.74, 0.73, 0);
      cars[2].model.add(c);
      crates.push(c);
    });
  }
  function quantity(k) {
    return cargo.filter((v) => v === k).length;
  }
  function ready() {
    return quantity(0) === 2 && quantity(1) === 1;
  }
  function report() {
    hint(
      "红站要两篮苹果和一篮梨 · 已装苹果 " +
        quantity(0) +
        " 篮，梨 " +
        quantity(1) +
        " 篮",
    );
  }
  function load(k) {
    if (stage !== "orchard") return;
    if (cargo.length === 3) {
      hint("货车装满了，可以取回最后一篮");
      return;
    }
    cargo.push(k);
    showCargo();
    tone(k ? 698 : 523, 0, 0.25);
    if (ready()) hint("三篮水果齐了，可以送回红站");
    else report();
    refresh();
  }
  function undo() {
    if (stage !== "orchard" || !cargo.length) return;
    cargo.pop();
    showCargo();
    report();
    refresh();
  }
  function whistle() {
    tone(587, 0, 0.47);
    tone(880, 0.06, 0.52);
  }
  function main() {
    if (stage === "orchard" && !ready()) {
      report();
      return;
    }
    if (stage === "unload") {
      delivered = true;
      stage = "delivered";
      crates.forEach((c, i) => {
        scene.add(c);
        c.position.copy(line.points[0]);
        c.position.x += 1.1 + i * 0.7;
        c.position.z -= 1.33;
        c.position.y = 0.57;
      });
      stamp("orchardtrain");
      whistle();
      hint("红站收到水果啦！拍一张送货合影");
      refresh();
      return;
    }
    if (stage === "travel") {
      power = power ? 0 : 1;
      refresh();
      return;
    }
    if (stage === "delivered") {
      cargo = [];
      showCargo();
      delivered = false;
      stage = "red";
    }
    direction = stage === "orchard" ? -1 : 1;
    stage = "travel";
    power = 1;
    whistle();
    cutCamera();
    hint(direction > 0 ? "下一站，果园" : "三篮水果出发了，下一站红站");
    refresh();
  }
  function faster() {
    if (stage !== "travel") return;
    power = power === 2 ? 1 : 2;
    refresh();
  }
  function view() {
    cockpit = !cockpit;
    cutCamera();
    refresh();
  }
  function start() {
    stage = "red";
    distance = 0;
    speed = 0;
    direction = 1;
    power = 1;
    cockpit = false;
    delivered = false;
    cargo = [];
    showCargo();
    puffs.forEach((p) => (p.age = 3));
    prior = {
      parent: avatar.parent,
      p: avatar.position.clone(),
      q: avatar.quaternion.clone(),
      s: avatar.scale.clone(),
      visible: avatar.visible,
    };
    cars[0].model.add(avatar);
    avatar.position.set(-1.25, 0.94, 0);
    avatar.rotation.set(0, Math.PI / 2, 0);
    avatar.scale.multiplyScalar(0.52);
    avatar.userData.sit?.(true);
    pose();
    steamAt(0);
    hint(
      line.authored
        ? "开上自己搭的铁路，去果园接水果"
        : "果园示范线 · 开小火车去接水果",
    );
    refresh();
  }
  function stop() {
    if (!prior) return;
    prior.parent.add(avatar);
    avatar.position.copy(prior.p);
    avatar.quaternion.copy(prior.q);
    avatar.scale.copy(prior.s);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
  }
  function update(dt, t) {
    if (stage === "travel") {
      const remaining = direction > 0 ? line.length - distance : distance;
      const target = Math.min(power * 3.7, Math.sqrt(2 * 3.4 * remaining));
      speed += T.MathUtils.clamp(target - speed, -4.2 * dt, 2.7 * dt);
      const step = Math.min(remaining, speed * dt);
      distance += direction * step;
      if (remaining - step < 0.007) {
        distance = direction > 0 ? line.length : 0;
        stage = direction > 0 ? "orchard" : "unload";
        speed = 0;
        whistle();
        if (stage === "orchard") report();
        else hint("到红站啦，可以交付水果");
        refresh();
      }
      pose();
    }
    avatar.userData.update?.(t, 0, true);
    steamAt(dt);
    yard.update(t, cars[0].model.position);
  }
  function camera(pos, aim, aspect) {
    const front = cars[0].model;
    if (cockpit) {
      const car = direction === 1 ? front : cars[2].model;
      pos.set(
        direction === 1 ? -0.66 : -0.86,
        direction === 1 ? 2.02 : 1.88,
        direction === 1 ? 0.68 : 0.15,
      );
      car.localToWorld(pos);
      aim.set(direction === 1 ? 8.3 : -9, 1.5, direction === 1 ? 0.78 : 0.06);
      car.localToWorld(aim);
    } else {
      anchor.lerpVectors(front.position, cars[1].model.position, 0.56);
      const zoom = aspect < 0.82 ? 1.55 : 1;
      pos.copy(anchor).add(tip.set(5.3 * zoom, 4.05 * zoom, 7.55 * zoom));
      aim.copy(anchor);
      aim.y += 0.82;
    }
  }
  return {
    scene,
    start,
    stop,
    update,
    camera,
    view,
    main,
    faster,
    whistle,
    load,
    undo,
    get stage() {
      return stage;
    },
    get power() {
      return power;
    },
    get speed() {
      return speed;
    },
    get cockpit() {
      return cockpit;
    },
    get ready() {
      return ready();
    },
    get count() {
      return cargo.length;
    },
    snap() {
      photo("orchardtrain");
    },
    get label() {
      return {
        red: "开往果园",
        orchard: "送回红站",
        unload: "交付水果",
        delivered: "再跑一趟",
        travel: power ? "慢慢停车" : "继续开车",
      }[stage];
    },
    get instruction() {
      return stage === "orchard"
        ? "装两篮苹果和一篮梨"
        : stage === "travel"
          ? (power === 2 ? "快车" : power ? "慢车" : "停车") +
            " · " +
            (direction > 0 ? "开往果园" : "返回红站")
          : line.authored
            ? "我的果园铁路"
            : "果园示范线";
    },
    read() {
      return {
        stage,
        authored: line.authored,
        length: line.length,
        distance,
        speed,
        power,
        direction,
        cockpit,
        cargo: cargo.slice(),
        delivered,
        cars: cars.map((c) => ({
          at: c.model.position.toArray(),
          heading: c.model.rotation.y,
        })),
        baskets: crates.filter((c) => c.parent === cars[2].model).length,
        unloaded: crates.filter((c) => c.parent === scene).length,
      };
    },
  };
}
