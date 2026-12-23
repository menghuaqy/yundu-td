function terrain() {
  let [tex, c] = canvasTex(2880, 1920);
  c.scale(20, 20);
  c.translate(72, 48);
  c.fillStyle = '#728065';
  c.fillRect(-72, -48, 144, 96);
  for (let i = 0; i < 2700; i++) {
    let x = rand(-66, 66),
      z = rand(-44, 44),
      r = rand(0.3, 7);
    let grad = c.createRadialGradient(x, z, 0, x, z, r);
    grad.addColorStop(0, one(['#416e542e', '#d5c85d40', '#2b704e38', '#aaa93426']));
    grad.addColorStop(1, '#76974000');
    c.fillStyle = grad;
    c.fillRect(x - r, z - r, r * 2, r * 2);
  }
  for (let i = 0; i < 50000; i++) {
    c.fillStyle = one(['#486e4237', '#e2d47744', '#f9e49039', '#154c391e']);
    c.fillRect(rand(-58, 58), rand(-32, 32), rand(0.04, 0.22), rand(0.03, 0.18));
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  function stroke(list, color, width) {
    c.beginPath();
    for (let p of list) c.lineTo(p.x, p.z);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  let riverPts = Array.from({ length: 97 }, (_, i) => ({ x: river(i - 48), z: i - 48 }));
  for (let [w, col] of [
    [9, '#53764c44'],
    [7.6, '#4b764c80'],
    [6.45, '#527555'],
    [5.85, '#cfba85'],
    [5.55, '#659583'],
    [5.2, '#389798'],
    [4.5, '#308789'],
  ])
    stroke(riverPts, col, w);
  for (let [w, col] of [
    [6.9, '#595b3240'],
    [5.95, '#63583133'],
    [5.25, '#8e774f'],
    [5.03, '#c59c63'],
    [4.43, '#ac8a5e'],
    [4.24, '#e3be82'],
    [3.5, '#e3c58e'],
  ])
    stroke(path, col, w);
  for (let d = 0; d < lengthRoad; d += 0.81) {
    let p = point(d);
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    for (let s of [-1, 1]) {
      c.fillStyle = one(['#e1c28a', '#c3ab7a', '#d1ad75', '#f4d6a3']);
      c.fillRect(s * 2.34 - 0.15, -0.38, 0.3, 0.76);
    }
    for (let j = 0; j < 10; j++) {
      c.fillStyle = one(['#ab824933', '#fff3bb4f', '#96724633']);
      c.fillRect(rand(-2, 2), rand(-0.4, 0.4), rand(0.08, 0.38), rand(0.05, 0.21));
    }
    if (d % 6 < 0.82) {
      c.fillStyle = '#fae2a860';
      c.fillRect(-1.22, -0.48, 2.44, 0.89);
    }
    c.restore();
  }
  for (let i = 0; i < 620; i++) {
    let z = rand(-37, 37);
    c.fillStyle = '#b4ffe350';
    c.fillRect(river(z) + rand(-2.5, 2.5), z, 0.055, rand(0.2, 1));
  }
  dressTerrain(c);
  let floor = new T.Mesh(
    new T.PlaneGeometry(144, 96),
    new T.MeshStandardMaterial({ map: tex, roughness: 1 })
  );
  floor.userData.owned = true;
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.material.color.setHex(0x98aaca);
  landGroup.add(floor);
}
let landGroup,
  animateLand = () => {};
function setupWorld() {
  if (landGroup) return;
  landGroup = group(scene);
  seed = 4208;
  terrain();

  const grove = group(),
    backdrop = group();
  function roof(p, x, y, z, w, d) {
    let q = group(p, x, y, z);
    for (let j = 0; j < 5; j++) {
      let f = 1 - j * 0.156;
      box(q, j ? '#23414a' : '#172c35', 0, j * w * 0.046, 0, w * f, 0.066 * w, d * f);
      if (j === 0) box(q, '#d4a058', 0, -w * 0.043, 0, w * 1.01, 0.03 * w, d * 1.01);
    }
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        rod(
          q,
          '#193a42',
          V(a * w * 0.28, w * 0.07, b * d * 0.32),
          V(a * w * 0.54, w * 0.096, b * d * 0.54),
          w * 0.079,
          0.02
        );
        ball(q, '#f4c171', a * w * 0.53, w * 0.1, b * d * 0.53, w * 0.029, w * 0.05, w * 0.029);
      }
    box(q, '#ce8b46', 0, w * 0.242, 0, w * 0.48, w * 0.042, 0.25);
  }
  function gate(x, z, sign) {
    let q = group(grove, x, 0, z);
    q.rotation.y = Math.PI / 2;
    for (let a of [-1, 1]) {
      box(q, '#585a51', a * 3, 0.61, 0, 1.35, 1.22, 1.45);
      tube(q, '#992e22', a * 3, 3, 0, 0.34, 0.44, 5);
      for (let h of [1.2, 4.5, 5.3]) tube(q, '#f3ad4e', a * 3, h, 0, 0.48, 0.48, 0.22);
      for (let b of [-1, 1]) ball(q, '#ec4726', a * 2.1, 3.8, b * 1.3, 0.43, 0.69, 0.43);
    }
    box(q, '#872d22', 0, 5, 0, 7.8, 0.9, 1.52);
    box(q, '#1b3332', 0, 5, 0, 3.4, 1, 1.86);
    roof(q, 0, 5.85, 0, 9.4, 4.9);
    if (sign) roof(q, 0, 7.5, 0, 6.7, 3.6);
  }
  gate(46.8, 14, true);
  gate(-49, -14, false);
  function pagoda(x, z, s) {
    let p = group(grove, x, 0, z);
    p.scale.setScalar(s);
    box(p, '#80775f', 0, 0.7, 0, 7, 1.4, 7);
    for (let i = 0; i < 4; i++) {
      let w = 6 - i * 0.88,
        h = 1.6 + i * 3.5;
      box(p, '#a93421', 0, h + 1.1, 0, w, 3, w);
      for (let a of [-1, 1])
        for (let b of [-1, 1]) box(p, '#ffd283', a * w * 0.29, h + 1, b * w * 0.5, w * 0.23, 1.12, 0.1);
      roof(p, 0, h + 2.5, 0, w * 1.52, w * 1.52);
    }
    tube(p, '#f2bb57', 0, 17, 0, 0, 0.38, 4);
  }
  pagoda(-37, -28, 0.89);
  pagoda(19, -31, 0.91);
  pagoda(55, 5, 0.78);
  function tree(x, z, s, kind) {
    let p = grove;
    rod(p, '#5d3929', V(x, 0, z), V(x + s * 0.21, s * 2.7, z), s * 0.24, s * 0.12);
    if (kind === 0) {
      for (let j = 0; j < 3; j++)
        tube(
          p,
          ['#16433b', '#1d624a', '#3b8052'][j],
          x,
          s * (2 + j * 0.97),
          z,
          0.02,
          s * (1.63 - j * 0.34),
          s * 2.9,
          7
        );
    } else {
      let colors =
        kind === 1
          ? ['#a62c16', '#c84420', '#ef6924', '#ff9a31']
          : kind === 2
            ? ['#813224', '#c25727', '#f19634', '#ffcc52']
            : ['#742039', '#af263b', '#cf3643', '#ff6151'];
      for (let i = 0; i < 5; i++) {
        let a = i * 2.4,
          u = x + Math.cos(a) * s * (i === 4 ? 0.14 : 1.05),
          v = z + Math.sin(a) * s * (i === 4 ? 0.14 : 1.05);
        let h = s * (2.3 + i * 0.43);
        rod(p, '#663a22', V(x, s * 1.46, z), V(u, h, v), s * 0.15, s * 0.07);
        ball(p, colors[Math.min(3, i)], u, h, v, s * rand(1.15, 1.7), s * 0.84, s * 1.47, 0, a, 0.09);
        for (let j = 0; j < 4; j++) {
          const b = a + j * 1.57,
            l = s * (1.06 + 0.19 * Math.sin(x + j));
          piece(
            p,
            octG,
            colors[Math.min(3, Math.max(0, i + (j % 2 ? 1 : -1)))],
            u + l * Math.cos(b),
            h + s * (j % 2 ? 0.36 : -0.2),
            v + l * Math.sin(b),
            s * 0.93,
            s * 0.64,
            s * 0.98,
            0.18,
            b,
            0.24
          );
        }
      }
    }
  }
  for (let i = 0; i < 270; i++) {
    let a = rand(0, tau),
      x = rand(61, 87) * Math.cos(a),
      z = rand(39, 56) * Math.sin(a);
    if (Math.abs(z) < 34 && Math.abs(x) < 57) continue;
    let h = rand(7, 32);
    ball(
      backdrop,
      one(['#476860', '#53796a', '#678c7f', '#496b68']),
      x * 1.145,
      h * 0.13 - 2,
      z * 1.18,
      rand(4, 10),
      h,
      rand(5, 9),
      0.1,
      a,
      0.2
    );
    if (h > 23)
      ball(backdrop, '#a4bfb1', x * 1.145 - h * 0.144, h * 0.95, z * 1.18, 5.3, h * 0.2, 5, 0.1, a, 0.2);
  }
  for (let i = 0; i < 415; i++) {
    let side = i % 4,
      x = side < 2 ? rand(-56, 56) : (side === 2 ? 1 : -1) * rand(50, 59),
      z = side < 2 ? (side ? -1 : 1) * rand(25, 34) : rand(-27, 27);
    if (Math.abs(x - river(z)) < 3.4 || roadDist({ x, z }) < 5) continue;
    tree(x, z, rand(0.65, z > 21 ? 1.14 : 1.77), one([0, 1, 1, 1, 1, 2, 3]));
  }
  for (let i = 0; i < 215; i++) {
    let z = rand(-31, 30),
      x = river(z) + one([-1, 1]) * rand(2.58, 3.38),
      s = rand(0.24, 0.84);
    if (Math.abs(z - 6) < 3.2) continue;
    ball(grove, one(['#536756', '#929274', '#a99566']), x, 0, z, s, s * 0.78, s * 1.23, 0, i);
  }
  for (let i = 0; i < 1600; i++) {
    let x = rand(-50, 50),
      z = rand(-24, 24);
    if (Math.abs(x - river(z)) < 3.3 || roadDist({ x, z }) < 2.75) continue;
    let s = rand(0.07, 0.22);
    ball(
      grove,
      one(['#b6ba55', '#72963a', '#ffd063', '#649550', '#e3952d']),
      x,
      0.08,
      z,
      s * 1.6,
      s,
      s,
      0,
      i
    );
  }
  for (let i = -5; i <= 5; i++)
    box(grove, i % 2 ? '#a35c31' : '#b27139', 0.5 + i * 0.84, 0.16, 6, 0.8, 0.34, 5.35);
  for (let a of [-1, 1]) {
    box(grove, '#973723', 0.5, 0.98, 6 + a * 2.52, 9.55, 0.22, 0.24);
    for (let x = -4; x <= 5; x += 1.5) {
      box(grove, '#a03820', x, 0.62, 6 + a * 2.52, 0.24, 1.25, 0.24);
      ball(grove, '#f1ac53', x, 1.32, 6 + a * 2.52, 0.21, 0.22, 0.21);
    }
  }
  for (const [x, y, z] of lights.slice(0, posts)) {
    box(grove, '#563731', x, 0.76, z, 0.16, 1.6, 0.16);
    ball(grove, '#ff5d26', x, 1.8, z, 0.31, 0.43, 0.31);
    tube(grove, '#2c4142', x, 2.18, z, 0.04, 0.42, 0.31, 5);
  }
  for (let m of backdrop.children)
    if (m.position.z > 0) {
      m.position.y *= 0.42;
      m.scale.y *= 0.42;
    }
  scenery(grove, roof);
  instance(grove);
  instance(backdrop, false);
  const arrowMat = new T.MeshBasicMaterial({ color: 0xfff1b2, opacity: 0.72, transparent: true });
  const arrows = new T.InstancedMesh(new T.ConeGeometry(0.36, 0.97, 3), arrowMat, 22);
  const water = new T.InstancedMesh(boxG, arrowMat, 75),
    tmp = new T.Object3D();
  const ripples = Array.from({ length: 75 }, () => [rand(0.18, 0.8), rand(-26, 26)]);
  arrows.frustumCulled = water.frustumCulled = false;
  landGroup.add(arrows, water);
  const weather = skyParticles();
  scene.userData.animated = [arrows, water];
  animateLand = function (time) {
    weather(time);
    arrows.visible = !g.running;
    if (arrows.visible) {
      tmp.scale.setScalar(1);
      for (let i = 0; i < 22; i++) {
        let q = point((time * 3.7 + (i * lengthRoad) / 22) % lengthRoad);
        tmp.position.set(q.x, Math.abs(q.z - 6) < 2 && Math.abs(q.x - 0.5) < 5 ? 0.43 : 0.08, q.z);
        tmp.rotation.set(Math.PI / 2, q.yaw, 0, 'YXZ');
        tmp.updateMatrix();
        arrows.setMatrixAt(i, tmp.matrix);
      }
      arrows.instanceMatrix.needsUpdate = true;
    }
    tmp.rotation.set(0, 0, 0);
    ripples.forEach(([size, offset], i) => {
      const z = ((offset + 26 + time * 0.92) % 52) - 26;
      tmp.position.set(river(z) + 2.38 * Math.sin(i * 4.2), 0.05, z);
      tmp.scale.set(0.055, 0.028, size);
      tmp.updateMatrix();
      water.setMatrixAt(i, tmp.matrix);
    });
    water.instanceMatrix.needsUpdate = true;
  };
}
