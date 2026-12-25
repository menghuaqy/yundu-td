if (flat) {
  $('error').hidden = false;
  return;
}
const sections = [...document.querySelectorAll('section')],
  role = $('role'),
  rank = $('rank'),
  canvas = $('view');
const names = [...schools.map((s) => s[0]), ...types.slice(0, 5), ...captains];
for (const [label, first, last] of [
  ['六派弟子', 0, 6],
  ['敌兵', 6, 11],
  ['首领', 11, names.length],
]) {
  const group = document.createElement('optgroup');
  group.label = label;
  for (let i = first; i < last; i++) group.append(new Option(names[i], i));
  role.append(group);
}
for (let i = 1; i <= 9; i++) rank.add(new Option(i + ' 阶', i));
role.value = 2;
rank.value = 1;
let k,
  enemy,
  angle = -0.21,
  drag = null,
  power = 1,
  time = 0,
  last = performance.now(),
  beat = 0;
const stands = sections.map((el, n) => {
  const stage = new T.Scene();
  stage.add(sun.clone(), sky.clone(), rim.clone());
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
  return { stage, lens, n, el };
});
function choose() {
  const id = +role.value;
  enemy = id >= 6;
  k = enemy ? Math.min(id - 6, 5) : id;
  rank.hidden = enemy;
  for (const st of stands) {
    look = st.n;
    if (st.model) st.stage.remove(st.model);
    st.model = actor(k, enemy, +rank.value, names[id]);
    st.stage.add(st.model);
    st.joints = rig(st.model);
    if (st.joints.visage.userData.look !== st.n || st.joints.visage.userData.castId !== id)
      throw Error('Wrong appearance');
  }
  $('view').dataset.model = names[id];
  beat = 0;
}
function advance(d) {
  role.selectedIndex = (role.selectedIndex + names.length + d) % names.length;
  choose();
}
$('prev').onclick = () => advance(-1);
$('next').onclick = () => advance(1);
role.onchange = rank.onchange = choose;
window.addEventListener('keydown', (e) => {
  if (e.target.tagName !== 'SELECT' && ['ArrowLeft', 'ArrowRight'].includes(e.key))
    advance(e.key === 'ArrowLeft' ? -1 : 1);
});
const on = (id) => $(id).getAttribute('aria-pressed') === 'true';
for (const id of ['body', 'move', 'spin'])
  $(id).onclick = () => {
    $(id).setAttribute('aria-pressed', !on(id));
    if (id === 'body') {
      power = 1;
      $(id).textContent = on(id) ? '面部' : '全身';
    }
  };
$('reset').onclick = () => {
  angle = 0;
  power = 1;
  $('spin').setAttribute('aria-pressed', 'false');
};
const buttons = [...$('single').children];
buttons.forEach(
  (b, i) =>
    (b.onclick = () => {
      sections.forEach((el, j) => el.classList.toggle('active', i === j));
      buttons.forEach((el, j) => el.setAttribute('aria-pressed', j === i));
    })
);
buttons[0].click();
canvas.onpointerdown = (e) => {
  drag = e.clientX;
  canvas.setPointerCapture(e.pointerId);
  $('spin').setAttribute('aria-pressed', 'false');
};
canvas.onpointermove = (e) => {
  if (drag !== null) {
    angle += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  }
};
canvas.onlostpointercapture = () => (drag = null);
canvas.onwheel = (e) => (power = clamp(power * Math.exp(-0.001 * e.deltaY), 0.68, 2.12));
renderer.autoClear = false;
renderer.setClearColor(0, 0);
renderer.setScissorTest(true);
function draw(now) {
  const dt = Math.min(0.066, (now - last) * 0.001);
  last = now;
  time += dt;
  if (on('spin')) angle += 0.547 * dt;
  if (on('move')) beat += dt;
  else beat = 0;
  const full = on('body');
  for (const st of stands) {
    const { model, joints, stage, lens, el, n } = st;
    const { x, width: w, height: h, bottom } = el.getBoundingClientRect();
    if (!w) continue;
    look = n;
    if (enemy) march(joints, k, beat * 5, time * 2.66);
    else pose(joints, k, Math.min(1, (beat % 2) / 1.04), time * 2.66);
    model.rotation.y = angle;
    const top = (full ? Math.max(2.808, (2.186 * h) / w) : Math.max(0.827, (0.755 * h) / w)) / power;
    lens.left = (-top * w) / h;
    lens.right = -lens.left;
    lens.top = top;
    lens.bottom = -top;
    const center = (full ? 2 : enemy ? (k === 1 ? 3.249 : 3.027) : 3.046) + top * 0.077;
    lens.position.set(0, center + (full ? 2.871 : 0.76), 19);
    lens.lookAt(0, center, 0);
    lens.updateProjectionMatrix();
    renderer.setViewport(x, innerHeight - bottom, w, h);
    renderer.setScissor(x, innerHeight - bottom, w, h);
    renderer.clear();
    renderer.render(stage, lens);
  }
  requestAnimationFrame(draw);
}
choose();
draw(last);
