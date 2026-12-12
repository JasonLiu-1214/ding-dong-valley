// Short, locally synthesized sounds. The scene owns their lifetime and the
// shared soundtrack gain owns mute; a quiet scene creates no recurring nodes.
export function makeParkAmbience(ctx, output) {
  const playing = new Set();
  let noiseBuffer,
    weather = "",
    untilCall = 0,
    stepDistance = 0,
    foot = 1,
    lastHorn = -Infinity;
  function noise() {
    if (noiseBuffer) return noiseBuffer;
    noiseBuffer = ctx.createBuffer(
      1,
      Math.round(ctx.sampleRate * 1.4),
      ctx.sampleRate,
    );
    const channel = noiseBuffer.getChannelData(0);
    let seed = 78351;
    for (let i = 0; i < channel.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      channel[i] = seed / 2147483648 - 1;
    }
    return noiseBuffer;
  }
  function voice(
    source,
    filter,
    start,
    length,
    attack,
    level,
    pan,
    offset = 0,
  ) {
    const envelope = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    envelope.gain.setValueAtTime(0.00001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.00001, start + length);
    if (filter) source.connect(filter).connect(envelope);
    else source.connect(envelope);
    envelope.connect(stereo).connect(output);
    const handle = { source, envelope };
    playing.add(handle);
    source.onended = () => {
      playing.delete(handle);
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
      stereo.disconnect();
    };
    if (source.buffer) source.start(start, offset);
    else source.start(start);
    source.stop(start + length + 0.015);
  }
  function hiss(start, length, attack, hz, endHz, q, level, pan) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = noise();
    src.loop = true;
    filter.type = "bandpass";
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz, start);
    filter.frequency.exponentialRampToValueAtTime(endHz, start + length);
    voice(src, filter, start, length, attack, level, pan, Math.random() * 0.85);
  }
  function bird(start, base, pan) {
    for (const [delay, from, to, length] of [
      [0, 0.86, 1.22, 0.13],
      [0.19, 1.17, 0.96, 0.16],
      [0.47, 0.83, 1.1, 0.12],
    ]) {
      const at = start + delay,
        src = ctx.createOscillator();
      src.type = "sine";
      src.frequency.setValueAtTime(base * from, at);
      src.frequency.exponentialRampToValueAtTime(base * to, at + length * 0.58);
      src.frequency.exponentialRampToValueAtTime(
        base * (to * 0.88),
        at + length,
      );
      voice(src, null, at, length, 0.023, 0.035, pan);
    }
  }
  function raindrop(start, pitch, pan) {
    const drop = ctx.createOscillator();
    drop.type = "sine";
    drop.frequency.setValueAtTime(pitch, start);
    drop.frequency.exponentialRampToValueAtTime(pitch * 1.75, start + 0.052);
    voice(drop, null, start, 0.115, 0.009, 0.043, pan);
  }
  function cricket(start, pan) {
    for (let i = 0; i < 3; i++) {
      const at = start + i * 0.096;
      hiss(at, 0.068, 0.012, 2950, 3310, 6, 0.049, pan);
    }
  }
  function clear() {
    const now = ctx.currentTime;
    for (const { source, envelope } of playing) {
      envelope.gain.cancelScheduledValues(now);
      envelope.gain.setTargetAtTime(0.00001, now, 0.012);
      source.stop(now + 0.055);
    }
    playing.clear();
    weather = "";
    stepDistance = 0;
  }
  function update(key, dt, walked) {
    if (weather !== key) {
      clear();
      weather = key;
      untilCall = 1.1;
    }
    if (!key) return;
    const now = ctx.currentTime;
    untilCall -= dt;
    if (untilCall <= 0) {
      untilCall = 5 + Math.random() * 4.7;
      const pan = (Math.random() - 0.5) * 1.15;
      if(key==="lockwater"){
        untilCall=.80;hiss(now,1.16,.25,860,1350,.72,.081,pan*.45);
        raindrop(now+.29,720+Math.random()*230,-pan*.35);
      }
      if(key==="steamtrain"){
        untilCall=Math.max(.13,.54/(1+walked*.39));
        if(walked>.1){
          hiss(now,untilCall*.86,.023,520+walked*62,1330,.89,.052,pan*.18);
          hiss(now+untilCall*.38,untilCall*.45,.013,980,510,1.1,.027,-pan*.16);
        }
      }
      if(key==="skates"){
        untilCall=.32;if(walked>.16){const speed=Math.min(3,walked);
          hiss(now,.41,.09,1700+speed*170,980,.92,.018+speed*.016,pan*.36);
        }
      }
      if(key==="sled"){
        const speed=Math.min(6,Math.max(0,walked));
        untilCall=.29;hiss(now,.49,.10,530+speed*139,810+speed*168,.66,.030+speed*.012,pan*.35);
      }
      if (key === "surf") {
        untilCall = 3.8 + Math.random() * 1.2;
        hiss(now, 3.4, 1.12, 480, 1020, 0.55, 0.11, pan);
        hiss(now + 1.1, 2.2, 0.32, 1560, 610, 0.81, 0.052, -pan);
      }
      if (key === "spring") bird(now, 1450 + Math.random() * 270, pan);
      if (key === "dawn") bird(now, 1900 + Math.random() * 380, pan);
      if(key==="rain"){
        untilCall=.79+Math.random()*.22;hiss(now,1.48,.37,1760,2170,.64,.037,pan*.53);
        raindrop(now+.24,1120+Math.random()*340,-pan*.8);
      }
      if (key === "rainbow") {
        raindrop(now, 640 + Math.random() * 190, pan);
        raindrop(now + 0.37, 850, pan * 0.65);
      }
      if (key === "fireflies") cricket(now, pan);
      if (key === "autumn") hiss(now, 1.5, 0.5, 1100, 2100, 0.67, 0.068, pan);
      if (key === "snow") hiss(now, 1.8, 0.68, 540, 330, 0.62, 0.042, pan);
    }
    if (!walked || (key!=="snow" && key!=="autumn")) return;
    stepDistance += walked;
    if (stepDistance < 0.73) return;
    stepDistance %= 0.73;
    foot *= -1;
    if (key === "snow") {
      hiss(now, 0.17, 0.016, 1750, 620, 0.72, 0.17, foot * 0.13);
      hiss(now + 0.026, 0.1, 0.013, 3050, 1600, 1.2, 0.07, foot * 0.14);
    } else if (key === "autumn") {
      hiss(now, 0.19, 0.018, 1480, 2400, 0.8, 0.12, foot * 0.14);
    }
  }
  function whistle() {
    const now = ctx.currentTime;
    if (now - lastHorn < 0.75) return;
    lastHorn = now;
    for (const [freq, level] of [
      [247, 0.11],
      [329, 0.07],
      [494, 0.029],
      [659, 0.018],
    ]) {
      const src = ctx.createOscillator();
      src.type = "sine";
      src.frequency.setValueAtTime(freq * 0.9, now);
      src.frequency.exponentialRampToValueAtTime(freq, now + 0.12);
      src.frequency.exponentialRampToValueAtTime(freq * 0.98, now + 0.8);
      voice(src, null, now, 0.94, 0.12, level, 0.04);
    }
    hiss(now, 0.73, 0.09, 1050, 1750, 0.7, 0.1, 0.09);
  }
  return { update, whistle, clear };
}
