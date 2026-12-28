const preparing = () => !g.dead && !g.scrollPending && !g.draft && !g.pending && !g.running;
const techniquesActive = {
  star: ['落星诀', '劫', 35, 10, '轰击敌群并眩晕，空放也计冷却'],
  anchor: ['千斤坠', '定', 45, 8, '定身 1.6 秒，首领 0.55 秒，可打断长老。空放也计冷却'],
  drum: ['战鼓令', '鼓', 50, 10, '区域持续 8 秒，圈内弟子攻速 +35%'],
  shift: ['神行诀', '移', 30, 0, '选择弟子再点空地，免费迁移并加速 20% 持续 4 秒'],
};
function blankCD() {
  return { star: 0, anchor: 0, drum: 0, shift: 0 };
}
const loadoutValid = (ids) =>
  Array.isArray(ids) &&
  ids.length === 2 &&
  ids[0] !== ids[1] &&
  ids.every((id) => typeof id === 'string' && Object.hasOwn(techniquesActive, id));
function equip(ids) {
  if (!preparing() || g.locked || g.w || !loadoutValid(ids)) return false;
  g.skills = ids.slice();
  return true;
}
const cooldownRemaining = (id) => g.cooldowns[id];
const canCast = (id) =>
  g.running && !g.dead && !g.scrollPending && !g.draft && g.skills.includes(id) && !cooldownRemaining(id);
const skillRadius = (id) => (id === 'star' ? spellRadius() : techniquesActive[id][3]);
function castSkill(id, p, t) {
  if (
    !canCast(id) ||
    !p ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.z) ||
    Math.abs(p.x) > 54 ||
    Math.abs(p.z) > 26
  )
    return false;
  if (id === 'shift') {
    if (!moveTower(t, p, true)) return false;
    t.swift = until(4);
  }
  g.cooldowns[id] = id === 'star' && has(3) ? 23 : techniquesActive[id][2];
  if (g.report) g.report.casts++;
  if (id === 'star') starfall(p);
  else {
    if (id === 'drum') g.drum = { x: p.x, z: p.z, end: until(8) };
    if (id === 'anchor')
      for (const u of g.mobs)
        if (u.hp > 0 && range(u, p) <= 8) {
          stunEnemy(u, u.k === 5 ? 0.55 : 1.6);
          if (u.eliteId) eliteHit(u);
        }
    emit('active', p, id);
  }
  return true;
}
function cast(p) {
  return castSkill('star', p);
}
function haste(t) {
  if (!t) return 1;
  return 1 + ((g.drum && range(g.drum, t) <= 10 ? 0.35 : 0) + (t.swift > frame() ? 0.2 : 0));
}
function combatTimers(dt) {
  for (const id of g.skills)
    g.cooldowns[id] = Math.max(0, g.cooldowns[id] - dt * (endless() ? 1 + 0.06 * scrollLevel('send') : 1));
  if (g.drum?.end <= frame()) g.drum = null;
}
