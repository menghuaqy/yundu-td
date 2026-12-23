const { standalone } = require('../tools/build.cjs');
const { file, read, game, source, simulation, audio, textures } = require('../tools/project.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const html = standalone();
assert(html === read('docs/index.html'), 'Rebuild the Pages artifact with node tools/build.cjs');
assert.deepEqual(fs.readdirSync(file('docs')).sort(), ['.nojekyll', 'index.html']);
assert(!/window\.qa|BaiduSyncdisk|[\\/]Users[\\/]|localhost:\d+|cpolar\.cn|chatgpt\.site/.test(html));
assert(!/<(?:script|link|audio)\b[^>]*(?:src|href)="(?!data:)/i.test(html));
assert(!/url\(\s*['"]?(?!data:)[^)]*\)/i.test(read('src/ui/theme.css')));
assert.equal((html.match(/data:audio\/[a-z]+;base64,/g) || []).length, audio.length);
assert.equal((html.match(/data:image\/webp;base64,/g) || []).length, textures.length);
const js = fs
  .readdirSync(file('src'), { recursive: true })
  .filter((f) => f.endsWith('.js'))
  .map((f) => f.replaceAll('\\', '/').slice(0, -3));
assert.deepEqual([...game].sort(), js.sort());
assert(!/\b(?:document|window|THREE|localStorage)\b/.test(source(simulation)));
assert(html.includes(read('vendor/LICENSE.txt').trim()));
console.log('PASS standalone HTML, assets, vendor license, simulation isolation and module manifest');
