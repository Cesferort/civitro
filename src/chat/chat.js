// Caja para escribir: mensaje a la oficina o recordatorio
const $ = (id) => document.getElementById(id);
const text = $('text');
const remind = window.chat.mode === 'remind';

text.placeholder = remind ? '¿Qué te recuerdo?' : 'Lo dirán todos los Civitro de la oficina, sin tu nombre.';
$('mins').hidden = !remind;
$('send').textContent = remind ? 'Recordar' : 'Enviar';
const count = () => { $('count').textContent = `${text.value.length} / 140` + (remind ? '' : ' · Intro envía, Esc cierra'); };
count();

function send() {
  const t = text.value.trim();
  if (!t) return;
  window.chat.send(t, remind ? { mode: 'remind', mins: Number($('mins').value) } : { mode: 'chat' });
  text.value = '';
}

text.addEventListener('input', count);
text.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  if (e.key === 'Escape') window.chat.close();
});
$('send').addEventListener('click', send);
$('cancel').addEventListener('click', () => window.chat.close());
window.chat.onFocus(() => text.focus());
text.focus();
