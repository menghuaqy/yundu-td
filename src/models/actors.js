const templates = new Map(),
  models = new Map(),
  effects = [],
  gold = '#ffcc62',
  ink = '#202437',
  skin = '#ffba82';
const monsterColors = ['#bf3727', '#d26920', '#567394', '#9339ae', '#528d39', '#e62e20'];
const heroSize = (lv) => 1.32 + 0.049 * (lv - 1),
  foeSize = (k) => (k === 5 ? 1.79 : k === 2 ? 1.14 : 0.96);
const motionLength = [0.51, 0.46, 0.65, 0.24, 0.61, 0.54];
// All six joint tracks are shared by live models and the offline sprite baker.
function pose(m, k, u, phase = 0) {
  const wind =
    Math.sin(Math.min(1, u / 0.23) * Math.PI * 0.5) * (1 - Math.min(1, Math.max(0, (u - 0.23) / 0.14)));
  const strike = Math.sin(Math.PI * Math.pow(clamp((u - 0.18) / 0.82, 0, 1), 0.62));
  const arc = Math.sin(Math.PI * u),
    sway = Math.sin(phase) * 0.05;
  let h = m.hand,
    o = m.off,
    b = m.body;
  h.position.set(0.51, 1.71, 0);
  o.position.set(-0.51, 1.71, 0);
  b.position.set(0, 0, 0);
  h.rotation.set(-0.28 + sway, 0, 0);
  o.rotation.set(-0.16 - sway, 0, 0);
  b.rotation.set(0, 0, 0);
  m.left.rotation.x = m.right.rotation.x = 0;
  switch (k) {
    case 0: // Step through a full staff sweep.
      b.rotation.y = 0.6 * wind - 0.68 * strike;
      h.rotation.set(-0.36 - 0.38 * wind, 1.24 * wind - 1.67 * strike, -0.3 - 1.12 * strike);
      o.rotation.set(-0.44, -0.36 + 0.9 * wind, 0.65 * strike);
      m.left.rotation.x = -0.58 * arc;
      b.position.y = -0.18 * arc;
      break;
    case 1: // Raise sword, then point it into the chain.
      h.rotation.set(-1.42 - 0.89 * wind + 1.03 * strike, 0.38 - 0.76 * strike, -0.34);
      o.rotation.set(-0.57 - 0.4 * arc, -0.45, -0.78 * arc);
      b.position.y = 0.14 * arc;
      b.rotation.y = -0.38 * strike;
      break;
    case 2: // Lift both sleeves and open a lotus.
      h.rotation.set(-0.16 - 0.58 * arc, 0.28 + arc * 0.32, -0.52 * arc);
      o.rotation.set(-0.38 - 1.13 * arc, -0.7 - 0.6 * arc, -0.74 * arc);
      b.rotation.y = 0.31 * wind - 0.32 * strike;
      b.position.y = 0.28 * arc;
      m.right.rotation.x = 0.43 * arc;
      break;
    case 3: // Brace the crossbow and recoil.
      h.rotation.set(-0.48 + 0.11 * wind - 0.27 * strike, -0.27, 0.12);
      h.position.z = 0.16 * wind - 0.19 * strike;
      o.rotation.set(-0.54, 0.94, 0);
      o.position.z = 0.2 - 0.26 * strike;
      b.rotation.x = 0.12 * wind - 0.17 * strike;
      break;
    case 4: // Plant the rear foot and drive both palms forward.
      b.rotation.x = 0.21 * strike - 0.12 * wind;
      b.position.z = 0.36 * strike;
      h.rotation.set(-0.45, 1.28 * wind - 0.44 * strike, 0.5);
      o.rotation.set(-0.38, -1.06 * wind + 0.43 * strike, -0.47);
      h.position.z = o.position.z = 0.19 * strike - 0.18 * wind;
      m.right.rotation.x = 0.46 * arc;
      break;
    case 5: // Overhead draw and diagonal cut.
      h.rotation.set(
        -0.85 - 1.66 * wind + 1.13 * strike,
        0.54 + wind * 0.61 - 1.69 * strike,
        0.94 * wind - 1.07 * strike
      );
      o.rotation.set(-0.54, -0.44 - 0.82 * strike, -0.32);
      b.rotation.y = 0.56 * wind - 0.81 * strike;
      m.left.rotation.x = -0.66 * strike;
      b.position.z = 0.52 * strike;
      break;
  }
  m.silk.rotation.y = 0.22 * Math.sin(phase) - b.rotation.y * 0.48;
  m.silk.rotation.x = 0.08 * Math.cos(phase) - arc * 0.49;
}
function actor(k, enemy, lv = 1) {
  let name = enemy ? 'm' + k : 'h' + k + '-' + lv;
  if (templates.has(name)) return templates.get(name).clone(true);
  let obj = group(),
    p = group(obj);
  p.name = 'body';
  let colour = enemy ? monsterColors[k] : schools[k][6],
    dark = enemy ? '#362735' : ['#b34e1b', '#1c5296', '#ae3762', '#106256', '#9c3020', '#594595'][k];
  let hat = enemy && k === 2,
    robe = !enemy && [1, 2, 5].includes(k);
  let y = 1.28;
  tube(p, dark, 1 * 0.0, 1, 0, 0.39, 0.66, 1.06);
  tube(p, colour, 0, y + 0.23, 0, 0.54, 0.39, 0.67);
  tube(p, ink, 0, 1.23, 0, 0.51, 0.51, 0.17);
  tube(p, gold, 0, 1.15, 0, 0.54, 0.54, 0.07);
  box(p, gold, 0, 1.24, 0.52, 0.19, 0.2, 0.08);
  for (let j of [-1, 1]) {
    rod(p, robe ? '#fdf3db' : dark, V(j * 0.35, 1.86, 0.26), V(-j * 0.16, 1.3, 0.46), 0.085);
    box(p, colour, j * 0.41, 0.89, 0.34, 0.16, 0.85, 0.18, 0.05, 0, j * 0.2);
    ball(p, dark, j * 0.31, 1.5, -0.48, 0.29, 0.64, 0.23, 0.35, 0, j * 0.19);
  }
  tube(p, colour, 0, 0.5, 0, 0.67, 0.72, 0.14);
  piece(
    p,
    getGeo('face', () => new T.SphereGeometry(1, 20, 14)),
    skin,
    0,
    2.28,
    0.075,
    0.65,
    0.69,
    0.6
  );
  box(p, '#af634e', 0, 2.065, 0.646, 0.16, 0.027, 0.035);
  ball(p, '#f7b783', 0, 2.2, 0.67, 0.055, 0.069, 0.049);
  for (let j of [-1, 1]) {
    box(p, ink, 0.23 * j, 2.32, 0.617, 0.106, 0.133, 0.063);
    ball(p, '#fff2cc', j * 0.21, 2.356, 0.654, 0.023, 0.026, 0.022);
    box(p, ink, 0.22 * j, 2.48, 0.622, 0.24, 0.056, 0.04, 0, 0, 0.22 * j);
    ball(p, skin, j * 0.59, 2.29, 0.04, 0.12, 0.15, 0.12);
  }
  if (enemy || k !== 0) {
    let hair = hat ? '#344659' : !enemy && k === 1 ? '#dae9fc' : '#1a1c29';
    piece(
      p,
      getGeo('hair', () => new T.SphereGeometry(1, 18, 12)),
      hair,
      0,
      2.56,
      -0.12,
      0.74,
      0.64,
      0.73
    );
    tube(p, enemy ? colour : gold, 0, 2.7, -0.05, 0.72, 0.74, 0.14, 16);
    if (!enemy) {
      for (let i = -3; i <= 3; i++) {
        let x = i * 0.125;
        rod(
          p,
          hair,
          V(x, 2.97, 0.38),
          V(x + 0.066, 2.65 - 0.12 * Math.cos(i * 1.75), 0.595 - 0.5 * x * x),
          0.107,
          0.021
        );
      }
      piece(p, octG, colour, 0, 2.73, 0.708, 0.097, 0.135, 0.074);
    }
    if (enemy || k !== 4) ball(p, hair, 0, 3.15, -0.27, 0.35, 0.39, 0.34);
    if (!hat && (enemy || k !== 4)) rod(p, gold, V(-0.47, 3.11, -0.27), V(0.48, 3.23, -0.27), 0.045);
    for (let j of [-1, 1]) {
      rod(p, hair, V(j * 0.52, 2.72, 0.25), V(j * 0.61, robe ? 1.52 : 2.1, 0.33), 0.22, 0.04);
      if (robe) rod(p, hair, V(0.36 * j, 2.78, -0.46), V(0.53 * j, 1.02, -1), 0.26, 0.13);
    }
    if (enemy) {
      ball(p, dark, 0, 2, 0.39, 0.58, 0.29, 0.37);
      if (k === 5)
        for (let j of [-1, 1]) rod(p, gold, V(0.4 * j, 2.67, 0), V(1.0 * j, 3.62, -0.12), 0.22, 0.025);
      if (k === 1 || k === 3) tube(p, dark, 0, 2.96, 0, 0.05, 0.98, 0.6);
    } else if (k === 4) tube(p, '#a87338', 0, 3.05, 0, 0.11, 1.05, 0.48);
  } else {
    for (let i = 0; i < 12; i++)
      ball(p, '#663427', Math.sin(i * 0.524) * 0.53, 1.8, Math.cos(i * 0.524) * 0.54, 0.12, 0.12, 0.12);
  }
  if (!enemy) {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.43;
      rod(
        p,
        i % 2 ? dark : colour,
        V(Math.sin(a) * 0.42, 1.16, Math.cos(a) * 0.43),
        V(Math.sin(a) * 0.66, 0.5, Math.cos(a) * 0.66),
        0.035,
        0.089,
        4
      );
    }
    // Layered hems, school emblems and distinct head silhouettes.
    const ivory = '#ffefd5',
      brass = '#e69c43',
      jade = '#43caaa';
    for (let j of [-1, 1]) {
      rod(p, ivory, V(j * 0.39, 1.81, 0.32), V(j * 0.1, 1.31, 0.48), 0.035);
      rod(p, gold, V(j * 0.14, 1.07, 0.59), V(j * 0.38, 0.46, 0.59), 0.035);
      for (let i = 0; i < 3; i++)
        box(p, i % 2 ? gold : colour, j * 0.51, 1.12 - i * 0.18, 0.12, 0.16, 0.13, 0.48, 0, 0, j * 0.16);
    }
    tube(p, brass, 0, 0.58, 0, 0.68, 0.71, 0.055, 16);
    piece(p, octG, colour, 0, 1.25, 0.595, 0.14, 0.14, 0.07);
    if (k === 0) {
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 2; j++)
          ball(p, '#975439', i * 0.18, 2.95 - j * 0.035, 0.08 + j * 0.16, 0.035, 0.022, 0.035);
      for (let i = 0; i <= 10; i++) {
        let a = i * 0.31;
        ball(
          p,
          i === 5 ? gold : '#813323',
          0.61 * Math.cos(a),
          1.94 - 0.37 * Math.sin(a),
          0.65 * Math.sin(a),
          0.115,
          0.12,
          0.115
        );
      }
      rod(p, '#e65821', V(-0.53, 1.93, 0.16), V(0.4, 1.29, 0.45), 0.118);
    } else if (k === 1) {
      for (let i = -1; i <= 1; i++)
        rod(
          p,
          i ? '#327eaf' : gold,
          V(i * 0.19, 2.96, -0.13),
          V(i * 0.34, 3.75 - Math.abs(i) * 0.28, -0.32),
          0.14,
          0.02,
          5
        );
      for (let j of [-1, 1]) {
        rod(p, '#e3f7ff', V(0.41 * j, 2.17, 0.53), V(0.22 * j, 1.73, 0.65), 0.118, 0.025);
        rod(p, '#efffff', V(0.28 * j, 0.75, -0.59), V(1.07 * j, 2.97, -0.84), 0.12, 0.015, 4);
        rod(p, gold, V(0.37 * j, 1.45, -0.72), V(0.84 * j, 1.32, -0.72), 0.05);
      }
    } else if (k === 2) {
      for (let j of [-1, 1]) {
        ball(p, '#32213f', j * 0.62, 2.94, -0.19, 0.37, 0.4, 0.4);
        for (let i = 0; i < 5; i++)
          ball(
            p,
            '#ff8fb8',
            j * (0.66 + Math.sin(i * 1.257) * 0.17),
            3 + Math.cos(i * 1.257) * 0.17,
            0.12,
            0.13,
            0.14,
            0.12
          );
        ball(p, gold, j * 0.68, 3, 0.22, 0.12, 0.12, 0.09);
        rod(p, '#ffd2e0', V(j * 0.73, 2.8, 0.09), V(j * 0.85, 1.65, -0.21), 0.06, 0.013);
      }
    } else if (k === 3) {
      ball(p, '#0a3d3d', 0, 2.08, 0.44, 0.64, 0.29, 0.38);
      for (let j of [-1, 1]) {
        rod(p, jade, V(0.07 * j, 2.72, 0.69), V(0.74 * j, 2.9, 0.29), 0.094, 0.04);
        for (let i = 0; i < 3; i++)
          rod(
            p,
            i === 1 ? gold : jade,
            V(0.46 * j, 1.65, -0.52),
            V((0.7 + 0.21 * i) * j, 2.64 - 0.16 * i, -0.87),
            0.1,
            0.01,
            4
          );
      }
    } else if (k === 4) {
      tube(p, '#603625', 0, 2.87, 0, 1.08, 1.19, 0.11, 20);
      tube(p, '#cc913e', 0, 3.14, 0, 0.1, 1.19, 0.47, 20);
      tube(p, '#bd3932', 0, 3.37, 0, 0.15, 0.3, 0.16, 14);
      for (let i = 0; i < 16; i++)
        rod(
          p,
          '#f1b65b',
          V(0, 3.39, 0),
          V(Math.cos(i * 0.393) * 1.15, 2.9, Math.sin(i * 0.393) * 1.15),
          0.024
        );
      ball(p, '#b4351b', -0.7, 1.04, -0.5, 0.36, 0.49, 0.35);
      ball(p, '#f67733', -0.7, 1.52, -0.5, 0.22, 0.22, 0.23);
      tube(p, gold, -0.7, 1.67, -0.5, 0.1, 0.11, 0.16);
      rod(p, '#412520', V(0, 2.1, 0.62), V(0, 1.47, 0.73), 0.25, 0.045);
    } else {
      for (let j of [-1, 1])
        for (let i = 0; i < 3; i++)
          rod(
            p,
            i === 1 ? '#b195fc' : ivory,
            V(0.42 * j, 2.72, -0.3),
            V(j * (0.82 + i * 0.17), 3.56 - i * 0.29, -0.72),
            0.17,
            0.01,
            4
          );
      rod(p, '#463063', V(-0.6, 0.2, -0.65), V(0.86, 2.4, -0.65), 0.13);
      rod(p, gold, V(0.86, 2.4, -0.65), V(1.23, 2.91, -0.65), 0.09);
    }
  } else {
    for (let j of [-1, 1]) {
      for (let i = 0; i < (k === 5 ? 4 : 2); i++)
        piece(p, octG, i % 2 ? dark : colour, j * (0.55 + i * 0.04), 1.9 - 0.16 * i, 0, 0.4, 0.2, 0.46);
      if (k === 5) {
        rod(p, '#ee5323', V(0.5 * j, 2.72, -0.41), V(j * 1.5, 3.27, -0.8), 0.17, 0.02);
        rod(p, gold, V(j * 0.4, 1.89, 0.29), V(j * 0.28, 1.31, 0.45), 0.075);
      }
    }
  }
  if (!enemy) mantle(p, k, lv, colour);
  merge(p);
  for (let j of [-1, 1]) {
    let leg = group(obj, j * 0.28, 0.97, 0);
    leg.name = j < 0 ? 'left' : 'right';
    rod(leg, ink, V(), V(0, -0.73, 0.04), 0.24, 0.18);
    box(leg, '#2c2424', 0, -0.77, 0.1, 0.41, 0.36, 0.62);
    merge(leg);
    let arm = group(enemy ? obj : p, 0.51 * j, 1.71, 0);
    arm.name = j < 0 ? 'off' : 'hand';
    rod(arm, colour, V(), V(0.2 * j, -0.45, 0.33), 0.27, 0.28);
    rod(arm, dark, V(0.2 * j, -0.45, 0.33), V(0.18 * j, -0.39, 0.73), 0.23, 0.16);
    ball(arm, skin, 0.18 * j, -0.39, 0.76, 0.2, 0.2, 0.23);
    if (j === -1 && enemy && k === 2) {
      tube(arm, ink, -0.22, -0.31, 0.84, 0.64, 0.64, 0.22).rotation.x = Math.PI / 2;
      ball(arm, gold, -0.22, -0.31, 1, 0.36, 0.36, 0.14);
    }
    let hand = null;
    if (j === 1) {
      hand = group(arm, 0.18, -0.39, 0.76);
      if (!enemy && k === 4) {
        for (let i = 0; i < 5; i++)
          rod(
            hand,
            skin,
            V(0.08 * i - 0.16, 0, 0),
            V(0.095 * i - 0.19, 0.28 - 0.06 * Math.abs(i - 2), 0.13),
            0.053
          );
      } else if (!enemy && [0, 2].includes(k)) {
        rod(hand, k === 2 ? '#973d77' : '#693d2b', V(0, -1, -0.45), V(0, 1.9, 0.55), 0.095);
        for (let h of [-0.8, -0.6, 0.6, 1.37, 1.57]) tube(hand, gold, 0, h, h * 0.32, 0.13, 0.13, 0.08);
        if (!k) rod(hand, '#ffae27', V(0, 1.62, 0.46), V(0, 2.51, 0.78), 0.16, 0.19);
        else
          for (let i = 0; i < 6; i++)
            rod(
              hand,
              i % 2 ? '#fcedff' : '#ff77bc',
              V(0, 1.63, 0.48),
              V(Math.cos(i * 1.047) * 0.52, 2.34, 0.67 + Math.sin(i * 1.047) * 0.52),
              0.17,
              0.016,
              5
            );
        for (let t of [-0.74, 1.72]) ball(hand, gold, 0, t, t * 0.35, 0.14, 0.23, 0.14);
        if (k === 2) piece(hand, octG, '#ffd5f1', 0, 2.05, 0.59, 0.36, 0.62, 0.35);
      } else if (!enemy && k === 3) {
        for (let l of [-1, 1]) {
          rod(hand, gold, V(0, 0, 0.83), V(l * 0.98, 0, 0.25), 0.11, 0.049);
          rod(hand, '#f5f0cf', V(l * 0.98, 0, 0.25), V(0, 0, 0), 0.023);
        }
        rod(hand, ink, V(0, 0, -0.3), V(0, 0, 1.25), 0.084);
        for (let i = -1; i <= 1; i++) {
          rod(hand, '#50ffd5', V(i * 0.14, 0.13, 0.12), V(i * 0.19, 0.13, 1.34), 0.042);
          piece(hand, octG, gold, i * 0.19, 0.13, 1.43, 0.09, 0.09, 0.21);
        }
      } else {
        box(hand, gold, 0, 0, 0.16, 0.68, 0.14, 0.12);
        rod(
          hand,
          enemy ? '#cfdfdb' : '#f1ffff',
          V(0, 0, 0.17),
          V(0.08, 0.38, enemy ? 1.56 : 2.28),
          0.195,
          0.02,
          4
        );
        rod(hand, gold, V(0, 0, 0.12), V(0, 0, -0.52), 0.08);
        if (!enemy) {
          let len = k === 5 ? 2.85 : 2.39;
          rod(hand, schools[k][6], V(0.03, 0.07, 0.27), V(0.08, 0.45, len), 0.122, 0.01, 4);
          for (let a of [-1, 1]) rod(hand, gold, V(0, 0, 0.14), V(0.51 * a, 0.04, 0.38), 0.11, 0.022);
          rod(hand, schools[k][6], V(0, 0, -0.52), V(0.06, -0.54, -0.87), 0.044, 0.103);
        }
      }
    }
    if (!enemy) {
      rankWeapon(arm, hand, k, lv, j);
      rod(arm, gold, V(0.2 * j, -0.43, 0.48), V(0.2 * j, -0.43, 0.57), 0.21, 0.21, 10);
      piece(arm, octG, dark, 0.07 * j, 0.03, 0, 0.39, 0.27, 0.46);
      if (k === 1 || k === 2)
        rod(
          arm,
          k === 1 ? '#effbff' : '#ffc6db',
          V(0.22 * j, -0.38, 0.28),
          V(0.29 * j, -1.17, -0.17),
          0.27,
          0.16
        );
    }
    merge(arm);
  }
  let scarf = group(enemy ? obj : p, 0, 1.99, -0.39);
  scarf.name = 'silk';
  for (let l of [-1, 1])
    rod(scarf, enemy ? '#e54924' : colour, V(0, 0, 0), V(l * 0.5, -0.3, -1.46), 0.18, 0.055, 4);
  merge(scarf);
  templates.set(name, obj);
  return obj.clone(true);
}
function createModel(unit, enemy) {
  let k = unit.k,
    root = group(scene),
    fig = actor(k, enemy, unit.lv);
  fig.rotation.y = unit.yaw || 0;
  root.add(fig);
  contact(root, enemy ? foeSize(k) * 2.8 : 5.6);
  if (!enemy) {
    root.add((root.userData.site = plinth(k, unit.lv)));
    fig.position.y = 0.56;
    let flag = group(root, 0, 0.73, 0);
    for (let i = 0; i < topRank; i++)
      piece(
        flag,
        octG,
        i < 3 ? gold : i < 6 ? 0x82fff2 : 0xff88e8,
        (i - 4) * 0.28,
        0.05,
        1.45,
        0.14,
        0.25,
        0.14
      );
    for (let q of flag.children) q.castShadow = true;
    root.userData.stars = flag;
  }
  let data = {
    root,
    fig,
    enemy,
    lv: unit.lv,
    body: fig.getObjectByName('body'),
    hand: fig.getObjectByName('hand'),
    off: fig.getObjectByName('off'),
    left: fig.getObjectByName('left'),
    right: fig.getObjectByName('right'),
    silk: fig.getObjectByName('silk'),
    age: 0,
    hurt: 0,
    attack: 0,
  };
  models.set(unit, data);
  return data;
}
let preview = null,
  previewK = -1;
