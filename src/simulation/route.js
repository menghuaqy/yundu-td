const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, k) => a + (b - a) * k;
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  river = (z) => -2 + 3.3 * Math.sin(z * 0.14);
const path = [];
function segment(x, z) {
  let p = path[path.length - 1],
    d = p ? Math.hypot(x - p.x, z - p.z) : 0;
  if (p && d < 0.001) return;
  path.push({ x, z, s: p ? p.s + d : 0 });
}
let lengthRoad = 0;
function road() {
  const pts = [
    [-53, -14],
    [-25, -14],
    [-22, 13],
    [-11, 13],
    [-10, 6],
    [10, 6],
    [11, -15],
    [35, -15],
    [35, 0],
    [20, 0],
    [19, 14],
    [49, 14],
  ];
  segment(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    let [x, z] = pts[i],
      a = pts[i - 1],
      b = pts[i + 1];
    function near(q) {
      let f = Math.min(0.45, 5 / Math.hypot(q[0] - x, q[1] - z));
      return [mix(x, q[0], f), mix(z, q[1], f)];
    }
    let [u, v] = near(a),
      [w, h] = near(b);
    segment(u, v);
    for (let j = 1; j <= 12; j++) {
      let t = j / 12;
      segment(
        u * (1 - t) ** 2 + x * 2 * t * (1 - t) + w * t * t,
        v * (1 - t) ** 2 + z * 2 * t * (1 - t) + h * t * t
      );
    }
  }
  segment(...pts[pts.length - 1]);
  lengthRoad = path[path.length - 1].s;
}
road();

function point(d) {
  d = clamp(d, 0, lengthRoad);
  let lo = 0,
    hi = path.length - 1;
  while (hi - lo > 1) {
    let i = (lo + hi) >> 1;
    if (path[i].s > d) hi = i;
    else lo = i;
  }
  let a = path[lo],
    b = path[hi],
    t = (d - a.s) / (b.s - a.s);
  return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
function roadDist(p) {
  let min = 1e6;
  for (let i = 1; i < path.length; i++) {
    let a = path[i - 1],
      b = path[i],
      u = b.x - a.x,
      v = b.z - a.z;
    let k = clamp(((p.x - a.x) * u + (p.z - a.z) * v) / (u * u + v * v), 0, 1);
    min = Math.min(min, (p.x - a.x - k * u) ** 2 + (p.z - a.z - k * v) ** 2);
  }
  return Math.sqrt(min);
}
