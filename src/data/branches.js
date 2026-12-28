// Each stage overlays the previous one, never multiplies it.
const pathsBySchool = [];
function pathPair(k, a, b) {
  const make = ([name, badge, ...stages]) => {
    let stats = { name, badge };
    return stages.map(([note, changes]) => (stats = { ...stats, ...changes, note }));
  };
  pathsBySchool[k] = { A: make(a), B: make(b) };
}
pathPair(
  3,
  [
    '暴雨梨花',
    '弩',
    ['单击九成，攻速 +20%，每三发三倍。穿甲降为 50%。', { ratio: 0.9, haste: 0.2, pierce: 0.5 }],
    ['连射同一人每发再加 3% 攻速，最多五层。', { combo: 0.03 }],
    ['每十二发分射 5 米内另外四人，各 80% 基伤。', { volley: 0.8 }],
  ],
  [
    '夺命毒针',
    '毒',
    [
      '单击九成，失去暴击与穿甲。毒持续 3 秒，每半秒每层 31% 基伤，无视护甲，最多三层。',
      { ratio: 0.9, poison: 0.31, layers: 3 },
    ],
    ['毒叠加上限升至四层。', { layers: 4 }],
    ['死后向 5 米内最近两人传一层毒，不连传。', { spread: true }],
  ]
);
const recommended = 'AAAABA';
const validBranch = (b) => b === 'A' || b === 'B';
const stageOf = (lv) => (lv >= 9 ? 2 : lv >= 8 ? 1 : 0);
const pathStats = (t) =>
  t.lv >= 6 && validBranch(t.branch) ? pathsBySchool[t.k][t.branch][stageOf(t.lv)] : null;
const martial = (t) => (t.seal > 0 ? null : pathStats(t));
const pathName = (t) => pathStats(t)?.name || (t.lv >= 6 ? '待定' : schools[t.k][1]);
function pathNotes(t) {
  return pathsBySchool[t.k][t.branch]
    .slice(0, stageOf(t.lv) + 1)
    .map((x) => x.note)
    .join(' ');
}
function resetPath(t) {
  t.cycle = 0;
  t.lockOn = 0;
  t.streak = 0;
}
function canRespec(t) {
  return (
    g.towers.includes(t) &&
    t.lv >= 6 &&
    validBranch(t.branch) &&
    !g.running &&
    !g.draft &&
    !g.dead &&
    !g.scrollPending &&
    !g.pending &&
    t.lastRespecWave !== progressId()
  );
}
function respec(t, b) {
  if (!canRespec(t) || !validBranch(b) || t.branch === b || g.gold < price(t.k)) return false;
  g.gold -= price(t.k);
  t.branch = b;
  t.lastRespecWave = progressId();
  resetPath(t);
  return true;
}
function finishMigration(choices) {
  if (!g.pending || g.draft || g.running || g.dead) return false;
  const list = g.towers.filter((t) => t.lv >= 6 && !t.branch);
  if (!list.length || list.some((t) => !validBranch(choices[t.id]))) return false;
  for (const t of list) {
    t.branch = choices[t.id];
    resetPath(t);
  }
  g.pending = false;
  return true;
}

pathPair(
  0,
  [
    '金刚伏魔',
    '定',
    ['单击九成，群晕 0.56 秒。', { ratio: 0.9, stun: 0.56, radius: 6 }],
    ['震击半径升至 6.8 米。', { radius: 6.8 }],
    ['每五击对主目标和最近两人改为定身 0.9 秒。', { root: 0.9 }],
  ],
  [
    '大力金刚',
    '震',
    ['群晕缩至 0.25 秒，每三击全圈重击 1.9 倍。', { stun: 0.25, heavy: 1.9 }],
    ['重击升至 2.15 倍。', { heavy: 2.15 }],
    ['重击中心 3 米再加 65% 基伤。', { core: 0.65 }],
  ]
);
pathPair(
  1,
  [
    '万剑归宗',
    '返',
    ['连击六人，每跳保留 85%。', { jumps: 6, fall: 0.85 }],
    ['连击七人，每跳保留 87%。', { jumps: 7, fall: 0.87 }],
    ['命中至少四人，回击首人 80% 基伤。', { echo: 0.8 }],
  ],
  [
    '太极剑阵',
    '阵',
    ['只弹三人，每三击布 5 米剑阵 3 秒，每半秒 17% 基伤。', { jumps: 3, zone: 5, pulse: 0.17 }],
    ['剑阵扩大至 6 米，每跳 20%。', { zone: 6, pulse: 0.2 }],
    ['每跳 24%，减速 25% 持续 0.6 秒。', { pulse: 0.24, slows: true }],
  ]
);
pathPair(
  2,
  [
    '玄冰',
    '冰',
    ['易伤降至 12%，减速升至 60%。', { mark: 0.12, slow: 0.6 }],
    ['5 秒内三次命中同一人冻结 0.6 秒，每人冷却 5 秒。', { freeze: 0.6 }],
    ['冻结升至 0.85 秒，破冰追加 65% 基伤。', { freeze: 0.85, thaw: 0.65 }],
  ],
  [
    '九阴',
    '阴',
    ['减速降至 38%，易伤 25% 持续 2.5 秒。', { mark: 0.25, slow: 0.38, duration: 2.5 }],
    ['易伤升至 28%。', { mark: 0.28 }],
    ['标记期间治疗降低 40%，同类取强。', { anti: 0.4 }],
  ]
);
pathPair(
  4,
  [
    '降龙',
    '退',
    ['隔掌 1.68 倍，破甲缩至 2.5 秒，每四掌击退 1.6 米。', { armor: 2.5, push: 1.6 }],
    ['击退 2.2 米，掌风半径 5.8 米。', { push: 2.2, radius: 5.8 }],
    ['击退掌对首领追加 120%，对击退者追加 45% 基伤。', { bossExtra: 1.2, pushed: 0.45 }],
  ],
  [
    '打狗棒',
    '破',
    ['破甲延至 5 秒，自身破盾升至 2.5 倍。', { armor: 5, shield: 2.5 }],
    ['破甲铁卫无盾时额外受伤 8%，不叠加。', { brittle: true }],
    ['破盾对 5 米内另外五人追加 90% 基伤。', { shatter: 0.9 }],
  ]
);
pathPair(
  5,
  [
    '独孤九剑',
    '决',
    ['对首领 2.05 倍，非首领双伤线降至 25%。', { boss: 2.05, threshold: 0.25 }],
    ['连续攻同一首领每次增伤 5%，最多四层。', { lock: 0.05 }],
    ['每连续四击首领，追加 125% 基伤。', { fourth: 1.25 }],
  ],
  [
    '夺命连环剑',
    '斩',
    [
      '对首领降至 1.35 倍，双伤线升至 45%，击杀返还 25% 间隔。',
      { boss: 1.35, threshold: 0.45, refund: 0.25 },
    ],
    ['返还升至 35%，最短间隔 0.15 秒。', { refund: 0.35 }],
    ['击杀追斩射程内生命最低者 100% 基伤，不连斩。', { chase: 1 }],
  ]
);