function updateUnits(dt, now) {
  let all = new Set([...g.towers, ...g.mobs]);
  for (let [u, m] of models)
    if (!all.has(u)) {
      scene.remove(m.root);
      models.delete(u);
    }
  for (let u of all) {
    let enemy = u.hp !== undefined,
      m = models.get(u);
    if (!m) m = createModel(u, enemy);
    else if (!enemy && m.lv !== u.lv) {
      const old = m;
      scene.remove(old.root);
      m = createModel(u, false);
      m.fig.rotation.y = old.fig.rotation.y;
      m.attack = old.attack;
    }
    const f = m.fig;
    let walk = enemy ? Math.sin(u.d * 2.45) : 0,
      phase = now * 3 + u.id,
      bob = Math.sin(phase);
    let scale = enemy ? foeSize(u.k) : heroSize(u.lv);
    m.hurt = Math.max(0, m.hurt - dt);
    m.attack = Math.max(0, m.attack - dt);

    let h = enemy && Math.abs(u.z - 6) < 2.9 && Math.abs(u.x - 0.5) < 4.96 ? 0.33 : 0;
    m.root.position.set(u.x, h, u.z);
    f.rotation.y +=
      Math.atan2(Math.sin(u.yaw - f.rotation.y), Math.cos(u.yaw - f.rotation.y)) * Math.min(1, dt * 25);
    f.scale.setScalar(scale);
    f.position.y = (enemy ? Math.abs(walk) * 0.19 : 0.53) + bob * 0.027;
    if (!enemy) {
      m.age += dt;
      const born = clamp(m.age / 0.39, 0, 1);
      m.root.userData.site.scale.y = 0.04 + 0.96 * (1 - (1 - born) ** 3) + Math.sin(born * Math.PI) * 0.15;
      f.scale.y *= 1 + 0.016 * bob;
      f.position.y += 1.1 * (1 - born) ** 2;
      pose(m, u.k, m.attack > 0 ? 1 - m.attack / motionLength[u.k] : 0, phase);
      if (u.k === 2) {
        f.position.y += m.body.position.y;
        m.body.position.y = 0;
      }
      m.root.userData.stars.children.forEach((s, i) => (s.visible = i < u.lv));
      continue;
    }
    m.body.rotation.x = 0.07 - m.hurt * 1.8;
    m.body.position.z = -m.hurt * 1.2;
    m.left.rotation.x = walk * 0.74;
    m.right.rotation.x = -walk * 0.74;
    m.hand.rotation.x = walk * 0.48 - 0.21 + bob * 0.066;
    m.hand.rotation.y = 0;
    m.off.rotation.x = -walk * 0.49;
    m.silk.rotation.y = Math.sin(phase * 2) * 0.31;
    m.silk.rotation.x = bob * 0.19;
    if (u.stun > 0) m.body.rotation.z = Math.sin(now * 22) * 0.12;
    else m.body.rotation.z = 0;
  }
}
const fxPool = [],
  ringGeo = new T.RingGeometry(0.93, 1, 64),
  glowGeo = new T.IcosahedronGeometry(1, 0);
