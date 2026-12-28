const canvas = $('view'),
  labels = $('labels'),
  ctx = labels.getContext('2d'),
  map = $('map'),
  mc = map.getContext('2d');
let selection = null,
  pick = -1,
  spell = false,
  moving = false,
  paused = false,
  mouse = null,
  keys = {},
  drag = null,
  toastTime = 0,
  simLag = 0,
  clock = 0,
  frameNow = 0,
  showFPS = false,
  fps = 0,
  nt = 0,
  framesPassed = 0;
let playing = false,
  sndOn = audioPrefs.enabled,
  audioCtx = null,
  snd = {},
  lastPlayed = {},
  texts = [],
  kick = 0;
const descriptions = ['群体眩晕', '飞剑连击', '群体减速', '速射暴击', '破甲破盾', '专攻首领'];
const placementTips = [
  '放在急弯，反复晕住成群敌人',
  '放在长直道旁，连打密集敌人',
  '放在主力前方，让敌人多挨几轮攻击',
  '放在道路回弯处，持续射击单个目标',
  '放在队伍前方，先破甲再集火',
  '选能覆盖两段路的位置，追打首领',
];
function msg(s) {
  $('toast').classList.remove('receipt');
  $('toast').textContent = s;
  $('toast').hidden = false;
  toastTime = 2.2;
}
function set(id, s) {
  if ($(id).textContent !== String(s)) $(id).textContent = s;
}
function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, 0) + ':' + String(Math.floor(s % 60)).padStart(2, 0);
}
function clearChoice() {
  pick = -1;
  selection = null;
  spell = false;
  shifting = null;
  moving = false;
  $('details').hidden = true;
  $('tips').hidden = true;
  resetPreview();
}
function resetPreview() {
  if (preview) {
    scene.remove(preview);
    preview = null;
  }
  previewK = -1;
  indicator(null);
}
function choose(k) {
  clearChoice();
  pick = k;
  canvas.style.cursor = 'crosshair';
  sound('swing2', 0.29);
  hud();
}
function rankPanel(t) {
  const { k, lv } = t,
    next = lv < topRank ? { ...t, lv: lv + 1 } : null;
  const compare = (name, fn) =>
    '<span>' + name + '<b>' + fn(t) + (next ? '<i> → ' + fn(next) + '</i>' : '') + '</b></span>';
  const stages = [
    schools[k][9],
    t.branch ? pathNotes(t) : pathsBySchool[k].A[0].name + ' / ' + pathsBySchool[k].B[0].name,
    t.branch ? pathNotes(t) : '宗师绝学',
  ];
  const current = Math.floor(lv / 3) - 1;
  const milestone = lv >= 6 && lv < 8 ? 8 : (current + 2) * 3,
    bonus = teachingBonus(milestone);
  const preview =
    bonus && milestone !== 8 ? (milestone === 9 ? '，掌门传功 35/25/10%' : '，无掌门时低阶同门 +20%') : '';
  const mentor = teaching(t);
  const notes = ['常击不含持续毒、追击和条件暴击'];
  if (next && mentor !== teaching(next)) notes.push('传功 ' + mentor + '% → ' + teaching(next) + '%');
  if (mentor) notes.push('受同门传功 +' + mentor + '%');
  if (lv >= 6)
    notes.push(lv === 9 ? (mentor ? '同门宗师' : '掌门 · 传功 35/25/10%') : '无掌门时低阶同门 +20%');
  return (
    '<div class="rankBar">' +
    Array.from({ length: topRank }, (_, i) => '<i class="' + (lv > i ? 'lit' : '') + '"></i>').join('') +
    '</div>' +
    '<div class="rankTitle">' +
    lv +
    ' 阶 · ' +
    regalia[k][lv - 1] +
    '<small>' +
    (next ? '升至 ' + (lv + 1) + ' 阶' : '已大成') +
    '</small></div>' +
    '<div class="compare">' +
    compare('常击', (u) =>
      lv === 5 && u.lv === 6
        ? ['A', 'B']
            .map((branch) => strikeValue({ ...u, branch }))
            .filter((v, i, a) => a.indexOf(v) === i)
            .join('/')
        : strikeValue(u)
    ) +
    compare('射程', (u) => (reach(u) + extraReach()).toFixed(1)) +
    '</div>' +
    '<p class="current">' +
    (current < 0 ? schools[k][7] : stages[current]) +
    '</p>' +
    (notes.length ? '<div class="aura">' + notes.join(' · ') + '</div>' : '') +
    (next
      ? '<div class="milestone"><b>' +
        milestone +
        ' 阶 · ' +
        (current < 0 ? schools[k][8] : regalia[k][milestone - 1]) +
        '</b>' +
        (t.branch ? pathsBySchool[k][t.branch][stageOf(milestone)].note : stages[current + 1]) +
        preview +
        '</div>'
      : '') +
    '<div class="sub" id="sum"></div><div id="funds"></div><small id="unityInfo"></small>'
  );
}
function inspect(t) {
  if (!t) return;
  clearChoice();
  selection = t;
  $('debrief').open = false;
  let s = schools[t.k],
    box = $('details');
  box.hidden = false;
  box.innerHTML =
    '<button id="close">×</button><h2>' +
    s[0] +
    ' · ' +
    pathName(t) +
    '</h2>' +
    rankPanel(t) +
    '<div class="row"><button class="cta" id="up">' +
    levelText(t) +
    '</button><button id="target">目标 · ' +
    aimNames[t.aim] +
    '</button></div><div id="aimRule"></div><div id="aimPanel" hidden>' +
    aimNames
      .map(
        (name, i) => '<button data-aim="' + i + '" aria-pressed="' + (i === t.aim) + '">' + name + '</button>'
      )
      .join('') +
    '<button id="aimClose">收起</button></div><div class="row"><button id="move">迁移 ' +
    (moveCost() ? '20 银' : '免费') +
    '</button><button id="sell">撤回 ' +
    refund(t) +
    ' 银</button></div>';
  if (t.branch && !g.running) {
    const btn = document.createElement('button');
    btn.id = 'respec';
    btn.disabled = !canRespec(t) || g.gold < price(t.k);
    btn.textContent = t.lastRespecWave === progressId() ? '本轮已重修' : '重修 ' + price(t.k) + ' 银';
    btn.onclick = () => choosePath(t, 'respec');
    $('move').parentElement.append(btn);
  }
  const expected = t.lv;
  $('up').onclick = (e) => rankRequest(t, expected, e);
  if (t.lv < 9) {
    const b = document.createElement('button');
    b.id = 'track';
    b.textContent = watchId === t.id ? '取消关注' : '关注升阶';
    b.onclick = () => {
      watchTower(watchId === t.id ? null : t);
      inspect(t);
    };
    $('up').parentNode.after(b);
  }
  $('target').onclick = $('aimClose').onclick = () => showAim(t);
  for (const b of $('aimPanel').querySelectorAll('[data-aim]'))
    b.onclick = () => {
      t.aim = Number(b.dataset.aim);
      inspect(t);
    };
  $('sell').onclick = () => {
    sell(t);
    clearChoice();
    hud();
  };
  $('move').onclick = () => {
    if (g.gold < moveCost()) return msg('迁移需要 20 银');
    moving = true;
    box.hidden = true;
    hud();
  };
  $('close').onclick = () => {
    clearChoice();
    hud();
  };
  hud();
}
function tooltip(k, el) {
  if (compact) return;
  let s = schools[k],
    v = $('tips');
  v.hidden = false;
  v.style.left = clamp(el.getBoundingClientRect().left + 60, 185, innerWidth - 185) + 'px';
  v.innerHTML =
    '<b style="font-size:18px;color:' +
    s[6] +
    '">' +
    s[0] +
    ' · ' +
    s[1] +
    '</b><br>伤害 ' +
    s[4] +
    '　射程 ' +
    s[3] +
    ' 米　间隔 ' +
    s[5] +
    ' 秒<br>' +
    s[7] +
    '<br><span style="color:#ebc580">三阶 · ' +
    s[8] +
    '　' +
    s[9] +
    '<br>六阶 · ' +
    pathsBySchool[k].A[0].name +
    ' / ' +
    pathsBySchool[k].B[0].name +
    '<br>九阶 · ' +
    '解锁所选武学的宗师绝学' +
    '</span>';
}
let cards = [];
schools.forEach((s, k) => {
  let el = document.createElement('button');
  el.className = 'card';
  el.style.setProperty('--accent', s[6]);
  el.style.setProperty('--hue', s[6] + '46');
  el.innerHTML =
    '<canvas width="180" height="226"></canvas><kbd>' +
    (k + 1) +
    '</kbd><span class="sect">' +
    s[0] +
    '</span><span class="tag">' +
    descriptions[k] +
    '</span><span class="price">' +
    s[2] +
    ' 银</span>';
  $('toolbar').insertBefore(el, $('spell'));
  cards.push(el);
  let art = new Image();
  art.onload = () =>
    el
      .querySelector('canvas')
      .getContext('2d')
      .drawImage(art, k * 144, 0, 144, 180, 0, 0, 180, 226);
  art.src = files.faces;
  el.onclick = () => {
    if (compact && pick === k) {
      clearChoice();
      hud();
    } else choose(k);
  };
  el.onpointerenter = () => tooltip(k, el);
  el.onpointerleave = () => ($('tips').hidden = true);
});
function hud() {
  watchHUD();
  let ix = waveIndex(),
    wave = endless() ? getWavePlan().wave : waves[ix];
  updateCampaign(ix);
  tacticalInfo(ix);
  set('hp', g.hp + ' / ' + rule().life);
  set('money', g.gold);
  set('income', '预计利息 +' + interestFor(g.gold + (endless() ? endlessReward : 0)));
  $('wave').nextElementSibling.hidden = endless();
  set('wave', endless() ? endlessNumber() + ' / 50' : compact ? g.w + ' / ' + waves.length : g.w);
  set('kills', g.kills);
  set('time', fmt(g.clock));
  set('next', wave[0]);
  set('desc', wave[1]);
  set('stage', endless() ? '无尽 ' + endlessNumber() + ' 波' : '第 ' + (ix + 1) + ' 关');
  set('speed', g.speed + '×');
  set('auto', g.auto ? '自动开' : '自动关');
  set('sound', sndOn ? '声音开' : '静音');
  $('start').disabled = g.running;
  $('progress').firstChild.style.width = 100 * (g.running ? g.spawned / wave[3] : 0) + '%';
  set('start', startLabel(wave));
  skillHud();
  cards.forEach((e, i) => {
    e.classList.toggle('on', i === pick);
    e.querySelector('.price').style.color = g.gold < price(i) ? '#ef8d73' : '';
  });
  if (selection && !moving) {
    set(
      'sum',
      (selection.branch && g.running ? '分支 ' + (selection.cycle || 0) + ' 击 · ' : '') +
        '间隔 ' +
        attackInterval(selection.k, selection).toFixed(2) +
        ' 秒　累计输出 ' +
        Math.round(selection.total) +
        ' · 破盾 ' +
        Math.round(selection.broken || 0) +
        ' · 晕 ' +
        (selection.stunTime || 0).toFixed(1) +
        ' 秒'
    );
    set(
      'aimRule',
      (selection.seal > 0 ? '封招 ' + selection.seal.toFixed(1) + ' 秒 · ' : '') +
        aimRule(selection) +
        (has(1) ? ' · 金虚线外 +10%' : '')
    );
    const cost = selection.lv < topRank ? price(selection.k, selection.lv) : 0;
    const lack = cost - g.gold,
      locked = selection.lv >= maxLevel();
    set(
      'funds',
      '已投入 ' +
        selection.spent +
        ' 银' +
        (locked && cost ? ' · 升阶需 ' + cost + ' 银' : '') +
        (lack > 0 ? ' · 还差 ' + lack + ' 银' : '')
    );
    set('unityInfo', unityText().replace('<br>', ''));
    $('up').disabled = locked || lack > 0;
  }
  let str = moving
    ? '选择新位置　·　右键取消迁移'
    : pick >= 0
      ? schools[pick][0] + '　左键布阵　·　按住 Shift 连建　·　右键取消'
      : g.w === 0
        ? '先选门派，再点草地布阵　·　滚轮缩放，右键拖动，按住中键旋转'
        : '';
  if (compact) {
    str = moving
      ? '点选迁移位置'
      : pick >= 0
        ? schools[pick][0] +
          ' · ' +
          schools[pick][1] +
          '　射程 ' +
          schools[pick][3] +
          ' 米　' +
          (g.gold < schools[pick][2] ? '还差 ' + (schools[pick][2] - g.gold) + ' 银' : '点草地布阵') +
          '\n' +
          schools[pick][7] +
          '\n' +
          placementTips[pick]
        : !g.w && !selection
          ? '先选门派，再点草地布阵　·　双指缩放'
          : '';
  }
  $('hint').classList.toggle('recruiting', compact && pick >= 0 && !spell && !moving);
  if (spell) str = aimText() + (compact ? '' : '　·　右键取消');
  $('cancel').hidden = !compact || !(moving || spell || pick >= 0);
  $('hint').hidden = !str;
  set('hint', flat ? str.replace('，按住中键旋转', '') : str);
}
function modal(title, body, buttons) {
  $('dialog').className = 'glass';
  $('dialog').scrollTop = 0;
  for (const node of document.querySelectorAll(
    'body > :is(div,section,aside,details,canvas,button):not(#overlay,#dojo,#boot)'
  ))
    node.inert = true;
  paused = true;
  keys = {};
  drag = null;
  $('tips').hidden = true;
  $('overlay').hidden = false;
  $('dialog').innerHTML =
    '<div class="sub">云 渡 守 关　 /　 暮 色 枫 林</div><h1 style="margin-top:14px">' +
    title +
    '</h1><p>' +
    body +
    '</p>';
  for (let [name, act, cls] of buttons) {
    let el = document.createElement('button');
    el.className = cls || '';
    el.innerHTML = name;
    el.onclick = act;
    $('dialog').append(el);
  }
}
function resume() {
  for (const node of document.querySelectorAll('body > [inert]')) node.inert = false;
  modalKind = '';
  paused = false;
  $('overlay').hidden = true;
  simLag = 0;
  hud();
}

function unityText() {
  if (endless()) return '';
  const n = unityCount();
  return (
    '<br>众志成城 · 三阶以上 ' +
    n +
    ' 人 · 仅直击 +' +
    unity(n) +
    '%' +
    (n < 13 ? ' · 下档还需 ' + ((n < 11 ? 11 : 13) - n) + ' 人' : ' · 满档')
  );
}
