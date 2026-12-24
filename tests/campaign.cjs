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
  function simulate(line, plan = 'pair', mode = 1, picks = [0, 1, 1, 0, 1, 0], useSpell = false) {
    g = fresh(mode);
    let cash = 0,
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
      prepare(order, line, plan);
      if (!g.w) start();
      let n = 0;
      while ((g.running || g.w <= i) && !g.dead && n++ < 15000) {
        if (useSpell && g.running && !g.cd && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
        peak = Math.max(peak, g.mobs.length);
      }
      assert(n < 15000);
      assert.equal(g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0), rule().gold + cash);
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
  assert.equal(simulate(four), 1);
  assert.equal(g.kills, 1282);
  assert.equal(g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0), 20692);
  assert.equal(g.boons.length, 6);
  assert(g.clock > 1700 && g.clock < 1900);
  start();
  assert.equal(g.w, 30);
  assert.equal(simulate(mixed, 'even'), -1);
  assert.equal(g.w, 30);
  assert.equal(simulate(mixed), 1);
  assert.equal(simulate(mixed, 'even', 0), 1);
  assert.equal(simulate(four, 'pair', 2), 1);
  assert.equal(simulate([3, 2, 0, 3, 5, 2], 'pair', 2, [0, 1, 1, 1, 1, 0], true), 1);
  assert.equal(g.gold + g.towers.reduce((sum, t) => sum + t.spent, 0), 21417);
  for (let d = 0; d < 3; d++) {
    g = fresh(d);
    emit = () => {};
    const life = rule().life;
    assert.equal(g.gold, [500, 400, 380][d]);
    g.w = 15;
    g.draft = true;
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
  while (upgrade(t)) {}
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
    while (upgrade(t)) {}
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
  assert.equal(g.gold, 452);
  assert.equal(bounty(5, 30), 160);
  build(0, { x: -29, z: -8 });
  start();
  assert.equal(g.waveSilver, 0);
  spawn();
  g.mobs[0].d = lengthRoad;
  tick(1 / 60);
  assert.equal(g.gold, 352);
  assert.equal(g.hp, 17);
  function volley(k, lv, modifier = () => {}) {
    g = fresh();
    g.w = 1;
    const actor = { k, lv, x: 0, z: 0, count: 2, cool: 0, total: 0 };
    for (let i = 0; i < 8; i++) {
      spawn();
      Object.assign(g.mobs[i], { x: 1 + i * 0.1, z: 0, d: 10 - i, k: 0, hp: 1e6, max: 1e6 });
    }
    modifier(g.mobs);
    attack(actor);
    return g.mobs;
  }
  const hitCount = (mobs) => mobs.filter((m) => m.hp < 1e6).length;
  assert.equal(volley(0, 9)[0].d, 6);
  assert.equal(volley(0, 9, (a) => (a[0].k = 5))[0].d, 10);
  for (const [lv, n] of [
    [1, 3],
    [3, 5],
    [6, 7],
    [9, 7],
  ])
    assert.equal(hitCount(volley(1, lv)), n);
  assert(Math.abs(1e6 - volley(1, 9)[0].hp - 37 * 53 * (1 + 7 * 0.35)) < 0.001);
  assert.equal(volley(2, 6)[0].stun, 1);
  const frozen = volley(2, 9)[0],
    hp = frozen.hp;
  healAllies(frozen, 0.3);
  assert.equal(frozen.hp, hp);
  assert.equal(hitCount(volley(3, 6)), 2);
  assert.equal(hitCount(volley(3, 9)), 3);
  assert(volley(4, 9, (a) => (a[0].armor = 1))[0].hp < volley(4, 9)[0].hp);
  assert.equal(hitCount(volley(5, 6)), 2);
  assert(volley(5, 9, (a) => (a[0].hp = 200000))[0].hp <= 0);
  assert(
    volley(5, 9, (a) => {
      a[0].hp = 200000;
      a[0].k = 5;
    })[0].hp > 0
  );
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
  console.log(
    'PASS all 30 levels, 18 gift choices, final breach, nine ranks, skills, bounties, placement and refunds'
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
