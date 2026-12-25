const fs = require('node:fs');
const { Script } = require('node:vm');
const { gzipSync } = require('node:zlib');
const { file, read, source, game, audio, particles, textures } = require('./project.cjs');

function embed(folder, name, mime) {
  const data = fs.readFileSync(file('assets', folder, name));
  if (!data.length) throw Error('Empty asset ' + name);
  return 'data:' + mime + ';base64,' + data.toString('base64');
}
function standalone() {
  const assets = {};
  for (const name of audio)
    assets[name] = embed(
      'audio',
      name,
      name.endsWith('.mp3') ? 'audio/mpeg' : name.endsWith('.wav') ? 'audio/wav' : 'audio/ogg'
    );
  for (const id of particles) assets[id + '.png'] = embed('particles', id + '.png', 'image/png');
  for (const name of textures) assets[name] = embed('textures', name + '.webp', 'image/webp');
  const script = [
    '/* ' + read('vendor/LICENSE.txt') + ' */',
    read('vendor/three.min.js'),
    ';(()=>{ "use strict";',
    'const files=' + JSON.stringify(assets) + ';',
    source(game),
    '})();',
  ].join('\n');
  new Script(script, { filename: 'game.js' });
  const template = read('src/page.html');
  for (const tag of ['<!-- style -->', '<!-- game -->'])
    if (template.split(tag).length !== 2) throw Error('Expected one ' + tag);
  return template
    .replace('<!-- style -->', () => '<style>' + read('src/ui/theme.css') + '</style>')
    .replace('<!-- game -->', () => '<script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>');
}
function publish() {
  const html = standalone(),
    out = file('docs', 'index.html');
  fs.mkdirSync(file('docs'), { recursive: true });
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== html) fs.writeFileSync(out, html);
  fs.writeFileSync(file('docs', '.nojekyll'), '');
  console.log('docs/index.html', Buffer.byteLength(html), 'bytes / gzip', gzipSync(html).length);
}
if (require.main === module) publish();
module.exports = { standalone };
