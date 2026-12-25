const { source, simulation } = require('../tools/project.cjs');
function suite() {
  // Formerly compatible school combinations must now deal only their own damage.
  function arrange(ka, kb) {
    g = fresh();
    g.gold = 5000;
    const a = build(ka, { x: -29, z: -8 }),
      b = build(kb, { x: -17, z: -8 });
    for (const t of [a, b]) {
      assert(upgrade(t));
      assert(upgrade(t));
    }
    start();
    spawn();
    const m = g.mobs[0];
    Object.assign(m, { x: -23, z: -8, k: ka === 4 ? 2 : 0, hp: 1e6, max: 1e6 });
    return [a, b, m];
  }
  for (const [ka, kb] of [
    [0, 1],
    [2, 3],
    [4, 5],
    [0, 4],
    [2, 1],
    [3, 5],
  ]) {
    const [a, b, m] = arrange(ka, kb);
    assert(!('pairs' in g));
    assert(!('combo' in g.report));
    emit = (event) => assert.notEqual(event, 'duet');
    for (let i = 0; i < 8; i++) {
      advanceStatus();
      attack(a);
      if (ka === 3) m.hp = 1;
      attack(b);
      if (m.hp <= 0) break;
    }
    assert(a.total > 0 && b.total > 0);
    assert(!a.rapid && !a.duoCD && !b.duoCD);
  }
  emit = () => {};
  for (const q of Object.keys(techniquesActive))
    for (const w of Object.keys(techniquesActive)) {
      g = fresh();
      assert.equal(equip([q, w]), q !== w);
      if (q === w) continue;
      const t = build(0, { x: -29, z: -8 });
      assert(!castSkill(q, t, t));
      start();
      assert(!equip([q, w]));
      assert(!castSkill(q, { x: 200, z: 3 }, t));
      for (const id of [q, w]) {
        if (id === 'shift') assert(!castSkill(id, t, t));
        assert(castSkill(id, id === 'shift' ? { x: -16, z: 0 } : { x: -20, z: -7 }, t));
        assert(!castSkill(id, t, t));
        assert(cooldownRemaining(id) > 0);
      }
    }
  for (let seed = 1; seed <= 80; seed++) {
    g = fresh(1, seed);
    equip(['drum', 'anchor']);
    assert(!cast({ x: 0, z: 0 }));
    for (const w of drafts) {
      g.w = w;
      openDraft();
      for (let j = 0; j < 2; j++) {
        assert(!options().some((id) => [3, 12, 33].includes(id)));
        rerollDraft();
      }
      assert(takeGift(options()[0]));
    }
  }
  const [a, , m] = arrange(2, 3);
  a.swift = 240;
  g.drum = { x: a.x, z: a.z, end: 480 };
  assert.equal(haste(a), 1.55);
  m.eliteId = '魔教长老';
  m.lock = a.id;
  assert(castSkill('anchor', m));
  assert(!m.lock);
  assert(cast(m));
  let total = 0;
  for (let i = 0; i < 180; i++) {
    g.frame = i;
    total += +stopMovement(m, 1 / 60);
  }
  assert(total <= 108);
  console.log('PASS 3A unlinked schools and 12 ordered loadouts');
}
new Function('assert', source(simulation) + ';(' + suite.toString() + ')()')(require('node:assert/strict'));
