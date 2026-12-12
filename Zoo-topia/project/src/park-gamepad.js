const deadZone = (v = 0) => {
  const amount = Math.abs(v);
  return amount <= 0.2 ? 0 : Math.sign(v) * Math.min(1, (amount - 0.2) / 0.8);
};
const directions = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
const worldButtons =
  "#speak-hint, #walk-guide button, #gamekeys button, #cloud-picks button, #balloon-levels button, .actions button, #ridepanel button, #ride-lens, #recenter-motor";

function choices(root, selector) {
  return [...root.querySelectorAll(selector)].filter(
    (el) => !el.disabled && el.getClientRects().length,
  );
}
function stepFocus(items, dx, dy) {
  if (!items.length) return;
  const current = document.activeElement;
  if (!items.includes(current)) {
    items[0].focus();
    return;
  }
  const row=current.closest("[data-direction-row]");
  if(dx&&row){
    const siblings=items.filter(item=>row.contains(item));
    siblings[(siblings.indexOf(current)+dx+siblings.length)%siblings.length].focus();
    return;
  }
  const rect = current.getBoundingClientRect(),
    x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  let best,
    bestScore = Infinity;
  for (const item of items) {
    if (item === current) continue;
    const r = item.getBoundingClientRect();
    const ax = r.left + r.width / 2 - x,
      ay = r.top + r.height / 2 - y;
    const along = dx * ax + dy * ay,
      across = Math.abs(dx * ay - dy * ax);
    if (along < 3 || across > along * 2.5) continue;
    const score = along + across * 2.6;
    if (score < bestScore) {
      best = item;
      bestScore = score;
    }
  }
  if (best) best.focus();
  else
    items[
      (items.indexOf(current) + (dx + dy < 0 ? -1 : 1) + items.length) %
        items.length
    ].focus();
}

export function makeParkGamepad({
  look,
  action,
  back,
  extra,
  map,
  journal,
  menu,
  resetView,
}) {
  const dialog = document.querySelector("#panel");
  let index = -1,
    previous = 0,
    armed = false,
    repeat = -1,
    repeatAt = 0,
    available = true;
  let wasDialogOpen = false,
    waitForCenter = false;
  let moveX = 0,
    moveY = 0;
  const getPads = () => {
    try {
      return navigator.getGamepads?.() || [];
    } catch {
      available = false;
      return [];
    }
  };
  function connect() {
    if (!available) return;
    const pad = Array.from(getPads()).find(
      (p) => p?.connected && p.mapping === "standard",
    );
    index = pad?.index ?? -1;
    armed = false;
    previous = 0;
    repeat = -1;
    moveX = moveY = 0;
    if (index < 0) document.body.classList.remove("using-gamepad");
  }
  addEventListener("gamepadconnected", connect);
  addEventListener("gamepaddisconnected", connect);
  addEventListener("blur", () => {
    armed = false;
    moveX = moveY = 0;
  });
  document.addEventListener(
    "pointerdown",
    () => document.body.classList.remove("using-gamepad"),
    true,
  );
  document.addEventListener(
    "keydown",
    () => document.body.classList.remove("using-gamepad"),
    true,
  );
  connect();
  function inputs() {
    return dialog.open
      ? choices(dialog, "button, a[href], input:not([type=hidden])")
      : choices(document, worldButtons);
  }
  function press(i) {
    if (i === 9) {
      if (dialog.open) back();
      else menu();
      return;
    }
    if (i === 8) {
      journal();
      return;
    }
    if (i === 3) {
      map();
      return;
    }
    if (i === 1) {
      back();
      return;
    }
    if (i === 11) {
      if (!dialog.open) resetView();
      return;
    }
    if (i === 2) {
      if (!dialog.open) extra();
      return;
    }
    if (i === 0) {
      const items = inputs(),
        focus = document.activeElement;
      if (items.includes(focus)) focus.click();
      else if (dialog.open) items[0]?.click();
      else action(items);
    }
  }
  function poll(dt, now) {
    if (index < 0 || !available) return;
    const pad = getPads()[index];
    if (!pad?.connected) {
      connect();
      return;
    }
    if (document.hidden || !document.hasFocus()) {
      armed = false;
      moveX = moveY = 0;
      return;
    }
    let buttons = 0;
    for (let i = 0; i < Math.min(17, pad.buttons.length); i++)
      if (pad.buttons[i].pressed) buttons |= 1 << i;
    const x = deadZone(pad.axes[0]),
      y = deadZone(pad.axes[1]),
      rx = deadZone(pad.axes[2]),
      ry = deadZone(pad.axes[3]);
    if (!armed) {
      if (buttons === 0 && !x && !y && !rx && !ry) armed = true;
      previous = buttons;
      return;
    }
    if (buttons || x || y || rx || ry)
      document.body.classList.add("using-gamepad");
    if (!dialog.open && wasDialogOpen && (x || y)) waitForCenter = true;
    if (!x && !y) waitForCenter = false;
    wasDialogOpen = dialog.open;
    moveX = dialog.open || waitForCenter ? 0 : x;
    moveY = dialog.open || waitForCenter ? 0 : -y;
    if (!dialog.open && (rx || ry)) look(rx, ry, dt);
    const just = buttons & ~previous;
    previous = buttons;
    for (const i of [9, 8, 3, 1, 2, 11, 0])
      if (just & (1 << i)) {
        press(i);
        repeat = -1;
        return;
      }
    let nav = directions.findIndex((_, i) => buttons & (1 << (12 + i)));
    if (nav < 0 && dialog.open && Math.max(Math.abs(x), Math.abs(y)) > 0.48)
      nav = Math.abs(x) > Math.abs(y) ? (x < 0 ? 2 : 3) : y < 0 ? 0 : 1;
    if (nav < 0) {
      repeat = -1;
      return;
    }
    if (nav !== repeat || now >= repeatAt) {
      stepFocus(inputs(), ...directions[nav]);
      repeatAt = now + (nav === repeat ? 155 : 390);
      repeat = nav;
    }
  }
  return {
    poll,
    axis(dir) {
      const value =
        dir === "left"
          ? -moveX
          : dir === "right"
            ? moveX
            : dir === "up"
              ? moveY
              : -moveY;
      return Math.max(0, value);
    },
  };
}

export function makeGridStick(key) {
  let padDelay = 0,
    padDirection = -1;
  return (x, y, dt) => {
    const direction =
      Math.max(Math.abs(x), Math.abs(y)) < 0.48
        ? -1
        : Math.abs(x) > Math.abs(y)
          ? x > 0
            ? 1
            : 3
          : y > 0
            ? 0
            : 2;
    padDelay -= dt;
    if (direction >= 0 && (direction !== padDirection || padDelay <= 0)) {
      key(["arrowup", "arrowright", "arrowdown", "arrowleft"][direction]);
      padDelay = direction === padDirection ? 0.2 : 0.4;
    }
    padDirection = direction;
  };
}
