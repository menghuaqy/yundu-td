const run = require('./phase4-balance.cjs'),
  fs = require('fs'),
  assert = require('assert/strict'),
  { pathToFileURL } = require('url'),
  { file, read, source, simulation } = require('../tools/project.cjs');
const root = '.cache/reports/';
fs.mkdirSync(root, { recursive: true });
const game = read('docs/index.html');
assert.equal(game, require('../tools/build.cjs').standalone());
const inherit = new Function(source(simulation) + ';return raw=>snapshot(inheritVictory(raw))')();
const pages = [];
for (const [name, team, group, seed, capture] of [
  ['poison', 'F5', 1, 1, 30],
  ['E9', 'E9', 1, 4, 13],
  ['E12', 'E12', 1, 4, 13],
  ['endless', 'F5', 2, 1, 30],
]) {
  const config = { mode: 1, seed, team, group, capture, test: 'base' };
  const r = run(config),
    end = name === 'endless';
  if (name === 'poison') {
    assert(!r.win);
    assert(run({ ...config, test: 'reset', team: 'F5-U' }).win);
  } else assert(r.win);
  const raw = end ? inherit(r.victory) : r.save;
  const boot =
    "activeMode='" +
    (end ? 'endless' : 'campaign') +
    "';saveKey=slots[activeMode];checkpoint=" +
    JSON.stringify(raw) +
    ';restore();';
  const html = game
    .replaceAll('yundu.', 'yundu.practice4.' + name + '.')
    .replace(
      'requestAnimationFrame(render);\nofferContinue();',
      () => 'requestAnimationFrame(render);\n' + boot
    );
  assert(html.includes(boot));
  const target = file(root, 'p4-' + name + '.html');
  fs.writeFileSync(target, html);
  pages.push([target, JSON.parse(raw)]);
}
require('./runner.cjs').run(async ({ send, ev, wait }) => {
  for (const [target, state] of pages) {
    await send('Page.navigate', { url: pathToFileURL(target).href });
    await wait(700);
    for (let i = 0; i < 80 && !(await ev('document.querySelector("#boot")?.hidden')); i++) await wait(180);
    assert.equal(await ev('document.getElementById("money").innerText'), String(state.gold));
    assert(await ev('document.querySelector("#overlay").hidden'));
    console.log('PASS', target, state.gold);
  }
});
