const CITIES = [
  ['A Coruña', 43.3623, -8.4115], ['Albacete', 38.9943, -1.8585], ['Alicante', 38.3452, -0.4810],
  ['Almería', 36.8340, -2.4637], ['Badajoz', 38.8794, -6.9707], ['Barcelona', 41.3874, 2.1686],
  ['Bilbao', 43.2630, -2.9350], ['Burgos', 42.3439, -3.6969], ['Cáceres', 39.4753, -6.3724],
  ['Cádiz', 36.5271, -6.2886], ['Castellón', 39.9864, -0.0513], ['Ciudad Real', 38.9848, -3.9274],
  ['Córdoba', 37.8882, -4.7794], ['Cuenca', 40.0704, -2.1374], ['Girona', 41.9794, 2.8214],
  ['Granada', 37.1773, -3.5986], ['Guadalajara', 40.6333, -3.1667], ['Huelva', 37.2614, -6.9447],
  ['Huesca', 42.1401, -0.4089], ['Jaén', 37.7796, -3.7849], ['Las Palmas', 28.1235, -15.4363],
  ['León', 42.5987, -5.5671], ['Lleida', 41.6176, 0.6200], ['Logroño', 42.4627, -2.4449],
  ['Lugo', 43.0097, -7.5560], ['Madrid', 40.4168, -3.7038], ['Málaga', 36.7213, -4.4214],
  ['Murcia', 37.9922, -1.1307], ['Ourense', 42.3358, -7.8639], ['Oviedo', 43.3614, -5.8494],
  ['Palencia', 42.0095, -4.5288], ['Palma', 39.5696, 2.6502], ['Pamplona', 42.8125, -1.6458],
  ['Pontevedra', 42.4310, -8.6444], ['Salamanca', 40.9701, -5.6635], ['San Sebastián', 43.3183, -1.9812],
  ['Santa Cruz de Tenerife', 28.4636, -16.2518], ['Santander', 43.4623, -3.8100], ['Santiago de Compostela', 42.8782, -8.5448],
  ['Segovia', 40.9429, -4.1088], ['Sevilla', 37.3891, -5.9845], ['Soria', 41.7666, -2.4790],
  ['Tarragona', 41.1189, 1.2445], ['Teruel', 40.3457, -1.1065], ['Toledo', 39.8628, -4.0273],
  ['Valencia', 39.4699, -0.3763], ['Valladolid', 41.6523, -4.7245], ['Vigo', 42.2406, -8.7207],
  ['Vitoria', 42.8467, -2.6716], ['Zamora', 41.5034, -5.7467], ['Zaragoza', 41.6488, -0.8891],
];

const $ = (id) => document.getElementById(id);
const set = (patch) => window.ajustes.set(patch);
const citySel = $('city');
let roots0 = null;

for (const [name] of CITIES) citySel.add(new Option(name, name));
citySel.add(new Option('Otro (coordenadas)', ''));

// Voces de Windows: primero las de español. Llegan tarde, así que se rellenan también al avisar el sistema.
// Piper (natural) va primero si está instalado; vacío = Piper o, si no, la primera de Windows en español.
let voiceName0 = '', piper0 = false;
function fillVoices() {
  const sel = $('voiceName');
  const list = (window.speechSynthesis ? speechSynthesis.getVoices() : [])
    .slice().sort((a, b) => (/^es/i.test(b.lang) - /^es/i.test(a.lang)) || a.name.localeCompare(b.name));
  const extra = piper0 ? 2 : 1;
  if (sel.options.length !== list.length + extra) {   // no rehacer la lista en cada refresco: cerraría el desplegable
    sel.innerHTML = '';
    sel.add(new Option(piper0 ? 'Automática (Piper)' : 'La primera en español', ''));
    if (piper0) sel.add(new Option('Piper: voz natural (davefx)', 'piper'));
    for (const v of list) sel.add(new Option(`Windows: ${v.name} (${v.lang})`, v.name));
  }
  const known = voiceName0 === 'piper' ? piper0 : list.some((v) => v.name === voiceName0);
  if (document.activeElement !== sel) sel.value = known ? voiceName0 : '';
  $('voiceText').textContent = piper0
    ? 'Piper suena más natural y funciona sin internet. Se calla en reuniones, en silencio y durante el pomodoro. La primera frase tarda unos segundos.'
    : list.some((v) => /^es/i.test(v.lang))
      ? 'Usa las voces de Windows, sin internet. Se calla en reuniones, en silencio y durante el pomodoro.'
      : 'No hay voces en español en este equipo. Se añaden en Configuración → Hora e idioma → Voz.';
}
if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', fillVoices);

