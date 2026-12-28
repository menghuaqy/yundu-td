// Only direct hits and the active spell can start a new chain of effects.
function sourceHit(t, kind = 'direct', seq = t?.count || 0) {
  return { id: t?.id ?? 0, t, seq, kind, trigger: kind === 'direct' || kind === 'active' };
}
function wound(m, v, t, crit = false, directHit = !!t) {
  deal(m, v, sourceHit(t, !t ? 'active' : directHit ? 'direct' : 'extra'), crit);
  resolveEvents();
}
function deal(m, v, h, crit = false) {
  if (m.hp <= 0) return false;
  const { t, kind } = h,
    direct = kind === 'direct',
    s = direct ? martial(t) : null;
  if (g.report && t?.branch) g.report.styles[pathName(t)] = t.lv;
  if (m.eliteId) eliteHit(m);
  if (t && endless()) v *= scrollFactor(m);
  if (m.guard) v *= 0.5;
  if (direct && has(1) && range(t, m) >= 0.7 * (reach(t) + extraReach())) v *= 1.1;
  if (h.trigger) {
    if (has(4) && m.k === 2) v *= 1.42;
    if (has(5) && (m.k === 1 || m.k === 3)) v *= 1.3;
    if (has(7) && m.k === 5) v *= 1.32;
    if (has(8) && (m.stun > 0 || m.ice > 0)) v *= 1.2;
    if (has(11) && m.hp < m.max * 0.4) v *= 1.35;
    if (has(15) && (m.k === 2 || m.k === 5)) v *= 1.35;
  }
  if (m.shield > 0) {
    const factor = direct && t.k === 4 ? (s?.shield || 2) + (has(26) ? 0.5 : 0) : 1;
    const mult = Math.min(5, factor * (h.trigger && has(6) ? 2 : 1)),
      absorb = Math.min(m.shield, v * mult);
    m.shield -= absorb;
    v -= absorb / mult;
    if (t) {
      g.participated |= 1 << t.k;
      t.total += absorb;
      t.broken = (t.broken || 0) + absorb;
    }
    if (g.report) {
      g.report.shield += absorb;
      credit(m, h, 0, absorb);
    }
    if (m.shield === 0) {
      if (h.trigger && has(6)) stunEnemy(m, m.k === 5 ? 0.3 : 1, t);
      if (s?.shatter) {
        const D = damage(t);
        queueEvent(t.id, () => {
          for (const u of nearest(m, 5, 5)) deal(u, D * s.shatter, sourceHit(t, 'extra', h.seq));
        });
      }
      emit('break', m);
    }
    if (v <= 0) return false;
  }
  if (m.k === 2 && kind !== 'poison' && !(m.armor > 0)) {
    const pierce = direct && t.k === 3 && skillRank(t) >= 3 ? (s ? s.pierce || 0 : 1) : 0;
    v *= 1 - 0.42 * (1 - pierce);
  }
  if (m.k === 2 && m.brittleUntil > frame() && !m.shield) v *= 1.08;
  if (m.mark > 0) v *= 1 + (m.exposed || 0.2);
  const hp = Math.min(v, m.hp);
  if (t && hp > 0) {
    g.participated |= 1 << t.k;
    t.total += hp;
  }
  if (g.report) {
    g.report.damage += hp;
    credit(m, h, hp, 0);
    g.report.excess = (g.report.excess || 0) + v - hp;
  }
  m.hp -= hp;
  if (m.hp <= 0) {
    m.windup = m.lock = 0;
    onDeath(m, h);
  }
  if (m.eliteId === '死士' && m.hp > 0 && m.hp < m.max * 0.35 && m.sprintAt === undefined) {
    m.sprintAt = m.age + 0.6;
    m.redAlert = true;
  }
  emit('hit', m, hp, crit);
  if (m.k === 5 && m.hp > 0) phase(m);
  return m.hp === 0;
}
function starfall(p) {
  emit('cast', p);
  let kills = 0;
  for (const m of g.mobs)
    if (m.hp > 0 && range(m, p) < spellRadius()) {
      if (deal(m, currentBase() * 1.42 * (has(12) ? 2 : 1), sourceHit(null, 'active'), true)) kills++;
      stunEnemy(m, m.k === 5 ? 0.48 : 1.8);
      if (m.eliteId) eliteHit(m);
    }
  if (has(33)) g.cooldowns.star -= Math.min(8, kills);
  resolveEvents();
  return true;
}
