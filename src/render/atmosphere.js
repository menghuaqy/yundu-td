// The same lighting rig is used for live rendering and the offline atlas.
function resolution() {
  const level = quality === 'auto' ? detail : ['low', 'medium', 'high'].indexOf(quality);
  const pixels = [850000, 1850000, 4200000][level];
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio || 1,
      compact ? [1, 1.45, 2][level] : 2,
      Math.sqrt(pixels / (innerWidth * innerHeight))
    )
  );
  renderer.shadowMap.enabled = level > 0;
  const size = level === 2 ? 2048 : compact ? 1024 : 1536;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(size, size);
  }
}
sun.color.setHex(0xffd5b0);
sun.intensity = 1.84;
sky.color.setHex(0xaccaff);
sky.groundColor.setHex(0x886986);
sky.intensity = 1.32;
rim.color.setHex(0xffaa67);
rim.intensity = 1.07;
scene.background.setHex(0x694963);
const lights = [];
for (let s = 6; s < lengthRoad - 3; s += 11) {
  const p = point(s),
    x = p.x + 2.67 * Math.cos(p.yaw),
    z = p.z - 2.67 * Math.sin(p.yaw);
  if (Math.abs(x - river(z)) >= 4.6) lights.push([x, 1.8, z, 1]);
}
const posts = lights.length;
for (let side of [-1, 1]) {
  for (let x of [-4, 5]) lights.push([x, 1.53, 6 + side * 2.52, 1.1]);
  for (const [x, z] of [
    [46.8, 14],
    [-49, -14],
  ])
    for (let sign of [-1, 1]) lights.push([x + side * 1.3, 3.8, z + sign * 2.1, 1.3]);
  for (const [x, z] of [
    [-16, -25],
    [38, -26],
    [-51, 12],
  ])
    lights.push([x + side * 2.6, 3.2, z + 2.3, 1.5]);
}
function dressTerrain(c) {
  const dusk = c.createLinearGradient(-42, -22, 10, 29);
  dusk.addColorStop(0, '#a5524829');
  dusk.addColorStop(0.42, '#482d651f');
  dusk.addColorStop(1, '#1615404f');
  c.fillStyle = dusk;
  c.fillRect(-72, -48, 144, 96);
  function wash(x, z, r, tone) {
    const a = c.createRadialGradient(x, z, 0, x, z, r);
    a.addColorStop(0, tone);
    a.addColorStop(1, tone.slice(0, 7) + '00');
    c.fillStyle = a;
    c.fillRect(x - r, z - r, r * 2, r * 2);
  }
  for (let i = 0; i < 275; i++) {
    const x = rand(-55, 55),
      z = one([-1, 1]) * rand(24, 34);
    wash(x, z, rand(3, 9), '#15112766');
  }
  for (let d = 0; d < lengthRoad; d += 1.04) {
    const p = point(d);
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    for (let j = 0; j < 4; j++) {
      let x = j - 2 + rand(0.06, 0.23),
        z = rand(-0.54, -0.45),
        w = rand(0.7, 1);
      c.beginPath();
      c.moveTo(x + 0.12, z);
      c.lineTo(x + w, z + 0.05);
      c.lineTo(x + w - 0.07, z + 0.83);
      c.lineTo(x + 0.02, z + 0.9);
      c.lineTo(x, z + 0.19);
      c.closePath();
      c.fillStyle = one(['#79514b40', '#fff3d129', '#85494330', '#77535c30']);
      c.fill();
      c.strokeStyle = '#51333142';
      c.lineWidth = 0.05;
      c.stroke();
    }
    c.restore();
  }
  for (let i = 0; i < 400; i++) {
    let x = rand(-55, 55),
      z = rand(-29, 29);
    if (Math.abs(x - river(z)) < 3) continue;
    if (roadDist({ x, z }) > 3.6)
      wash(x, z, rand(1.8, 6), one(['#23314360', '#af5d3138', '#e4a33f42', '#183d495e']));
    for (let j = 0; j < 22; j++) {
      c.save();
      c.translate(x + rand(-1.8, 1.8), z + rand(-1.1, 1.1));
      c.rotate(rand(0, 6));
      c.fillStyle = one(['#ee681dce', '#eb4220cc', '#962632bd', '#ffd053c2']);
      c.fillRect(0, 0, rand(0.11, 0.31), 0.12);
      c.restore();
    }
  }
  for (const [x, y, z, r] of lights) wash(x, z, r * 5, '#ff9c30c8');
}
// Batch the light halos into one draw. Billboard size is specified in world units.
function lanternGlow() {
  const v = [],
    uv = [],
    idx = [];
  for (const [x, y, z, r] of lights) {
    const i = v.length / 3;
    for (const [u, w] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      v.push(x, y, z);
      uv.push(u, w, r);
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setAttribute('corner', new T.Float32BufferAttribute(uv, 3));
  geo.setIndex(idx);
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'attribute vec3 corner; varying vec2 p; uniform float time; void main(){p=corner.xy;vec4 a=modelViewMatrix*vec4(position,1.);a.xy+=p*corner.z*(3.9+.17*sin(time*3.+position.x));a.z+=.66;gl_Position=projectionMatrix*a;}',
    fragmentShader:
      'varying vec2 p;void main(){float d=length(p);float k=pow(max(0.,1.-d),3.);gl_FragColor=vec4(vec3(1.,.38,.062)*k*.79+vec3(1.,.85,.5)*exp(-d*22.)*1.8,1.);}',
  });
  const mesh = new T.Mesh(geo, mat);
  landGroup.add(mesh);
  return mat.uniforms.time;
}
function scenery(p, roof) {
  for (const [x, z] of [
    [-16, -25],
    [38, -26],
    [-51, 12],
  ]) {
    box(p, '#352a36', x, 1.86, z, 7.6, 3.8, 4.5);
    for (let i = -3; i <= 3; i++) {
      box(p, i ? '#ee9740' : '#8c2920', x + i, 1.96, z + 2.26, 0.82, 2.28, 0.08);
      for (let j = 1; j <= 3; j++) box(p, '#472129', x + i, j * 0.51 + 1, z + 2.33, 0.86, 0.07, 0.07);
    }
    roof(p, x, 4, z, 10, 6);
    for (let i of [-1, 1]) box(p, '#bb3d23', x + i * 3.58, 2, z + 2.52, 0.34, 4, 0.34);
  }
  for (const [x, y, z, r] of lights.slice(posts)) {
    ball(p, '#ff651d', x, y, z, 0.31 * r, 0.45 * r, 0.31 * r);
    for (const j of [-1, 1]) tube(p, '#ffce7a', x, y + j * 0.36 * r, z, 0.22 * r, 0.22 * r, 0.14, 6);
  }
  for (let i = 0; i < 540; i++) {
    let z = rand(-26, 26),
      x = rand(-51, 51);
    if (Math.abs(x - river(z)) < 3.2 || roadDist({ x, z }) < 2.91) continue;
    const h = rand(0.13, 0.47);
    for (let j = -1; j <= 1; j++)
      piece(
        p,
        octG,
        one(['#ce682b', '#efaa44', '#647536', '#7c6031']),
        x + j * 0.16,
        h * 0.42,
        z,
        0.095,
        h,
        0.09,
        0.21,
        i,
        -j * 0.64
      );
  }
}
function mapleLeaf() {
  const shape = new T.Shape();
  for (const [x, y] of [
    [0, -1],
    [0.1, -0.38],
    [0.73, -0.53],
    [0.56, -0.27],
    [1, 0.18],
    [0.64, 0.16],
    [0.62, 0.55],
    [0.24, 0.22],
    [0, 1],
    [-0.24, 0.22],
    [-0.62, 0.55],
    [-0.64, 0.16],
    [-1, 0.18],
    [-0.56, -0.27],
    [-0.73, -0.53],
    [-0.1, -0.38],
  ])
    shape.lineTo(x, y);
  return new T.ShapeGeometry(shape);
}
function skyParticles() {
  const lightTime = lanternGlow(),
    n = 290,
    mesh = new T.InstancedMesh(mapleLeaf(), new T.MeshBasicMaterial({ side: T.DoubleSide }), n),
    tmp = new T.Object3D();
  const seeds = Array.from({ length: n }, (_, i) => {
    mesh.setColorAt(i, new T.Color(one([0xff8222, 0xde341c, 0xffb33f, 0xffd674])));
    return [rand(-54, 54), rand(0, 15), rand(-27, 27), rand(0.4, 1.25)];
  });
  mesh.frustumCulled = false;
  landGroup.add(mesh);
  return (t) => {
    lightTime.value = t;
    mesh.count = renderer.shadowMap.enabled ? n : 85;
    for (let i = 0; i < mesh.count; i++) {
      let [x, y, z, s] = seeds[i],
        u = t * s + i,
        h = 15 - ((y + t * s) % 15);
      tmp.position.set(x + Math.sin(u * 0.58) * 3, h, z + Math.cos(u * 0.8) * 1.5);
      tmp.rotation.set(u, 2 * u, u * 0.7);
      tmp.scale.set(0.18, 0.21, 0.16).multiplyScalar(Math.min(1, h));
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
