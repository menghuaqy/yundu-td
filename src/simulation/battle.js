// Regular campaign waves only. Keep boss escorts and all endless templates at their existing stats.
function wavePressure(w) {
  if (bosses[w]) return 1;
  if (w <= 4) return 1.05;
  if (w <= 9) return 1.1;
  if (w <= 14) return 1.16;
  if (w <= 19) return 1.22;
  // The shield / healer wave already scales with both enemy HP and recovery.
  if (w === 28) return 1.15;
  if (w === 26) return 1.32;
  return 1.3;
}
function start() {
  if (
    g.scrollPending ||
    g.pending ||
    g.running ||
    g.draft ||
    g.dead ||
    (endless() ? g.endlessWave >= endlessLimit : g.w >= waves.length) ||
    !g.towers.length
  )
    return;
  g.retrain = false;
  g.locked = true;
  emit('checkpoint');
  if (!endless()) g.w++;
  g.waveSilver = 0;
  g.running = true;
  g.next = 0;
  g.spawned = 0;
  g.waiting = -1;
  g.elapsed = 0;
  beginReport();
  for (const t of g.towers) credit({ k: -1 }, sourceHit(t), 0, 0);
  for (const t of g.towers) if ([5, 8].includes(t.lv)) trackRank(t);
  g.lastInterest = g.closingGold = null;
  emit('wave');
}
function spawn() {
  const { units, mods, base, leaders } = endless() ? getWavePlan() : planFor(g.w);
  const { i, k, name, entryId, startD, delay, eliteId } = units[g.spawned++];
  let hp =
    (k === 5 ? rule().boss : rule().hp) *
    base *
    (endless() ? (k === 5 ? 1 : endlessPressure(endlessNumber())) : wavePressure(g.w)) *
    (endless() ? 2.05 : (1 + g.w * 0.035) * (1 + Math.max(g.w - 10, 0) * (k === 5 ? 0.035 : 0.022))) *
    [
      1,
      0.73,
      1.32,
      0.85,
      1.05,
      name === '黑旗盟主' ? chiefHealth : currentTemplate() === 30 ? 6 : leaders.length === 2 ? 8 : 9,
    ][k];
  const shield = k === 2 && mods.includes('盾') ? hp * rule().shield : 0;
  g.mobs.push({
    k,
    name,
    id: ++g.uid,
    hp,
    max: hp,
    d: startD,
    peak: startD,
    startD,
    entryId,
    eliteId,
    age: 0,
    ...point(startD),
    shield,
    phase: 0,
    dash: 0,
    rush: mods.includes('突') && (k === 1 || k === 3) ? startD + 22 : 0,
    aid: mods.includes('医') && k === 4 ? 4 : 0,
    rage: mods.includes('怒') && k !== 5,
    slow: 0,
    ice: 0,
    stun: 0,
    armor: 0,
    mark: 0,
    lane: (((i * 7) % 5) - 2) * 0.46,
    speed:
      (endless() ? getWavePlan().speed : 1) *
      ((rule().pace * lengthRoad) / 39) *
      [1, 1.42, 0.82, 1.2, 1, 0.88][k],
  });
  g.next += delay;
}
function healAllies(m, f) {
  for (let a of g.mobs)
    if (a.hp > 0 && range(a, m) <= 9) a.hp = Math.min(a.max, a.hp + a.max * f * (1 - (a.antiHeal || 0)));
  if (g.report) g.report.heals++;
  emit('heal', m);
}
function phase(m) {
  let final = m.name === '黑旗盟主';
  if (m.phase >= (final ? 2 : 1) || m.hp > m.max * (final ? (m.phase === 0 ? 0.68 : 0.32) : 0.5)) return;
  m.phase++;
  if (m.name === '铁判' || m.name === '雷使' || (final && m.phase === 1)) {
    m.shield = m.max * 0.23;
    emit('phase', m, '金钟护体');
    if (final && m.hp <= m.max * 0.32) phase(m);
  } else if (final) {
    m.windup = 0.8;
    emit('phase', m, '即将解控冲关');
  } else if (m.name === '风使') {
    m.speed *= 1.45;
    clearControl(m);
    emit('phase', m, '疾行冲关');
  } else if (m.name === '药尊') {
    healAllies(m, 0.18);
    emit('phase', m, '回春');
  }
}
function tick(dt) {
  if (g.scrollPending || g.pending || g.dead || g.draft) return;
  if (!g.running) {
    if (g.waiting >= 0 && g.auto && g.towers.length) {
      g.clock += dt;
      g.waiting -= dt;
      if (g.waiting <= 0) start();
    }
    return;
  }
  g.clock += dt;

  g.combatTime += dt;
  g.elapsed = (g.elapsed || 0) + dt;
  g.next -= dt;
  if (g.spawned < waves[currentTemplate() - 1][3] && g.next <= 0) spawn();
  advanceTimers(dt);
  advanceStatus();
  combatTimers(dt);
  for (let t of g.towers) {
    t.cool -= dt;
    if (t.cool <= 0) attack(t);
  }
  if (eliteWaves[currentTemplate()]?.[0] === '旗手') flagAura();
  for (let i = g.mobs.length - 1; i >= 0; i--) {
    let m = g.mobs[i];
    if (m.hp <= 0) {
      const silver = bounty(m.k);
      g.gold += silver;
      checkRanks();
      g.waveSilver += silver;
      g.kills++;
      noteEnemy(m);
      emit('kill', m, silver);
      g.mobs.splice(i, 1);
      continue;
    }
    if (m.eliteId && m.stun > 0) eliteHit(m);
    if (m.k === 4) m.hp = Math.min(m.max, m.hp + dt * m.max * 0.016 * (1 - (m.antiHeal || 0)));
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
    m.armor -= dt;
    if (!stopMovement(m, dt)) {
      if (g.report && m.slow) g.report.slow = (g.report.slow || 0) + dt;
      m.d += m.speed * dt * movement(m);
    }
    if (m.hidden && m.d > 0.85 * lengthRoad) m.hidden = false;
    m.peak = Math.max(m.peak || 0, m.d);
    if (m.d >= lengthRoad) {
      g.leaked++;
      let loss = m.name === '黑旗盟主' ? rule().life : m.k === 5 ? 6 : 1;
      if (g.report) {
        noteEnemy(m, true);
        g.report.loss += Math.min(loss, g.hp);
        g.report.minHP = Math.max(0, g.hp - loss);
      }
      g.hp = Math.max(0, g.hp - loss);
      g.mobs.splice(i, 1);
      emit('leak', m, loss);
      if (!g.hp) {
        g.running = false;
        g.dead = -1;
        if (g.report)
          Object.assign(g.report, {
            fatal: g.report.leaks.at(-1),
            balance: g.gold,
            missed: missedRank(g.report),
          });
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
  if (!g.mobs.length && g.spawned === waves[currentTemplate() - 1][3]) {
    g.running = false;
    finishWave();
    if (endless()) {
      g.gold += endlessReward;
      g.waveSilver += endlessReward;
    }
    settleInterest();
    g.waiting = rule().wait - (g.w < 10 ? 0 : 2);
    if (endless()) {
      g.endlessWave++;

      if (g.endlessWave % 5 === 0 && g.endlessWave < 50) {
        g.scrollPending = g.endlessWave;
        g.lastBossText = g.report?.leaks.some((a) => a.k === 5)
          ? '首领漏过'
          : g.report?.bossRoad.map(([name, d]) => name + ' ' + Math.round(d * 100) + '%').join(' · ') || '';
      }
      if (g.endlessWave === endlessLimit) {
        g.dead = 1;
        emit('over');
      } else emit('clear');
      return;
    }
    if (g.w === waves.length) {
      g.dead = 1;
      emit('over');
      return;
    }
    if (drafts.includes(g.w)) openDraft();
    emit('clear');
  }
}
