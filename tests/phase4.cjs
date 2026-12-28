const { source, simulation } = require('../tools/project.cjs');
function suite() {
  g = fresh();
  g.w = 29;
  g.gold = 50000;
  g.boons = [0, 3, 6, 9, 12, 15];
  let t = build(3, { x: 15, z: 4 });
  while (t.lv < 5) assert(upgrade(t));
  const prev = g.gold;
  assert(!upgrade(t));
  assert.equal(prev, g.gold);
  while (t.lv < 8) assert(upgrade(t, 'B'));
  g.gold = 2309;
  const saved = snapshot(g);
  start();
  assert(!upgrade(t));
  g.gold++;
  checkRanks();
  assert.equal(missedRank(g.report).id, t.id);
  assert(upgrade(t));
  assert.equal(g.gold, 0);
  assert(!upgrade(t));
  assert(!missedRank(g.report));
  spawn();
  const m = g.mobs[0];
  m.shield = 100;
  m.hp = 20;
  deal(m, 40, sourceHit(t));
  deal(m, 1000, sourceHit(t, 'poison'));
  assert.equal(g.report.people[t.id].total, 120);
  assert.equal(g.report.damage + g.report.shield, 120);
  g = migrateSave(saved);
  t = g.towers[0];
  assert.equal(g.gold, 2309);
  assert(moveTower(t, { x: 17, z: -7 }, true));
  assert(respec(t, 'A'));
  assert(!respec(t, 'B'));
  sell(t);
  assert.notEqual(build(3, t).id, t.id);
  assert(!upgrade(t));
  g = migrateSave(saved);
  g.w = 30;
  g.dead = 1;
  g.locked = true;
  const victory = victorySnapshot(g);
  g = inheritVictory(victory);
  g.endlessWave = 4;
  start();
  g.spawned = getWavePlan().units.length;
  tick(1 / 60);
  assert.equal(g.scrollPending, 5);
  const raw = snapshot(g),
    before = g.gold;
  g = migrateSave(raw);
  start();
  tick(1 / 60);
  assert(!g.running);
  assert(!upgrade(g.towers[0]));
  assert(!chooseScroll('send', 10));
  assert(chooseScroll('send', 5));
  assert(!chooseScroll('send', 5));
  assert.equal(g.gold, before + 300);
  assert.deepEqual(migrateSave(snapshot(g)).scrollChoices, ['send']);
  for (const patch of [
    { scrollPending: 10 },
    { scrollChoices: ['bad'], scrollPending: null },
    { scrollChoices: ['flag'] },
    { schemaVersion: schemaVersion + 1 },
  ])
    assert.throws(() => migrateSave(JSON.stringify({ ...JSON.parse(raw), ...patch })));
  assert(g.waiting > 0);
  g.boons = [];
  g.scrollChoices = ['send', 'send', 'send', 'flag', 'mob', 'mob'];
  g.cooldowns.anchor = 5;
  combatTimers(1);
  assert(Math.abs(g.cooldowns.anchor - 3.82) < 1e-8);
  for (const kind of ['active', 'direct', 'poison', 'extra', 'field']) {
    for (const k of [0, 5]) {
      const enemy = { hp: 10000, max: 10000, k, shield: 1000 };
      deal(enemy, 100, sourceHit(kind === 'active' ? null : g.towers[0], kind));
      assert(Math.abs(1000 - enemy.shield - (kind === 'active' ? 100 : k === 5 ? 112 : 124)) < 1e-8);
    }
  }
  const old = migrateSave(JSON.stringify({ ...JSON.parse(raw), schemaVersion: 4, endlessWave: 49 }));
  assert.equal(old.gold, before);
  assert.equal(old.scrollChoices.length, 9);
  g = old;
  start();
  while (!g.mobs.some((m) => m.name === '黑旗盟主')) spawn();
  g.mobs.at(-1).d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.dead, -1);
  assert.equal(g.endlessWave, 49);

  g = fresh(1, 1);
  const order = [
    [1, 23, -7],
    [2, 27, -7],
    [0, 17, -7],
    [5, 31, -6],
    [3, 15, 4],
  ];
  function play(pay) {
    start();
    for (let i = 0; g.running; i++) {
      assert(i < 16000);
      if (pay && g.towers[4].lv === 8 && g.gold >= 2310) {
        const old = g.gold;
        assert(upgrade(g.towers[4]));
        assert.equal(old - g.gold, 2310);
      }
      if (!g.cooldowns.star && g.mobs.length > 6) cast(g.mobs[2]);
      const f = g.mobs.filter((m) => m.hp > 0 && m.d >= lengthRoad * 0.7).sort((a, b) => b.d - a.d)[0];
      if (f && !g.cooldowns.anchor) castSkill('anchor', f);
      tick(1 / 60);
    }
    const sum = Object.values(g.report.people).reduce((n, a) => n + a.total, 0);
    assert(Math.abs(sum - g.report.damage - g.report.shield) < 1e-5);
  }
  let checkpoint;
  for (let i = 0; i < 30; i++) {
    if (g.draft)
      assert(takeGift([1, 31, 19, 22, 8, 9, 20, 14].find((n) => options().includes(n)) ?? options()[0]));
    prepare(
      order,
      order.map((a) => a[0]),
      'pair',
      'ABAAAB'
    );
    checkpoint = snapshot(g);
    play(false);
  }
  assert.equal(g.report.fatal.hp, 80018);
  assert.equal(g.gold, 3445);
  assert.equal(g.report.missed.at.toFixed(2), '26.65');
  g = migrateSave(checkpoint);
  assert.equal(g.gold, 2155);
  assert.equal(g.w, 29);
  play(true);
  assert.equal(g.dead, 1);
  g = fresh();
  g.gold = 100000;
  for (const [k, x, z] of formation.slice(0, 13)) {
    const t = build(k, { x, z });
    assert(upgrade(t) && upgrade(t));
  }
  assert.equal(unity(), 12);
  const last = g.towers.at(-1);
  sell(last);
  assert.equal(unity(), 8);
  const freshId = build(last.k, last);
  assert.equal(unity(), 8);
  upgrade(freshId);
  upgrade(freshId);
  assert.equal(unity(), 12);
  console.log('PASS 4 rank, contribution, retry, scroll guard, v4 migration and wave 50 loss');
}
new Function(
  'assert',
  'formation',
  source(simulation) + ';' + require('./strategy.cjs').toString() + ';(' + suite.toString() + ')()'
)(require('node:assert/strict'), require('./formation.json'));
