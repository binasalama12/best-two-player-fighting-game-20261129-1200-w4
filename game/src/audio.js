// Cinder Bout — procedural WebAudio effects. No audio files anywhere:
// every clang and thud is an oscillator or a burst of filtered noise.

export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freqA, freqB, seconds, type, volume) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, cutoff) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    hit() { noise(0.09, 0.5, 2600); tone(190, 60, 0.1, "square", 0.25); },
    block() { tone(720, 540, 0.07, "triangle", 0.3); noise(0.04, 0.2, 4200); },
    whiff() { noise(0.07, 0.12, 1200); },
    jump() { tone(240, 520, 0.14, "sine", 0.18); },
    shoot() { tone(880, 220, 0.22, "sawtooth", 0.22); noise(0.16, 0.18, 900); },
    ko() { tone(320, 38, 0.7, "sawtooth", 0.4); noise(0.5, 0.4, 700); },
    count() { tone(660, 660, 0.09, "square", 0.2); },
    bell() { tone(1175, 1170, 0.35, "sine", 0.3); tone(1760, 1750, 0.3, "sine", 0.12); },
  };
}
