function storeGame() {
  // Only record a safe boundary, never a half-finished fight.
  if (g.running || g.dead || g.mobs.length) return;
  checkpoint = JSON.stringify({ ...g, waiting: -1, next: 0, spawned: 0 });
  try {
    localStorage.setItem(saveKey, checkpoint);
    persistent = true;
  } catch {
    persistent = false;
  }
}
function discard() {
  checkpoint = null;
  try {
    localStorage.removeItem(saveKey);
  } catch {}
}
function resetBoard(state) {
  arts.length = 0;
  g = state;
  keys = {};
  mouse = drag = null;
  fingers.clear();
  texts = [];
  kick = 0;
  clock = 0;
  clearChoice();
  updateFx(2);
  updateUnits(0, 0);
  home();
  follow(true);
  lastStage = -1;
  resume();
  $('toast').hidden = true;
  if (g.draft) draft();
}
function restart() {
  discard();
  resetBoard(fresh());
  chooseDifficulty();
}
function restore() {
  if (!checkpoint) return;
  const state = JSON.parse(checkpoint);
  state.difficulty ??= 1;
  if (state.waveSilver === undefined) {
    state.retrain = true;
    state.waveSilver = 0;
  }
  state.waiting = -1;
  resetBoard(state);
  if (!state.draft)
    msg(state.retrain ? '旧阵已恢复 · 开战前可免费迁移、全额撤回' : '已恢复布阵，准备好后手动迎战');
}
function offerContinue() {
  chooseDifficulty();
  try {
    const data = localStorage.getItem(saveKey);
    if (!data) return;
    const a = JSON.parse(data);
    if (
      !Number.isInteger(a.w) ||
      a.w < 0 ||
      a.w >= waves.length ||
      a.running ||
      a.dead ||
      !Array.isArray(a.towers) ||
      !Array.isArray(a.mobs) ||
      a.mobs.length ||
      !Array.isArray(a.boons) ||
      !a.boons.every((i) => Number.isInteger(i) && gifts[i]) ||
      !a.towers.every((t) => schools[t.k] && lvDamage[t.lv] && Number.isFinite(t.total)) ||
      (a.draft && !drafts.includes(a.w)) ||
      !Number.isFinite(a.hp) ||
      !Number.isFinite(a.gold) ||
      !Number.isFinite(a.clock)
    )
      return;
    if (a.difficulty !== undefined && ![0, 1, 2].includes(a.difficulty)) return;
    checkpoint = data;
    modalKind = 'save';
    modal(
      '续守云渡关',
      difficulties[a.difficulty ?? 1].label +
        ' · ' +
        chapterName(a.w) +
        '　·　第 ' +
        (a.w + 1) +
        ' 关　' +
        waves[a.w][0] +
        '<br>耐久 ' +
        a.hp +
        ' / ' +
        difficulties[a.difficulty ?? 1].life +
        '　·　银两 ' +
        a.gold +
        '　·　用时 ' +
        fmt(a.clock) +
        (a.waveSilver === undefined || a.retrain ? '<br>九阶更新 · 下次开战前可免费迁移、全额撤回。' : ''),
      [
        ['继续守关', restore, 'cta'],
        ['新开一局', () => confirmRestart(offerContinue)],
      ]
    );
  } catch {
    persistent = false;
  }
}
function confirmRestart(back) {
  modalKind = 'confirm';
  modal('重开试炼？', '本局进度和本地续关记录将清空。', [
    ['返回', back],
    ['确认重开', restart, 'cta'],
  ]);
}
