// Alternate head sculpts, in the same local coordinates as the existing accessories.
let look = 0;
function faceSurface(info) {
  const { id, gentle } = info,
    round = look === 2,
    elegant = look === 1;
  const width = gentle ? 0.961 : [0, 4, 8, 11].includes(id) ? 1.039 : 1;
  const jaw = width * (round ? 1.015 : elegant ? 0.952 : 0.986);
  // chin, cheeks, brow, cranium. Rings are smoothly interpolated in profile.
  const rows = [
    [round ? 1.817 : elegant ? 1.738 : 1.771, 0.004, 0.402, 0.392],
    [round ? 1.839 : elegant ? 1.761 : 1.789, (round ? 0.193 : 0.148) * jaw, 0.545, 0.196],
    [round ? 1.898 : elegant ? 1.847 : 1.872, (round ? 0.382 : 0.334) * jaw, 0.599, -0.116],
    [round ? 2.054 : 2.01, (round ? 0.532 : 0.496) * jaw, 0.637, -0.346],
    [2.177, (round ? 0.625 : 0.568) * width, 0.647, -0.501],
    [2.31, (round ? 0.656 : 0.591) * width, 0.651, -0.542],
    [2.502, (round ? 0.65 : 0.605) * width, 0.659, -0.579],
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
      const z =
        (f + b) / 2 +
        ((f - b) / 2) * (cs + 0.125 * (1 - cs * cs) * front) +
        front * ridge * (round ? 0.021 : elegant ? 0.108 : 0.074);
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
  const { id, i, gentle, masked, elder, iris } = info,
    round = look === 2,
    elegant = look === 1;
  const fierce = state === 3,
    shut = state === 2,
    half = state === 1;
  const skin = masked
    ? info.skin
    : ['#ffc58e', '#ffe4c9', '#ffead9', '#ffceb0', '#efb487', '#ffdfc2'][id] || info.skin;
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
  const young = round || gentle,
    baseY = round ? 2.256 : elegant ? 2.361 : 2.303;
  const lipY = round ? 2.033 : elegant ? 1.958 : 2.004;
  if (!masked) {
    blush(0, 2.257, 0.462, 0.56, '#fff7dd7a');
    blush(0, 2.835, 0.78, 0.408, '#a9473570');
    blush(0, lipY - 0.062, 0.103, 0.029, '#ce535135');
    if (!round) {
      blush(0.011, 2.144, 0.071, 0.029, '#ed70455f');
      stroke('M.02 2.187 Q-.008 2.147 -.033 2.145 L.014 2.119 Q-.003 2.138 .02 2.187', '#b2493569');
      oval(-0.008, 2.171, 0.014, 0.008, '#fffbdf');
    }
  }
  for (let j of [-1, 1]) {
    pen.save();
    pen.scale(j, 1);
    const cx = round ? 0.277 : 0.262;
    if (!masked) {
      blush(0.365, baseY - 0.129, 0.202, 0.098, young ? '#ff687866' : '#de503a3b');
      blush(cx, baseY + 0.058, 0.238, 0.102, gentle ? '#c8476370' : '#ba412d50');
      if (round)
        for (let n = 0; n < 3; n++)
          stroke('M' + (0.328 + 0.038 * n) + ' 2.102 l.019 .036', '#df594588', 0.009);
      if (elder && !round) stroke('M.378 2.268 l.064 -.018', '#a4554252', 0.004);
    }
    pen.save();
    pen.translate(cx, baseY);
    const tilt = round
      ? 0.048
      : ([0.129, 0.089, 0.113, 0.217, 0.113, 0.193][id] ?? (i === 9 ? 0.081 : 0.202));
    pen.rotate(tilt + (fierce ? 0.132 : 0));
    const width = round ? 0.165 : gentle ? 0.192 : 0.171,
      height =
        (round ? 0.141 : elegant ? (gentle ? 0.087 : 0.068) : gentle ? 0.109 : 0.085) *
        (fierce ? 0.756 : 1) *
        (elder && !round ? 0.894 : 1);
    pen.scale(width, height);
    if (shut) {
      stroke(
        round
          ? 'M-.859 .024 Q0 1.061 .94 .107 Q0 .648 -.859 .024'
          : 'M-.963 -.026 Q0 -.586 1 .081 Q.161 -.872 -.963 -.026',
        ink
      );
    } else {
      if (half) pen.scale(1, 0.467);
      const lid = round
        ? 'M-.798 -.173 C-.806 1.304 .803 1.304 .803 -.12 Q.702 -.829 0 -.845 Q-.76 -.79 -.798 -.173Z'
        : 'M-.956 -.098 Q-.337 1.142 .936 .471 Q.796 -.547 .081 -.654 Q-.552 -.705 -.956 -.098Z';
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
        r = round ? 0.687 : elegant ? (gentle ? 0.425 : 0.384) : gentle ? 0.535 : 0.454;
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
      if (round) stroke('M-.8 -.162 C-.837 1.311 .814 1.36 .83 -.15 C.688 1.004 -.589 1.24 -.8 -.162', ink);
      else {
        stroke(
          'M-.976 -.12 C-.639 .852 .256 .882 .858 .57 L1.244 .974 Q1.161 .535 .873 .273 Q-.191 .966 -.976 -.12',
          ink
        );
        stroke('M.916 .423 Q.716 -.598 .012 -.651 Q.763 -.667 .997 .438Z', ink);
        stroke('M-.843 .469 Q-.173 1.127 .68 .816 Q-.102 1.28 -.843 .469', '#95483ba9');
        if (gentle) {
          stroke('M.637 .631 L.956 1.115 L.848 .556 M.862 .53 L1.282 .643 L.89 .273', ink);
          stroke('M.933 .369 Q1.106 .209 1.356 .329 Q1.28 .452 1.058 .474Z', '#a22138');
        }
      }
    }
    pen.restore();
    pen.save();
    pen.translate(
      cx,
      baseY + (round ? 0.235 : elegant ? 0.153 : 0.19) + (j > 0 && [4, 5, 11].includes(id) ? 0.033 : 0)
    );
    pen.rotate((fierce ? 0.31 : 0) + ([-0.02, 0.133, 0.018, 0.195, 0.079, 0.131][id] ?? 0.16));
    pen.scale(round ? 0.701 : 1, gentle ? 0.617 : elder ? 0.995 : 1);
    stroke(
      'M-.178 -.026 Q-.18 -.004 -.141 .017 C-.044 .047 .129 .074 .248 .016 C.075 .069 -.053 -.013 -.178 -.026',
      brow
    );
    if (!young) stroke('M-.153 -.013 Q-.067 .015 .059 .029 Q-.058 .008 -.153 -.026', brow);
    pen.restore();
    pen.restore();
  }
  if (!masked) {
    if (elegant) {
      const art = ['#cc6720', '#156d96', '#af2747', '#117b74', '#b43d1a', '#7345ad'][id] || '#84292b';
      if (id === 1 || id === 5 || id === 3) stroke('M-.073 2.626 L0 2.523 L.076 2.626 L0 2.563Z', art);
      if (gentle)
        for (let j of [-1, 1]) {
          pen.save();
          pen.scale(j, 1);
          stroke('M.436 2.36 Q.507 2.345 .562 2.392 Q.531 2.323 .436 2.36', '#c53252');
          oval(0.426, 2.272, 0.011, 0.01, '#a23341');
          pen.restore();
        }
    }
    pen.save();
    pen.translate(0, lipY);
    const smile = fierce
      ? -0.006
      : ([0.002, 0.007, 0.026, 0.009, 0.022, 0.018][id] ?? (i === 9 ? 0.013 : -0.015));
    pen.scale(round ? 0.674 : elegant ? 1.235 : 0.978, 1);
    if (gentle && !round) {
      blush(0, 0, 0.136, 0.04, '#fa68735c');
      stroke('M-.105 .014 Q-.02 .035 0 .012 Q.047 .028 .103 .005 Q.017 -.051 -.105 .014', '#ca46568c');
      oval(0.012, -0.011, 0.021, 0.005, '#fff7dd');
    }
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
    if (!round && [4, 6, 11].includes(id)) {
      for (let n = -8; n <= 8; n++) {
        const x = n * 0.032,
          y = lipY - 0.153 + Math.abs(x) * 0.221;
        stroke(
          'M' + x + ' ' + y + 'l' + x * 0.046 + ' ' + (0.031 + 0.012 * Math.sin(n * 11)),
          '#7538336b',
          0.007
        );
      }
    }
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
