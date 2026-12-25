// Use the same projection for trails in the real-time and baked battlefields.
const arts = [],
  artColors = ['#ffaf25', '#42dfff', '#ff87db', '#38ffaf', '#ff5521', '#b280ff'];
function artStrike(k, from, to, accent, level, hop = 0, secondary = false) {
  // Thin only the visual trails. The combat simulation still resolves every hit.
  const limit = practice ? 32 : compact ? 9 : 16;
  if (!practice && arts.some((f) => f.b === to && f.k === k && f.t < 0.095)) return;

  const branch = level >= 6 && validBranch(from.branch) ? from.branch : null;
  const signature = !!branch && !secondary && canFlourish(from);
  if (signature && !flat) transportArt(from, to, branch, level);
  if (arts.length >= limit) {
    const idx = arts.findIndex((f) => !f.signature);
    if (idx < 0) return;
    arts.splice(idx, 1);
  }
  arts.push({
    k,
    a: from,
    b: to,
    accent,
    level,
    branch,
    signature,
    hop,
    t: -hop * 0.037,
    d: signature ? (practice ? 0.88 : 0.74) : [0.5, 0.37, 0.7, 0.26, 0.63, 0.52][k],
  });
}
function drawArts(dt) {
  if (!arts.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = arts.length - 1; i >= 0; i--) {
    let fx = arts[i];
    fx.t += dt * (practice ? 1 : 1.28);
    if (fx.t >= fx.d) {
      arts.splice(i, 1);
      continue;
    }
    if (fx.t < 0) continue;
    let { k, a, b, accent, hop } = fx,
      t = fx.t / fx.d;
    let p = project(a, hop ? 1.8 : 3.06),
      q = project(b, 1.8);
    if (!flat && !hop && models.has(a)) {
      const hand = models.get(a).hand,
        tip = hand.localToWorld(V(0.18, -0.39, k === 3 ? 1.8 : k === 5 ? 1.33 : 0.86));
      p = project(tip, tip.y);
    }
    if (
      Math.max(p.x, q.x) < -150 ||
      Math.min(p.x, q.x) > innerWidth + 150 ||
      Math.max(p.y, q.y) < -150 ||
      Math.min(p.y, q.y) > innerHeight + 150
    )
      continue;
    let size = flat ? flatScale() : (innerHeight * 1.58 * zoom) / camRange;
    let s = clamp(size, compact ? 5.5 : 8, 42),
      c = fx.branch ? schoolInk[k][+(fx.branch === 'B')] : artColors[k],
      alpha =
        (practice
          ? 0.97
          : fx.signature
            ? arts.length > 7
              ? 0.71
              : 0.87
            : (hop ? 0.23 : 0.44) * (arts.length > 7 ? 0.63 : 1)) *
        Math.min(1, (1 - t) * (fx.signature ? 2.75 : 1.6));
    const line = (pts, width, color, opacity = 1, fill = false) => {
      ctx.globalAlpha = alpha * opacity;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let j = 2; j < pts.length; j += 2) ctx.lineTo(pts[j], pts[j + 1]);
      if (fill) {
        ctx.fillStyle = color;
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.lineWidth = width * (practice ? 1 : 0.76);
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    };
    function edge(pts, w = 1, hue = c) {
      line(pts, w * 4.3, hue, 0.22);
      line(pts, w * 1.9, hue, 0.95);
      line(pts, w * 0.79, '#fffcec');
    }
    function arc(r, lo = 0, hi = tau, width = 0.12, thin = 0.77, spin = 0) {
      let pts = [];
      for (let j = 0; j <= 28; j++) {
        let z = lo + ((hi - lo) * j) / 28;
        pts.push(Math.cos(z + spin) * r, Math.sin(z + spin) * r * thin);
      }
      edge(pts, width);
    }
    function blade(x, y, rot, len, w, colour = c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      line([-len, 0, -len * 0.4, -w, 0, 0, -len * 0.4, w], 0, colour, 0.8, true);
      line([-len, 0, 0, 0], w * 0.74, '#fffef7');
      line([-len * 0.74, -w * 1.8, -len * 0.74, w * 1.8], w * 0.62, '#fff2ac');
      ctx.restore();
    }
    function sparks(n, r) {
      for (let j = 0; j < (practice ? n : Math.ceil(n / 3)); j++) {
        let z = j * 2.4,
          dist = r * (0.45 + (0.55 * (j % 4)) / 3),
          x = Math.cos(z) * dist,
          y = Math.sin(z) * dist;
        line([x * 0.77, y * 0.77, x, y], 0.12, j % 2 ? c : '#fff7c8', 0.95);
      }
    }
    const dx = (q.x - p.x) / s,
      dy = (q.y - p.y) / s,
      len = Math.hypot(dx, dy),
      rot = Math.atan2(dy, dx);
    const fly = Math.min(1, t * (k === 4 ? 2.45 : k === 2 ? 3.25 : 2.95));
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.scale(s, s);

    if (fx.branch) {
      evolvedArt(fx, rot, len, line, edge, blade, arc, alpha);
      ctx.restore();
      continue;
    }
    if (fx.level < 3 && !hop) {
      ctx.rotate(rot);
      const tip = -len * (1 - fly);
      line([Math.max(-len, tip - 2.25), 0, tip, 0], fx.level === 1 ? 0.13 : 0.19, c);
      if (k === 1 || k === 3 || k === 5) blade(tip, 0, 0, k === 3 ? 0.88 : 1.51, 0.13);
      else shimmer('star_06', c, tip, 0, 1.84, 1.84, t, alpha);
      if (fly === 1) {
        sparks(5, 0.62 + t * 2.1);
        shimmer('star_06', c, 0, 0, 1.9, 1.9, 0, alpha * 0.9);
      }
      if (fx.level === 2 && fly === 1) arc(t * 1.5, 0, tau, 0.065);
      ctx.restore();
      continue;
    }
    if (fx.level >= 4) {
      const power = (fx.level === 5 ? 6 : 4) * Math.sin(t * Math.PI);
      shimmer(fx.level === 5 ? 'twirl_03' : 'star_06', c, 0, 0, power, power, t * 5, 0.81 * alpha);
    }
    // Local x runs from the attacking hand towards the struck enemy.
    ctx.save();
    ctx.rotate(rot);
    let x = -len * (1 - fly);
    if (k === 0) {
      edge([-len, 0.2, -len * 0.55, -Math.sin(t * Math.PI) * 0.75, x, 0], 0.21);
    } else if (k === 1) {
      const bend = (hop % 2 ? -1 : 1) * (0.75 + Math.min(len, 10) * 0.085);
      let path = [];
      for (let j = 0; j <= 12; j++) {
        let u = (j / 12) * fly;
        path.push(len * (u - 1), Math.sin(u * Math.PI) * bend);
      }
      edge(path, hop ? 0.095 : 0.145);
      blade(
        x,
        Math.sin(fly * Math.PI) * bend,
        Math.atan2(Math.cos(fly * Math.PI) * bend * Math.PI, len),
        hop ? 1.8 : 2.5,
        0.21
      );
      if (fly >= 1) sparks(5, 1 + t);
    } else if (k === 2) {
      for (let j of [-1, 1]) {
        let pts = [];
        for (let l = 0; l <= 12; l++) {
          let u = (fly * l) / 12;
          pts.push(len * (u - 1), j * Math.sin(Math.PI * u) * 0.56);
        }
        edge(pts, 0.094, j === 1 ? c : '#97edff');
      }
    } else if (k === 3) {
      for (let j of accent ? [-1, 0, 1] : [0]) {
        let r = j * 0.97 * (1 - fly);
        edge([Math.max(-len, x - 3), r + j * 0.43, x, r], 0.087);
        line([x, r, x - 0.67, r - 0.22, x - 0.47, r, x - 0.67, r + 0.22], 0, '#dcffba', 1, true);
      }
      if (fly === 1) {
        sparks(accent ? 10 : 4, (accent ? 3 : 1.7) * t);
        if (accent) arc(1.3 * t, 0, tau, 0.1, 1);
      }
    } else if (k === 4) {
      // A serpentine trail with dorsal fins and two swept horns.
      let pts = [];
      for (let j = 0; j <= 20; j++) {
        let a = j / 20,
          u = fly * a,
          w = Math.sin(a * tau * 1.28 - t * 6) * Math.sin(a * Math.PI) * 0.91;
        let tx = len * (u - 1);
        pts.push(tx, w);
        if (j % 3 === 0) line([tx, w, tx - 0.54, w - 0.73 * a, tx + 0.33, w], 0, '#ffbc33', 0.85, true);
      }
      edge(pts, 0.36);
      line(pts, 0.21, '#ffce4f');
      line(
        [
          x - 1.13,
          0,
          x - 0.71,
          -0.52,
          x + 0.16,
          -0.4,
          x + 0.46,
          -0.31,
          x + 0.57,
          -0.04,
          x + 0.08,
          0.24,
          x + 0.58,
          0.31,
          x + 0.2,
          0.49,
          x - 0.65,
          0.41,
        ],
        0,
        '#ff8529',
        1,
        true
      );
      line(
        [x - 0.86, -0.14, x - 0.16, -0.55, x + 0.49, -0.32, x + 0.68, -0.065, x + 0.31, 0],
        0.095,
        '#ffeb89'
      );
      line([x - 0.72, -0.32, x - 1.42, -1.15, x - 1.29, -0.53, x - 1.95, -0.83], 0.128, '#ffe779');
      line([x - 0.49, -0.24, x - 0.15, -0.16], 0.11, '#fffdce');
      for (let j of [-1, 1]) {
        line(
          [x + 0.44, j * 0.2, x + 0.83, j * 0.39, x + 0.61, j * 0.68, x + 0.91, j * 0.89],
          0.075,
          '#ffda75'
        );
        line(
          [x - 0.44, j * 0.26, x - 1.12, j * 0.69, x - 0.96, j * 0.31, x - 1.25, j * 0.17],
          0.09,
          '#ffd160'
        );
        line([x - 0.38, j * 0.18, x - 0.15, j * 0.16], 0.12, '#ff4b1c');
      }
    } else if (k === 5) {
      edge([-len, 0, x, 0], 0.13);
      blade(x, 0, 0, 3, 0.24);
    }
    ctx.restore();
    if (!practice) ctx.scale(0.54, 0.54);
    let h = Math.max(0, (t - 0.19) / 0.81);
    if (k === 0 && h) {
      let r = (accent ? 5.15 : 3.72) * (1 - (1 - h) ** 4);
      arc(r, 0, tau, 0.12);
      arc(0.78 * r, 0, Math.PI * 1.56, 0.24, 0.77, rot + 4 * h);
      for (let j = 0; j < 8; j++) {
        let a = (j * Math.PI) / 4,
          cs = Math.cos(a),
          sn = Math.sin(a) * 0.77;
        edge([r * 0.89 * cs, r * 0.89 * sn, r * 1.1 * cs, r * 1.1 * sn], 0.12);
      }
      sparks(10, r * 0.86);
    } else if (k === 2 && h) {
      let r = (accent ? 4.2 : 3.55) * Math.sin(Math.PI * 0.72 * h);
      ctx.save();
      ctx.scale(1, 0.81);
      ctx.rotate(h * 0.62);
      for (let j = 0; j < 6; j++) {
        ctx.rotate(Math.PI / 3);
        let petal = [0, 0, r * 0.47, -r * 0.25, r, 0, r * 0.47, r * 0.25, 0, 0];
        line(petal, 0, c, 0.21, true);
        edge(petal, 0.09);
        if (accent) edge([r * 0.22, 0, r * 0.64, 0], 0.11, '#b5f5ff');
      }
      ctx.restore();
      sparks(12, h * 5);
    } else if (k === 4 && fly === 1) {
      arc(1 + 4 * h, 0, tau, 0.2);
      if (accent && t > 0.54) arc(4 * (t - 0.54) * 2, 0, tau, 0.29);
      sparks(9, 3 * h);
    } else if (k === 5 && h) {
      ctx.save();
      ctx.rotate(-0.91);
      let reach = (accent ? 5 : 3.6) * Math.min(1, h * 5);
      for (let j = 0; j < (accent ? 2 : 1); j++) {
        if (j) ctx.rotate(1.81);
        let shape = [-reach, 0, -0.4, -0.37, reach, 0.02, 0.4, 0.31];
        line(shape, 0, c, 0.9, true);
        edge([-reach, 0, reach, 0], 0.17);
      }
      ctx.restore();
      sparks(8, 3 * h);
    }
    ctx.restore();
  }
  ctx.restore();
}
