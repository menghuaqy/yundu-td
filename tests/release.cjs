const { standalone } = require('../tools/build.cjs');
const { file, read, game, source, simulation, audio, particles, textures } = require('../tools/project.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const html = standalone();
// A later declaration in the single-file build silently replaces a same-named function.
const functions = [...source(game).matchAll(/^function (\w+)\(/gm)].map((m) => m[1]);
assert.deepEqual(
  functions.filter((n, i) => functions.indexOf(n) !== i),
  [],
  'Conflicting game functions'
);
assert(html === read('docs/index.html'), 'Rebuild the Pages artifact with node tools/build.cjs');
assert.deepEqual(fs.readdirSync(file('docs')).sort(), ['.nojekyll', 'index.html']);
assert(!/window\.qa|BaiduSyncdisk|[\\/]Users[\\/]|localhost:\d+|cpolar\.cn|chatgpt\.site/.test(html));
assert(!/<(?:script|link|audio)\b[^>]*(?:src|href)="(?!data:)/i.test(html));
assert(!/url\(\s*['"]?(?!data:)[^)]*\)/i.test(read('src/ui/theme.css')));
assert(!/复玩种子|复制种子|商路|钱庄|copySeed|seedLabel|id="seed"/.test(html));
assert.equal((html.match(/data:audio\/[a-z]+;base64,/g) || []).length, audio.length);
assert.equal((html.match(/data:image\/webp;base64,/g) || []).length, textures.length);
assert.equal(html.split('data:image/png;base64,').length - 1, particles.length);
assert(html.includes('data:audio/mpeg;base64,'));
assert(!/合击|结对|linkPair|announceDuet|pulseLinks|resolveCombo/.test(html));
const js = fs
  .readdirSync(file('src'), { recursive: true })
  .filter((f) => f.endsWith('.js'))
  .map((f) => f.replaceAll('\\', '/').slice(0, -3));
assert.deepEqual([...game].sort(), js.sort());
assert(!/\b(?:document|window|THREE|localStorage)\b/.test(source(simulation)));
assert(html.includes(read('vendor/LICENSE.txt').trim()));
assert(!html.includes('const faceSource='));
assert(!html.includes('let look = '));
console.log('PASS standalone HTML, assets, vendor license, simulation isolation and module manifest');
