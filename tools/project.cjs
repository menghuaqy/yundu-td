// The model baker, campaign tests and browser build share a single ordered manifest.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const file = (...parts) => path.join(root, ...parts);
const read = (name) =>
  fs
    .readFileSync(file(name), 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');
const simulation = [
  'data/schools',
  'data/waves',
  'data/rules',
  'simulation/route',
  'simulation/economy',
  'simulation/battle',
];
const scene = [
  ...simulation,
  'render/world',
  'render/atmosphere',
  'render/lands',
  'models/shrines',
  'models/regalia',
  'models/actors',
];
const game = [
  ...scene,
  'render/compat',
  'effects/audio',
  'ui/hud',
  'ui/controls',
  'render/director',
  'effects/martial',
  'effects/impact',
  'ui/campaign',
  'ui/progress',
  'ui/dojo',
  'render/overlay',
  'effects/events',
  'main',
];
const textures = ['field', 'sheet', 'faces', 'vista0', 'vista1', 'vista2'];
const audio = [
  'impactBell_heavy_000.ogg',
  'impactPunch_heavy_000.ogg',
  'impactGlass_medium_000.ogg',
  'impactSoft_heavy_000.ogg',
  'impactMetal_medium_000.ogg',
  'impactWood_heavy_000.ogg',
  'knifeSlice.ogg',
  'spell.wav',
  'coin2.wav',
  'magic1.wav',
  'swing2.wav',
  'handleCoins1.ogg',
  'sword-unsheathe.wav',
];
function source(list) {
  return list.map((name) => '// ' + name + '\n' + read('src/' + name + '.js').trim()).join('\n;\n');
}
module.exports = { root, file, read, source, simulation, scene, game, textures, audio };
