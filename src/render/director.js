// Ease between overview, the front line and a short entrance shot for each boss.
let following = true,
  featured = null,
  showUntil = 0,
  slowFrames = 0,
  fastFrames = 0;
const seenBosses = new WeakSet();
function follow(on) {
  following = on;
  $('follow').setAttribute('aria-pressed', String(on));
  $('follow').title = on ? '关闭战斗跟拍 C' : '开启战斗跟拍 C';
}
follow(true);
$('follow').onclick = () => {
  follow(!following);
  msg(following ? '战斗跟拍已开启，拖动可接管镜头' : '镜头已固定');
};
function direct(dt) {
  if (!following || drag || fingers.size || selection || spell || moving || pick >= 0 || g.dead) return;
  const k = 1 - Math.exp(-dt * 2.25),
    battle = g.running && g.mobs.length;
  let x = 0,
    z = 1,
    angle = portrait ? Math.PI / 2 : 0,
    pitch = compact ? 1.24 : 0.99,
    scale = 1;
  if (battle) {
    for (const m of g.mobs)
      if (m.k === 5 && !seenBosses.has(m)) {
        seenBosses.add(m);
        featured = m;
        showUntil = clock + 2.45;
      }
    const boss = showUntil > clock && g.mobs.includes(featured);
    const lead = boss ? featured : g.mobs.reduce((a, b) => (b.d > a.d ? b : a));
    const aim = point(lead.d + (boss ? 3 : 6));
    x = aim.x;
    z = aim.z;
    let nearest = Infinity;
    for (const t of g.towers) {
      const d = range(aim, t);
      if (d < nearest && d < 17) {
        x = mix(aim.x, t.x, 0.34);
        z = mix(aim.z, t.z, 0.34);
        nearest = d;
      }
    }
    x = clamp(x, -39, 39);
    z = clamp(z, -15, 15);
    angle += portrait ? -0.17 : -0.21;
    pitch = portrait ? 1.04 : boss ? 0.73 : 0.85;
    scale = (portrait ? 2.45 : compact ? 1.83 : 1.96) * (boss ? 1.17 : 1);
  }
  focus.x = mix(focus.x, x, k);
  focus.z = mix(focus.z, z, k);
  yaw += Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw)) * k;
  tilt = mix(tilt, pitch, k);
  zoom = mix(zoom, scale, k);
}
function grade() {
  if (quality !== 'auto' || flat || paused || document.hidden) return;
  slowFrames = fps < 31 ? slowFrames + 1 : 0;
  fastFrames = fps > 54 ? fastFrames + 1 : 0;
  if ((slowFrames >= 2 && detail > 0) || (fastFrames >= 9 && detail < (compact ? 1 : 2))) {
    detail += slowFrames >= 2 ? -1 : 1;
    slowFrames = fastFrames = 0;
    resize();
  }
}
function qualityMenu() {
  const bar = document.createElement('label');
  bar.className = 'quality';
  bar.innerHTML =
    '实时 3D 画质　<select aria-label="画质"><option value="auto">自动调节</option><option value="high">高清</option><option value="medium">均衡</option><option value="low">流畅</option></select>';
  const select = bar.querySelector('select');
  select.value = quality;
  select.onchange = () => {
    quality = select.value;
    detail = 1;
    slowFrames = fastFrames = 0;
    try {
      localStorage.setItem('yd-quality', quality);
    } catch {}
    resize();
    paintFrame();
  };
  $('dialog').querySelector('p').after(bar);
}