function render(c) {
  $('size').value = c.size; $('sizeVal').textContent = Math.round(c.size * 100) + ' %';
  for (const k of ['onTop', 'rainbow', 'walk', 'climb', 'hideFullscreen', 'watchApps', 'sound', 'seasonal', 'hotkey', 'social', 'chat', 'gitWatch', 'updates', 'ghWatch', 'petNeeds', 'sysWatch', 'clipWatch']) $(k).checked = !!c[k];
  $('chatRow').classList.toggle('dis', !c.social);
  if (document.activeElement !== $('birthday')) $('birthday').value = c.birthday ? `${new Date().getFullYear()}-${c.birthday}` : '';
  if (document.activeElement !== $('leaveFriday')) $('leaveFriday').value = c.leaveFriday || '15:00';
  if (document.activeElement !== $('breakMins')) $('breakMins').value = c.breakMins;
  if (document.activeElement !== $('pomoWork')) $('pomoWork').value = c.pomoWork;
  if (document.activeElement !== $('pomoBreak')) $('pomoBreak').value = c.pomoBreak;
  const gh = c.github || {};
  $('ghText').textContent = gh.user ? `Conectado como ${gh.user}.` + (gh.latest ? ` Hay una versión nueva: ${gh.latest.version}.` : '')
    : gh.error === 'sin token' ? 'Sin token. Si tienes la CLI de GitHub (gh) con sesión iniciada, se usa la suya. Si no, crea uno con permiso de lectura de repositorios y acciones.'
    : gh.error ? `No se puede hablar con GitHub (${gh.error}).` : 'Se comprueba al minuto de arrancar y luego cada pocos minutos.';
  $('ghSave').textContent = gh.hasToken ? 'Cambiar' : 'Guardar';
  $('meeting').value = c.meeting;
  $('meetingText').textContent = c.inMeeting ? 'Ahora mismo hay micro o cámara en uso.' : '';
  if (c.defaultNick) $('nickname').placeholder = c.defaultNick;
  if (document.activeElement !== $('nickname')) $('nickname').value = c.nickname || '';
  $('nickRow').classList.toggle('dis', !c.social);
  const peers = c.peers || [];
  $('peersText').textContent = !c.social ? '' : peers.length ? 'En la red: ' + peers.join(', ') + '.' : 'No hay más Civitro a la vista.';
  const roots = c.gitRoots && c.gitRoots.length ? c.gitRoots : c.defaultRoots || roots0;
  if (roots) { roots0 = roots; $('rootsText').textContent = roots.join('; '); $('rootsText').title = roots.join('\n'); }
  $('rootsRow').classList.toggle('dis', !c.gitWatch);
  if (c.art) {
    $('artText').textContent = c.art.active ? 'Usando el arte por piezas de src/renderer/art.'
      : c.art.missing.length ? `Arte incompleto (faltan ${c.art.missing.length} piezas), se dibuja por código.` : 'Dibujo por código.';
  }
  if ('autostart' in c) $('autostart').checked = c.autostart;
  $('chatter').value = String(c.chatter);
  voiceName0 = c.voiceName || '';
  if ('piper' in c) piper0 = !!c.piper;
  fillVoices();
  $('voiceMode').value = c.voice ? 'voice' : 'blip';
  $('voiceRow').classList.toggle('dis', !c.voice);
  $('volume').value = c.volume;
  $('quietOn').checked = c.quiet.on; $('quietFrom').value = c.quiet.from; $('quietTo').value = c.quiet.to;
  $('quietTimes').classList.toggle('dis', !c.quiet.on);
  citySel.value = CITIES.some(([n]) => n === c.city) ? c.city : '';
  $('coords').classList.toggle('dis', citySel.value !== '');
  if (document.activeElement !== $('lat')) $('lat').value = c.lat;
  if (document.activeElement !== $('lon')) $('lon').value = c.lon;
  if (document.activeElement !== $('lightOffset')) $('lightOffset').value = c.lightOffset;
  if (c.sunTimes) $('sunText').textContent = `Hoy enciende a las ${c.sunTimes.on} y apaga a las ${c.sunTimes.off}. Ahora ${c.lights ? 'encendido' : 'apagado'}.`;
  $('lamp').classList.toggle('on', !!c.lights);
  if (c.win32 === false) { $('climbRow').classList.add('dis'); $('climb').checked = false; }
  if (c.version) $('version').textContent = `Civitro ${c.version} · Javi y César Ferreiro`;
}