function effect(geo, color, time, update) {
  let q =
    fxPool.pop() ||
    new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }));
  q.geometry = geo;
  q.material.color.set(color);
  q.material.opacity = 1;
  q.visible = true;
  q.rotation.set(0, 0, 0);
  q.scale.setScalar(1);
  scene.add(q);
  effects.push({ q, life: time, time, update });
  update(q, 0);
}
function flash(p, c, r = 3, height = 0.16) {
  effect(ringGeo, c, 0.46, (q, t) => {
    q.position.set(p.x, height, p.z);
    q.rotation.x = -Math.PI / 2;
    q.scale.setScalar(0.1 + r * (1 - (1 - t) ** 3));
    q.material.opacity = (1 - t) * 0.94;
  });
}
function burst(p, c, n, h = 1.4) {
  for (let j = 0; j < n; j++) {
    let a = j * 2.4,
      r = rand(1, 3),
      x = p.x,
      z = p.z;
    effect(glowGeo, c, rand(0.22, 0.47), (q, t) => {
      q.position.set(x + r * Math.cos(a) * t, h + 3.3 * t - 4.5 * t * t, z + r * Math.sin(a) * t);
      q.scale.setScalar((1 - t) * 0.23);
    });
  }
}
function updateFx(dt) {
  for (const q of hitLights) q.intensity *= Math.exp(-dt * 10);
  for (let i = effects.length - 1; i >= 0; i--) {
    let e = effects[i];
    e.life -= dt;
    if (e.life <= 0) {
      scene.remove(e.q);
      fxPool.push(e.q);
      effects.splice(i, 1);
    } else e.update(e.q, 1 - e.life / e.time);
  }
}
function ring(col) {
  let mesh = new T.Mesh(
    ringGeo,
    new T.MeshBasicMaterial({
      color: col,
      opacity: 0.94,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}
const marker = ring('#f7cf77'),
  radius = ring('#f9de88'),
  disc = new T.Mesh(
    new T.CircleGeometry(1, 80),
    new T.MeshBasicMaterial({ color: 0xffcb5c, opacity: 0.12, transparent: true, depthWrite: false })
  );
disc.rotation.x = -Math.PI / 2;
disc.visible = false;
scene.add(disc);
radius.geometry = new T.RingGeometry(0.99, 1, 110);
function indicator(p, r, ok) {
  if (!p) {
    disc.visible = marker.visible = radius.visible = false;
    return;
  }
  for (let mesh of [disc, marker, radius]) {
    mesh.visible = true;
    mesh.position.set(p.x, 0.13, p.z);
    mesh.scale.setScalar(mesh === marker ? 1.9 : r);
    mesh.material.color.set(ok ? '#ffde7b' : '#ff4f38');
  }
}
