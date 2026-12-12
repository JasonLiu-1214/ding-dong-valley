import {firstStep, secondStep} from "./guide-lines.js";

const key = "zootopia.first-visit.v1";
export function makeFirstVisit(narrator) {
  const bar = document.querySelector("#first-visit");
  const menu = document.querySelector("#playmenu");
  const panel = document.querySelector("#panel");
  const replay = bar.querySelector("[data-tour-hear]");
  let done = false, step = 0;
  try { done = localStorage.getItem(key) === "done"; } catch {}
  narrator.bind(replay, "听这一步", () => step === 1 ? firstStep : secondStep);

  function display(next) {
    next = done ? 0 : next;
    if (step === next) return;
    step = next;
    bar.hidden = !step;
    menu.classList.toggle("tour-target", step === 1);
    if (!step) return;
    bar.querySelector("small").textContent = step + "/2";
    bar.querySelector("b").textContent = step === 1 ? "点手柄" : "选个游戏";
    if (step === 1) document.querySelector("header").after(bar);
    else panel.querySelector(".sheet-head").after(bar);
  }
  function finish() {
    if (done) return;
    done = true;
    try { localStorage.setItem(key, "done"); } catch {}
    narrator.stop();
    display(0);
  }
  bar.querySelector("[data-tour-close]").onclick = () => {
    narrator.setAutomatic(false);
    finish();
  };
  // Browsers require a first gesture before audio can start.
  function welcome(event) {
    if (step === 1 && !event.target.closest("button,dialog") && !document.hidden)
      narrator.announce(firstStep, replay);
  }
  document.addEventListener("click", welcome, {once:true});
  return {
    scene(aerial) { display(aerial ? 1 : 0); },
    panel(picker) { display(picker ? 2 : 0); },
    startGame() { if (step === 2) finish(); },
    restart() {
      done = false;
      try { localStorage.removeItem(key); } catch {}
      narrator.setAutomatic(true);
      display(1);
      narrator.announce(firstStep, replay);
    },
    get step() { return step; },
  };
}
