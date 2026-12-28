const schemaVersion = 5;
function snapshot(state) {
  if (state.running || state.dead || state.mobs.length) return null;
  const { report, mobs, elapsed, events, frame, ...safe } = state;
  return JSON.stringify({ ...safe, schemaVersion, waiting: -1, next: 0, spawned: 0 });
}
function migrateSave(data, expectedMode) {
  const a = JSON.parse(data);
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw Error('记录格式损坏');
  if (a.schemaVersion === undefined) a.schemaVersion = 1;
  if (a.schemaVersion === 1) {
    a.difficulty ??= 1;
    if (a.waveSilver === undefined) {
      a.retrain = true;
      a.waveSilver = 0;
    }
    if (Array.isArray(a.towers)) for (const t of a.towers) t.aim ??= 0;
    a.schemaVersion = 2;
  }
  const legacy = a.schemaVersion === 2;
  if (legacy) {
    a.schemaVersion = 3;
    let h = 0x811c9dc5;
    for (const v of [a.w, ...a.towers.flatMap((t) => [t.id, t.k]), ...a.boons])
      h = Math.imul(h ^ v, 16777619) >>> 0;
    a.seed = h || 1;
    a.pending = a.towers.some((t) => t.lv >= 6);
    for (const t of a.towers) {
      t.branch = null;
      t.lastRespecWave = -1;
      resetPath(t);
    }
    a.offerIds = a.draft ? [0, 1, 2].map((i) => drafts.indexOf(a.w) * 3 + i) : [];
    a.rerollsLeft = 2;
    a.rerolledThisDraft = false;
    a.draftPolicy = a.draft ? 'legacy' : 'random';
  }
  if (a.schemaVersion === 3) {
    Object.assign(a, historyDefaults());
    a.peakTowers = a.towers.length;
    a.mode = 'campaign';
    a.skills = ['star', 'anchor'];
    a.cooldowns = blankCD();
    a.cooldowns.star = a.cd ?? a.cooldowns.star;
    delete a.cd;
    a.locked = a.w > 0 || a.towers.length > 0;
    a.drum = null;
    a.historyMissing = true;
    a.schemaVersion = 4;
  }
  if (a.schemaVersion === 4) {
    const n = a.mode === 'endless' ? Math.max(0, Math.min(9, Math.floor(a.endlessWave / 5))) : 0;
    a.scrollChoices = Array.from({ length: n }, (_, i) => (i % 2 ? 'mob' : 'flag'));
    a.scrollPending = null;
    a.schemaVersion = 5;
  }
  if (a.schemaVersion !== schemaVersion) throw Error('存档版本不受支持');
  const p = a.scrollPending,
    n = a.mode === 'endless' ? Math.min(9, Math.floor(a.endlessWave / 5)) : 0;
  if (
    !Array.isArray(a.scrollChoices) ||
    a.scrollChoices.some((s) => !Object.keys(scrollNames).includes(s)) ||
    a.scrollChoices.length !== n - Number(p !== null) ||
    (p !== null &&
      (a.mode !== 'endless' || p !== a.endlessWave || p < 5 || p > 45 || p % 5 || a.pending || a.draft))
  )
    throw Error('秘卷记录损坏');
  const positive = (n) => Number.isFinite(n) && n >= 0;
  const integer = (n) => positive(n) && Number.isSafeInteger(n);
  const expected = drafts.filter((w) => w < a.w || (w === a.w && !a.draft)).length;
  if (
    !integer(a.w) ||
    (a.mode === 'endless' || a.mode === 'victory'
      ? a.w !== 30 || a.draft || a.pending || !a.locked
      : a.w >= waves.length) ||
    !integer(a.endlessWave) ||
    a.endlessWave >= endlessLimit ||
    (a.mode !== 'endless' && a.endlessWave !== 0) ||
    !positive(a.combatTime) ||
    !integer(a.participated) ||
    a.participated > 63 ||
    !integer(a.peakTowers) ||
    a.peakTowers < a.towers.length ||
    !integer(a.leaked) ||
    typeof a.historyMissing !== 'boolean' ||
    ![0, 1, 2].includes(a.difficulty) ||
    a.running !== false ||
    a.dead !== 0 ||
    (a.mobs !== undefined && (!Array.isArray(a.mobs) || a.mobs.length)) ||
    !Array.isArray(a.boons) ||
    a.boons.length !== expected ||
    !validDraft(a, legacy) ||
    typeof a.draft !== 'boolean' ||
    (a.draft && !drafts.includes(a.w)) ||
    !integer(a.hp) ||
    a.hp < 1 ||
    a.hp > (a.mode === 'endless' ? 10 : difficulties[a.difficulty].life) ||
    !integer(a.gold) ||
    !integer(a.kills) ||
    !integer(a.uid) ||
    !['campaign', 'endless', 'victory'].includes(a.mode) ||
    (expectedMode && a.mode !== expectedMode) ||
    !loadoutValid(a.skills) ||
    !a.cooldowns ||
    !Object.keys(techniquesActive).every((k) => positive(a.cooldowns[k])) ||
    typeof a.locked !== 'boolean' ||
    a.drum ||
    !positive(a.clock) ||
    !integer(a.waveSilver) ||
    ![1, 2, 4].includes(a.speed) ||
    typeof a.auto !== 'boolean' ||
    !Array.isArray(a.towers) ||
    a.towers.length > 500
  )
    throw Error('关卡记录损坏');
  if (
    typeof a.pending !== 'boolean' ||
    a.pending !== a.towers.some((t) => t.lv >= 6 && t.branch === null) ||
    !integer(a.seed) ||
    !a.seed ||
    a.seed > 4294967295
  )
    throw Error('传承记录损坏');
  const ids = new Set();
  for (const t of a.towers) {
    if (
      !t ||
      !integer(t.k) ||
      !schools[t.k] ||
      !integer(t.lv) ||
      !lvDamage[t.lv] ||
      rankGate[t.lv] > a.w ||
      (t.lv < 6 ? t.branch !== null : !validBranch(t.branch) && !(a.pending && t.branch === null)) ||
      !(t.lastRespecWave === -1 || (integer(t.lastRespecWave) && t.lastRespecWave <= a.w + a.endlessWave)) ||
      !integer(t.aim) ||
      !aimNames[t.aim] ||
      !integer(t.id) ||
      t.id < 1 ||
      ids.has(t.id) ||
      t.id > a.uid ||
      !integer(t.spent) ||
      t.swift ||
      !integer(t.count) ||
      !positive(t.total) ||
      !Number.isFinite(t.cool) ||
      !Number.isFinite(t.yaw) ||
      !Number.isFinite(t.x) ||
      !Number.isFinite(t.z) ||
      Math.abs(t.x) > 46 ||
      Math.abs(t.z) > 21 ||
      !['stunTime', 'broken', 'seal', 'immune'].every((key) => t[key] === undefined || positive(t[key]))
    )
      throw Error('弟子记录损坏');
    ids.add(t.id);
  }
  for (const t of a.towers) {
    if (t.field || t.wind || t.cycle || t.streak || t.lockOn || t.blastUntil || t.focusHits || t.focusId)
      throw Error('关前记录含有未结束的招式');
  }
  // Existing campaign, victory and endless snapshots predate interest. Never credit past waves.
  for (const key of ['banks', 'ledger', 'pendingBonus', 'invested', 'withdrawn', 'earlyTotal', 'bankBatch'])
    delete a[key];
  if (a.closingGold === undefined) a.closingGold = null;
  if (a.lastInterest === undefined) a.lastInterest = null;
  if (a.totalInterest === undefined) a.totalInterest = 0;
  // Preserve the actual last payout for checkpoints settled under the previous 50-silver cap.
  const oldPayout = a.lastInterest === 50 && interestFor(a.closingGold) > 50;
  if (
    (a.closingGold === null
      ? a.lastInterest !== null
      : !integer(a.closingGold) || (!oldPayout && interestFor(a.closingGold) !== a.lastInterest)) ||
    !integer(a.totalInterest) ||
    a.totalInterest > interestCap * (a.mode === 'endless' ? a.endlessWave : a.w) ||
    (a.lastInterest !== null &&
      (!integer(a.lastInterest) || a.lastInterest > interestCap || a.lastInterest > a.totalInterest)) ||
    (a.mode === 'endless' && a.endlessWave === 0 && a.lastInterest !== null)
  )
    throw Error('利息记录损坏');
  // Retire team links and temporary bonuses in older campaign, victory and endless saves.
  delete a.pairs;
  delete a.linkWarning;
  for (const t of a.towers) {
    delete t.duoCD;
    delete t.rapid;
  }
  delete a.events;
  delete a.frame;
  delete a.report;
  delete a.elapsed;
  return { ...a, mobs: [], waiting: -1, next: 0, spawned: 0 };
}
