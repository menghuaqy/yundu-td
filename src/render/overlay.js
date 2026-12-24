function project(p, y = 0) {
  if (flat) return flatProject(p, y);
  let v = V(p.x, y, p.z).project(camera);
  return { x: (v.x + 1) * innerWidth * 0.5, y: (1 - v.y) * innerHeight * 0.5 };
}
function drawMap() {
  mc.fillStyle = '#243044';
  mc.fillRect(0, 0, 420, 234);
  mc.save();
  mc.translate(210, 117);
  mc.scale(3.78, 3.78);
  mc.lineJoin = 'round';
  mc.beginPath();
  for (let i = -32; i < 33; i++) mc.lineTo(river(i), i);
  mc.strokeStyle = '#478baf';
  mc.lineWidth = 5;
  mc.stroke();
  mc.beginPath();
  for (let p of path) mc.lineTo(p.x, p.z);
  mc.strokeStyle = '#edaf5f';
  mc.lineWidth = 3;
  mc.stroke();
  for (let t of g.towers) {
    mc.fillStyle = '#efffff';
    mc.fillRect(t.x - 1.4, t.z - 1.4, 2.8, 2.8);
  }
  for (let m of g.mobs) {
    mc.fillStyle = '#ff3c14';
    mc.fillRect(m.x - 1, m.z - 1, 2, 2);
  }
  mc.beginPath();
  for (let [x, y] of [
    [0, 0],
    [innerWidth, 0],
    [innerWidth, innerHeight],
    [0, innerHeight],
  ]) {
    let a = ground(x, y);
    if (a) mc.lineTo(a.x, a.z);
  }
  mc.closePath();
  mc.lineWidth = 0.65;
  mc.strokeStyle = '#fff7bf';
  mc.stroke();
  mc.restore();
}
function tag(p, s, color) {
  ctx.font = 'bold 13px Microsoft YaHei';
  let w = ctx.measureText(s).width + 20;
  ctx.fillStyle = '#0e2529dc';
  ctx.beginPath();
  ctx.roundRect(p.x - w * 0.5, p.y - 11, w, 24, 5);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(s, p.x, p.y + 6);
}
function drawOverlay(dt) {
  if (labels.width !== innerWidth || labels.height !== innerHeight) {
    labels.width = innerWidth;
    labels.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.textAlign = 'center';
  drawArts(dt);
  if (!g.running && !g.w) {
    tag(project({ x: -43, z: -14 }, 3.6), '来敌  ›', '#ffb892');
    tag(project({ x: 43, z: 14 }, 4.4), '云渡关', '#ffdc8e');
  }
  for (let m of g.mobs) {
    let p = project(m, m.k === 5 ? 6.9 : 4.05),
      w = (m.k === 5 ? 55 : compact ? 17 : 28) * Math.min(1.45, Math.sqrt(zoom));
    ctx.fillStyle = '#191919e3';
    ctx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, 6);
    ctx.fillStyle = m.ice > 0 ? '#6ddaff' : m.armor > 0 ? '#ffc85b' : '#ff6442';
    ctx.fillRect(p.x - w / 2, p.y, (w * m.hp) / m.max, 4);
    if (m.shield > 0) {
      ctx.fillStyle = '#90f2ff';
      ctx.fillRect(
        p.x - w / 2,
        p.y - 4,
        w * Math.min(1, m.shield / (m.max * (m.k === 2 ? rule().shield : 0.3))),
        2
      );
    }
    if (m.k === 5)
      tag(
        { x: clamp(p.x, 57, innerWidth - 57), y: p.y - 18 },
        m.name + ' ' + Math.ceil((m.hp / m.max) * 100) + '%',
        '#ffbd79'
      );
  }
  for (let t of g.towers) {
    let p = project(t, 5.84 + (t.lv - 1) * 0.19 + (t.lv >= 5 ? 1.7 : 0));
    if (zoom >= 2.86 || t === selection) tag(p, schools[t.k][0] + ' · ' + t.lv, schools[t.k][6]);
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    let a = texts[i];
    a.t += dt;
    const lifetime = a.silver ? 0.91 : 0.67;
    if (a.t > lifetime) {
      texts.splice(i, 1);
      continue;
    }
    let p = project(a, a.h + a.t * 3.4);
    if (a.silver) p.x += compact ? 13 : 24;
    ctx.globalAlpha = Math.min(1, (lifetime - a.t) * 3.4);
    ctx.font = 'bold ' + (compact ? (a.big ? 14 : 11) : a.big ? 20 : 14) + 'px Microsoft YaHei';
    ctx.strokeStyle = '#251b13d9';
    ctx.lineWidth = 3;
    ctx.strokeText(a.str, p.x, p.y);
    ctx.fillStyle = a.c;
    ctx.fillText(a.str, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  if (showFPS) tag({ x: 77, y: innerHeight - 185 }, fps + ' FPS', '#fcdf9f');
  if (mouse && (pick >= 0 || moving)) {
    let p = ground(mouse.x, mouse.y),
      reason = blocked(p, moving ? selection : null);
    if (reason) tag({ x: mouse.x, y: mouse.y - 31 }, reason, '#ffb38c');
  }
}
