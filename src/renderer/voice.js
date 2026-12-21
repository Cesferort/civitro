// Voz: lee en alto lo que pone el bocadillo. Sin internet; nada sale del equipo.
// Con Piper (voz natural) si está; si no, o si falla, con las voces de Windows.
const Voice = (() => {
  const synth = window.speechSynthesis;
  const tts = window.civitro && window.civitro.tts;
  let on = false, volume = 0.5, wanted = '', piper = false;
  let audio = null, seq = 0;

  const usePiper = () => piper && !!tts && (wanted === 'piper' || !wanted);

  // Voz de Windows elegida en Ajustes; si no está, la primera en español
  function pickVoice() {
    const list = synth ? synth.getVoices() : [];
    return list.find((v) => v.name === wanted) || list.find((v) => /^es(-|_|$)/i.test(v.lang)) || null;
  }
  // Fuera emojis y símbolos que la voz leería en voz alta
  const clean = (t) => String(t || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/[«»"“”]/g, '')
    .replace(/\s+/g, ' ').trim();

  function stop() {
    seq++;
    if (audio) { audio.pause(); audio = null; }
    if (synth) synth.cancel();
  }

  function windows(t) {
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(t);
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
    u.pitch = 1.35;           // un poco más agudo y rápido: más robot
    u.rate = 1.08;
    u.volume = Math.max(0.05, Math.min(1, volume));
    synth.speak(u);
  }

  function speak(text, { force = false } = {}) {
    if (!on && !force) return;
    const t = clean(text);
    if (!t) return;
    stop();
    if (!usePiper()) { windows(t); return; }
    const my = seq;
    tts(t).then((b64) => {
      if (my !== seq) return;                       // ya dice otra cosa
      if (!b64) { windows(t); return; }
      audio = new Audio('data:audio/wav;base64,' + b64);
      audio.preservesPitch = false;
      audio.playbackRate = 1.06;                    // un pelín más agudo, para que suene a robot
      audio.volume = Math.max(0.05, Math.min(1, volume));
      audio.play().catch(() => {});
    }).catch(() => { if (my === seq) windows(t); });
  }

  return {
    speak, stop,
    get on() { return on && (usePiper() || !!synth); },
    configure(c) {
      on = !!c.on; volume = c.volume; wanted = c.voiceName || ''; piper = !!c.piper;
      if (!on) stop();
    },
  };
})();
