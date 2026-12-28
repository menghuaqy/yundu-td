function home() {
  zoom = 1;
  tilt = compact ? 1.24 : 0.99;
  yaw = portrait ? Math.PI / 2 : 0;
  focus.set(0, 0, 1);
  updateCam();
}
$('cancel').onclick = () => {
  clearChoice();
  hud();
};
function begin() {
  if (paused) return;
  if (!g.towers.length) return msg('请先在行军道旁招募弟子');
  start();
  hud();
}
function toggleSpell(slot = 0) {
  if (paused) return;
  const id = g.skills[slot],
    next = spell !== id;
  clearChoice();
  if (!g.w && !g.locked) return skillMenu();
  if (next && !canCast(id))
    return msg(
      '战斗中可用 · ' +
        (cooldownRemaining(id) > 0
          ? '冷却 ' + Math.ceil(cooldownRemaining(id)) + ' 秒'
          : techniquesActive[id][2] + ' 秒冷却')
    );
  spell = next ? id : false;
  hud();
}
$('home').onclick = () => {
  follow(false);
  home();
};
$('pause').onclick = pause;
$('start').onclick = begin;
$('spell').onclick = () => toggleSpell();
$('second').onclick = () => toggleSpell(1);
$('speed').onclick = () => {
  g.speed = g.speed === 4 ? 1 : g.speed * 2;
  hud();
};
$('auto').onclick = () => {
  g.auto = !g.auto;
  hud();
};
$('sound').onclick = () => {
  sndOn = !sndOn;
  updateMix(true);
  if (sndOn) sound('coin2');
  hud();
};
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => msg('可用 F11 进入全屏'));
};
const ray = new T.Raycaster(),
  plane = new T.Plane(V(0, 1, 0), 0);
