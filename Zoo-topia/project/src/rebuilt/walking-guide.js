import { makeWalkPath } from "./walk-path.js";
import * as T from "three";
import { groundY, roadMargin, blockPlant } from "./garden-terrain.js";
import { bake, finish, lathe, oval, piece } from "./craft.js";

function markers(parent) {
  const group = new T.Group();
  group.visible = false;
  parent.add(group);
  const flag = new T.Group(),
    shaft = finish(0xbb9050, 0.22, 0.45);
  lathe(
    flag,
    shaft,
    0,
    0.04,
    0,
    [
      [0.021, 0],
      [0.021, 0.82],
    ],
    10,
  );
  const fan = new T.Group();
  for (const [i, c] of [0xe1a05a, 0x55948d, 0xd97c70, 0xe0ba73].entries()) {
    const shape = new T.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.29, 0.03);
    shape.quadraticCurveTo(0.31, 0.24, 0.16, 0.28);
    shape.lineTo(0.005, 0.035);
    const mat = finish(c).clone();
    mat.side = T.DoubleSide;
    piece(fan, new T.ShapeGeometry(shape), mat).rotation.z = (i * Math.PI) / 2;
  }
  oval(fan, 0xf6d89d, 0, 0, 0.024, 0.048, 0.048, 0.035);
  const head = bake(fan);
  head.position.y = 0.87;
  flag.add(head);
  group.add(flag);
  const arrow = new T.Shape();
  arrow.moveTo(0, 0.22);
  arrow.lineTo(0.15, -0.08);
  arrow.lineTo(0.063, -0.043);
  arrow.lineTo(0.063, -0.2);
  arrow.lineTo(-0.063, -0.2);
  arrow.lineTo(-0.063, -0.043);
  arrow.lineTo(-0.15, -0.08);
  arrow.closePath();
  const geometry = new T.ShapeGeometry(arrow);
  geometry.rotateX(Math.PI / 2);
  const mat = new T.MeshBasicMaterial({
    color: 0xfbd988,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const trail = new T.InstancedMesh(geometry, mat, 10);
  trail.frustumCulled = false;
  trail.count = 0;
  group.add(trail);
  const pose = new T.Object3D();
  function draw(path, index) {
    let n = 0;
    for (let i = index; i < path.length && n < 10; i++) {
      const a = path[i],
        b = path[Math.min(i + 1, path.length - 1)],
        d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < 0.1) continue;
      pose.position.set(a.x, groundY(a.x, a.z) + 0.145, a.z);
      pose.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      pose.updateMatrix();
      trail.setMatrixAt(n++, pose.matrix);
    }
    trail.count = n;
    trail.instanceMatrix.needsUpdate = true;
  }
  return { group, flag, head, draw };
}
export function makeWalkingGuide(parent, canWalk, arrived) {
  const makeFinder = (extraCost = () => 0) => makeWalkPath({
      minX: -37,
      minZ: -38,
      step: 0.75,
      width: 110,
      height: 97,
      canWalk,
      heightAt: groundY,
      costAt(x, z) {
        const margin = roadMargin(x, z);
        return (
          1 +
          Math.min(1.65, Math.max(0, margin + 0.16) * 1.12) +
          (blockPlant(x, z) && margin > 0.14 ? 1.25 : 0) +
          extraCost(x, z)
        );
      },
    });
  const defaultFinder = makeFinder(),
    customFinders = new WeakMap(),
    bar = document.querySelector("#walk-guide");
  let find = defaultFinder;
  const title = bar.querySelector(".guide-target"),
    follow = bar.querySelector("[data-guide-follow]");
  let m = null,
    goal = null,
    owner = null,
    path = [],
    index = 0,
    auto = false,
    traveled = 0,
    lastLabel = "",
    replanAfter = 0,
    stalled = 0,
    lastX = 0,
    lastZ = 0;
  function button() {
    follow.textContent = auto ? "自己走" : "跟着走";
    follow.setAttribute("aria-pressed", String(auto));
  }
  function stop() {
    goal = null;
    owner = null;
    auto = false;
    path = [];
    bar.hidden = true;
    if (m) m.group.visible = false;
  }
  function install(points, player) {
    path = points;
    index = 0;
    stalled = 0;
    lastX = player.x;
    lastZ = player.z;
    while (
      index < path.length - 1 &&
      Math.hypot(player.x - path[index].x, player.z - path[index].z) < 0.25
    )
      index++;
    m.draw(path, index);
    const p = path[Math.min(index + 2, path.length - 1)];
    m.flag.position.set(p.x, groundY(p.x, p.z) + 0.14, p.z);
  }
  function start(place, player, routeId = null, followRoute = false) {
    stop();
    if (place.walkCost && !customFinders.has(place))
      customFinders.set(place, makeFinder(place.walkCost));
    find = customFinders.get(place) || defaultFinder;
    const points = find(player.x, player.z, ...place.p);
    if (!points) return false;
    m ??= markers(parent);
    goal = place;
    owner = routeId;
    traveled = 0;
    replanAfter = 0;
    auto = followRoute;
    lastLabel = "";
    m.group.visible = true;
    bar.hidden = false;
    button();
    install(points, player);
    return true;
  }
  function manual() {
    if (auto) {
      auto = false;
      stalled = 0;
      button();
    }
  }
  follow.onclick = () => {
    if (!goal) return;
    auto = !auto;
    stalled = 0;
    button();
  };
  function tick(player, dt, bearing) {
    if (!goal) return null;
    const dMove = Math.hypot(player.x - lastX, player.z - lastZ);
    traveled += dMove;
    lastX = player.x;
    lastZ = player.z;
    replanAfter -= dt;
    const next = path[index];
    const distance = Math.hypot(player.x - next.x, player.z - next.z);
    if (auto && dMove < 0.005) stalled += dt;
    else stalled = 0;
    if (distance < 0.22) {
      if (index === path.length - 1) {
        const place = goal;
        stop();
        arrived(place);
        return null;
      }
      index++;
      m.draw(path, index);
    } else if ((distance > 2.8 || stalled > 0.8) && replanAfter <= 0) {
      const points = find(player.x, player.z, ...goal.p);
      replanAfter = 1.3;
      if (points) install(points, player);
      else manual();
    }
    const dest = path[index],
      marker = path[Math.min(index + 2, path.length - 1)];
    if (
      Math.hypot(m.flag.position.x - marker.x, m.flag.position.z - marker.z) >
      0.03
    ) {
      m.flag.position.x = T.MathUtils.damp(m.flag.position.x, marker.x, 8, dt);
      m.flag.position.z = T.MathUtils.damp(m.flag.position.z, marker.z, 8, dt);
      m.flag.position.y = groundY(m.flag.position.x, m.flag.position.z) + 0.14;
    }
    m.flag.rotation.y = bearing;
    m.head.rotation.z -= dt * 1.8;
    // Display the path length, including detours over bridges.
    const rest = path[index]._remaining;
    if (rest === undefined) {
      let r = 0;
      for (let i = path.length - 1; i >= 0; i--) {
        if (i < path.length - 1)
          r += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z);
        path[i]._remaining = r;
      }
    }
    const label =
      goal.name +
      " · " +
      Math.max(
        1,
        Math.ceil(
          Math.hypot(player.x - dest.x, player.z - dest.z) + dest._remaining,
        ),
      ) +
      " 米";
    if (label !== lastLabel) {
      title.textContent = label;
      lastLabel = label;
    }
    return auto ? dest : null;
  }
  return {
    start,
    stop,
    manual,
    tick,
    stopRoute(id) { if (id && owner === id) stop(); },
    get target(){return goal?.id;},
    read: () =>
      goal
        ? {
            id: goal.id,
            name: goal.name,
            following: auto,
            index,
            points: path.length,
            traveled,
          }
        : null,
  };
}
