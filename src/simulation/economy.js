const has = (i) => g.boons.includes(i);
const options = () => (g.draft ? Array.from({ length: 3 }, (_, i) => drafts.indexOf(g.w) * 3 + i) : []);
function takeGift(i) {
  if (!options().includes(i)) return false;
  g.boons.push(i);
  g.draft = false;
  if (i === 10 || i === 17) g.hp = Math.min(rule().life, g.hp + (i === 10 ? 5 : 6));
  if (i === 3) g.cd = Math.min(g.cd, 23);
  return true;
}
const spellRadius = () => (has(12) ? 14 : 10);
function maxLevel() {
  let lv = topRank;
  while (rankGate[lv] > g.w - Number(g.running)) lv--;
  return lv;
}
function bounty(k, w = Math.max(g.w, 1)) {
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
const rule = () => difficulties[g.difficulty] || difficulties[1];
function fresh(difficulty = 1) {
  const d = difficulties[difficulty];
  return {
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
    cd: 0,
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
function blocked(p, skip) {
  if (!p || Math.abs(p.x) > 46 || Math.abs(p.z) > 21) return '请在谷地内建造';
  if (Math.abs(p.x - river(p.z)) < 4.55) return '河道和桥上无法建造';
  if (roadDist(p) < 3.42) return '请给行军道留出空间';
  if (g.towers.some((t) => t !== skip && range(t, p) < 3.8)) return '离其他弟子太近';
  return '';
}
const moveCost = () => (g.w && !g.retrain ? 20 : 0);
const refund = (t) => Math.floor(t.spent * (g.w && !g.retrain ? 0.8 : 1));
function build(k, p) {
  if (k < 0 || k >= 6 || g.gold < price(k) || blocked(p)) return null;
  let t = {
    k,
    x: p.x,
    z: p.z,
    id: ++g.uid,
    lv: 1,
    cool: 0,
    count: 0,
    spent: price(k),
    aim: 0,
    yaw: 0,
    total: 0,
  };
  g.gold -= t.spent;
  g.towers.push(t);
  emit('build', t);
  return t;
}
function upgrade(t) {
  if (!t || !g.towers.includes(t) || t.lv >= maxLevel() || g.gold < price(t.k, t.lv)) return false;
  let v = price(t.k, t.lv);
  g.gold -= v;
  t.spent += v;
  t.lv++;
  emit('build', t);
  return true;
}
function sell(t) {
  if (g.towers.includes(t)) {
    g.gold += refund(t);
    g.towers.splice(g.towers.indexOf(t), 1);
    emit('sell', t);
  }
}
