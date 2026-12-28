const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const { source, simulation, file } = require('../tools/project.cjs');
const order = require('./formation.json');
const plans = [
  ['控场', 'ABAAAB', [1, 31, 19, 22, 8, 9, 20, 14]],
  ['毒群', 'BABBBB', [2, 32, 24, 23, 20, 9, 16, 25]],
  ['斩将', 'BABABA', [0, 30, 7, 15, 27, 28, 11, 14]],
];
function trial(config) {
  const { seed, mode, group, variant, layout, carry } = config;
  const [name, paths, priority] = plans[group];
  const formation = layout
    ? [
        [1, 23, -7],
        [2, 27, -7],
        [0, 17, -7],
        [5, 31, -6],
        [3, 15, 4],
      ]
    : order.slice(0, 12);
  const report = { ...config, name, stages: [], anchors: 0, leaks: 0 };
  g = fresh(mode, seed);
  function play() {
    start();
    assert(g.running);
    let n = 0;
    while (g.running) {
      if (!g.cooldowns.star && g.mobs.length > 6) cast(g.mobs[2]);
      if (variant === 1 && !g.cooldowns.anchor) {
        let front;
        for (const m of g.mobs)
          if (m.hp > 0 && m.d >= lengthRoad * 0.7 && (!front || m.d > front.d)) front = m;
        if (front && castSkill('anchor', front)) report.anchors++;
      }
      tick(1 / 60);
      if (++n > 16000) throw Error('stalled');
    }
  }
  while (!g.dead) {
    if (g.draft) {
      const ids = options();
      assert(takeGift(priority.find((i) => ids.includes(i)) ?? ids[0]));
    }
    prepare(
      formation,
      formation.map((x) => x[0]),
      layout ? 'pair' : 'even',
      paths
    );
    play();
    report.leaks += g.report.leaks.length;
    if (g.w % 5 === 0 && g.w >= 10)
      report.stages.push({
        w: g.w,
        clear: g.dead >= 0,
        gold: g.gold,
        interest: g.totalInterest,
        leaks: report.leaks,
      });
  }
  Object.assign(report, { win: g.dead === 1, hp: g.hp, wave: g.w, kills: g.kills, boons: g.boons });
  if (carry) {
    assert(report.win);
    g = inheritVictory(victorySnapshot(g));
    let guard = 0;
    while (!g.dead) {
      assert(++guard <= 50);
      if (g.scrollPending) assert(chooseScroll('flag', g.endlessWave));
      for (const t of [g.towers[4], g.towers[3], g.towers[1], g.towers[2]])
        while (t.lv < 9 && upgrade(t, paths[t.k])) {}
      play();
    }
    report.endless = {
      wave: g.endlessWave,
      hp: g.hp,
      won: g.dead === 1,
      seconds: g.combatTime,
      kills: g.kills,
    };
  }
  return report;
}
async function runEndgame() {
  const jobs = [];
  for (let seed = 1; seed <= 30; seed++)
    for (const mode of [1, 2])
      for (const group of [0, 1, 2]) for (const variant of [0, 1]) jobs.push({ seed, mode, group, variant });
  for (let seed = 1; seed <= 10; seed++)
    for (const group of [0, 1, 2])
      jobs.push({ seed, mode: 1, group, layout: true, variant: 1, economy: true });
  for (let group = 0; group < 3; group++)
    for (const variant of [0, 1])
      jobs.push({ seed: [2, 2, 1][group], mode: 1, group, layout: true, variant, carry: variant === 0 });
  const count = 4;
  const batches = await Promise.all(
    Array.from(
      { length: count },
      (_, i) =>
        new Promise((ok, fail) => {
          const worker = new Worker(__filename, { workerData: jobs.filter((_, j) => j % count === i) });
          worker.once('message', ok);
          worker.once('error', fail);
        })
    )
  );
  const rows = batches.flat();
  fs.mkdirSync(file('.cache/reports'), { recursive: true });
  fs.writeFileSync(file('.cache/reports/endgame.json'), JSON.stringify(rows));
  console.log(
    'PASS',
    rows.length,
    'skill trials, interest and endless',
    rows.filter((a) => a.endless).map((a) => a.endless.wave)
  );
}
if (!isMainThread) {
  const run = new Function(
    'assert',
    'order',
    'plans',
    source(simulation) + ';' + require('./strategy.cjs').toString() + ';return ' + trial.toString()
  )(assert, order, plans);
  parentPort.postMessage(workerData.map(run));
} else if (require.main === module) runEndgame();
module.exports = runEndgame;
