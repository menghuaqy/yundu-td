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
  h.position.set(0.467, 2.326, 0);
  o.position.set(-0.467, 2.326, 0);
  b.position.set(0, 0, 0);
  h.rotation.set(-0.28 + sway, 0, 0);
  o.rotation.set(-0.16 - sway, 0, 0);
  b.rotation.set(0, 0, 0);
  m.left.rotation.x = m.right.rotation.x = 0;
  switch (k) {
    case 0: // Step through a full staff sweep.
      b.rotation.y = 0.6 * wind - 0.68 * strike;
      h.rotation.set(-0.36 - 0.38 * wind, 0.1 + 1.24 * wind - 1.67 * strike, -0.3 - 1.12 * strike);
      o.rotation.set(-0.44, -0.36 + 0.9 * wind, 0.65 * strike);
      m.left.rotation.x = -0.58 * arc;
      b.position.y = -0.18 * arc;
      break;
    case 1: // Raise sword, then point it into the chain.
      h.rotation.set(-1.16 - 1.08 * wind + 0.83 * strike, 0.52 - 0.87 * strike, -0.34);
      o.rotation.set(-0.57 - 0.4 * arc, -0.45, -0.78 * arc);
      b.position.y = 0.14 * arc;
      b.rotation.y = -0.38 * strike;
      break;
    case 2: // Lift both sleeves and open a lotus.
      h.rotation.set(-0.16 - 0.58 * arc, 0.36 + arc * 0.32, -0.21 - 0.52 * arc);
      o.rotation.set(-0.48 - 1.03 * arc, -0.27 - 0.6 * arc, -0.42 - 0.68 * arc);
      b.rotation.y = 0.31 * wind - 0.32 * strike;
      b.position.y = 0.28 * arc;
      m.right.rotation.x = 0.43 * arc;
      break;
    case 3: // Brace the crossbow and recoil.
      h.rotation.set(-0.23 + 0.11 * wind - 0.33 * strike, -0.17, 0.12);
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
  const rest = 1 - arc;
  o.rotation.x += rest * [0.29, 1.13, 0.78, 0.17, 0.24, 1.05][k];
  o.rotation.z += rest * [-0.12, -0.27, -0.38, 0.12, -0.04, -0.24][k];
  h.rotation.y += rest * [0.05, 0.06, 0.02, -0.09, 0.04, 0.19][k];
  h.rotation.x += sway + rest * [0.187, 0.52, 0.103, 0.022, 0.173, 0.46][k];
  o.rotation.y += rest * [0.76, 0.584, 0.743, 0, 0.755, 0.748][k];
  b.rotation.y += rest * [0.18, -0.17, 0.126, -0.195, 0.252, -0.244][k];
  o.rotation.x -= sway;
  expressionRig(m, phase, strike);
  m.silk.rotation.y = 0.22 * Math.sin(phase) - b.rotation.y * 0.48;
  m.silk.rotation.x = 0.08 * Math.cos(phase) - arc * 0.49;
}
function rig(f) {
  return Object.fromEntries(
    ['body', 'left', 'right', 'hand', 'off', 'silk', 'hindA', 'hindB', 'neck', 'visage'].map((n) => [
      n,
      f.getObjectByName(n),
    ])
  );
}
function actor(k, enemy, lv = 1, title) {
  const id = foeIndex(k, title),
    name = enemy ? 'm' + id : 'h' + k + '-' + lv;
  if (!templates.has(name)) {
    const obj = group();
    if (enemy) raider(obj, k, id);
    else disciple(obj, k, lv);
    templates.set(name, obj);
  }
  return templates.get(name).clone(true);
}
function createModel(unit, enemy) {
  let k = unit.k,
    root = group(scene),
    fig = actor(k, enemy, unit.lv, unit.name);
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
    ...rig(fig),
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
    f.position.y = (enemy ? Math.abs(walk) * 0.081 : 0.53) + bob * 0.027;
    if (!enemy) {
      m.age += dt;
      const born = clamp(m.age / 0.39, 0, 1);
      m.root.userData.site.scale.y = 0.04 + 0.96 * (1 - (1 - born) ** 3) + Math.sin(born * Math.PI) * 0.15;
      f.scale.y *= 1 + 0.016 * bob;
      f.position.y += 1.1 * (1 - born) ** 2;
      pose(m, u.k, m.attack > 0 ? 1 - m.attack / motionLength[u.k] : 0, phase);
      if (m.attack > 0 && martial(u)) {
        const phase = Math.sin((Math.PI * m.attack) / motionLength[u.k]),
          swing = phase * (u.lv === 9 ? 1.24 : u.lv >= 8 ? 1 : 0.74);
        if (u.branch === 'A') {
          m.body.position.y += swing * [0.08, 0.24, 0.31, 0.05, 0.12, 0.22][u.k];
          m.hand.rotation.z += swing * [0.52, 0.48, 0.4, 0.18, -0.39, 0.31][u.k];
          m.off.rotation.z -= swing * 0.36;
        } else {
          m.body.rotation.y += swing * [-0.42, 0.42, 0.69, -0.22, -0.44, 0.62][u.k];
          m.hand.rotation.x -= swing * [0.36, 0.31, 0.34, 0.15, 0.52, 0.42][u.k];
          m.hand.position.z += 0.28 * swing;
        }
      }
      if (u.k === 2) {
        f.position.y += m.body.position.y;
        m.body.position.y = 0;
      }
      m.root.userData.stars.children.forEach((s, i) => (s.visible = i < u.lv));
      continue;
    }
    march(m, u.k, u.d * 2.45, phase, m.hurt);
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
