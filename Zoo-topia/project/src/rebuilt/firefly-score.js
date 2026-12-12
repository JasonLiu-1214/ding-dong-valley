export const songs = [
  {
    name: "萤火问好",
    beats: [1, 2, 1, 2, 3, 1, 2, 3],
    notes: [0, 2, 1, 3, 2, 1, 3, 0],
  },
  {
    name: "溪边的雨点",
    beats: [2, 2, 1, 3, 1, 2, 2, 3],
    notes: [4, 3, 1, 2, 0, 3, 1, 0],
  },
  {
    name: "月亮摇篮",
    beats: [3, 2, 1, 1, 2, 3, 2, 3],
    notes: [0, 1, 0, 2, 3, 4, 2, 0],
  },
];
const frequencies = [523.25, 587.33, 659.25, 783.99, 880];
const sampleRate = 22050,
  sounds = new Map();
export function instrumentSample(side, pitch) {
  const key = side * 5 + pitch;
  if (sounds.has(key)) return sounds.get(key);
  const drum = side === 0,
    duration = drum ? 0.52 : 1.18,
    data = new Float32Array(Math.ceil(duration * sampleRate)),
    f = frequencies[pitch];
  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate,
      tau = Math.PI * 2,
      attack = Math.min(1, t / 0.003),
      release = Math.min(1, (data.length - i) / 90);
    // The membrane starts sharp and relaxes, while the bronze bell has long inharmonic partials.
    const body = drum
      ? 0.61 *
          Math.sin(tau * (f * 0.224 * t + 1.35 * (1 - Math.exp(-t * 38)))) *
          Math.exp(-t * 12) +
        0.21 * Math.sin(tau * f * 0.347 * t) * Math.exp(-t * 20) +
        0.08 * Math.sin(tau * 1372 * t) * Math.exp(-t * 62)
      : 0.35 * Math.sin(tau * f * t) * Math.exp(-t * 3.7) +
        0.14 * Math.sin(tau * f * 2.71 * t) * Math.exp(-t * 7.3) +
        0.09 * Math.sin(tau * f * 4.08 * t) * Math.exp(-t * 10) +
        0.033 * Math.sin(tau * f * 5.43 * t) * Math.exp(-t * 14);
    data[i] = body * attack * release;
  }
  sounds.set(key, data);
  return data;
}
export { sampleRate };
const recordingKey = "zoo-topia.firefly-duet.v1";
export function readPerformance() {
  try {
    const record = JSON.parse(localStorage.getItem(recordingKey));
    if (
      !Number.isInteger(record?.song) ||
      record.song < -1 ||
      record.song >= songs.length ||
      !Array.isArray(record.events) ||
      !record.events.length ||
      record.events.length > 64
    )
      return null;
    let last = 0;
    for (const event of record.events) {
      if (!Array.isArray(event) || event.length !== 3) return null;
      const [at, side, note] = event;
      if (
        !Number.isFinite(at) ||
        at < last ||
        at > 86400 ||
        (side !== 0 && side !== 1) ||
        !Number.isInteger(note) ||
        note < 0 ||
        note >= 5
      )
        return null;
      last = at;
    }
    return record;
  } catch {
    return null;
  }
}
export function savePerformance(record) {
  try {
    localStorage.setItem(recordingKey, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