function ground(x, y) {
  if (flat) return flatGround(x, y);
  ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
  return ray.ray.intersectPlane(plane, V());
}
function bounds() {
  follow(false);
  focus.x = clamp(focus.x, -44, 44);
  focus.z = clamp(focus.z, -21, 21);
  if (flat) flatBounds();
  updateCam();
}
function lookup(x, y) {
  let best,
    dist = 1e4;
  for (let t of g.towers) {
    let q = project(t, 2.06),
      d = Math.hypot(q.x - x, q.y - y);
    if (d < Math.max(21, (innerHeight / camRange) * zoom * 3.7) && d < dist) {
      best = t;
      dist = d;
    }
  }
  return best;
}
function clickAt(x, y, repeat) {
  if (paused) return;
  let p = ground(x, y);
  if (!p) return;
  if (spell) {
    if (Math.abs(p.x) > 54 || Math.abs(p.z) > 26) return msg('请选择战场内的落点');
    if (spell === 'shift' && !shifting) {
      shifting = lookup(x, y);
      if (!shifting) return msg('请点己方战斗弟子');
      hud();
      return;
    }
    if (!castSkill(spell, p, shifting)) return msg('无法施放，请重新选择位置');
    clearChoice();
    hud();
    return;
  }
  if (pick >= 0 || moving) {
    let reason = blocked(p, moving ? selection : null);
    if (reason) return msg(reason);
    if (moving) {
      if (!moveTower(selection, p)) return msg(g.gold < moveCost() ? '银两不足' : '请选择其他有效位置');
      inspect(selection);
      return;
    }
    let t = build(pick, p);
    if (!t) return msg('银两不足，还差 ' + (price(pick) - g.gold) + ' 银');
    $('toast').hidden = true;
    if (!repeat) clearChoice();
    hud();
    return;
  }
  let t = lookup(x, y);
  if (t) inspect(t);
  else {
    clearChoice();
    hud();
  }
}
canvas.oncontextmenu = (e) => e.preventDefault();
const fingers = new Map();
function pinch() {
  const [a, b] = fingers.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
}
canvas.onpointerdown = (e) => {
  if (paused) return;
  canvas.setPointerCapture(e.pointerId);
  mouse = { x: e.clientX, y: e.clientY };
  if (e.pointerType === 'touch') fingers.set(e.pointerId, mouse);
  drag = fingers.size > 1 ? null : { ...mouse, btn: e.button, moved: 0 };
};
canvas.onpointermove = (e) => {
  let x = e.clientX,
    y = e.clientY;
  mouse = { x, y };
  if (fingers.has(e.pointerId)) {
    const old = fingers.size === 2 ? pinch() : null;
    fingers.set(e.pointerId, mouse);
    if (old) {
      let next = pinch(),
        a = ground(old.x, old.y);
      zoom = clamp((zoom * next.d) / old.d, 0.84, 3.5);
      updateCam();
      let b = ground(next.x, next.y);
      if (a && b) focus.add(a.sub(b));
      bounds();
      mouse = null;
      return;
    }
  }
  if (drag) {
    let dx = x - drag.x,
      dy = y - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 4) {
      if (!flat && (drag.btn === 1 || e.altKey)) {
        yaw -= dx * 0.009;
        tilt = clamp(tilt + dy * 0.004, 0.61, 1.36);
      } else {
        let a = ground(drag.x, drag.y),
          b = ground(x, y);
        if (a && b) focus.add(a.sub(b));
      }
      bounds();
    }
    drag.x = x;
    drag.y = y;
  }
};
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId);
  if (drag && drag.moved < (e.pointerType === 'touch' ? 10 : 6)) {
    if (e.button === 0) clickAt(e.clientX, e.clientY, e.shiftKey);
    else if (e.button === 2) {
      clearChoice();
      hud();
    }
  }
  drag = null;
  if (e.pointerType === 'touch') mouse = null;
};
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  drag = null;
  mouse = null;
};
canvas.onpointerleave = () => {
  mouse = null;
};
canvas.onwheel = (e) => {
  e.preventDefault();
  let a = ground(e.clientX, e.clientY);
  zoom = clamp(zoom * Math.pow(1.14, -Math.sign(e.deltaY)), 0.84, 3.5);
  updateCam();
  let b = ground(e.clientX, e.clientY);
  if (a && b) focus.add(a.sub(b));
  bounds();
};
map.onpointerdown = (e) => {
  let a = map.getBoundingClientRect();
  focus.x = ((e.clientX - a.left) / a.width) * 110 - 55;
  focus.z = ((e.clientY - a.top) / a.height) * 60 - 30;
  zoom = Math.max(zoom, 1.65);
  bounds();
};
window.onkeydown = (e) => {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.target?.matches?.('input,textarea,select,[contenteditable]')
  )
    return;
  if (!paused && e.code === 'Escape' && (spell || moving || pick >= 0)) {
    clearChoice();
    hud();
    return;
  }
  if (modalKind === 'branch' && e.code === 'Escape') {
    $('cancelPath').click();
    return;
  }
  if (practice) {
    if (e.code === 'Escape') leaveDojo();
    else if (/^Digit[1-6]$/.test(e.code)) openDojo(Number(e.code[5]) - 1);
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault();
    pause();
    return;
  }
  if (paused || e.repeat) return;
  if (e.code === 'KeyG') {
    journey();
    return;
  }
  keys[e.code] = 1;
  if (/^Digit[1-6]$/.test(e.code)) choose(Number(e.code[5]) - 1);
  if (e.code === 'Space') {
    e.preventDefault();
    begin();
  }
  if (e.code === 'KeyW') toggleSpell(1);
  if (e.code === 'KeyQ') toggleSpell();
  if (e.code === 'KeyF') $('speed').click();
  if (e.code === 'KeyM') $('sound').click();
  if (e.code === 'KeyU' || e.code === 'KeyR') {
    const t = e.code === 'KeyU' ? selection : watched();
    rankRequest(t, t?.lv, e);
  }
  if (e.code === 'F3') {
    showFPS = !showFPS;
    e.preventDefault();
  }
  if (e.code === 'Home') $('home').click();
  if (e.code === 'KeyC') $('follow').click();
};
window.onkeyup = (e) => delete keys[e.code];
window.onblur = () => {
  keys = {};
  drag = null;
  fingers.clear();
};
document.onvisibilitychange = () => {
  if (document.hidden && g.running && !paused) pause();
};
function cursor() {
  let p = mouse && ground(mouse.x, mouse.y),
    k = moving ? selection.k : pick;
  canvas.style.cursor = drag
    ? 'grabbing'
    : spell || k >= 0
      ? 'crosshair'
      : mouse && lookup(mouse.x, mouse.y)
        ? 'pointer'
        : 'grab';
  if (k >= 0 && p) {
    let lv = moving ? selection.lv : 1;
    if (previewK !== k || preview.userData.rank !== lv) {
      resetPreview();
      preview = actor(k, false, lv);
      preview.userData.rank = lv;
      preview.scale.setScalar(heroSize(lv));
      previewK = k;
      scene.add(preview);
    }
    preview.visible = true;
    preview.position.copy(p);
    indicator(
      p,
      schools[k][3] + (moving ? (selection.lv - 1) * 0.65 : 0) + extraReach(),
      !blocked(p, moving ? selection : null) && g.gold >= (moving ? moveCost() : price(k))
    );
  } else {
    if (preview) preview.visible = false;
    if (spell && p)
      indicator(p, skillRadius(spell) || 2, spell !== 'shift' || !shifting || !blocked(p, shifting));
    else if (selection && !moving) indicator(selection, reach(selection) + extraReach(), true);
    else indicator(null);
  }
}
