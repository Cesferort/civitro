// Avisos de GitHub: versión nueva de Civitro, builds que fallan o se arreglan y PR por revisar o aprobados.
// Usa el token guardado en Ajustes o, si no hay, el de la CLI de GitHub (gh auth token).
const https = require('https');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const UPDATE_REPO = 'Cesferort/civitro';
const WORK_EVERY = 5 * 60000;
const UPDATE_EVERY = 6 * 3600000;

function newer(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map(Number);
  const pb = String(b).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  }
  return false;
}

// owner/nombre del remoto de GitHub de un repo local, o null
function githubRemote(dir) {
  try {
    const conf = fs.readFileSync(path.join(dir, '.git', 'config'), 'utf8');
    const m = conf.match(/url\s*=\s*\S*github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\s*$/m);
    return m ? m[1] : null;
  } catch { return null; }
}

function createGitHub({ getToken, findRepos, version, updatesOn, workOn, onEvent }) {
  let ghToken = null, ghTokenAt = 0, login = null, user = null;
  let workTimer = null, updateTimer = null, first = true;
  const seen = { review: new Set(), approved: new Set(), runs: new Set() };
  const lastByBranch = new Map();
  let latest = null, announced = '', lastError = '';

  function cliToken() {
    if (Date.now() - ghTokenAt < 3600000) return Promise.resolve(ghToken);
    return new Promise((resolve) => {
      execFile('gh', ['auth', 'token'], { timeout: 8000, windowsHide: true }, (err, out) => {
        ghTokenAt = Date.now();
        ghToken = err ? null : String(out).trim() || null;
        resolve(ghToken);
      });
    });
  }
  async function token() { return getToken() || (await cliToken()); }

  async function api(p) {
    const t = await token();
    if (!t) throw new Error('sin token');
    return new Promise((resolve, reject) => {
      const req = https.get({
        host: 'api.github.com', path: p, timeout: 15000,
        headers: { Authorization: 'Bearer ' + t, 'User-Agent': 'civitro', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      }, (res) => {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          if (res.statusCode >= 400) return reject(new Error('GitHub ' + res.statusCode));
          try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
        });
      });
      req.on('timeout', () => req.destroy(new Error('sin respuesta')));
      req.on('error', reject);
    });
  }

  async function checkUpdate() {
    if (!updatesOn()) return;
    try {
      const r = await api(`/repos/${UPDATE_REPO}/releases/latest`);
      if (r && r.tag_name && newer(r.tag_name, version)) {
        latest = { version: r.tag_name.replace(/^v/, ''), url: r.html_url };
        if (announced !== latest.version) { announced = latest.version; onEvent('update', latest); }
      } else latest = null;
    } catch {}
  }

  // Repos con GitHub como remoto y movimiento en las últimas dos semanas, para no gastar peticiones
  function activeRepos() {
    const out = new Set();
    for (const dir of findRepos()) {
      let recent = false;
      try { recent = Date.now() - fs.statSync(path.join(dir, '.git', 'logs', 'HEAD')).mtimeMs < 14 * 864e5; } catch {}
      const r = recent && githubRemote(dir);
      if (r) out.add(r);
      if (out.size >= 15) break;
    }
    return [...out];
  }

  async function searchPRs(q) {
    const r = await api('/search/issues?per_page=30&q=' + encodeURIComponent(q));
    return (r.items || []).map((i) => ({
      id: i.id, number: i.number, title: i.title, author: i.user && i.user.login,
      repo: (i.repository_url || '').split('/').slice(-1)[0],
    }));
  }

  async function checkWork() {
    if (!workOn()) return;
    try {
      if (!login) { const u = await api('/user'); login = u.login; user = u.name || u.login; }

      const reviews = await searchPRs(`is:open is:pr archived:false review-requested:${login}`);
      if (first && reviews.length) onEvent('reviewPending', { count: reviews.length });
      for (const pr of reviews) {
        if (!seen.review.has(pr.id) && !first) onEvent('review', pr);
        seen.review.add(pr.id);
      }

      const approved = await searchPRs(`is:open is:pr archived:false author:${login} review:approved`);
      for (const pr of approved) {
        if (!seen.approved.has(pr.id) && !first) onEvent('approved', pr);
        seen.approved.add(pr.id);
      }

      for (const repo of activeRepos()) {
        const r = await api(`/repos/${repo}/actions/runs?per_page=10&actor=${encodeURIComponent(login)}`);
        const runs = (r.workflow_runs || []).filter((x) => x.status === 'completed').reverse();
        for (const run of runs) {
          if (seen.runs.has(run.id)) continue;
          seen.runs.add(run.id);
          const key = repo + '#' + run.head_branch + '#' + run.workflow_id;
          const prev = lastByBranch.get(key);
          lastByBranch.set(key, run.conclusion);
          const fresh = Date.now() - new Date(run.updated_at).getTime() < 30 * 60000;
          if (first || !fresh) continue;
          const data = { repo: repo.split('/')[1], branch: run.head_branch, name: run.name };
          if (run.conclusion === 'failure') onEvent('ci', { result: 'fail', ...data });
          else if (run.conclusion === 'success' && prev === 'failure') onEvent('ci', { result: 'fixed', ...data });
        }
      }
      first = false;
      lastError = '';
    } catch (e) {
      lastError = e.message;
    }
  }

  return {
    start() {
      this.stop();
      setTimeout(() => { checkUpdate(); checkWork(); }, 60000);
      updateTimer = setInterval(checkUpdate, UPDATE_EVERY);
      workTimer = setInterval(checkWork, WORK_EVERY);
    },
    stop() { clearInterval(updateTimer); clearInterval(workTimer); },
    // token cambiado: se vuelve a preguntar quién es y se empieza de cero sin avisar de lo antiguo
    reset() {
      login = null; user = null; first = true; ghTokenAt = 0;
      for (const s of Object.values(seen)) s.clear();
      checkUpdate(); checkWork();
    },
    latest: () => latest,
    status: () => ({ user, error: lastError }),
    checkUpdate,
  };
}

module.exports = { createGitHub, newer, githubRemote };
