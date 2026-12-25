const $ = (id) => document.getElementById(id),
  T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let quality = 'auto',
  detail = 1;
try {
  quality = localStorage.getItem('yd-quality') || 'auto';
} catch {}
if (!['auto', 'high', 'medium', 'low'].includes(quality)) quality = 'auto';
let renderer = null,
  flat = location.hash === '#lite' || new URLSearchParams(location.search).get('lite') === '1';
function initGPU() {
  try {
    const el = $('view'),
      gl = el.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', alpha: false });
    if (!gl || gl.isContextLost()) return false;
    renderer = new T.WebGLRenderer({ canvas: el, context: gl });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    return true;
  } catch (e) {
    console.warn('3D initialization failed', e);
    renderer = null;
    return false;
  }
}
if (!flat) flat = !initGPU();
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.5, 285);
scene.background = new T.Color(0x9bbeb5);
scene.fog = new T.FogExp2(0x224169, 0.00071);
const sky = new T.HemisphereLight(0xa5c3ff, 0x645984, 1.2),
  rim = new T.DirectionalLight(0xffc487, 1);
rim.position.set(36, 14, 20);
scene.add(sky, rim);
const sun = new T.DirectionalLight(0xffe5bc, 2.08);
sun.position.set(-34, 34, -41);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 59, bottom: -59, near: 0.1, far: 156 });
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00026;
scene.add(sun);
const focus = V(0, 0, 1);
let yaw = 0,
  tilt = 0.99,
  zoom = 1,
  wide = 1,
  camRange = 100;
const compactQuery = matchMedia('(max-width: 950px), (max-height: 610px), (pointer: coarse)');
let compact = false,
  portrait = false;
function updateCam() {
  let d = camRange / zoom;
  camera.position.set(
    focus.x + Math.sin(yaw) * Math.cos(tilt) * d,
    d * Math.sin(tilt),
    focus.z + Math.cos(yaw) * Math.cos(tilt) * d
  );
  camera.lookAt(focus);
  camera.updateMatrixWorld();
}
function resize() {
  wide = innerWidth / innerHeight;
  let next = compactQuery.matches,
    tall = next && wide < 1;
  if (compact !== next || tall !== portrait) {
    compact = next;
    portrait = tall;
    yaw = tall ? Math.PI / 2 : 0;
    tilt = compact ? 1.24 : 0.99;
    document.body.classList.toggle('mobile', compact);
    document.body.classList.toggle('vertical', portrait);
  }
  if (renderer && !flat) {
    resolution();
    renderer.setSize(innerWidth, innerHeight, false);
  }
  for (const el of [$('view'), $('safeview')]) {
    el.style.width = '100%';
    el.style.height = '100%';
  }
  camera.aspect = wide;
  camRange = portrait
    ? Math.max(innerHeight < 700 ? 274 : 245, 92 / wide)
    : compact
      ? Math.max(116, 179 / wide)
      : Math.max(104, 193 / wide);
  camera.far = Math.max(285, camRange * 1.25 + 120);
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    innerHeight * (portrait ? 0.05 : compact ? 0.018 : -0.036),
    innerWidth,
    innerHeight
  );
  camera.updateProjectionMatrix();
  updateCam();
}
addEventListener('resize', resize);
resize();
let seed = 4208;
function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return mix(a, b, seed / 4294967296);
}
const one = (a) => a[Math.floor(rand(0, a.length))],
  tau = Math.PI * 2;
let geometries = new Map();
const getGeo = (key, make) => {
  if (!geometries.has(key)) geometries.set(key, make());
  return geometries.get(key);
};
const tiles = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
  flatShading: true,
  side: T.DoubleSide,
});
const plain = new T.MeshStandardMaterial({ roughness: 0.87, flatShading: true }),
  colored = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, flatShading: true });
