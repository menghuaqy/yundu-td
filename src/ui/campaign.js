const saveKey = 'yundu.campaign30.v1';
let checkpoint = null,
  persistent = true,
  modalKind = '',
  lastStage = -1;
const waveIndex = () => Math.min(waves.length - 1, g.running || g.dead ? g.w - 1 : g.w);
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
  if (!g.w) return compact ? '开始守关' : '开始守关　空格';
  if (g.dead) return g.dead > 0 ? '全关告捷' : '关门失守';
  return g.auto && g.waiting >= 0 && g.towers.length
    ? '提前迎战 ' + Math.ceil(g.waiting) + 's'
    : '迎战第 ' + (g.w + 1) + ' 关';
}
function updateCampaign(ix) {
  if (lastStage === ix) return;
  lastStage = ix;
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
  if (g.dead || g.draft) return;
  if (paused) {
    if (modalKind === 'pause' || modalKind === 'journey') resume();
    return;
  }
  showPause();
}
function showPause() {
  modalKind = 'pause';
  if (!g.running && g.w > 0) storeGame();
  const help = compact
    ? '选门派，再点草地布阵。点弟子升阶、迁移或撤回。<br>单指平移，双指缩放，点取景框回全景。'
    : '数字 1–6 选门派，点击布阵，右键取消。U 升阶，Q 落星诀。<br>滚轮缩放，右键拖动，' +
      (flat ? '' : '中键旋转，') +
      'Home 全景，空格迎战，F 倍速。';
  modal(
    '暂歇 · ' + rule().label,
    help +
      '<br>击杀即时得银，漏敌无赏，过关不另发银两。<br>六阶、九阶弟子让低阶同门增伤 20%、35%，只取最高。<br>普通敌人扣 1 耐久，首领扣 6，最终盟主闯关即败。<br>' +
      (persistent ? '每关开战前自动保存，重新打开可恢复布阵。' : '浏览器未允许保存，关闭页面会丢失进度。') +
      boonList(),
    [
      ['继续守关', resume, 'cta'],
      ['关卡图谱', journey],
      ['六派演武', () => openDojo(0)],
      ['重新开始', () => confirmRestart(showPause)],
    ]
  );
  qualityMenu();
}
function draft() {
  const unlock = { 10: '　·　解锁七阶', 15: '　·　解锁八阶', 20: '　·　解锁九阶' }[g.w] || '';
  modalKind = 'draft';
  modal(
    '择一心法',
    '第 ' +
      g.w +
      ' 关　·　本关击杀已获 ' +
      (g.waveSilver || 0) +
      ' 银' +
      unlock +
      '<br>下一关　' +
      waves[g.w][0] +
      '　·　' +
      waves[g.w][1],
    options().map((i) => [
      '<b>' + gifts[i][0] + '</b><br><br>' + gifts[i][1],
      () => {
        if (!takeGift(i)) return;
        clearChoice();
        storeGame();
        resume();
        sound('magic1');
      },
      'gift',
    ])
  );
}
function journey() {
  if (g.draft || g.dead) return;
  modalKind = 'journey';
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
      storeGame();
      if (spell || moving) clearChoice();
      if (selection) inspect(selection);
      msg(
        '第 ' +
          g.w +
          ' 关　·　击杀已获 ' +
          (g.waveSilver || 0) +
          ' 银' +
          (g.w === 5 ? '　解锁五、六阶' : compact ? '　下关 ' + waves[g.w][0] : '')
      );
      break;
    case 'sell':
      sound('handleCoins1', 0.4);
      break;
    case 'wave':
      sound('impactBell_heavy_000', 0.43);
      $('toast').hidden = true;
      if (selection && !moving) inspect(selection);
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
      sound('impactGlass_medium_000', 0.17, 1, 180);
      break;
    case 'phase':
      msg(u.name + ' · ' + v);
      flash(u, '#ff9047', 6);
      sound('impactBell_heavy_000', 0.36, 0.8);
      break;
    case 'leak':
      burst(u, '#fe3a19', 15);
      sound('impactBell_heavy_000', 0.56, 0.57);
      msg('关门受损　−' + v + ' 耐久');
      break;
    case 'over': {
      let win = g.dead > 0,
        champion = g.towers.slice().sort((a, b) => b.total - a.total)[0];
      if (win) discard();
      modalKind = 'end';
      sound(win ? 'magic1' : 'impactBell_heavy_000', 0.53);
      let summary = win
        ? '黑旗已退，云渡关守住了。'
        : (u?.name || types[u?.k]) + '闯关　·　' + waves[g.w - 1][1];
      modal(
        win ? '三十关大捷' : '关门失守',
        summary +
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
              schools[champion.k][1] +
              '　累计伤害 ' +
              Math.floor(champion.total)
            : '') +
          boonList(),
        win
          ? [['再来一局', restart, 'cta']]
          : [
              ['重试第 ' + g.w + ' 关', restore, 'cta'],
              ['从头开始', restart],
            ]
      );
    }
  }
}
