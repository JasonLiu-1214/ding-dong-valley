import * as T from "three";
import { seeded } from "./sculpt.js";
import {
  makeSledHill,
  makeCocoaMug,
  trackX,
  snowY,
  runs,
  bellOffsets,
  bellStops,
  finishLine,
} from "./sled-hill.js";

const key = "zoo-topia.sled-runs.v1";
const clamp = T.MathUtils.clamp;
function loadRuns() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data))
      return [0, 1].map((i) =>
        Number.isInteger(data[i]) ? clamp(data[i], -1, 3) : -1,
      );
  } catch {}
  return [-1, -1];
}
function sledTrail(scene) {
  const max = 950,
    positions = new Float32Array(max * 12),
    idx = [];
  for (let i = 0; i < max - 1; i++)
    for (let s = 0; s < 2; s++) {
      const v = i * 4 + s * 2;
      idx.push(v, v + 4, v + 1, v + 1, v + 4, v + 5);
    }
  const geometry = new T.BufferGeometry(),
    attr = new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", attr);
  geometry.setIndex(idx);
  geometry.setDrawRange(0, 0);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x88a9bb,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  let count = 0,
    last = -1;
  return {
    reset() {
      count = 0;
      last = -1;
      geometry.setDrawRange(0, 0);
    },
    add(x, d, yaw) {
      if (d - last < 0.12 || count === max) return;
      for (let s = 0; s < 2; s++)
        for (let j = 0; j < 2; j++) {
          const rel = (s ? 1 : -1) * 0.33 + (j ? 1 : -1) * 0.032;
          const gx = x + Math.cos(yaw) * rel + Math.sin(yaw) * 0.53,
            gd = d + Math.sin(yaw) * rel - Math.cos(yaw) * 0.53;
          attr.setXYZ(count * 4 + s * 2 + j, gx, snowY(gx, gd) + 0.043, -gd);
        }
      attr.addUpdateRange(count * 12, 12);
      attr.needsUpdate = true;
      count++;
      last = d;
      geometry.setDrawRange(0, Math.max(0, count - 1) * 12);
    },
  };
}
function powder(scene) {
  const rng = seeded(5136),
    a = [],
    g = new T.BufferGeometry();
  for (let i = 0; i < 290; i++)
    a.push((rng() - 0.5) * 28, rng() * 13, (rng() - 0.5) * 28);
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      clock: { value: 0 },
      center: { value: new T.Vector3() },
      pixels: { value: 1 },
    },
    vertexShader: `uniform float clock;uniform vec3 center;uniform float pixels;varying float alpha;void main(){vec3 p=position;
    p.x+=.38*sin(p.y+clock*.49)+clock*.16;p.y-=clock*(.39+.13*fract(p.x*.9));p.z+=clock*.1;
    p=mod(p-center+vec3(14.,2.,14.),vec3(28.,13.,28.))+center-vec3(14.,2.,14.);
    vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(pixels*16./max(2.,-mv.z),1.,pixels*3.2);
    alpha=.62*smoothstep(1.0,3.2,-mv.z)*(1.-smoothstep(8.,14.,length(p.xz-center.xz)));}`,
    fragmentShader: `varying float alpha;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.98,.985,1.,alpha*(1.-smoothstep(.21,.5,r)));}`,
  });
  const cloud = new T.Points(g, mat);
  cloud.frustumCulled = false;
  scene.add(cloud);
  return (t, pos) => {
    mat.uniforms.clock.value = t;
    mat.uniforms.center.value.copy(pos);
    mat.uniforms.pixels.value = Math.min(devicePixelRatio, 2);
  };
}
export function makeSnowSled(avatar, { hint, refresh, tone, photo, stamp }) {
  const { scene, sled, chimes, shadow } = makeSledHill(),
    trail = sledTrail(scene),
    snowfall = powder(scene);
  const { mug, grips } = makeCocoaMug();
  const handles = [1, -1].map((sign) => {
    const grip = new T.Object3D();
    grip.position.set(sign * 0.18, 0.67, -0.32);
    sled.add(grip);
    return grip;
  });
  const dismount = new T.Vector3();
  let sipTime = 0,
    sips = 0;
  let stage = "ready",
    route = 0,
    d = 0,
    offset = 0,
    wanted = 0,
    speed = 0,
    braking = false,
    assisted = false,
    bells = [],
    cursor = 0,
    swung = [0, 0, 0],
    saved = [-1, -1],
    prior = null;
  function pose() {
    const x = trackX(d, route) + offset,
      y = snowY(x, d),
      tangent = (trackX(d + 0.08, route) - trackX(d - 0.08, route)) / 0.16;
    const yaw = -Math.atan(tangent);
    const slope =
      (snowY(x + tangent * 0.08, d + 0.08) -
        snowY(x - tangent * 0.08, d - 0.08)) /
      0.16;
    sled.position.set(x, y + 0.03, -d);
    sled.rotation.set(Math.atan(slope), yaw, 0.042 * (offset - wanted), "YXZ");
    shadow.position.set(x, y + 0.042, -d);
    shadow.rotation.set(-Math.PI / 2 + Math.atan(slope), 0, -yaw, "YXZ");
    if (stage === "sliding") trail.add(x, d, yaw);
  }
  function reset() {
    sled.add(avatar);
    avatar.userData.sit?.(true);
    avatar.visible = true;
    avatar.position.set(0, 0.37, 0.12);
    avatar.rotation.set(0, Math.PI, 0);
    avatar.userData.grip?.(handles);
    mug.removeFromParent();
    sipTime = 0;
    sips = 0;
    stage = "ready";
    d = 0;
    speed = 0;
    offset = wanted = 0;
    braking = false;
    cursor = 0;
    bells = [];
    swung = [0, 0, 0];
    for (const group of chimes) for (const bell of group) bell.rotation.z = 0;
    trail.reset();
    pose();
    hint(runs[route] + " · 从山顶滑到可可小屋");
    refresh();
  }
  function start() {
    prior = {
      parent: avatar.parent,
      position: avatar.position.clone(),
      rotation: avatar.quaternion.clone(),
      visible: avatar.visible,
    };
    saved = loadRuns();
    route = saved[0] >= 0 && saved[1] < 0 ? 1 : 0;
    assisted = false;
    reset();
  }
  function stop() {
    if (!prior) return;
    mug.removeFromParent();
    avatar.userData.grip?.(null);
    prior.parent.add(avatar);
    avatar.position.copy(prior.position);
    avatar.quaternion.copy(prior.rotation);
    avatar.visible = prior.visible;
    avatar.userData.sit?.(false);
    prior = null;
  }
  function choose(i) {
    if (stage !== "ready") return;
    route = i;
    pose();
    hint(runs[i] + " · 从山顶滑到可可小屋");
    refresh();
  }
  function main() {
    if (stage === "arrived") {
      route = 1 - route;
      reset();
      return;
    }
    if (stage === "ready") {
      stage = "sliding";
      speed = 1.2;
      tone(658, 0, 0.27);
      hint("出发啦 · 滑过小铃铛");
      refresh();
      return;
    }
    braking = !braking;
    hint(braking ? "慢慢滑" : "迎风滑行");
    refresh();
  }
  function assist() {
    if (stage === "arrived") return;
    assisted = !assisted;
    hint(assisted ? "雪橇会带你滑过铃铛" : "自己掌舵");
    refresh();
  }
  function steer(amount) {
    if (stage !== "sliding" || !amount) return;
    if (assisted) {
      assisted = false;
      refresh();
    }
    wanted = clamp(wanted + amount, -1.38, 1.38);
  }
  function arrive() {
    stage = "arrived";
    speed = 0;
    saved = loadRuns();
    saved[route] = Math.max(saved[route], bells.length);
    let stored = true;
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      stored = false;
    }
    if (saved.every((v) => v >= 0)) stamp("snowsled");
    avatar.getWorldPosition(dismount);
    scene.add(avatar);
    const px = sled.position.x + 0.73,
      pd = d - 0.48;
    avatar.position.set(px, snowY(px, pd), -pd);
    avatar.rotation.set(0, -0.45, 0);
    avatar.userData.sit?.(false);
    avatar.userData.stepAcross?.(dismount);
    avatar.add(mug);
    mug.position.set(0, 0.49, 0.23);
    mug.rotation.set(0, 0, 0);
    avatar.userData.grip?.(grips);
    tone(784, 0, 0.44);
    tone(988, 0.13, 0.34);
    tone(1175, 0.27, 0.38);
    hint(
      "到可可小屋啦 · 奏响 " +
        bells.length +
        " 个铃铛" +
        (stored ? "" : " · 本次未能存档"),
    );
    refresh();
  }
  function update(dt, t, input) {
    snowfall(t, sled.position);
    if (stage === "arrived") {
      sipTime = Math.max(0, sipTime - dt);
      const lift = Math.sin(Math.PI * (1 - sipTime / 1.9)) ** 2;
      mug.position.set(0, 0.49 + 0.19 * lift, 0.23 + 0.034 * lift);
      mug.rotation.x = -0.48 * lift;
    }
    avatar.userData.update?.(t, 0, stage !== "arrived");
    if (stage !== "sliding") return;
    steer((input?.x || 0) * dt * 2.5);
    if (assisted) {
      const next = bellStops[cursor];
      wanted = next !== undefined && d > next - 10 ? bellOffsets[cursor] : 0;
    }
    offset = T.MathUtils.damp(offset, wanted, 5.2, dt);
    const approaching = finishLine - d,
      slow = braking || (input?.y || 0) < -0.15;
    const cruise = slow ? 1.75 : (input?.y || 0) > 0.15 ? 5.9 : 4.35;
    speed = T.MathUtils.damp(
      speed,
      Math.min(cruise, 1.65 + approaching * 0.62),
      2.1,
      dt,
    );
    d = Math.min(finishLine, d + speed * dt);
    pose();
    if (cursor < bellStops.length && d >= bellStops[cursor]) {
      if (Math.abs(offset - bellOffsets[cursor]) < 0.82) {
        bells.push(cursor);
        swung[cursor] = t;
        tone([523, 659, 784][cursor], 0, 0.55);
        tone([1046, 1318, 1568][cursor], 0.05, 0.18);
        hint("叮 · " + bells.length + " 个铃铛");
      }
      cursor++;
    }
    for (let i = 0; i < 3; i++) {
      const age = t - swung[i];
      if (swung[i])
        chimes[route][i].rotation.z =
          0.61 * Math.sin(age * 13) * Math.exp(-age * 2.9);
    }
    if (d === finishLine) arrive();
  }
  function camera(pos, aim, aspect) {
    const wide = Math.max(1, 0.8 / aspect),
      p = sled.position;
    if (stage === "arrived") {
      pos.set(p.x - 1.4 * wide, p.y + 1.95 * wide, p.z + 4.5 * wide);
      aim.set(p.x + 1.05, p.y + 1.13, p.z - 1.05);
      return;
    }
    const behind = stage === "ready" ? 3.15 : 3.05;
    const side = stage === "ready" ? 1.11 : 0.15;
    const heading = -sled.rotation.y,
      dx = Math.sin(heading),
      dz = -Math.cos(heading);
    pos.set(
      p.x - dx * behind * wide + side,
      p.y + 1.68 * wide,
      p.z - dz * behind * wide,
    );
    aim.set(p.x + dx * 2.2, p.y + 0.61, p.z + dz * 2.2);
  }
  return {
    scene,
    names: runs,
    sip() {
      if (stage !== "arrived" || sipTime > 0) return;
      sipTime = 1.9;
      sips++;
      hint("暖暖的可可");
      tone(494, 0, 0.16);
    },
    start,
    stop,
    main,
    assist,
    choose,
    update,
    camera,
    pan: (dx) => steer((dx * 4.1) / innerWidth),
    snap: () => {
      if (stage === "arrived") photo("snowsled");
    },
    key: (k) => {
      if (k === "e" || k === " ") main();
    },
    get stage() {
      return stage;
    },
    get route() {
      return route;
    },
    get speed(){return speed;},
    get braking() {
      return braking;
    },
    get assisted() {
      return assisted;
    },
    read: () => ({
      stage,
      route,
      d,
      speed,
      offset,
      wanted,
      bells: [...bells],
      saved: [...saved],
      sips,
      assisted,
      braking,
      position: sled.position.toArray(),
    }),
  };
}