function group(parent, x = 0, y = 0, z = 0) {
  let q = new T.Group();
  q.position.set(x, y, z);
  parent?.add(q);
  return q;
}
const palette = new Map();
function piece(parent, geo, color, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
  if (!palette.has(color)) palette.set(color, new T.MeshStandardMaterial({ color, flatShading: true }));
  let m = new T.Mesh(geo, palette.get(color));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(w, h, d);
  parent.add(m);
  return m;
}
const boxG = new T.BoxGeometry(),
  ballG = new T.DodecahedronGeometry(1, 0),
  octG = new T.OctahedronGeometry(1);
function box(p, ...a) {
  return piece(p, boxG, ...a);
}
function ball(p, ...a) {
  return piece(p, ballG, ...a);
}
function tube(p, c, x, y, z, top, bot, h, n = 8) {
  return piece(
    p,
    getGeo('c' + n + ':' + (top / bot).toFixed(3), () => new T.CylinderGeometry(top / bot, 1, 1, n)),
    c,
    x,
    y,
    z,
    bot,
    h,
    bot
  );
}
function rod(p, c, a, b, r, r2 = r, n = 6) {
  let offset = b.clone().sub(a),
    mid = a.clone().lerp(b, 0.5),
    q = tube(p, c, mid.x, mid.y, mid.z, r2, r, offset.length(), n);
  q.quaternion.setFromUnitVectors(V(0, 1, 0), offset.normalize());
  return q;
}
// Bake rigid assemblies once. Only joints remain as independently animated drawables.
function merge(root, shadow = true, sculpted = false) {
  const indices = [],
    normals = [],
    normal = V(),
    space = new T.Matrix3();
  let ps = [],
    cs = [],
    v = V(),
    inv = new T.Matrix4();
  root.updateWorldMatrix(true, true);
  inv.copy(root.matrixWorld).invert();
  root.traverse((m) => {
    if (!m.isMesh) return;
    let geo = m.geometry,
      attr = geo.attributes.position,
      idx = geo.index,
      M = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld),
      c = m.material.color;
    if (sculpted) space.getNormalMatrix(M);
    // Sculpted surfaces already carry smooth normals. Reuse vertices inside each part.
    const first = ps.length / 3;
    if (sculpted)
      for (let i = 0; i < (idx ? idx.count : attr.count); i++) indices.push(first + (idx ? idx.getX(i) : i));
    for (let i = 0; i < (!sculpted && idx ? idx.count : attr.count); i++) {
      const vertex = !sculpted && idx ? idx.getX(i) : i;
      v.fromBufferAttribute(attr, vertex).applyMatrix4(M);
      ps.push(v.x, v.y, v.z);

      const light = geo.attributes.tone ? geo.attributes.tone.getX(vertex) : 1;
      cs.push(c.r * light, c.g * light, c.b * light);
      if (sculpted) {
        normal.fromBufferAttribute(geo.attributes.normal, vertex).applyNormalMatrix(space);
        normals.push(normal.x, normal.y, normal.z);
      }
    }
  });
  root.clear();
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
  if (sculpted) {
    geo.setIndex(indices);
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  } else geo.computeVertexNormals();
  let q = new T.Mesh(geo, sculpted ? figureMat : colored);
  q.castShadow = shadow;
  q.receiveShadow = true;
  root.add(q);
  return q;
}
function instance(root, cast = true) {
  root.updateMatrixWorld(true);
  let list = new Map();
  root.traverse((m) => {
    if (m.isMesh) {
      if (!list.has(m.geometry)) list.set(m.geometry, []);
      list.get(m.geometry).push(m);
    }
  });
  for (let [geo, arr] of list) {
    let mesh = new T.InstancedMesh(
      geo,
      geo.userData.tiles ? tiles : geo.attributes.color ? colored : plain,
      arr.length
    );
    arr.forEach((m, i) => {
      mesh.setMatrixAt(i, m.matrixWorld);
      mesh.setColorAt(i, m.material.color);
    });
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    landGroup.add(mesh);
  }
  root.clear();
}
function canvasTex(width, height) {
  let el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  let tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return [tex, el.getContext('2d')];
}
