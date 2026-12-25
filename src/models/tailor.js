// Lofted cross-sections for faces, folded cloth and tapered locks. Bake them into the existing rigs.
const figureMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
function loft(parent, colour, sections, sides = 12, fold = 0) {
  const pos = [],
    idx = [],
    shade = [];
  for (let i = 0; i < sections.length; i++) {
    const [x, y, z, w, d, light = 1, lean = 0] = sections[i];
    for (let j = 0; j < sides; j++) {
      const a = (j * tau) / sides,
        dx = Math.sin(a),
        dz = Math.cos(a),
        ruffle = j % 2 ? 1 - fold : 1;
      pos.push(x + dx * w * ruffle, y + lean * dx, z + dz * d * ruffle);
      shade.push(light * (0.89 + 0.14 * dz) * (j % 2 ? 1 - fold * 1.34 : 1));
      if (i) {
        const l = (i - 1) * sides + j,
          r = (i - 1) * sides + ((j + 1) % sides);
        idx.push(l, r, l + sides, r, r + sides, l + sides);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tone', new T.Float32BufferAttribute(shade, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return piece(parent, geo, colour, 0, 0, 0);
}
function curveTrim(p, c, points, thickness = 0.023, end = 0.008) {
  sweep(p, c, points, [thickness, end], 1, 5);
}
function sculptHead(p, k) {
  const hair = ['', '#dbeafa', '#332039', '#162638', '#492621', '#28213b'][k],
    bright = ['', '#ffffff', '#673a59', '#366278', '#834329', '#67538d'][k];
  const skin = ['#ffbf8e', '#ffd4af', '#ffdacf', '#edab85', '#e3a26d', '#ffcb9c'][k];
  for (let j of [-1, 1]) {
    soft(p, skin, j * 0.584, 2.245, 0.114, 0.106, 0.164, 0.087, -j * 0.23);
    if ([0, 2, 5].includes(k)) {
      hoop(p, gold, j * 0.641, 2.114, 0.174, 0.072, 0.016, 0, 0.38 * j);
      if (k) {
        rod(p, gold, V(j * 0.641, 2.091, 0.175), V(j * 0.65, 1.849, 0.172), 0.014, 0.009);
        soft(p, k === 2 ? '#fc5282' : '#ac8af3', j * 0.65, 1.828, 0.173, 0.037, 0.091, 0.041);
      }
    }
  }
  if (!k) return;
  // Curved locks fan from an off-centre part. The frontal hairline is independent of the skull.
  const curl = (curve, w, depth = 0.58) => {
    const radii = [0.014, w * 0.83, w, w * 0.76, w * 0.356, 0.002];
    sweep(p, hair, curve, radii, depth, 8, 14);
    const strand = curve.map(([x, y, z], i) => [x + 0.014, y + 0.016, z + depth * radii[i] * 0.994]);
    sweep(p, bright[k], strand, [0.002, 0.009, 0.009, 0.006, 0.003, 0.001], 0.71, 4, 14);
  };
  for (let j of [-1, 1]) {
    curl(
      [
        [0.024, 3.148, 0.078],
        [0.292 * j, 2.972, 0.384],
        [0.496 * j, 2.673, 0.45],
        [0.564 * j, 2.322, 0.381],
        [0.587 * j, 1.929, 0.377],
        [0.784 * j, k === 4 ? 1.774 : 1.503, 0.294],
      ],
      0.117,
      0.848
    );
    const lo = [0, 0.24, 0.03, -0.12, 0.19, -0.13][k];
    curl(
      [
        [lo, 3.128, 0.19],
        [j * 0.233 + lo * 0.673, 3.02, 0.427],
        [j * 0.366, 2.816, 0.558],
        [j * 0.511, 2.61, 0.539],
        [j * 0.603, 2.366, 0.399],
        [j * 0.729, 2.071, 0.321],
      ],
      0.145
    );
    curl(
      [
        [j * 0.075, 3.12, 0.263],
        [j * 0.203, 2.913, 0.529],
        [j * 0.328, 2.693, 0.59],
        [j * 0.465, 2.534, 0.54],
        [j * 0.49, 2.236, 0.488],
        [j * 0.554, 2.113, 0.404],
      ],
      0.072
    );
    if (k !== 4 && k !== 3)
      curl(
        [
          [j * 0.064, 3.139, -0.146],
          [j * 0.42, 2.793, -0.317],
          [j * 0.552, 2.172, -0.36],
          [j * 0.661, 1.469, -0.612],
          [j * 0.893, 0.963, -0.79],
          [j * 1.266, 0.568, -1.043],
        ],
        0.252,
        0.647
      );
    if (k === 2) {
      curveTrim(
        p,
        gold,
        [
          [j * 0.531, 2.814, 0.496],
          [j * 0.345, 2.75, 0.644],
          [j * 0.084, 2.644, 0.717],
        ],
        0.012,
        0.006
      );
      soft(p, gold, j * 0.315, 2.728, 0.654, 0.031, 0.042, 0.032);
    }
  }
  if (k === 2) {
    for (let n = -2; n <= 2; n++)
      curl(
        [
          [0.037 * n, 3.128, 0.068],
          [0.079 * n, 3, 0.381],
          [0.108 * n, 2.874, 0.608],
          [0.117 * n, 2.678, 0.681],
          [0.119 * n, 2.581, 0.702],
          [0.16 * n - 0.059, 2.468 + Math.abs(n) * 0.032, 0.706],
        ],
        0.118
      );
    for (let j of [-1, 1])
      curl(
        [
          [0, 3.143, 0.22],
          [j * 0.094, 3.013, 0.411],
          [j * 0.154, 2.879, 0.568],
          [j * 0.232, 2.736, 0.654],
          [j * 0.375, 2.616, 0.642],
          [j * 0.478, 2.501, 0.569],
        ],
        0.104
      );
  } else {
    const s = k === 1 ? -1 : 1;
    curl(
      [
        [s * 0.364, 3.047, 0.169],
        [s * 0.276, 2.962, 0.451],
        [s * 0.107, 2.797, 0.632],
        [-s * 0.142, 2.654, 0.694],
        [-s * 0.364, 2.517, 0.583],
        [-s * 0.527, k === 3 ? 2.217 : 2.332, 0.427],
      ],
      k === 4 ? 0.104 : 0.143
    );
    curl(
      [
        [s * 0.314, 3.069, 0.319],
        [s * 0.297, 2.962, 0.466],
        [s * 0.169, 2.792, 0.698],
        [s * 0.041, 2.657, 0.724],
        [-s * 0.096, 2.508, 0.707],
        [-s * 0.116, k === 1 ? 2.422 : 2.269, 0.684],
      ],
      0.056
    );
    if (k === 3 || k === 5)
      for (let j of [-1, 1]) {
        sweep(
          p,
          hair,
          [
            [0, 3.29, -0.238],
            [0.408 * s, 3.521, -0.578],
            [0.803 * s, 3.231, -0.876],
            [1.16 * s, 2.644, -1.289],
            [s * (1.571 + j * 0.235), 2.23 + j * 0.263, -1.547],
          ],
          [0.111, 0.216, 0.249, 0.144, 0.004],
          0.818,
          9,
          14
        );
      }
  }
}

// Split outer coat with a waved brocade hem, belt knot and side pendants.
function schoolDress(p, k, lv, colour, dark) {
  const long = [1, 2, 5].includes(k),
    trim = lv >= 5 ? '#ffe092' : '#f5be69',
    silk = ['#d83f1b', '#edf9ff', '#ffeff2', '#23485b', '#651e18', '#f7eafa'][k],
    hem = long ? 0.183 : 0.53;
  loft(
    p,
    dark,
    [
      [0, hem - 0.02, -0.062, 0.71, 0.66],
      [0, hem + 0.15, -0.042, 0.69, 0.64],
      [0, 1.09, 0, 0.46, 0.53],
      [0, 1.34, 0, 0.42, 0.41],
    ],
    20,
    0.094
  );
  const flare = [0.87, 0.965, 1.07, 0.814, 0.817, 0.923][k];
  for (const j of [-1, 1]) {
    const at = (v, t, offset = 0) => {
      const phase = 0.15 + v * 2.98,
        fold = Math.sin(v * 23 + t * 0.83) * 0.048;
      const d = 0.47 * (1 - t) + flare * t + fold * t + offset;
      return [
        j * Math.sin(phase) * d + (j * 0.14 - 0.11) * t * t,
        1.172 - t * (1.12 - hem + v * 0.17) + t * t * 0.081 * Math.sin(v * 8 + j),
        Math.cos(phase) * d * 0.94 - 0.31 * t * t * v,
      ];
    };
    const points = [],
      triangles = [],
      tones = [];
    for (let l = 0; l <= 5; l++)
      for (let i = 0; i <= 18; i++) {
        const v = i / 18,
          t = l / 5;
        points.push(...at(v, t));
        tones.push(0.82 + 0.16 * Math.cos(v * 23 + t * 0.83) + t * 0.16);
        if (i && l) {
          const a = l * 19 + i;
          const face = [a - 20, a - 19, a, a - 20, a, a - 1];
          triangles.push(...(j < 0 ? face : face.reverse()));
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('tone', new T.Float32BufferAttribute(tones, 1));
    geo.setIndex(triangles);
    geo.computeVertexNormals();
    piece(p, geo, j < 0 ? dark : colour, 0, 0, 0);
    for (const t of [0.91, 1]) {
      const pts = Array.from({ length: 16 }, (_, i) => at(i / 15, t, 0.014));
      curveTrim(p, t === 1 ? trim : silk, pts, 0.024, 0.02);
    }

    if (lv >= 3) {
      const brocade = [0.06, 0.15, 0.25, 0.32, 0.47];
      for (const x of brocade) {
        const y = 0.77 - 0.082 * Math.sin(x * 13);
        const [a, b, c] = at(x, y, 0.032);
        piece(p, octG, x === 0.25 ? trim : silk, a, b, c, 0.044, 0.085, 0.042, 0, 0, -j * 0.29);
      }
    }
    curveTrim(
      p,
      trim,
      [0, 0.3, 0.6, 1].map((t) => at(0, t, 0.018)),
      0.035,
      0.024
    );
    const inset = group(p, 0.325 * j, 1.41, 0.26);
    loft(
      inset,
      silk,
      [
        [j * 0.17, -0.97, 0.39, 0.008, 0.02],
        [j * 0.115, -0.69, 0.34, 0.123, 0.046],
        [j * 0.03, -0.35, 0.24, 0.106, 0.035],
        [0, -0.11, 0.16, 0.092, 0.038],
      ],
      6
    );
    for (let i = 0; i < 3; i++)
      piece(p, octG, i === 1 ? colour : trim, j * 0.425, 0.93 - i * 0.127, 0.51, 0.058, 0.07, 0.04);
    // Stand-up collar with two raised lapels.
    curveTrim(
      p,
      silk,
      [
        [j * 0.391, 1.891, 0.312],
        [j * 0.235, 1.658, 0.502],
        [-j * 0.18, 1.284, 0.502],
      ],
      0.092,
      0.047
    );
    curveTrim(
      p,
      trim,
      [
        [j * 0.451, 1.892, 0.34],
        [j * 0.274, 1.639, 0.535],
        [-j * 0.116, 1.273, 0.54],
      ],
      0.029,
      0.023
    );
  }
  if (k === 0 || k === 4) {
    const col = k === 0 ? '#ae2b18' : '#734024';
    for (const [x, h] of [
      [0, 0.13],
      [0.06, 0.024],
      [-0.06, 0.023],
    ]) {
      curveTrim(
        p,
        x === 0 ? col : trim,
        [
          [-0.42 + x, 1.857, 0.373],
          [-0.189 + x, 1.615, 0.547],
          [0.262 + x, 1.285, 0.516],
        ],
        h,
        h * 0.91
      );
    }
  }
  tube(p, '#281e32', 0, 1.194, 0, 0.517, 0.54, 0.169, 14);
  for (const y of [1.103, 1.274]) tube(p, trim, 0, y, 0, 0.558, 0.56, 0.031, 16);
  piece(p, octG, trim, 0, 1.211, 0.578, 0.215, 0.17, 0.08);
  piece(p, octG, colour, 0, 1.213, 0.633, 0.133, 0.109, 0.058);
  curveTrim(
    p,
    trim,
    [
      [0.12, 1.18, 0.571],
      [0.28, 0.95, 0.594],
      [0.425, 1.12, 0.45],
    ],
    0.018,
    0.018
  );
  piece(p, octG, k === 4 ? '#ff9749' : '#61cfad', 0.29, 0.857, 0.623, 0.085, 0.14, 0.052);
  for (let i = -1; i <= 1; i++)
    rod(p, i ? dark : trim, V(0.29, 0.778, 0.64), V(0.36 + i * 0.058, hem + 0.101, 0.76), 0.018, 0.026, 4);
}
function boot(leg, j, k) {
  const sole = '#221923',
    piping = k === 1 || k === 2 ? '#fff6dc' : '#d6a657';
  leg.rotation.y = j * 0.24;
  loft(
    leg,
    sole,
    [
      [0, -0.956, 0.11, 0.01, 0.01],
      [0, -0.946, 0.116, 0.198, 0.347],
      [0, -0.824, 0.123, 0.205, 0.351],
      [0, -0.73, 0.088, 0.199, 0.277],
      [0, -0.604, 0, 0.174, 0.172],
      [0, -0.443, 0, 0.23, 0.217],
    ],
    10
  );
  for (const y of [-0.643, -0.51]) tube(leg, piping, 0, y, 0, 0.217, 0.196, 0.043, 10);
  piece(leg, octG, piping, 0, -0.748, 0.334, 0.103, 0.062, 0.097);
}

function sleeveEnd(arm, k, j, colour, dark, lv) {
  const long = k === 1 || k === 2 || k === 5;
  const silk = k === 2 ? '#ffe0ec' : k === 1 ? '#d9f7ff' : '#f9debe';
  if (long) {
    const h = k === 2 ? 1.18 : k === 1 ? 0.93 : 0.64;
    loft(
      arm,
      k === 5 ? dark : silk,
      [
        [j * 0.46, -0.39 - h, -0.184, 0.01, 0.016],
        [j * 0.378, -0.31 - h, -0.043, 0.159, 0.141],
        [j * 0.263, -0.736, 0.179, 0.246, 0.221],
        [j * 0.196, -0.41, 0.291, 0.253, 0.294],
        [j * 0.073, -0.16, 0.16, 0.228, 0.19],
      ],
      10,
      0.11
    );
    curveTrim(
      arm,
      colour,
      [
        [j * 0.39, -0.24, 0.451],
        [j * 0.434, -0.79, 0.248],
        [j * 0.46, -0.39 - h, -0.184],
      ],
      0.06,
      0.02
    );
  }
  for (let i = 0; i < 2; i++) {
    const z = 0.555 + i * 0.125;
    rod(arm, i ? dark : gold, V(j * 0.19, -0.4, z), V(j * 0.19, -0.4, z + 0.063), 0.208, 0.205, 10);
  }

  const glove = k === 3 ? '#203231' : '#ffbe90';
  for (let i = 0; i < 3; i++) ball(arm, glove, j * (0.113 + 0.083 * i), -0.421, 0.913, 0.064, 0.085, 0.068);
  ball(arm, glove, j * 0.073, -0.298, 0.806, 0.082, 0.094, 0.098);
  if (lv >= 5) piece(arm, octG, colour, j * 0.196, -0.18, 0.451, 0.12, 0.072, 0.162);
}
