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
  'data/branches',
  'simulation/route',
  'simulation/economy',
  'simulation/skills',
  'simulation/draft',
  'simulation/elites',
  'simulation/plan',
  'simulation/endless',
  'simulation/target',
  'simulation/report',
  'simulation/status',
  'simulation/damage',
  'simulation/attacks',
  'simulation/battle',
  'simulation/save',
];
const scene = [
  ...simulation,
  'render/world',
  'render/atmosphere',
  'render/nature',
  'render/lands',
  'models/shrines',
  'models/faces',
  'models/tailor',
  'models/garments',
  'models/regalia',
  'models/raiders',
  'models/actors',
];
const game = [
  ...scene,
  'render/compat',
  'effects/audio',
  'ui/hud',
  'ui/paths',
  'ui/team',
  'ui/controls',
  'render/director',
  'effects/signatures',
  'effects/martial',
  'effects/impact',
  'ui/tactics',
  'ui/campaign',
  'ui/progress',
  'ui/endless',
  'ui/dojo',
  'render/overlay',
  'effects/events',
  'main',
];
const particles = [
  'star_06',
  'muzzle_01',
  'spark_02',
  'twirl_03',
  'flame_02',
  'fire_01',
  'slash_02',
  'scratch_01',
  'flare_01',
];
const textures = ['field', 'sheet', 'faces', 'vista0', 'vista1', 'vista2'];
const audio = [
  'guzheng.mp3',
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
  const nature = list.includes('render/nature')
    ? 'const groveMeshes=' + JSON.stringify(require('./nature.cjs')()) + ';\n'
    : '';
  const gear = list.includes('models/garments') ? 'const arsenal=' + read('assets/gear.json') + ';\n' : '';
  return (
    nature + gear + list.map((name) => '// ' + name + '\n' + read('src/' + name + '.js').trim()).join('\n;\n')
  );
}
module.exports = { particles, root, file, read, source, simulation, scene, game, textures, audio };
