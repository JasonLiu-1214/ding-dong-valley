const profiles = {
  biplane: { base: 32, range: 43, harmonics: [.64, .42, .24, .15], air: 720, airRange: 1160, machine: .19, flow: .12 },
  floatplane: { base: 38, range: 54, harmonics: [.53, .46, .29, .17], air: 490, airRange: 1820, machine: .19, flow: .10 },
  tow: { base: 31, range: 39, harmonics: [.54, .42, .18, .06], air: 440, airRange: 990, machine: .12, flow: .12 },
  glide: { air: 430, airRange: 1850, flow: .16 },
  liner: { base: 43, range: 23, harmonics: [.7, .26, .15, .07], air: 460, airRange: 690, machine: .15, flow: .15 },
  ferry: { base: 53, range: 31, harmonics: [.54, .39, .19, .12], air: 600, airRange: 820, machine: .14, flow: .13 },
  sub: { base: 57, range: 39, harmonics: [.51, .15, .08], air: 230, airRange: 440, machine: .13, flow: .07 },
  sail: { air: 500, airRange: 1100, flow: .17 },
  oars: { air: 850, airRange: 370, flow: .18 },
};

const clamp = (value) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

export function makeVehicleAudio(ctx, output) {
  let current, noise;
  function start(kind) {
    const p = profiles[kind];
    const now = ctx.currentTime;
    const bus = ctx.createGain();
    const turbulence = ctx.createBiquadFilter();
    const flow = ctx.createGain();
    const wash = ctx.createBufferSource();
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      let seed = 12833;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
    }
    wash.buffer = noise;
    wash.loop = true;
    turbulence.type = "bandpass";
    turbulence.Q.value = .55;
    turbulence.frequency.value = p.air;
    flow.gain.value = 0;
    bus.gain.value = 0;
    wash.connect(turbulence).connect(flow).connect(bus);
    bus.connect(output);
    const nodes = [wash, turbulence, flow, bus];
    const sources = [wash];
    let engine, engineLevel, pulse;
    if (p.harmonics) {
      engine = ctx.createOscillator();
      engineLevel = ctx.createGain();
      const coefficients = new Float32Array([0, ...p.harmonics]);
      engine.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(coefficients.length), coefficients));
      engine.frequency.value = p.base;
      engineLevel.gain.value = 0;
      const vibration = ctx.createGain();
      vibration.gain.value = .87;
      pulse = ctx.createOscillator();
      pulse.frequency.value = 6;
      const depth = ctx.createGain();
      depth.gain.value = .12;
      pulse.connect(depth).connect(vibration.gain);
      engine.connect(engineLevel).connect(vibration).connect(bus);
      engine.start(now);
      pulse.start(now);
      nodes.push(engine, engineLevel, vibration, pulse, depth);
      sources.push(engine, pulse);
    }
    wash.start(now, Math.random());
    bus.gain.setTargetAtTime(1, now, .085);
    return {kind, p, bus, wash, turbulence, flow, engine, engineLevel, pulse, nodes, sources, next: 0};
  }
  function clear() {
    if (!current) return;
    const {bus, sources, nodes, wash} = current;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, .085);
    wash.onended = () => nodes.forEach(node => node.disconnect());
    for (const source of sources) source.stop(now + .38);
    current = null;
  }
  function update(kind, throttle, cabin = false) {
    if (!profiles[kind]) {
      clear();
      return;
    }
    if (current?.kind !== kind) {
      clear();
      current = start(kind);
    }
    const now = ctx.currentTime;
    const load = clamp(throttle);
    if (now < current.next) return;
    current.next = now + .04;
    const {p, turbulence, flow, engine, engineLevel, pulse} = current;
    const muffle = cabin ? .60 : 1;
    turbulence.frequency.setTargetAtTime((p.air + p.airRange * load) * muffle, now, .12);
    flow.gain.setTargetAtTime(p.flow * (.025 + .975 * load) * muffle, now, .13);
    if (engine) {
      engine.frequency.setTargetAtTime(p.base + p.range * load, now, .15);
      engineLevel.gain.setTargetAtTime(p.machine * (.17 + .83 * load) * (cabin ? .80 : 1), now, .13);
      pulse.frequency.setTargetAtTime(4 + load * 12, now, .14);
    }
  }
  function call(kind) {
    const now = ctx.currentTime;
    const sonar = kind === "sonar";
    const frequencies = sonar ? [910, 1190, 780] : [97, 146, 194, 243];
    frequencies.forEach((frequency, i) => {
      const at = now + (sonar ? i * .21 : i * .017);
      const end = at + (sonar ? .32 : 1.15);
      const source = ctx.createOscillator();
      const gain = ctx.createGain();
      source.frequency.setValueAtTime(frequency, at);
      source.frequency.exponentialRampToValueAtTime(frequency * (sonar ? .77 : .94), end);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime((sonar ? .14 : .20) / (1 + i), at + (sonar ? .014 : .12));
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      source.connect(gain).connect(output);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start(at);
      source.stop(end);
    });
  }
  return { update, clear, call };
}
