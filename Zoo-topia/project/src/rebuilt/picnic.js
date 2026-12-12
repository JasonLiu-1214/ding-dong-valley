import * as T from "three";
import { bake, box, finish, lathe, oval, wire } from "./craft.js";
import { carrot } from "./objects.js";

const steps = [
  { id: "water", label: "浇花", icon: "droplet" },
  { id: "harvest", label: "拔萝卜", icon: "carrot" },
  { id: "feed", label: "和小兔分享", icon: "rabbit" },
];
const routeKey = "zoo-topia.picnic-route.v1";

function picnicBasket() {
  const props = new T.Group();
  const straw = finish(0xd4a66d),
    edge = finish(0x9d6644),
    linen = finish(0xf4dfb5);
  box(props, linen, 0, 0.015, 0, 1.35, 0.024, 0.87);
  for (let i = 0; i < 6; i++)
    box(props, 0xd3a79d, -0.57 + i * 0.225, 0.029, 0, 0.067, 0.003, 0.85);
  for (let i = 0; i < 4; i++)
    box(props, 0xd2a89c, 0, 0.031, -0.34 + i * 0.23, 1.32, 0.003, 0.06);
  const basket = lathe(
    props,
    straw,
    -0.24,
    0.04,
    -0.03,
    [
      [0.16, 0],
      [0.23, 0.23],
      [0.23, 0.27],
      [0.2, 0.27],
    ],
    28,
  );
  basket.scale.x = 1.3;
  for (const y of [0.11, 0.17, 0.23])
    lathe(
      props,
      edge,
      -0.24,
      y,
      -0.03,
      [
        [0.213, 0],
        [0.217, 0.017],
      ],
      28,
    ).scale.x = 1.25;
  wire(
    props,
    edge,
    [
      [-0.51, 0.28, -0.03],
      [-0.46, 0.51, -0.03],
      [-0.24, 0.61, -0.03],
      [-0.02, 0.51, -0.03],
      [0.03, 0.28, -0.03],
    ],
    0.027,
  );
  for (let i = 0; i < 3; i++) {
    const c = carrot();
    c.scale.setScalar(0.43);
    c.position.set(-0.39 + i * 0.135, 0.24, -0.02);
    c.rotation.z = (i - 1) * 0.27;
    props.add(c);
  }
  const mug = finish(0x799c92);
  for (const z of [-0.2, 0.16]) {
    lathe(
      props,
      mug,
      0.34,
      0.034,
      z,
      [
        [0.067, 0],
        [0.085, 0.125],
        [0.073, 0.135],
        [0.068, 0.06],
      ],
      18,
    );
    wire(
      props,
      mug,
      [
        [0.416, 0.15, z],
        [0.46, 0.14, z],
        [0.46, 0.095, z],
        [0.406, 0.078, z],
      ],
      0.012,
    );
  }
  for (let i = 0; i < 3; i++)
    oval(props, 0xc45b46, 0.03 + i * 0.077, 0.075, 0.26, 0.047, 0.045, 0.047);
  return bake(props);
}

export function makePicnicRoute(parent, groundY, avatar, buddy, has) {
  const home = buddy.position.clone();
  let heldCarrot = null;
  let tracking = false,
    portrait = false,
    props = null,
    originalHeading = 0,
    pose = 0;
  try {
    tracking = localStorage.getItem(routeKey) === "on";
  } catch {}
  function track(on) {
    tracking = on;
    try {
      if (on) localStorage.setItem(routeKey, "on");
      else localStorage.removeItem(routeKey);
    } catch {}
  }
  function gesture() {
    const actions = [
      ["wave", "listen"],
      ["cheer", "wave"],
      ["listen", "cheer"],
    ];
    avatar.userData.gesture(actions[pose][0], 4);
    buddy.userData.gesture(actions[pose][1], 4);
    pose = (pose + 1) % actions.length;
  }
  function startPortrait() {
    if (!props) {
      props = picnicBasket();
      parent.add(props);
    }
    originalHeading = buddy.rotation.y;
    buddy.position.set(
      home.x + 0.71,
      groundY(home.x + 0.71, home.z + 0.33),
      home.z + 0.33,
    );
    heldCarrot = buddy.getObjectByName("picnic-carrot");
    if (heldCarrot) heldCarrot.visible = false;
    portrait = true;
    pose = 0;
    const { x, z } = buddy.position;
    avatar.position.set(x - 0.85, groundY(x - 0.85, z + 0.08), z + 0.08);
    avatar.rotation.set(0, 0.13, 0);
    buddy.rotation.y = -0.12;
    props.position.set(x - 0.42, groundY(x - 0.42, z + 0.6), z + 0.6);
    props.visible = true;
    gesture();
  }
  function stopPortrait() {
    if (!portrait) return;
    portrait = false;
    props.visible = false;
    buddy.rotation.y = originalHeading;
    buddy.position.copy(home);
    if (heldCarrot) heldCarrot.visible = true;
  }
  return {
    get tracking() {
      return tracking;
    },
    get portrait() {
      return portrait;
    },
    get next() {
      return steps.find((s) => !has(s.id));
    },
    get progress() {
      return steps.filter((s) => has(s.id)).length;
    },
    includes(id) {
      return steps.some((s) => s.id === id);
    },
    track,
    startPortrait,
    stopPortrait,
    gesture,
    camera(pos, aim, aspect) {
      const p = buddy.position;
      aim.set(p.x - 0.43, p.y + 0.73, p.z + 0.08);
      const dist = Math.max(3.45, 3.35 / aspect);
      pos.set(aim.x + 0.1, aim.y + dist * 0.25, aim.z + dist);
    },
    journal(icon) {
      const next = steps.find((s) => !has(s.id));
      const icons = steps
        .map(
          (s) =>
            '<li class="' +
            (has(s.id) ? "done" : "") +
            '">' +
            icon(s.icon) +
            "<span>" +
            s.label +
            "</span></li>",
        )
        .join("");
      return (
        '<section class="picnic-route"><h3>兔芽的野餐篮</h3><ol>' +
        icons +
        "</ol><div><button data-picnic-next>" +
        icon(next?.icon || "camera") +
        (next ? "去" + next.label : "合拍野餐明信片") +
        "</button>" +
        (tracking ? "<button data-picnic-stop>收起路线</button>" : "") +
        "</div></section>"
      );
    },
  };
}
