const eliteWaves = {
  14: ['旗手', 0, [5, 11]],
  16: ['影卫', 3, [3, 7]],
  18: ['金钟僧', 0, [7, 15]],
  19: ['死士', 1, [4, 9]],
  22: ['魔教长老', 4, [3, 6]],
  24: ['旗手', 0, [4, 9]],
  26: ['死士', 1, [5, 12]],
  28: ['魔教长老', 4, [3, 8]],
};
const eliteTips = {
  旗手: '⚑ 旗手 · 8 米内友军加速 15%，辅助优先点杀',
  影卫: '◈ 影卫 · 隐匿时用群攻或落星诀显形',
  金钟僧: '◉ 金钟僧 · 金环减伤一半，眩晕打断',
  死士: '» 死士 · 残血疾行，少林可晕',
  魔教长老: '✦ 长老 · 封招前移走目标或眩晕长老',
};
const chiefHealth = 10.5;
const compatibleSeal = (t, m) => t && t.lv >= 3 && !(t.immune > 0 || t.seal > 0) && range(t, m) <= 10;
function advanceElite(m, dt) {
  const age = (m.age = Math.round((m.age + dt) * 1e8) / 1e8);
  if (m.eliteId === '影卫') {
    const cycle = Math.floor((age + 1e-5) / 6),
      u = age + 1e-5 - cycle * 6;
    m.hidden = u >= 2 && u < 3.5 && m.revealed !== cycle && m.d <= 0.85 * lengthRoad;
  } else if (m.eliteId === '金钟僧') {
    const cycle = Math.floor((age + 1e-5) / 8),
      u = age + 1e-5 - cycle * 8;
    if (m.stun > 0 && u >= 2.4 && u < 5) m.interrupted = cycle;
    m.glow = u >= 2.4 && u < 3 && m.interrupted !== cycle;
    m.guard = u >= 3 && u < 5 && m.interrupted !== cycle;
  } else if (m.eliteId === '死士') {
    if (m.sprintAt === undefined && m.hp < m.max * 0.35) m.sprintAt = age + 0.6;
    m.redAlert = age + 1e-5 < m.sprintAt;
    m.sprint = age + 1e-5 >= m.sprintAt && age + 1e-5 < m.sprintAt + 2;
  } else if (m.eliteId === '魔教长老') {
    const cycle = Math.floor((age - 4 + 1e-5) / 9);
    if (cycle >= 0 && cycle !== m.attempt) {
      m.attempt = cycle;
      let near = Infinity;
      if (m.stun <= 0)
        for (const t of g.towers)
          if (compatibleSeal(t, m) && range(t, m) < near) {
            near = range(t, m);
            m.lock = t.id;
          }
    }
    if (m.lock) {
      const t = g.towers.find((t) => t.id === m.lock);
      if (m.stun > 0 || !compatibleSeal(t, m)) m.lock = 0;
      else if (age + 1e-5 >= 5 + 9 * cycle) {
        t.seal = 2;
        t.immune = 7;
        m.lock = 0;
        emit('seal', t);
      }
    }
  }
}
function eliteHit(m) {
  if (m.hidden) {
    m.hidden = false;
    m.revealed = Math.floor((m.age + 1e-5) / 6);
  }
  if (m.stun > 0) {
    if (m.lock) m.lock = 0;
    if (m.guard || m.glow) {
      m.guard = m.glow = false;
      m.interrupted = Math.floor((m.age + 1e-5) / 8);
    }
  }
}
function advanceTimers(dt) {
  for (const t of g.towers) {
    if (t.seal > 0) t.seal = t.seal <= dt + 1e-7 ? 0 : t.seal - dt;
    if (t.immune > 0) t.immune = t.immune <= dt + 1e-7 ? 0 : t.immune - dt;
  }
  for (const m of g.mobs)
    if (m.hp > 0) {
      if (m.eliteId) advanceElite(m, dt);
      if (m.windup > 0) {
        m.windup -= dt;
        if (m.windup < 1e-7) {
          m.windup = 0;
          m.charged = true;
          m.speed *= 1.45;
          clearControl(m);
          emit('phase', m, '解控冲关');
        }
      }
    }
}
function movement(m) {
  const dash = m.dash > 0 ? 1.8 : 1,
    rage = m.rage && m.hp < m.max * 0.4 ? 1.37 : 1;
  const boost = m.eliteId === '死士' ? Math.max(dash, rage, m.sprint ? 1.45 : 1) : dash * rage;
  return (1 - m.slow * (m.sprint ? 0.5 : 1)) * boost * (m.banner ? 1.15 : 1);
}
function flagAura() {
  for (const m of g.mobs) m.banner = false;
  for (const flag of g.mobs)
    if (flag.eliteId === '旗手' && flag.hp > 0)
      for (const m of g.mobs) if (m !== flag && m.k !== 5 && m.hp > 0 && range(flag, m) <= 8) m.banner = true;
}
