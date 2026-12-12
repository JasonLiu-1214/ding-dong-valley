// Four uneven-amplitude exhaust pulses in two crank revolutions. The fundamental
// of the firing cadence is consequently RPM / 30 for this four-stroke inline four.
function exhaustWave(ctx) {
  const real = new Float32Array(97),
    imag = new Float32Array(real.length),
    pulses = [1, 0.9, 0.96, 0.87];
  for (let h = 1; h < real.length; h++) {
    const amplitude = 1 / (1 + (h / 18) ** 1.55);
    for (let i = 0; i < 4; i++) {
      const a = 2 * Math.PI * h * (i / 4 + 0.003);
      real[h] += pulses[i] * Math.cos(a) * amplitude;
      imag[h] += pulses[i] * Math.sin(a) * amplitude;
    }
  }
  return ctx.createPeriodicWave(real, imag);
}

export function startMotorcycleEngine(ctx, output, ignition) {
  const now = ctx.currentTime;
  const volume = ctx.createGain(),
    exhaust = ctx.createOscillator(),
    intake = ctx.createOscillator();
  const muffler = ctx.createBiquadFilter(),
    airbox = ctx.createBiquadFilter(),
    intakeLevel = ctx.createGain();
  const air = ctx.createBufferSource(),
    airFilter = ctx.createBiquadFilter(),
    airLevel = ctx.createGain();
  const vibration = ctx.createOscillator(),
    wobble = ctx.createGain();
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  let seed = 927413;
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[i] = seed / 2147483648 - 1;
  }
  air.buffer = noise;
  air.loop = true;
  airFilter.type = "bandpass";
  airFilter.frequency.value = 2000;
  airFilter.Q.value = 0.75;
  airLevel.gain.value = 0.025;
  air.connect(airFilter).connect(airLevel).connect(volume);
  exhaust.setPeriodicWave(exhaustWave(ctx));
  muffler.type = "lowpass";
  muffler.Q.value = 0.58;
  muffler.frequency.value = 750;
  exhaust.connect(muffler).connect(volume);
  intake.type = "sawtooth";
  airbox.type = "bandpass";
  airbox.Q.value = 1.45;
  airbox.frequency.value = 650;
  intakeLevel.gain.value = 0.12;
  intake.connect(airbox).connect(intakeLevel).connect(volume);
  vibration.frequency.value = 8.9;
  wobble.gain.value = 6;
  vibration.connect(wobble);
  wobble.connect(exhaust.detune);
  wobble.connect(intake.detune);
  const catchTime = now + (ignition ? 0.19 : 0);
  exhaust.frequency.setValueAtTime(ignition ? 3.1 : 12, now);
  exhaust.frequency.exponentialRampToValueAtTime(12, catchTime + 0.05);
  intake.frequency.value = 48;
  volume.gain.setValueAtTime(0.0001, now);
  volume.gain.exponentialRampToValueAtTime(0.15, catchTime + 0.08);
  volume.connect(output);
  const sources = [exhaust, intake, air, vibration];
  for (const s of sources) s.start(now);
  let previousSpeed = 0,
    last = now,
    stopped = false;
  return {
    update(speed, grade, coasting) {
      const t = ctx.currentTime;
      if (t < catchTime + 0.08 || stopped) return;
      const v = Math.min(1, speed / 4.6),
        dt = Math.max(0.015, t - last);
      const load = coasting
        ? 0
        : Math.min(
            1,
            Math.max(0, (speed - previousSpeed) / dt / 6) +
              v * (0.29 + Math.max(0, grade) * 0.55),
          );
      previousSpeed = speed;
      last = t;
      const rpm = 1450 + v * 2570 + load * 1500;
      exhaust.frequency.setTargetAtTime(rpm / 120, t, 0.1);
      intake.frequency.setTargetAtTime(rpm / 30, t, 0.1);
      muffler.frequency.setTargetAtTime(640 + v * 650 + load * 1250, t, 0.13);
      airbox.frequency.setTargetAtTime(450 + rpm * 0.125, t, 0.11);
      intakeLevel.gain.setTargetAtTime(0.1 + 0.26 * v + 0.21 * load, t, 0.1);
      airLevel.gain.setTargetAtTime(0.017 + load * 0.086, t, 0.12);
      volume.gain.setTargetAtTime(0.15 + 0.14 * v + 0.13 * load, t, 0.09);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const t = ctx.currentTime;
      volume.gain.cancelAndHoldAtTime(t);
      volume.gain.setTargetAtTime(0.0001, t, 0.032);
      exhaust.frequency.cancelAndHoldAtTime(t);
      exhaust.frequency.setTargetAtTime(4, t, 0.065);
      for (const s of sources) s.stop(t + 0.2);
      exhaust.onended = () => {
        for (const n of [
          ...sources,
          muffler,
          airbox,
          intakeLevel,
          airFilter,
          airLevel,
          wobble,
          volume,
        ])
          n.disconnect();
      };
    },
  };
}
