function strikeValue(t) {
  return Math.round(damage(t) * (pathStats(t)?.ratio || 1));
}
function pathCards(t, kind) {
  const lv = kind === 'upgrade' ? 6 : t.lv;
  return ['A', 'B']
    .map((b) => {
      const u = { ...t, branch: b, lv, seal: 0, streak: 0 },
        stages = pathsBySchool[t.k][b];
      const current = b === t.branch;
      return (
        '<button class="pathCard" data-path="' +
        b +
        '" ' +
        (current ? 'disabled' : '') +
        '><b>' +
        stages[0].name +
        '</b><span>' +
        roleNote(stages[0].name) +
        '</span><strong>' +
        strikeValue(u) +
        ' 伤 · ' +
        attackInterval(t.k, u).toFixed(2) +
        ' 秒 · ' +
        (reach(u) + extraReach()).toFixed(1) +
        ' 米</strong>' +
        stages
          .map((s, i) => '<span><em>' + ['六阶', '八阶', '九阶 · 宗师'][i] + '</em> ' + s.note + '</span>')
          .join('') +
        '<i>' +
        (current
          ? '当前武学'
          : (kind === 'legacy' && recommended[t.k] === b ? '推荐 · ' : '') + '选择' + stages[0].name) +
        '</i></button>'
      );
    })
    .join('');
}
function choosePath(t, kind = 'upgrade', commit) {
  const legacy = kind === 'legacy',
    change = kind === 'respec',
    old = t.lv,
    cost = legacy ? 0 : price(t.k, change ? 0 : old);
  if (!legacy && (paused || g.gold < cost || (change ? !canRespec(t) : old !== 5 || maxLevel() < 6))) return;
  const back = () => {
    rankLock = 0;
    resume();
    if (g.towers.includes(t)) inspect(t);
  };
  modalKind = legacy ? 'inherit' : 'branch';
  modal(
    schools[t.k][0] + ' · ' + (legacy ? '旧阵传承' : change ? '重修武学' : '六阶择武'),
    old +
      ' 阶 · ' +
      pathName(t) +
      '　' +
      strikeValue(t) +
      ' 伤 · ' +
      attackInterval(t.k, t).toFixed(2) +
      ' 秒 · ' +
      (reach(t) + extraReach()).toFixed(1) +
      ' 米<br>常击不含持续毒、追击和条件暴击<br>' +
      (legacy
        ? '旧档免费选支 · 全部选完后统一保存'
        : change
          ? '' +
            (t.k === 5 && t.branch === 'B'
              ? '对首领 1.35 → 2.05 倍，失去击杀返还间隔，杂兵双伤线 45% → 25%。'
              : '') +
            '本关间限一次 · 扣 ' +
            cost +
            ' 银，手续费不计入撤回'
          : '本次 ' +
            cost +
            ' 银 · 从当前升至九阶共 ' +
            costs.slice(old).reduce((n, _, i) => n + price(t.k, old + i), 0) +
            ' 银 · 七阶提升基础属性'),
    []
  );
  const box = $('dialog');
  box.classList.add('paths');
  box.insertAdjacentHTML(
    'beforeend',
    '<div class="pathGrid">' +
      pathCards(t, kind) +
      '</div>' +
      (legacy
        ? '<button id="recommend">其余全部采用推荐</button>'
        : '<button id="cancelPath">取消　×</button>')
  );
  if (legacy) $('recommend').onclick = () => commit(null);
  else $('cancelPath').onclick = back;
  for (const btn of box.querySelectorAll('[data-path]'))
    btn.onclick = (event) => {
      if (event.detail > 1) return;
      if (!btn.isConnected || !paused || (!legacy && modalKind !== 'branch')) return;
      const b = btn.dataset.path;
      if (legacy) return commit(b);
      if (t.lv !== old || !(change ? respec(t, b) : upgrade(t, b))) {
        back();
        msg('条件已变化，未扣银两');
        return;
      }
      trackRank(watched());
      storeGame();
      back();
      msg(pathName(t) + ' · ' + t.lv + ' 阶');
    };
}
function migratePaths() {
  const list = g.towers.filter((t) => t.lv >= 6 && !t.branch),
    choices = {};
  function next(i) {
    const t = list[i];
    choosePath(t, 'legacy', (b) => {
      if (b) {
        choices[t.id] = b;
        if (i + 1 < list.length) return next(i + 1);
      } else for (const u of list) choices[u.id] ??= recommended[u.k];
      if (finishMigration(choices)) {
        storeGame();
        resume();
        msg('武学传承完成，布阵已保存');
      }
    });
    $('dialog').querySelector('.sub').textContent =
      '弟子 ' + (i + 1) + ' / ' + list.length + '　坐标 ' + t.x.toFixed(1) + '，' + t.z.toFixed(1);
  }
  next(0);
}

function roleNote(n) {
  return (
    {
      暴雨梨花: '连射暴击 · 持续直击',
      夺命毒针: '叠毒穿甲 · 传毒',
      独孤九剑: '持续锁定首领',
      夺命连环剑: '斩杀杂兵 · 击杀返还间隔',
    }[n] || ''
  );
}
