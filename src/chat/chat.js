// Caja para escribir un mensaje a los demás Civitro
const $ = (id) => document.getElementById(id);
const text = $('text');

function send() {
  const t = text.value.trim();
  if (!t) return;
  window.chat.send(t);
  text.value = '';
}

text.addEventListener('input', () => { $('count').textContent = `${text.value.length} / 140 · Intro envía, Esc cierra`; });
text.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  if (e.key === 'Escape') window.chat.close();
});
$('send').addEventListener('click', send);
$('cancel').addEventListener('click', () => window.chat.close());
window.chat.onFocus(() => text.focus());
text.focus();
