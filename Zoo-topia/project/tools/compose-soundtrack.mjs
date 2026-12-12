// Original miniature scores. Each row is a bar, written as pitch:beat-length.
// The echo tail wraps into the opening beat so the park can loop between phrases.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const out = fileURLToPath(new URL("../public/audio/", import.meta.url));
mkdirSync(out, { recursive: true });
const scores = [
  {
    id: "meadow",
    bpm: 108,
    beats: 3,
    lead: "flute",
    back: "harp",
    key: 0,
    melody: [
      "E5:1 G5:.5 A5:.5 G5:1",
      "D5:1.5 E5:.5 B4:1",
      "C5:.5 E5:.5 G5:1 E5:1",
      "D5:2 -:1",
      "A4:1 C5:.5 D5:.5 E5:1",
      "G5:1.5 E5:.5 D5:1",
      "C5:1 A4:1 D5:1",
      "G4:2 -:1",
      "E5:1 G5:.5 A5:.5 C6:1",
      "B5:.5 A5:.5 G5:1 D5:1",
      "F5:1 E5:.5 D5:.5 C5:1",
      "E5:2 -:1",
      "A5:.5 G5:.5 E5:1 C5:1",
      "F5:1 A5:.5 G5:.5 F5:1",
      "D5:1 E5:.5 D5:.5 B4:1",
      "C5:2.5 -:.5",
    ],
    chords: [
      "C",
      "G",
      "Am",
      "G",
      "F",
      "C",
      "Dm",
      "G",
      "C",
      "G",
      "F",
      "Am",
      "Am",
      "F",
      "G",
      "C",
    ],
  },
  {
    id: "parlour",
    bpm: 82,
    beats: 3,
    lead: "felt",
    back: "bell",
    key: 2,
    melody: [
      "G4:.5 C5:.5 E5:1 G5:1",
      "F5:1.5 D5:.5 A4:1",
      "E5:1 C5:.5 B4:.5 A4:1",
      "D5:2 -:1",
      "C5:1 E5:1 A5:1",
      "G5:1.5 E5:.5 C5:1",
      "D5:.5 F5:.5 E5:1 B4:1",
      "C5:2.5 -:.5",
      "A4:.5 C5:.5 F5:1 A5:1",
      "G5:1 E5:.5 G5:.5 C6:1",
      "B5:1 A5:.5 F5:.5 D5:1",
      "G5:2 -:1",
      "E5:.5 C5:.5 A4:1 C5:1",
      "D5:.5 F5:.5 A5:1 F5:1",
      "E5:1 D5:1 B4:1",
      "C5:3",
    ],
    chords: [
      "C",
      "Dm",
      "Am",
      "G",
      "F",
      "C",
      "G",
      "C",
      "F",
      "C",
      "Dm",
      "G",
      "Am",
      "Dm",
      "G",
      "C",
    ],
  },
  {
    id: "roundabout",
    bpm: 128,
    beats: 3,
    lead: "reed",
    back: "harp",
    key: 5,
    melody: [
      "G4:.5 C5:.5 E5:.5 G5:.5 E5:1",
      "F5:.5 D5:.5 B4:1 D5:1",
      "E5:.5 C5:.5 A4:.5 C5:.5 E5:1",
      "G5:2 G4:1",
      "A4:.5 C5:.5 F5:1 A5:1",
      "G5:.5 E5:.5 C5:1 G4:1",
      "D5:1 B4:1 D5:1",
      "C5:2 -:1",
      "E5:.5 G5:.5 C6:1 B5:1",
      "A5:1 F5:1 D5:1",
      "G5:.5 E5:.5 G5:1 A5:1",
      "B5:2 G5:1",
      "A5:.5 F5:.5 C5:1 A4:1",
      "E5:.5 G5:.5 C6:1 G5:1",
      "F5:.5 D5:.5 B4:1 D5:1",
      "C5:2.5 -:.5",
    ],
    chords: [
      "C",
      "G",
      "Am",
      "G",
      "F",
      "C",
      "G",
      "C",
      "C",
      "Dm",
      "C",
      "G",
      "F",
      "C",
      "G",
      "C",
    ],
  },
  {
    id: "lanterns",
    bpm: 70,
    beats: 3,
    lead: "bell",
    back: "pillow",
    key: -2,
    melody: [
      "E5:2 G5:1",
      "A5:1.5 G5:.5 E5:1",
      "D5:2 B4:1",
      "C5:2.5 -:.5",
      "A4:1 C5:2",
      "G4:1 E5:2",
      "D5:1.5 B4:.5 G4:1",
      "C5:2 -:1",
      "G5:2 A5:1",
      "C6:1.5 A5:.5 G5:1",
      "F5:2 D5:1",
      "E5:2 -:1",
      "C5:1 A4:2",
      "D5:1 F5:2",
      "E5:1 D5:1 B4:1",
      "C5:3",
    ],
    chords: [
      "C",
      "F",
      "G",
      "Am",
      "F",
      "C",
      "G",
      "C",
      "Am",
      "F",
      "Dm",
      "Am",
      "F",
      "Dm",
      "G",
      "C",
    ],
  },
];
const hz = (n) => 440 * 2 ** ((n - 69) / 12),
  notes = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 },
  triads = {
    C: [48, 52, 55],
    G: [43, 47, 50],
    Am: [45, 48, 52],
    F: [41, 45, 48],
    Dm: [50, 53, 57],
  };
const sr = 32000,
  pi = 2 * Math.PI;
