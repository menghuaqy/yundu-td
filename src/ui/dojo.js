let practice = null;
function vista(i) {
  return '<img alt="" src="' + files['vista' + i] + '">';
}
function chooseDifficulty() {
  modalKind = 'difficulty';
  modal('选择难度', '暮色枫林 · 三十关约 30 分钟　｜　六派守关', []);
  const box = $('dialog');
  box.classList.add('levels');
  modeTabs();
  const list = document.createElement('div');
  list.className = 'levelList';
  difficulties.forEach((d, i) => {
    const el = document.createElement('button');
    el.className = 'level';
    el.dataset.level = i;
    el.innerHTML =
      vista(i) +
      '<span><em>' +
      d.label +
      '</em><strong>' +
      d.name +
      '</strong><small>' +
      d.gold +
      ' 银　·　' +
      d.life +
      ' 耐久</small><small>' +
      ['缓行弱敌，留足布阵时间', '标准兵力与出兵间隔', '强盾快攻，首领更耐打'][i] +
      '</small></span>';
    el.onclick = () => {
      const drawKey = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
      resetBoard(fresh(i, drawKey));
      skillMenu(true);
      sound('impactBell_heavy_000', 0.45);
      msg(d.label + ' · ' + d.name + '　击杀得银，守关后结余生息');
    };
    list.appendChild(el);
  });
  box.appendChild(list);
  const demo = document.createElement('button');
  demo.id = 'demo';
  demo.textContent = '六派演武　·　试看招式';
  demo.onclick = () => openDojo(0);
  box.appendChild(demo);
}
function openDojo(k, lv = practice?.lv || 3, branch = practice?.branch || 'A') {
  if (!practice)
    practice = {
      state: g,
      from: modalKind,
      origin: focus.clone(),
      view: [yaw, tilt, zoom],
    };
  resetPreview();
  mouse = null;
  practice.branch = branch;
  practice.k = k;
  practice.lv = lv;
  practice.delay = 0.32;
  practice.t = practice.frames = 0;
  g = fresh();
  g.running = true;
  g.w = 1;
  arts.length = texts.length = 0;
  updateFx(2);
  indicator(null);
  paused = true;
  modalKind = 'dojo';
  $('overlay').hidden = true;
  $('dojo').hidden = false;
  document.body.classList.add('training');
  const t = {
    id: 1,
    x: -36,
    z: -19,
    k,
    lv,
    branch: lv >= 6 ? branch : null,
    cycle: lv >= 6 ? 119 : 0,
    streak: 2,
    lockOn: 2,
    aim: 0,
    count: k === 3 ? (lv >= 3 ? 2 : 4) : 1,
    yaw: Math.atan2(6, 5),
    total: 0,
    cool: 0,
  };
  g.towers.push(t);
  for (let i = 0; i < (k === 1 ? 7 : 5); i++)
    g.mobs.push({
      id: i + 2,
      k: [2, 0, 3, 1, 4, 0, 2][i],
      x: -30 - (i % 5) * 2.24,
      z: -14 + (i % 2) * 0.78 + (i >= 5 ? 3 : 0),
      yaw: 1.04,
      d: 41 - i * 2.24,
      hp: 310000,
      max: 1e6,
      slow: 0,
      armor: 0,
      ice: 0,
      mark: 0,
      stun: 0,
      shield: 0,
      phase: 0,
    });
  const main = g.mobs[0];
  if (t.branch) {
    if (k === 5 && branch === 'A') main.k = 5;
    if (k === 2 && branch === 'B') main.k = 4;
    if (k === 2 && branch === 'A') main.frostHits = { 1: [0, 0] };
  }
  const s = schools[k];
  set('moveName', s[0] + ' · ' + (lv >= 6 ? pathName(t) : s[1]));
  const badge = document.createElement('small');
  badge.textContent = '　' + lv + ' 阶 · ' + regalia[k][lv - 1];
  $('moveName').appendChild(badge);
  set(
    'moveInfo',
    (lv >= 6 ? pathStats(t).note : lv >= 3 ? s[8] + '　' + s[9] : s[7]) +
      (practice && g.towers.some((a) => a.lv === 9) ? ' · 掌门传功 35/25/10%' : '')
  );
  $('styles').hidden = lv < 6;
  $('styles').innerHTML =
    lv < 6
      ? ''
      : ['A', 'B']
          .map(
            (b) =>
              '<button aria-pressed="' + (branch === b) + '">' + pathsBySchool[k][b][0].name + '</button>'
          )
          .join('');
  Array.from($('styles').children).forEach((el, i) => (el.onclick = () => openDojo(k, lv, 'AB'[i])));
  Array.from($('ranks').children).forEach((el, i) => el.setAttribute('aria-pressed', String(i === lv - 1)));
  $('moveName').style.color = s[6];
  Array.from($('schoolList').children).forEach((el, i) => el.setAttribute('aria-pressed', String(i === k)));
  if (!flat) animateLand(0);
  updateUnits(0, 0);
}
function leaveDojo() {
  const { state, origin, view, from } = practice;
  practice = null;
  g = state;
  arts.length = texts.length = 0;
  updateFx(2);
  updateUnits(0, clock);
  [yaw, tilt, zoom] = view;
  focus.copy(origin);
  updateCam();
  $('dojo').hidden = true;
  document.body.classList.remove('training');
  if (!flat) animateLand(clock);
  kick = 0;
  hud();
  drawOverlay(0);
  drawMap();
  paintFrame();
  if (from === 'pause') showPause();
  else {
    chooseDifficulty();
  }
}
function dojoFrame(dt) {
  let d = practice;
  d.t += dt;
  d.frames = (d.frames || 0) + dt * 60;
  while (d.frames >= 1) {
    advanceStatus();
    d.frames--;
  }
  d.delay -= dt;
  if (d.delay <= 0) {
    const tower = g.towers[0];
    tower.cool = 0;
    for (const m of g.mobs) m.hp = 310000;
    const m = g.mobs[0];
    if (tower.branch === 'B') {
      if (d.k === 4) m.shield = 50;
      if (d.k === 5 || (d.k === 3 && m.toxins?.length)) m.hp = 1;
    }
    attack(tower);
    if (tower.branch) {
      const status = m.toxins?.length
        ? '中毒'
        : m.thaw?.length
          ? '冻结'
          : m.antiHeal
            ? '抑疗 ' + Math.round(100 * m.antiHeal) + '%'
            : m.armor > 0
              ? '破甲'
              : m.stun > 0
                ? '震慑'
                : '';
      set(
        'moveInfo',
        pathStats(tower).note +
          (status ? '　·　' + status : '') +
          (practice && g.towers.some((a) => a.lv === 9) ? ' · 掌门传功 35/25/10%' : '')
      );
    }
    for (const u of g.mobs)
      if (u.hp <= 0) {
        u.hp = 310000;
        u.toxins = [];
      }
    d.delay = Math.max(0.21, attackInterval(d.k, tower));
  }

  focus.set(portrait ? -35.4 : -34, 0, portrait ? (d.lv >= 5 ? -16.94 : -16.44) : flat ? -17.8 : -19.3);
  tilt = portrait ? 0.84 : 0.7;
  yaw = portrait ? Math.PI / 2 : -0.24;
  zoom = flat
    ? ((portrait ? Math.min(innerHeight / 28, innerWidth / 13) : innerHeight / 19) * zoom) / flatScale()
    : camRange / (portrait ? Math.max(47, 21 / wide) : wide > 1.5 ? 28 : 31);
  if (d.lv >= 5) zoom *= portrait ? 0.86 : 0.88;
  if (!portrait && innerHeight < 610) zoom *= 0.88;
  if (!flat) animateLand(d.t);
  updateCam();
  updateUnits(dt, d.t);
  updateFx(dt);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (labels.width !== innerWidth || labels.height !== innerHeight) {
    labels.width = innerWidth;
    labels.height = innerHeight;
  }
  drawArts(dt);
  drawStyles();
  paintFrame();
}
schools.forEach((s, k) => {
  const b = document.createElement('button');
  b.style.setProperty('--tone', s[6]);
  b.textContent = s[0];
  b.onclick = () => openDojo(k);
  $('schoolList').appendChild(b);
});
for (let lv = 1; lv <= topRank; lv++) {
  const b = document.createElement('button');
  b.textContent = lv + '阶';
  b.onclick = () => openDojo(practice.k, lv);
  $('ranks').appendChild(b);
}
$('backFromDojo').onclick = leaveDojo;
