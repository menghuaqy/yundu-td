// Keep one battle in memory. Reports never participate in targeting or saves.
function beginReport() {
  g.report = {
    wave: endless() ? endlessNumber() : g.w,
    styles: {},
    people: {},
    opportunities: {},
    bossRoad: [],
    leaks: [],
    loss: 0,
    damage: 0,
    shield: 0,
    stun: 0,
    bossKills: 0,
    casts: 0,
    minHP: g.hp,
    entries: {},
    kills: 0,
    heals: 0,
  };
}
function noteEnemy(m, leak = false) {
  const r = g.report;
  if (!r) return;
  const id = m.entryId || '主道';
  const group = (r.entries[id] ??= { n: 0, kills: 0, leaks: 0, absolute: 0, relative: 0 });
  const start = m.startD || 0,
    d = leak ? lengthRoad : Math.max(m.d || 0, m.peak || 0);
  group.absolute = Math.max(group.absolute, clamp(d / lengthRoad, 0, 1));
  group.relative = Math.max(group.relative, clamp((d - start) / (lengthRoad - start), 0, 1));
  if (m.hp > 0 && !leak) return;
  group.n++;
  if (leak) {
    group.leaks++;
    r.leaks.push({
      entry: id,
      name: m.name || m.eliteId || types[m.k],
      hp: Math.ceil(m.hp),
      shield: Math.ceil(m.shield),
      k: m.k,
    });
  } else {
    group.kills++;
    r.kills++;
    if (m.k === 5) {
      r.bossKills++;
      r.bossRoad.push([m.name, m.d / lengthRoad]);
    }
  }
}
function stunEnemy(m, duration, t) {
  if (duration > m.stun) {
    m.stun = duration;
    m.stunBy = t?.id;
  }
}

function trackRank(t) {
  if (!g.running || !g.report || !t || t.lv >= 9) return;
  g.report.opportunities[t.id + '-' + t.lv] ??= { id: t.id, k: t.k, lv: t.lv };
  checkRanks();
}
function checkRanks() {
  if (!g.running || !g.report) return;
  for (const a of Object.values(g.report.opportunities)) {
    if (
      a.at == null &&
      a.lv < maxLevel() &&
      g.gold >= price(a.k, a.lv) &&
      g.towers.some((t) => t.id === a.id && t.lv === a.lv)
    )
      a.at = g.elapsed;
  }
}
function missedRank(r) {
  return Object.values(r.opportunities)
    .filter((a) => a.at != null && g.towers.some((t) => t.id === a.id && t.lv === a.lv))
    .sort((a, b) => b.lv - a.lv || a.at - b.at)[0];
}

function credit(m, h, hp, shield, control = 0) {
  if (!g.report) return;
  const row = (g.report.people[h.id] ??= {
    id: h.id,
    k: h.t?.k,
    hp: 0,
    shield: 0,
    total: 0,
    boss: 0,
    trash: 0,
    poison: 0,
    field: 0,
    control: 0,
  });
  row.hp += hp;
  row.shield += shield;
  row.control += control;
  const value = hp + shield;
  row.total += value;
  row[m.k === 5 ? 'boss' : 'trash'] += value;
  if (['field', 'poison'].includes(h.kind)) row[h.kind] += value;
}
