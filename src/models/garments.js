// Hand-fitted game silhouettes, with shared curved components for both camps.
function soft(p, c, x, y, z, w, h, d, rz = 0, rx = 0) {
  return piece(
    p,
    getGeo('soft', () => new T.SphereGeometry(1, 10, 7)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    rx,
    0,
    rz
  );
}
function mountGear(p, key, palette, x, y, z, scale, rx = 0, ry = 0, rz = 0) {
  const q = group(p, x, y, z);
  q.scale.setScalar(scale);
  q.rotation.set(rx, ry, rz);
  const [vertices, parts] = arsenal[key];
  parts.forEach((ix, i) => {
    if (!ix.length) return;
    const geo = getGeo('gear-' + key + i, () => {
      const g = new T.BufferGeometry();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          ix.flatMap((j) => vertices.slice(j * 3, j * 3 + 3).map((v) => v * 0.0001)),
          3
        )
      );
      g.computeVertexNormals();
      return g;
    });
    piece(q, geo, palette[i], 0, 0, 0);
  });
  return q;
}
// Parallel transport keeps the broad side of a sash facing the same way around bends.
function sweep(p, c, path, width, depth = 1, sides = 6, steps = path.length + 2) {
  const spline = new T.CatmullRomCurve3(path.map((v) => V(...v))),
    pos = [],
    ix = [],
    tone = [];
  let axis = V(1, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      center = spline.getPoint(t),
      dir = spline.getTangent(t);
    if (Math.abs(axis.dot(dir)) > 0.999) axis = V(0, 0, 1);
    const bin = dir.clone().cross(axis).normalize();
    axis = bin.clone().cross(dir).normalize();
    const u = t * (width.length - 1),
      j = Math.min(width.length - 2, Math.floor(u)),
      r = width[j] + (width[j + 1] - width[j]) * (u - j);
    for (let a = 0; a < sides; a++) {
      const angle = (tau * a) / sides,
        v = center
          .clone()
          .addScaledVector(axis, Math.cos(angle) * r)
          .addScaledVector(bin, Math.sin(angle) * r * depth);
      pos.push(v.x, v.y, v.z);
      tone.push(0.88 + 0.14 * Math.sin(angle));
      if (i) {
        const l = (i - 1) * sides + a,
          b = (i - 1) * sides + ((a + 1) % sides);
        ix.push(l, b, l + sides, b, b + sides, l + sides);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  return piece(p, g, c, 0, 0, 0);
}
function hoop(p, c, x, y, z, r, w, rx = 0, ry = 0, rz = 0) {
  return piece(
    p,
    getGeo('hoop' + w / r, () => new T.TorusGeometry(1, w / r, 5, 24)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
    rx,
    ry,
    rz
  );
}
function limb(p, name, x, y, z) {
  const q = group(p, x, y, z);
  q.name = name;
  return q;
}
function trousers(root, j, k, c, enemy = false) {
  const leg = limb(
    root,
    j < 0 ? 'left' : 'right',
    j * (enemy ? 0.215 : 0.255),
    1.36,
    j * (enemy ? 0 : -0.11)
  );
  const foot = group(leg, j * 0.084, -0.414, 0.01);
  boot(foot, j, k);
  loft(
    leg,
    c,
    [
      [j * 0.078, -0.89, 0.01, 0.145, 0.141],
      [j * 0.07, -0.67, 0.061, 0.193, 0.182],
      [j * 0.06, -0.49, 0.097, 0.183, 0.174],
      [j * 0.031, -0.29, 0.053, 0.205, 0.2],
      [0, 0.11, 0, 0.223, 0.236],
    ],
    9
  );
  merge(leg, true, true);
}
function tunic(p, colour, waist = 0.38, chest = 0.53) {
  loft(
    p,
    colour,
    [
      [0, 1.31, 0, waist + 0.08, 0.37, 0.73],
      [0, 1.53, 0, waist, 0.295, 0.8],
      [0, 1.81, 0, waist + 0.018, 0.325, 0.87],
      [0, 2.14, 0.01, chest, 0.377, 1.2],
      [0, 2.36, -0.01, chest + 0.016, 0.326, 1.07],
      [0, 2.475, -0.025, chest - 0.066, 0.268],
      [0, 2.56, 0, 0.178, 0.16],
      [0, 2.57, 0, 0.01, 0.01],
    ],
    16,
    0.032
  );
  tube(p, skin, 0, 2.639, 0, 0.145, 0.142, 0.351, 20);
}
function folds(p, j, c, trim, bulk = 1) {
  const q = group(p);
  q.scale.set(bulk, 1, bulk);
  loft(
    q,
    c,
    [
      [j * 0.04, -0.196, 0, 0.26, 0.265, 0.72, -j * 0.06],
      [j * 0.045, -0.046, 0, 0.274, 0.282, 1, -j * 0.057],
      [0, 0.142, 0, 0.228, 0.25, 1.16, -j * 0.062],
      [0, 0.22, 0, 0.098, 0.105],
      [0, 0.229, 0, 0.001, 0.001],
    ],
    12
  );
  loft(
    q,
    trim,
    [
      [j * 0.052, -0.151, 0, 0.274, 0.285, 1, -j * 0.055],
      [j * 0.05, -0.099, 0, 0.278, 0.291, 1.2, -j * 0.056],
    ],
    12
  );
}
function sleevedArm(q, j, c, glove, enemy = false) {
  sweep(
    q,
    c,
    [
      [0, 0.111, 0],
      [j * 0.106, -0.23, 0.018],
      [j * 0.185, -0.492, 0.15],
      [j * 0.182, -0.455, 0.484],
      [j * 0.18, -0.41, 0.758],
    ],
    [0.168, 0.224, 0.219, 0.174, 0.13],
    1,
    enemy ? 8 : 12,
    8
  );
  rod(q, ink, V(j * 0.18, -0.432, 0.517), V(j * 0.18, -0.402, 0.768), 0.175, 0.14, 9);
  rod(q, gold, V(j * 0.18, -0.422, 0.625), V(j * 0.18, -0.413, 0.668), 0.169, 0.164, 9);
  const hand = group(q, j * 0.18, -0.395, 0.835);
  soft(hand, glove, 0, 0, 0, 0.135, 0.154, 0.15);
  if (enemy) {
    ball(hand, glove, -0.095 * j, 0.049, 0.067, 0.071, 0.096, 0.067);
    for (let i = -1; i <= 1; i++) ball(hand, glove, 0, 0.077 * i, 0.108, 0.112, 0.052, 0.067);
  }
  return hand;
}
function streamer(q, j, c, len, span, drop, trim) {
  const path = [
    [0, 0, 0],
    [j * 0.42, -0.16, -0.32],
    [j * span * 0.57, -drop * 0.81, -len * 0.55],
    [j * span * 0.794, -drop * 0.711, -len * 0.82],
    [j * span, -drop * 1.33, -len],
  ];
  sweep(q, c, path, [0.084, 0.153, 0.108, 0.13, 0.003], 0.27, 6, 10);
  if (trim)
    curveTrim(
      q,
      trim,
      path.map(([x, y, z], i) => [x + 0.057 * j * Math.sin(i * 0.79), y + 0.025, z]),
      0.019,
      0.006
    );
}
function crescent(p, c, len, bend, width, trim) {
  const pts = [
    [0, 0.14, 0],
    [0, 0.34, 0],
    [0.1 * bend, 0.54 * len, 0],
    [0.54 * bend, 0.87 * len, 0],
    [bend, len, 0],
  ];
  sweep(p, c, pts, [width * 0.62, width, width * 0.93, width * 0.74, 0.001], 0.32, 6, 12);
  curveTrim(
    p,
    trim,
    pts.map(([x, y, z], i) => [x + (i === 4 ? 0 : width * 0.29), y, z + 0.25 * width]),
    width * 0.14,
    0.005
  );
  rod(p, '#462637', V(0, -0.45, 0), V(0, 0.215, 0), 0.048, 0.052, 10);
  soft(p, gold, 0, 0.177, 0, width * 1.88, 0.054, 0.105);
  soft(p, gold, 0, -0.444, 0, 0.069, 0.071, 0.068);
}
