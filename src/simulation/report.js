// Keep one battle in memory. Reports never participate in targeting or saves.
function beginReport() {
  g.report = {
    wave: endless() ? endlessNumber() : g.w,
    styles: {},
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
    if (m.k === 5) r.bossKills++;
  }
}
function stunEnemy(m, duration, t) {
  if (duration > m.stun) {
    m.stun = duration;
    m.stunBy = t?.id;
  }
}
