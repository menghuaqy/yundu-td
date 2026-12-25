const aimNames = ['默认', '最强', '残血', '首领优先', '辅助优先', '最密集'];
const skillRank = (t) => (t.seal > 0 ? Math.min(2, t.lv) : t.lv);
function hitRadius(t) {
  const lv = skillRank(t);
  if (t.k === 1) return has(20) ? 10 : 8;
  if (t.k === 3 || t.k === 5) return 4;
  return (martial(t)?.radius ?? (t.k === 4 ? 5 : t.k === 0 && lv >= 3 ? 6 : 4)) + (has(9) ? 1.5 : 0);
}
function aimRule(t) {
  return [
    t.k === 5 ? '华山先攻首领，其次最前' : '攻击最前的敌人',
    '当前生命最高，不计护盾',
    '当前生命最低，不计护盾',
    '优先首领，否则最前',
    '旗手、长老、药师中最前者，否则最前',
    (t.k === 1 || t.k === 3 || t.k === 5 ? '估算周围' : '群攻半径') + hitRadius(t) + ' 米内敌人数，取最多',
  ][t.aim];
}
const targetable = (m) => m.hp > 0 && !m.hidden;
function selectTarget(t) {
  let best = null,
    high = -Infinity;
  const r = reach(t) + extraReach(),
    aim = t.aim || 0;
  for (const m of g.mobs) {
    if (!targetable(m) || range(t, m) > r) continue;
    let score = m.d;
    switch (aim) {
      case 0:
        if (t.k === 5 && m.k === 5) score += 500;
        break;
      case 1:
        score = m.hp;
        break;
      case 2:
        score = -m.hp;
        break;
      case 3:
        score = Number(m.k === 5);
        break;
      case 4:
        score = Number(m.k === 4 || m.eliteId === '旗手' || m.eliteId === '魔教长老');
        break;
      case 5: {
        const radius = hitRadius(t);
        score = 0;
        for (const other of g.mobs) if (other.hp > 0 && range(m, other) <= radius) score++;
        break;
      }
    }
    if (
      score > high ||
      (aim >= 3 && score === high && (m.d > best.d || (m.d === best.d && m.id < best.id)))
    ) {
      high = score;
      best = m;
    }
  }
  return best;
}
