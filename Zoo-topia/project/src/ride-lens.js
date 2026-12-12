const labels = {
  motor: ["摩托镜头", "车头", "车尾", "后座", "继续骑行"],
  cruise: ["游轮镜头", "船头", "船尾", "甲板", "继续航行"],
  plane: ["飞机镜头", "机头", "机尾", "座舱", "继续飞行"],
};
const rad = Math.PI / 180;
const wrapped = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function makeRideLens({
  showPanel,
  closePanel,
  kind,
  seated,
  changeSeat,
  read,
  apply,
  motorPace,
}) {
  const trigger = document.querySelector("#ride-lens"),
    dialog = document.querySelector("#panel");
  let following = null,
    passenger = null,
    preview = null,
    ctx = null;
  const preferences = new Map();
  function controls(id) {
    if (!Object.hasOwn(labels, id)) return null;
    if (!preferences.has(id)) {
      let value;
      try {
        value = JSON.parse(
          localStorage.getItem("zoo-topia.ride-controls." + id + ".v1"),
        );
      } catch {}
      preferences.set(id, {
        locked: value?.locked === true,
        slow: id === "motor" && value?.slow === true,
      });
    }
    return preferences.get(id);
  }
  function writeControls(id) {
    const pref = controls(id);
    try {
      localStorage.setItem(
        "zoo-topia.ride-controls." + id + ".v1",
        JSON.stringify(pref),
      );
      return true;
    } catch {
      return false;
    }
  }
  function capture() {
    const { yaw, pitch, zoom } = read();
    return { yaw, pitch, zoom };
  }
  const storageKey = (id) => "zoo-topia.ride-lens." + id + ".v1";
  function pose(value) {
    if (
      !value ||
      !["yaw", "pitch", "zoom"].every((k) => Number.isFinite(value[k]))
    )
      return null;
    if (Math.abs(value.yaw) > 100000) return null;
    return {
      yaw: value.yaw,
      pitch: Math.max(-0.18, Math.min(0.99, value.pitch)),
      zoom: Math.max(1.8, Math.min(6.8, value.zoom)),
    };
  }
  function memory(id) {
    if (!Object.hasOwn(labels, id)) return null;
    try {
      const m = JSON.parse(localStorage.getItem(storageKey(id)));
      if (!m || typeof m.seat !== "boolean") return null;
      const follow = pose(m.follow),
        seatPose = pose(m.passenger);
      return (m.seat ? seatPose : follow)
        ? { seat: m.seat, follow, passenger: seatPose }
        : null;
    } catch {
      return null;
    }
  }
  function restoreTrip() {
    if (kind() === "motor") motorPace.set(controls("motor").slow);
    const m = memory(kind());
    if (!m) return;
    following = m.follow;
    passenger = m.passenger;
    if (seated() !== m.seat) changeSeat();
    apply(m.seat ? passenger : following);
  }
  function resetTrip() {
    following = passenger = null;
  }
  function swap() {
    if (seated()) passenger = capture();
    else following = capture();
    changeSeat();
    const saved = seated() ? passenger : following;
    apply(
      saved || { yaw: 0, pitch: kind() === "motor" ? 0.065 : 0.12, zoom: 5.15 },
    );
  }
  function azimuth() {
    if (seated()) return kind() === "motor" ? [0.65, 0.34] : [1, 0];
    return [1, kind() === "plane" ? -2.18 : kind() === "cruise" ? -0.36 : 0];
  }
  function open() {
    const type = kind();
    if (!type) return;
    const [title, front, rear, seat, back] = labels[type];
    showPanel(
      title,
      `<div class="ride-view">
      <canvas aria-label="当前载具镜头预览"></canvas>
      <div class="ride-angles" role="group" aria-label="机位">
        ${[
          [front, 0],
          ["左侧", 90],
          [rear, 180],
          ["右侧", -90],
          [seat, "seat"],
        ]
          .map(
            ([s, v]) =>
              '<button data-bearing="' +
              v +
              '" aria-pressed="false">' +
              s +
              "</button>",
          )
          .join("")}
      </div>
      <label>左右环顾<input type="range" min="-180" max="180" step="1" data-view-angle><output></output></label>
      <label>抬高镜头<input type="range" min="-10" max="56" step="1" data-view-height><output></output></label>
      <label data-distance>跟拍距离<input type="range" min="1.8" max="6.8" step=".05" data-view-distance><output></output></label>
      <div class="ride-input-settings">
        <button data-lock-lens aria-pressed="false">锁定镜头</button>
        ${type === "motor" ? '<button data-slow-ride aria-pressed="false">慢速观景</button>' : ""}
      </div>
      <div class="ride-memory"><button data-save-view>下次用这个机位</button><button data-forget-view hidden>取消记忆</button><span role="status"></span></div>
      <button class="primary" data-resume-ride>${back}</button>
    </div>`,
    );
    const el = dialog.querySelector(".ride-view"),
      angle = el.querySelector("[data-view-angle]"),
      height = el.querySelector("[data-view-height]"),
      distance = el.querySelector("[data-view-distance]");
    preview = el.querySelector("canvas");
    ctx = preview.getContext("2d", { alpha: false });
    const remember = el.querySelector("[data-save-view]"),
      forget = el.querySelector("[data-forget-view]"),
      notice = el.querySelector("[role=status]");
    const pref = controls(type),
      lock = el.querySelector("[data-lock-lens]"),
      slow = el.querySelector("[data-slow-ride]");
    lock.onclick = () => {
      pref.locked = !pref.locked;
      const saved = writeControls(type);
      notice.textContent = pref.locked
        ? "已锁定，仍可在这里调整"
        : "可以拖动镜头了";
      if (!saved) notice.textContent += " · 本次游园有效";
      reflect();
    };
    if (slow)
      slow.onclick = () => {
        pref.slow = !pref.slow;
        motorPace.set(pref.slow);
        const saved = writeControls(type);
        notice.textContent = pref.slow ? "爸爸会慢慢骑" : "恢复平常骑速";
        if (!saved) notice.textContent += " · 本次游园有效";
        reflect();
      };
    let stored = memory(type);
    remember.onclick = () => {
      const m = {
        seat: seated(),
        follow: seated() ? following : capture(),
        passenger: seated() ? capture() : passenger,
      };
      try {
        localStorage.setItem(storageKey(type), JSON.stringify(m));
        stored = m;
        notice.textContent = "已记住";
      } catch {
        notice.textContent = "浏览器未能保存";
      }
      reflect();
    };
    forget.onclick = () => {
      try {
        localStorage.removeItem(storageKey(type));
        stored = null;
        notice.textContent = "已恢复默认机位";
      } catch {
        notice.textContent = "浏览器未能清除";
      }
      reflect();
    };
    function reflect() {
      lock.setAttribute("aria-pressed", String(pref.locked));
      trigger.dataset.locked = String(pref.locked);
      if (slow) {
        slow.setAttribute("aria-pressed", String(pref.slow));
        slow.disabled = motorPace.replaying();
        slow.title = slow.disabled ? "回放沿用记录时的骑速" : "";
      }

      const keep = stored?.seat ? stored.passenger : stored?.follow,
        now = capture();
      remember.disabled =
        !!keep &&
        stored.seat === seated() &&
        Object.keys(now).every((k) => Math.abs(now[k] - keep[k]) < 0.0001);
      forget.hidden = !stored;
      const opts = read(),
        [scale, bias] = azimuth(),
        deg = Math.round(wrapped(opts.yaw * scale + bias) / rad);
      angle.value = deg;
      height.value = Math.round(opts.pitch / rad);
      distance.value = opts.zoom;
      angle.nextElementSibling.textContent = angle.value + "°";
      height.nextElementSibling.textContent = height.value + "°";
      distance.nextElementSibling.textContent = Number(distance.value).toFixed(
        1,
      );
      el.querySelector("[data-distance]").hidden = seated();
      for (const b of el.querySelectorAll("[data-bearing]")) {
        const k = b.dataset.bearing,
          chosen =
            k === "seat"
              ? seated()
              : !seated() && Math.abs(wrapped((Number(k) - deg) * rad)) < 0.02;
        b.setAttribute("aria-pressed", String(chosen));
      }
    }
    function aim(deg) {
      const [scale, bias] = azimuth();
      apply({ ...capture(), yaw: (deg * rad - bias) / scale });
    }
    el.querySelector(".ride-angles").onclick = (e) => {
      const b = e.target.closest("[data-bearing]");
      if (!b) return;
      const k = b.dataset.bearing;
      if (k === "seat") {
        if (!seated()) swap();
      } else {
        if (seated()) swap();
        aim(Number(k));
      }
      reflect();
    };
    angle.oninput = () => {
      aim(Number(angle.value));
      reflect();
    };
    height.oninput = () => {
      apply({ ...capture(), pitch: Number(height.value) * rad });
      reflect();
    };
    distance.oninput = () => {
      apply({ ...capture(), zoom: Number(distance.value) });
      reflect();
    };
    el.querySelector("[data-resume-ride]").onclick = closePanel;
    reflect();
  }
  trigger.onclick = open;
  return {
    open,
    swap,
    resetTrip,
    restoreTrip,
    get locked() {
      return controls(kind())?.locked === true;
    },
    visible() {
      const id = kind();
      trigger.hidden = !id;
      trigger.dataset.locked = String(controls(id)?.locked === true);
      trigger.title =
        trigger.dataset.locked === "true"
          ? "镜头已锁定，打开可以调整（V）"
          : "调整载具镜头（V）";
    },
    frame(canvas) {
      if (!preview) return;
      if (!dialog.open || !preview.isConnected) {
        ctx = preview = null;
        return;
      }
      const w = Math.min(680, canvas.width),
        h = Math.round((w * canvas.height) / canvas.width);
      if (preview.width !== w || preview.height !== h) {
        preview.width = w;
        preview.height = h;
      }
      ctx.drawImage(canvas, 0, 0, w, h);
    },
  };
}
