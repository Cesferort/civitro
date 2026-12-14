// Vigila los reflogs de los repos locales para comentar commits, merges y pushes.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

function findRepos(roots, depth = 2) {
  const out = [];
  const walk = (dir, d) => {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    if (entries.some((e) => e.name === '.git' && e.isDirectory())) { out.push(dir); return; }
    if (d <= 0) return;
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'bin' || e.name === 'obj') continue;
      walk(path.join(dir, e.name), d - 1);
    }
  };
  for (const r of roots) walk(r, depth);
  return out.slice(0, 200);
}

function lastLine(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size;
    const len = Math.min(size, 4096);
    const buf = Buffer.alloc(len);
    fs.readSync(fd, buf, 0, len, size - len);
    fs.closeSync(fd);
    const lines = buf.toString('utf8').trim().split('\n');
    return lines[lines.length - 1];
  } catch { return null; }
}

// "<viejo> <nuevo> Nombre <correo> <ts> <tz>\t<mensaje>"
function parse(line) {
  const m = line && line.match(/^([0-9a-f]{40}) ([0-9a-f]{40}) .*?\t(.*)$/);
  return m ? { old: m[1], neu: m[2], msg: m[3] } : null;
}

const isAncestor = (repo, a, b) => new Promise((res) => {
  execFile('git', ['-C', repo, 'merge-base', '--is-ancestor', a, b], { windowsHide: true, timeout: 5000 }, (err) => res(!err));
});

function classifyCommit(msg) {
  const m = msg.trim();
  if (/^revert/i.test(m)) return 'revert';
  if (/^wip\b/i.test(m)) return 'wip';
  if (/ahora s[ií]|esta vez s[ií]|por fin|definitiv/i.test(m)) return 'finally';
  if (/^(fix|arreglo|fixes|fixed|hotfix)\s*\d*\.?$/i.test(m)) return 'fix';
  if (m.length < 5 || /^(\.+|asdf+|test|prueba|cambios|changes|update|updates|commit|wip|x+)$/i.test(m)) return 'lazy';
  if (m.length > 100) return 'novel';
  return 'commit';
}

function createGitWatch({ roots, enabled, onEvent }) {
  let watchers = [], rescan = null;
  const seen = new Map();

  function handle(repo, file, isRemote) {
    const line = lastLine(file);
    if (!line || seen.get(file) === line) return;
    seen.set(file, line);
    const e = parse(line);
    if (!e) return;
    const name = path.basename(repo);
    if (isRemote) {
      if (!/update by push/.test(e.msg)) return;
      if (/^0{40}$/.test(e.old)) return onEvent('push', { repo: name, isNew: true });
      isAncestor(repo, e.old, e.neu).then((ok) => onEvent(ok ? 'push' : 'forcepush', { repo: name }));
      return;
    }
    const [kind, ...rest] = e.msg.split(': ');
    const text = rest.join(': ');
    if (kind === 'commit' || kind === 'commit (initial)') onEvent('commit', { repo: name, commitKind: classifyCommit(text) });
    else if (kind === 'commit (amend)') onEvent('amend', { repo: name });
    else if (kind.startsWith('commit (merge)') || kind.startsWith('merge')) onEvent('merge', { repo: name });
    else if (kind.startsWith('rebase') && /finish/.test(kind)) onEvent('rebase', { repo: name });
    else if (kind === 'reset' && /HEAD~|HEAD\^/.test(text)) onEvent('reset', { repo: name });
    else if (kind === 'checkout' && /moving from .* to (main|master|develop)$/.test(text)) onEvent('checkout-main', { repo: name });
  }

  // Se vigila toda la carpeta logs: refs/remotes no existe hasta el primer push.
  function watchRepo(repo) {
    const logs = path.join(repo, '.git', 'logs');
    if (!fs.existsSync(logs)) return;
    const head = path.join(logs, 'HEAD');
    if (fs.existsSync(head)) seen.set(head, lastLine(head));
    const timers = {};
    try {
      watchers.push(fs.watch(logs, { recursive: true }, (_ev, f) => {
        if (!f) return;
        const rel = f.replace(/\\/g, '/');
        const isRemote = rel.startsWith('refs/remotes/');
        if (rel !== 'HEAD' && !isRemote) return;
        const file = path.join(logs, f);
        clearTimeout(timers[file]);
        timers[file] = setTimeout(() => handle(repo, file, isRemote), 400);
      }));
    } catch {}
  }

  function start() {
    stop();
    if (!enabled()) return;
    const repos = findRepos(roots().filter((r) => r && fs.existsSync(r)));
    repos.forEach(watchRepo);
    rescan = setTimeout(start, 30 * 60000);
    return repos.length;
  }
  function stop() {
    clearTimeout(rescan);
    watchers.forEach((w) => { try { w.close(); } catch {} });
    watchers = [];
  }
  return { start, stop };
}

module.exports = { createGitWatch, classifyCommit, findRepos };
