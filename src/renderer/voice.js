// Voz: lee en alto lo que pone el bocadillo con las voces de Windows. Sin internet; nada sale del equipo.
const Voice = (() => {
  const synth = window.speechSynthesis;
  let on = false, volume = 0.5, wanted = '';

  // Voz elegida en Ajustes; si no está, la primera en español; si no hay, la del sistema
  function pickVoice() {
    if (!synth) return null;
    const list = synth.getVoices();
    return list.find((v) => v.name === wanted) || list.find((v) => /^es(-|_|$)/i.test(v.lang)) || null;
  }
  // Fuera emojis y símbolos que la voz leería en voz alta
  const clean = (t) => String(t || '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/[«»"“”]/g, '')
    .replace(/\s+/g, ' ').trim();

  function speak(text, { force = false } = {}) {
    if (!synth || (!on && !force)) return;
    const t = clean(text);
    if (!t) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(t);
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-ES';
    u.pitch = 1.35;           // un poco más agudo y rápido: más robot
    u.rate = 1.08;
    u.volume = Math.max(0.05, Math.min(1, volume));
    synth.speak(u);
  }

  return {
    speak,
    get on() { return on && !!synth; },
    stop() { if (synth) synth.cancel(); },
    configure(c) {
      on = !!c.on; volume = c.volume; wanted = c.voiceName || '';
      if (!on && synth) synth.cancel();
    },
  };
})();
