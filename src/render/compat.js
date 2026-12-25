// Orthographic projection shared by the baked terrain, units and mouse picking.
const safe = $('safeview'),
  paint = safe.getContext('2d'),
  fieldArt = new Image(),
  actorsArt = new Image();
function flatScale() {
  return (
    (portrait
      ? Math.min(innerWidth / 50, (innerHeight - 236) / 104)
      : Math.min(innerWidth / 112, innerHeight / 60)) * zoom
  );
}
function flatProject(p, y = 0) {
  let s = flatScale();
  if (portrait)
    return {
      x: innerWidth * 0.5 - (p.z - focus.z) * 0.8 * s,
      y: innerHeight * 0.455 + (p.x - focus.x - y * 0.6) * s,
    };
  return {
    x: innerWidth * 0.5 + (p.x - focus.x) * s,
    y: innerHeight * 0.47 + ((p.z - focus.z) * 0.8 - y * 0.6) * s,
  };
}
function flatGround(x, y) {
  let s = flatScale();
  if (portrait)
    return V((y - innerHeight * 0.455) / s + focus.x, 0, (innerWidth * 0.5 - x) / (0.8 * s) + focus.z);
  return V((x - innerWidth * 0.5) / s + focus.x, 0, (y - innerHeight * 0.47) / (0.8 * s) + focus.z);
}
function flatBounds() {
  let s = flatScale(),
    x = Math.max(0, 70 - (innerWidth * 0.5) / s);
  if (compact) {
    focus.x = clamp(focus.x, -44, 44);
    focus.z = clamp(focus.z, -21, 21);
    return;
  }
  focus.x = clamp(focus.x, -x, x);
  focus.z = clamp(
    focus.z,
    Math.min(0, -45 + (innerHeight * 0.47) / (s * 0.8)),
    Math.max(0, 45 - (innerHeight * 0.53) / (s * 0.8))
  );
}
function stamp(u, s, ghost = false) {
  const m = models.get(u),
    enemy = u.hp !== undefined;
  const size = 9.6 * s * (enemy ? foeSize(u.k) : heroSize(u.lv));
  const tile = enemy ? topRank * schools.length + foeIndex(u.k, u.name) : (u.lv - 1) * 6 + u.k;
  const row = enemy
    ? Math.floor((u.d * 2.45 * 8) / tau) % 8
    : m?.attack > 0
      ? Math.min(7, 1 + Math.floor((1 - m.attack / motionLength[u.k]) * 7))
      : 0;
  const p = flatProject(u, m?.root.position.y || 0);
  paint.save();
  paint.translate(p.x, p.y);
  if ((portrait ? -Math.cos(u.yaw) : Math.sin(u.yaw)) < 0) paint.scale(-1, 1);
  paint.fillStyle = '#15252966';
  paint.beginPath();
  paint.ellipse(0, 0, size * 0.2, size * 0.09, 0, 0, Math.PI * 2);
  paint.fill();
  if (ghost) paint.globalAlpha = 0.68;
  if (m?.hurt > 0) paint.rotate(-m.hurt);
  paint.drawImage(
    actorsArt,
    128 * (tile % 18),
    128 * (Math.floor(tile / 18) * 8 + row),
    128,
    128,
    -size / 2,
    -size * 0.64,
    size,
    size
  );
  paint.restore();
}
function paintFx(q, s) {
  if (!q.visible) return;
  let a = q.position,
    p = flatProject(a, a.y),
    r = q.scale.x * s;
  paint.strokeStyle = paint.fillStyle = q.material.color.getStyle();
  paint.globalAlpha = q.material.opacity;
  paint.lineWidth = 2;
  paint.beginPath();
  if (q === disc || q === radius || q.geometry === ringGeo) {
    paint.ellipse(p.x, p.y, r, r * 0.8, portrait ? Math.PI / 2 : 0, 0, tau);
    if (q === disc) paint.fill();
    else paint.stroke();
  } else if (q.geometry === glowGeo) {
    paint.arc(p.x, p.y, r, 0, tau);
    paint.fill();
  } else {
    let d = (q.scale.y > q.scale.z ? V(0, q.scale.y / 2, 0) : V(0, 0, q.scale.z / 2)).applyQuaternion(
      q.quaternion
    );
    let dx = (portrait ? -d.z * 0.8 : d.x) * s,
      dy = ((portrait ? d.x : d.z * 0.8) - d.y * 0.6) * s;
    paint.lineWidth = Math.max(1.5, r);
    paint.moveTo(p.x - dx, p.y - dy);
    paint.lineTo(p.x + dx, p.y + dy);
    paint.stroke();
  }
  paint.globalAlpha = 1;
}
function drawSafe() {
  if (![fieldArt, actorsArt].every((a) => a.complete && a.naturalWidth)) return false;
  if (safe.width !== innerWidth || safe.height !== innerHeight) {
    safe.width = innerWidth;
    safe.height = innerHeight;
  }
  let s = flatScale(),
    o = flatProject({ x: -70, z: -45 });
  paint.fillStyle = '#385858';
  paint.fillRect(0, 0, innerWidth, innerHeight);
  paint.save();
  paint.translate(o.x, o.y);
  if (portrait) paint.rotate(Math.PI / 2);
  paint.drawImage(fieldArt, 0, 0, 140 * s, 72 * s);
  paint.restore();
  if (!g.running) {
    paint.fillStyle = '#fff1b2cc';
    for (let i = 0; i < 22; i++) {
      let a = point((clock * 3.7 + (i * lengthRoad) / 22) % lengthRoad),
        p = flatProject(a);
      paint.save();
      paint.translate(p.x, p.y);
      paint.rotate(Math.atan2(0.8 * Math.cos(a.yaw), Math.sin(a.yaw)) + (portrait ? Math.PI / 2 : 0));
      paint.beginPath();
      paint.moveTo(s * 0.52, 0);
      paint.lineTo(-s * 0.4, -s * 0.35);
      paint.lineTo(-s * 0.4, s * 0.35);
      paint.fill();
      paint.restore();
    }
  }
  for (let q of [disc, radius, marker]) paintFx(q, s);
  for (let u of [...g.towers, ...g.mobs].sort((a, b) => (portrait ? a.x - b.x : a.z - b.z))) stamp(u, s);
  if (preview?.visible)
    stamp(
      { x: preview.position.x, z: preview.position.z, k: previewK, lv: preview.userData.rank, yaw: 0 },
      s,
      true
    );
  for (let e of effects) paintFx(e.q, s);
  return true;
}
function setMode(lite) {
  if (!lite) {
    try {
      if (renderer?.getContext().isContextLost() || (!renderer && !initGPU()))
        throw Error('WebGL unavailable');
      setupWorld();
    } catch (e) {
      console.warn(e);
      msg('实时 3D 暂不可用，已使用兼容模式');
      lite = true;
    }
  }
  flat = lite;
  if (flat) {
    if (!fieldArt.src) {
      fieldArt.onerror = actorsArt.onerror = () => {
        $('bootNote').textContent = '本地资源读取失败，请从桌面重新打开。';
      };
      fieldArt.src = files.field;
      actorsArt.src = files.sheet;
    }
    yaw = portrait ? Math.PI / 2 : 0;
    flatBounds();
  }
  safe.hidden = !flat;
  document.body.dataset.mode = $('mode').textContent = flat ? '兼容' : '3D';
  resize();
}
$('mode').onclick = () => setMode(!flat);
$('view').addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (!flat) {
    setMode(true);
    msg('显卡连接中断，已切换兼容模式，本局继续');
  }
});
function paintFrame() {
  if (!flat) {
    try {
      renderer.render(scene, camera);
    } catch (e) {
      console.warn(e);
      setMode(true);
    }
  }
  if (flat && !drawSafe()) return;
  if (!$('boot').hidden) $('boot').hidden = true;
  const title = '云渡守关 · 暮色枫林 · 三十关 · ' + (flat ? '兼容模式' : '实时 3D') + ' · 已就绪';
  if (document.title !== title) document.title = title;
}
