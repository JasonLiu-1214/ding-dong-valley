import recordings from "./guide-recordings.json";
import {restReminder} from "./guide-lines.js";

const duration = 15 * 60 * 1000;
const storageKey = "zootopia.play-session.v1";
const familyPin = import.meta.env.MODE === "pages" ? "" : import.meta.env.VITE_FAMILY_BREAK_PIN;

// A saved wall-clock deadline survives reloads and is shared by tabs.
export function makePlayBreak({onLock, onUnlock}) {
  const dialog = document.querySelector("#play-break");
  const form = dialog.querySelector("form");
  const password = dialog.querySelector("input");
  const error = dialog.querySelector("[data-break-error]");
  if (!familyPin) {
    dialog.querySelector("label").hidden = true;
    password.hidden = true;
    password.required = false;
    error.hidden = true;
  }
  let started = false, locked = false, deadline = 0, reminder = null;

  function readDeadline() {
    try {
      const value = Number(localStorage.getItem(storageKey));
      return value > 0 && Number.isFinite(value) ? value : null;
    } catch { return null; }
  }
  function saveDeadline() {
    try { localStorage.setItem(storageKey, String(deadline)); } catch {}
  }
  function speak() {
    reminder?.pause();
    const file = recordings[restReminder];
    if (!file || document.hidden) return;
    reminder = new Audio("/audio/guide/" + file);
    reminder.play().catch(() => {});
  }
  function lock() {
    if (locked) return;
    locked = true;
    password.value = "";
    error.textContent = "";
    onLock();
    dialog.showModal();
    speak();
  }
  function check() {
    if (started && Date.now() >= deadline) lock();
    return locked;
  }
  function unlock() {
    locked = false;
    password.value = "";
    error.textContent = "";
    reminder?.pause();
    dialog.close();
    onUnlock();
  }
  dialog.addEventListener("cancel", event => event.preventDefault());
  // Password entry must never reach the game's keyboard shortcuts.
  for (const type of ["keydown", "keyup", "pointerdown", "pointerup", "click"])
    dialog.addEventListener(type, event => event.stopPropagation());
  for (const type of ["keydown", "keyup", "pointerdown", "pointerup", "click", "wheel"])
    window.addEventListener(type, event => {
      check();
      if (locked && !dialog.contains(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, {capture:true, passive:false});
  dialog.querySelector("[data-break-hear]").onclick = speak;
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (familyPin && password.value !== familyPin) {
      error.textContent = "密码不正确，请家长再试一次。";
      password.value = "";
      password.focus();
      return;
    }
    deadline = Date.now() + duration;
    saveDeadline();
    unlock();
  });
  window.addEventListener("storage", event => {
    if (!started || event.key !== storageKey || event.storageArea !== localStorage) return;
    const saved = readDeadline();
    if (!saved) return;
    deadline = saved;
    if (deadline > Date.now() && locked) unlock();
    else check();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reminder?.pause();
    else { check(); if (locked) speak(); }
  });
  window.addEventListener("pageshow", check);
  setInterval(check, 250);
  return {
    start() {
      if (started) return;
      started = true;
      deadline = readDeadline() || Date.now() + duration;
      // Clamp a future deadline to one session, including after clock changes.
      deadline = Math.min(deadline, Date.now() + duration);
      saveDeadline();
      check();
    },
    check,
    read: () => ({locked, remainingMs:started ? Math.max(0,deadline-Date.now()) : duration}),
  };
}