for (const score of scores) {
  const beat = 60 / score.bpm,
    N = Math.round(sr * beat * score.beats * score.melody.length),
    L = new Float32Array(N),
    R = new Float32Array(N);
  let idx = 0;
  function voice(note, start, beats, volume, pan, instrument) {
    const f = hz(note + score.key),
      len = beat * beats,
      dec =
        instrument === "bell"
          ? 0.54
          : instrument === "harp"
            ? 0.32
            : instrument === "felt"
              ? 0.48
              : 0.22;
    const sustain = ["pillow", "flute", "reed"].includes(instrument),
      duration = len + (sustain ? 0.18 : dec * 3.2),
      phase = idx++ * 0.72;
    const attack = {
      flute: 0.068,
      pillow: 0.14,
      reed: 0.034,
      felt: 0.006,
      harp: 0.005,
      bell: 0.009,
      bass: 0.013,
    }[instrument];
    const base = Math.round(start * beat * sr),
      left = volume * Math.sqrt((1 - pan) / 2),
      right = volume * Math.sqrt((1 + pan) / 2);
    for (let i = 0; i < sr * duration; i++) {
      const t = i / sr,
        a = pi * t * f,
        v = 0.0016 * Math.sin(t * pi * 4.9 + phase) * Math.min(1, t * 4);
      let env = 1 - Math.exp(-t / attack),
        x;
      if (sustain) {
        env *=
          Math.exp(-Math.max(0, t - len) * 25) *
          (0.89 + 0.11 * Math.cos(t * 8 + phase));
        const b = a + v * f * 0.5;
        if (instrument === "flute")
          x =
            0.86 * Math.sin(b) +
            0.16 * Math.sin(2 * b) +
            0.055 * Math.sin(3 * b + 0.1);
        else if (instrument === "pillow")
          x =
            0.5 * Math.sin(b) +
            0.29 * Math.sin(a * 1.002) +
            0.13 * Math.sin(b * 2) +
            0.07 * Math.sin(b * 3);
        else
          x =
            0.68 * Math.sin(b) +
            0.17 * Math.sin(2 * b) +
            0.16 * Math.sin(3 * b) +
            0.055 * Math.sin(5 * b);
      } else {
        env *=
          Math.exp(-t / (instrument === "bass" ? 0.36 : dec)) *
          Math.exp(-Math.max(0, t - len) * 3);
        if (instrument === "bell")
          x =
            0.8 * Math.sin(a) +
            0.36 * Math.exp(-t * 4) * Math.sin(a * 2.004) +
            0.22 * Math.exp(-t * 6) * Math.sin(a * 3.97) +
            0.13 * Math.exp(-t * 8) * Math.sin(a * 5.42);
        else
          x =
            0.78 * Math.sin(a) +
            0.31 * Math.exp(-t * 3) * Math.sin(a * 2.002) +
            0.16 * Math.exp(-t * 5) * Math.sin(a * 3.006) +
            0.075 * Math.exp(-t * 8) * Math.sin(5 * a);
      }
      const at = (base + i) % N;
      L[at] += x * env * left;
      R[at] += x * env * right;
    }
  }
  score.melody.forEach((bar, j) => {
    const chords = triads[score.chords[j]],
      base = j * 3;
    let offset = 0;
    bar.split(" ").forEach((tok) => {
      const [pitch, dur] = tok.split(":"),
        d = Number(dur);
      if (pitch !== "-")
        voice(
          notes[pitch[0]] + 12 * (Number(pitch[1]) + 1),
          base + offset,
          d * 0.89,
          0.22 * (1 + 0.06 * Math.sin(j + offset)),
          -0.07,
          score.lead,
        );
      offset += d;
    });
    voice(chords[0] - 12, base, 1.65, 0.155, -0.05, "bass");
    if (score.back === "pillow") {
      chords.forEach((n, i) =>
        voice(n + 12, base + i * 0.032, 2.75, 0.055, (i - 1) * 0.55, "pillow"),
      );
      voice(chords[2] + 24, base + 2.46, 0.48, 0.055, 0.52, "harp");
    } else
      for (let b = 0; b < 5; b++) {
        const n = chords[(b + (j % 2)) % 3] + (b % 2 ? 24 : 12);
        voice(
          n,
          base + 0.5 + b * 0.5,
          0.54,
          score.back === "bell" ? 0.064 : 0.093,
          b % 2 ? 0.43 : -0.45,
          score.back,
        );
      }
  });
  const tail = [
    [0.052, 0.1],
    [0.083, 0.093],
    [0.139, 0.074],
    [0.194, 0.056],
    [0.273, 0.034],
    [0.392, 0.024],
  ];
  const buf = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    let l = L[i],
      r = R[i];
    for (const [t, g] of tail) {
      const j = (N + i - Math.round(t * sr)) % N;
      l += R[j] * g;
      r += L[(j + 137) % N] * g;
    }
    buf.writeInt16LE(Math.round(Math.tanh(l * 1.7) * 29000), i * 4);
    buf.writeInt16LE(Math.round(Math.tanh(r * 1.7) * 29000), i * 4 + 2);
  }
  const result = spawnSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "s16le",
      "-ar",
      String(sr),
      "-ac",
      "2",
      "-i",
      "pipe:0",
      "-c:a",
      "aac",
      "-b:a",
      "112k",
      "-movflags",
      "+faststart",
      out + score.id + ".m4a",
    ],
    { input: buf },
  );
  if (result.status !== 0) throw Error(result.stderr.toString());
  console.log(score.id, (N / sr).toFixed(2) + "s");
}
