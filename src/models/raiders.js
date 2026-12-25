// The roster order is shared by the 3D template cache and the last row of the sprite atlas.
const captains = Object.values(bosses).flat();
const foeIndex = (k, name) => (k === 5 ? 5 + Math.max(0, captains.indexOf(name)) : k);
const raiment = [
  // Cloth, shadow, metal, equipment, headgear.
  ['#e34323', '#401d29', '#eca448', 'dao', 'knot'],
  ['#ff9537', '#572323', '#ffcf6c', 'lance', 'plume'],
  ['#577caa', '#1d3042', '#dae8f4', 'shield', 'helm'],
  ['#b446dc', '#271939', '#efbaff', 'twins', 'hood'],
  ['#8ebf46', '#19463b', '#fed978', 'herb', 'cap'],
  ['#d02d19', '#4e1321', '#ffd15f', 'axe', 'mane'],
  ['#2abdb2', '#172e44', '#acfffa', 'twins', 'hood'],
  ['#ef5729', '#58203a', '#ffcf60', 'dao', 'mask'],
  ['#5a7190', '#202134', '#ffe19e', 'shield', 'horn'],
  ['#41bcac', '#153553', '#e2fffe', 'fan', 'knot'],
  ['#b96cef', '#3a2053', '#ffdc66', 'hammer', 'horn'],
  ['#86c04e', '#163d32', '#fff1b6', 'herb', 'sage'],
  ['#529fef', '#162b4c', '#ffdc93', 'lance', 'plume'],
  ['#ed492b', '#3d1328', '#ffbb64', 'axe', 'mask'],
  ['#b91c2d', '#181323', '#ffe079', 'king', 'crown'],
];
function raiderFace(p, id) {
  const [c, d, t, , style] = raiment[id],
    isBoss = id >= 5;
  const q = group(p, 0, 3.021, 0.037);
  const hair = style === 'sage' ? '#ebefd2' : id === 9 ? '#bde9f8' : '#261f2e',
    skinTone = id === 5 ? '#cd7444' : id === 9 ? '#ffe4cd' : '#f8ad75';
  const covered = ['mask', 'horn', 'crown', 'hood'].includes(style);
  piece(
    q,
    getGeo('hairDome', () => new T.SphereGeometry(1, 22, 14)),
    style === 'hood' ? d : hair,
    0,
    0.154,
    -0.085,
    0.438,
    style === 'cap' || style === 'sage' ? 0.359 : 0.451,
    0.461
  );
  if (style === 'knot' || style === 'mane') {
    loft(
      q,
      hair,
      [
        [0, 0.205, 0.012, 0.417, 0.416],
        [0, 0.322, 0.02, 0.396, 0.394],
        [0, 0.447, -0.004, 0.331, 0.315],
        [0, 0.527, -0.051, 0.246, 0.205],
        [0, 0.58, -0.098, 0.01, 0.01],
      ],
      20
    );
    for (let j of [-1, 1])
      sweep(
        q,
        hair,
        [
          [j * 0.29, 0.323, 0.175],
          [j * 0.347, 0.144, 0.191],
          [j * 0.355, -0.034, 0.183],
          [j * 0.376, -0.152, 0.181],
        ],
        [0.044, 0.076, 0.045, 0.002],
        0.784
      );
  }
  for (let j of [-1, 1]) {
    if (!covered) soft(q, skinTone, j * 0.37, -0.059, 0.081, 0.065, 0.102, 0.058);
  }
  if (covered) {
    loft(
      q,
      style === 'hood' ? c : '#312332',
      [
        [0, -0.437, 0.161, 0.086, 0.166],
        [0, -0.265, 0.153, 0.302, 0.257],
        [0, -0.081, 0.081, 0.39, 0.362, 1.22],
      ],
      12
    );
    if (style !== 'hood')
      for (let j of [-1, 1])
        sweep(
          q,
          t,
          [
            [j * 0.337, -0.076, 0.281],
            [j * 0.136, -0.18, 0.421],
            [j * 0.054, -0.376, 0.386],
          ],
          [0.019, 0.049, 0.003],
          0.61
        );
  }
  if (['mane', 'sage', 'cap', 'knot'].includes(style)) {
    if (style === 'cap' || style === 'sage') {
      loft(
        q,
        style === 'cap' ? '#d4a552' : d,
        [
          [0, 0.11, 0, 0.017, 0.017],
          [0, 0.155, 0, 0.714, 0.714],
          [0, 0.249, 0, 0.698, 0.698],
          [0, 0.419, 0, 0.422, 0.422],
          [0, 0.606, 0, 0.196, 0.196],
          [0, 0.62, 0, 0.01, 0.01],
        ],
        18,
        0.055
      );
      hoop(q, t, 0, 0.197, 0, 0.694, 0.034, Math.PI / 2);
    } else {
      soft(q, hair, 0, 0.538, -0.226, 0.232, 0.241, 0.221);
      tube(q, c, 0, 0.243, -0.032, 0.477, 0.489, 0.145, 22);
      if (isBoss)
        for (let j of [-1, 1])
          for (let i = 0; i < 4; i++) {
            const a = j * (0.282 + i * 0.047);
            sweep(
              q,
              hair,
              [
                [a, 0.333, -0.163],
                [a * 1.36, 0.101, -0.286],
                [a * 1.638, -0.407, -0.493],
                [a * (1.94 + i * 0.122), -0.95 + i * 0.235, -0.875],
              ],
              [0.097, 0.186, 0.149, 0.003],
              0.721
            );
          }
    }
  } else if (style === 'hood') {
    loft(
      q,
      d,
      [
        [0, 0.184, -0.069, 0.495, 0.498],
        [0, 0.419, -0.084, 0.433, 0.397],
        [0, 0.59, -0.188, 0.306, 0.302],
        [0, 0.677, -0.438, 0.027, 0.029],
      ],
      14
    );
    for (let j of [-1, 1]) {
      sweep(
        q,
        d,
        [
          [j * 0.167, 0.429, 0.119],
          [j * 0.38, 0.206, 0.146],
          [j * 0.407, -0.216, 0.182],
          [j * 0.48, -0.542, 0.088],
        ],
        [0.162, 0.148, 0.123, 0.052]
      );
      curveTrim(
        q,
        t,
        [
          [0, 0.277, 0.411],
          [j * 0.304, 0.083, 0.326],
          [j * 0.381, -0.282, 0.298],
        ],
        0.024,
        0.009
      );
    }
  } else {
    loft(
      q,
      d,
      [
        [0, 0.123, 0, 0.507, 0.476],
        [0, 0.247, 0, 0.485, 0.461],
        [0, 0.462, -0.027, 0.39, 0.382],
        [0, 0.583, -0.062, 0.199, 0.207],
        [0, 0.65, -0.079, 0.002, 0.001],
      ],
      16,
      0.049
    );
    tube(q, t, 0, 0.168, 0, 0.504, 0.523, 0.058, 18);
    piece(q, octG, c, 0, 0.207, 0.491, 0.123, 0.165, 0.051);
    for (let j of [-1, 1]) {
      sweep(
        q,
        d,
        [
          [j * 0.339, 0.212, 0.141],
          [j * 0.401, -0.121, 0.079],
          [j * 0.465, -0.391, -0.022],
        ],
        [0.15, 0.169, 0.107],
        1.151
      );
      if (['horn', 'mask', 'crown'].includes(style)) {
        const horn = style === 'horn';
        sweep(
          q,
          t,
          [
            [j * 0.346, 0.194, 0.153],
            [j * 0.538, 0.295, 0.094],
            [j * (horn ? 0.795 : 0.665), 0.489, -0.025],
            [j * (horn ? 0.852 : 0.574), horn ? 0.848 : 0.653, -0.214],
          ],
          [0.139, 0.119, 0.072, 0.004],
          0.714,
          9
        );
      }
    }
    if (style === 'plume' || style === 'helm' || style === 'crown')
      sweep(
        q,
        c,
        [
          [0, 0.519, 0],
          [0, 0.785, -0.171],
          [0, 0.767, -0.502],
          [0, 0.322, -1.037],
        ],
        [0.067, 0.129, 0.124, 0.003],
        1.021,
        8
      );
    if (style === 'crown')
      for (let a = -2; a <= 2; a++) {
        const x = a * 0.131;
        sweep(
          q,
          t,
          [
            [x, 0.186, 0.45],
            [x * 1.329, 0.411, 0.436],
            [x * 1.994, 1.027 - Math.abs(x), 0.123],
          ],
          [0.082, 0.117, 0.001],
          0.441
        );
      }
  }
}
function warhorse(obj, c, t) {
  const p = group(obj),
    coat = '#a9512a',
    mane = '#311f28',
    hide = '#4a2324';
  soft(p, coat, 0, 1.355, -0.046, 0.481, 0.529, 1.142);
  soft(p, coat, 0, 1.416, 0.622, 0.442, 0.536, 0.49);
  soft(p, coat, 0, 1.432, -0.731, 0.495, 0.546, 0.521);
  soft(p, hide, 0, 1.756, -0.138, 0.543, 0.181, 0.645);
  sweep(
    p,
    coat,
    [
      [0, 1.217, 0.629],
      [0, 1.713, 0.833],
      [0, 2.164, 1.011],
      [0, 2.48, 1.321],
    ],
    [0.344, 0.414, 0.29, 0.207],
    1.14,
    10
  );
  sweep(
    p,
    mane,
    [
      [0, 1.684, 0.374],
      [0, 2.119, 0.589],
      [0, 2.53, 0.997],
      [0, 2.589, 1.459],
    ],
    [0.181, 0.163, 0.141, 0.067],
    1.537,
    8
  );
  soft(p, coat, 0, 2.264, 1.555, 0.307, 0.301, 0.561, 0, 0.62);
  soft(p, hide, 0, 2.01, 1.923, 0.218, 0.194, 0.249, 0, 0.62);
  for (const j of [-1, 1]) {
    sweep(
      p,
      coat,
      [
        [j * 0.178, 2.428, 1.277],
        [j * 0.211, 2.641, 1.266],
        [j * 0.283, 2.824, 1.224],
      ],
      [0.071, 0.092, 0.006],
      0.579
    );
    ball(p, mane, j * 0.276, 2.364, 1.591, 0.041, 0.059, 0.068);
    ball(p, t, j * 0.296, 2.384, 1.613, 0.017, 0.022, 0.024);
    curveTrim(
      p,
      hide,
      [
        [j * 0.167, 2.519, 1.24],
        [j * 0.317, 2.246, 1.438],
        [j * 0.224, 2.042, 1.85],
      ],
      0.043,
      0.036
    );
    curveTrim(
      p,
      t,
      [
        [j * 0.224, 2.042, 1.844],
        [j * 0.342, 1.884, 1.29],
        [j * 0.397, 2.131, 0.604],
      ],
      0.027,
      0.023
    );
    soft(p, c, j * 0.451, 1.415, -0.136, 0.079, 0.328, 0.458);
    sweep(
      p,
      ink,
      [
        [j * 0.186, 1.908, -0.152],
        [j * 0.465, 1.79, 0.051],
        [j * 0.564, 1.514, 0.183],
        [j * 0.551, 1.11, 0.063],
      ],
      [0.174, 0.165, 0.148, 0.111],
      1.06,
      8
    );
    soft(p, hide, j * 0.562, 1.26, 0.099, 0.127, 0.259, 0.137);
    soft(p, hide, j * 0.558, 1.052, 0.145, 0.144, 0.111, 0.258);
    // Diagonal pairs move together. Every hoof pivots below its own shoulder or hip.
    for (let end of [-1, 1]) {
      const legs = limb(
        obj,
        end === 1 ? (j < 0 ? 'left' : 'right') : j < 0 ? 'hindA' : 'hindB',
        0,
        1.31,
        end * 0.754
      );
      const x = j * end * 0.257,
        z = 0;
      sweep(
        legs,
        coat,
        [
          [x, 0.267, z],
          [x, -0.158, z],
          [x, -0.561, z - end * 0.14],
          [x, -0.979, z],
          [x, -1.193, z - 0.032],
        ],
        [0.178, 0.189, 0.116, 0.073, 0.098],
        1.104,
        7
      );
      soft(legs, mane, x, -1.21, z + 0.048, 0.114, 0.104, 0.154);
      merge(legs, true, true);
    }
  }
  sweep(
    p,
    mane,
    [
      [0, 1.601, -1.023],
      [0, 1.533, -1.433],
      [0, 1.049, -1.799],
      [0.132, 0.782, -2.169],
    ],
    [0.082, 0.183, 0.148, 0.003],
    1.193,
    8
  );
  merge(p, true, true);
}
function enemyKit(hand, id, j) {
  const [c, d, t, kind] = raiment[id],
    pal = [d, t, c, '#effaff'];
  if (j < 0) {
    if (kind === 'shield' || kind === 'king') {
      mountGear(hand, 'shield', pal, -0.079, 0, 0.126, kind === 'king' ? 3.06 : 3.436, 0, 0.224);
      soft(hand, t, -0.096, 0, 0.293, 0.139, 0.139, 0.067);
    }
    if (kind !== 'twins') return;
  }
  hand.rotation.z = -j * (kind === 'axe' ? 0.56 : kind === 'fan' ? 0.79 : kind === 'hammer' ? 0.431 : 0.281);
  if (kind === 'shield' || kind === 'lance') {
    mountGear(hand, 'spear', pal, 0, -1.492, 0, 5.774, 0.081).scale.set(
      1.874,
      id === 1 ? 6.92 : 5.774,
      1.874
    );
    sweep(
      hand,
      '#cb2815',
      [
        [0, 0.966, 0],
        [0.144, 0.742, -0.143],
        [0.256, 0.536, -0.306],
      ],
      [0.068, 0.098, 0.003],
      0.442
    );
  } else if (kind === 'axe') {
    mountGear(hand, 'axe', pal, 0, -0.331, 0, 1.296, 0, 0.55);
    rod(hand, d, V(0, -1.29, 0), V(0, -0.521, 0), 0.071, 0.076);
  } else if (kind === 'hammer') {
    tube(hand, d, 0, 0.231, 0, 0.072, 0.086, 2.263);
    const barrel = group(hand, 0, 1.173, 0);
    barrel.rotation.z = Math.PI / 2;
    tube(barrel, c, 0, 0, 0, 0.331, 0.331, 1.051, 10);
    for (let i of [-1, 1]) {
      tube(barrel, t, 0, i * 0.398, 0, 0.36, 0.36, 0.122, 10);
      soft(barrel, d, 0, i * 0.524, 0, 0.311, 0.116, 0.311);
    }
  } else if (kind === 'fan') {
    for (let i = -5; i <= 5; i++) {
      const rib = group(hand);
      rib.rotation.z = i * 0.176;
      sweep(
        rib,
        i % 2 ? c : '#edffec',
        [
          [0, 0, 0],
          [0, 0.595, 0],
          [0, 0.976, -0.053],
          [0, 1.228, -0.123],
        ],
        [0.026, 0.15, 0.136, 0.01],
        0.256
      );
      tube(rib, t, 0, 0.281, 0, 0.014, 0.021, 0.636, 5);
    }
  } else if (kind === 'herb') {
    sweep(
      hand,
      '#835226',
      [
        [0, -1.781, 0],
        [0, 0.853, 0],
        [0.154, 1.262, 0],
        [0, 1.546, 0],
        [-0.204, 1.495, 0],
      ],
      [0.047, 0.053, 0.097, 0.073, 0.013],
      1,
      8
    );
    soft(hand, '#a0f158', -0.112, 1.249, 0, 0.144, 0.166, 0.14);
    if (id >= 5) hoop(hand, t, -0.045, 1.276, 0, 0.361, 0.037);
  } else {
    hand.rotation.x = kind === 'twins' ? 1.981 : 0.218;
    crescent(
      hand,
      id === 14 ? '#ff6846' : '#c7eaff',
      kind === 'twins' ? 1.156 : id >= 5 ? 2.19 : 1.626,
      j * 0.416,
      id >= 5 ? 0.181 : 0.135,
      t
    );
  }
}
function raider(obj, k, id) {
  const [c, d, t, kind] = raiment[id],
    boss = k === 5,
    riding = k === 1,
    heavy = [2, 5, 8, 10, 13, 14].includes(id);
  const p = limb(obj, 'body', 0, riding ? 0.849 : 0, 0);
  if (riding) {
    warhorse(obj, c, t);
    p.scale.setScalar(0.791);
  }
  tunic(p, heavy ? d : c, heavy ? 0.453 : 0.382, heavy ? 0.604 : 0.498);
  const hem = riding ? 1.27 : kind === 'herb' ? 0.404 : boss ? 0.569 : 0.869;
  const size = heavy ? 0.765 : 0.638;
  loft(
    p,
    d,
    [
      [0, hem, -0.103, size, size * 0.832, 0.874, 0.116],
      [0, hem + 0.117, -0.064, size - 0.014, size * 0.811, 1.19, 0.114],
      [0, 1.517, 0, 0.429, 0.375],
      [0, 1.721, 0, 0.421, 0.352],
    ],
    14,
    0.096
  );
  loft(
    p,
    t,
    [
      [0, hem + 0.045, -0.103, size + 0.015, size * 0.832 + 0.021, 1, 0.116],
      [0, hem + 0.103, -0.077, size + 0.015, size * 0.832 + 0.021, 1, 0.115],
    ],
    14,
    0.096
  );
  tube(p, d, 0, 1.568, 0, 0.469, 0.488, 0.195, 14);
  soft(p, t, 0, 1.569, 0.457, 0.128, 0.106, 0.059);
  for (let j of [-1, 1]) {
    const x = j * 0.333;
    sweep(
      p,
      heavy ? c : d,
      [
        [x, 2.426, 0.187],
        [x * 0.603, 2.22, 0.366],
        [-x * 0.721, 1.621, 0.39],
      ],
      [0.122, 0.088, 0.067],
      0.456
    );
    if (heavy || boss)
      for (let i = 0; i < 3; i++) {
        const h = 1.742 + i * 0.159;
        curveTrim(
          p,
          i === 2 ? t : c,
          [
            [0, h, 0.413],
            [j * 0.271, h + 0.038, 0.379],
            [j * 0.475, h + 0.093, 0.183],
          ],
          0.035,
          0.018
        );
      }
    if (boss) {
      sweep(
        p,
        d,
        [
          [x, 2.442, -0.183],
          [x * 1.431, 2.14, -0.499],
          [x * 1.762, 1.311, -0.641],
          [x * 2.993, 0.456, -1.246],
        ],
        [0.169, 0.42, 0.568, 0.176],
        0.328,
        10
      );
      curveTrim(
        p,
        c,
        [
          [x, 2.482, -0.237],
          [x * 2.405, 2.086, -0.465],
          [x * 3.262, 1.273, -0.618],
          [x * 3.248, 0.453, -1.206],
        ],
        0.062,
        0.047
      );
      if (id === 14) {
        const flag = group(p, j * 0.544, 2.032, -0.683);
        flag.rotation.z = -j * 0.346;
        tube(flag, t, 0, 0.371, 0, 0.026, 0.032, 2.871);
        for (let i = 0; i < 5; i++) {
          const y = 1.662 - i * 0.19;
          sweep(
            flag,
            i === 0 || i === 4 ? c : d,
            [
              [0, y, 0],
              [j * 0.367, y - 0.012, -0.113],
              [j * 0.824, y + 0.061, -0.347],
              [j * (i === 2 ? 0.743 : 1.109), y + 0.026 - i * 0.071, -0.718],
            ],
            [0.113, 0.174, 0.123, 0.016],
            0.316
          );
        }
      }
    }
  }
  if (!riding) {
    // Split skirt panels, ties and a girdle. Keep the swinging boots visible.
    for (const j of [-1, 1]) {
      const x = j * (heavy ? 0.219 : 0.193);
      const panel = [
        [x, 1.546, 0.38],
        [x * 1.199, 1.281, 0.39],
        [x * 1.506, hem + 0.079, 0.411],
        [x * 1.728, hem - 0.133, 0.456],
      ];
      sweep(p, c, panel, [0.064, 0.135, 0.113, 0.003], 0.36);
      if (boss)
        curveTrim(
          p,
          t,
          panel.map(([x, y, z]) => [x, y, z + 0.044]),
          0.023,
          0.009
        );
    }
  }
  if (kind === 'herb') {
    const basket = group(p, 0, 2.061, -0.525);
    basket.rotation.x = -0.311;
    tube(basket, '#966134', 0, 0, 0, 0.64, 0.437, 1.048, 12);
    for (let i = 0; i < 4; i++)
      tube(basket, t, 0, -0.404 + i * 0.294, 0, 0.467 + 0.061 * i, 0.467 + 0.061 * i, 0.046, 12);
    for (let i = -3; i <= 3; i++)
      sweep(
        basket,
        i % 2 ? c : '#478445',
        [
          [i * 0.096, 0.392, 0],
          [i * 0.19, 0.83, 0.048],
          [i * 0.283, 1.363 - Math.abs(i) * 0.095, -0.036],
        ],
        [0.046, 0.161, 0.002],
        0.37
      );
  }
  loft(
    p,
    c,
    [
      [0, 2.337, 0, 0.428, 0.364, 0.732, 0.091],
      [0, 2.497, 0, 0.417, 0.413, 1.14, -0.071],
      [0, 2.688, 0, 0.285, 0.313, 1, 0.063],
    ],
    14
  );
  merge(p, true, true);
  attachFace(p, id + 6, (parts) => raiderFace(parts, id));
  for (let j of [-1, 1]) {
    if (!riding) trousers(obj, j, k, d, true);
    const q = limb(p, j < 0 ? 'off' : 'hand', j * (heavy ? 0.54 : 0.469), 2.329, 0);
    const h = sleevedArm(q, j, heavy ? c : d, kind === 'twins' ? ink : skin, true);
    if (heavy || boss || riding) folds(q, j, heavy ? c : d, t, heavy ? 1.294 : 1);
    enemyKit(h, id, j);
    merge(q, true, true);
  }
  const silk = limb(p, 'silk', 0, 2.513, -0.32);
  for (let j of [-1, 1])
    streamer(
      silk,
      j,
      c,
      k === 3 || riding ? 2.139 : 1.384,
      boss ? 1.302 : 0.69,
      boss ? 1.31 : 0.472,
      boss ? t : null
    );
  merge(silk, true, true);
  march(rig(obj), k, 0, 0);
}
function march(m, k, step, phase, hurt = 0) {
  const w = Math.sin(step),
    bob = Math.sin(phase),
    riding = k === 1,
    brace = k === 2 || k === 5;
  m.body.rotation.x = (k === 3 ? 0.177 : 0.037) - hurt * 1.73;
  m.body.rotation.y = (riding ? 0.022 : brace ? 0.063 : 0.112) * w;
  m.body.position.z = -hurt * 1.17;
  m.body.position.y = riding ? 0.849 + 0.061 * Math.cos(step * 2) : 0;
  const swing = riding ? 0.392 : brace ? 0.347 : 0.51;
  m.left.position.y = riding ? 1.31 + Math.max(0, 0.112 * w) : 1.36;
  m.right.position.y = riding ? 1.31 + Math.max(0, -0.112 * w) : 1.36;
  m.left.rotation.x = w * swing;
  m.right.rotation.x = -w * swing;
  if (riding) {
    m.hindA.rotation.x = m.left.rotation.x;
    m.hindA.position.y = m.left.position.y;
    m.hindB.rotation.x = m.right.rotation.x;
    m.hindB.position.y = m.right.position.y;
  }
  m.hand.rotation.set(
    w * (brace || riding ? 0.066 : 0.173) + (riding ? 0.638 : 0) + bob * 0.034,
    k === 3 ? 0.69 : riding ? -0.187 : 0.162,
    k === 4 ? -0.098 : 0.079
  );
  m.off.rotation.set(
    -w * (brace || riding ? 0.081 : 0.386) + (brace ? -0.113 : 0.214),
    riding ? 0.561 : k === 3 ? -0.66 : 0.062,
    -0.081
  );
  expressionRig(m, phase, Math.min(1, hurt * 12), true);
  m.silk.rotation.y = 0.159 * Math.sin(phase * 2) + 0.086 * w;
  m.silk.rotation.x = bob * 0.112;
}
