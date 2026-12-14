const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { newer, githubRemote } = require('../src/main/github');

test('comparar versiones', () => {
  assert.ok(newer('v1.4.0', '1.3.1'));
  assert.ok(newer('1.3.10', '1.3.9'));
  assert.ok(!newer('v1.3.1', '1.3.1'));
  assert.ok(!newer('1.2.9', '1.3.0'));
});

test('remoto de GitHub de un repo local', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civitro-'));
  fs.mkdirSync(path.join(dir, '.git'));
  const conf = (url) => fs.writeFileSync(path.join(dir, '.git', 'config'), `[remote "origin"]\n\turl = ${url}\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n`);
  conf('https://github.com/Dinalan/civitra-web.git');
  assert.strictEqual(githubRemote(dir), 'Dinalan/civitra-web');
  conf('git@github.com:Dinalan/civitra.api');
  assert.strictEqual(githubRemote(dir), 'Dinalan/civitra.api');
  conf('https://dev.azure.com/dinalan/x/_git/y');
  assert.strictEqual(githubRemote(dir), null);
  fs.rmSync(dir, { recursive: true });
});
