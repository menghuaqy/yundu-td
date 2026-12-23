function start() {
  if (g.running || g.draft || g.dead || g.w >= waves.length || !g.towers.length) return;
  emit('checkpoint');
  g.w++;
  g.running = true;
  g.next = 0;
  g.spawned = 0;
  g.waiting = -1;
  emit('wave');
}
function spawn() {
  let [, , base, n, gap, set, boss, mods = ''] = waves[g.w - 1],
    i = g.spawned++;
  const lineup = bosses[g.w] || [],
    spacing = g.w === 30 ? 14 : 9;
  let name = lineup[lineup.length - 1 - (n - 1 - i) / spacing],
    k = name ? 5 : set[i % set.length];
  let hp =
    (k === 5 ? rule().boss : rule().hp) *
    base *
    (1 + g.w * 0.035) *
    [1, 0.73, 1.32, 0.85, 1.05, name === '黑旗盟主' ? 10.5 : g.w === 30 ? 6 : lineup.length === 2 ? 8 : 9][k];
  const shield = k === 2 && mods.includes('盾') ? hp * rule().shield : 0;
  g.mobs.push({
    k,
    name,
    id: ++g.uid,
    hp,
    max: hp,
    d: 0,
    ...point(0),
    shield,
    phase: 0,
    dash: 0,
    rush: mods.includes('突') && (k === 1 || k === 3) ? 22 : 0,
    aid: mods.includes('医') && k === 4 ? 4 : 0,
    rage: mods.includes('怒') && k !== 5,
    slow: 0,
    ice: 0,
    stun: 0,
    armor: 0,
    mark: 0,
    lane: (((i * 7) % 5) - 2) * 0.46,
    speed: ((rule().pace * lengthRoad) / 39) * [1, 1.42, 0.82, 1.2, 1, 0.88][k],
  });
  g.next += rule().gap * gap * 1.19 * (mods.includes('阵') ? (i % 6 === 5 ? 3.5 : 0.5) : 1);
}
function healAllies(m, f) {
  for (let a of g.mobs) if (a.hp > 0 && range(a, m) <= 9) a.hp = Math.min(a.max, a.hp + a.max * f);
  emit('heal', m);
}
function phase(m) {
  let final = m.name === '黑旗盟主';
  if (m.phase >= (final ? 2 : 1) || m.hp > m.max * (final ? (m.phase === 0 ? 0.68 : 0.32) : 0.5)) return;
  m.phase++;
  if (m.name === '铁判' || m.name === '雷使' || (final && m.phase === 1)) {
    m.shield = m.max * 0.23;
    emit('phase', m, '金钟护体');
  } else if (m.name === '风使' || final) {
    m.speed *= 1.45;
    m.ice = m.slow = m.stun = 0;
    emit('phase', m, '疾行冲关');
  } else if (m.name === '药尊') {
    healAllies(m, 0.18);
    emit('phase', m, '回春');
  }
}
function wound(m, v, t, crit = false) {
  if (m.hp <= 0) return;
  if (has(4) && m.k === 2) v *= 1.42;
  if (has(5) && (m.k === 1 || m.k === 3)) v *= 1.3;
  if (has(7) && m.k === 5) v *= 1.32;
  if (has(8) && (m.stun > 0 || m.ice > 0)) v *= 1.2;
  if (has(11) && m.hp < m.max * 0.4) v *= 1.35;
  if (has(15) && (m.k === 2 || m.k === 5)) v *= 1.35;
  if (m.shield > 0) {
    let mult = (has(6) ? 2 : 1) * (t?.k === 4 ? 2 : 1),
      absorb = Math.min(m.shield, v * mult);
    m.shield -= absorb;
    v -= absorb / mult;
    if (t) t.total += absorb;
    if (m.shield === 0) {
      if (has(6)) m.stun = Math.max(1, m.stun);
      emit('break', m);
    }
    if (v <= 0) return;
  }
  if (m.k === 2 && m.armor <= 0 && !(t?.k === 3 && t.lv >= 3)) v *= 0.58;
  if (m.mark > 0) v *= 1.2;
  if (t) t.total += Math.min(v, m.hp);
  m.hp -= v;
  emit('hit', m, v, crit);
  if (m.k === 5 && m.hp > 0) phase(m);
}
function cast(p) {
  if (!p || !g.running || g.cd > 0 || g.dead) return false;
  g.cd = g.boons.includes(3) ? 23 : 35;
  emit('cast', p);
  for (let m of g.mobs)
    if (range(m, p) < spellRadius()) {
      wound(m, waves[g.w - 1][2] * 1.42 * (has(12) ? 2 : 1), null, true);
      m.stun = m.k === 5 ? 0.48 : 1.8;
    }
  return true;
}
function attackInterval(k) {
  return schools[k][5] / (has(2) ? 1.16 : 1) / (has(16) ? 1.2 : 1);
}
function attack(t) {
  let k = t.k,
    lv = t.lv,
    pro = lv >= 3,
    r = reach(t) + extraReach();
  let best = null,
    max = -Infinity;
  for (let m of g.mobs) {
    if (m.hp <= 0 || range(t, m) > r) continue;
    let score = t.aim === 1 ? m.hp : t.aim === 2 ? -m.hp : m.d + (k === 5 && m.k === 5 ? 500 : 0);
    if (score > max) {
      max = score;
      best = m;
    }
  }
  if (!best) {
    t.cool = 0.07;
    return;
  }
  let p = best,
    atk = damage(t);
  t.cool += attackInterval(k);
  t.count++;
  t.yaw = Math.atan2(p.x - t.x, p.z - t.z);
  if (has(13) && t.count % 4 === 0) atk *= 1.65;
  emit(
    'attack',
    t,
    p,
    k === 3
      ? t.count % (pro ? 3 : 5) === 0
      : k === 5
        ? pro && p.hp < 0.4 * p.max
        : k === 4
          ? pro && t.count % 2 === 0
          : pro
  );
  if (k === 1) {
    let last = t,
      used = new Set();
    for (let i = 0; i < (pro ? 5 : 3) && p; i++) {
      used.add(p);
      wound(p, atk, t);
      if (pro && p.k !== 3) {
        p.ice = Math.max(p.ice, 0.85);
        p.slow = Math.max(p.slow, 0.24);
      }
      emit('chain', last, p, i);
      last = p;
      atk *= 0.83;
      p = null;
      let d = 8;
      for (let m of g.mobs)
        if (m.hp > 0 && !used.has(m) && range(last, m) < d) {
          d = range(last, m);
          p = m;
        }
    }
  } else if (k === 3 || k === 5) {
    let crit = k === 3 ? t.count % (pro ? 3 : 5) === 0 : pro && p.hp < 0.4 * p.max;
    wound(p, atk * (crit ? (k === 3 ? 3 : 2) : 1) * (k === 5 && p.k === 5 ? 1.85 : 1), t, crit);
  } else {
    let R = (k === 4 ? 5 : k === 0 && pro ? 6 : 4) + (has(9) ? 1.5 : 0);
    for (let m of g.mobs)
      if (m.hp > 0 && range(p, m) <= R) {
        if (k === 0) m.stun = Math.max(m.stun, (pro ? 0.48 : 0.24) * (m.k === 5 ? 0.3 : 1));
        if (k === 2) {
          if (m.k !== 3) {
            m.ice = 2;
            m.slow = Math.max(m.slow, pro ? 0.55 : 0.38);
          }
          if (pro) m.mark = 2;
        }
        if (k === 4) m.armor = 4;
        wound(m, atk * (k === 4 && pro && t.count % 2 === 0 ? 1.68 : 1), t);
      }
    emit('splash', p, t, R);
  }
}
function tick(dt) {
  if (g.dead || g.draft) return;
  if (!g.running) {
    if (g.waiting >= 0 && g.auto && g.towers.length) {
      g.clock += dt;
      g.waiting -= dt;
      if (g.waiting <= 0) start();
    }
    return;
  }
  g.clock += dt;
  g.cd = Math.max(0, g.cd - dt);
  g.next -= dt;
  if (g.spawned < waves[g.w - 1][3] && g.next <= 0) spawn();
  for (let t of g.towers) {
    t.cool -= dt;
    if (t.cool <= 0) attack(t);
  }
  for (let i = g.mobs.length - 1; i >= 0; i--) {
    let m = g.mobs[i];
    if (m.hp <= 0) {
      g.gold += m.k === 5 ? 90 : 5 + Math.floor(g.w / 4);
      g.kills++;
      emit('kill', m);
      g.mobs.splice(i, 1);
      continue;
    }
    if (m.k === 4) m.hp = Math.min(m.max, m.hp + dt * m.max * 0.016);
    if (m.aid > 0 && (m.aid -= dt) <= 0) {
      m.aid = 4;
      healAllies(m, 0.065);
    }
    if (m.rush && m.d >= m.rush) {
      m.rush += 43;
      m.dash = 1.1;
      emit('dash', m);
    }
    if (m.dash > 0) m.dash -= dt;
    m.ice -= dt;
    m.stun -= dt;
    m.armor -= dt;
    m.mark -= dt;
    if (m.ice <= 0) m.slow = 0;
    if (m.stun <= 0)
      m.d += m.speed * dt * (1 - m.slow) * (m.dash > 0 ? 1.8 : 1) * (m.rage && m.hp < m.max * 0.4 ? 1.37 : 1);
    if (m.d >= lengthRoad) {
      let loss = m.name === '黑旗盟主' ? rule().life : m.k === 5 ? 6 : 1;
      g.hp = Math.max(0, g.hp - loss);
      g.mobs.splice(i, 1);
      emit('leak', m, loss);
      if (!g.hp) {
        g.running = false;
        g.dead = -1;
        emit('over', m);
        return;
      }
      continue;
    }
    let q = point(m.d);
    m.yaw = q.yaw;
    m.x = q.x + m.lane * Math.cos(q.yaw);
    m.z = q.z - m.lane * Math.sin(q.yaw);
  }
  if (!g.mobs.length && g.spawned === waves[g.w - 1][3]) {
    g.running = false;
    g.gold += waveReward(g.w);
    g.waiting = rule().wait - (g.w < 10 ? 0 : 2);
    if (g.w === waves.length) {
      g.dead = 1;
      emit('over');
      return;
    }
    g.draft = drafts.includes(g.w);
    emit('clear');
  }
}
