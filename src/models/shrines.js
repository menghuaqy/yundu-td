// Each foundation is merged once per school/rank. Its silhouette stays fixed when the hero turns.
function plinth(k, lv = 1) {
  const key = 'site' + k + '-' + lv;
  if (templates.has(key)) return templates.get(key).clone();
  const p = group(),
    trim = schools[k][6],
    stone = '#364257',
    wood = '#923d26',
    ivory = '#fff0c9',
    h = 0.75 + lv * 0.14;
  tube(p, '#20212f', 0, 0.16, 0, 1.68, 1.82, 0.31, 12);
  tube(p, gold, 0, 0.34, 0, 1.68, 1.69, 0.08, 12);
  tube(p, stone, 0, 0.46, 0, 1.56, 1.67, 0.17, 12);
  for (let i = 0; i < 12; i++) {
    let a = (i * tau) / 12,
      b = group(p);
    b.rotation.y = a;
    box(b, i % 2 ? trim : gold, 0, 0.55, 1.46, 0.54, 0.085, 0.085);
    if (lv >= 3) piece(b, octG, i % 2 ? ivory : trim, 0, 0.25, 1.71, 0.18, 0.22, 0.12);
  }
  if (k === 0) {
    for (const d of [-1, 1]) {
      tube(p, wood, d * 1.16, h + 0.35, -0.98, 0.13, 0.18, h * 2);
      tube(p, gold, d * 1.16, h * 2, -0.98, 0.22, 0.22, 0.2);
      ball(p, '#ff6819', d * 1.45, h * 2 - 0.14, -0.91, 0.21, 0.3, 0.21);
    }
    for (let i = 0; i < (lv >= 4 ? 2 : 1); i++) {
      const y = h * 2 + 0.39 + i * 0.62;
      box(p, gold, 0, y, -1.03, 3.4 - i * 0.62, 0.09, 1);
      for (let j = 0; j < 3; j++)
        box(p, stone, 0, y + 0.14 + j * 0.15, -1.03, 3.55 - i * 0.68 - j * 0.68, 0.21, 1.26 - 0.32 * j);
      for (const d of [-1, 1])
        rod(
          p,
          gold,
          V(d * (1.25 - i * 0.31), y + 0.12, -1),
          V(d * (1.92 - i * 0.31), y + 0.51, -1),
          0.15,
          0.025
        );
    }
  } else if (k === 1) {
    let wheel = group(p, 0, 1.35 * h, -1.1);
    wheel.rotation.x = 0.18;
    const radius = 0.97 + h * 0.35;
    for (let i = 0; i < 8; i++) {
      const b = group(wheel);
      b.rotation.z = (i * tau) / 8;
      box(b, gold, 0, radius + 0.12, 0, 0.93, 0.09, 0.13);
      for (let j = 0; j < 3; j++) {
        let y = radius - 0.16 * j;
        if (i & (1 << j)) for (let d of [-1, 1]) box(b, trim, d * 0.21, y, 0, 0.31, 0.09, 0.13);
        else box(b, ivory, 0, y, 0, 0.72, 0.09, 0.13);
      }
    }
  } else if (k === 2) {
    for (let i = 0; i < 12; i++) {
      const b = group(p);
      b.rotation.y = (i * tau) / 12;
      const l = i % 2 ? 0.68 : 1;
      piece(b, octG, i % 2 ? ivory : trim, 0, 0.55 + 0.32 * h * l, 1.43, 0.36, 0.79 * h * l, 0.27, 0.65);
      if (lv >= 4) piece(b, octG, '#ff7fa5', 0, 0.65, 1.65, 0.15, 0.6, 0.19, 1.2);
    }
  } else if (k === 3) {
    for (const d of [-1, 1]) {
      box(p, wood, d * 1.22, 0.47 + h * 0.52, -0.63, 0.47, h, 0.67);
      box(p, gold, d * 1.22, h + 0.48, -0.63, 0.57, 0.26, 0.84);
      for (let i = -1; i <= 1; i++) {
        let b = group(p, d * 1.21, h + 0.45, -0.56);
        b.rotation.z = i * 0.42;
        tube(b, stone, 0, 0.46, 0, 0.14, 0.18, 0.99, 6);
        piece(b, octG, trim, 0, 1.05, 0, 0.12, 0.46, 0.12);
      }
    }
  } else if (k === 4) {
    rod(p, wood, V(-1.14, 0.2, -0.81), V(-1.53, 2.84 * h, -0.81), 0.09);
    box(p, gold, -1.06, 2.8 * h, -0.81, 1.68, 0.1, 0.14);
    for (let j = 0; j < 5; j++)
      box(
        p,
        j === 1 || j === 4 ? gold : '#cf4121',
        -1.19 + 0.1 * Math.sin(j),
        h * (2.64 - 0.25 * j),
        -0.81,
        0.97,
        h * 0.27,
        0.11
      );
    for (let i = 0; i < Math.min(3, lv); i++) {
      const b = group(p, 1.26, 0.94, -0.83 + 0.67 * i);
      ball(b, '#763520', 0, 0, 0, 0.43, 0.54, 0.43);
      tube(b, '#ed401e', 0, 0.43, 0, 0.26, 0.32, 0.21);
      box(b, gold, 0, 0, 0.4, 0.32, 0.32, 0.05, 0, 0, 0.78);
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const b = group(p, i * 0.56, 0.46, -1.03);
      b.rotation.z = -i * 0.18;
      const l = h * (1.96 - 0.32 * Math.abs(i));
      piece(b, octG, i % 2 ? ivory : trim, 0, l * 0.46, 0, 0.22, l * 0.63, 0.16);
      box(b, gold, 0, l, 0, 0.74, 0.14, 0.23);
      tube(b, wood, 0, l + 0.35, 0, 0.08, 0.1, 0.7);
      piece(b, octG, gold, 0, l + 0.71, 0, 0.12, 0.19, 0.12);
    }
  }
  merge(p);
  templates.set(key, p);
  return p.clone();
}
const contactGeo = new T.PlaneGeometry(1, 1);
let contactMat;
function contact(root, size) {
  if (!contactMat) {
    const el = document.createElement('canvas');
    el.width = el.height = 64;
    let c = el.getContext('2d'),
      a = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    a.addColorStop(0, '#10081bf0');
    a.addColorStop(0.54, '#15071c99');
    a.addColorStop(1, '#170b1c00');
    c.fillStyle = a;
    c.fillRect(0, 0, 64, 64);
    contactMat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(el),
      transparent: true,
      depthWrite: false,
    });
  }
  const q = new T.Mesh(contactGeo, contactMat);
  q.rotation.x = -Math.PI / 2;
  q.position.y = 0.045;
  q.scale.setScalar(size);
  root.add(q);
}
