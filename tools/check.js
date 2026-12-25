// Run before uploading a change:  npm install  (first time only), then  npm run check
// Finds misspelt or missing names across all the game files, and files left out of offline support.
const fs = require('fs');
const path = require('path');
const { Linter } = require('eslint');
const globals = require('globals');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const scripts = [...read('index.html').matchAll(/<script src="((?:js|lib|audio)\/[^"]+)"/g)].map(m => m[1]);
const problems = [];

// the game's files share one scope in the browser, so they are checked joined together
const code = scripts.filter(f => f.startsWith('js/')).map(read).join('\n');
const found = new Linter().verify(code, {
  languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser, THREE: 'readonly', Peer: 'readonly' } },
  rules: { 'no-undef': 'error', 'no-dupe-keys': 'error', 'no-duplicate-case': 'error', 'no-unreachable': 'error', 'use-isnan': 'error', 'valid-typeof': 'error' }
});
for (const m of found) problems.push(`${m.message} (${code.split('\n')[m.line - 1].trim().slice(0, 80)})`);

const offline = read('sw.js');
for (const f of [...scripts, 'css/style.css']) {
  if (!fs.existsSync(path.join(root, f))) problems.push(`${f} is listed in index.html but missing`);
  else if (!offline.includes(`'${f}'`)) problems.push(`${f} is not in the FILES list in sw.js`);
}

console.log(problems.length ? problems.join('\n') : `All good: ${scripts.length} script files checked.`);
process.exitCode = problems.length ? 1 : 0;
