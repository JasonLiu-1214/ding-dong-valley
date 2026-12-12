// Aim at the actual control so the cue follows responsive layouts and panel scrolling.
const choicesFirst = {
  butterflies: 2, woodrail: 1, regatta: 2, flowercart: 0, paperglider: 0,
  whalewatch: 0, flotilla: 0, seaplane: 0, sailboat: 0, beacon: 0, vitrail: 0,
};
const desks = [
  [".rubbing canvas", "drag"], [".sky-pencil canvas", "drag"],
  [".paper-score [data-beat]", "tap"], ["[data-ink-pad]", "tap"],
  [".helmet-paints [data-paint]", "tap"], ["[data-mail-close]", "tap"],
  ["[data-road-trip]", "tap"],
];

export function makePlayPointer() {
  const hand = document.createElement("span");
  hand.className = "play-pointer";
  hand.setAttribute("aria-hidden", "true");
  let target = null, gesture = "", scope = "", dismissed = false, frame = 0;
  let choseFlower = false;
  const observer = new ResizeObserver(schedule);

  function clear() {
    observer.disconnect();
    target?.classList.remove("play-target");
    target = null;
    hand.remove();
  }
  function enter(key) {
    if (key === scope) return;
    clear();
    scope = key;
    dismissed = false;
  }
  function position() {
    frame = 0;
    if (!target) return;
    const box = target.getBoundingClientRect();
    const large = target.tagName === "CANVAS" || target.hasAttribute("data-ink-pad");
    const x = box.left + box.width * (large ? .5 : .75);
    const y = box.top + box.height * (large ? .55 : .68);
    const hit = document.elementFromPoint(x, y);
    hand.hidden = !hit || !target.contains(hit) || target.disabled;
    hand.style.left = Math.min(innerWidth - 28, x) + "px";
    hand.style.top = Math.min(innerHeight - 29, y) + "px";
  }
  function schedule() {
    if (target && !frame) frame = requestAnimationFrame(position);
  }
  function point(node, kind = "tap") {
    if (dismissed || !node) { clear(); return; }
    if (target === node && gesture === kind) { schedule(); return; }
    clear();
    target = node;
    gesture = kind;
    hand.dataset.gesture = kind;
    if (node.tagName !== "CANVAS") node.classList.add("play-target");
    (node.closest("dialog") || document.body).append(hand);
    observer.observe(node);
    position();
  }
  function used(e) {
    if (e.target.closest("#gamekeys .seed-packet")) choseFlower = true;
    if (!target) return;
    const root = target.closest("dialog");
    const interacted = root ? root.contains(e.target) :
      e.target.closest("#park, #gamekeys, #pad, .actions, #balloon-levels, #cloud-picks");
    if (interacted) { dismissed = true; clear(); }
  }
  document.addEventListener("pointerdown", used, true);
  document.addEventListener("click", used, true);
  document.addEventListener("keydown", e => {
    if (["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) && target) {
      dismissed = true; clear();
    }
  });
  window.addEventListener("resize", schedule);
  document.addEventListener("scroll", schedule, true);
  function first(selector) {
    return [...document.querySelectorAll(selector)].find(el =>
      !el.disabled && !el.closest("[hidden]") && el.getClientRects().length);
  }
  return {
    panel(body) {
      if (!body.closest("dialog")?.open) return;
      const match = desks.find(([selector]) => body.querySelector(selector));
      enter("panel:" + (match?.[0] || ""));
      point(match && first(match[0]), match?.[1]);
    },
    scene(id, {drag, flowerAction, entryGate}) {
      if (id !== "flowercart") choseFlower = false;
      const flowerTool = flowerAction && (choseFlower || flowerAction.picture !== "sow");
      enter(flowerTool ? id + ":" + flowerAction.label : id);
      const drive = ["motor","scooter","flightlesson"].includes(id);
      document.body.classList.toggle("play-steering", drive);
      if (!id || dismissed) return;
      if (drive && first("#pad [data-dir=up]")) { point(first("#pad [data-dir=up]"), "hold"); return; }
      if (drag) {
        point(first("#park canvas"), "drag"); return;
      }
      // The cups light up to demonstrate their own sequence.
      if (id === "teatune") return;
      let preferred = choicesFirst[id] === undefined ? "" : '#gamekeys [data-choice="' + choicesFirst[id] + '"]';
      if (flowerTool) preferred = "#act";
      if (id === "fireduet") preferred = "#gamekeys .duet-cue";
      if (id === "canallock" && entryGate != null) preferred = '#gamekeys [data-choice="' + entryGate + '"]';
      if (id === "balloonride") preferred = "#balloon-levels button";
      if (id === "clouds") { point(first("#cloud-picks"), "choose"); return; }
      const node = (preferred && first(preferred)) || first("#act") || first("#gamekeys button");
      point(node);
    },
  };
}
