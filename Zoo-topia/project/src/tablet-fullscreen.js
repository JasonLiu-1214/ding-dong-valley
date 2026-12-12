export function setupTabletFullscreen() {
  const ipad = /iPad/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (!ipad) return;

  document.body.classList.add("ipad");
  const root = document.documentElement;
  const button = document.querySelector("#fullscreen");
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches ||
    matchMedia("(display-mode: fullscreen)").matches;
  if (installed || !request || (document.fullscreenEnabled === false && !document.webkitFullscreenEnabled)) return;

  const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  async function enter() {
    try {
      await request.call(root);
    } catch {
      // The menu still fills the available viewport when Safari declines fullscreen.
    }
  }
  function update() {
    button.hidden = Boolean(fullscreen());
  }
  button.onclick = enter;
  document.addEventListener("fullscreenchange", update);
  document.addEventListener("webkitfullscreenchange", update);
  // Safari requires a trusted gesture. The tap still performs its normal action.
  document.addEventListener("click", function firstTap(event) {
    if (!event.isTrusted || event.target.closest("input, textarea, select, [contenteditable]")) return;
    document.removeEventListener("click", firstTap, true);
    if (!fullscreen() && !button.contains(event.target)) enter();
  }, true);
  update();
}
