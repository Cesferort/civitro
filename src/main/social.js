// Los Civitros de la misma red se avisan por difusión UDP. Nada sale de la red local.
const dgram = require('dgram');
const crypto = require('crypto');

const PORT = 41821;
const PEER_TIMEOUT = 3 * 60000;

function createSocial({ getName, enabled, onPeer, version }) {
  const id = crypto.randomBytes(6).toString('hex');
  const peers = new Map();
  let sock = null, ping = null, sweep = null;
  const lastSent = {};

  function send(type, data = {}) {
    if (!sock) return;
    // no repetir el mismo aviso en menos de 20 s
    if (type !== 'ping' && lastSent[type] && Date.now() - lastSent[type] < 20000) return;
    lastSent[type] = Date.now();
    const msg = Buffer.from(JSON.stringify({ app: 'civitro', v: 1, id, name: getName(), version, type, data }));
    sock.send(msg, PORT, '255.255.255.255', () => {});
  }

  function onMessage(buf) {
    let m;
    try { m = JSON.parse(buf.toString('utf8')); } catch { return; }
    if (!m || m.app !== 'civitro' || m.id === id || typeof m.name !== 'string') return;
    const name = m.name.slice(0, 40);
    const known = peers.has(m.id);
    peers.set(m.id, { name, last: Date.now() });
    if (m.type === 'bye') { peers.delete(m.id); onPeer('bye', name, m.data); return; }
    if (!known && m.type === 'ping') { onPeer('hello', name, {}); send('ping'); return; }
    if (m.type === 'hello') { if (!known) send('ping'); onPeer('hello', name, m.data); return; }
    if (m.type !== 'ping') onPeer(m.type, name, m.data || {});
  }

  function start() {
    if (sock || !enabled()) return;
    sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    sock.on('error', () => stop());
    sock.on('message', onMessage);
    sock.bind(PORT, () => {
      try { sock.setBroadcast(true); } catch {}
      lastSent.hello = 0;
      send('hello');
    });
    ping = setInterval(() => send('ping'), 60000);
    sweep = setInterval(() => {
      for (const [k, p] of peers) if (Date.now() - p.last > PEER_TIMEOUT) peers.delete(k);
    }, 30000);
  }
  function stop(sayBye) {
    clearInterval(ping); clearInterval(sweep);
    if (!sock) return;
    const s = sock;
    if (sayBye) { lastSent.bye = 0; send('bye'); }
    sock = null;
    setTimeout(() => { try { s.close(); } catch {} }, sayBye ? 200 : 0);
    peers.clear();
  }

  return {
    start, stop,
    send,
    peers: () => [...peers.values()].map((p) => p.name),
    restart() { stop(true); setTimeout(start, 300); },
  };
}

module.exports = { createSocial };
