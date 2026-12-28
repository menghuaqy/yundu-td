const { source, simulation } = require('../tools/project.cjs');
const assert = require('node:assert/strict');
function suite() {
  function setup(k, b, lv = 9, n = 8) {
    g = fresh();
    g.w = 21;
    g.gold = 50000;
    g.boons = [0, 3, 6, 9, 12];
    const t = build(k, { x: -29, z: -8 });
    while (t.lv < lv) assert(upgrade(t, b));
    g.boons = [];
    for (let i = 0; i < n; i++) {
      spawn();
      Object.assign(g.mobs[i], {
        k: 0,
        x: t.x + i * 0.45,
        z: t.z + 1,
        d: 15 - i,
        shield: 0,
        max: 1e6,
        hp: 1e6,
      });
    }
    return t;
  }
  const near = (x, y) => assert(Math.abs(x - y) < 1e-5, x + ' != ' + y);
  const advance = (n) => {
    for (let i = 0; i < n; i++) advanceStatus();
  };
  let t = setup(3, 'A', 5, 0);
  const before = JSON.stringify(g);
  assert(!upgrade(t));
  assert(!upgrade(t, 'C'));
  assert.equal(JSON.stringify(g), before);
  assert(upgrade(t, 'A'));
  g.boons = [0, 3, 6, 9, 12];
  t.count = 11;
  t.cool = 0.2;
  t.aim = 3;
  const spent = t.spent,
    balance = g.gold;
  assert(respec(t, 'B'));
  assert(!respec(t, 'A'));
  assert.equal(g.gold, balance - 105);
  g = migrateSave(snapshot(g));
  t = g.towers[0];
  assert(!respec(t, 'A'));
  assert.equal(t.spent, spent);
  assert.equal(t.count, 11);
  near(t.cool, 0.2);
  assert.equal(t.aim, 3);
  for (const lv of [6, 7, 8, 9]) {
    t = setup(3, 'A', lv);
    let m = g.mobs[0];
    m.k = 2;
    attack(t);
    near(t.total, damage(t) * 0.9 * 0.79);
    near(t.cool, 0.31 / 1.2);
    t.cool = 0;
    attack(t);
    near(t.cool, 0.31 / (lv >= 8 ? 1.23 : 1.2));
    t.cycle = 11;
    attack(t);
    assert.equal(g.mobs.filter((u) => u.hp < u.max).length, lv === 9 ? 5 : 1);
    t = setup(3, 'B', lv);
    m = g.mobs[0];
    m.k = 2;
    for (let i = 0; i < 3; i++) addPoison(t, m, 100, martial(t));
    advance(29);
    near(t.total, 0);
    advance(151);
    near(t.total, 558);
    for (let i = 0; i < 5; i++) addPoison(t, m, 100, martial(t));
    advance(29);
    addPoison(t, m, 100, martial(t));
    advance(1);
    near(t.total, 558 + 31 * (lv >= 8 ? 4 : 3));
    wound(m, 1e8, t);
    assert.equal(g.mobs.slice(1).filter((u) => u.toxins).length, lv === 9 ? 2 : 0);
    wound(g.mobs[1], 1e8, t);
    assert(!g.mobs[3].toxins);
  }

  for (const lv of [6, 7, 8, 9]) {
    const up = lv >= 8,
      master = lv === 9;
    t = setup(0, 'A', lv);
    t.cycle = 4;
    attack(t);
    near(g.mobs[0].stun, master ? 0.9 : 0.56);
    near(g.mobs[3].stun, 0.56);
    near(hitRadius(t), up ? 6.8 : 6);
    near(t.total, damage(t) * 0.9 * 8);
    t = setup(0, 'B', lv);
    t.cycle = 2;
    attack(t);
    near(g.mobs[0].stun, 0.25);
    near(t.total, damage(t) * ((up ? 2.15 : 1.9) * 8 + (master ? 0.65 * 7 : 0)));
    t = setup(1, 'A', lv);
    attack(t);
    assert.equal(g.mobs.filter((m) => m.hp < m.max).length, up ? 7 : 6);
    near(1e6 - g.mobs[1].hp, damage(t) * (up ? 0.87 : 0.85));
    near(1e6 - g.mobs[0].hp, damage(t) * (master ? 1.8 : 1));
    t = setup(1, 'B', lv);
    t.cycle = 2;
    attack(t);
    near(t.field.radius, up ? 6 : 5);
    const sum = t.total;
    advance(29);
    near(t.total, sum);
    advance(151);
    near(t.total - sum, damage(t) * 8 * 6 * (master ? 0.24 : up ? 0.2 : 0.17));
    assert(!t.field);
    t = setup(2, 'A', lv);
    let m = g.mobs[0];
    for (let i = 0; i < 3; i++) attack(t);
    near(m.slow, 0.6);
    near(m.exposed, 0.12);
    near(m.stun, master ? 0.85 : up ? 0.6 : 0);
    const health = m.hp;
    advance(51);
    near(health - m.hp, master ? damage(t) * 0.65 * 1.12 : 0);
    t = setup(2, 'B', lv);
    m = g.mobs[0];
    attack(t);
    near(m.exposed, up ? 0.28 : 0.25);
    near(m.antiHeal, master ? 0.4 : 0);
    near(m.slow, 0.38);
    t = setup(4, 'A', lv);
    m = g.mobs[0];
    t.cycle = 3;
    attack(t);
    near(m.d, 15 - (up ? 2.2 : 1.6));
    near(m.armor, 2.5);
    near(hitRadius(t), up ? 5.8 : 5);
    near(m.max - m.hp, damage(t) * (master ? 1.45 : 1));
    assert(!pushBack(m, 2));
    advance(120);
    assert(pushBack(m, 90));
    near(m.d, 0);
    t = setup(4, 'B', lv);
    m = g.mobs[0];
    m.k = 2;
    m.shield = 500;
    attack(t);
    near(m.armor, 5);
    near(1e6 - m.hp, (damage(t) - 200) * (up ? 1.08 : 1));
    near(1e6 - g.mobs[1].hp, damage(t) * (master ? 1.9 : 1));
    t = setup(5, 'A', lv);
    m = g.mobs[0];
    m.k = 5;
    for (let i = 0; i < 4; i++) attack(t);
    near(t.total, damage(t) * (2.05 * (up ? 4.3 : 4) + (master ? 1.25 : 0)));
    assert(!pushBack(m, 2));
    t = setup(5, 'B', lv);
    m = g.mobs[0];
    m.hp = 1;
    attack(t);
    near(t.cool, 1.68 * (up ? 0.65 : 0.75));
    near(t.total, 1 + (master ? damage(t) : 0));
  }

  // Bounds, cancellation and independently chosen disciples.
  t = setup(3, 'A', 6, 0);
  const other = build(3, { x: -16, z: 0 });
  while (other.lv < 6) assert(upgrade(other, 'B'));
  assert.equal(t.branch, 'A');
  assert.equal(other.branch, 'B');
  g.running = true;
  assert(!respec(t, 'B'));
  g.running = false;
  g.gold = 0;
  assert(!respec(t, 'B'));
  assert(!upgrade(other));
  t = setup(3, 'B');
  let m = g.mobs[0];
  attack(t);
  const first = t.total;
  sell(t);
  advance(180);
  near(t.total, first);
  t = setup(1, 'B');
  m = g.mobs[0];
  for (let i = 1; i <= 3; i++) {
    const u = { ...t, id: i, field: null };
    u.field = {
      id: i,
      x: m.x,
      z: m.z,
      radius: 2,
      next: 30,
      end: 30,
      power: i * 10,
      hit: sourceHit(u, 'field'),
    };
    g.towers[i - 1] = u;
  }
  advance(30);
  near(m.max - m.hp, 50);
  t = setup(1, 'B');
  t.cycle = 2;
  attack(t);
  const oldField = t.field;
  assert(moveTower(t, { x: -16, z: 0 }));
  assert.equal(t.field, oldField);
  t.cycle = 5;
  attack(t);
  assert.notEqual(t.field, oldField);
  sell(t);
  assert(!t.field);
  t = setup(3, 'B');
  m = g.mobs[0];
  t.seal = 1;
  attack(t);
  assert(!t.cycle && !m.toxins);
  inflict(m, t, 'chill', 0.6, 1);
  inflict(m, { id: 89 }, 'chill', 0.2, 2);
  inflict(m, t, 'marks', 0.28, 1, 0.4);
  inflict(m, { id: 89 }, 'marks', 0.12, 2, 0.2);
  advance(59);
  near(m.slow, 0.6);
  near(m.exposed, 0.28);
  advance(1);
  near(m.slow, 0.2);
  near(m.exposed, 0.12);
  near(m.antiHeal, 0.2);
  advance(60);
  near(m.slow, 0);
  near(m.exposed, 0);
  near(m.antiHeal, 0);
  m.k = 3;
  inflict(m, t, 'chill', 0.8, 2);
  near(m.slow, 0);
  for (const k of [3, 5]) {
    m.k = k;
    m.held = [];
    const frames = [];
    for (let j = 0; j < 540; j++) {
      g.frame++;
      stunEnemy(m, 1, t);
      stunEnemy(m, 1, t);
      frames.push(+stopMovement(m, 1 / 60));
      if (j === 89) clearControl(m);
      assert(frames.slice(-180).reduce((x, y) => x + y, 0) <= (k === 5 ? 54 : 108));
    }
    assert.equal(
      frames.reduce((x, y) => x + y, 0),
      k === 5 ? 162 : 324
    );
  }
  t = setup(3, 'B', 9, 1);
  m = g.mobs[0];
  m.hp = 10;
  g.running = true;
  g.spawned = waves[g.w - 1][3];
  const money = g.gold;
  wound(m, 90, t);
  wound(m, 90, t);
  near(t.total, 10);
  tick(1 / 60);
  assert.equal(g.kills, 1);
  assert.equal(g.gold, money + bounty(0) + interestFor(money + bounty(0)));
  // Draw legality, stable saves, no repeated purchases.
  const observed = new Set();
  for (let seed = 1; seed <= 128; seed++)
    for (const kinds of [[], [3], [0, 1, 2, 3, 4, 5]]) {
      g = fresh(1, seed);
      g.towers = kinds.map((k, i) => ({ id: i + 1, k }));
      for (const w of drafts) {
        g.w = w;
        openDraft();
        const ids = options();
        assert.deepEqual(ids, options());
        assert.equal(new Set(ids).size, 3);
        for (const id of ids) {
          assert(manuals[id].eligible(g));
          assert(!has(id));
          observed.add(id);
        }
        if (w === 3) {
          assert.deepEqual(ids, [0, 1, 2]);
          assert(!rerollDraft());
        } else {
          assert.equal(Math.floor(ids[0] / 3), drafts.indexOf(w));
          assert(ids[2] >= 30);
          if (kinds.length && kinds.some((k) => [18 + k * 2, 19 + k * 2].some((i) => !has(i))))
            assert(kinds.includes(manuals[ids[1]].k));
          if (g.rerollsLeft) {
            assert(rerollDraft());
            assert(options().filter((i) => !ids.includes(i)).length >= 2);
            assert(!rerollDraft());
          }
        }
        const chosen = options()[seed % 3];
        assert(!takeGift(999));
        assert(takeGift(chosen));
        assert(!takeGift(chosen));
      }
    }
  assert.equal(observed.size, 36);
  for (const version of [1, 2]) {
    t = setup(4, 'B', 6, 0);
    g.boons = [0, 3, 6, 9];
    g.draft = true;
    g.w = 20;
    t.cool = 0.75;
    t.aim = 5;
    t.count = 31;
    const legacy = JSON.parse(snapshot(g));
    legacy.schemaVersion = version;
    delete legacy.towers[0].branch;
    const raw = JSON.stringify(legacy);
    g = migrateSave(raw);
    assert.equal(g.seed, migrateSave(raw).seed);
    assert(g.pending);
    assert.deepEqual(options(), [12, 13, 14]);
    assert(!rerollDraft());
    assert(!finishMigration({ 1: 'B' }));
    assert(takeGift(13));
    const cash = g.gold;
    assert(finishMigration({ 1: 'B' }));
    assert(!finishMigration({ 1: 'A' }));
    g = migrateSave(snapshot(g));
    assert(!g.pending);
    assert.equal(g.gold, cash);
    assert.equal(g.towers[0].count, 31);
    near(g.towers[0].cool, 0.75);
    assert.equal(g.towers[0].aim, 5);
    g.w = 25;
    openDraft();
    assert(rerollDraft());
    const saved = snapshot(g);
    assert.deepEqual(migrateSave(saved).offerIds, options());
    assert.equal(migrateSave(saved).rerollsLeft, 1);
    for (const bad of [
      { offerIds: [1, 1, 1] },
      { offerIds: [0, 3, 6] },
      { seed: 0 },
      { schemaVersion: schemaVersion + 1 },
      { rerollsLeft: 3 },
    ])
      assert.throws(() => migrateSave(JSON.stringify({ ...JSON.parse(saved), ...bad })));
  }
  for (const mode of [0, 1, 2]) {
    g = fresh(mode, 27);
    build(3, { x: 41, z: -21 });
    const initial = snapshot(g);
    for (let i = 0; i < 2; i++) {
      start();
      for (let j = 0; j < 15000 && g.running; j++) tick(1 / 60);
      if (!g.dead) {
        assert(mode === 0);
        start();
        for (let j = 0; j < 15000 && g.running; j++) tick(1 / 60);
      }
      assert.equal(g.dead, -1);
      g = migrateSave(initial);
      assert.equal(snapshot(g), initial);
    }
  }

  // Isolate each effect with known incoming damage and one eligible target.
  function talent(id, k = 3, n = 1) {
    t = setup(k, 'A', 3, n);
    g.boons = [id];
    m = g.mobs[0];
    return damage(t);
  }
  near(talent(0), 16 * 3.9 * 1.15);
  talent(1);
  near(extraReach(), 1.8);
  m.x = t.x + 14;
  wound(m, 100, t);
  near(t.total, 110);
  talent(2);
  near(attackInterval(3), 0.31 / 1.16);
  talent(3);
  g.running = true;
  cast(m);
  near(g.cooldowns.star, 23);
  for (const [id, k, value] of [
    [4, 2, 142],
    [5, 1, 130],
    [7, 5, 132],
    [8, 0, 120],
    [11, 0, 135],
    [15, 2, 135],
  ]) {
    talent(id);
    m.k = k;
    m.armor = 1;
    m.stun = 1;
    m.hp = 0.3 * m.max;
    wound(m, 100, t);
    near(t.total, value);
  }
  talent(6);
  m.shield = 200;
  wound(m, 100, t);
  near(m.shield, 0);
  near(m.stun, 1);
  talent(9, 0);
  near(hitRadius(t), 7.5);
  for (const i of [10, 17]) {
    g = fresh();
    g.hp = 8;
    g.w = i === 10 ? 15 : 25;
    g.boons = i === 10 ? [0, 4, 7] : [0, 4, 7, 9, 12];
    g.draftPolicy = 'legacy';
    openDraft();
    assert(takeGift(i));
    assert(!takeGift(i));
    g = migrateSave(snapshot(g));
    near(g.hp, i === 10 ? 13 : 14);
    near(bounty(0), i === 10 ? 13 : 16);
  }
  talent(12);
  g.running = true;
  cast(m);
  near(spellRadius(), 14);
  near(m.max - m.hp, waves[20][2] * 2.84);
  let D = talent(13);
  t.count = 3;
  attack(t);
  near(t.total, 1.65 * D);
  near(talent(14), 16 * 3.9 * 1.06);
  near(extraReach(), 2);
  talent(16);
  near(attackInterval(3), 0.31 / 1.2);
  near(talent(17), 16 * 3.9 * 1.12);
  talent(18, 0);
  t.count = 3;
  attack(t);
  near(m.mark, 2);
  near(m.exposed, 0.1);
  D = talent(19, 0);
  attack(t);
  near(t.total, D);
  attack(t);
  near(t.total, 2.25 * D);
  talent(20, 1, 2);
  g.mobs[1].x += 9;
  attack(t);
  assert(g.mobs[1].hp < 1e6);
  D = talent(21, 1);
  attack(t);
  near(t.total, 1.5 * D);
  talent(22, 2);
  attack(t);
  near(m.ice, 2.7);
  talent(23, 2);
  attack(t);
  near(m.mark, 2.8);
  near(m.antiHeal, 0.2);
  D = talent(24, 3, 2);
  t.count = 5;
  attack(t);
  near(t.total, 3.9 * D);
  D = talent(25);
  m.hp = 0.3 * m.max;
  attack(t);
  near(t.total, 1.2 * D);
  talent(26, 4);
  m.shield = 500;
  wound(m, 100, t);
  near(t.total, 250);
  D = talent(27, 4);
  attack(t);
  near(t.total, D);
  near(m.armor, 5);
  attack(t);
  near(t.total, D * (1 + 1.68 * 1.12));
  D = talent(28, 5, 2);
  m.hp = 1;
  attack(t);
  attack(t);
  near(t.total, 1 + 1.2 * D);
  D = talent(29, 5);
  m.k = 4;
  m.eliteId = '魔教长老';
  attack(t);
  near(t.total, 1.35 * D);
  D = talent(30, 1);
  attack(t);
  attack(t);
  near(t.total, 2.03 * D);
  D = talent(31);
  m.stun = 1;
  attack(t);
  near(t.total, 1.18 * D);
  talent(32, 3, 6);
  m.hp = 1;
  attack(t);
  near(t.total, 1 + 4 * waves[20][2] * 0.15);
  near(g.mobs[5].hp, 1e6);
  talent(33, 3, 10);
  g.running = true;
  for (const enemy of g.mobs) enemy.hp = 1;
  cast(m);
  near(g.cooldowns.star, 27);
  D = talent(34);
  attack(t);
  near(t.total, 1.2 * D);
  g.towers.push(...Array(8).fill({ k: 1 }));
  attack(t);
  near(t.total, 2.2 * D);
  D = talent(35);
  g.hp = 1;
  attack(t);
  near(t.total, 1.15 * D);
  g.hp = 18;
  attack(t);
  near(t.total, 2.15 * D);
  D = talent(29, 5);
  g.boons.push(31, 34, 35);
  m.stun = 1;
  m.k = 4;
  g.hp = 1;
  attack(t);
  near(t.total, 1.5 * D);
  console.log(
    'PASS 36 manuals and stacking, 12 paths × 4 ranks, control caps, status expiry, 384 draft runs, v1/v2/v3 and retries'
  );
}
new Function('assert', source(simulation) + ';(' + suite.toString() + ')()')(assert);
