import recordings from "./guide-recordings.json";

// All recorded guides are local assets. Player-authored pages and changing
// scores can still be read by a Mandarin voice installed on the device.
export function recordedHint(text) {
  if (!text) return "";
  if (recordings[text]) return text;
  const instruction = text.replace(/^\d+\s*\/\s*\d+\s+/,"").replace(/(?:[　·]|\s)\s*\d+\s*\/\s*\d+\s*$/, "").trim();
  if (recordings[instruction]) return instruction;
  const flight = text.match(/^第\d+个彩环 · (.+)$/);
  return flight && recordings[flight[1]] ? flight[1] : "";
}

export function makeParkNarrator(onSpeaking) {
  const synth = window.speechSynthesis;
  const controls = new Map();
  let voice = null, active = null, automatic = true;
  try { automatic = localStorage.getItem("zootopia.voice-guide") !== "off"; } catch {}

  function source(text, alternative = "") {
    const clip = recordings[recordedHint(text)];
    if (clip) return {clip};
    if (recordings[alternative]) return {clip:recordings[alternative]};
    if (voice && text) return {text};
    return null;
  }
  function paint() {
    for (const [button, item] of controls) {
      if (!button.isConnected) {
        controls.delete(button);
        continue;
      }
      button.hidden = !source(item.words(), item.fallback());
      const playing = active?.button === button;
      const label = playing ? "停止播放" : item.label;
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", String(playing));
      button.title = label;
      const span = button.querySelector("span");
      if (span) span.textContent = playing ? "停一下" : item.label;
    }
  }
  function voices() {
    try {
      const local = synth?.getVoices().filter(v => v.localService &&
        /^(zh(?:[-_](?:CN|SG|TW|Hans|Hant)(?:[-_].*)?)?|cmn(?:[-_].*)?)$/i.test(v.lang) &&
        !/[-_](HK|MO)(?:[-_]|$)/i.test(v.lang));
      voice = window.SpeechSynthesisUtterance && (local?.find(v => v.default) ||
        local?.find(v => /tingting|婷婷/i.test(v.name)) || local?.[0]);
    } catch { voice = null; }
    paint();
  }
  function finish(token) {
    if (active !== token) return;
    active = null;
    onSpeaking(false);
    paint();
  }
  function stop() {
    if (!active) return;
    const token = active;
    finish(token);
    if (token.audio) token.audio.pause();
    else synth?.cancel();
  }
  function play(words, button, alternative = "", manual = true) {
    stop();
    const asset = source(words, alternative);
    if (!asset || document.hidden) return;
    const token = {button, manual};
    active = token;
    onSpeaking(true);
    paint();
    if (asset.clip) {
      const audio = new Audio("/audio/guide/" + asset.clip);
      token.audio = audio;
      audio.onended = audio.onerror = () => finish(token);
      audio.play().catch(() => finish(token));
    } else {
      const utterance = new SpeechSynthesisUtterance(asset.text);
      utterance.lang = voice.lang;
      utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onend = utterance.onerror = () => finish(token);
      try { synth.speak(utterance); } catch { finish(token); }
    }
  }
  function bind(button, label, words, fallback = () => "") {
    controls.set(button, {label, words, fallback});
    button.onclick = () => {
      if (active?.button === button) stop();
      else play(words(), button, fallback());
    };
    paint();
  }
  function announce(text, button, alternative) {
    if (automatic && text) play(text, button, alternative, false);
  }
  function setAutomatic(on) {
    automatic = on;
    if (!on) stop();
    try { localStorage.setItem("zootopia.voice-guide", on ? "on" : "off"); } catch {}
  }
  synth?.addEventListener?.("voiceschanged", voices);
  document.addEventListener("pointerdown", voices, {once:true, passive:true});
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);
  voices();
  return {
    bind, stop, announce, paint, setAutomatic,
    stopWithin(root) { if (active?.button && root.contains(active.button)) stop(); },
    get automatic() { return automatic; },
    get readingManually() { return !!active?.manual; },
  };
}
