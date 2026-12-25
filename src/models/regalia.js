// Rank pieces are merged into the same rigid parts as the base model.
const regalia = [
  [
    '布衣行者',
    '赤缎袈裟',
    '九环禅杖',
    '金刚念珠',
    '护法宝冠',
    '日轮法相',
    '梵火袈裟',
    '护法天轮',
    '须弥狮吼',
  ],
  [
    '清风剑客',
    '流云披风',
    '玄冰长剑',
    '双剑剑匣',
    '太清道冠',
    '七星剑阵',
    '星河鹤氅',
    '玄天剑印',
    '太极归元',
  ],
  [
    '素心弟子',
    '绯红飘带',
    '冰莲法杖',
    '蝶翼披帛',
    '玉莲花冠',
    '霜华千瓣',
    '流霞霓裳',
    '冰魄莲心',
    '月照寒江',
  ],
  [
    '青衣弩手',
    '暗影斗篷',
    '双翼机弩',
    '翡翠箭匣',
    '夜枭面盔',
    '孔雀翎阵',
    '玄羽披风',
    '暗星机翼',
    '暴雨天罗',
  ],
  [
    '布衣游侠',
    '赤焰披挂',
    '盘龙拳套',
    '双结酒葫芦',
    '金鳞斗笠',
    '火龙双旗',
    '赤焰战袍',
    '双龙金印',
    '龙战于野',
  ],
  [
    '白衣剑士',
    '紫绶披风',
    '破云重剑',
    '紫晶剑匣',
    '凌云凤冠',
    '天剑双翼',
    '青霄披挂',
    '紫电剑魂',
    '天外飞仙',
  ],
];
const silkLining = ['#bb351a', '#ecfbff', '#ffeaf1', '#17354a', '#712325', '#f3ebff'];
const robeShadow = ['#a64218', '#23478c', '#a32959', '#11605e', '#922d20', '#50318b'];
function flower(p, x, y, z, c, r) {
  const q = group(p, x, y, z);
  for (let a = 0; a < 6; a++) {
    const t = (a * tau) / 6;
    soft(q, c, Math.sin(t) * r * 0.62, Math.cos(t) * r * 0.62, 0, r * 0.33, r * 0.59, r * 0.23, -t);
  }
  soft(q, gold, 0, 0, r * 0.22, r * 0.365, r * 0.365, r * 0.28);
}
function headdress(p, k, lv, c, dark) {
  const head = group(p, 0, 1.45, 0.032);
  head.scale.set(0.607, 0.668, 0.637);
  sculptHead(head, k);
  const hair = ['', '#d4e8ff', '#332039', '#162638', '#492621', '#28213b'][k];
  if (k) {
    piece(
      head,
      getGeo('hairDome', () => new T.SphereGeometry(1, 22, 14)),
      hair,
      0,
      2.62,
      -0.136,
      0.729,
      0.644,
      0.742
    );
    if (k !== 4) {
      soft(head, hair, 0, 3.161, -0.253, 0.311, 0.355, 0.328);
      tube(head, gold, 0, 3.201, -0.247, 0.32, 0.32, 0.065, 14);
      rod(head, gold, V(-0.551, 3.12, -0.26), V(0.54, 3.31, -0.25), 0.028, 0.036);
    }
    if (k === 3) {
      loft(
        head,
        '#102537',
        [
          [0, 1.655, 0.115, 0.278, 0.346],
          [0, 1.84, 0.158, 0.572, 0.63],
          [0, 2.137, 0.081, 0.705, 0.716, 1.25],
          [0, 2.176, 0.066, 0.636, 0.668],
        ],
        16
      );
      curveTrim(
        head,
        c,
        [
          [-0.661, 2.151, 0.267],
          [-0.431, 2.148, 0.644],
          [0, 2.153, 0.802],
          [0.431, 2.148, 0.644],
          [0.661, 2.151, 0.267],
        ],
        0.016,
        0.016
      );
    }
    if (k === 2) for (const j of [-1, 1]) flower(head, j * 0.656, 2.907, 0.203, c, 0.259);
    if (k === 4) {
      loft(
        head,
        '#c98941',
        [
          [0, 2.748, 0, 0.01, 0.01],
          [0, 2.773, 0, 1.24, 1.24, 0.68],
          [0, 2.831, 0, 1.234, 1.234],
          [0, 3.124, 0, 0.548, 0.548],
          [0, 3.319, 0, 0.189, 0.189],
          [0, 3.329, 0, 0.002, 0.002],
        ],
        32,
        0.03
      );
      hoop(head, lv >= 5 ? gold : dark, 0, 2.801, 0, 1.218, 0.042, Math.PI / 2);
      tube(head, dark, 0, 3.298, 0, 0.132, 0.311, 0.124, 18);
      if (lv >= 5)
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          curveTrim(
            head,
            gold,
            [
              [0.144 * Math.sin(a), 3.35, 0.144 * Math.cos(a)],
              [0.602 * Math.sin(a), 3.114, 0.602 * Math.cos(a)],
              [1.228 * Math.sin(a), 2.835, 1.228 * Math.cos(a)],
            ],
            0.032,
            0.016
          );
        }
    }
  }
  if (lv >= 5 && k !== 4) {
    const y = k ? 2.745 : 2.615;
    tube(head, gold, 0, y, -0.04, 0.74, 0.751, 0.079, 24);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.376,
        h = (i === 0 ? 0.576 : 0.295) + (lv >= 8 ? 0.201 : 0);
      const q = group(head, 0.7 * Math.sin(a), y, 0.7 * Math.cos(a) - 0.031);
      q.rotation.y = a;
      q.rotation.z = -i * 0.139;
      sweep(
        q,
        gold,
        [
          [0, -0.017, 0],
          [0, h * 0.47, 0.06],
          [0, h, 0.115],
        ],
        [0.078, 0.136, 0.006],
        0.31
      );
      soft(q, i === 0 ? dark : c, 0, h * 0.364, 0.104, 0.074, h * 0.218, 0.041);
    }
    if (k === 2) flower(head, 0, 3.324, 0.311, '#ffe1e8', 0.309);
  }
}
function mantle(p, k, lv, c, dark) {
  const lining = silkLining[k],
    trim = lv >= 7 ? '#ffdc86' : gold;
  if (k === 0) {
    for (let i = -6; i <= 6; i++) {
      const a = i * 0.237;
      soft(
        p,
        i === 0 ? gold : '#702d19',
        0.477 * Math.sin(a),
        2.51 - 0.585 * Math.cos(a),
        0.135 + 0.369 * Math.cos(a),
        0.073,
        0.073,
        0.073
      );
    }
  }
  if (lv >= 2) {
    loft(
      p,
      k === 0 ? '#cc3c1b' : dark,
      [
        [0, 2.31, -0.011, 0.399, 0.376, 0.84, 0.064],
        [0, 2.421, 0, 0.457, 0.385, 1, -0.048],
        [0, 2.59, -0.047, 0.363, 0.341, 1.23, 0.059],
        [0, 2.643, -0.022, 0.24, 0.241],
      ],
      20,
      0.058
    );
    for (let j of [-1, 1]) {
      const ends = lv >= 7 ? 1.388 : 1.11;
      const seams = [
        [j * 0.214, 2.476, -0.256],
        [j * 0.492, 2.051, -0.484],
        [j * 0.552, 1.43, -0.721],
        [j * (ends - 0.298), 0.899, -1.032],
        [j * ends, lv >= 7 ? 0.242 : 0.551, -1.548],
      ];
      sweep(p, lv >= 7 ? c : dark, seams, [0.178, 0.367, 0.517, 0.504, 0.039], 0.217, 10, 12);
      curveTrim(
        p,
        trim,
        seams.map(([x, y, z], i) => [x + j * [0.12, 0.29, 0.435, 0.425, 0][i], y, z + 0.046]),
        0.029,
        0.017
      );
    }
  }
  if (lv >= 4) {
    if (k === 0) {
      for (let i = 0; i < 13; i++) {
        const a = i * 0.248;
        soft(
          p,
          i % 4 === 0 ? gold : '#923217',
          -0.495 * Math.cos(a),
          2.457 - 0.987 * Math.sin(a),
          0.291 + 0.209 * Math.sin(a),
          0.114,
          0.114,
          0.114
        );
      }
    } else if (k === 1 || k === 5) {
      for (let j of [-1, 1]) {
        const sheath = group(p, j * 0.698, 2.526, -0.456);
        sheath.rotation.z = -j * 0.432;
        rod(sheath, dark, V(0, -1.86, 0), V(0, 0.226, 0), 0.054, 0.118, 9);
        rod(sheath, ink, V(0, 0.242, 0), V(0, 0.973, 0), 0.058);
        for (const y of [0.222, 0.341, 0.831, 0.971]) tube(sheath, gold, 0, y, 0, 0.091, 0.091, 0.071);
        soft(sheath, gold, 0, 0.21, 0, 0.257, 0.065, 0.109);
      }
    } else if (k === 3) {
      mountGear(p, 'quiver', [dark, gold, ink, '#adffda'], -0.621, 2.465, -0.522, 1.601, 0, 0, 0.456);
    } else if (k === 4) {
      const bottle = group(p, -0.71, 1.741, -0.329);
      bottle.rotation.z = 0.456;
      soft(bottle, '#d04419', 0, 0, 0, 0.324, 0.355, 0.324);
      soft(bottle, '#f26a21', 0, 0.433, 0, 0.203, 0.217, 0.203);
      tube(bottle, trim, 0, 0.651, 0, 0.139, 0.094, 0.128);
      tube(bottle, trim, 0, 0.283, 0, 0.207, 0.219, 0.091);
    } else for (let j of [-1, 1]) flower(p, j * 0.548, 2.439, 0.232, '#fa6182', 0.2);
  }
  if (lv < 6) return;
  const back = group(p, 0, 2.69, -0.756);
  if (k === 0 || k === 2) {
    hoop(back, trim, 0, 0, 0, 1.174, 0.036);
    if (lv >= 8) hoop(back, k === 0 ? c : '#ffe6f6', 0, 0, 0, 1.282, 0.022);
  }
  for (let j of [-1, 1]) {
    if (k === 4) {
      const pole = group(back, j * 0.68, -0.817, 0);
      pole.rotation.z = -j * 0.305;
      tube(pole, '#633329', 0, 0.48, 0, 0.034, 0.044, 2.05);
      for (let i = 0; i < 3; i++) {
        const y = 1.389 - i * 0.196;
        sweep(
          pole,
          i === 1 ? gold : '#d7321b',
          [
            [0, y, 0],
            [j * 0.326, y - 0.031, -0.15],
            [j * 0.736, y + 0.014, -0.391],
            [j * 0.97, y + 0.14 - i * 0.124, -0.634],
          ],
          [0.107, 0.109, 0.136, 0.001],
          0.31
        );
      }
      continue;
    }
    const count = (k === 0 ? 3 : 2) + (lv >= 8 ? 1 : 0) + (lv === 9 ? 2 : 0);
    for (let i = 0; i < count; i++) {
      const a = 0.491 + i * (1.62 / count),
        q = group(back);
      q.rotation.z = -a * j;
      if (k === 0) {
        soft(q, trim, 0, 1.182, 0, 0.063, 0.072, 0.066);
        if (lv === 9)
          sweep(
            q,
            c,
            [
              [0, 1.215, 0],
              [0.072 * j, 1.389, 0],
              [0, 1.567, 0],
            ],
            [0.03, 0.088, 0.001],
            0.44
          );
      } else if (k === 1 || k === 5) {
        const blade = group(q, 0, 0.896, 0);
        blade.scale.setScalar(k === 1 ? 0.45 : 0.55);
        crescent(blade, i % 2 ? c : '#efffff', 1.73, 0.052, 0.096, gold);
      } else {
        const base = k === 2 ? 1.083 : 0.738;
        sweep(
          q,
          i % 2 ? lining : c,
          [
            [0, base, 0],
            [0.057 * j, base + 0.299, 0],
            [j * 0.168, base + 0.559, 0.128],
            [j * 0.16, base + 0.697, 0.263],
          ],
          [0.032, k === 2 ? 0.178 : 0.134, 0.092, 0.002],
          0.35
        );
        soft(q, k === 2 ? gold : '#62fff6', j * 0.05, base + 0.29, 0.046, 0.053, 0.087, 0.05);
      }
    }
  }
  if (lv === 9) {
    if (k === 1 || k === 5) hoop(back, gold, 0, 0, 0, 1.382, 0.019);
    if (k === 4) hoop(back, gold, 0, -0.11, 0, 1.287, 0.039);
    if (k === 2) flower(back, 0, 1.204, 0.037, '#ffbaca', 0.244);
  }
}
function rankWeapon(hand, k, lv, j, c, dark) {
  if (k === 4) {
    if (lv >= 3) {
      for (let i = 0; i < 3; i++)
        rod(
          hand,
          i === 1 ? dark : gold,
          V(0, 0, -0.169 + i * 0.069),
          V(0, 0, -0.101 + i * 0.069),
          0.178,
          0.181,
          10
        );
      soft(hand, gold, j * 0.137, 0.026, 0, 0.051, 0.172, 0.16);
      if (lv >= 8) {
        hoop(hand, gold, 0, 0, -0.155, 0.241, 0.032);
        for (let a of [-1, 1])
          sweep(
            hand,
            c,
            [
              [a * 0.15, 0, 0.043],
              [a * 0.225, 0.09, -0.197],
              [a * 0.155, 0.206, -0.462],
            ],
            [0.033, 0.078, 0.002],
            0.721
          );
      }
    }
    return;
  }
  if (j < 0) return;
  const awake = lv >= 3,
    edge = lv >= 8 ? '#ffffd9' : '#eaf6ff';
  if (k === 3) {
    mountGear(hand, 'bow', ['#592d24', gold, awake ? c : '#337980', edge], -0.156, -0.053, 0, 1.187);
    if (awake)
      for (let s of [-1, 1])
        sweep(
          hand,
          c,
          [
            [0, 0.148, 0.526],
            [s * 0.531, 0.187, 0.49],
            [s * 0.947, 0.329, 0.076],
          ],
          [0.081, 0.073, 0.004],
          0.627
        );
    return;
  }
  if (k === 0 || k === 2) {
    hand.rotation.set(0.055, 0, -0.159);
    const end = k === 0 ? 1.526 : 1.371;
    tube(hand, k === 0 ? '#894320' : '#9e356d', 0, (end - 1.696) / 2, 0, 0.042, 0.058, end + 1.696, 12);
    for (const y of [-1.674, -0.213, 0.236, end - 0.17, end]) tube(hand, gold, 0, y, 0, 0.082, 0.085, 0.084);
    if (k === 0) {
      hoop(hand, gold, 0, end + 0.312, 0, 0.337, 0.047);
      soft(hand, '#ff8117', 0, end + 0.331, 0, 0.138, 0.211, 0.131);
      if (awake)
        for (let i = 0; i < 9; i++) {
          const t = (i * tau) / 9;
          hoop(
            hand,
            gold,
            0.342 * Math.cos(t),
            end + 0.316 + 0.342 * Math.sin(t),
            0,
            0.104,
            0.018,
            0.303,
            0.682
          );
        }
    } else {
      for (let i = 0; i < (awake ? 8 : 4); i++) {
        const q = group(hand, 0, end, 0);
        q.rotation.y = (i * tau) / (awake ? 8 : 4);
        sweep(
          q,
          i % 2 ? c : '#ffe2ed',
          [
            [0, 0, 0],
            [0, 0.183, 0.171],
            [0, 0.379, 0.253],
            [0, 0.539, 0.268],
          ],
          [0.039, 0.141, 0.119, 0.003],
          0.456
        );
      }
      soft(hand, '#a0fcff', 0, end + 0.388, 0, 0.151, 0.317, 0.151);
    }
  } else {
    hand.rotation.set(k === 1 ? 1.075 : 0.881, 0.048, -0.214);
    const length = k === 5 ? 2.359 : 2.121,
      w = k === 5 ? 0.132 : 0.098;
    crescent(hand, awake ? c : edge, length, 0.062, w, awake ? edge : dark);
    if (awake)
      for (let s of [-1, 1])
        sweep(
          hand,
          gold,
          [
            [0, 0.237, 0],
            [s * 0.156, 0.202, 0],
            [s * 0.354, 0.336, 0],
          ],
          [0.066, 0.058, 0.001],
          0.764
        );
    curveTrim(
      hand,
      c,
      [
        [0, -0.412, 0],
        [0.082, -0.567, -0.151],
        [0.149, -0.618, -0.463],
      ],
      0.051,
      0.016
    );
  }
}
function disciple(obj, k, lv) {
  const p = limb(obj, 'body', 0, 0, 0),
    c = schools[k][6],
    dark = robeShadow[k],
    dress = group(p);
  dress.scale.set(0.847, 1.307, 0.751);
  tunic(p, k === 0 ? '#ffbe56' : c);
  schoolDress(dress, k, lv, lv >= 7 ? silkLining[k] : c, dark);
  // Embroidered placket, asymmetrical brooch and second waist wrap.
  for (let i = 0; i < 3; i++) {
    const y = 1.959 + i * 0.123,
      x = 0.261 + 0.071 * i;
    curveTrim(
      p,
      dark,
      [
        [x - 0.069, y - 0.043, 0.353],
        [x + 0.032, y, 0.323],
        [x + 0.103, y + 0.034, 0.258],
      ],
      0.019,
      0.022
    );
    ball(p, gold, x, y, 0.352 - i * 0.012, 0.032, 0.041, 0.035);
  }
  loft(
    p,
    dark,
    [
      [0, 1.58, 0, 0.443, 0.42, 1, 0.021],
      [0, 1.666, 0, 0.436, 0.407, 1, 0.122],
    ],
    18
  );
  if (lv >= 5)
    for (let j of [-1, 1])
      curveTrim(
        p,
        gold,
        [
          [0.22 * j, 1.559, 0.391],
          [0.531 * j, 1.305, 0.071],
          [0.47 * j, 1.592, -0.216],
        ],
        0.024,
        0.017
      );
  if (lv === 1)
    loft(
      p,
      dark,
      [
        [0, 2.365, 0, 0.336, 0.313, 1, 0.083],
        [0, 2.55, 0, 0.277, 0.241, 1, -0.045],
        [0, 2.614, 0, 0.197, 0.184],
      ],
      20
    );
  mantle(p, k, lv, c, dark);
  merge(p, true, true);
  attachFace(p, k, (parts) => headdress(parts, k, lv, c, dark));
  for (let j of [-1, 1]) {
    trousers(obj, j, k, dark);
    const q = limb(p, j < 0 ? 'off' : 'hand', j * 0.467, 2.326, 0);
    const hand = sleevedArm(q, j, lv >= 7 ? dark : c, k === 3 ? '#203231' : skin);
    if (lv >= 3) folds(q, j, lv >= 7 ? gold : dark, lv >= 7 ? dark : gold, lv >= 7 ? 1.22 : 1);
    sleeveEnd(q, k, j, c, dark, lv);
    rankWeapon(hand, k, lv, j, c, dark);
    merge(q, true, true);
  }
  const silk = limb(p, 'silk', 0, 2.505, -0.346);
  for (let j of [-1, 1]) {
    streamer(
      silk,
      j,
      lv >= 2 ? c : dark,
      lv >= 4 ? 2.01 : 1.338,
      lv >= 4 ? 1.173 : 0.798,
      k === 2 ? 1.397 : 0.954,
      lv >= 4 ? gold : null
    );
    if (lv >= 7) streamer(silk, j, silkLining[k], 1.91, 1.372, 1.551, gold);
  }
  merge(silk, true, true);
  pose(rig(obj), k, 0);
}
