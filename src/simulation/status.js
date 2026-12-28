// All gameplay clocks below are integer battle frames at 60 Hz.
const frame = () => g.frame || 0;
const until = (s) => frame() + Math.round(60 * s);
function nearest(p, r, n, visible = false) {
  return g.mobs
    .filter((m) => m !== p && m.hp > 0 && (!visible || !m.hidden) && range(m, p) <= r)
    .sort((a, b) => range(a, p) - range(b, p) || a.id - b.id)
    .slice(0, n);
}
function queueEvent(id, run) {
  const events = (g.events ??= []);
  events.push({ id, index: events.length, run });
}
function resolveEvents() {
  if (!g.events?.length) return;
  const events = g.events;
  g.events = [];
  events.sort((a, b) => a.id - b.id || a.index - b.index);
  for (const e of events) e.run();
}
function inflict(m, t, key, value, seconds, heal = 0) {
  if (key === 'chill' && m.k === 3) return;
  const list = (m[key] ??= []);
  const state = { id: t.id, value, end: until(seconds), heal };
  const at = list.findIndex((v) => v.id === t.id);
  if (at < 0) list.push(state);
  else list[at] = state;
  effectsOn(m, key);
}
function effectsOn(m, key) {
  const list = m[key];
  let strength = 0,
    heal = 0,
    end = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    const v = list[i];
    if (v.end <= frame()) {
      list.splice(i, 1);
      continue;
    }
    strength = Math.max(strength, v.value);
    heal = Math.max(heal, v.heal);
    end = Math.max(end, v.end);
  }
  const left = Math.max(0, (end - frame()) / 60);
  if (key === 'chill') {
    m.slow = strength;
    m.ice = left;
  } else {
    m.exposed = strength;
    m.mark = left;
    m.antiHeal = heal;
  }
  if (!list.length) m[key] = null;
}
function clearControl(m) {
  m.ice = m.slow = m.stun = 0;
  m.chill = m.thaw = null;
  m.stunBy = undefined;
}
function stopMovement(m, dt) {
  if (!(m.stun > 0)) return false;
  const times = (m.held ??= []);
  while (times.length && times[0] <= frame() - 180) times.shift();
  if (times.length >= (m.k === 5 ? 54 : 108)) {
    m.stun = 0;
    return false;
  }
  times.push(frame());
  m.stun = Math.max(0, m.stun - dt);
  if (m.stun < 1e-7) m.stun = 0;
  if (g.report) {
    g.report.stun += dt;
    credit(m, { id: m.stunBy || 0, t: g.towers.find((t) => t.id === m.stunBy) }, 0, 0, dt);
    if (m.stunBy) {
      const t = g.towers.find((a) => a.id === m.stunBy);
      if (t) g.participated |= 1 << t.k;
      if (t) t.stunTime = (t.stunTime || 0) + dt;
    }
  }
  return true;
}
function pushBack(m, meters) {
  if (m.k === 5 || m.pushUntil > frame() || m.d <= (m.startD || 0)) return false;
  m.d = Math.max(m.startD || 0, m.d - meters);
  m.pushUntil = until(2);
  return true;
}
function addPoison(t, m, D, s, canSpread = true) {
  if (m.hp <= 0) return;
  const all = (m.toxins ??= []);
  let a = all.find((x) => x.id === t.id);
  if (!a) {
    a = { id: t.id, next: until(0.5), layers: [] };
    all.push(a);
  }
  a.end = until(3);
  a.D = D;
  a.s = s;
  a.seq = t.count;
  if (a.layers.length >= s.layers) a.layers.shift();
  a.layers.push(canSpread);
}
function onDeath(m, h) {
  for (const a of m.toxins || []) {
    if (!a.s.spread || !a.layers.includes(true)) continue;
    queueEvent(a.id, () => {
      const owner = g.towers.find((t) => t.id === a.id);
      if (!owner || owner.seal > 0) return;
      for (const u of nearest(m, 5, 2)) addPoison(owner, u, a.D, a.s, false);
    });
  }
  const t = h.t;
  if (h.trigger && h.kind === 'direct' && t && has(32) && m.k !== 5 && !(t.blastUntil > frame())) {
    t.blastUntil = until(1);
    const amount = Math.min(m.max * 0.04, currentBase() * 0.15);
    queueEvent(t.id, () => {
      for (const u of nearest(m, 4, 4)) deal(u, amount, sourceHit(t, 'extra', h.seq));
    });
  }
}
function clearSource(t) {
  t.field = null;
  for (const m of g.mobs) {
    if (m.toxins) m.toxins = m.toxins.filter((a) => a.id !== t.id);
    if (m.thaw) m.thaw = m.thaw.filter((a) => a.id !== t.id);
  }
}
function advanceStatus() {
  g.frame = frame() + 1;
  let fields;
  for (const t of g.towers) {
    const f = t.field;
    if (!f || f.next > frame()) continue;
    (fields ??= []).push(f);
    f.next += 30;
    if (f.next > f.end) t.field = null;
  }
  if (fields) fields.sort((a, b) => b.power - a.power || a.id - b.id);
  for (const m of g.mobs) {
    if (m.hp <= 0) continue;
    if (m.chill) effectsOn(m, 'chill');
    if (m.marks) effectsOn(m, 'marks');
    if (m.brittleUntil <= frame()) m.brittleUntil = 0;
    if (m.thaw)
      for (let i = m.thaw.length - 1; i >= 0; i--) {
        const a = m.thaw[i];
        if (a.end > frame()) continue;
        m.thaw.splice(i, 1);
        if (a.power) deal(m, a.power, a.hit);
      }
    if (m.toxins)
      for (let i = 0; i < m.toxins.length; i++) {
        const a = m.toxins[i];
        if (a.next > frame()) continue;
        const owner = g.towers.find((t) => t.id === a.id);
        if (owner) deal(m, a.D * a.s.poison * a.layers.length, sourceHit(owner, 'poison', a.seq));
        a.next += 30;
        if (a.next > a.end) m.toxins.splice(i--, 1);
      }
    if (fields) {
      let count = 0;
      for (const f of fields)
        if (range(m, f) <= f.radius) {
          deal(m, f.power, f.hit);
          if (f.slow) inflict(m, f, 'chill', 0.25, 0.6);
          if (++count === 2) break;
        }
    }
  }
  resolveEvents();
}
function finishWave() {
  g.drum = null;
  for (const t of g.towers) {
    delete t.swift;
    resetPath(t);
    t.focusHits = t.focusId = 0;
    t.field = null;
    t.blastUntil = 0;
    t.wind = false;
    t.seal = t.immune = 0;
  }
  g.events = [];
  g.frame = 0;
}

function freezeHit(t, m, s, D) {
  if (m.freezeUntil > frame()) return;
  const history = (m.frostHits ??= {});
  const hits = (history[t.id] = (history[t.id] || []).filter((f) => frame() - f <= 300));
  hits.push(frame());
  if (hits.length < 3) return;
  m.frostHits = {};
  m.freezeUntil = until(5);
  const duration = s.freeze * (m.k === 5 ? 0.3 : 1);
  stunEnemy(m, duration, t);
  (m.thaw ??= []).push({
    id: t.id,
    end: until(duration),
    power: D * (s.thaw || 0),
    hit: sourceHit(t, 'extra'),
  });
  emit('special', t, m, 2);
}
