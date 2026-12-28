const { source, simulation } = require('../tools/project.cjs');
function suite() {
  const step = () => tick(1 / 60);
  const finish = (balance) => {
    start();
    assert(g.running);
    g.gold = balance;
    g.spawned = waves[g.w - 1][3];
    step();
    assert(!g.running);
  };
  for (const d of [0, 1, 2]) {
    g = fresh(d);
    g.auto = false;
    build(0, { x: -29, z: -8 });
    for (const [balance, reward] of [
      [0, 0],
      [19, 0],
      [20, 1],
      [39, 1],
      [860, 43],
      [999, 49],
      [1000, 50],
      [1300, 65],
      [1999, 99],
      [2000, 100],
      [3125, 100],
    ]) {
      const before = g.totalInterest;
      finish(balance);
      assert.equal(g.lastInterest, reward);
      assert.equal(g.report.interest, reward);
      assert.equal(g.report.balance, balance);
      assert.equal(g.gold, balance + reward);
      assert.equal(g.totalInterest, before + reward);
      const cash = g.gold;
      for (let i = 0; i < 3; i++) {
        g = migrateSave(snapshot(g), 'campaign');
        step();
        assert.equal(g.gold, cash);
        assert.equal(g.closingGold, balance);
        assert.equal(g.lastInterest, reward);
      }
      if (g.draft) {
        rerollDraft();
        assert(takeGift(options()[0]));
        assert.equal(g.gold, cash);
      }
    }
  }
  const previous = JSON.parse(snapshot(g));
  previous.lastInterest = 50;
  previous.totalInterest -= 50;
  previous.gold -= 50;
  let migrated = migrateSave(JSON.stringify(previous), 'campaign');
  assert.equal(migrated.gold, previous.gold);
  assert.equal(migrated.lastInterest, 50);
  g = migrateSave(snapshot(migrated));
  finish(2500);
  assert.equal(g.gold, 2600);
  assert.equal(g.totalInterest, previous.totalInterest + 100);
  if (g.draft) assert(takeGift(options()[0]));
  const old = JSON.parse(snapshot(g));
  for (const key of ['lastInterest', 'totalInterest', 'closingGold']) delete old[key];
  const raw = JSON.stringify({ ...old, banks: [], ledger: [], earlyTotal: 0, pendingBonus: null });
  g = migrateSave(raw, 'campaign');
  assert.equal(g.gold, old.gold);
  assert.equal(g.totalInterest, 0);
  assert(!('banks' in g));
  assert.throws(() => migrateSave(JSON.stringify({ ...old, mode: 'trade' })));
  assert.throws(() =>
    migrateSave(JSON.stringify({ ...old, closingGold: 32, lastInterest: 35, totalInterest: 35 }))
  );
  const checkpoint = snapshot(g);
  for (let i = 0; i < 3; i++) {
    start();
    g.hp = 1;
    spawn();
    g.mobs[0].d = lengthRoad;
    step();
    assert.equal(g.dead, -1);
    assert.equal(g.totalInterest, 0);
    assert.equal(g.lastInterest, null);
    g = migrateSave(checkpoint);
  }
  start();
  g.gold = 19;
  spawn();
  const cash = bounty(g.mobs[0].k);
  g.mobs[0].hp = 0;
  g.spawned = waves[g.w - 1][3];
  step();
  assert.equal(g.closingGold, 19 + cash);
  assert.equal(g.lastInterest, 1);
  assert.equal(g.gold, 20 + cash);
  g.w = 29;
  g.boons = [0, 3, 6, 9, 12, 15];
  finish(1600);
  assert.equal(g.dead, 1);
  assert.equal(g.gold, 1680);
  assert.equal(g.totalInterest, 81);
  g = inheritVictory(victorySnapshot(g));
  assert.equal(g.totalInterest, 0);
  start();
  g.spawned = getWavePlan().units.length;
  step();
  assert.equal(g.closingGold, 650);
  assert.equal(g.gold, 682);
  assert.equal(g.totalInterest, 32);
  settleInterest();
  assert.equal(g.gold, 682);
  const savedEndless = snapshot(g);
  g = migrateSave(savedEndless, 'endless');
  assert.equal(g.gold, 682);
  assert.equal(g.totalInterest, 32);
  const previousEndless = JSON.parse(savedEndless);
  Object.assign(previousEndless, { totalInterest: 0, lastInterest: null, closingGold: null, gold: 650 });
  assert.equal(migrateSave(JSON.stringify(previousEndless)).gold, 650);
  assert.throws(() => migrateSave(JSON.stringify({ ...previousEndless, totalInterest: 101 })));
  console.log(
    'PASS campaign interest in all difficulties, cap, final kill, legacy saves, draft reload, retries, victory and endless isolation'
  );
}
new Function('assert', source(simulation) + ';(' + suite.toString() + ')()')(require('node:assert/strict'));
