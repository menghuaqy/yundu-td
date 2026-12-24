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
  sndOn = true,
  audioCtx = null,
  snd = {},
  lastPlayed = {},
  texts = [],
  kick = 0;
const descriptions = ['群攻', '弹射', '减速', '连击', '破甲', '斩将'];
function msg(s) {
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
  const stages = [schools[k][9], ...breakthroughs[k]];
  const current = Math.floor(lv / 3) - 1;
  const milestone = (current + 2) * 3,
    bonus = teachingBonus(milestone);
  const preview = bonus ? '，低阶同门增伤 ' + bonus + '%' : '';
  const mentor = teaching(t);
  const notes = [];
  if (mentor) notes.push('受同门传功 +' + mentor + '%');
  if (lv >= 6) notes.push('低阶同门增伤 ' + teachingBonus(lv) + '%');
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
    compare('单次伤害', (u) => Math.round(damage(u))) +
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
        stages[current + 1] +
        preview +
        '</div>'
      : '') +
    '<div class="sub" id="sum"></div><div id="funds"></div>'
  );
}
function inspect(t) {
  if (!t) return;
  clearChoice();
  selection = t;
  let s = schools[t.k],
    box = $('details');
  box.hidden = false;
  box.innerHTML =
    '<button id="close">×</button><h2>' +
    s[0] +
    ' · ' +
    s[1] +
    '</h2>' +
    rankPanel(t) +
    '<div class="row"><button class="cta" id="up">' +
    levelText(t) +
    '</button><button id="target">目标 · ' +
    ['最前', '最强', '残血'][t.aim] +
    '</button></div><div class="row"><button id="move">迁移 ' +
    (moveCost() ? '20 银' : '免费') +
    '</button><button id="sell">撤回 ' +
    refund(t) +
    ' 银</button></div>';
  $('up').onclick = () => {
    if (upgrade(t)) inspect(t);
    else msg(t.lv >= maxLevel() ? levelText(t) : '银两不足');
  };
  $('target').onclick = () => {
    t.aim = (t.aim + 1) % 3;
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
    breakthroughs[k][0] +
    '<br>九阶 · ' +
    breakthroughs[k][1] +
    '</span>';
}
let cards = [];
schools.forEach((s, k) => {
  let el = document.createElement('button');
  el.className = 'card';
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
  let ix = waveIndex(),
    wave = waves[ix];
  updateCampaign(ix);
  set('hp', g.hp + ' / ' + rule().life);
  set('money', g.gold);
  set('income', g.w ? '本关 +' + (g.waveSilver || 0) : '');
  set('wave', compact ? g.w + ' / ' + waves.length : g.w);
  set('kills', g.kills);
  set('time', fmt(g.clock));
  set('next', wave[0]);
  set('desc', wave[1]);
  set('stage', '第 ' + (ix + 1) + ' 关');
  set('speed', g.speed + '×');
  set('auto', g.auto ? '自动开' : '自动关');
  set('sound', sndOn ? '音效开' : '静音');
  $('start').disabled = g.running;
  $('progress').firstChild.style.width = 100 * (g.running ? g.spawned / wave[3] : 0) + '%';
  set('start', startLabel(wave));
  $('spell').classList.toggle('on', spell);
  $('spell').querySelector('small').textContent = g.cd > 0 ? Math.ceil(g.cd) + ' 秒' : '范围轰击';
  cards.forEach((e, i) => {
    e.classList.toggle('on', i === pick);
    e.querySelector('.price').style.color = g.gold < price(i) ? '#ef8d73' : '';
  });
  if (selection && !moving) {
    set(
      'sum',
      '间隔 ' + attackInterval(selection.k).toFixed(2) + ' 秒　累计输出 ' + Math.round(selection.total)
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
    $('up').disabled = locked || lack > 0;
  }
  let str = spell
    ? '左键释放落星诀　·　右键取消'
    : moving
      ? '选择新位置　·　右键取消迁移'
      : pick >= 0
        ? schools[pick][0] + '　左键布阵　·　按住 Shift 连建　·　右键取消'
        : g.w === 0
          ? '先选门派，再点草地布阵　·　滚轮缩放，右键拖动，按住中键旋转'
          : '';
  if (compact) {
    str = spell
      ? '点选轰击位置'
      : moving
        ? '点选迁移位置'
        : pick >= 0
          ? schools[pick][0] + ' · ' + descriptions[pick] + '　点草地布阵'
          : !g.w && !selection
            ? '先选门派，再点草地布阵　·　双指缩放'
            : '';
  }
  $('cancel').hidden = !compact || !(moving || spell || pick >= 0);
  $('hint').hidden = !str;
  set('hint', flat ? str.replace('，按住中键旋转', '') : str);
}
function modal(title, body, buttons) {
  $('dialog').className = 'glass';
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
  modalKind = '';
  paused = false;
  $('overlay').hidden = true;
  simLag = 0;
  hud();
}
