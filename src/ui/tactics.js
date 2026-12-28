let lastReport = null;
const bossTip = (name) =>
  ({
    风使: '半血疾行',
    雷使: '半血起盾',
    铁判: '半血重盾',
    药尊: '半血群疗',
    黑旗盟主: '68% 起盾 · 32% 解控冲关',
  })[name] || '闯关扣 6';
function reportText(r) {
  if (!r) return '';
  const a = r.leaks[0],
    f = r.fatal,
    u = r.missed;
  return (
    (f
      ? '致命 · ' +
        f.name +
        ' 余血 ' +
        f.hp +
        ' 盾 ' +
        f.shield +
        ' · 余银 ' +
        r.balance +
        '<br>' +
        (u ? schools[u.k][0] + ' 在 ' + u.at.toFixed(2) + ' 秒已可升 ' + (u.lv + 1) + ' 阶<br>' : '')
      : '') +
    (r.bossRoad?.map(([name, p]) => name + ' 击杀于 ' + Math.round(100 * p) + '%').join(' · ') || '') +
    (r.bossRoad?.length ? '<br>' : '') +
    (r.interest !== undefined
      ? '<span class="receipt">' + interestLine(r.balance, r.interest) + '</span><br>'
      : '') +
    '第 ' +
    r.wave +
    ' 关　' +
    r.kills +
    ' 杀 · 漏 ' +
    r.leaks.length +
    ' · 耐久 −' +
    r.loss +
    (a ? '<br>首漏　' + a.entry + ' · ' + a.name + '　余血 ' + a.hp + '　盾 ' + a.shield : '　全拦截') +
    '<br>伤害 ' +
    Math.round(r.damage) +
    ' · 破盾 ' +
    Math.round(r.shield) +
    ' · 眩晕 ' +
    r.stun.toFixed(1) +
    ' 秒' +
    (Object.keys(r.styles || {}).length
      ? '<br>出战武学　' +
        Object.entries(r.styles)
          .map(([name, lv]) => name + '·' + lv)
          .join('　')
      : '')
  );
}
function advice(r) {
  const a = r?.leaks.at(-1);
  if (!a) return '';
  const count = r.leaks.filter((x) => x.entry === a.entry && x.name === a.name).length;
  return (
    a.entry +
    ' · ' +
    a.name +
    ' 闯关 ' +
    count +
    ' 名。' +
    (a.k === 5
      ? a.shield
        ? '调丐帮破盾，华山设为首领优先。'
        : '把华山设为首领优先，出口补一名唐门。'
      : a.k === 4
        ? '主力改用辅助优先，先断治疗。'
        : a.k === 3
          ? '刺客免疫减速，在出口用少林眩晕。'
          : a.k === 2
            ? '把丐帮放在主力之前，先破甲。'
            : '把峨眉移到末弯，留绝学拦截。')
  );
}
function rememberBattle() {
  lastReport = g.report;
  $('debrief').hidden = !lastReport;
  $('debrief').open = false;
  if (lastReport) {
    $('debrief').querySelector('summary').textContent =
      '战报 · ' +
      lastReport.wave +
      ' 关　漏 ' +
      lastReport.leaks.length +
      (lastReport.interest !== undefined ? '　利息 +' + lastReport.interest : '');
    $('recap').innerHTML =
      reportText(lastReport) + (lastReport.leaks.length ? '<br>' + advice(lastReport) : '');
    contribution($('recap'), lastReport);
  }
}
function showAim(t) {
  const panel = $('aimPanel');
  panel.hidden = !panel.hidden;
  $('target').setAttribute('aria-expanded', String(!panel.hidden));
  if (!panel.hidden) panel.scrollIntoView({ block: 'nearest' });
}
function timeUntil(a) {
  return Math.max(0, a.at - (g.running ? g.elapsed : 0));
}
function tacticalInfo(ix) {
  const plan = endless() ? getWavePlan() : planFor(ix + 1),
    visible = !g.dead && !practice;
  $('eliteTip').hidden = !visible || !plan.elite;
  if (plan.elite) set('eliteTip', eliteTips[plan.elite]);
  scout(plan, ix + 1, visible);
  const box = $('leaders');
  const html = visible
    ? plan.leaders
        .map((u) => {
          const m = g.running && g.mobs.find((m) => m.name === u.name);
          const final = u.name === '黑旗盟主';
          const progress = m ? clamp((100 * m.hp) / m.max, 0, 100) : 0;
          const status = m
            ? m.windup > 0
              ? '解控 ' + m.windup.toFixed(1) + ' 秒'
              : Math.ceil(progress) + '%' + (m.shield > 0 ? ' · 盾 ' + Math.ceil(m.shield) : '')
            : g.running && g.spawned > u.i
              ? '已离场'
              : Math.ceil(timeUntil(u)) + ' 秒';
          const hint =
            m?.windup > 0
              ? '读条结束再控'
              : m && final && m.phase === 1
                ? '32% 将解控冲关'
                : m?.charged
                  ? '已疾行'
                  : bossTip(u.name);
          return (
            '<div class="leader"><b>' +
            u.name +
            '</b> ' +
            hint +
            '<strong>' +
            status +
            '</strong><div class="meter"><i style="width:' +
            progress.toFixed(1) +
            '%"></i>' +
            (final ? '<em></em><em></em>' : '') +
            '</div></div>'
          );
        })
        .join('')
    : '';
  if (box.dataset.value !== html) {
    box.dataset.value = html;
    box.innerHTML = html;
  }
  box.hidden = !html;
}
function planText(ix) {
  const p = planFor(ix + 1);
  return (
    (p.elite ? '<br>' + eliteTips[p.elite] : '') +
    p.leaders.map((u) => '<br>' + u.at.toFixed(1) + ' 秒　' + u.name + ' · ' + bossTip(u.name)).join('')
  );
}
function drawInsight() {
  if (!has(1) || spell) return;
  const t = moving || pick >= 0 ? mouse && ground(mouse.x, mouse.y) : selection;
  if (!t) return;
  const r = 0.7 * (reach(moving ? selection : pick >= 0 ? { k: pick, lv: 1 } : t) + extraReach());
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = '#ffdb83';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 64; i++) {
    let a = (i * Math.PI) / 32,
      p = project({ x: t.x + r * Math.cos(a), z: t.z + r * Math.sin(a) }, 0.13);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

let watchId = null,
  notified = new Set(),
  rankLock = 0;
const watched = () => g.towers.find((t) => t.id === watchId);
function watchTower(t) {
  watchId = t && t.lv < 9 ? t.id : null;
  if (watchId) trackRank(t);
  watchHUD();
}
function rankRequest(t, expected, e) {
  if (
    !t ||
    !g.towers.includes(t) ||
    paused ||
    practice ||
    g.pending ||
    g.scrollPending ||
    g.draft ||
    g.dead ||
    spell ||
    moving ||
    pick >= 0 ||
    t.lv !== expected ||
    e?.detail > 1 ||
    performance.now() < rankLock
  )
    return;
  if (t.lv >= maxLevel() || !Number.isFinite(g.gold) || g.gold < price(t.k, t.lv))
    return msg(t.lv >= maxLevel() ? levelText(t) : '银两不足');
  rankLock = performance.now() + 200;
  if (t.lv === 5) return choosePath(t);
  if (upgrade(t)) {
    if (selection === t) inspect(t);
    trackRank(watched());
    storeGame();
    watchHUD();
  }
}
function watchHUD() {
  const t = watched(),
    bar = $('watch');
  bar.hidden = !t || t.lv >= 9 || g.dead !== 0 || practice;
  if (!t || t.lv >= 9) {
    watchId = null;
    return;
  }
  const lv = t.lv,
    c = price(t.k, lv),
    locked = lv >= maxLevel(),
    ready = !locked && g.gold >= c,
    key = [progressId() + Number(!g.running && !endless()), t.id, lv].join('/');
  set('who', schools[t.k][0] + ' ' + lv + '→' + (lv + 1));
  set(
    'raise',
    locked
      ? '锁 · ' + levelText(t)
      : !ready
        ? '◇ 还差 ' + (c - g.gold) + ' 银'
        : lv === 5
          ? '◆ 选择武学'
          : '↑ 升阶 ' + c + ' 银'
  );
  $('raise').disabled = !ready;
  bar.classList.toggle('ready', ready);
  if (ready && !notified.has(key)) {
    notified.add(key);
    bar.animate([{ background: '#bb802b' }, { background: '#223436' }], 1600);
  }
  $('raise').onclick = (e) => {
    if (watched() === t) rankRequest(t, lv, e);
  };
  $('who').onclick = () => {
    if (watched() === t) inspect(t);
  };
}
$('unwatch').onclick = () => {
  watchTower(null);
  if (selection) inspect(selection);
};
$('more').onclick = (e) => e.target.parentNode.classList.toggle('expanded');
function retryRank() {
  const a = g.report.missed;
  return a && checkpoint && JSON.parse(checkpoint).towers.some((t) => t.id === a.id)
    ? [
        [
          '重试并关注' + schools[a.k][0],
          () => {
            watchId = a.id;
            restore();
          },
        ],
      ]
    : [];
}
function scout(plan, w, visible) {
  const box = $('scout');
  if (
    visible &&
    !g.running &&
    !endless() &&
    g.w >= 10 &&
    !g.guided &&
    !g.draft &&
    g.towers.length >= 8 &&
    g.towers.every((t) => t.lv < 6)
  ) {
    const list = g.towers
      .map((t) => ({ t, c: costs.slice(t.lv, 6).reduce((n, _, i) => n + price(t.k, t.lv + i), 0) }))
      .sort((a, b) => a.c - b.c || a.t.id - b.t.id)
      .slice(0, 2);
    box.hidden = false;
    const guidance =
      '先选一位主力升六阶，解锁分支后再补人。<br>' +
      list
        .map(
          ({ t, c }) =>
            '<button data-id="' +
            t.id +
            '">' +
            schools[t.k][0] +
            ' 缺 ' +
            Math.max(0, c - g.gold) +
            ' 银</button>'
        )
        .join('');
    if (box.innerHTML !== guidance) box.innerHTML = guidance;
    box.onclick = (e) => {
      const t = g.towers.find((t) => t.id === +e.target.dataset.id);
      if (t) {
        watchTower(t);
        g.guided = true;
        inspect(t);
      }
    };
    return;
  }
  box.hidden = !visible || g.running || !plan.leaders.length;
  if (box.hidden) return;
  let tip = {
    5: '首领路程长，弯道布华山增加覆盖',
    10: '双首领相隔 ' + Math.round(plan.leaders[1]?.at - plan.leaders[0].at) + ' 秒，留第二轮控制',
    15: '铁判半血重盾 · ' + (g.towers.some((t) => t.k === 4) ? '关注主力升阶' : '补丐帮破盾'),
    20: '风使疾行，雷使起盾 · 留千斤坠',
    25: '药尊半血群疗 · ' + (g.towers.some((t) => t.aim === 4) ? '集中火力' : '可选辅助优先'),
    30: '双护法 · 盟主起盾后将解控，留控',
  }[w];
  let action;
  if (w === 30) {
    const h = g.towers
      .filter((t) => t.k === 5 && t.branch === 'B')
      .sort((a, b) => b.lv - a.lv || a.id - b.id)[0];
    if (h && !g.towers.some((t) => t.k === 5 && t.branch === 'A')) {
      tip = '决战三首领 · 华山可改独孤九剑 ' + price(5) + ' 银';
      if (!canRespec(h)) tip += ' · 已重修';
      else if (g.gold < price(5)) tip += ' · 银两不足';
      else {
        tip += '<button>查看重修</button>';
        action = () => choosePath(h, 'respec');
      }
    }
  }
  if (w === 30 && !action) {
    const t = g.towers.find((t) => t.k === 3 && t.aim !== 3);
    if (t) {
      tip += ' <button>唐门可优先盯首领</button>';
      action = () => {
        inspect(t);
        showAim(t);
      };
    }
  }
  if (box.innerHTML !== tip) box.innerHTML = tip;
  box.onclick = (e) => {
    if (e.target.closest('button')) action?.();
  };
}

function contribution(box, r) {
  const area = document.createElement('div');
  box.append(area);
  let sort = 'total',
    all = false;
  function redraw() {
    const rows = Object.values(r.people),
      boss = rows.some((a) => a.boss);
    const labels = {
      total: '输出',
      ...(boss ? { boss: '首领' } : {}),
      trash: '杂兵',
      shield: '破盾',
      control: '控制',
    };
    function line(a) {
      return (
        '<button data-unit="' +
        a.id +
        '" ' +
        (g.dead || !g.towers.some((t) => t.id === a.id) ? 'disabled' : '') +
        '>' +
        (a.id ? schools[a.k][0] + ' #' + a.id : '主动绝学') +
        ' · ' +
        Math.round(a.total) +
        '<br>血 ' +
        Math.round(a.hp) +
        ' 盾 ' +
        Math.round(a.shield) +
        (boss ? ' 首领 ' + Math.round(a.boss) : '') +
        ' 杂兵 ' +
        Math.round(a.trash) +
        '<br>毒 ' +
        Math.round(a.poison) +
        ' 阵 ' +
        Math.round(a.field) +
        ' 控 ' +
        a.control.toFixed(2) +
        's</button>'
      );
    }
    area.className = 'ranks4';
    area.innerHTML =
      Object.entries(labels)
        .map(([k, n]) => '<button data-sort="' + k + '">' + (k === sort ? '↓' : '') + n + '</button>')
        .join('') +
      rows
        .filter((a) => a.id)
        .sort((a, b) => b[sort] - a[sort] || a.id - b.id)
        .slice(0, all ? Infinity : 3)
        .map(line)
        .join('') +
      rows
        .filter((a) => !a.id)
        .map(line)
        .join('') +
      '<button data-sort="all">' +
      (all ? '前三' : '展开全员') +
      '</button>';
  }
  area.onclick = (e) => {
    const b = e.target.closest('button')?.dataset;
    if (!b) return;
    if (b.unit) return inspect(g.towers.find((t) => t.id === +b.unit));
    if (b.sort === 'all') all = !all;
    else sort = b.sort;
    redraw();
  };
  redraw();
}
function appendResults() {
  const details = document.createElement('details');
  details.innerHTML = '<summary>查看弟子贡献</summary>';
  $('dialog').append(details);
  contribution(details, g.report);
}
