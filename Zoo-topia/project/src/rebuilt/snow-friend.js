import * as T from "three";
import { bake, finish, oval, lathe, wire, v } from "./craft.js";
import { groundY, snowField as field } from "./garden-terrain.js";

const colors = [0xb9504c, 0x36746d, 0x6a79a4],
  storageKey = "zoo-topia.snow-friend.v1";
export const snowStop = [field[0] - 1.3, field[1] + 1.1];
const snow = finish(0xe8f3f4, 0, 0.98),
  coal = finish(0x413e42, 0, 0.81),
  twig = finish(0x896248);
function savedFriend() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && [0, 1].includes(data.hat) && [0, 1, 2].includes(data.scarf))
      return data;
  } catch {}
  return null;
}
function clothes() {
  const group = new T.Group();
  for (const x of [-0.14, 0.14])
    oval(group, coal, x, 1.56, 0.33, 0.05, 0.055, 0.031);
  const nose = lathe(
    group,
    0xe39242,
    0,
    1.47,
    0.35,
    [
      [0.064, 0],
      [0.075, 0.04],
      [0.035, 0.19],
      [0.004, 0.25],
    ],
    13,
  );
  nose.rotation.x = Math.PI * 0.5;
  for (let i = -2; i <= 2; i++)
    oval(
      group,
      coal,
      i * 0.052,
      1.359 + Math.abs(i) * 0.014,
      0.355 - Math.abs(i) * 0.013,
      0.017,
      0.019,
      0.013,
    );
  for (let i = 0; i < 2; i++)
    oval(
      group,
      coal,
      0,
      0.62 + i * 0.18,
      0.515 - i * 0.028,
      0.041,
      0.047,
      0.025,
    );
  for (const s of [-1, 1]) {
    wire(
      group,
      twig,
      [
        [s * 0.4, 0.81, 0.01],
        [s * 0.62, 0.98, 0],
        [s * 0.82, 1.07, 0.044],
      ],
      0.031,
    );
    wire(
      group,
      twig,
      [
        [s * 0.62, 0.98, 0],
        [s * 0.7, 1.15, -0.05],
      ],
      0.021,
    );
  }
  const face = bake(group),
    scarf = new T.Group(),
    mat = new T.MeshStandardMaterial({ color: colors[0], roughness: 0.98 });
  lathe(
    scarf,
    mat,
    0,
    1.18,
    0,
    [
      [0.325, 0],
      [0.365, 0.023],
      [0.36, 0.1],
      [0.318, 0.125],
    ],
    28,
  );
  const flap = oval(scarf, mat, 0.19, 1.04, 0.33, 0.075, 0.202, 0.035);
  flap.rotation.z = 0.18;
  for (const y of [0.91, 0.96])
    oval(scarf, 0xf6dfab, 0.21, y, 0.356, 0.064, 0.009, 0.019);
  const earCap = new T.Group(),
    topHat = new T.Group();
  oval(earCap, 0xb96c64, 0, 1.79, 0, 0.307, 0.185, 0.29);
  for (const s of [-1, 1]) {
    oval(earCap, snow, s * 0.128, 2.0, 0, 0.085, 0.235, 0.082).rotation.z =
      -s * 0.18;
    oval(
      earCap,
      0xe9c5b8,
      s * 0.128,
      2.02,
      0.071,
      0.036,
      0.15,
      0.018,
    ).rotation.z = -s * 0.18;
  }
  lathe(
    topHat,
    0x496576,
    0,
    1.73,
    0,
    [
      [0.37, 0],
      [0.38, 0.045],
      [0.235, 0.053],
      [0.218, 0.34],
      [0.001, 0.34],
    ],
    30,
  );
  lathe(
    topHat,
    0xd8b376,
    0,
    1.81,
    0,
    [
      [0.235, 0],
      [0.232, 0.068],
    ],
    30,
  );
  const caps = [bake(earCap), bake(topHat)];
  face.add(bake(scarf), ...caps);
  return {
    face,
    style(hat, scarfId) {
      caps.forEach((c, i) => (c.visible = i === hat));
      mat.color.setHex(colors[scarfId]);
    },
  };
}

