const { source, simulation } = require('../tools/project.cjs');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const order = require('./formation.json');
function regression() {
  assert.equal(schools.length, 6);
  assert.equal(difficulties.length, 3);
  assert.equal(chapters.length, 3);
  for (const [i, wave] of waves.entries()) {
    assert.equal(!!wave[6], !!bosses[i + 1]);
    assert(wave[5].every((k) => types[k]));
    assert(wave[2] > 0 && wave[3] > 0 && wave[4] > 0);
  }
  function simulate(picks, cap, verbose = false, mode = 1, useSpell = false) {
    g = fresh(mode);
    let events = {},
      bossNames = [],
      peak = 0;
    emit = (ev, m) => {
      events[ev] = (events[ev] || 0) + 1;
      if (ev === 'kill' && m.name) bossNames.push(m.name);
    };
    for (let i = 0; i < waves.length; i++) {
      if (g.draft) {
        let a = options();
        assert.equal(a.length, 3);
        assert(takeGift(a[picks[g.boons.length]]));
        assert(!takeGift(a[0]));
      }
      for (let j = 0; j < Math.min(4 + Math.floor(i / 2), cap); j++) {
        let [k, x, z] = order[j];
        if (!g.towers[j]) {
          assert(!blocked({ x, z }), j + ':' + blocked({ x, z }));
          if (!build(k, { x, z })) break;
        }
      }
      for (let lv = 1; lv < maxLevel(); lv++) for (let t of g.towers) if (t.lv === lv) upgrade(t);
      let time = g.clock;
      if (!g.w) start();
      let n = 0;
      while ((g.running || g.w <= i) && !g.dead && n++ < 15000) {
        if (useSpell && g.running && !g.cd && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
        peak = Math.max(peak, g.mobs.length);
      }
      assert(n < 15000);
      if (verbose)
        console.log(
          g.w,
          g.gold,
          g.hp,
          g.kills,
          g.towers.map((t) => t.lv).join(''),
          Math.round(g.clock - time),
          Math.round(g.clock)
        );
      if (g.dead) break;
    }
    console.log(
      'run',
      rule().label,
      useSpell ? 'cast' : 'no spell',
      picks.join(''),
      cap,
      'wave',
      g.w,
      'durability',
      g.hp,
      'time',
      Math.round(g.clock),
      'peak',
      peak,
      'bosses',
      bossNames.length,
      events.phase,
      events.heal,
      events.dash,
      events.break
    );
    return g.dead;
  }
  assert.equal(waves.length, 30);
  assert.equal(new Set(waves.map((w) => w[0])).size, 30);
  assert.equal(simulate([0, 1, 1, 0, 1, 0], 15, true), 1);
  assert.equal(g.kills, 1282);
  assert.equal(g.boons.length, 6);
  assert(g.clock > 1700 && g.clock < 1900);
  start();
  assert.equal(g.w, 30);
  assert.equal(simulate([2, 2, 2, 1, 2, 1], 12), 1);
  assert.equal(simulate([1, 0, 0, 2, 0, 2], 10), -1);
  assert.equal(simulate([1, 0, 0, 2, 0, 2], 10, false, 0), 1);
  assert.equal(simulate([0, 1, 1, 0, 1, 0], 15, false, 2), -1);
  assert.equal(simulate([0, 1, 1, 0, 1, 0], 15, false, 2, true), 1);
  assert.equal(simulate([2, 2, 2, 1, 2, 1], 12, false, 2), 1);
  for (let d = 0; d < 3; d++) {
    g = fresh(d);
    emit = () => {};
    const life = rule().life;
    assert.equal(g.gold, [500, 400, 380][d]);
    g.w = 15;
    g.draft = true;
    assert(takeGift(10));
    assert.equal(g.hp, life);
    g.w = 30;
    g.running = true;
    g.spawned = 53;
    spawn();
    g.mobs[0].d = lengthRoad;
    tick(1 / 60);
    assert.equal(g.dead, -1);
    assert.equal(g.hp, 0);
  }
  g = fresh();
  emit = () => {};
  assert(blocked({ x: -35, z: -14 }) && blocked({ x: river(0), z: 0 }));
  let a = build(0, { x: -35, z: -5 });
  assert(a && g.gold === 300);
  assert(!build(1, { x: -35, z: -5 }));
  sell(a);
  assert.equal(g.gold, 400);
  g.gold = 1e5;
  let t = build(3, { x: -29, z: -8 });
  while (upgrade(t)) {}
  assert.equal(t.lv, 4);
  g.w = 10;
  assert(upgrade(t));
  assert(!upgrade(t));
  g.w = 20;
  assert(upgrade(t));
  assert(!upgrade(t));
  assert.equal(t.lv, 6);
  for (let w of drafts)
    for (let j = 0; j < 3; j++) {
      g = fresh();
      g.w = w;
      g.draft = true;
      let opt = options();
      assert.equal(opt.length, 3);
      assert(takeGift(opt[j]));
      assert(!takeGift(opt[j]));
    }
  g = fresh();
  g.running = true;
  g.w = 30;
  g.spawned = 53;
  spawn();
  let m = g.mobs[0];
  assert.equal(m.name, '黑旗盟主');
  wound(m, m.max * 0.34);
  assert(m.shield > 0);
  wound(m, m.max * 0.59);
  assert.equal(m.phase, 2);
  m.d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.hp, 0);
  assert.equal(g.dead, -1);
  console.log('PASS all 30 levels, 18 gift choices, final breach, upgrade locks, placement and refunds');
}
runInNewContext(
  '(()=>{' + source(simulation) + '\n;(' + regression.toString() + ')()})()',
  { assert, order, console },
  { filename: 'campaign-test.js', timeout: 90000 }
);
