const victoryKey = 'yundu.victory.v1',
  recordKey = 'yundu.records.v1';
let recordsOK = true;
const blankRecords = () => ({ version: 1, modes: [0, 1, 2].map(() => ({ best: null, badges: [] })) });
function stored(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    persistent = false;
    return null;
  }
}
function remember(key, data) {
  memory.set(key, data);
  try {
    localStorage.setItem(key, data);
    return true;
  } catch {
    persistent = false;
    return false;
  }
}
function readRecords() {
  const raw = stored(recordKey);
  if (raw === null) return blankRecords();
  try {
    const r = JSON.parse(raw);
    if (
      r.version !== 1 ||
      r.modes.length !== 3 ||
      !r.modes.every(
        (v) =>
          Array.isArray(v.badges) &&
          v.badges.every((b) => seals.includes(b)) &&
          (v.best === null ||
            (Number.isInteger(v.best.wave) &&
              v.best.wave > 0 &&
              v.best.wave <= endlessLimit &&
              Number.isInteger(v.best.hp) &&
              v.best.hp >= 1 &&
              v.best.hp <= 10 &&
              Number.isFinite(v.best.time) &&
              v.best.time >= 0))
      )
    )
      throw Error();
    return r;
  } catch {
    recordsOK = false;
    return blankRecords();
  }
}
const records = readRecords();
function recordProgress() {
  const row = records.modes[g.difficulty];
  if (endless() && g.endlessWave) row.best = bestRun(row.best, g);
  if (g.mode === 'campaign' && g.dead === 1) row.badges = [...new Set([...row.badges, ...earned(g)])];
  return recordsOK && remember(recordKey, JSON.stringify(records));
}
function saveVictory() {
  const raw = victorySnapshot(g);
  const old = stored(victoryKey);
  if (old !== null)
    try {
      migrateSave(old, 'victory');
    } catch {
      memory.set(victoryKey, raw);
      return false;
    }
  return remember(victoryKey, raw);
}
function resultSeals(saved) {
  if (g.mode !== 'campaign') return '';
  const won = earned(g);
  return (
    '<br><span class="stamps">' +
    seals.map((n) => '<span class="' + (won.includes(n) ? 'won' : '') + '">' + n + '</span>').join('') +
    '</span>' +
    (g.historyMissing ? '<br>旧档历史不完整，本局不发印记' : '') +
    (saved ? '' : '<br>本次胜利仅本页可用，未覆盖已有异常记录。')
  );
}
function newEndless() {
  const raw = stored(victoryKey);
  if (!raw) return endlessMenu();
  let state;
  try {
    state = inheritVictory(raw);
  } catch {
    return endlessMenu();
  }
  const beginRun = () => {
    activeMode = 'endless';
    saveKey = slots.endless;
    protectSave = false;
    resetBoard(state);
    storeGame();
    msg('无尽 1 / 50 · 绝学已就绪');
  };
  if (stored(slots.endless) !== null) {
    try {
      migrateSave(stored(slots.endless), 'endless');
    } catch {
      activeMode = 'endless';
      saveKey = slots.endless;
      protectSave = true;
      resetBoard(state);
      storeGame();
      msg('异常记录已保留，本次仅临时试玩');
      return;
    }
    modalKind = 'replace';
    modal('重新挑战无尽？', '确认后覆盖现有无尽关前记录。常规战役存档不受影响。', [
      ['保留进度', () => switchMenu('endless')],
      ['确认覆盖', beginRun, 'cta'],
    ]);
  } else beginRun();
}
function hasEndlessEntry() {
  return [
    [slots.endless, 'endless'],
    [victoryKey, 'victory'],
  ].some(([key, mode]) => {
    const raw = stored(key);
    if (!raw) return false;
    try {
      return !!migrateSave(raw, mode);
    } catch {
      return false;
    }
  });
}
function endlessMenu() {
  modalKind = 'endlessMenu';
  const data = stored(slots.endless),
    victory = stored(victoryKey);
  let a,
    v,
    warning = '';
  if (data !== null)
    try {
      a = migrateSave(data, 'endless');
    } catch {
      warning += '无尽记录损坏或版本过高，已保留。<br>';
    }
  if (victory !== null)
    try {
      v = migrateSave(victory, 'victory');
    } catch {
      warning += '胜利记录不可用，已保留。<br>';
    }
  if (!recordsOK) warning += '本机纪录不可用，保留原文件。<br>';
  if (!a && !v) {
    switchMenu('campaign');
    if (warning)
      $('dialog')
        .querySelector('p')
        .insertAdjacentHTML('beforeend', '<br>' + warning);
    return;
  }
  checkpoint = a ? data : null;
  const rows = records.modes
    .map(({ best, badges }, i) =>
      !best && !badges.length
        ? ''
        : '<div><strong>' +
          difficulties[i].label +
          '</strong>　' +
          (best ? '守住 ' + best.wave + ' 波 · ' + best.hp + ' 耐久 · ' + fmt(best.time) : '暂无纪录') +
          '<br><small>' +
          (badges.join(' · ') || '尚无印记') +
          '</small></div>'
    )
    .join('');
  modal(
    '无尽守关 · 五十波',
    warning +
      (v
        ? difficulties[v.difficulty].label + ' · 胜阵 ' + v.towers.length + ' 人 · 10 耐久 · 500 银'
        : '常规战役通关后，用最近的胜阵开始。') +
      '<br>每五波迎战首领，前九次可选秘卷。守波奖 150 银到账后，结余计息 5%，封顶 100 银。<br>小怪 8～12 银，每十波提高 1 银，首领 75 银。<br><span class="recordList">' +
      rows +
      '</span>',
    [
      ...(a ? [['继续无尽 · 第 ' + (a.endlessWave + 1) + ' 波', restore, 'cta']] : []),
      ...(v ? [['从胜阵开始', newEndless, a ? '' : 'cta']] : []),
    ]
  );
  modeTabs();
}
function endlessAtlas() {
  const lines = [];
  for (let n = endlessNumber(); n <= Math.min(endlessLimit, endlessNumber() + 5); n++) {
    const p = getWavePlan(n),
      leaders = p.leaders.map((u) => u.name + ' ' + u.at.toFixed(1) + ' 秒').join(' · ');
    lines.push(
      '<div><strong>无尽 ' +
        n +
        '　' +
        p.wave[0] +
        ' · ' +
        p.units.length +
        ' 人</strong><br>' +
        p.wave[1] +
        '<br>小怪赏金 ' +
        endlessBounty(n) +
        ' 银 · 小怪生命 +' +
        Math.round((endlessPressure(n) - 1) * 100) +
        '%<br>基础生命 ' +
        Math.round(p.base) +
        ' · 速度 ×' +
        p.speed.toFixed(2) +
        ' · 首批间隔 ' +
        p.units[0].delay.toFixed(2) +
        ' 秒' +
        (p.elite ? '<br>' + eliteTips[p.elite] : '') +
        (leaders ? '<br>' + leaders : '') +
        '</div>'
    );
  }
  modal('无尽图谱', '当前波及后续五波，守完第 50 波结束。' + scrollSummary(), [['返回战场', resume, 'cta']]);
  $('dialog')
    .querySelector('p')
    .insertAdjacentHTML('afterend', '<div class="recordList">' + lines.join('') + '</div>');
}
function endlessResult() {
  if (g.dead > 0) recordProgress();
  discard();
  modalKind = 'end';
  const best = records.modes[g.difficulty].best;
  modal(
    g.dead > 0 ? '五十波大捷' : '无尽止步 · 第 ' + endlessNumber() + ' 波',
    rule().label +
      ' · 已守住 ' +
      g.endlessWave +
      ' 波 · 歼敌 ' +
      g.kills +
      '<br>战斗用时 ' +
      fmt(g.combatTime) +
      ' · 耐久 ' +
      g.hp +
      '<br>' +
      (g.dead > 0 ? endlessIncome() + '<br>' : '') +
      reportText(g.report) +
      scrollSummary() +
      '<br>最高纪录 ' +
      (best ? best.wave + ' 波' : '暂无') +
      (!persistent || !recordsOK ? '<br>仅本页记录' : ''),
    [
      ['从胜阵再开', newEndless, 'cta'],
      ['返回菜单', () => switchMenu('campaign')],
    ]
  );
}

