// The same compact mesh table is used by the 3D scene and by the compatibility baker.
function foliage(root, name, x, y, z, width, height, depth, tint, angle = 0) {
  const geo = getGeo('nature:' + name, () => {
    const [coords, parts] = groveMeshes[name],
      p = [],
      colors = [];
    const palette = {
      leafsFall: 0xfff6de,
      leafsDark: 0x397968,
      woodBirch: 0x664435,
      woodBarkDark: 0x5e4242,
      dirt: 0x809094,
      _defaultMat: 0x5d636b,
      leafsGreen: 0x77bb78,
      colorRed: 0xff7155,
      colorWhite: 0xfff6da,
      colorYellow: 0xffc75c,
      grass: name.startsWith('rock') ? 0x889254 : 0x86a35d,
    };
    for (const [mat, indices] of parts) {
      const base = new T.Color(palette[mat] ?? 0xffffff);
      for (const id of indices) {
        const offset = id * 3;
        p.push(coords[offset] * 0.0001, coords[offset + 1] * 0.0001, coords[offset + 2] * 0.0001);
        colors.push(base.r, base.g, base.b);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(V());
    geometry.scale(1 / size.x, 1 / size.y, 1 / size.z);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const h = positions.getY(i),
        x = positions.getX(i),
        z = positions.getZ(i);
      // Bend the silhouette and break up the wide, flat planes of the autumn crowns.
      const autumn = name.endsWith('_fall') && h > 0.36;
      let light = 0.52 + 0.67 * h;
      if (autumn) {
        const wave = Math.sin(18 * x + 25 * z + 31 * h),
          bend = 0.9 + 0.14 * wave + 0.08 * Math.cos(24 * x - 18 * z);
        positions.setXYZ(
          i,
          x * bend + 0.09 * (h - 0.35),
          h + 0.09 * Math.cos(9 * x - 3 * z) - 0.21 * (x * x + z * z) + 0.05 * wave,
          z * bend
        );
        light *= 0.95 + 0.17 * wave;
      }

      colors[i * 3] *= light;
      colors[i * 3 + 1] *= light * light;
      colors[i * 3 + 2] *= 0.78 + 0.38 * h;
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    return geometry;
  });
  return piece(root, geo, tint, x, y, z, width, height, depth, 0, angle);
}
function plantGrove(p) {
  const maples = ['#ff7842', '#f35032', '#ffaf42', '#cf3851', '#ff9246', '#ec4634'];
  // Layer the distant evergreen ridge behind the warm canopy. Keep the gate sight lines open.
  for (let i = 0; i < 400; i++) {
    const side = i % 4,
      x = side < 2 ? rand(-58, 58) : (side === 2 ? 1 : -1) * rand(50.8, 60),
      z = side < 2 ? (side ? -1 : 1) * rand(25.4, 35) : rand(-30, 30);
    if (Math.abs(x - river(z)) < 3.6 || roadDist({ x, z }) < 6.2) continue;
    if (
      [
        [-16, -25],
        [38, -26],
        [-51, 12],
        [-37, -28],
        [19, -31],
      ].some(([a, b]) => Math.abs(x - a) < 4.9 && Math.abs(z - b) < 3.8)
    )
      continue;
    const far = z < -30 || Math.abs(x) > 56,
      pine = rand() < (far ? 0.58 : 0.14);
    const h = rand(4.5, 7.2) * (z > 20 ? 0.65 : far ? 1.37 : 1),
      w = h * (pine ? 0.53 : rand(0.85, 1.13)),
      angle = rand(0, tau);
    const canopy = foliage(
      p,
      pine ? 'tree_pineTallB_detailed' : i % 3 ? 'tree_detailed_fall' : 'tree_oak_fall',
      x,
      -0.12,
      z,
      w,
      h,
      w,
      pine ? one(['#84aeb3', '#cbdfb1', '#6789a2']) : one(maples),
      angle
    );
    if (!pine) crown(p, canopy);
  }
  for (let i = 0; i < 190; i++) {
    const x = rand(-54, 54),
      z = one([-1, 1]) * rand(23.2, 28),
      w = rand(1.4, 4);
    if (Math.abs(x - river(z)) < 4) continue;
    foliage(
      p,
      'plant_bushDetailed',
      x,
      -0.12,
      z,
      w,
      w * 0.58,
      w,
      one(['#ffd784', '#f79158', '#aac696', '#ff9d6a']),
      i
    );
  }
  // Boulders carry moss caps, while low clusters trace the waterline.
  for (let side of [-1, 1]) {
    for (let z = -33; z < 33; z += rand(0.8, 1.95)) {
      if (Math.abs(z - 6) < 3) continue;
      const x = river(z) + side * rand(2.64, 3.04),
        w = rand(0.7, 1.9),
        h = w * rand(0.38, 0.8);
      foliage(p, 'rock_largeA', x, -0.12, z, w, h, w * 1.24, one(['#d3e2dc', '#ffdcb7', '#9ca9b6']), z);
      foliage(
        p,
        'rock_smallFlatA',
        x - side * 0.48,
        0.01,
        z + 0.6,
        w * 0.91,
        h * 0.38,
        w * 0.84,
        '#bed4d4',
        x
      );
      if (rand() < 0.64)
        foliage(
          p,
          'grass_leafsLarge',
          x + side * 0.34,
          0,
          z - 0.58,
          1.2,
          rand(0.45, 1.13),
          1.35,
          '#ffe595',
          -z
        );
      if (rand() < 0.26)
        foliage(p, 'lily_large', river(z) + side * rand(1.23, 1.92), 0.05, z, 1.1, 0.44, 1.15, '#f2ffec', x);
    }
    for (const z of [-30, -27, 24, 27, 31]) {
      const w = rand(3.6, 6);
      foliage(p, 'rock_tallC', river(z) + side * 5, -0.3, z, w, w * rand(0.75, 1.55), w, '#afc5cc', z);
    }
  }
  // Dense undergrowth only on the border. Short, sparse wildflowers inside buildable space.
  for (let i = 0; i < 118; i++) {
    const x = rand(-49, 49),
      z = rand(-24, 24);
    if (roadDist({ x, z }) < 3.7 || Math.abs(x - river(z)) < 4.3) continue;
    const s = rand(0.5, 1.18);
    foliage(
      p,
      'grass_leafsLarge',
      x,
      0,
      z,
      1.08 * s,
      0.39 * s,
      0.9 * s,
      one(['#dcefc0', '#cfb477', '#e6ca95']),
      i
    );
    if (i % 2 === 0)
      for (let j = 0; j < 3; j++) {
        foliage(
          p,
          j === 1 ? 'flower_redA' : 'flower_yellowC',
          x + 0.42 * Math.cos(i + j * 2),
          0.04,
          z + 0.39 * Math.sin(i + j * 2),
          0.39 * s,
          rand(0.35, 0.67) * s,
          0.44 * s,
          '#fff6ec',
          j
        );
      }
  }
}
function teaBridge(p) {
  const iron = '#273645',
    red = '#b53523',
    brass = '#ffc265';
  for (let i = -7; i <= 7; i++) {
    const x = 0.5 + i * 0.62,
      lift = 0.14 * (1 - (i / 7) ** 2);
    box(p, one(['#bb6940', '#cd814a', '#cb7547', '#b36840']), x, 0.09 + lift, 6, 0.604, 0.22, 5.32);
    for (const a of [-1, 1]) {
      box(p, iron, x, 0.218 + lift, 6 + 2.15 * a, 0.1, 0.04, 0.1);
      box(p, '#ffcc80', x, 0.217 + lift, 6 + 1.95 * a, 0.62, 0.02, 0.052);
    }
  }
  for (const a of [-1, 1]) {
    const z = 6 + a * 2.5;
    box(p, iron, 0.5, 0.1, z, 9.4, 0.32, 0.39);
    for (let j = 0; j <= 6; j++) {
      const x = -4 + j * 1.5,
        y = 1.22 + 0.25 * Math.sin((j * Math.PI) / 6);
      box(p, red, x, y * 0.5, z, 0.27, y, 0.27);
      box(p, brass, x, y, z, 0.36, 0.12, 0.36);
      if (j === 0 || j === 6) {
        box(p, iron, x, 0.39, z, 0.57, 0.76, 0.57);
        box(p, brass, x, 0.78, z, 0.6, 0.08, 0.6);
      } else ball(p, brass, x, y + 0.14, z, 0.15, 0.19, 0.15);
      if (j === 6) continue;
      const dy = 0.25 * (Math.sin(((j + 1) * Math.PI) / 6) - Math.sin((j * Math.PI) / 6));
      for (const [h, r, c] of [
        [0, 0.18, red],
        [-0.11, 0.045, brass],
        [-0.6, 0.115, red],
      ])
        box(p, c, x + 0.75, y + dy / 2 + h, z, 1.52, r, 0.21, 0, 0, Math.atan2(dy, 1.5));
      for (const b of [-1, 1])
        box(p, '#b03023', x + 0.75 + b * 0.2, y + dy / 2 - 0.34, z, 0.083, 0.67, 0.11, 0, 0, b * 0.72);
    }
  }
}
function lantern(p, x, y, z, r) {
  tube(p, '#b4321a', x, y, z, 0.32 * r, 0.32 * r, 0.79 * r, 10);
  ball(p, '#ff7431', x, y, z, 0.405 * r, 0.49 * r, 0.405 * r);
  for (const a of [-1, 1]) {
    tube(p, '#522b29', x, y + a * 0.42 * r, z, 0.29 * r, 0.29 * r, 0.12 * r);
    tube(p, '#ffd07b', x, y + a * 0.34 * r, z, 0.32 * r, 0.32 * r, 0.045 * r);
  }
  tube(p, '#de3927', x, y - 0.66 * r, z, 0.043 * r, 0.086 * r, 0.38 * r);
}

function waterline(c) {
  c.save();
  for (let j = 0; j < 42; j++) {
    const offset = rand(-2.54, 2.54),
      z = rand(-36, 25);
    c.beginPath();
    for (let i = 0; i < 80; i++) {
      const u = z + i * 0.24;
      if (Math.abs(u - 6) < 2.7) {
        c.beginPath();
        continue;
      }
      c.lineTo(river(u) + offset + 0.13 * Math.sin(u * 1.2 + j), u);
    }
    c.strokeStyle = one(['#18365d44', '#78edcc5a', '#0d747f60', '#8fded154']);
    c.lineWidth = rand(0.046, 0.26);
    c.stroke();
  }
  for (let i = 0; i < 170; i++) {
    const z = rand(-31, 31),
      x = river(z) + one([-1, 1]) * rand(1.8, 2.64);
    if (Math.abs(z - 6) < 2.7) continue;
    c.beginPath();
    c.ellipse(x, z, rand(0.13, 0.5), rand(0.22, 0.75), 0, 0, tau);
    c.fillStyle = one(['#20496c5c', '#7eb8856a', '#0f4f5682']);
    c.fill();
    c.strokeStyle = '#aeffdc86';
    c.lineWidth = 0.055;
    c.stroke();
  }
  c.restore();
}
// Pitched, curved tile runs and copper eaves share one geometry per roof profile.
function pavilionRoof(parent, x, y, z, w, d) {
  const q = group(parent, x, y, z);
  const long = w > d * 1.3;
  const roof = getGeo('eaves' + long, () => {
    const ps = [],
      cs = [];
    function tri(a, b, c, tone) {
      const col = new T.Color(tone);
      for (const v of [a, b, c]) {
        ps.push(...v);
        cs.push(col.r, col.g, col.b);
      }
    }
    function quad(a, b, c, d, tone) {
      tri(a, b, c, tone);
      tri(a, c, d, tone);
    }
    for (let k = 0; k < 4; k++) {
      const n = k % 2 ? 10 : 18;
      const ridge = long ? 0.27 : 0.08;
      function pt(t, u, h = 0) {
        const a = 0.53 * (1 - t) + ridge * t,
          b = 0.53 * (1 - t),
          py = 0.005 + t * t * 0.264 + 0.107 * u ** 4 * (1 - t) ** 2 + h;
        return [
          [a * u, py, b],
          [a, py, -b * u],
          [-a * u, py, -b],
          [-a, py, b * u],
        ][k];
      }
      for (let i = 0; i < n; i++) {
        const l = (2 * i) / n - 1,
          r = l + 2 / n,
          m = (l + r) * 0.5;
        for (let j = 0; j < 4; j++) {
          const a = j / 4,
            b = (j + 1) / 4;
          quad(pt(a, l), pt(b, l), pt(b, m, 0.009), pt(a, m, 0.009), i % 2 ? '#235061' : '#285265');
          quad(pt(a, m, 0.009), pt(b, m, 0.009), pt(b, r), pt(a, r), '#163345');
        }
        quad(pt(0, l), pt(0, r), pt(0, r, -0.026), pt(0, l, -0.026), '#d19a56');
        quad(pt(0, l, -0.026), pt(0, r, -0.026), pt(0.18, r, -0.076), pt(0.18, l, -0.076), '#762c28');
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
    geo.userData.tiles = true;
    geo.computeVertexNormals();
    return geo;
  });
  piece(q, roof, '#ffffff', 0, 0, 0, w, w, d);
  box(q, '#392735', 0, -0.025 * w, 0, 0.91 * w, 0.064 * w, 0.91 * d);
  box(q, '#dd9950', 0, 0.27 * w, 0, (long ? 0.59 : 0.2) * w, 0.028 * w, 0.026 * d);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      rod(
        q,
        '#a66b34',
        V(a * w * 0.415, w * 0.069, b * d * 0.415),
        V(a * w * 0.554, w * 0.155, b * d * 0.554),
        w * 0.018,
        w * 0.007,
        5
      );
      ball(q, '#f1c578', a * w * 0.55, w * 0.16, b * d * 0.55, w * 0.012, w * 0.018, w * 0.012);
    }
  }
}

function crown(p, tree) {
  tree.updateMatrix();
  const attr = tree.geometry.attributes.position,
    anchor = V();
  const c = tree.material.color.clone();
  for (let n = 0; n < 17; n++) {
    let ix = Math.floor(rand(0, attr.count));
    anchor.fromBufferAttribute(attr, ix);
    if (anchor.y < 0.44) continue;
    const col = c.clone().lerp(new T.Color(anchor.y > 0.75 ? '#ffb441' : '#9d1834'), 0.38);
    anchor.applyMatrix4(tree.matrix);
    const r = rand(0.095, 0.202) * tree.scale.x;
    piece(p, octG, col.getHex(), anchor.x, anchor.y, anchor.z, r * 1.26, r * 0.69, r, 0.21, n * 1.1, 0.15);
  }
}
function verge(c) {
  // Scatter leaf litter on the edge of the flagstone path, not in the walking lane.
  for (let s = 0; s < lengthRoad; s += 0.16) {
    const p = point(s),
      r = one([-1, 1]) * rand(2.56, 3.41);
    const x = p.x + Math.cos(p.yaw) * r,
      z = p.z - Math.sin(p.yaw) * r;
    if (Math.abs(x - river(z)) < 3) continue;
    c.save();
    c.translate(x, z);
    c.rotate(-p.yaw + rand(-0.55, 0.55));
    c.fillStyle = one(['#99a04b9e', '#d89b52a1', '#49504487', '#80553761', '#ffbb638b']);
    c.beginPath();
    c.ellipse(0, 0, rand(0.07, 0.28), rand(0.06, 0.39), 0, 0, tau);
    c.fill();
    c.restore();
  }
}
