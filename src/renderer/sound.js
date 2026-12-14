// Sonidos sintetizados. Si existe src/renderer/sounds/<nombre>.ogg|wav|mp3, se usa ese archivo.
const Sound = (() => {
  let ac = null, master = null, noiseBuf = null;
  let enabled = true, volume = 0.5;
  let files = {};

  function ctx() {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createDynamicsCompressor();
      const g = ac.createGain();
      master.connect(g).connect(ac.destination);
      master.out = g;
    }
    master.out.gain.value = volume * 0.4;
    return ac;
  }
  const on = () => enabled && volume > 0;

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // Oscilador con un poco de FM para que no suene a pitido de microondas
  function tone(type, f0, f1, dur, gain = 1, delay = 0, fm = 0) {
    const a = ctx(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (fm) {
      const m = a.createOscillator(), mg = a.createGain();
      m.frequency.value = f0 * 2.01; mg.gain.value = f0 * fm;
      m.connect(mg).connect(o.frequency);
      m.start(t); m.stop(t + dur + 0.02);
    }
    env(g, t, 0.008, gain, dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, gain, f0, f1, q = 1, delay = 0) {
    const a = ctx(), t = a.currentTime + delay;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.01, gain, dur);
    s.connect(f).connect(g).connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  function playFile(name) {
    const a = new Audio(files[name]);
    a.volume = Math.min(1, volume);
    a.play().catch(() => { delete files[name]; });
  }

  const synth = {
    blip: (p = 1) => tone('square', 520 * p, 480 * p, 0.04, 0.12, 0, 0.3),
    boing: () => { tone('sine', 160, 540, 0.17, 0.7, 0, 0.5); tone('sine', 540, 250, 0.14, 0.4, 0.15); },
    jump: () => { tone('triangle', 240, 800, 0.2, 0.45, 0, 0.2); noise(0.18, 0.08, 800, 3000, 2); },
    land: (h = 1) => { tone('sine', 150, 50, 0.12 + 0.12 * h, 0.5 + 0.4 * h); noise(0.08 + 0.06 * h, 0.15 * h, 400, 120, 1.5); },
    whee: () => { tone('sine', 380, 950, 0.3, 0.35, 0, 0.4); tone('sine', 950, 480, 0.25, 0.28, 0.28, 0.4); },
    poke: () => { tone('square', 720, 420, 0.06, 0.2, 0, 0.6); noise(0.04, 0.1, 2500, 1500, 3); },
    lightsOn: () => {
      noise(0.5, 0.05, 6000, 4000, 4);                       // zumbido del cebador
      [0, 0.12, 0.24].forEach((d, i) => tone('triangle', 392 * Math.pow(1.26, i), 392 * Math.pow(1.26, i), 0.22, 0.3, 0.5 + d, 0.15));
    },
    lightsOff: () => [0, 0.11, 0.22].forEach((d, i) => tone('triangle', 622 / Math.pow(1.26, i), 622 / Math.pow(1.26, i), 0.2, 0.28, d, 0.15)),
    grumble: () => { tone('sawtooth', 160, 100, 0.3, 0.18, 0, 0.8); },
    sneeze: () => { tone('sine', 300, 600, 0.25, 0.2); noise(0.35, 0.35, 3000, 900, 0.8, 0.28); },
    yawn: () => { tone('sawtooth', 320, 160, 0.9, 0.12, 0, 0.2); noise(0.8, 0.05, 900, 300, 1); },
    trip: () => { tone('square', 500, 200, 0.12, 0.2, 0, 0.5); tone('sine', 120, 60, 0.15, 0.4, 0.12); },
    tick: () => noise(0.03, 0.2, 4000, 3500, 6),
    ping: () => { tone('sine', 880, 880, 0.15, 0.25); tone('sine', 1320, 1320, 0.2, 0.2, 0.12); },
  };

  const api = {
    set(isOn, vol) { enabled = isOn; volume = vol; if (master) master.out.gain.value = vol * 0.4; },
    setFiles(f) { files = { ...f }; },
  };
  for (const name of Object.keys(synth)) {
    api[name] = (...args) => {
      if (!on()) return;
      if (files[name]) playFile(name); else synth[name](...args);
    };
  }
  return api;
})();
