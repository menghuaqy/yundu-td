// Particle masks are embedded. Geometry stays readable before the first image decode.
const masks = new Map(),
  inked = new Map();
for (const [name, url] of Object.entries(files)) {
  if (!name.endsWith('.png')) continue;
  const image = new Image();
  image.src = url;
  masks.set(name.slice(0, -4), image);
}
function shimmer(id, c, x, y, w, h, a, alpha) {
  const source = masks.get(id);
  if (!source?.naturalWidth || alpha <= 0 || w <= 0 || h <= 0) return;
  const key = id + c;
  let sprite = inked.get(key);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 128;
    const pen = sprite.getContext('2d');
    pen.drawImage(source, 0, 0, 128, 128);
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = c;
    pen.fillRect(0, 0, 128, 128);
    inked.set(key, sprite);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
  ctx.restore();
}
const schoolInk = [
  ['#ffbd3b', '#ff6b29'],
  ['#4fdfff', '#77ffda'],
  ['#61ddff', '#ff65ad'],
  ['#39ffcf', '#baff49'],
  ['#ff7026', '#6df098'],
  ['#ba87ff', '#ff709c'],
];
const nextFlourish = new WeakMap();
function canFlourish(source) {
  if (practice) return !arts.some((a) => a.signature && a.a === source);
  if (clock < (nextFlourish.get(source) ?? 0) || arts.filter((a) => a.signature).length >= (compact ? 2 : 4))
    return false;
  nextFlourish.set(source, clock + 0.86);
  return true;
}
// Shapes use world-scaled coordinates around the primary impact. Branch flares do not imply extra hits.
function evolvedArt(f, rot, len, line, edge, blade, arc, alpha) {
  const { k, level, branch, signature } = f,
    b = branch === 'B',
    t = f.t / f.d,
    veteran = level >= 8,
    master = level >= 9;
  const hue = schoolInk[k][+b],
    goldLine = master ? '#ffe39a' : '#fffadf';
  const u = Math.min(1, t * 3.4),
    trail = -len * (1 - u),
    h = clamp((t - 0.16) / 0.84, 0, 1);
  const bloom = 1 - (1 - h) ** 4,
    span = 1 + 0.075 * (level - 6);
  const rays = (n, phase, fn) => {
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate(phase + (i * tau) / n);
      fn(i);
      ctx.restore();
    }
  };
  function mote(id, x, y, w, H, angle, opacity = 1, c = hue) {
    shimmer(id, c, x, y, w, H, angle, alpha * opacity);
  }
  ctx.save();
  ctx.rotate(rot);
  if (u < 1) {
    // Physical motion differs before impact: fan, fork, spiral, piercing flash or dart.
    if ((k === 1 && !b) || (k === 3 && !b)) {
      const n = k === 1 ? 2 : 1 + (veteran ? 2 : 1);
      for (let j = -n; j <= n; j++) {
        const y = j * Math.sin(u * Math.PI) * 0.72;
        line([trail - 1.8, y * 1.4, trail, y], 0.1, hue, 0.9);
        blade(trail, y, Math.atan2(j * 2.3 * Math.cos(u * Math.PI), len), k === 1 ? 1.96 : 1.05, 0.14, hue);
      }
    } else {
      const dy = Math.sin(u * Math.PI) * (k === 5 && !b ? 0 : k === 4 ? -1.4 : 0.68);
      edge([Math.max(-len, trail - 2.9), dy * 0.52, trail, dy], k === 3 ? 0.08 : 0.16, hue);
      if (k === 3 || k === 5) blade(trail, dy, 0, k === 3 ? 1.74 : 3, 0.18, hue);
      else mote('star_06', trail, dy, 2.9, 2.9, t * 6);
    }
  }
  ctx.restore();
  if (!h) return;
  ctx.save();
  const scale = span * (practice ? 0.93 : signature ? 0.7 : 0.4);
  ctx.scale(scale, scale);
  if (!signature) {
    // Retain a compact branch-specific cue between full casts.
    mote(b ? 'twirl_03' : 'star_06', 0, 0, 4 * bloom, 3 * bloom, t * 4, 0.76);
    ctx.restore();
    return;
  }
  const r = 3.32 * bloom;
  function glint(n, radius, phase) {
    rays(n, phase, (i) =>
      mote('star_06', radius, 0, 0.68 + (i % 2) * 0.4, 1.34, t, 0.96, i % 2 ? goldLine : hue)
    );
  }
  function crescent(angle, radius) {
    ctx.save();
    ctx.rotate(angle);
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const v = i / 22,
        a = (v - 0.5) * 2.5;
      pts.push(radius * Math.cos(a), radius * Math.sin(a));
    }
    for (let i = 22; i >= 0; i--) {
      const v = i / 22,
        a = (v - 0.5) * 2.5,
        d = radius * (1 - 0.14 * Math.sin(Math.PI * v));
      pts.push(d * Math.cos(a), d * Math.sin(a));
    }
    line(pts, 0, hue, 0.88, true);
    line(pts.slice(0, 46), 0.075, goldLine);
    ctx.restore();
  }
  // A second beat at rank nine: each school resolves in a different direction.
  if (master && h > 0.3) {
    const step = clamp((h - 0.3) / 0.48, 0, 1),
      ease = 1 - (1 - step) ** 3;
    const radius = 1.34 + 3.21 * ease;
    ctx.save();
    if (k === 0) {
      ctx.scale(1, 0.67);
      rays(b ? 7 : 4, b ? 0.21 : 0.79, () => {
        if (b) line([radius * 0.72, 0, radius * 1.18, -0.21, radius, 0.4], 0, goldLine, 0.84, true);
        else {
          const x = 5.1 - radius * 0.45;
          line([x - 0.46, 0, x, -0.34, x + 0.46, 0, x, 0.34, x - 0.46, 0], 0.092, goldLine);
          line([x + 0.48, 0, 4.94, 0], 0.085, hue);
        }
      });
    } else if (k === 1) {
      if (b) {
        ctx.scale(1, 0.72);
        rays(8, -ease, () => blade(radius, 0, 0, 1.2, 0.12, goldLine));
      } else {
        blade(0, 4.1 * ease - 2.21, Math.PI / 2, 3.76, 0.26, goldLine);
        mote('star_06', 0, 0, 6 * step, 4 * step, 0);
      }
    } else if (k === 2) {
      rays(b ? 5 : 6, (b ? -1 : 1) * 0.51 * ease, () => {
        const x = b ? 4.84 - 1.34 * ease : radius;
        line([x - 0.6, 0, x, -0.21, x + 0.42, 0, x, 0.26], 0, goldLine, 0.85, true);
        if (!b) line([x - 1, 0, x - 0.52, 0], 0.072, hue);
      });
    } else if (k === 3) {
      if (b) {
        for (const s of [-1, 1]) mote('flame_02', s * radius * 0.69, -ease, 3.7, 5, s * ease, 0.84);
      } else {
        rays(6, 0.48, () => {
          const x = 5.2 - 4.4 * ease;
          line([x, 0, x + 1.41, 0.5], 0.085, goldLine);
        });
      }
    } else if (k === 4) {
      if (b) mote('scratch_01', 0, 0, radius * 2, radius * 2, -ease * 0.5, 0.92, goldLine);
      else {
        const sweep = [];
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * ease * 4.84 + 0.62;
          sweep.push(Math.cos(a) * radius, Math.sin(a) * radius * 0.74);
        }
        line(sweep, 0.16, goldLine);
        mote('fire_01', sweep.at(-2), sweep.at(-1), 3.6, 4, ease, 0.8);
      }
    } else {
      const angle = b ? rot + 0.9 : -0.23;
      ctx.rotate(angle);
      line([-radius, 0, 0, -0.14, radius, 0, 0, 0.11], 0, goldLine, 1, true);
      if (!b) mote('slash_02', 0, 0, 9 * ease, 9 * ease, 0.9 * ease, 0.91);
    }
    ctx.restore();
  }
  ctx.save();
  if (k === 0 && !b) {
    // Binding vajra wheel with inward-facing talismans.
    ctx.scale(1, 0.74);
    arc(r, 0, tau, 0.12, 1);
    arc(r * 0.78, 0, tau, 0.06, 1);
    rays(veteran ? 8 : 6, h, (i) => {
      const p = [r * 0.62, 0, r, -0.38, r * 1.22, 0, r, 0.38, r * 0.62, 0];
      line(p, 0, hue, 0.34, true);
      line(p, 0.065, goldLine);
      if (level >= 7) line([r * 0.27, 0, r * 0.58, 0], 0.084, hue);
    });
    if (master) {
      glint(8, 1.24 * r, h);
      rays(3, -h, () => {
        line([r * 0.35, 0, -r * 0.175, r * 0.303, -r * 0.175, -r * 0.303], 0.087, goldLine);
      });
    }
  } else if (k === 0) {
    // Fist descends, splitting a ring of stone into angular faults.
    const y = -4 * (1 - bloom);
    mote('muzzle_01', 0, y - 1.32, 7, 6, 0, 0.9);

    // Four foreshortened knuckles and a folded thumb.
    ctx.save();
    ctx.translate(0, y - 0.36);
    ctx.rotate(-0.32);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.68,
        z = -1.72 + 0.23 * Math.abs(i - 1);
      const shape = [
        x - 0.33,
        z + 0.28,
        x - 0.23,
        z,
        x + 0.22,
        z + 0.03,
        x + 0.33,
        z + 0.25,
        x + 0.31,
        0.19,
        x - 0.21,
        0.31,
        x - 0.34,
        0.16,
        x - 0.33,
        z + 0.28,
      ];
      line(shape, 0, hue, 0.61, true);
      line(shape, 0.063, goldLine);
      line([x - 0.28, z + 0.71, x + 0.27, z + 0.72], 0.06, goldLine);
    }
    const thumb = [
      1.32, -0.86, 1.71, -0.18, 1, 0.83, -0.72, 0.92, -1.01, 0.38, 0.12, 0.06, 0.65, -0.68, 1.32, -0.86,
    ];
    line(thumb, 0, '#e45b24', 0.76, true);
    line(thumb, 0.078, goldLine);
    ctx.restore();
    ctx.scale(1, 0.55);
    arc(r, 0, tau, 0.17, 1);
    rays(veteran ? 9 : 5, 0.15, (i) =>
      edge([0.51, 0, r * 0.48, 0.32, r * 0.64, -0.09, r * (1.08 + (i % 2) * 0.29), 0.31], 0.073)
    );
    if (master) mote('spark_02', 0, 0, 11, 9, t, 1.3, goldLine);
  } else if (k === 1 && !b) {
    // Sword rain converges from an overhead fan.
    const n = master ? 9 : veteran ? 7 : 5;
    for (let j = 0; j < n; j++) {
      const a = (j / (n - 1) - 0.5) * 2.7 - Math.PI * 0.5,
        d = 0.52 + 2.8 * (1 - h) ** 2 + (j % 2) * 0.44;
      const cs = Math.cos(a),
        sn = Math.sin(a);
      line([cs * (d + 2.75), sn * (d + 2.75), cs * (d + 4.3), sn * (d + 4.3)], 0.086, hue, 0.66);
      blade(cs * d, sn * d, a + Math.PI, 2.64, 0.24, j % 2 ? hue : goldLine);
    }
    if (master) {
      crescent(h * 5, r * 0.74);
      mote('star_06', 0, 0, 5, 4, 0);
    }
  } else if (k === 1) {
    ctx.scale(1, 0.7);
    ctx.rotate(-h * 3.3);
    arc(r, 0, tau, 0.09, 1);
    for (let j = 0; j < 2; j++) {
      ctx.rotate(Math.PI);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI);
      ctx.arc(-r / 2, 0, r / 2, Math.PI, 0);
      ctx.arc(r / 2, 0, r / 2, Math.PI, 0, true);
      ctx.fillStyle = j ? '#143853' : hue;
      ctx.globalAlpha = 0.58 * alpha;
      ctx.fill();
      mote('star_06', -r / 2, 0, 1.34, 1.34, 0, 1, j ? hue : goldLine);
    }
    rays(8, 0, (i) => {
      line([r + 0.09, -0.47, r + 0.09, 0.47], 0.12, goldLine);
      if (veteran)
        for (const side of [-1, 1]) line([r + 0.38, side * 0.12, r + 0.38, side * 0.45], 0.13, hue);
      if (master && i % 2 === 0) blade(r * 0.85, 0, Math.PI, 1.54, 0.16);
    });
  } else if (k === 2 && !b) {
    // Frost crystals fracture into a six-point snowflake.
    ctx.rotate(h * 0.52);
    rays(6, 0, () => {
      const shard = [0.27, 0, r * 0.56, -0.48, r * 1.22, 0, r * 0.56, 0.48, 0.27, 0];
      line(shard, 0, hue, 0.31, true);
      line(shard, 0.084, goldLine);
      if (veteran) edge([r * 0.88, -0.57, r * 0.65, 0, r * 0.88, 0.57], 0.075);
    });
    if (master) {
      glint(6, r * 1.22, 0);
      mote('spark_02', 0, 0, 9, 8, -h, 0.95);
    }
  } else if (k === 2) {
    // Hollow crescent with orbiting plum petals.
    crescent(-1.4 + h * 2, r);
    mote('twirl_03', 0, 0, r * 2.6, r * 2.6, -h * 5, 0.87);
    rays(veteran ? 9 : 5, h * 2, () => {
      const petal = [r * 0.39, 0, r * 0.7, -0.38, r, 0.27, r * 0.74, 0.51, r * 0.39, 0];
      line(petal, 0, hue, 0.51, true);
      line(petal, 0.05, goldLine);
    });
    if (master) {
      crescent(1.8 + h * 2, r * 1.17);
      glint(5, r * 0.7, -h);
    }
  } else if (k === 3 && !b) {
    // A spinning rosette of steel darts.
    ctx.scale(1, 0.8);
    rays(master ? 12 : veteran ? 9 : 6, h * 2.4, (i) => {
      let d = 0.5 + (1 - h) * (i % 2 ? 3.3 : 2.05);
      blade(d, 0, Math.PI + 0.26, 1.41, 0.135);
      line([d + 1.2, -0.34, d + 2.35, -0.62], 0.09, i % 2 ? goldLine : hue, 0.67);
    });
    if (master) mote('twirl_03', 0, 0, 8, 8, h * 8);
  } else if (k === 3) {
    mote('flame_02', 0, -0.65, 8, 7, -t * 2, 0.94);
    rays(veteran ? 4 : 3, h * 2, () => {
      const x = r * 0.56;
      line(
        [x, -0.51, x + 0.46, -0.24, x + 0.46, 0.24, x, 0.51, x - 0.46, 0.24, x - 0.46, -0.24, x, -0.51],
        0.107,
        hue
      );
      blade(x - 0.37, 0, Math.PI, 2.5, 0.18, hue);
    });
    if (master) {
      mote('spark_02', 0, 0, 8, 9, h * 3);
      glint(6, r, h * 2);
    }
  } else if (k === 4 && !b) {
    // A coiling dragon. Layer dorsal scales along a spiral leading to a horned head.
    ctx.rotate(-0.28);
    const body = [];
    for (let j = 0; j <= 32; j++) {
      const z = j / 32,
        a = -z * 5.8 - h * 4,
        d = r * (0.45 + z * 0.55);
      const x = Math.cos(a) * d,
        y = Math.sin(a) * d * 0.81;
      body.push(x, y);
      if (j % 2 === 0) line([x, y, x * 1.23 - 0.26, y * 1.31, x + 0.22, y + 0.18], 0, goldLine, 0.88, true);
    }
    edge(body, 0.31);
    line(body, 0.15, '#ffdd65');
    ctx.translate(...body.slice(-2));
    ctx.rotate(-h * 4 - 1.07);
    for (const side of [-1, 1]) {
      edge([0.81, 0, 0.1, side * 0.49, -0.43, side * 0.43, -1.21, side * 0.97, -0.8, side * 0.3], 0.15);
      line([0.84, 0, 1.13, side * 0.68, 0.52, side * 0.98], 0.095, goldLine);
    }
    if (veteran) mote('muzzle_01', 1.84, 0, 2.4, 3.6, Math.PI / 2, 0.68);
    if (master) mote('fire_01', 0, 0, 6, 5, t, 0.84);
  } else if (k === 4) {
    for (const a of veteran ? [-0.83, 0.93] : [-0.83]) {
      ctx.save();
      ctx.rotate(a + h * 0.48);
      line([-r, 0, r, 0], 0.41, '#133b36');
      edge([-r, 0, r, 0], 0.19);
      for (const x of [-r * 0.83, -r * 0.61, r * 0.61, r * 0.83]) line([x, -0.24, x, 0.24], 0.15, goldLine);
      ctx.restore();
    }
    mote('spark_02', 0, 0, 9, 8, h, 1);
    if (master)
      rays(7, 0.2, (i) =>
        line([r * 0.74, 0, r * 1.25, 0.46, r * 1.31, -0.19], 0, i % 2 ? hue : goldLine, 0.91, true)
      );
  } else if (!b) {
    const n = master ? 9 : veteran ? 6 : 3;
    rays(n, h * 1.2, () => blade(r * 0.59, 0, Math.PI, 1.56, 0.128));
    ctx.save();
    ctx.rotate(0.21);
    blade(0, 1.84, Math.PI / 2, 6.34, 0.42, hue);
    mote('star_06', 0, -0.2, 6, 6.9, 0.1, 1, goldLine);
    ctx.restore();
  } else {
    const n = master ? 4 : veteran ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const a = rot + (j % 2 ? 1 : -1) * (0.84 + 0.48 * j) + h * 1.36;
      crescent(a, r * (1 - 0.12 * j));
      if (j === 0 || master) mote('slash_02', 0, 0, 2.9 * r, 2.9 * r, a - 1.57, 0.73, goldLine);
    }
    if (master) mote('scratch_01', 0, 0, 8, 8, 0.22, 0.76);
  }
  ctx.restore();
  if (level >= 7) mote('star_06', 0, 0, 3, 3, 0.64, 0.76, goldLine);
  if (veteran && !master) glint(4, r * 0.9, t * 3);
  if (master) mote('flare_01', 0, 0, 14, 5, 0, 1, goldLine);
  ctx.restore();
}
