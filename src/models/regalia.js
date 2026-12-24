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
function mantle(p, k, lv, colour) {
  if (lv < 2) return;
  const white = '#fffae8',
    gilt = lv >= 5 ? '#ffdf80' : gold;
  const accent = ['#d53316', '#1466bf', '#eb487f', '#087568', '#c3291f', '#6537bb'][k];
  // Each school has a different cut and lining. Leave the animated scarf free.
  for (let j of [-1, 1]) {
    let outside = [1.02, 0.84, 1.23, 0.98, 1.1, 0.9][k];
    rod(p, accent, V(j * 0.34, 1.89, -0.39), V(j * outside, 0.55, -1.07), 0.28, 0.41, 4);
    rod(p, gilt, V(j * 0.6, 1.84, -0.52), V(j * (outside + 0.32), 0.49, -1.11), 0.065, 0.042);
    piece(p, octG, gilt, j * 0.74, 1.84, -0.13, 0.52, 0.35, 0.59, 0, 0, j * 0.23);
    piece(p, octG, accent, j * 0.77, 1.96, -0.14, 0.44, 0.31, 0.51);
    if (lv >= 3) {
      const ends = [
        [0.69, 2.79],
        [1.01, 3.3],
        [1.14, 3.2],
        [1.27, 3.36],
        [1.27, 3.16],
        [1.26, 3.69],
      ][k];
      rod(
        p,
        k === 0 ? gold : colour,
        V(0.49 * j, 2.65, -0.06),
        V(j * ends[0], ends[1], -0.59),
        0.15,
        0.02,
        4
      );
      ball(p, gilt, 0.83 * j, 1.99, 0.21, 0.115, 0.13, 0.1);
    }
    if (lv >= 4) {
      if (k === 0) {
        for (let i = 0; i < 6; i++) {
          let a = 0.27 * i;
          ball(
            p,
            i % 2 ? '#77281a' : gold,
            j * (0.64 + 0.68 * Math.sin(a)),
            1.65 + 0.95 * Math.cos(a),
            -0.83,
            0.23,
            0.23,
            0.23
          );
        }
      } else if (k === 2) {
        for (let i = 0; i < 3; i++)
          piece(
            p,
            octG,
            i === 1 ? white : '#ff89bd',
            j * (1.2 - i * 0.08),
            1.97 - i * 0.38,
            -0.98,
            0.35,
            0.84 - i * 0.08,
            0.18,
            -0.4,
            0,
            -j * (0.92 + i * 0.45)
          );
      } else if (k === 4) {
        ball(p, '#a52116', j * 1.02, 1.35, -0.98, 0.49, 0.67, 0.5);
        ball(p, '#ed7426', j * 1.15, 2.07, -1.09, 0.37, 0.39, 0.4);
        tube(p, gilt, j * 1.15, 2.46, -1.09, 0.2, 0.16, 0.2);
        tube(p, gilt, j * 1.02, 1.41, -0.98, 0.51, 0.51, 0.13);
      } else {
        rod(p, accent, V(j * 0.48, 0.64, -0.83), V(j * 1.21, 2.54, -1.04), 0.22, 0.31, 5);
        rod(p, gilt, V(j * 1.14, 2.38, -1.02), V(j * 1.23, 2.57, -1.05), 0.34, 0.34);
        for (let i = 0; i < (k === 3 ? 3 : 1); i++) {
          let v = V(j * (1.61 + i * 0.19), 3.2 - 0.17 * i, -1.16);
          rod(p, ink, V(j * 1.21, 2.54, -1.04), v, 0.089);
          piece(p, octG, colour, v.x, v.y, v.z, 0.16, 0.32, 0.15, 0, 0, -j * 0.54);
        }
        if (k !== 3) rod(p, gilt, V(j * 0.84, 2.76, -1.09), V(j * 1.68, 2.43, -1.09), 0.105, 0.07);
      }
    }
  }
  if (lv >= 3) {
    tube(p, accent, 0, 0.73, 0, 0.63, 0.75, 0.34, 16);
    tube(p, gilt, 0, 0.57, 0, 0.77, 0.78, 0.08, 16);
    for (let j of [-1, 1]) {
      piece(p, octG, gilt, j * 0.44, 1.03, 0.45, 0.18, 0.28, 0.105);
      if (k === 2) rod(p, '#93faff', V(j * 0.72, 2.9, 0), V(j * 1.07, 1.44, -0.32), 0.125, 0.067, 5);
      if (k === 4) rod(p, '#ffdf83', V(0.56 * j, 2.88, -0.21), V(1.42 * j, 3.62, -0.65), 0.205, 0.015, 4);
    }
  }
  if (lv >= 5) {
    tube(p, white, 0, 0.77, 0, 0.66, 0.77, 0.38, 16);
    tube(p, gilt, 0, 0.94, 0, 0.64, 0.67, 0.11, 16);
    if (k === 4) {
      tube(p, gilt, 0, 2.94, 0, 1.21, 1.34, 0.14, 24);
      tube(p, '#a22016', 0, 3.16, 0, 0.2, 1.18, 0.44, 24);
    }
    const h = [2.78, 3.19, 3.15, 3.04, 3.32, 3.21][k];
    tube(p, gilt, 0, h, -0.08, 0.6, 0.52, 0.2, 16);
    if (k === 4) {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        rod(p, gilt, V(0, 3.56, 0), V(Math.cos(a) * 1.3, 2.98, Math.sin(a) * 1.3), 0.046);
      }
      ball(p, '#ff5d30', 0, 3.58, 0, 0.21, 0.24, 0.21);
    } else if (k === 2) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        piece(
          p,
          octG,
          i % 2 ? '#ff5491' : '#ffcedd',
          Math.cos(a) * 0.48,
          3.48,
          Math.sin(a) * 0.48,
          0.18,
          0.5,
          0.17,
          0.65 * Math.sin(a),
          0,
          -0.65 * Math.cos(a)
        );
      }
      ball(p, gilt, 0, 3.66, 0, 0.24, 0.23, 0.24);
    } else if (k === 3) {
      for (let j of [-1, 1]) {
        rod(p, ink, V(j * 0.36, 2.8, 0.22), V(j * 0.88, 3.76, -0.39), 0.3, 0.01, 4);
        rod(p, '#66ffdc', V(j * 0.09, 2.65, 0.71), V(j * 0.92, 3.35, 0.01), 0.13, 0.018, 4);
        piece(p, octG, gilt, j * 0.64, 2.56, 0.29, 0.145, 0.53, 0.22);
      }
    } else if (k === 1) {
      tube(p, '#174992', 0, 3.58, -0.08, 0.32, 0.52, 0.65, 8);
      tube(p, gilt, 0, 3.9, -0.08, 0.41, 0.4, 0.12);
      ball(p, white, 0, 4.08, -0.08, 0.22, 0.23, 0.22);
      rod(p, gilt, V(-1.07, 3.56, 0), V(1.07, 3.56, 0), 0.065);
    } else
      for (let i = -2; i <= 2; i++) {
        let x = i * 0.235,
          top = h + 0.95 - Math.abs(i) * 0.21;
        rod(p, i % 2 ? white : gilt, V(x, h, 0.22), V(x * 1.76, top, -0.15), 0.193, 0.018, 5);
        piece(p, octG, accent, x * 1.27, h + 0.23, 0.24, 0.105, 0.2, 0.096);
      }
    if (k === 0 || k === 5)
      for (let j of [-1, 1])
        rod(p, white, V(j * 0.42, h, -0.18), V(j * 1.52, h + 0.54, -0.94), 0.17, 0.025, 4);
  }
  if (lv < 6) return;
  // Rank seven adds a split ceremonial mantle, eight a jeweled crown and nine a school crest.
  if (lv >= 7) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = side * (0.55 + j * 0.22);
        rod(
          p,
          j === 1 ? gilt : accent,
          V(side * 0.38, 1.91, -0.39),
          V(x, 0.42 + j * 0.15, -1.23),
          0.21,
          0.124,
          4
        );
        piece(p, octG, white, x, 0.37 + j * 0.15, -1.23, 0.12, 0.25, 0.1);
      }
      piece(p, octG, gilt, side * 0.77, 1.88, -0.07, 0.5, 0.21, 0.41, 0, 0, side * 0.28);
    }
  }
  if (lv >= 8) {
    for (let i = -2; i <= 2; i++) {
      const h = 3.31 + (2 - Math.abs(i)) * 0.18;
      const tip = V(i * 0.37, h, 0.36);
      rod(p, gilt, V(i * 0.18, 2.78, 0.49), tip, 0.14, 0.035, 5);
      piece(p, octG, i % 2 ? white : colour, ...tip.toArray(), 0.135, 0.24, 0.13);
    }
  }
  if (lv >= 9) {
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        dx = Math.sin(a),
        dy = Math.cos(a);
      const pivot = group(p, dx * 2.03, 2.27 + dy * 2.03, -1.85);
      pivot.rotation.z = -a;
      const c = i % 2 ? gilt : colour;
      if (k === 0) box(pivot, c, 0, 0, 0, 0.31, 0.53, 0.13, 0, 0, 0.5);
      if (k === 1 || k === 5) {
        piece(pivot, octG, white, 0, 0.14, 0, 0.095, 0.51, 0.085);
        box(pivot, c, 0, -0.14, 0, 0.4, 0.085, 0.1);
      }
      if (k === 2 || k === 3) piece(pivot, octG, c, 0, 0, 0, k === 2 ? 0.29 : 0.105, 0.52, 0.11, 0, 0, 0.38);
      if (k === 4) {
        ball(pivot, c, 0, 0, 0, 0.22, 0.23, 0.21);
        piece(pivot, octG, gilt, 0.18, 0.22, 0, 0.15, 0.46, 0.12, 0, 0, -0.6);
      }
    }
  }
  if (k === 0) {
    const halo = getGeo('sunDisc', () => new T.TorusGeometry(1.57, 0.087, 6, 36));
    piece(p, halo, gilt, 0, 2.33, -1.29);
    piece(p, halo, '#f57423', 0, 2.33, -1.27, 0.85, 0.85, 0.85);
    for (let i = 0; i < 16; i++) {
      let a = (i * Math.PI) / 8;
      piece(
        p,
        octG,
        i % 2 ? gilt : '#ff7317',
        Math.sin(a) * 1.72,
        2.33 + Math.cos(a) * 1.72,
        -1.29,
        0.17,
        i % 2 ? 0.28 : 0.45,
        0.145,
        0,
        0,
        -a
      );
    }
  } else if (k === 1) {
    for (let i = -3; i <= 3; i++) {
      let a = i * 0.34,
        v = (r) => V(r * Math.sin(a), 1.52 + r * Math.cos(a), -1.52);
      rod(p, i ? colour : gilt, v(0.61), v(3.13), 0.173, 0.016, 4);
      rod(p, white, v(0.9), v(2.85), 0.119, 0.013, 4);
      piece(p, octG, gilt, ...v(1.28).toArray(), 0.4, 0.134, 0.12, 0, 0, -a);
    }
  } else if (k === 2 || k === 3) {
    for (let i = -5; i <= 5; i++) {
      let a = i * 0.353,
        r = 1.68 + (i % 2 ? 0.12 : 0),
        x = Math.sin(a),
        y = Math.cos(a);
      if (k === 2) {
        piece(
          p,
          octG,
          i % 2 ? '#ff588a' : '#ffd0df',
          x * r,
          1.76 + y * r,
          -1.5,
          0.42,
          1.12,
          0.17,
          -0.12,
          0,
          -a
        );
        piece(p, octG, white, x * r, 1.76 + y * r, -1.32, 0.17, 0.78, 0.11, 0, 0, -a);
      } else {
        rod(
          p,
          '#0b696e',
          V(0.32 * x, 1.24 + 0.32 * y, -1.17),
          V(2.75 * x, 1.64 + 2.75 * y, -1.5),
          0.11,
          0.044
        );
        piece(p, octG, '#3ef3b8', x * 2.43, 1.64 + y * 2.43, -1.48, 0.245, 0.58, 0.124, 0, 0, -a);
        ball(p, gilt, x * 2.38, 1.64 + y * 2.38, -1.35, 0.12, 0.12, 0.12);
      }
    }
  } else
    for (let j of [-1, 1]) {
      if (k === 4) {
        let tip = V(1.57 * j, 4.15, -1.46);
        rod(p, '#6c2214', V(j * 0.44, 0.54, -0.89), tip, 0.068);
        piece(p, octG, gilt, ...tip.toArray(), 0.19, 0.43, 0.16);
        for (let i = 0; i < 4; i++) {
          let base = V(j * (1.5 - 0.102 * i), 3.87 - i * 0.32, -1.42);
          rod(
            p,
            i === 1 ? gold : '#e13312',
            base,
            V(j * (2.62 - 0.19 * i), base.y - 0.43, -1.65),
            0.22,
            0.03,
            4
          );
        }
      } else
        for (let i = 0; i < 5; i++) {
          let v = V(j * (2.43 + 0.11 * i), 4.03 - i * 0.54, -1.55);
          rod(p, i % 2 ? colour : white, V(0.55 * j, 1.5 - i * 0.12, -1.1), v, 0.297, 0.013, 4);
          rod(p, gilt, V(j * 1.19, 2 - i * 0.21, -1.12), v, 0.062, 0.013, 4);
        }
    }
}
function rankWeapon(arm, hand, k, lv, j) {
  if (lv < 3) return;
  const c = schools[k][6],
    edge = lv >= 5 ? gold : c;
  rod(arm, edge, V(0.19 * j, -0.42, 0.24), V(0.18 * j, -0.39, 0.67), 0.27, 0.23, 10);
  if (k === 4) {
    for (let i = 0; i < 3; i++)
      piece(arm, octG, i === 1 ? '#ff5217' : gold, j * (0.19 + i * 0.07), -0.29, 0.73, 0.108, 0.21, 0.35);
    ball(arm, gold, j * 0.18, -0.44, 0.75, 0.27, 0.23, 0.24);
  }
  if (!hand || k === 4) return;
  for (let a of [-1, 1]) {
    if (k === 0) {
      piece(hand, octG, '#ff771d', 0, 2.66, 0.78, 0.23, 0.38, 0.23);
      for (let i = 0; i < 3; i++)
        piece(
          hand,
          getGeo('staffRing', () => new T.TorusGeometry(0.17, 0.042, 4, 12)),
          gold,
          a * 0.245,
          2.42 - i * 0.25,
          0.74 - i * 0.089
        );
    } else if (k === 2) {
      for (let i = 0; i < 2; i++)
        piece(
          hand,
          octG,
          i ? '#fa7bbc' : '#8eeaff',
          a * 0.51,
          2.36,
          0.65 + i * 0.22,
          0.255,
          0.82,
          0.2,
          0,
          0,
          -a * 0.68
        );
    } else if (k === 3) {
      rod(hand, '#23e3ac', V(0, -0.09, 0.62), V(a * 1.49, 0.27, -0.39), 0.166, 0.03, 4);
      rod(hand, '#41ffcc', V(a * 0.82, 0, 0.31), V(a * 1.34, 0.41, 0.49), 0.165, 0.018, 4);
      rod(hand, gold, V(a * 0.93, 0, 0.29), V(a * 1.22, -0.06, -0.22), 0.091, 0.022);
    } else {
      rod(hand, edge, V(a * 0.22, 0, 0.21), V(0.08, 0.45, k === 1 ? 2.79 : 3.18), 0.168, 0.013, 4);
      rod(hand, gold, V(a * 0.16, 0, 0.18), V(a * 0.67, 0.16, 0.85), 0.182, 0.012, 4);
      rod(hand, c, V(a * 0.07, 0.04, 0.24), V(a * 0.39, 0.32, k === 5 ? 1.81 : 1.48), 0.156, 0.012, 4);
    }
  }
}
