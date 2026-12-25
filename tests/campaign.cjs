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
  function simulate(
    line,
    plan = 'pair',
    mode = 1,
    picks = [0, 1, 1, 0, 1, 0],
    useSpell = false,
    focus = false
  ) {
    g = fresh(mode, focus ? 2 : 1);
    if (!focus) g.draftPolicy = 'fixed';
    let movingCost = 0,
      cash = 0,
      events = {},
      bossNames = [],
      peak = 0;
    emit = (ev, m, v) => {
      if (ev === 'kill') cash += v;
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
      const x = g.towers[0]?.x;
      if (focus)
        prepare(
          [
            [1, 23, -7],
            [2, 27, -7],
            [0, 17, -7],
            [5, 31, -6],
            [2, 15, 4],
          ],
          line,
          plan,
          'ABAAAB'
        );
      else prepare(order, line, plan);
      if (x !== undefined && x !== g.towers[0].x) movingCost += 20;
      if (!g.w) start();
      let n = 0;
      while ((g.running || g.w <= i) && !g.dead && n++ < 15000) {
        if (useSpell && g.running && !g.cooldowns.star && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
        peak = Math.max(peak, g.mobs.length);
      }
      assert(n < 15000);
      assert.equal(
        g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0),
        rule().gold + cash + g.totalInterest - movingCost
      );
      assert.equal(g.kills, events.kill);
      if (g.dead) break;
    }
    console.log(
      'run',
      rule().label,
      useSpell ? 'cast' : 'no spell',
      picks.join(''),
      plan,
      line.join(''),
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
  const four = [1, 2, 0, 1, 5, 2],
    mixed = order.slice(0, 6).map(([k]) => k);
  assert.equal(simulate(four, 'pair', 1, undefined, true), 1);
  assert.equal(g.kills, 1282);
  assert.equal(g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0), 20692 + g.totalInterest);
  assert.equal(g.boons.length, 6);
  assert(g.clock > 1700 && g.clock < 1900);
  start();
  assert.equal(g.w, 30);
  assert.equal(simulate(mixed, 'even'), -1);
  // Even spending now loses to the shield and healer wave.
  assert.equal(g.w, 28);
  assert.equal(simulate(mixed, 'pair'), -1);
  assert.equal(simulate(four, 'pair', 0), 1);
  assert.equal(simulate(four, 'pair', 2), -1);
  assert.equal(simulate([1, 2, 0, 5, 2], 'pair', 2, [1, 1, 0, 0, 0, 0], true, true), 1);
  assert.equal(g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0), 20672 + g.totalInterest);
  for (let d = 0; d < 3; d++) {
    g = fresh(d);
    emit = () => {};
    const life = rule().life;
    assert.equal(g.gold, [500, 400, 380][d]);
    g.w = 15;
    g.draftPolicy = 'fixed';
    openDraft();
    g.hp -= 4;
    const initial = g.gold;
    assert(takeGift(10));
    assert.equal(g.gold, initial);
    assert.equal(bounty(0, 16), 14);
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
  while (upgrade(t, 'A')) {}
  assert.equal(t.lv, 4);

  for (const [w, lv] of [
    [5, 6],
    [10, 7],
    [15, 8],
    [20, 9],
  ]) {
    g.w = w;
    g.running = true;
    assert(!upgrade(t));
    g.running = false;
    while (upgrade(t, 'A')) {}
    assert.equal(t.lv, lv);
  }
  assert.equal(t.spent, 6846);
  assert(!upgrade(t));
  const peer = build(3, { x: -16, z: 0 });
  assert.equal(teaching(peer), 35);
  assert.equal(teaching(t), 0);
  assert.equal(teaching({ k: 3, lv: 9 }), 0);
  assert.equal(teaching({ k: 0, lv: 1 }), 0);
  assert.equal(refund(t), Math.floor(t.spent * 0.8));
  g.retrain = true;
  assert.equal(moveCost(), 0);
  assert.equal(refund(t), t.spent);
  start();
  assert.equal(moveCost(), 20);
  assert(!g.retrain);
  g = fresh();
  g.running = true;
  g.w = 1;
  g.spawned = waves[0][3];
  g.mobs = [
    { k: 0, hp: 0 },
    { k: 1, hp: 0 },
    { k: 2, hp: 0 },
    { k: 3, hp: 0 },
    { k: 4, hp: 0 },
  ];
  tick(1 / 60);
  tick(1 / 60);
  assert.equal(g.running, false);
  assert.equal(g.kills, 5);
  assert.equal(g.waveSilver, 52);
  assert.equal(g.lastInterest, 22);
  assert.equal(g.gold, 474);
  assert.equal(bounty(5, 30), 160);
  build(0, { x: -29, z: -8 });
  start();
  assert.equal(g.waveSilver, 0);
  spawn();
  g.mobs[0].d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.gold, 374);
  assert.equal(g.hp, 17);
  function volley(k, lv, modifier = () => {}) {
    g = fresh();
    g.w = 1;
    const actor = { k, lv, branch: lv >= 6 ? 'A' : null, x: 0, z: 0, count: 2, cool: 0, total: 0 };
    for (let i = 0; i < 8; i++) {
      spawn();
      Object.assign(g.mobs[i], { x: 1 + i * 0.1, z: 0, d: 10 - i, k: 0, hp: 1e6, max: 1e6 });
    }
    modifier(g.mobs);
    attack(actor);
    return g.mobs;
  }
  const hitCount = (mobs) => mobs.filter((m) => m.hp < 1e6).length;
  for (const [lv, n] of [
    [1, 3],
    [3, 5],
    [6, 6],
    [9, 7],
  ])
    assert.equal(hitCount(volley(1, lv)), n);
  assert.equal(hitCount(volley(3, 9)), 1);
  assert.equal(hitCount(volley(5, 9)), 1);
  for (let w of drafts)
    for (let j = 0; j < 3; j++) {
      g = fresh();
      g.w = w;
      g.draftPolicy = 'fixed';
      openDraft();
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
  assert.equal(m.windup, 0.8);
  const oldSpeed = m.speed;
  for (let i = 0; i < 47; i++) tick(1 / 60);
  assert.equal(m.speed, oldSpeed);
  tick(1 / 60);
  assert.equal(m.speed, oldSpeed * 1.45);
  m.d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.hp, 0);
  assert.equal(g.dead, -1);
  console.log(
    'PASS all 30 levels, 18 original gift choices, final breach, nine ranks, skills, bounties, placement and refunds'
  );
}
runInNewContext(
  '(()=>{' +
    source(simulation) +
    ';' +
    require('./strategy.cjs').toString() +
    '\n;(' +
    regression.toString() +
    ')()})()',
  { assert, order, console },
  { filename: 'campaign-test.js', timeout: 90000 }
);
