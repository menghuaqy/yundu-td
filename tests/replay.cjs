// Offline QA copies resume at a real pre-wave checkpoint. Nothing added to the public build.
const { source, simulation, file, read } = require('../tools/project.cjs');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const { pathToFileURL } = require('node:url');

function capture() {
  const data = {};
  for (const [key, seed, paths, picks] of [
    ['control', 2, 'ABAAAB', '102100'],
    ['poison', 2, 'BABBBB', '200200'],
    ['30', 1, 'BABABA', '000000'],
  ]) {
    g = fresh(1, seed);
    while (!g.dead) {
      const w = g.w + 1;
      if (g.draft) assert(takeGift(options()[Number(picks[g.boons.length])]));
      const layout = [
        [1, 23, -7],
        [2, 27, -7],
        [0, 17, -7],
        [5, 31, -6],
        [3, 15, 4],
      ];
      prepare(
        layout,
        layout.map((p) => p[0]),
        'pair',
        paths
      );
      if (w === 30 || (key === '30' && [13, 27].includes(w))) {
        data[w === 30 ? key : w] = snapshot(g);
        if (w === 30) break;
      }
      if (!g.w) start();
      while (!g.dead && (g.running || g.w < w)) {
        if (g.running && !g.cooldowns.star && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
      }
    }
  }
  g = migrateSave(data[27]);
  assert(moveTower(g.towers[1], { x: 15, z: 8 }));
  g.auto = false;
  data.bridge = snapshot(g);
  for (const key of Object.keys(data)) {
    g = migrateSave(data[key]);
    assert.equal(g.w, (key === 'bridge' ? 27 : Number(key) || 30) - 1);
    if (key === 'bridge') {
      start();
      while (g.running) tick(1 / 60);
      assert(g.report.damage > 0 && g.report.kills > 0);
      assert(!('combo' in g.report));
      assert(!g.dead);
    }
    if (g.w === 29) {
      start();
      while (g.running) {
        if (!g.cooldowns.star && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
      }
      assert.equal(g.dead, 1);
      assert.equal(g.kills, 1282);
    }
  }
  return data;
}
const states = new Function(
  'assert',
  source(simulation) + ';' + require('./strategy.cjs').toString() + ';return (' + capture.toString() + ')()'
)(assert);
const game = read('docs/index.html');
assert.equal(game, require('../tools/build.cjs').standalone());
fs.mkdirSync(file('.cache/reports'), { recursive: true });
const out = (w) => file('.cache/reports/wave-' + w + '.html');
for (const [wave, data] of Object.entries(states)) {
  const practice = game
    .replaceAll('yundu.', 'yundu.local.phase3.' + wave + '.')
    .replace('yundu.local.phase3.' + wave + '.campaign30.v1', 'yundu.local.phase3.' + wave + '.practice')
    .replace(
      'const data = stored(saveKey);',
      'const data = activeMode!=="campaign"?stored(saveKey):' + JSON.stringify(data) + ';'
    );
  assert(!practice.includes('yundu.campaign30.v1'));
  assert(practice.includes(JSON.stringify(data)));
  fs.writeFileSync(out(wave), practice);
  // Keep previously shared local practice links playable without the retired system.
  if (wave === 'bridge') fs.writeFileSync(out('duets'), practice);
}
require('./runner.cjs')
  .run(async ({ send, ev, wait, click, shot }) => {
    for (const key of Object.keys(states)) {
      const wave = key === 'bridge' ? 27 : Number(key) || 30;
      await send('Page.navigate', { url: pathToFileURL(out(key)).href });
      for (let i = 0; i < 100; i++) {
        await wait(150);
        if (await ev('document.querySelector("#dialog .cta")?.textContent==="继续守关"')) break;
      }
      assert((await ev('document.querySelector("#dialog").textContent')).includes('第 ' + wave + ' 关'));
      const tap = async (s) =>
        click(
          ...(await ev(
            '(()=>{const r=document.querySelector("' +
              s +
              '").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()'
          ))
        );
      await tap('#dialog .cta');
      await wait(280);
      assert.equal(await ev('Number(document.getElementById("wave").textContent)'), wave - 1);
      if (wave === 27) assert(await ev('!document.querySelector("#ambush,#keepRate")'));
      if (wave === 30) assert.equal(await ev('document.querySelectorAll(".leader").length'), 3);
      await shot('practice-' + key);
      await tap('#start');
      await wait(280);
      assert.equal(await ev('Number(document.getElementById("wave").textContent)'), wave);
      if (key === 'bridge') {
        await tap('#speed');
        await tap('#speed');
        await wait(6500);
        await shot('live-bridge');
        for (let n = 0; n < 130; n++) {
          await wait(200);
          if (await ev('!document.querySelector("#debrief").hidden')) break;
        }
        assert(
          await ev(
            'document.querySelector("#recap").textContent.includes("第 27 关")&&!document.querySelector("#recap").textContent.includes("合击")'
          )
        );
        assert(
          await ev('Number(document.querySelector("#kills").textContent) > ' + JSON.parse(states[key]).kills)
        );
      }
      console.log('PASS local checkpoint', key, JSON.parse(states[key]).gold, 'silver');
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