function endlessIncome() {
  return (
    '无尽 ' +
    g.endlessWave +
    ' 波 · 击杀 +' +
    (g.waveSilver - endlessReward) +
    ' 银 · 守波 +' +
    endlessReward +
    ' 银'
  );
}
function scrollSummary() {
  if (!endless()) return '';
  return (
    '<br>' +
    Object.entries(scrollNames)
      .map(([id, n]) => n + ' ' + scrollLevel(id) + ' 层')
      .join(' · ') +
    '<br>累计利息 ' +
    g.totalInterest +
    ' 银 · 秘卷收入 ' +
    scrollLevel('send') * 300 +
    ' 银 · 冷却恢复速度 +' +
    scrollLevel('send') * 6 +
    '%<br>' +
    g.scrollChoices.map((id) => scrollNames[id]).join(' → ')
  );
}
function scrollDialog() {
  const wave = g.scrollPending;
  if (!wave) return;
  const future = Array.from({ length: 5 }, (_, i) => getWavePlan(wave + i + 1));
  modalKind = 'scroll';
  modal(
    '守关秘卷 · 已守住第 ' + wave + '&nbsp;波',
    endlessIncome() +
      waveReceipt() +
      '首领战绩 · ' +
      String(g.lastBossText || '暂无').replace(/[<>&]/g, '') +
      '<br>' +
      future.map((p) => p.wave[0]).join(' · ') +
      '<br>第 ' +
      (wave + 5) +
      ' 波迎战 ' +
      future
        .at(-1)
        .leaders.map((u) => u.name)
        .join('、'),
    Object.entries(scrollNames).map(([id, name], i) => {
      const n = scrollLevel(id),
        step = i === 2 ? 6 : 12;
      return [
        '<b>' +
          ['⚔', '✦', '令'][i] +
          ' ' +
          name +
          ' · ' +
          n +
          ' → ' +
          (n + 1) +
          ' 层</b><br>' +
          ['弟子对首领增伤', '弟子对杂兵和精英增伤', '立即 +300 银 · 绝学冷却恢复速度'][i] +
          ' +' +
          n * step +
          '% → +' +
          (n + 1) * step +
          '%<br>' +
          ['拦截护法与盟主', '清理密集敌群', '扩军和频繁施法'][i],
        () => {
          if (modalKind !== 'scroll' || !chooseScroll(id, wave)) return;
          storeGame();
          resume();
          msg(name + ' · ' + (n + 1) + ' 层' + (i === 2 ? ' · +300 银' : ''));
        },
        'scrollCard',
      ];
    })
  );
}
