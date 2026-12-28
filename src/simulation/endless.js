const endlessLimit = 50;
const endlessReward = 150;
const endlessTier = (n) => Math.floor((n - 1) / 10);
const endlessBounty = (n) => 8 + endlessTier(n);
function endlessPressure(n) {
  return n % 5 === 0 ? 1.1 : 1.25 + 0.02 * endlessTier(n);
}
const endlessRules = difficulties.map((x) => ({ ...x, life: 10 }));
const endless = () => g.mode === 'endless';
const endlessNumber = () => Math.min(endlessLimit, g.endlessWave + 1);
const templateFor = (n) => 21 + ((n - 1) % 10);
const currentTemplate = () => (endless() ? templateFor(endlessNumber()) : g.w);
const progressId = () => (endless() ? 30 + g.endlessWave : g.w);
function getWaveSpec(n) {
  const x = n - 1;
  const template = templateFor(n),
    wave = waves[template - 1].slice();
  wave[2] = 5975 * (1 + 0.055 * x + 0.0012 * x * x);
  wave[4] *= Math.max(0.75, 1 - 0.005 * x);
  return { template, wave, speed: Math.min(1.2, 1 + 0.004 * x) };
}
const extendedPlans = new Map();
function getWavePlan(n = endlessNumber(), difficulty = g.difficulty) {
  const key = n + '-' + difficulty;
  if (extendedPlans.has(key)) return extendedPlans.get(key);
  const { template, wave, speed } = getWaveSpec(n),
    plan = planFor(template, difficulty);
  const ratio = wave[4] / waves[template - 1][4];
  const units = plan.units.map((u) => ({ ...u, at: u.at * ratio, delay: u.delay * ratio }));
  const result = {
    ...plan,
    base: wave[2],
    wave,
    template,
    speed,
    units,
    leaders: units.filter((u) => u.name),
  };
  if (extendedPlans.size >= 18) extendedPlans.delete(extendedPlans.keys().next().value);
  extendedPlans.set(key, result);
  return result;
}
const currentBase = () => (endless() ? getWavePlan().base : waves[g.w - 1][2]);
function historyDefaults() {
  return { endlessWave: 0, combatTime: 0, historyMissing: false, leaked: 0, peakTowers: 0, participated: 0 };
}
const seals = ['铜墙铁壁', '八人守关', '六派同心'];
function earned(state) {
  if (state.mode !== 'campaign' || state.dead !== 1 || state.w !== 30 || state.historyMissing) return [];
  return seals.filter((_, i) => [state.leaked === 0, state.peakTowers <= 8, state.participated === 63][i]);
}
function victorySnapshot(state) {
  if (state.mode !== 'campaign' || state.dead !== 1 || state.w !== 30) return null;
  return snapshot({ ...state, mode: 'victory', dead: 0 });
}
function inheritVictory(raw) {
  const a = migrateSave(raw, 'victory');
  const state = fresh(a.difficulty, a.seed);
  Object.assign(state, {
    mode: 'endless',
    w: 30,
    locked: true,
    gold: 500,
    hp: 10,
    uid: a.uid,
    skills: a.skills,
    boons: a.boons,
    towers: a.towers,
    auto: a.auto,
    speed: a.speed,
    peakTowers: a.towers.length,
  });
  for (const t of state.towers) {
    resetPath(t);
    Object.assign(t, {
      count: 0,
      cool: 0,
      total: 0,
      broken: 0,
      stunTime: 0,
      seal: 0,
      immune: 0,
      lastRespecWave: -1,
    });
  }
  return state;
}
function bestRun(previous, state) {
  const next = { wave: state.endlessWave, hp: state.hp, time: state.combatTime };
  if (
    !previous ||
    next.wave > previous.wave ||
    (next.wave === previous.wave &&
      (next.hp > previous.hp || (next.hp === previous.hp && next.time < previous.time)))
  )
    return next;
  return previous;
}

const scrollNames = { flag: '斩旗', mob: '荡阵', send: '调兵' };
function scrollLevel(id) {
  return g.scrollChoices.filter((s) => s === id).length;
}
function scrollFactor(m) {
  return 1 + 0.12 * scrollLevel(m.k === 5 ? 'flag' : 'mob');
}
function chooseScroll(id, n) {
  if (
    !endless() ||
    g.running ||
    g.dead ||
    !n ||
    g.scrollPending !== n ||
    n !== g.endlessWave ||
    n % 5 ||
    n > 45 ||
    g.scrollChoices.length !== n / 5 - 1 ||
    !Object.keys(scrollNames).includes(id)
  )
    return false;
  g.scrollChoices.push(id);
  if (id === 'send') g.gold += 300;
  g.scrollPending = null;
  // Reloaded checkpoints intentionally clear their countdown. Resume it after the choice.
  if (g.waiting < 0 && g.auto) g.waiting = rule().wait - 2;
  return true;
}
