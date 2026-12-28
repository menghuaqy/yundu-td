const { source, simulation } = require('../tools/project.cjs');
const assert = require('node:assert/strict');
function suite() {
  const dt = 1 / 60;
  const near = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' != ' + b);
  for (const mode of [0, 1, 2]) {
    let count = 0,
      leaders = 0,
      eliteCount = 0,
      earnings = 0;
    for (let w = 1; w <= 30; w++) {
      g = fresh(mode);
      g.w = w;
      const p = planFor(w);
      const hpScale = bosses[w]
        ? 1
        : w <= 4
          ? 1.05
          : w <= 9
            ? 1.1
            : w <= 14
              ? 1.16
              : w <= 19
                ? 1.22
                : w === 26
                  ? 1.32
                  : w === 28
                    ? 1.15
                    : 1.3;
      assert.equal(wavePressure(w), hpScale);
      assert.equal(p.units.length, waves[w - 1][3]);
      assert.deepEqual(
        p.leaders.map((x) => x.name),
        bosses[w] || []
      );
      if (eliteWaves[w]) {
        const [name, host, ordinals] = eliteWaves[w];
        const hosts = p.units.filter((a) => a.k === host);
        assert.deepEqual(
          hosts.filter((a) => a.eliteId === name).map((a) => hosts.indexOf(a) + 1),
          ordinals
        );
      }
      let at = 0;
      for (const item of p.units) {
        spawn();
        const m = g.mobs.at(-1);
        if (m.k !== 5)
          near(
            m.max,
            difficulties[mode].hp *
              waves[w - 1][2] *
              (1 + w * 0.035) *
              (1 + Math.max(w - 10, 0) * 0.022) *
              [1, 0.73, 1.32, 0.85, 1.05][m.k] *
              hpScale
          );
        count++;
        earnings += bounty(m.k);
        assert.equal(m.k, item.name ? 5 : waves[w - 1][5][item.i % waves[w - 1][5].length]);
        if (item.name) {
          leaders++;
          assert(!item.eliteId && !m.startD);
        }
        if (item.eliteId) {
          eliteCount++;
          assert(!m.startD);
          assert.equal(m.eliteId, item.eliteId);
        }
        near(item.at, at);
        at +=
          difficulties[mode].gap *
          waves[w - 1][4] *
          1.19 *
          (p.mods.includes('阵') ? (item.i % 6 === 5 ? 3.5 : 0.5) : 1);
        const d = 0;
        assert.equal(m.entryId, '主道');
        near(m.d, d);
        near(m.startD, d);
        for (const f of ['x', 'z', 'yaw']) near(m[f], point(d)[f]);
        if (p.mods.includes('突') && [1, 3].includes(m.k)) {
          near(m.rush, d + 22);
          const saved = g.mobs;
          g.mobs = [m];
          g.running = true;
          tick(dt);
          assert.equal(m.dash, 0);
          m.d = d + 22;
          tick(dt);
          assert(m.dash > 0);
          near(m.rush, d + 65);
          g.mobs = saved;
        }
      }
    }
    assert.deepEqual([count, leaders, eliteCount, earnings], [1282, 10, 16, 20292]);
  }
  const unit = (id, d, x = 1, k = 0) => ({
    id,
    d,
    x,
    z: 0,
    hp: 1000,
    max: 1000,
    k,
    shield: 0,
    ice: 0,
    stun: 0,
    armor: 0,
    age: 0,
    slow: 0,
    mark: 0,
    phase: 0,
  });
  g = fresh();
  const t = { id: 99, x: 0, z: 0, k: 5, lv: 3, aim: 0, total: 0, count: 0, cool: 0 };
  const a = unit(8, 20),
    b = unit(1, 20),
    boss = unit(3, 1, 12, 5),
    doc = unit(4, 6, 10, 4);
  g.mobs = [a, b, boss, doc];
  assert.equal(selectTarget(t), boss);
  t.k = 1;
  assert.equal(selectTarget(t), a);
  a.shield = 999;
  for (const mode of [1, 2]) {
    t.aim = mode;
    assert.equal(selectTarget(t), a);
  }
  b.hp = 1150;
  doc.hp = 200;
  t.aim = 1;
  assert.equal(selectTarget(t), b);
  t.aim = 2;
  assert.equal(selectTarget(t), doc);
  t.aim = 3;
  assert.equal(selectTarget(t), boss);
  boss.hidden = true;
  assert.equal(selectTarget(t), b);
  t.aim = 4;
  assert.equal(selectTarget(t), doc);
  a.eliteId = '旗手';
  assert.equal(selectTarget(t), a);
  a.eliteId = null;
  doc.hp = 0;
  assert.equal(selectTarget(t), b);
  t.aim = 5;
  assert.equal(selectTarget(t), b);
  g.mobs = [unit(1, 20, -11), unit(2, 5, 11), unit(3, 8, 15)];
  t.k = 2;
  assert.equal(selectTarget(t).id, 2);
  t.k = 4;
  t.lv = 9;
  g.boons = [9];
  t.branch = 'A';
  near(hitRadius(t), 7.3);
  t.seal = 1;
  near(hitRadius(t), 6.5);
  t.seal = 0;
  t.k = 0;
  near(hitRadius(t), 8.3);
  t.k = 1;
  near(hitRadius(t), 8);
  t.k = 3;
  near(hitRadius(t), 4);
  g.mobs = [];
  attack(t);
  assert(t.cool >= 0.07);
  g = fresh();
  const tower = build(1, { x: -29, z: -8 }),
    dest = { x: -16, z: 0 };
  tower.aim = 4;
  tower.count = 4;
  tower.cool = 0.6;
  assert(moveTower(tower, dest));
  assert.equal(g.gold, 285);
  g.w = 1;
  const site = { x: -29, z: -8 };
  const before = { ...tower };
  for (const p of [null, { x: NaN, z: 3 }, { x: 0, z: 0 }, { x: -35, z: -14 }, dest])
    assert(!moveTower(tower, p));
  assert(!moveTower({ ...tower }, site));
  g.gold = 19;
  assert(!moveTower(tower, site));
  assert.equal(g.gold, 19);
  g.gold = 20;
  assert(moveTower(tower, site));
  assert.equal(g.gold, 0);
  assert.deepEqual(tower, { ...before, ...site });
  g = fresh();
  g.boons = [1];
  t.k = 3;
  t.lv = 4;
  const edge = 0.7 * (reach(t) + extraReach());
  for (const [dist, expected] of [
    [edge - 0.001, 100],
    [edge, 110],
    [edge + 0.001, 110],
  ]) {
    const enemy = unit(1, 0, dist);
    wound(enemy, 100, t);
    near(enemy.hp, 1000 - expected);
  }
  const shield = unit(1, 0, edge);
  shield.shield = 200;
  wound(shield, 100, t);
  near(shield.shield, 90);
  const far = unit(1, 0, edge);
  wound(far, 100, t, false, false);
  near(far.hp, 900);
  g.w = 1;
  g.running = true;
  g.mobs = [far];
  cast(far);
  near(far.hp, 900 - 160 * 1.42);
  const elite = (name) => ({ ...unit(2, 0), eliteId: name });
  g = fresh();
  const flag = elite('旗手'),
    other = elite('旗手'),
    soldier = unit(3, 3);
  g.mobs = [flag, other, soldier];
  flagAura();
  near(movement(soldier), 1.15);
  flag.hp = other.hp = 0;
  flagAura();
  near(movement(soldier), 1);
  const shadow = elite('影卫');
  advanceElite(shadow, 2);
  assert(!targetable(shadow));
  wound(shadow, 100, t);
  assert(targetable(shadow));
  advanceElite(shadow, 0.1);
  assert(!shadow.hidden);
  advanceElite(shadow, 5.9);
  assert(shadow.hidden);
  shadow.d = lengthRoad * 0.86;
  advanceElite(shadow, dt);
  assert(!shadow.hidden);
  const monk = elite('金钟僧');
  advanceElite(monk, 2.4);
  assert(monk.glow && !monk.guard);
  advanceElite(monk, 0.6);
  assert(monk.guard);
  monk.shield = 100;
  wound(monk, 100, t);
  assert.equal(monk.shield, 50);
  monk.stun = 0.1;
  advanceElite(monk, 0.01);
  monk.stun = 0;
  advanceElite(monk, 1);
  assert(!monk.guard);
  advanceElite(monk, 7);
  assert(monk.guard);
  advanceElite(monk, 2);
  assert(!monk.guard);
  const runner = elite('死士');
  wound(runner, 651);
  assert(runner.redAlert);
  advanceElite(runner, 0.59);
  assert(!runner.sprint);
  advanceElite(runner, 0.01);
  runner.slow = 0.4;
  near(movement(runner), 1.45 * 0.8);
  runner.dash = 1;
  runner.rage = true;
  near(movement(runner), 1.8 * 0.8);
  advanceElite(runner, 2);
  assert(!runner.sprint);
  wound(runner, 1);
  assert(!runner.redAlert);
  const elder = elite('魔教长老');
  g.towers = [t];
  g.mobs = [elder];
  t.lv = 9;
  advanceElite(elder, 4);
  assert.equal(elder.lock, t.id);
  elder.stun = 0.1;
  advanceElite(elder, 0.5);
  elder.stun = 0;
  advanceElite(elder, 0.5);
  assert(!t.seal);
  advanceElite(elder, 8);
  t.x = 25;
  advanceElite(elder, 1);
  assert(!t.seal);
  t.x = 0;
  advanceElite(elder, 8);
  advanceElite(elder, 1);
  assert.equal(skillRank(t), 2);
  assert.equal(t.lv, 9);
  for (let i = 0; i < 120; i++) advanceTimers(dt);
  assert.equal(skillRank(t), 9);
  assert(!compatibleSeal(t, elder));
  for (let i = 0; i < 300; i++) advanceTimers(dt);
  assert(compatibleSeal(t, elder));
  const dying = elite('魔教长老');
  advanceElite(dying, 4);
  wound(dying, 2000);
  assert(!dying.lock);
  function chief() {
    g = fresh();
    g.w = 30;
    g.spawned = 53;
    spawn();
    return g.mobs[0];
  }
  let m = chief();
  wound(m, m.max * 0.75);
  assert.equal(m.phase, 2);
  near(m.shield, m.max * 0.23);
  assert.equal(m.windup, 0.8);
  const speed = m.speed;
  m.stun = m.ice = 2;
  m.slow = 0.5;
  for (let i = 0; i < 48; i++) advanceTimers(dt);
  near(m.speed, speed * 1.45);
  assert(!(m.ice || m.stun || m.slow));
  wound(m, 1);
  advanceTimers(1);
  near(m.speed, speed * 1.45);
  m = chief();
  wound(m, m.max * 2);
  assert.equal(m.phase, 0);
  assert(!m.windup && !m.shield);
  m = chief();
  wound(m, m.max * 0.75);
  wound(m, m.max);
  advanceTimers(1);
  assert(!m.charged && !m.windup);
  g = fresh();
  const first = build(3, { x: 41, z: -21 });
  first.aim = 2;
  const old = structuredClone(g);
  for (const aim of [0, 1, 2, 3, 4, 5]) {
    const stored = structuredClone(g);
    stored.towers[0].aim = aim;
    assert.equal(migrateSave(snapshot(stored)).towers[0].aim, aim);
  }
  delete old.difficulty;
  delete old.waveSilver;
  const legacy = migrateSave(JSON.stringify(old));
  assert(legacy.retrain);
  assert.equal(legacy.difficulty, 1);
  assert.equal(legacy.towers[0].aim, 2);
  const draft = { ...g, w: 3, draft: true, offerIds: [0, 1, 2] };
  assert(migrateSave(snapshot(draft)).draft);
  for (const bad of [
    { schemaVersion: schemaVersion + 1 },
    { gold: -1 },
    { difficulty: 5 },
    { mobs: [{}] },
    { towers: [{ ...first, aim: 7 }] },
  ])
    assert.throws(() => migrateSave(JSON.stringify({ ...old, ...bad })));
  let data;
  emit = (event) => {
    if (event === 'checkpoint') data = snapshot(g);
  };
  start();
  assert(!snapshot(g));
  for (let i = 0; i < 9000 && !g.dead; i++) tick(dt);
  assert.equal(g.dead, -1);
  assert(g.report.leaks.length);
  g = migrateSave(data);
  assert.equal(g.waiting, -1);
  assert.equal(g.gold, 295);
  assert(!('mobs' in JSON.parse(data) || 'report' in JSON.parse(data)));
  function timing(rate) {
    g = fresh();
    g.w = 26;
    g.speed = rate;
    build(3, { x: -29, z: -8 });
    start();
    for (let i = 0; i < 1440; i += rate) {
      for (let j = 0; j < rate; j++) tick(dt);
      assert.equal(g.speed, rate);
    }
    assert(g.spawned > 20);
    assert(g.mobs.every((m) => m.startD === 0));
    g.speed = 1;
    return structuredClone(g);
  }
  const one = timing(1);
  assert.deepEqual(timing(2), one);
  assert.deepEqual(timing(4), one);
  console.log(
    'PASS schedules ×3, 1282 main entrance spawns, 16 elites, targeting, migration, retry, seal, interrupt, boss phases, 1/2/4x'
  );
}
new Function('assert', source(simulation) + ';(' + suite.toString() + ')()')(assert);
