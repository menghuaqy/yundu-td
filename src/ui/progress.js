const memory = new Map();
function modeTabs() {
  if (activeMode === 'campaign' && !hasEndlessEntry()) return;
  const nav = document.createElement('div');
  nav.className = 'modeTabs';
  for (const [id, name] of Object.entries({
    campaign: '常规战役',
    endless: '无尽 · 50 波',
  })) {
    const b = document.createElement('button');
    b.textContent = name;
    b.dataset.mode = id;
    b.setAttribute('aria-pressed', String(id === activeMode));
    b.onclick = () => switchMenu(id);
    nav.append(b);
  }
  $('dialog').querySelector('h1').after(nav);
}
function switchMenu(id) {
  if (g.mode === activeMode && preparing() && g.w && !paused) storeGame();
  activeMode = id;
  saveKey = slots[id];
  protectSave = false;
  checkpoint = null;
  resetBoard({ ...fresh(), mode: id });
  if (id === 'endless') return endlessMenu();
  offerContinue();
}
function storeGame() {
  // Only record a safe boundary, never a half-finished fight.
  const saved = snapshot(g);
  if (!saved) return;
  checkpoint = saved;
  if (protectSave) return;
  memory.set(saveKey, saved);
  try {
    localStorage.setItem(saveKey, checkpoint);
    persistent = true;
  } catch {
    persistent = false;
  }
}
let protectSave = false;
function discard() {
  checkpoint = null;
  if (protectSave) return;
  memory.set(saveKey, null);
  try {
    localStorage.removeItem(saveKey);
  } catch {
    persistent = false;
  }
}
function resetBoard(state) {
  arts.length = 0;
  g = state;
  watchId = null;
  rankLock = 0;
  notified.clear();
  featured = null;
  showUntil = 0;
  rememberBattle();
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
  if (g.scrollPending) scrollDialog();
  else if (g.draft) draft();
  else if (g.pending) migratePaths();
}
function restart() {
  if (endless()) return newEndless();
  protectSave = false;
  discard();
  resetBoard({ ...fresh(), mode: activeMode });
  chooseDifficulty();
}
function restore() {
  if (!checkpoint) return;
  const state = migrateSave(checkpoint, activeMode);
  const migrated = JSON.parse(checkpoint).schemaVersion === 4 && state.scrollChoices.length;
  const id = g.dead < 0 ? watchId : null;
  resetBoard(state);
  watchTower(g.towers.find((t) => t.id === id));
  if (!state.pending) storeGame();
  if (migrated) msg('旧无尽进度已补齐 ' + migrated + ' 卷，原银两不变。');
  else if (!state.draft && !state.pending && !state.scrollPending)
    msg(state.retrain ? '旧阵已恢复 · 开战前可免费迁移、全额撤回' : '已恢复布阵，准备好后手动迎战');
}
function offerContinue() {
  chooseDifficulty();
  try {
    const data = stored(saveKey);
    if (data === null) return;
    let a;
    try {
      a = migrateSave(data, activeMode);
    } catch (err) {
      protectSave = true;
      modalKind = 'invalid';
      modal(
        '存档暂不可用',
        (err.message === '存档版本不受支持' ? err.message : '存档损坏') +
          '，已保留原记录。临时试玩仅在本次页面中保存。',
        [
          ['临时试玩', chooseDifficulty, 'cta'],
          ['清除并重开', () => confirmRestart(offerContinue)],
        ]
      );
      modeTabs();
      return;
    }
    checkpoint = snapshot(a);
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
    modeTabs();
  } catch {
    persistent = false;
    protectSave = true;
  }
}
function confirmRestart(back) {
  modalKind = 'confirm';
  modal('重开试炼？', '本局进度和本地续关记录将清空。', [
    ['返回', back],
    ['确认重开', restart, 'cta'],
  ]);
}
