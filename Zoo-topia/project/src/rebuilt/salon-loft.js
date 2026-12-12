import {
  T, TAU, part, block, oval, band, stick, paint, glazing, palette as P,
} from "./landmark-craft.js";
import { walkSurface } from "./walk-surfaces.js";
import { hangingRooms, hangingX, loft, loftDoor, landingHeight as y } from "./salon-navigation.js";

const honey = paint("#b88358", "sitting-plaster", 2);
const celadon = paint("#6f9f91");
const cream = paint("#f4ddad");
const blue = paint("#8599b9");
const rose = paint("#bd788e");
const wallHeight = 2.92;
const mid = ([a, b]) => (a + b) / 2;

function floor(root, x, z) {
  walkSurface(root, block(root, honey, mid(x), y - .1, mid(z), x[1] - x[0], .2, z[1] - z[0]));
  for (let px = x[0] + .32; px < x[1] - .05; px += .32)
    block(root, P.walnut, px, y + .002, mid(z), .012, .005, z[1] - z[0] - .018);
}

function wall(root, axis, at, span, material, opening) {
  function panel(range, bottom, top, finish = material, depth = .16) {
    if (range[1] <= range[0]) return;
    const a = mid(range), h = top - bottom, w = range[1] - range[0];
    block(root, finish, axis === "x" ? at : a, y + bottom + h / 2,
      axis === "x" ? a : at, axis === "x" ? depth : w, h, axis === "x" ? w : depth);
  }
  if (!opening) {
    panel(span, 0, wallHeight);
    panel(span, 0, .14, P.jade, .21);
    return;
  }
  panel([span[0], opening[0]], 0, wallHeight);
  panel([opening[1], span[1]], 0, wallHeight);
  panel(opening, 2.43, wallHeight);
  panel([opening[0] - .07, opening[0] + .06], 0, 2.43, P.aqua, .24);
  panel([opening[1] - .06, opening[1] + .07], 0, 2.43, P.aqua, .24);
  panel(opening, 2.37, 2.48, P.aqua, .24);
}

function trimWindow(root, x, z, tint) {
  const glass = glazing(tint, .92);
  oval(root, P.jade, x, y + 1.79, z, .065, .65, 1.06, undefined, 32);
  oval(root, glass, x - .061, y + 1.79, z, .035, .52, .89, undefined, 32);
  block(root, P.jade, x - .095, y + 1.79, z, .06, 1.06, .045);
  block(root, P.jade, x - .095, y + 1.79, z, .06, .045, 1.8);
  block(root, P.aqua, x - .10, y + 1.19, z, .32, .10, 2.13, .025);
}

function rug(root, mat, x, z, w, d) {
  oval(root, mat, x, y + .014, z, w, .02, d, undefined, 32);
  oval(root, cream, x, y + .025, z, w * .87, .008, d * .87, undefined, 32);
  oval(root, mat, x, y + .03, z, w * .81, .007, d * .81, undefined, 32);
}

