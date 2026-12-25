let shifting = null;
function skillMenu(first = false) {
  if (g.locked || g.w) return;
  let ids = [];
  function repaint() {
    modalKind = 'skills';
    modal('携带两门绝学', '依次点选 Q、W · 首次开战后锁定。<br>地面招式可放空，技能冷却只在战斗中推进。', []);
    const box = $('dialog');
    box.classList.add('loadout');
    box.insertAdjacentHTML(
      'beforeend',
      '<div class="skillGrid">' +
        Object.entries(techniquesActive)
          .map(
            ([id, [name, icon, cd, r, desc]]) =>
              '<button data-skill="' +
              id +
              '" aria-pressed="' +
              ids.includes(id) +
              '"><b>' +
              ('QW'[ids.indexOf(id)] || icon) +
              ' · ' +
              name +
              '</b><strong>' +
              (r ? r + ' 米　' : '') +
              cd +
              ' 秒</strong><span>' +
              desc +
              '</span></button>'
          )
          .join('') +
        '</div><button id="defaultSkills">落星诀 ＋ 千斤坠</button><button id="acceptSkills" class="cta">确认携带</button><button id="backSkills">返回</button>'
    );
    function done(list) {
      if (equip(list)) {
        resume();
        msg('首波前可点技能更换');
      }
    }
    for (const b of box.querySelectorAll('[data-skill]'))
      b.onclick = () => {
        const id = b.dataset.skill;
        if (ids.includes(id)) ids = ids.filter((x) => x !== id);
        else if (ids.length < 2) ids.push(id);
        else ids[1] = id;
        repaint();
      };
    $('acceptSkills').disabled = ids.length !== 2;
    $('acceptSkills').onclick = () => done(ids);
    $('defaultSkills').onclick = () => done(['star', 'anchor']);
    $('backSkills').onclick = () => (first ? chooseDifficulty() : resume());
  }
  repaint();
}
function skillHud() {
  for (const [i, key] of ['spell', 'second'].entries()) {
    const el = $(key),
      id = g.skills[i],
      [name, icon, cd, r, desc] = techniquesActive[id],
      left = Math.ceil(cooldownRemaining(id));
    if (el.dataset.skill !== id) {
      el.dataset.skill = id;
      el.title = name + ' · ' + desc;
      el.querySelector('span').textContent = name;
    }
    const b = el.querySelector('b'),
      small = el.querySelector('small'),
      text = left ? left + 's' : icon;
    if (b.textContent !== text) b.textContent = text;
    const note = !g.locked ? '更换绝学' : r ? skillRadius(id) + ' 米' : '瞬移';
    if (small.textContent !== note) small.textContent = note;
    el.classList.toggle('on', spell === id);
    el.classList.toggle('resting', !!left);
  }
}
function aimText() {
  return spell === 'shift'
    ? shifting
      ? '神行诀 · 点空地瞬移'
      : '神行诀 · 先点一名弟子'
    : techniquesActive[spell][0] + ' · 点地面施放，空放也计冷却';
}
function drawDrum() {
  if (!g.drum) return;
  ctx.save();

  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    let a = (i * Math.PI) / 32,
      p = project({ x: g.drum.x + 10 * Math.cos(a), z: g.drum.z + 10 * Math.sin(a) }, 0.2);
    ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = '#ffbc67';
  ctx.fillStyle = '#ff844522';
  ctx.stroke();
  ctx.fill();
  tag(project(g.drum, 1), '鼓 ' + Math.ceil((g.drum.end - frame()) / 60), '#ffcb7c');
  ctx.restore();
}
