const slots = { campaign: 'yundu.campaign30.v1', endless: 'yundu.endless.v1' };
let activeMode = 'campaign',
  saveKey = slots.campaign;
let checkpoint = null,
  persistent = true,
  modalKind = '',
  lastStage = -1;
const waveIndex = () =>
  endless() ? currentTemplate() - 1 : Math.min(waves.length - 1, g.running || g.dead ? g.w - 1 : g.w);
const chapterName = (ix) =>
  '第' + ['一', '二', '三'][Math.floor(ix / 10)] + '章 · ' + chapters[Math.floor(ix / 10)];
const levelText = (t) =>
  t.lv === topRank
    ? '已满阶'
    : t.lv >= maxLevel()
      ? '过第 ' + rankGate[t.lv + 1] + ' 关解锁'
      : (compact ? '升阶　' : '升阶 U　') + price(t.k, t.lv) + ' 银';
function startLabel(w) {
  if (g.running) return '来敌 ' + g.spawned + '/' + w[3] + (compact ? '' : '　场上 ' + g.mobs.length);
  if (endless())
    return g.dead
      ? '已结束'
      : '无尽 ' +
          endlessNumber() +
          ' 波' +
          (g.auto && g.waiting >= 0 ? ' · ' + Math.ceil(g.waiting) + 's' : '');
  if (!g.w) return compact ? '开始守关' : '开始守关　空格';
  if (g.dead) return g.dead > 0 ? '全关告捷' : '关门失守';
  return g.auto && g.waiting >= 0 && g.towers.length
    ? '提前迎战 ' + Math.ceil(g.waiting) + 's'
    : '迎战第 ' + (g.w + 1) + ' 关';
}
function updateCampaign(ix) {
  if (lastStage === ix) return;
  lastStage = ix;
  if (endless()) {
    set('chapter', '无尽守关 · ' + rule().label);
    set('trail', '');
    $('mission').classList.toggle('boss', !!bosses[ix + 1]);
    return;
  }
  set('chapter', chapterName(ix) + ' · ' + rule().label);
  $('trail').innerHTML = Array.from(
    { length: 10 },
    (_, j) =>
      '<i class="' +
      (j < ix % 10 ? 'won' : j === ix % 10 ? 'now' : '') +
      ((j + 1) % 5 === 0 ? ' boss' : '') +
      '"></i>'
  ).join('');
  $('mission').classList.toggle('boss', !!bosses[ix + 1]);
}
function boonList() {
  return g.boons.length ? '<br>心法　' + g.boons.map((i) => gifts[i][0]).join(' · ') : '';
}
function pause() {
  if (practice) return;
  if (g.dead || g.draft || g.scrollPending) return;
  if (paused) {
    if (modalKind === 'pause' || modalKind === 'journey') resume();
    return;
  }
  if (spell || moving) clearChoice();
  showPause();
}
function showPause() {
  modalKind = 'pause';
  if (!g.running && g.w > 0) storeGame();
  const help = compact
    ? '选门派，再点草地布阵。点弟子升阶、迁移或撤回。<br>单指平移，双指缩放，点取景框回全景。'
    : '数字 1–6 选门派，点击布阵，右键取消。U 升阶，R 升关注弟子，Q / W 施放所选绝学。<br>滚轮缩放，右键拖动，' +
      (flat ? '' : '中键旋转，') +
      'Home 全景，空格迎战，F 倍速。';
  modal(
    '暂歇 · ' + rule().label,
    help +
      '<br>点弟子可选六种目标。所有敌人从主道出发。<br>关末点「战报」查看漏敌，按需调整索敌或迁移弟子。<br>击杀即时得银，漏敌无赏，' +
      (endless()
        ? '小怪每只 ' +
          endlessBounty(endlessNumber()) +
          ' 银，首领 75 银。守波 +150 银后结息 5%，每波最多 100 银。'
        : '关后结余的 ' +
          interestPercent +
          '% 计息，向下取整，最多 ' +
          interestCap +
          ' 银。<br>本局累计利息 ' +
          g.totalInterest +
          ' 银。') +
      '<br>最早入阵的九阶为掌门，传功一至五阶 35%、六至八阶 25%、其他宗师 10%。无掌门时六阶以上传低阶 20%。<br>普通敌人扣 1 耐久，首领扣 6，最终盟主闯关即败。<br>' +
      (persistent && !protectSave
        ? '每关开战前自动保存，重新打开可恢复布阵。'
        : '本次仅在内存中续关，关闭页面会丢失进度。') +
      boonList() +
      unityText() +
      scrollSummary(),
    [
      ['继续守关', resume, 'cta'],
      ['关卡图谱', journey],
      ['六派演武', () => openDojo(0)],
      ['切换模式', () => switchMenu(activeMode)],
      ['重新开始', () => (endless() ? newEndless() : confirmRestart(showPause))],
    ]
  );
  $('dialog')
    .querySelector('p')
    .insertAdjacentHTML(
      'beforeend',
      '<br>六阶择武，八阶强化，九阶宗师。<br>每 3 秒硬控上限为普通 1.8 秒、首领 0.9 秒。'
    );
  qualityMenu();
  audioMenu();
}
function interestLine(balance, amount) {
  const reason =
    amount === interestCap
      ? '（已封顶）'
      : amount === 50 && interestFor(balance) > amount
        ? '（旧版封顶）'
        : amount === 0
          ? '（不足 ' + Math.ceil(100 / interestPercent) + ' 银）'
          : '';
  return (
    '结余 ' +
    balance +
    ' 银　<strong>利息 +' +
    amount +
    ' 银' +
    reason +
    '</strong>　到账后 ' +
    (balance + amount) +
    ' 银'
  );
}
function waveReceipt() {
  return g.lastInterest === null
    ? ''
    : '<span class="receipt">' + interestLine(g.closingGold, g.lastInterest) + '</span>';
}
function announceIncome() {
  msg('');
  const toast = $('toast');
  toast.classList.add('receipt');
  toast.innerHTML =
    (endless()
      ? endlessIncome()
      : '第 ' + g.w + ' 关守住了　·　击杀 +' + g.waveSilver + ' 银' + (g.w === 5 ? '　解锁五、六阶' : '')) +
    '<br>' +
    interestLine(g.closingGold, g.lastInterest);
  toastTime = 4;
}
function draft() {
  const unlock = { 10: '　·　解锁七阶', 15: '　·　解锁八阶', 20: '　·　解锁九阶' }[g.w] || '';
  modalKind = 'draft';
  modal(
    '择一心法',
    '第 ' +
      g.w +
      ' 关　·　击杀 +' +
      g.waveSilver +
      ' 银' +
      unlock +
      (waveReceipt() || '<br>') +
      '下一关　' +
      waves[g.w][0] +
      '　·　' +
      waves[g.w][1],
    options().map((i) => [
      '<small>' +
        manuals[i].tag +
        (manuals[i].k !== null
          ? ' · 在阵 ' + g.towers.filter((t) => t.k === manuals[i].k).length + ' 人'
          : options()[1] === i && g.w > 3 && g.draftPolicy === 'random'
            ? ' · 通用替补'
            : '') +
        '</small><b>' +
        gifts[i][0] +
        '</b><span>' +
        gifts[i][1] +
        '</span>',
      () => {
        if (!takeGift(i)) return;
        clearChoice();
        storeGame();
        if (g.pending) migratePaths();
        else resume();
        sound('magic1');
      },
      'gift',
    ])
  );
  const box = $('dialog');
  box.classList.add('draft');
  const grid = document.createElement('div');
  grid.className = 'giftGrid';
  grid.append(...box.querySelectorAll('.gift'));
  box.append(grid);
  const locked = g.w === 3 || g.draftPolicy === 'legacy' || g.rerolledThisDraft || !g.rerollsLeft;
  box.insertAdjacentHTML(
    'beforeend',
    '<div class="roll"><button id="reroll" ' +
      (locked ? 'disabled' : '') +
      '>' +
      (g.w === 3
        ? '后五轮可免费刷新'
        : g.draftPolicy === 'legacy'
          ? '旧档原选项'
          : g.rerolledThisDraft
            ? '本轮已刷新'
            : '换一批') +
      ' · 余 ' +
      g.rerollsLeft +
      ' 次</button><small>新增直击加成合计上限 50%</small></div>'
  );
  $('reroll').onclick = () => {
    if (rerollDraft()) {
      storeGame();
      draft();
    }
  };
}
function journey() {
  if (g.draft || g.dead) return;
  if (spell || moving) clearChoice();
  modalKind = 'journey';
  if (endless()) return endlessAtlas();
  const current = waveIndex(),
    done = g.w - Number(g.running);
  modal('三十关图谱 · ' + rule().label, '点选关卡查看敌情。金色为当前关，红印为首领。', [
    ['返回战场', resume, 'cta'],
  ]);
  const panel = $('dialog'),
    grid = document.createElement('div');
  panel.classList.add('atlas');
  grid.className = 'atlasGrid';
  let intel = document.createElement('div');
  intel.className = 'intel';
  const show = (ix, btn) => {
    const [name, desc, , count, , set] = waves[ix];
    grid.querySelector('.active')?.classList.remove('active');
    btn.classList.add('active');
    intel.innerHTML =
      '<b>第 ' +
      (ix + 1) +
      ' 关　' +
      name +
      '</b>　' +
      count +
      ' 人<br>' +
      [
        ...new Set(set.map((k) => types[k] + ' ' + bounty(k, ix + 1))),
        ...(bosses[ix + 1] ? ['首领 ' + bounty(5, ix + 1)] : []),
      ].join(' · ') +
      ' 银/人' +
      (bosses[ix + 1] ? '（' + bosses[ix + 1].join('、') + '）' : '') +
      '<br>' +
      desc +
      planText(ix) +
      (drafts.includes(ix + 1) ? '　·　过关选心法' : '');
  };
  chapters.forEach((name, c) => {
    const row = document.createElement('div');
    row.className = 'leg';
    row.innerHTML = '<strong>' + chapterName(c * 10) + '</strong>';
    for (let j = 0; j < 10; j++) {
      let ix = c * 10 + j,
        b = document.createElement('button');
      b.className = (ix < done ? 'done ' : ix === current ? 'current ' : '') + (bosses[ix + 1] ? 'boss' : '');
      b.textContent = ix + 1;
      b.title = waves[ix][0];
      b.onclick = () => show(ix, b);
      row.appendChild(b);
      if (ix === current) show(ix, b);
    }
    grid.appendChild(row);
  });
  grid.appendChild(intel);
  const book = document.createElement('details');
  book.className = 'manualBook';
  book.innerHTML =
    '<summary>六派武学 · 十二支与三十六心法</summary>常击不含持续毒、追击和条件暴击。掌门传功 35/25/10%（一至五阶/六至八阶/其他宗师）' +
    pathsBySchool
      .map((pair, k) =>
        Object.values(pair)
          .map(
            (list) =>
              '<p><strong>' +
              schools[k][0] +
              ' · ' +
              list[0].name +
              ' ' +
              roleNote(list[0].name) +
              '</strong><br>' +
              list.map((v, i) => [6, 8, 9][i] + ' 阶　' + v.note).join('<br>') +
              '</p>'
          )
          .join('')
      )
      .join('') +
    manuals.map((v) => '<p>' + v.tag + ' · ' + v.name + '　' + v.effect + '</p>').join('');
  grid.appendChild(book);
  if (g.boons.length) {
    let list = document.createElement('div');
    list.className = 'arts';
    list.textContent = g.boons.map((i) => gifts[i].join(' · ')).join('　 /　 ');
    grid.appendChild(list);
  }
  panel.insertBefore(grid, panel.lastElementChild);
}
$('atlas').onclick = journey;
$('brief').onclick = journey;
function campaignEvent(event, u, v) {
  switch (event) {
    case 'checkpoint':
      storeGame();
      break;
    case 'clear':
      if (endless()) recordProgress();
      rememberBattle();
      storeGame();
      if (spell || moving) clearChoice();
      if (selection) inspect(selection);
      if (endless()) {
        if (g.scrollPending) {
          scrollDialog();
          break;
        }
        announceIncome();
        break;
      }
      if (!g.draft) announceIncome();
      break;
    case 'sell':
      sound('handleCoins1', 0.4);
      break;
    case 'wave':
      if (!endless() && g.w > 10 && g.towers.length >= 8) g.guided = true;
      trackRank(watched());
      $('debrief').open = false;
      sound('impactBell_heavy_000', 0.43);
      $('toast').hidden = true;
      if (selection && !moving) inspect(selection);
      if (endless()) {
        msg('无尽 ' + endlessNumber() + ' / 50 · ' + getWavePlan().wave[0]);
        break;
      }
      if (compact || bosses[g.w] || g.w % 10 === 1)
        msg(
          '第 ' +
            g.w +
            ' 关　' +
            waves[g.w - 1][0] +
            (compact || bosses[g.w] ? ' · ' + waves[g.w - 1][1] : '')
        );
      break;
    case 'dash':
      burst(u, '#ff9a52', 3);
      break;
    case 'heal':
      flash(u, '#6dffb2', 9);
      break;
    case 'break':
      burst(u, '#82ebff', 6);
      sound('impactGlass_medium_000', 0.17, 1, 180, 'hit', u);
      break;
    case 'phase':
      msg(u.name + ' · ' + v);
      flash(u, '#ff9047', 6);
      sound('impactBell_heavy_000', 0.36, 0.8, 150, 'focus');
      break;
    case 'leak':
      burst(u, '#fe3a19', 15);
      sound('impactBell_heavy_000', 0.56, 0.57, 240, 'focus');
      msg('关门受损　−' + v + ' 耐久');
      break;
    case 'over': {
      clearChoice();
      rememberBattle();
      if (endless()) {
        endlessResult();
        appendResults();
        break;
      }
      let saved = true;
      if (g.dead > 0 && g.mode === 'campaign') {
        saved = saveVictory();
        saved = recordProgress() && saved;
      }
      let win = g.dead > 0,
        champion = g.towers.slice().sort((a, b) => b.total - a.total)[0];
      if (win) discard();
      modalKind = 'end';
      sound(win ? 'magic1' : 'impactBell_heavy_000', 0.53, 1, 90, 'focus');
      let summary = win
        ? '黑旗已退，云渡关守住了。'
        : (u?.name || types[u?.k]) + '闯关　·　' + waves[g.w - 1][1];
      const showResults = () => {
        modal(
          win ? '三十关大捷' : '关门失守',
          summary +
            (win ? resultSeals(saved) : '') +
            (win ? '' : '<br><b class="decision">换阵建议</b>　' + advice(g.report)) +
            '<br>' +
            reportText(g.report) +
            '<br>' +
            rule().label +
            ' · 第 ' +
            g.w +
            ' 关　·　歼敌 ' +
            g.kills +
            '　·　耐久 ' +
            g.hp +
            '　·　用时 ' +
            fmt(g.clock) +
            (champion
              ? '<br>本局主力　' +
                schools[champion.k][0] +
                ' · ' +
                pathName(champion) +
                '　累计有效输出 ' +
                Math.floor(champion.total)
              : '') +
            boonList() +
            '<br>累计利息 ' +
            g.totalInterest +
            ' 银　·　余银 ' +
            g.gold,
          win
            ? [
                ['再来一局', restart, 'cta'],
                ['主菜单', () => switchMenu('campaign')],
              ]
            : [
                ['重试第 ' + g.w + ' 关', restore, 'cta'],
                ...retryRank(),
                ['从头开始', restart],
                ['主菜单', () => switchMenu('campaign')],
              ]
        );
        appendResults();
      };
      if (!win || g.mode !== 'campaign') return showResults();
      modal(
        '是否继续闯关？',
        '第 30 波已守住 · 三十关大捷<br>带着本局 ' +
          g.towers.length +
          ' 名弟子、心法和绝学，挑战无尽守关 50 波。<br>初始耐久 10 · 银两 500 · 绝学冷却重置<br>' +
          (saved ? '胜阵已保存，稍后也可从主菜单继续。' : '胜阵可在本页使用，请勿刷新。'),
        [
          ['继续闯关', newEndless, 'cta'],
          ['结束本局，查看战报', showResults],
        ]
      );
    }
  }
}