export function makeSalonLoft(root, ceiling) {
  const plaster = paint("#e8c6a4", "sitting-plaster", 2);
  floor(root, loft.x, loft.z);
  wall(root, "x", loft.x[0], loft.z, plaster, loftDoor.z);
  wall(root, "x", loft.x[1], loft.z, plaster);
  wall(root, "z", loft.z[0], loft.x, plaster, loftDoor.x);
  wall(root, "z", loft.z[1], loft.x, plaster, loftDoor.x);
  block(ceiling, P.ivory, mid(loft.x), y + wallHeight + .1, mid(loft.z), 5.1, .2, 6.03);
  trimWindow(root, 14.99, -8.92, "#ffdda0");
  rug(root, blue, 12.74, -8.93, 1.37, 1.32);

  // Low bed, quilt, pillows, and the bedside light.
  block(root, P.walnut, 14.63, y + .28, -10.58, .79, .5, 1.96, .08);
  block(root, cream, 14.63, y + .57, -10.54, .76, .18, 1.85, .07);
  block(root, celadon, 14.63, y + .68, -10.24, .81, .12, 1.12, .045);
  for (let z = -10.68; z < -9.73; z += .19)
    block(root, P.aqua, 14.63, y + .745, z, .69, .012, .025);
  block(root, P.aqua, 14.63, y + .57, -11.53, .86, 1.12, .13, .06);
  oval(root, P.ivory, 14.63, y + .71, -11.21, .29, .08, .24);
  block(root, honey, 14.66, y + .44, -9.78, .46, .83, .38, .035);
  stick(root, P.brass, [14.66, y + .86, -9.78], [14.66, y + 1.18, -9.78], .055);
  const lampGlass = new T.MeshStandardMaterial({ color: 0xffcc80, emissive: 0xffae55, emissiveIntensity: 1.05 });
  oval(root, lampGlass, 14.66, y + 1.23, -9.78, .22, .17, .21);
  const bedside = new T.PointLight(0xffbd78, 7, 4.1, 2);
  bedside.position.set(14.52, y + 1.29, -9.78);

  // Shelves and a little stack of books beside the reading bench.
  for (const dz of [-.65, .65]) block(root, P.jade, 14.73, y + .63, -7.3 + dz, .51, 1.26, .075);
  for (const level of [.14, .61, 1.07]) {
    block(root, honey, 14.73, y + level, -7.3, .52, .07, 1.38);
    for (let i = 0; i < 8; i++)
      block(root, [celadon, cream, rose, blue][i % 4], 14.66, y + level + .17,
        -7.84 + i * .133, .28, .22 + .04 * (i % 3), .105, .014);
  }

  const animated = new T.Group();
  animated.add(bedside);
  const controls = {
    bedroomLamp() {
      bedside.intensity = bedside.intensity ? 0 : 7;
      lampGlass.emissiveIntensity = bedside.intensity ? 1.05 : .03;
      return { message: bedside.intensity ? "床头灯亮了" : "床头灯熄了，晚安", notes: [523] };
    },
  };
  const mechanisms = [];
  const lanternColors = ["#f69bb3", "#7ad8bd", "#ffd486", "#b7a1e8"];
  for (const room of hangingRooms) {
    const { id, z, color, direction } = room;
    const bridge = direction < 0 ? [z[1], loft.z[0]] : [loft.z[1], z[0]];
    floor(root, loftDoor.x, bridge);
    for (const x of loftDoor.x) {
      stick(root, P.aqua, [x, y + .79, bridge[0]], [x, y + .79, bridge[1]], .054);
      for (let i = 0; i <= 6; i++) {
        const zz = T.MathUtils.lerp(...bridge, i / 6);
        stick(root, P.jade, [x, y, zz], [x, y + .79, zz], .04);
      }
      for (const end of bridge)
        stick(root, P.brass, [x, y + .89, end], [x, y + 3.26, mid(bridge)], .017);
    }
    const finish = paint(color, "sitting-plaster", 2);
    floor(root, hangingX, z);
    const entry = direction < 0 ? z[1] : z[0], back = direction < 0 ? z[0] : z[1];
    wall(root, "z", entry, hangingX, finish, loftDoor.x);
    wall(root, "z", back, hangingX, finish);
    for (const x of hangingX) wall(root, "x", x, z, finish);
    block(ceiling, P.ivory, mid(hangingX), y + wallHeight + .1, mid(z), 4.66, .2, 4.8);
    trimWindow(root, hangingX[1] - .11, mid(z), direction < 0 ? "#e8cf8a" : "#ffaa9f");
    rug(root, direction < 0 ? celadon : rose, 12.9, mid(z), 1.46, 1.33);
    const zz = back - direction * 1.53;
    block(root, P.walnut, 12.9, y + .41, zz, 1.37, .77, .87, .10);
    block(root, honey, 12.9, y + .83, zz, 1.48, .14, 1.03, .06);
    band(root, P.brass, 12.9, y + .94, zz, .41, .023);
    const rotor = part(animated, 12.9, y + .97, zz);
    const isMusic = id === "birdRoom";
    const inset = back - direction * .103;
    let pattern;
    if (isMusic) {
      block(root, P.jade, 12.9, y + 1.94, inset, 2.41, 1.16, .045, .055);
      block(root, cream, 12.9, y + 1.94, inset - direction * .035, 2.22, 1.0, .03, .045);
      for (let i = 0; i < 5; i++)
        block(root, honey, 12.9, y + 1.66 + i * .12, inset - direction * .061, 1.94, .013, .016);
      for (const [i, level] of [0, 2, 4, 3, 1].entries()) {
        const x = 12.14 + i * .38, h = y + 1.69 + level * .10;
        oval(root, P.deep, x, h, inset - direction * .085, .079, .047, .021);
        stick(root, P.deep, [x + .063, h, inset - direction * .085], [x + .063, h + .25, inset - direction * .085], .013);
      }
    } else {
      const color = new T.MeshBasicMaterial({ color: lanternColors[0], transparent: true, opacity: .68, depthWrite: false });
      pattern = part(animated, 12.9, y + 1.61, inset - direction * .024);
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        const petal = oval(pattern, color, Math.cos(a) * .59, Math.sin(a) * .59, 0, .38, .18, .012);
        petal.rotation.z = a;
      }
      oval(pattern, color, 0, 0, 0, .19, .19, .012);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      const x = Math.sin(a) * .32, pz = Math.cos(a) * .32;
      if (isMusic) {
        const bird = part(rotor, x, .21 + (i % 2) * .15, pz, a);
        stick(rotor, P.brass, [x, 0, pz], [x, bird.position.y, pz], .014);
        oval(bird, [rose, blue, celadon, cream][i], 0, 0, 0, .090, .11, .15);
        oval(bird, cream, 0, .07, .093, .069, .072, .061);
        oval(bird, P.brass, 0, .062, .165, .024, .023, .061);
        oval(bird, P.deep, .044, .084, .124, .015, .015, .015);
      } else {
        const panel = part(rotor, x * .72, .24, pz * .72, a);
        block(panel, glazing(lanternColors[i], .8), 0, 0, 0, .34, .45, .06, .035);
        block(panel, P.brass, 0, .25, 0, .39, .055, .09, .014);
        block(panel, P.brass, 0, -.25, 0, .39, .055, .09, .014);
      }
    }
    const light = new T.PointLight(isMusic ? 0xffdb96 : lanternColors[0], isMusic ? 11 : 17, 5.7, 2);
    light.position.set(12.9, y + (isMusic ? 2.42 : 1.49), zz);
    animated.add(light);
    const mechanism = { rotor, pattern, target: 0 };
    mechanisms.push(mechanism);
    let step = 0;
    controls[id] = () => {
      step = (step + 1) % 4;
      mechanism.target += isMusic ? Math.PI : TAU / 4;
      if (pattern) {
        light.color.set(lanternColors[step]);
        pattern.children[0].material.color.copy(light.color);
      }
      return {
        message: isMusic ? "小鸟转起来，唱了一句旋律" : ["玫瑰粉", "嫩叶绿", "蜂蜜黄", "晚霞紫"][step] + "照上墙了",
        notes: isMusic ? [[523, 659, 784], [587, 698, 880], [659, 784, 988], [784, 659, 523]][step] : [523 + step * 90],
      };
    };
  }
  return {
    animated,
    controls,
    update(dt) {
      for (const { rotor, pattern, target } of mechanisms) {
        rotor.rotation.y = T.MathUtils.damp(rotor.rotation.y, target, 3.1, dt);
        if (pattern) pattern.rotation.z = rotor.rotation.y;
      }
    },
  };
}
