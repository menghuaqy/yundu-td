const has = (i) => g.boons.includes(i);
const spellRadius = () => (has(12) ? 14 : 10);
function maxLevel() {
  if (endless()) return topRank;
  let lv = topRank;
  while (rankGate[lv] > g.w - Number(g.running)) lv--;
  return lv;
}
function bounty(k, w = Math.max(g.w, 1)) {
  if (endless()) return k === 5 ? 50 : 5;
  return (k === 5 ? 70 + 3 * w : bountyBase[k] + Math.floor((w - 1) / 3)) + (has(10) ? 1 : 0);
}
// Only a higher-ranked master can teach another disciple. Multiple masters do not stack.
const teachingBonus = (lv) => (lv >= 9 ? 35 : lv >= 6 ? 20 : 0);
function teaching(t) {
  let lead = 0;
  for (const ally of g.towers) if (ally.k === t.k && ally.lv > t.lv) lead = Math.max(lead, ally.lv);
  return teachingBonus(lead);
}
const extraReach = () => (has(1) ? 1.8 : 0) + (has(14) ? 2 : 0);
const damage = (t) =>
  schools[t.k][4] *
  lvDamage[t.lv] *
  (1 + teaching(t) / 100) *
  (has(0) ? 1.15 : 1) *
  (has(14) ? 1.06 : 1) *
  (has(17) ? 1.12 : 1);
const price = (k, l = 0) => Math.round(schools[k][2] * costs[l]),
  reach = (t) => schools[t.k][3] + (t.lv - 1) * 0.65;
const rule = () => (endless() ? endlessRules[g.difficulty] : difficulties[g.difficulty] || difficulties[1]);
// Only called on the transition from a running campaign wave to a successful clear.
const interestPercent = 5,
  interestCap = 100;
const interestFor = (gold) => Math.min(interestCap, Math.floor((gold * interestPercent) / 100));
function settleInterest() {
  if (g.mode !== 'campaign') return;
  g.closingGold = g.gold;
  g.lastInterest = interestFor(g.gold);
  g.totalInterest += g.lastInterest;
  if (g.report) Object.assign(g.report, { balance: g.gold, interest: g.lastInterest });
  g.gold += g.lastInterest;
}
function fresh(difficulty = 1, seed = 1) {
  const d = difficulties[difficulty];
  return {
    seed,
    pending: false,
    offerIds: [],
    rerollsLeft: 2,
    rerolledThisDraft: false,
    draftPolicy: 'random',
    difficulty,
    gold: d.gold,
    hp: d.life,
    kills: 0,
    waveSilver: 0,
    w: 0,
    clock: 0,
    waiting: -1,
    running: false,
    auto: true,
    dead: 0,
    spawned: 0,
    next: 0,
    ...historyDefaults(),
    closingGold: null,
    lastInterest: null,
    totalInterest: 0,
    mode: 'campaign',
    skills: ['star', 'anchor'],
    locked: false,
    cooldowns: blankCD(),
    drum: null,
    towers: [],
    mobs: [],
    uid: 0,
    boons: [],
    draft: false,
    speed: 1,
  };
}
let g = fresh(),
  emit = () => {};
function siteError(p) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 46 || Math.abs(p.z) > 21)
    return '请在谷地内建造';
  if (Math.abs(p.x - river(p.z)) < 4.55) return '河道和桥上无法建造';
  if (roadDist(p) < 3.42) return '请给行军道留出空间';
  return '';
}
function blocked(p, skip) {
  const error = siteError(p);
  if (error) return error;
  if (g.towers.some((t) => t !== skip && range(t, p) < 3.8)) return '离其他弟子太近';
  return '';
}
const moveCost = () => (g.w && !g.retrain ? 20 : 0);
const refund = (t) => Math.floor(t.spent * (g.w && !g.retrain ? 0.8 : 1));
function build(k, p) {
  if (g.pending || g.draft || g.dead || k < 0 || k >= 6 || g.gold < price(k) || blocked(p)) return null;
  let t = {
    k,
    x: p.x,
    z: p.z,
    id: ++g.uid,
    lv: 1,
    branch: null,
    lastRespecWave: -1,
    cycle: 0,
    streak: 0,
    lockOn: 0,
    cool: 0,
    count: 0,
    spent: price(k),
    aim: 0,
    yaw: 0,
    total: 0,
  };
  g.gold -= t.spent;
  g.towers.push(t);
  g.peakTowers = Math.max(g.peakTowers, g.towers.length);
  emit('build', t);
  return t;
}
function upgrade(t, branch) {
  if (g.dead || g.pending || g.draft || (t?.lv === 5 && !validBranch(branch))) return false;
  if (!t || !g.towers.includes(t) || t.lv >= maxLevel() || g.gold < price(t.k, t.lv)) return false;
  let v = price(t.k, t.lv);
  g.gold -= v;
  t.spent += v;
  t.lv++;
  if (t.lv === 6) {
    t.branch = branch;
    resetPath(t);
  }
  emit('build', t);
  return true;
}
function sell(t) {
  if (!g.pending && !g.draft && !g.dead && g.towers.includes(t)) {
    clearSource(t);
    g.gold += refund(t);
    g.towers.splice(g.towers.indexOf(t), 1);
    emit('sell', t);
  }
}

function moveTower(t, p, free = false) {
  const cost = free ? 0 : moveCost();
  if (
    !t ||
    !g.towers.includes(t) ||
    g.pending ||
    g.draft ||
    g.dead ||
    blocked(p, t) ||
    g.gold < cost ||
    range(t, p) < 0.01
  )
    return false;
  g.gold -= cost;
  t.x = p.x;
  t.z = p.z;
  for (const m of g.mobs) if (m.lock === t.id && range(t, m) > 10) m.lock = 0;
  emit('build', t);
  return true;
}
