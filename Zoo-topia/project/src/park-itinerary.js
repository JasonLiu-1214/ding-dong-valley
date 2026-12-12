const storageKey = "zoo-topia.route-plan.v1",
  ticketPrefix = "zoo-topia.route-ticket.";
const presets = [
  { name: "海陆空一日游", stops: ["motor", "cruise", "plane"] },
  { name: "小小手艺人", stops: ["flowercart", "leafpress", "snowfriend"] },
];
const shortName = (s) =>
  typeof s === "string" ? [...s.trim()].slice(0, 22).join("") : "";
function el(tag, label, cls) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  if (cls) node.className = cls;
  return node;
}
function action(label, fn, cls) {
  const b = el("button", label, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function data(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function makeItinerary(
  places,
  { showPanel, openMap, go, stopGuide, say },
) {
  const badge = document.querySelector("#route-count");
  let draft, trip;
  const volatileTickets = new Map();
  function validStops(value) {
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (id) => typeof id === "string" && Object.hasOwn(places, id),
            ),
          ),
        ].slice(0, 6)
      : [];
  }
  function read() {
    const previous = trip;
    const s = data(storageKey);
    draft = {
      name: shortName(s?.draft?.name),
      stops: validStops(s?.draft?.stops),
    };
    const a = s?.trip,
      stops = validStops(a?.stops);
    trip =
      a &&
      typeof a.id === "string" &&
      /^[a-z0-9-]{4,64}$/.test(a.id) &&
      Number.isInteger(a.index) &&
      a.index >= 0 &&
      a.index < stops.length
        ? {
            id: a.id,
            stops,
            name: shortName(a.name) || "我的游园路线",
            index: a.index,
            moving: !!a.moving,
          }
        : null;
    if (
      previous &&
      (previous.id !== trip?.id ||
        previous.index !== trip?.index ||
        !trip?.moving)
    )
      stopGuide(previous.id);
    updateBadge();
  }
  function updateBadge() {
    badge.hidden = !trip;
    if (trip) badge.textContent = trip.index + 1 + "/" + trip.stops.length;
  }
  function persist() {
    updateBadge();
    return store(storageKey, { draft, trip });
  }
  function tickets() {
    const all = new Map(volatileTickets);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(ticketPrefix)) continue;
        const raw = data(key),
          stops = validStops(raw?.stops);
        if (stops.length && Number.isFinite(raw.at))
          all.set(key, { name: shortName(raw.name), stops, at: raw.at });
      }
    } catch {}
    return [...all.values()].sort((a, b) => b.at - a.at);
  }
  function visit(id) {
    if (!trip?.moving || trip.stops[trip.index] !== id) return false;
    trip.index++;
    if (trip.index === trip.stops.length) {
      const key = ticketPrefix + trip.id,
        ticket = { name: trip.name, stops: [...trip.stops], at: Date.now() };
      volatileTickets.set(key, ticket);
      const stored = store(key, ticket);
      trip = null;
      persist();
      say(
        stored
          ? "这条路线走完啦，去手册收游园票"
          : "这条路线走完啦，本次游园票可以下载",
      );
      return true;
    }
    trip.moving = false;
    persist();
    say("到" + places[id].name + "啦，玩好后从地图去下一站");
    return true;
  }
  function near(x, z) {
    if (!trip?.moving) return;
    const id = trip.stops[trip.index],
      [tx, tz] = places[id].p;
    if ((x - tx) ** 2 + (z - tz) ** 2 < 1.05 ** 2) visit(id);
  }
  function next(method) {
    if (!trip) return;
    trip.moving = true;
    persist();
    go(trip.stops[trip.index], method, trip.id);
  }
  function start() {
    if (!draft.stops.length) return;
    trip = {
      id:
        globalThis.crypto?.randomUUID?.() ||
        Date.now().toString(36) + "-" + Math.random().toString(36).slice(2),
      name: shortName(draft.name) || "我的游园路线",
      stops: [...draft.stops],
      index: 0,
      moving: true,
    };
    persist();
    next("guide");
  }
  function attachMap(body) {
    const bar = body.querySelector("[data-route-summary]");
    if (!bar || !trip) return;
    bar.hidden = false;
    const h = el("strong", trip.name),
      line = el(
        "span",
        "第 " +
          (trip.index + 1) +
          " / " +
          trip.stops.length +
          " 站 · " +
          places[trip.stops[trip.index]].name,
      );
    const label = el("div", undefined, "route-summary-title");
    label.append(h, line);
    bar.append(
      label,
      action("带我走", () => next("guide")),
      action("直接到站", () => next("direct")),
    );
  }
  function edit() {
    showPanel(
      "排游园路线",
      '<div class="route-editor"><div class="route-name"><label for="route-name">路线名</label><input id="route-name" maxlength="40" placeholder="我的游园路线" autocomplete="off"></div><div class="route-presets"></div><ol class="route-stops" aria-label="停靠顺序"></ol><div class="route-places" role="group" aria-label="选择景点"></div><div class="route-foot"><span role="status"></span><button data-route-back>回地图</button><button class="primary" data-route-start></button></div></div>',
    );
    const body = document.querySelector(".route-editor"),
      input = body.querySelector("input"),
      list = body.querySelector("ol"),
      choices = body.querySelector(".route-places"),
      startButton = body.querySelector("[data-route-start]"),
      status = body.querySelector("[role=status]");
    input.value = draft.name;
    input.oninput = () => {
      draft.name = shortName(input.value);
      persist();
    };
    const templates = body.querySelector(".route-presets");
    for (const p of presets)
      templates.append(
        action(p.name, () => {
          draft = { name: p.name, stops: [...p.stops] };
          input.value = draft.name;
          persist();
          paint();
        }),
      );
    if (trip)
      templates.append(
        action("结束当前路线", () => {
          stopGuide(trip.id);
          trip = null;
          persist();
          openMap();
        }),
      );
    const buttons = new Map();
    function toggle(id) {
      const i = draft.stops.indexOf(id);
      if (i >= 0) draft.stops.splice(i, 1);
      else if (draft.stops.length < 6) draft.stops.push(id);
      else {
        status.textContent = "每条路线最多六站，点选已选景点可以换站";
        return;
      }
      persist();
      paint();
    }
    for (const place of Object.values(places)) {
      const b = action(place.name, () => toggle(place.id));
      b.dataset.routePlace = place.id;
      const glyph = el("i");
      glyph.setAttribute("aria-hidden", "true");
      glyph.style.setProperty("--icon", 'url("/icons/' + place.icon + '.svg")');
      b.prepend(glyph);
      choices.append(b);
      buttons.set(place.id, b);
    }
    function paint() {
      list.replaceChildren();
      startButton.disabled = !draft.stops.length;
      startButton.textContent = trip ? "改走这条路线" : "出发";
      status.textContent = draft.stops.length
        ? draft.stops.length + " / 6 站"
        : "按想去的顺序选景点";
      for (const [id, b] of buttons)
        b.setAttribute("aria-pressed", String(draft.stops.includes(id)));
      draft.stops.forEach((id, i) => {
        const item = el("li"),
          name = places[id].name,
          num = el("b", String(i + 1));
        const up = action("↑", () => {
          [draft.stops[i - 1], draft.stops[i]] = [id, draft.stops[i - 1]];
          persist();
          paint();
          list.children[i - 1].querySelector("[data-remove]").focus();
        });
        up.disabled = i === 0;
        up.setAttribute("aria-label", "提前" + name);
        up.dataset.earlier = id;
        const remove = action("×", () => {
          toggle(id);
          buttons.get(id).focus();
        });
        remove.setAttribute("aria-label", "移除" + name);
        remove.dataset.remove = id;
        item.append(num, el("span", name), up, remove);
        list.append(item);
      });
    }
    startButton.onclick = start;
    body.querySelector("[data-route-back]").onclick = openMap;
    paint();
  }
  async function download(ticket, status) {
    try {
      const { saveRouteTicket } = await import("./route-ticket.js");
      await saveRouteTicket(ticket, places);
      status.textContent = "游园票已生成";
    } catch {
      status.textContent = "游园票还没准备好，可以再试一次";
    }
  }
  function album() {
    showPanel(
      "我的游园票",
      '<div class="route-tickets"></div><div class="route-foot"><span role="status"></span><button data-ticket-map>去地图排路线</button></div>',
    );
    const list = document.querySelector(".route-tickets"),
      status = document.querySelector("#sheetbody [role=status]");
    const pages = tickets();
    document.querySelector("[data-ticket-map]").onclick = edit;
    if (!pages.length)
      list.append(el("p", "走完自己排的路线，就会收到第一张游园票。"));
    for (const ticket of pages) {
      const card = el("article", undefined, "route-ticket");
      const h = el("h3", ticket.name),
        stops = el("ol", undefined, "ticket-stations");
      for (const id of ticket.stops) stops.append(el("li", places[id].name));
      const date = el(
        "time",
        new Intl.DateTimeFormat("zh-CN", {
          year: "numeric",
          month: "long",
          day: "numeric",
        }).format(ticket.at),
      );
      const save = action("保存游园票", () => download(ticket, status));
      card.append(h, date, stops, save);
      list.append(card);
    }
  }
  addEventListener("storage", (e) => {
    if (e.key === storageKey || !e.key) read();
  });
  read();
  return {
    edit,
    attachMap,
    visit,
    near,
    album,
    read: () => (trip ? { ...trip, stops: [...trip.stops] } : null),
  };
}
