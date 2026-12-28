const { source, simulation } = require('../tools/project.cjs');
function suite() {
  const original = JSON.stringify(waves);
  for (const d of [0, 1, 2]) {
    for (const n of [1, 5, 10, 11, 50, 100, 1000, ...Array.from({ length: 50 }, (_, i) => i + 1)]) {
      const p = getWavePlan(n, d);
      assert.equal(p.template, 21 + ((n - 1) % 10));
      assert.equal(p.units.length, waves[p.template - 1][3]);
      assert(p.units.every((u) => Number.isFinite(u.at) && u.delay >= 0 && u.startD === 0));
      assert.equal(p.leaders.length, n % 10 === 0 ? 3 : n % 5 === 0 ? 1 : 0);
      assert(Number.isFinite(p.base) && p.speed <= 1.2);
    }
  }
  assert.equal(JSON.stringify(waves), original);
  assert(extendedPlans.size <= 18);
  for (const schemaVersion of [1, 2, 3]) {
    const a = migrateSave(JSON.stringify({ ...fresh(), schemaVersion, cd: 13.25 }));
    assert.equal(a.schemaVersion, 5);
    assert(a.historyMissing);
    assert(!('cd' in a));
    assert.deepEqual(a.skills, ['star', 'anchor']);
    assert.equal(a.cooldowns.star, 13.25);
    assert(!a.cooldowns.anchor);
  }
  // An actual leak followed by repair, removal after nine builds, then six damage sources.
  g = fresh();
  g.gold = 5000;
  for (const [k, x, z] of [
    [3, -29, -8],
    [1, -16, 0],
    [2, -16, 8],
    [4, -15, 4],
    [5, 17, -7],
    [0, 27, -4],
    [3, 28, -9],
    [4, 26, 7],
    [5, -30, 1],
  ])
    assert(build(k, { x, z }));
  sell(g.towers[8]);
  assert.equal(g.peakTowers, 9);
  assert.equal(g.participated, 0);
  start();
  spawn();
  g.mobs[0].d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.leaked, 1);
  g.hp = rule().life;
  spawn();
  g.mobs[0].hp = 1e6;
  for (const t of g.towers.slice(0, 6)) wound(g.mobs[0], 1, t);
  assert.equal(g.participated, 63);
  g.mobs = [];
  g.spawned = waves[0][3];
  tick(1 / 60);
  const history = migrateSave(snapshot(g));
  assert.deepEqual(earned({ ...history, w: 30, dead: 1 }), [seals[2]]);
  g = fresh(1, 44);
  g.gold = 20000;
  g.w = 29;
  g.boons = [0, 3, 6, 9, 12, 15];
  const a = build(0, { x: -29, z: -8 }),
    b = build(1, { x: -17, z: -8 });
  for (const t of [a, b]) {
    upgrade(t);
    upgrade(t);
  }

  const slot = snapshot(g);
  for (const changes of [
    { skills: ['star', 'star'] },
    { cooldowns: { ...blankCD(), shift: -1 } },
    { schemaVersion: 9 },
    { mode: 'victory' },
  ])
    assert.throws(() => migrateSave(JSON.stringify({ ...g, schemaVersion: 4, ...changes })));
  const previous = JSON.parse(slot);
  previous.pairs = [{ ids: [a.id, b.id], cover: 12 }, { ids: [999, 1] }];
  previous.towers[0].duoCD = 2;
  previous.towers[1].rapid = 80;
  previous.linkWarning = true;
  const migrated = migrateSave(JSON.stringify(previous));
  assert.equal(snapshot(migrated), slot);
  start();
  g.cooldowns.star = 13;

  g.spawned = waves[29][3];
  tick(1 / 60);
  assert.equal(g.dead, 1);
  assert.equal(snapshot(g), null);
  assert.deepEqual(earned(g), seals.slice(0, 2));
  assert.deepEqual(earned({ ...g, participated: 63 }), seals);
  assert.deepEqual(earned({ ...g, leaked: 1, peakTowers: 9, participated: 63 }), [seals[2]]);
  assert.deepEqual(earned({ ...g, historyMissing: true }), []);
  assert.equal(victorySnapshot({ ...g, mode: 'trade' }), null);
  const win = victorySnapshot(g);
  assert.throws(() => inheritVictory(slot));
  g = inheritVictory(win);

  assert.equal(g.towers.length, 2);
  assert(!('pairs' in g));
  assert(!g.towers[0].duoCD);
  assert.equal(g.hp, 10);
  assert.equal(g.gold, 500);
  assert.equal(g.kills, 0);
  assert(!g.cooldowns.star);
  assert.equal(g.seed, 44);
  assert.equal(rule().life, 10);
  assert.equal(bounty(0), 8);
  assert.equal(bounty(5), 75);
  assert.equal(endlessPressure(5), 1.1);
  assert.equal(endlessPressure(41), 1.33);
  let expected = 500;
  for (let n = 1; n <= 50; n++) {
    const raw = snapshot(g);
    assert(raw.length < 6000);
    g = migrateSave(raw, 'endless');
    if (g.scrollPending) assert(chooseScroll('flag', g.endlessWave));
    assert.equal(endlessNumber(), n);
    assert.equal(bounty(0), 8 + Math.floor((n - 1) / 10));
    assert(!g.draft);
    start();
    assert(g.running);
    assert.equal(snapshot(g), null);
    if (n === 1) {
      while (!g.mobs.some((m) => m.k === 0)) spawn();
      assert(Math.abs(g.mobs.find((m) => m.k === 0).max - 12248.75 * 1.25) < 1e-7);
      g.mobs = [];
    }
    g.spawned = getWavePlan().units.length;
    tick(1 / 60);
    expected += 150;
    const interest = Math.min(100, Math.floor(expected / 20));
    expected += interest;
    assert.equal(g.gold, expected);
    assert.equal(g.lastInterest, interest);
    assert.equal(g.totalInterest, expected - 500 - 150 * n);
    assert.equal(g.endlessWave, n);
    assert.equal(g.dead, n === 50 ? 1 : 0);
  }
  start();
  assert(!g.running);
  const high = bestRun(null, g);
  for (const changes of [{ endlessWave: 49 }, { hp: 9 }, { combatTime: g.combatTime + 1 }])
    assert.equal(bestRun(high, { ...g, ...changes }), high);
  assert.notEqual(bestRun(high, { ...g, combatTime: 0 }), high);
  g = inheritVictory(win);
  g.endlessWave = 9;
  start();
  while (!g.mobs.some((m) => m.name === '黑旗盟主')) spawn();
  g.mobs.find((m) => m.name === '黑旗盟主').d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.dead, -1);
  assert.equal(g.endlessWave, 9);
  g = inheritVictory(win);
  assert.equal(g.endlessWave, 0);
  assert.equal(g.hp, 10);
  assert.equal(migrateSave(slot).w, 29);
  console.log('PASS 3C v1/2/3, seals, inheritance, 50 checkpoints, chief loss, replay and wave 1000');
}
new Function('assert', source(simulation) + ';(' + suite.toString() + ')()')(require('node:assert/strict'));
