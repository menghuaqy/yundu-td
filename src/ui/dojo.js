let practice = null;
function vista(i) {
  return '<img alt="" src="' + files['vista' + i] + '">';
}
function chooseDifficulty() {
  modalKind = 'difficulty';
  modal('选择难度', '三十关约 30 分钟　·　击杀得银　·　九阶传功', []);
  const box = $('dialog');
  box.classList.add('levels');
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
      resetBoard(fresh(i));
      sound('impactBell_heavy_000', 0.45);
      msg(d.label + ' · ' + d.name + '　击杀得银，过关不另发银两');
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
function openDojo(k, lv = practice?.lv || 3) {
  if (!practice) practice = { state: g, from: modalKind, origin: focus.clone(), view: [yaw, tilt, zoom] };
  resetPreview();
  mouse = null;
  practice.k = k;
  practice.lv = lv;
  practice.delay = 0.32;
  practice.t = 0;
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
  const s = schools[k];
  set('moveName', s[0] + ' · ' + s[1]);
  const badge = document.createElement('small');
  badge.textContent = '　' + lv + ' 阶 · ' + regalia[k][lv - 1];
  $('moveName').appendChild(badge);
  set('moveInfo', lv >= 6 ? breakthroughs[k][lv >= 9 ? 1 : 0] : lv >= 3 ? s[8] + '　' + s[9] : s[7]);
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
  else chooseDifficulty();
}
function dojoFrame(dt) {
  let d = practice;
  d.t += dt;
  d.delay -= dt;
  if (d.delay <= 0) {
    const tower = g.towers[0];
    tower.cool = 0;
    for (const m of g.mobs) m.hp = 310000;
    attack(tower);
    d.delay = Math.max(0.38, schools[d.k][5] * 1.12);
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
