const base = "zoo-topia.island-mail.v1.",
  pointer = base + "current";
const cache = new Map(),
  unsaved = new Set(),
  stages = ["packed", "island", "loaded", "delivered"];
export const mailStops = ["松针邮屋", "蓝莓面包房"],
  mailCargo = ["一袋画报", "一袋面粉"],
  mailSeals = ["枫叶", "海螺", "云朵"];
function get(key) {
  if (unsaved.has(key)) return cache.get(key);
  try {
    return JSON.parse(localStorage.getItem(key)) ?? cache.get(key);
  } catch {
    return cache.get(key);
  }
}
function put(key, v) {
  cache.set(key, v);
  try {
    localStorage.setItem(key, JSON.stringify(v));
    unsaved.delete(key);
  } catch {
    unsaved.add(key);
  }
}
const valid = (id) => typeof id === "string" && /^[a-z0-9-]{6,72}$/.test(id);
export function mailOrder(id = get(pointer)) {
  if (!valid(id)) return null;
  const prefix = base + id + ".",
    start = get(prefix + "packed");
  if (
    !start ||
    !Number.isInteger(start.route) ||
    !mailStops[start.route] ||
    !Number.isInteger(start.seal) ||
    !mailSeals[start.seal]
  )
    return null;
  const order = {
    id,
    route: start.route,
    seal: start.seal,
    phase: "packed",
    packed: start.at,
  };
  for (const phase of stages.slice(1)) {
    const event = get(prefix + phase);
    if (!event || !Number.isFinite(event.at)) break;
    order.phase = phase;
    order[phase] = event.at;
    if (phase === "island") {
      order.road = event.road;
      order.sea = event.sea;
    }
    if (phase === "delivered") order.air = event.air;
  }
  return order;
}
export function packMail(route, seal) {
  const prior = mailOrder();
  if (prior && prior.phase !== "delivered") return prior;
  if (
    !Number.isInteger(route) ||
    !mailStops[route] ||
    !Number.isInteger(seal) ||
    !mailSeals[seal]
  )
    return null;
  const id =
    globalThis.crypto?.randomUUID?.() ||
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  put(base + id + ".packed", { route, seal, at: Date.now() });
  put(pointer, id);
  return mailOrder(id);
}
function advance(id, before, after, data) {
  const order = mailOrder(id);
  if (!order || order.phase !== before) return order;
  put(base + id + "." + after, { ...data, at: Date.now() });
  return mailOrder(id);
}
export function reachIsland(id, road, sea) {
  if (
    !Number.isFinite(road) ||
    road < 27.8 ||
    !Number.isFinite(sea) ||
    sea < 76.9
  )
    return mailOrder(id);
  return advance(id, "packed", "island", { road, sea });
}
export const loadMail = (id) => advance(id, "island", "loaded", {});
export function deliverMail(id, route, air) {
  if (mailOrder(id)?.route !== route || !Number.isFinite(air) || air < 120)
    return mailOrder(id);
  return advance(id, "loaded", "delivered", { air });
}
export function receiptList() {
  const keys = new Set(cache.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(base)) keys.add(k);
    }
  } catch {}
  return [...keys]
    .filter((k) => k.startsWith(base) && k.endsWith(".delivered"))
    .map((k) => mailOrder(k.slice(base.length, -10)))
    .filter((o) => o?.phase === "delivered")
    .sort((a, b) => b.delivered - a.delivered);
}
