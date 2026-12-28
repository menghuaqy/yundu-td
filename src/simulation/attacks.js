function attackInterval(k, t) {
  const s = t && martial(t);
  return (
    schools[k][5] /
    haste(t) /
    (has(2) ? 1.16 : 1) /
    (has(16) ? 1.2 : 1) /
    (1 + (s?.haste || 0) + (s?.combo || 0) * Math.min(5, t?.streak || 0))
  );
}
function attack(t) {
  const p = selectTarget(t);
  if (!p) {
    t.cool = 0.07;
    return;
  }
  const k = t.k,
    s = martial(t),
    pro = skillRank(t) >= 3,
    D = damage(t);
  t.count++;
  if (s) t.cycle = (t.cycle || 0) + 1;
  t.focusHits = t.focusId === p.id ? (t.focusHits || 0) + 1 : 0;
  t.focusId = p.id;
  if (s) {
    t.streak = t.lockOn === p.id ? (t.streak || 0) + 1 : 0;
    t.lockOn = p.id;
  }
  t.cool += attackInterval(k, t);
  t.yaw = Math.atan2(p.x - t.x, p.z - t.z);
  const h = sourceHit(t),
    atk = D * (has(13) && t.count % 4 === 0 ? 1.65 : 1);
  const wind = t.wind;
  t.wind = false;
  const groupPower = unity();
  const bonus = (m) => {
    let pct = groupPower;
    if (k === 0 && has(19) && m.stun > 0) pct += 25;
    if (k === 3 && has(25) && m.hp < m.max * 0.35) pct += 20;
    if (k === 4 && has(27) && m.armor > 0) pct += 12;
    if (k === 5 && wind) pct += 20;
    if (k === 5 && has(29) && (m.k === 4 || m.eliteId === '旗手' || m.eliteId === '魔教长老')) pct += 35;
    if (has(30) && p === m) pct += 3 * Math.min(6, t.focusHits);
    if (has(31) && m.stun > 0) pct += 18;
    if (has(34) && g.towers.length <= 8) pct += 20;
    if (has(35)) pct += Math.min(15, (rule().life - g.hp) * 1.5);
    return 1 + Math.min(50, pct) / 100;
  };
  const direct = (m, ratio, crit = false, factor = bonus(m)) => deal(m, atk * ratio * factor, h, crit);
  const extra = (m, ratio) =>
    queueEvent(t.id, () => {
      if (m.hp > 0) {
        deal(m, D * ratio, sourceHit(t, 'extra', h.seq));
        emit('secondary', t, m, false);
      }
    });
  if (k === 3) {
    const crit = !s?.poison && t.count % (pro ? 3 : 5) === 0;
    emit('attack', t, p, crit);
    direct(p, (s?.ratio || 1) * (crit ? 3 : 1), crit);
    if (has(24) && t.count % 6 === 0) for (const m of nearest(p, 4, 1, true)) extra(m, 0.9);
    if (s?.poison) addPoison(t, p, D, s);
    if (s?.volley && t.cycle % 12 === 0) for (const m of nearest(p, 5, 4, true)) extra(m, s.volley);
  } else if (k === 1) {
    emit('attack', t, p, pro);
    const seen = new Set();
    let last = t,
      m = p,
      ratio = 1;
    while (m && seen.size < (s?.jumps || (pro ? 5 : 3))) {
      seen.add(m);
      direct(m, ratio);
      if (pro) inflict(m, t, 'chill', 0.24, 0.85);
      emit('chain', last, m, seen.size - 1);
      last = m;
      ratio *= s?.fall || 0.83;
      m = null;
      let d = hitRadius(t);
      for (const u of g.mobs)
        if (targetable(u) && !seen.has(u) && range(last, u) < d) {
          d = range(last, u);
          m = u;
        }
    }
    if (has(21) && seen.size === 1) extra(p, 0.5);
    if (s?.echo && seen.size >= 4) extra(p, s.echo);
    if (s?.zone && t.cycle % 3 === 0) {
      t.field = {
        id: t.id,
        x: p.x,
        z: p.z,
        radius: s.zone,
        power: D * s.pulse,
        hit: sourceHit(t, 'field'),
        next: until(0.5),
        end: until(3),
        slow: s.slows,
      };
      emit('special', t, p, s.zone);
    }
  } else if (k === 5) {
    const boss = p.k === 5,
      critical = pro && p.hp < p.max * (boss && t.branch === 'A' ? 0.4 : s?.threshold || 0.4);
    emit('attack', t, p, critical);
    const killed = direct(
      p,
      (critical ? 2 : 1) * (boss ? (s?.boss || 1.85) * (1 + (s?.lock || 0) * Math.min(4, t.streak)) : 1),
      critical
    );
    if (boss && s?.fourth && (t.streak + 1) % 4 === 0) extra(p, s.fourth);
    if (killed && has(28)) t.wind = true;
    if (killed && s?.refund) {
      t.cool = Math.max(0.15, t.cool - attackInterval(k) * s.refund);
      if (s.chase) {
        const u = g.mobs
          .filter((m) => targetable(m) && range(t, m) <= reach(t) + extraReach())
          .sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
        if (u) extra(u, s.chase);
      }
    }
  } else {
    const radius = hitRadius(t),
      heavy = s?.heavy && t.cycle % 3 === 0,
      palm = k === 4 && pro && t.count % 2 === 0;
    const roots = s?.root && t.cycle % 5 === 0 ? [p, ...nearest(p, radius, 2)] : [];
    const push = s?.push && t.cycle % 4 === 0;
    emit('attack', t, p, k === 4 ? palm : pro);
    for (const m of g.mobs)
      if (m.hp > 0 && range(m, p) <= radius) {
        const factor = bonus(m);
        let ratio = 1;
        if (k === 0) {
          if (m === p && has(18) && t.count % 4 === 0) inflict(m, t, 'marks', 0.1, 2);
          const duration = roots.includes(m) ? s.root : s?.stun || (pro ? 0.48 : 0.24);
          stunEnemy(m, duration * (m.k === 5 ? 0.3 : 1), t);
          ratio = heavy ? s.heavy + (range(m, p) <= 3 ? s.core || 0 : 0) : s?.ratio || 1;
        } else if (k === 2) {
          inflict(m, t, 'chill', s?.slow || (pro ? 0.55 : 0.38), 2 + (has(22) ? 0.7 : 0));
          if (pro)
            inflict(
              m,
              t,
              'marks',
              s?.mark || 0.2,
              (s?.duration || 2) + (has(23) ? 0.8 : 0),
              Math.max(s?.anti || 0, has(23) ? 0.2 : 0)
            );
          if (s?.freeze) freezeHit(t, m, s, D);
        } else {
          ratio = palm ? 1.68 : 1;
          const seconds = (s?.armor || 4) + (has(27) ? 1 : 0);
          m.armor = Math.max(m.armor || 0, seconds);
          if (s?.brittle) m.brittleUntil = until(seconds);
          if (push) {
            const moved = pushBack(m, s.push);
            if (s.bossExtra && (moved || m.k === 5)) extra(m, moved ? s.pushed : s.bossExtra);
          }
        }
        direct(m, ratio, false, factor);
      }
    if (roots.length || heavy || push) emit('special', t, p, radius);
    emit('splash', p, t, radius);
  }
  resolveEvents();
}