window.ajustes.get().then(render);
window.ajustes.onConfig(render);

$('size').addEventListener('input', (e) => { $('sizeVal').textContent = Math.round(e.target.value * 100) + ' %'; });
$('size').addEventListener('change', (e) => set({ size: Number(e.target.value) }));
for (const k of ['onTop', 'rainbow', 'walk', 'climb', 'hideFullscreen', 'watchApps', 'sound', 'autostart', 'seasonal', 'hotkey', 'social', 'chat', 'gitWatch', 'updates', 'ghWatch', 'petNeeds', 'sysWatch', 'clipWatch']) {
  $(k).addEventListener('change', (e) => set({ [k]: e.target.checked }));
}
$('chatter').addEventListener('change', (e) => { set({ chatter: Number(e.target.value) }); window.ajustes.test('talk'); });
$('volume').addEventListener('change', (e) => set({ volume: Number(e.target.value) }));
$('testSound').addEventListener('click', () => window.ajustes.test('sound'));
$('voiceName').addEventListener('change', (e) => { voiceName0 = e.target.value; set({ voiceName: e.target.value }); window.ajustes.test('voice'); });
$('testVoice').addEventListener('click', () => window.ajustes.test('voice'));
$('voiceMode').addEventListener('change', (e) => { set({ voice: e.target.value === 'voice' }); window.ajustes.test('talk'); });
$('birthday').addEventListener('change', (e) => set({ birthday: e.target.value ? e.target.value.slice(5) : '' }));
$('leaveFriday').addEventListener('change', (e) => set({ leaveFriday: e.target.value || '15:00' }));
$('breakMins').addEventListener('change', (e) => set({ breakMins: Math.max(0, Math.min(240, Number(e.target.value) || 0)) }));
$('pomoWork').addEventListener('change', (e) => set({ pomoWork: Math.max(5, Math.min(120, Math.round(Number(e.target.value)) || 25)) }));
$('pomoBreak').addEventListener('change', (e) => set({ pomoBreak: Math.max(1, Math.min(60, Math.round(Number(e.target.value)) || 5)) }));
// Un token vacío borra el guardado
$('ghSave').addEventListener('click', async () => {
  const ok = await window.ajustes.token($('ghToken').value);
  $('ghToken').value = '';
  $('ghText').textContent = ok ? 'Guardado. Comprobando…' : 'Windows no deja cifrar el token en este equipo; no se ha guardado.';
});

function quiet() {
  set({ quiet: { on: $('quietOn').checked, from: $('quietFrom').value || '22:00', to: $('quietTo').value || '08:00' } });
  $('quietTimes').classList.toggle('dis', !$('quietOn').checked);
}
for (const id of ['quietOn', 'quietFrom', 'quietTo']) $(id).addEventListener('change', quiet);

citySel.addEventListener('change', () => {
  const c = CITIES.find(([n]) => n === citySel.value);
  $('coords').classList.toggle('dis', !!c);
  if (c) set({ city: c[0], lat: c[1], lon: c[2] });
  else set({ city: '' });
});
function coords() {
  const lat = Number($('lat').value), lon = Number($('lon').value);
  if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) set({ city: '', lat, lon });
}
$('lat').addEventListener('change', coords);
$('lon').addEventListener('change', coords);
$('lightOffset').addEventListener('change', (e) => set({ lightOffset: clampOffset(Number(e.target.value)) }));
const clampOffset = (v) => (Number.isFinite(v) ? Math.max(-60, Math.min(60, Math.round(v))) : 0);

$('meeting').addEventListener('change', (e) => set({ meeting: e.target.value }));
$('nickname').addEventListener('change', (e) => set({ nickname: e.target.value.trim() }));
$('phrases').addEventListener('click', () => window.ajustes.phrases());
$('pickRoot').addEventListener('click', async () => {
  const dir = await window.ajustes.pickFolder();
  if (dir) set({ gitRoots: [dir] });
});