export function makeSnowFriend(parent, { progress, decorate }) {
  const root = new T.Group();
  parent.add(root);
  root.position.set(field[0], groundY(...field), field[1]);
  root.rotation.y = -1.28;
  // A shallow snow patch stays under the handmade figure in every season.
  const yard = new T.Group();
  oval(yard, snow, 0, 0.014, 0, 2.04, 0.115, 1.32);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    oval(
      yard,
      i % 3 ? 0xc5cebc : 0xb49d83,
      Math.cos(a) * 1.97,
      0.045,
      Math.sin(a) * 1.23,
      0.15,
      0.08,
      0.12,
    );
  }
  root.add(bake(yard));
  const body = oval(root, snow, 0, 0.58, 0, 0.55, 0.55, 0.55);
  const head = oval(root, snow, 0, 1.44, 0, 0.39, 0.39, 0.39);
  const details = clothes();
  root.add(details.face);
  const ball = oval(root, snow, 0, 0.2, 0.06, 0.19, 0.19, 0.19);
  const knob = oval(ball, 0xc7dce1, 0.28, 0.48, 0.73, 0.14, 0.08, 0.12);
  knob.rotation.z = 0.3;
  const tracks = new T.InstancedMesh(
    new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xb9ced4,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
    28,
  );
  tracks.frustumCulled = false;
  tracks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(tracks);
  const dummy = new T.Object3D(),
    point = v(),
    plane = new T.Plane(v(0, 1, 0), -root.position.y - 0.14);
  let stage,
    assembling = 0,
    distance = 0,
    saved = savedFriend(),
    hat = 0,
    scarf = 0,
    trail = 0,
    trailDist = 0,
    lastBucket = -1;
  let tx = 0,
    tz = 0,
    assistSide = 1;
  function display(data) {
    body.visible = head.visible = details.face.visible = !!data;
    if (data) details.style(data.hat, data.scarf);
    ball.visible = false;
    tracks.visible = false;
  }
  function rolling(part) {
    stage = part;
    distance = trailDist = 0;
    assembling = 0;
    lastBucket = -1;
    body.visible = part === "head";
    head.visible = details.face.visible = false;
    ball.visible = tracks.visible = true;
    trail = 0;
    tracks.count = 0;
    tx = part === "head" ? 1.3 : -1.18;
    tz = 0.29;
    assistSide = tx < 0 ? 1 : -1;
    ball.position.set(tx, 0.28, tz);
    ball.scale.setScalar(0.17);
    progress(stage, 0);
  }
  function style() {
    details.style(hat, scarf);
  }
  function start() {
    hat = saved?.hat ?? 0;
    scarf = saved?.scarf ?? 0;
    rolling("body");
  }
  function update(dt, keys) {
    if (stage !== "body" && stage !== "head") return;
    const base = stage === "body",
      size = base ? 0.55 : 0.39;
    if (assembling > 0) {
      assembling = Math.min(1, assembling + dt * 2.4);
      const ease = 1 - Math.pow(1 - assembling, 3);
      ball.position.set(
        tx * (1 - ease),
        T.MathUtils.lerp(size + 0.1, base ? 0.6 : 1.44, ease) +
          0.3 * Math.sin(ease * Math.PI),
        tz * (1 - ease),
      );
      if (assembling === 1) {
        if (base) rolling("head");
        else {
          stage = "dress";
          display({ hat, scarf });
          decorate();
        }
      }
      return;
    }
    tx = T.MathUtils.clamp(tx + keys.x * dt * 2.4, -1.6, 1.6);
    tz = T.MathUtils.clamp(tz - keys.y * dt * 1.85, -0.91, 0.91);
    const dx = tx - ball.position.x,
      dz = tz - ball.position.z,
      delta = Math.hypot(dx, dz);
    const step = Math.min(delta, dt * 2.8);
    if (step < 0.0001) return;
    const x = (dx / delta) * step,
      z = (dz / delta) * step;
    ball.position.x += x;
    ball.position.z += z;
    distance += step;
    trailDist += step;
    const f = Math.min(1, distance / (base ? 5.6 : 3.9));
    const radius = T.MathUtils.lerp(0.17, size, f);
    ball.scale.setScalar(radius);
    ball.position.y = radius + 0.105;
    ball.rotation.z -= x / radius;
    ball.rotation.x += z / radius;
    if (trailDist > 0.14) {
      dummy.position.set(ball.position.x, 0.128, ball.position.z);
      dummy.scale.set(radius * 0.5, 1, radius * 0.65);
      dummy.updateMatrix();
      tracks.setMatrixAt(trail % 28, dummy.matrix);
      trail++;
      tracks.count = Math.min(28, trail);
      tracks.instanceMatrix.needsUpdate = true;
      trailDist = 0;
    }
    const bucket = Math.floor(f * 10) * 10;
    if (bucket !== lastBucket) {
      lastBucket = bucket;
      progress(stage, bucket);
    }
    if (f >= 1) {
      tx = ball.position.x;
      tz = ball.position.z;
      assembling = 0.001;
    }
  }
  display(saved);
  return {
    start,
    update,
    get stage() {
      return stage;
    },
    stop() {
      stage = null;
      display(saved);
    },
    aim(ray) {
      if (!assembling && ray.intersectPlane(plane, point)) {
        root.worldToLocal(point);
        tx = T.MathUtils.clamp(point.x, -1.6, 1.6);
        tz = T.MathUtils.clamp(point.z, -0.91, 0.91);
      }
    },
    assist() {
      if (!assembling) {
        tx = assistSide * 1.55;
        tz = assistSide * 0.48;
        assistSide *= -1;
      }
    },
    changeHat() {
      hat = 1 - hat;
      style();
      return hat === 0 ? "兔耳帽" : "小礼帽";
    },
    changeScarf() {
      scarf = (scarf + 1) % colors.length;
      style();
      return ["莓红围巾", "松绿围巾", "雾蓝围巾"][scarf];
    },
    save() {
      if (stage !== "dress") return false;
      const next = { hat, scarf };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        return false;
      }
      saved = next;
      stage = "done";
      display(saved);
      return true;
    },
    camera(pos, aim, aspect) {
      const dressed = stage === "dress" || stage === "done";
      const distance = dressed
        ? Math.max(3.75, 2.6 / aspect)
        : Math.max(4.6, 4.5 / aspect);
      const y = stage === "body" ? 0.49 : 0.99;
      root.localToWorld(aim.set(0, y, 0));
      root.localToWorld(pos.set(0, y + distance * 0.43, distance));
    },
    read() {
      return { stage, distance, hat, scarf, saved: !!saved };
    },
  };
}
