// 圆脸小侠：各阶共用同一张脸，表情按需缓存。
const facesCache = new Map();
function facialProfile(id) {
  const enemy = id >= 6,
    i = id - 6,
    style = enemy ? raiment[i][4] : '',
    masked = ['mask', 'horn', 'crown', 'hood'].includes(style);
  const elder = [1, 4, 10, 17].includes(id),
    gentle = [2, 5, 15].includes(id);
  const skin = masked
    ? style === 'hood'
      ? '#422b47'
      : '#292033'
    : [
        '#ffc58e',
        '#ffe4c9',
        '#ffead9',
        '#ffceb0',
        '#efb487',
        '#ffdfc2',
        '#d48c60',
        '#f3b379',
        '#c08768',
        null,
        '#e3aa73',
        '#d68652',
        null,
        null,
        null,
        '#ffe4d1',
        null,
        '#f2c092',
        '#c48d63',
      ][id];
  const iris = masked
    ? '#ffaa33'
    : ['#ac5820', '#5a9aaf', '#bf4d76', '#1cbaac', '#94622e', '#9868dd'][id] ||
      (i === 9 ? '#229398' : i === 11 ? '#819a38' : '#aa4b1b');
  return { id, enemy, i, masked, elder, gentle, skin, iris };
}
function faceSurface(info) {
  const { id, gentle } = info;
  const width = gentle ? 0.961 : [0, 4, 8, 11].includes(id) ? 1.039 : 1;
  const jaw = width * 1.015;
  // chin, cheeks, brow, cranium. Rings are smoothly interpolated in profile.
  const rows = [
    [1.817, 0.004, 0.402, 0.392],
    [1.839, 0.193 * jaw, 0.545, 0.196],
    [1.898, 0.382 * jaw, 0.599, -0.116],
    [2.054, 0.532 * jaw, 0.637, -0.346],
    [2.177, 0.625 * width, 0.647, -0.501],
    [2.31, 0.656 * width, 0.651, -0.542],
    [2.502, 0.65 * width, 0.659, -0.579],
    [2.69, 0.596, 0.612, -0.57],
    [2.866, 0.485, 0.499, -0.481],
    [3.006, 0.257, 0.279, -0.249],
    [3.041, 0.001, 0.006, 0.003],
  ];
  const outline = new T.CatmullRomCurve3(rows.map((r) => V(r[1], r[0], 0)));
  const profile = new T.CatmullRomCurve3(rows.map((r) => V(r[2], r[0], r[3])));
  const pos = [],
    uv = [],
    colors = [],
    ix = [],
    sides = 44;
  for (let i = 0; i <= 28; i++) {
    const { x: w, y } = outline.getPoint(i / 28),
      { x: f, z: b } = profile.getPoint(i / 28);
    for (let l = 0; l <= sides; l++) {
      const a = tau * (l / sides - 0.5),
        cs = Math.cos(a),
        x = w * Math.sin(a);
      const front = Math.max(0, cs),
        ridge = Math.exp(-((x / 0.079) ** 2) - ((y - 2.153) / 0.092) ** 2);
      const z = (f + b) / 2 + ((f - b) / 2) * (cs + 0.125 * (1 - cs * cs) * front) + front * ridge * 0.021;
      const h = y + 0.038 * Math.max(0, 2.21 - y) * Math.min(1, w * 1.4) * (1 - cs);
      pos.push(x, h, z);
      uv.push(0.5 + clamp(a * 0.59, -0.73, 0.73) / 1.6, (h - 1.55) / 1.6);
      const v = 0.44 + 0.56 * Math.pow(front, 0.46);
      colors.push(v, v * v * 0.57 + 0.43 * v, v * v * 0.46 + 0.54 * v);
      if (l && i) {
        const q = pos.length / 3 - 1;
        ix.push(q - sides - 2, q - sides - 1, q - 1, q - sides - 1, q, q - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, a, n] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(a, n));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  return geo;
}
function facePaint(info, state) {
  const { id, i, gentle, masked, elder, iris, skin } = info;
  const fierce = state === 3,
    shut = state === 2,
    half = state === 1;
  const sheet = document.createElement('canvas'),
    size = compact ? 320 : 512;
  sheet.width = sheet.height = size;
  const pen = sheet.getContext('2d'),
    unit = size / 1.6;
  pen.fillStyle = skin;
  pen.fillRect(0, 0, size, size);
  pen.setTransform(unit, 0, 0, -unit, size * 0.5, unit * 3.15);
  pen.lineJoin = pen.lineCap = 'round';
  function stroke(d, c, w = 0) {
    const path = new Path2D(d);
    if (w) {
      pen.strokeStyle = c;
      pen.lineWidth = w;
      pen.stroke(path);
    } else {
      pen.fillStyle = c;
      pen.fill(path);
    }
  }
  function oval(x, y, w, h, c) {
    pen.fillStyle = c;
    pen.beginPath();
    pen.ellipse(x, y, w, h, 0, 0, tau);
    pen.fill();
  }
  function blush(x, y, w, h, c) {
    pen.save();
    pen.translate(x, y);
    pen.scale(w, h);
    const grad = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, c);
    grad.addColorStop(1, c.slice(0, 7) + '00');
    pen.fillStyle = grad;
    pen.fillRect(-1, -1, 2, 2);
    pen.restore();
  }
  const ink = masked ? '#190f29' : id === 2 ? '#542135' : id === 1 ? '#422f4a' : '#311826';
  const brow = masked ? '#dea858' : id === 1 ? '#746078' : i === 9 || i === 11 ? '#577a82' : '#3a202c';
  const baseY = 2.256,
    lipY = 2.033;
  if (!masked) {
    blush(0, 2.257, 0.462, 0.56, '#fff7dd7a');
    blush(0, 2.835, 0.78, 0.408, '#a9473570');
    blush(0, lipY - 0.062, 0.103, 0.029, '#ce535135');
  }
  for (let j of [-1, 1]) {
    pen.save();
    pen.scale(j, 1);
    const cx = 0.277;
    if (!masked) {
      blush(0.365, baseY - 0.129, 0.202, 0.098, '#ff687866');
      blush(cx, baseY + 0.058, 0.238, 0.102, gentle ? '#c8476370' : '#ba412d50');
      for (let n = 0; n < 3; n++) stroke('M' + (0.328 + 0.038 * n) + ' 2.102 l.019 .036', '#df594588', 0.009);
    }
    pen.save();
    pen.translate(cx, baseY);
    const tilt = 0.048;
    pen.rotate(tilt + (fierce ? 0.132 : 0));
    const width = 0.165,
      height = 0.141 * (fierce ? 0.756 : 1);
    pen.scale(width, height);
    if (shut) {
      stroke('M-.859 .024 Q0 1.061 .94 .107 Q0 .648 -.859 .024', ink);
    } else {
      if (half) pen.scale(1, 0.467);
      const lid =
        'M-.798 -.173 C-.806 1.304 .803 1.304 .803 -.12 Q.702 -.829 0 -.845 Q-.76 -.79 -.798 -.173Z';
      const e = new Path2D(lid);
      const sclera = pen.createLinearGradient(0, 1, 0, -0.511);
      sclera.addColorStop(0, masked ? '#ff7634' : '#ae7389');
      sclera.addColorStop(0.62, masked ? '#ffed82' : '#fffdfb');
      pen.fillStyle = sclera;
      pen.fill(e);
      pen.save();
      pen.clip(e);
      if (half) pen.scale(1, 1 / 0.467);
      pen.scale(1, width / height);
      const x = fierce ? -0.132 : -0.045,
        y = 0.056,
        r = 0.687;
      pen.translate(x, y);
      pen.scale(r, r * 1.148);
      const g = pen.createLinearGradient(0, 0.741, 0, -1);
      g.addColorStop(0, ink);
      g.addColorStop(0.42, '#33152d');
      g.addColorStop(0.737, iris);
      g.addColorStop(1, masked ? '#fff06c' : id === 1 || id === 3 ? '#9ff5ef' : '#ffdc87');
      oval(0, 0, 1, 1, ink);
      oval(0, 0, 0.913, 0.931, g);
      stroke('M-.721 -.32 Q0 -1.117 .741 -.325 Q.109 -.849 -.721 -.32', masked ? '#fff491' : '#ffecb5bf');
      oval(0, 0.049, 0.383, 0.588, '#221325');
      oval(-0.411 * j, 0.21, 0.187, 0.161, '#fffef1');
      oval(0.416 * j, -0.464, 0.096, 0.095, '#fffbd9');
      oval(-0.233 * j, -0.59, 0.049, 0.055, '#ffffff');
      pen.restore();
      stroke('M-.8 -.162 C-.837 1.311 .814 1.36 .83 -.15 C.688 1.004 -.589 1.24 -.8 -.162', ink);
    }
    pen.restore();
    pen.save();
    pen.translate(cx, baseY + 0.235 + (j > 0 && [4, 5, 11].includes(id) ? 0.033 : 0));
    pen.rotate((fierce ? 0.31 : 0) + ([-0.02, 0.133, 0.018, 0.195, 0.079, 0.131][id] ?? 0.16));
    pen.scale(0.701, gentle ? 0.617 : elder ? 0.995 : 1);
    stroke(
      'M-.178 -.026 Q-.18 -.004 -.141 .017 C-.044 .047 .129 .074 .248 .016 C.075 .069 -.053 -.013 -.178 -.026',
      brow
    );
    pen.restore();
    pen.restore();
  }
  if (!masked) {
    pen.save();
    pen.translate(0, lipY);
    const smile = fierce
      ? -0.006
      : ([0.002, 0.007, 0.026, 0.009, 0.022, 0.018][id] ?? (i === 9 ? 0.013 : -0.015));
    pen.scale(0.674, 1);
    stroke(
      'M-.116 ' +
        smile +
        ' Q-.036 -.009 .049 .002 Q.082 .003 .117 ' +
        (smile + (id === 5 ? 0.021 : 0)) +
        ' Q.006 -.026 -.116 ' +
        smile,
      gentle ? '#9b2947' : '#843c32',
      0.007
    );
    pen.restore();
    if (id === 0) for (let a of [-1, 0, 1]) oval(0.102 * a, 2.778, 0.018, 0.016, '#bb6647aa');
    if (id === 2 || id === 0) {
      const hue = id === 2 ? '#d52a59' : '#ae321e';
      stroke('M0 2.491 Q-.053 2.53 0 2.599 Q.047 2.534 0 2.491', hue);
      if (id === 2)
        stroke(
          'M-.078 2.565 Q-.038 2.55 -.012 2.493 Q-.059 2.493 -.078 2.565 M.078 2.565 Q.038 2.55 .012 2.493 Q.059 2.493 .078 2.565',
          hue
        );
    }
    if (id === 5 || id === 11) stroke('M.388 2.504 L.412 2.174 L.422 2.109 L.397 2.16Z', '#a33536aa');
    if (id === 2 || i === 9) oval(0.397, baseY - 0.104, 0.01, 0.01, ink);
  }
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map: texture,
    vertexColors: true,
    roughness: 1,
    color: 0xc7bdbe,
    emissive: 0xffffff,
    emissiveMap: texture,
    emissiveIntensity: 0.64,
  });
}
function attachFace(p, id, headParts) {
  const enemy = id >= 6,
    neck = limb(p, 'neck', 0, 2.65, 0),
    parts = group(neck, 0, -2.65, 0);
  headParts(parts);
  merge(neck, true, true);
  if (!facesCache.has(id)) {
    const info = facialProfile(id);
    facesCache.set(id, { geometry: faceSurface(info), materials: [facePaint(info, 0)], info });
  }
  const { geometry, materials } = facesCache.get(id);
  const face = new T.Mesh(geometry, materials[0]);
  face.name = 'visage';
  face.userData.castId = id;
  if (enemy) {
    face.position.set(0, 3.021 - 2.65 - 2.3 * 0.683, 0.037);
    face.scale.set(0.633, 0.683, 0.608);
  } else {
    face.position.set(0, 1.45 - 2.65, 0.032);
    face.scale.set(0.607, 0.668, 0.637);
  }
  face.castShadow = true;
  neck.add(face);
}
function expressionRig(m, phase, intensity, enemy = false) {
  const mesh = m.visage;
  const id = mesh.userData.castId,
    entry = facesCache.get(id);
  const cycle = phase % (10.87 + id * 0.323);
  const blink = Math.abs(cycle - 3.62);
  const frame = intensity > 0.36 ? 3 : blink < 0.105 ? 2 : blink < 0.214 ? 1 : 0;
  mesh.material = entry.materials[frame] ??= facePaint(entry.info, frame);
  const glance = Math.sin(phase * 0.413) * 0.056 + Math.sin(phase * 0.897) * 0.023;
  m.neck.rotation.set(
    0.028 * Math.sin(phase * 0.78) + (enemy ? -0.043 : 0.092) * intensity,
    glance - m.body.rotation.y * (enemy ? 0.6 : 0.42),
    0.026 * Math.sin(phase * 0.46)
  );
}
