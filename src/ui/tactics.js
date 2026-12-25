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
  const a = r.leaks[0];
  return (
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
            m && final && m.phase === 1 ? '32% 将解控冲关' : m?.charged ? '已疾行' : bossTip(u.name);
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
