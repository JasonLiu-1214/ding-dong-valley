const installedKey = "zoo-topia.music-box-strip.v1",
  draftKey = "zoo-topia.music-box-draft.v1";
const sampleRate = 22050;
const pitches = [523.25, 587.33, 659.25, 783.99, 880],
  names = ["哆", "来", "咪", "嗦", "啦"];
const colors = ["#ab5c50", "#bd843b", "#87934b", "#548f85", "#7a74a7"];
const tempos = [76, 104, 132],
  bank = new Map();
function blank() {
  return {
    title: "兔芽的小曲",
    beats: Array(8).fill(0),
    tempo: 104,
    voice: "bell",
  };
}
function load(key) {
  try {
    const p = JSON.parse(localStorage.getItem(key));
    if (
      !p ||
      !Array.isArray(p.beats) ||
      p.beats.length !== 8 ||
      !p.beats.every((n) => Number.isInteger(n) && n >= 0 && n < 32)
    )
      return null;
    return {
      title: typeof p.title === "string" ? p.title.slice(0, 28) : blank().title,
      beats: p.beats,
      tempo: tempos.includes(p.tempo) ? p.tempo : 104,
      voice: p.voice === "wood" ? "wood" : "bell",
    };
  } catch {
    return null;
  }
}
function wave(note, voice) {
  const key = voice + note;
  if (bank.has(key)) return bank.get(key);
  const wood = voice === "wood",
    length = wood ? 0.67 : 1.4,
    n = Math.ceil(sampleRate * length),
    pcm = new Float32Array(n),
    hz = pitches[note];
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate,
      p = t * hz * Math.PI * 2,
      attack = Math.min(1, t / 0.007),
      tail = Math.min(1, (length - t) / 0.04);
    const a = Math.sin(p) * Math.exp(-t * (wood ? 8.8 : 4.1));
    const b =
      Math.sin(p * (wood ? 3.01 : 2.012)) * Math.exp(-t * (wood ? 23 : 6.7));
    const c =
      Math.sin(p * (wood ? 5.04 : 4.075)) * Math.exp(-t * (wood ? 39 : 10.4));
    pcm[i] = (a * 0.39 + b * (wood ? 0.14 : 0.095) + c * 0.042) * attack * tail;
  }
  bank.set(key, pcm);
  return pcm;
}
function render(score) {
  const step = 60 / score.tempo / 2,
    tail = score.voice === "wood" ? 0.67 : 1.4;
  const samples = new Float32Array(Math.ceil(sampleRate * (7 * step + tail)));
  score.beats.forEach((mask, i) => {
    const notes = pitches.map((_, j) => j).filter((j) => mask & (1 << j));
    if (!notes.length) return;
    const gain = 0.73 / Math.sqrt(notes.length),
      offset = Math.round(i * step * sampleRate);
    for (const j of notes) {
      const note = wave(j, score.voice);
      for (let k = 0; k < note.length && k + offset < samples.length; k++)
        samples[k + offset] += note[k] * gain;
    }
  });
  return samples;
}
function wavBlob(samples) {
  const bytes = new ArrayBuffer(44 + samples.length * 2),
    v = new DataView(bytes);
  function label(at, str) {
    for (let i = 0; i < str.length; i++) v.setUint8(at + i, str.charCodeAt(i));
  }
  label(0, "RIFF");
  v.setUint32(4, bytes.byteLength - 8, true);
  label(8, "WAVE");
  label(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  label(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++)
    v.setInt16(
      44 + i * 2,
      Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767),
      true,
    );
  return new Blob([bytes], { type: "audio/wav" });
}
export function makePaperStudio({ showPanel, music, stamp }) {
  let stopTransport = null,
    roomPlayer = null;
  function stop() {
    stopTransport?.();
    stopTransport = null;
  }
  function stopRoom() {
    roomPlayer?.();
    roomPlayer = null;
  }
  function installed() {
    stopRoom();
    const song = load(installedKey);
    if (!song || !song.beats.some(Boolean)) return null;
    const samples = render(song);
    roomPlayer = music.paper(samples, sampleRate);
    return { title: song.title, duration: samples.length / sampleRate };
  }
  function open() {
    stopRoom();
    let score = load(draftKey) || load(installedKey) || blank();
    const undo = [];
    showPanel(
      "纸带八音盒",
      `<div class="paper-studio">
      <div class="paper-title"><label>曲名 <input maxlength="28" aria-label="曲名"></label><button data-paper-listen></button></div>
      <div class="paper-reel"><div class="paper-score" role="group" aria-label="八拍打孔纸带"></div></div>
      <div class="paper-settings"><label>音色 <select aria-label="音色"><option value="bell">风铃</option><option value="wood">木琴</option></select></label>
      <label>速度 <select aria-label="速度"><option value="76">慢慢走</option><option value="104">轻轻跳</option><option value="132">小跑步</option></select></label>
      <button data-paper-undo>撤一笔</button></div>
      <div class="camera-tools"><button class="primary" data-paper-save>装进音乐盒</button><button data-paper-file>保存乐曲</button><button data-paper-unmute>打开声音</button></div>
      <p class="photo-message" role="status">点格子打孔，同一拍可以放几个音。</p></div>`,
    );
    const root = document.querySelector(".paper-studio"),
      grid = root.querySelector(".paper-score"),
      title = root.querySelector("[aria-label=曲名]"),
      voice = root.querySelector("[aria-label=音色]"),
      tempo = root.querySelector("[aria-label=速度]"),
      status = root.querySelector("[role=status]");
    const undoBtn = root.querySelector("[data-paper-undo]"),
      listen = root.querySelector("[data-paper-listen]"),
      save = root.querySelector("[data-paper-save]"),
      file = root.querySelector("[data-paper-file]"),
      unmute = root.querySelector("[data-paper-unmute]");
    let timer = 0,
      playing = false,
      beat = -1,
      stopSource = null,
      focused = 0;
    const cells = [],
      headers = [];
    const spacer = document.createElement("span");
    grid.append(spacer);
    for (let i = 0; i < 8; i++) {
      const n = document.createElement("span");
      n.textContent = i + 1;
      n.className = "beat-number";
      grid.append(n);
      headers.push(n);
    }
    for (let row = 4; row >= 0; row--) {
      const label = document.createElement("span");
      label.className = "note-name";
      label.textContent = names[row];
      label.style.setProperty("--pitch", colors[row]);
      grid.append(label);
      for (let col = 0; col < 8; col++) {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.beat = col;
        b.dataset.pitch = row;
        b.style.setProperty("--pitch", colors[row]);
        b.setAttribute("aria-label", "第" + (col + 1) + "拍，" + names[row]);
        b.tabIndex = -1;
        b.onclick = () => {
          halt();
          undo.push(score.beats.slice());
          if (undo.length > 40) undo.shift();
          score.beats[col] ^= 1 << row;
          if (score.beats[col] & (1 << row))
            stopSource = music.paper(wave(row, score.voice), sampleRate);
          changed();
        };
        b.onfocus = () => {
          cells[focused]?.setAttribute("tabindex", "-1");
          focused = cells.indexOf(b);
          b.tabIndex = 0;
        };
        grid.append(b);
        cells.push(b);
      }
    }
    cells[0].tabIndex = 0;
    grid.onkeydown = (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[
        e.key
      ];
      if (!d) return;
      e.preventDefault();
      const next = Math.max(0, Math.min(39, focused + d));
      if (Math.abs(d) !== 1 || Math.floor(next / 8) === Math.floor(focused / 8))
        cells[next].focus();
    };
    function paint() {
      title.value = score.title;
      voice.value = score.voice;
      tempo.value = score.tempo;
      for (const b of cells) {
        b.setAttribute(
          "aria-pressed",
          String(
            !!(
              score.beats[Number(b.dataset.beat)] &
              (1 << Number(b.dataset.pitch))
            ),
          ),
        );
      }
      undoBtn.disabled = !undo.length;
      save.disabled =
        file.disabled =
        listen.disabled =
          !score.beats.some(Boolean);
      listen.textContent = playing ? "停下来" : "听一遍";
      unmute.hidden = music.enabled;
    }
    function changed() {
      try {
        localStorage.setItem(draftKey, JSON.stringify(score));
      } catch {}
      paint();
    }
    function highlight(n) {
      if (beat === n) return;
      beat = n;
      headers.forEach((b, i) => b.classList.toggle("sounding", i === n));
      for (const cell of cells)
        cell.classList.toggle("sounding", Number(cell.dataset.beat) === n);
    }
    function halt() {
      cancelAnimationFrame(timer);
      stopSource?.();
      stopSource = null;
      playing = false;
      highlight(-1);
      listen.textContent = "听一遍";
    }
    stopTransport = halt;
    listen.onclick = () => {
      if (playing) {
        halt();
        return;
      }
      halt();
      playing = true;
      paint();
      const clip = render(score),
        start = performance.now(),
        step = 30000 / score.tempo;
      stopSource = music.paper(clip, sampleRate);
      function tick(now) {
        if (!root.isConnected || document.hidden) {
          halt();
          return;
        }
        const elapsed = now - start;
        if (elapsed >= (clip.length / sampleRate) * 1000) {
          halt();
          return;
        }
        const index = Math.floor(Math.max(0, elapsed) / step);
        highlight(index < 8 ? index : -1);
        timer = requestAnimationFrame(tick);
      }
      tick(start);
    };
    title.oninput = () => {
      score.title = title.value;
      try {
        localStorage.setItem(draftKey, JSON.stringify(score));
      } catch {}
    };
    voice.onchange = () => {
      halt();
      score.voice = voice.value;
      changed();
    };
    tempo.onchange = () => {
      halt();
      score.tempo = Number(tempo.value);
      changed();
    };
    undoBtn.onclick = () => {
      halt();
      if (undo.length) {
        score.beats = undo.pop();
        changed();
      }
    };
    unmute.onclick = async () => {
      await music.enable(true);
      if (root.isConnected) paint();
    };
    save.onclick = () => {
      score.title = score.title.trim() || blank().title;
      try {
        localStorage.setItem(installedKey, JSON.stringify(score));
        changed();
        stamp("composer");
        status.textContent =
          "《" + score.title + "》装好了，转动客厅的音乐盒就能听到。";
      } catch {
        status.textContent = "这台设备暂时存不进音乐盒，可以先保存乐曲。";
      }
    };
    file.onclick = () => {
      const url = URL.createObjectURL(wavBlob(render(score))),
        a = document.createElement("a");
      a.href = url;
      a.download = "风铃谷 · Ding-Dong Valley-" + (score.title.trim() || blank().title) + ".wav";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    };
    paint();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopTransport?.();
      stopRoom();
    }
  });
  return { open, stop, stopRoom, installed };
}
