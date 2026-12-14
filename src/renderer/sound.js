// Sonidos sintetizados, nada de ficheros.
const Sound = (() => {
  let ac = null, master = null;
  let enabled = true, volume = 0.5;

  function ctx() {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.connect(ac.destination);
    }
    master.gain.value = volume * 0.35;
    return ac;
  }

  function tone(type, f0, f1, dur, gain = 1, delay = 0) {
    if (!enabled || volume <= 0) return;
    const a = ctx(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    set(on, vol) { enabled = on; volume = vol; if (master) master.gain.value = vol * 0.35; },
    blip(pitch = 1) { tone('square', 520 * pitch, 470 * pitch, 0.045, 0.18); },
    boing() { tone('sine', 180, 520, 0.18, 0.7); tone('sine', 520, 260, 0.12, 0.4, 0.16); },
    jump() { tone('triangle', 260, 760, 0.22, 0.5); },
    land(h = 1) { tone('sine', 140, 55, 0.12 + 0.1 * h, 0.5 + 0.4 * h); },
    whee() { tone('sine', 400, 900, 0.3, 0.4); tone('sine', 900, 500, 0.25, 0.3, 0.28); },
    poke() { tone('square', 700, 420, 0.07, 0.25); },
    lightsOn() { [0, 0.11, 0.22].forEach((d, i) => tone('triangle', 392 * Math.pow(1.26, i), 392 * Math.pow(1.26, i), 0.18, 0.35, d)); },
    lightsOff() { [0, 0.11, 0.22].forEach((d, i) => tone('triangle', 622 / Math.pow(1.26, i), 622 / Math.pow(1.26, i), 0.18, 0.3, d)); },
    grumble() { tone('sawtooth', 160, 110, 0.25, 0.2); },
  };
})();
