// Only two lights are active, even when the entire party attacks.
const hitLights = Array.from({ length: 2 }, () => {
  const light = new T.PointLight(0xffbd63, 0, 10, 1.4);
  scene.add(light);
  return light;
});
let nextLight = 0;
function flare(p, c, power) {
  if (flat || !renderer.shadowMap.enabled) return;
  const q = hitLights[nextLight++ % 2];
  q.position.set(p.x, 2.4, p.z);
  q.color.set(c);
  q.intensity = power;
}
function strike3D(u, v, strong) {
  if (flat) return;
  const k = u.k,
    c = martial(u) ? schoolInk[k][+(u.branch === 'B')] : artColors[k],
    x = v.x,
    z = v.z;
  if (strong) flare(v, c, skillRank(u) >= 9 ? 16 : 8);
  if (effects.length > (compact ? 55 : 112)) return;
  if (skillRank(u) < 3 || martial(u)) return;
  const count = [3, 1, 3, 1, 3, 1][k],
    span = [0.48, 0.37, 0.62, 0.24, 0.49, 0.4][k];
  for (let i = 0; i < (strong ? count : 1); i++) {
    const a = (i * tau) / count,
      dx = Math.sin(a),
      dz = Math.cos(a);
    effect(
      k === 0 ? boxG : octG,
      i % 2 ? c : ['#fff0a3', '#e1ffff', '#9defff', '#c2ff63', '#ffaf37', '#e9ceff'][k],
      practice ? span : span * 0.75,
      (m, t) => {
        const r = Math.sin(t * Math.PI),
          f = Math.min(1, t * 1.62);
        m.material.opacity = Math.min(1, (1 - t) * 2.4) * 0.52;
        if (k === 0) {
          m.position.set(x + dx * 3 * f, 0.45 + r, z + dz * 3 * f);
          m.scale.set(0.28, 2.9 * r, 0.28);
          m.rotation.set(dz * 0.4, a, -dx * 0.4);
        } else if (k === 1 || k === 3) {
          const d = k === 1 ? r * 2.8 : 0,
            offset = (i - 1) * r;
          m.position.set(mix(u.x, x, f) + offset, 3.1 - f * 1.35 + d, mix(u.z, z, f) - offset * 0.47);
          m.quaternion.setFromUnitVectors(
            V(0, 1, 0),
            V(x - u.x, -1.35 + (k === 1 ? 6 * Math.cos(t * Math.PI) : 0), z - u.z).normalize()
          );
          m.scale.set(0.115, k === 1 ? 1.65 : 1, 0.11);
        } else if (k === 2) {
          m.position.set(x + dx * 2.55 * f, r * 1.4, z + dz * 2.55 * f);
          m.rotation.order = 'YXZ';
          m.rotation.set(0.8, a, 0);
          m.scale.set(0.64 * r, 2.52 * r, 0.42 * r);
        } else if (k === 4) {
          const b = a + t * 4;
          m.position.set(x + Math.sin(b) * 4 * f, 1 + 3 * r, z + Math.cos(b) * 4 * f);
          m.rotation.set(0.2, b, 1.25);
          m.scale.set(0.34 * r, r * 1.42, 0.28 * r);
        } else {
          m.position.set(x, 2.34, z);
          m.rotation.z = (i ? 1 : -1) * (0.77 + t * 0.27);
          m.scale.set(0.32 * r, 5 * r, 0.32 * r);
        }
      }
    );
  }
}
function defeat(u) {
  if (flat || effects.length > 100) return;
  const x = u.x,
    z = u.z,
    big = u.k === 5;
  for (let i = 0; i < (big ? 10 : 1); i++) {
    const a = i * 2.4;
    effect(octG, i % 2 ? monsterColors[u.k] : '#ffc77f', big ? 0.72 : 0.43, (m, t) => {
      m.position.set(x + Math.sin(a) * t * 3, 1.4 + t * (5 + i * 0.12) - 6 * t * t, z + Math.cos(a) * t * 3);
      m.rotation.set(a + t * 5, a, 3 * t);
      m.scale.set(0.34, 0.76, 0.23).multiplyScalar((1 - t) * (big ? 2 : 1));
      m.material.opacity = 1 - t * t;
    });
  }
}

function transportArt(from, to, branch, lv) {
  // A short, shared-budget flight in world space, from the weapon joint to the impact.
  if (effects.length > (compact ? 42 : 85)) return;
  const k = from.k,
    flip = branch === 'B' ? -1 : 1;
  const start = V(from.x, 3, from.z),
    end = V(to.x, 1.75, to.z);
  const m = models.get(from);
  if (m?.hand && m.root.parent) start.copy(m.hand.localToWorld(V(0.16, -0.2, 1)));
  const d = end.clone().sub(start),
    normal = V(-d.z, 0, d.x).normalize(),
    up = V(0, 1, 0);
  const colour = schoolInk[k][+(branch === 'B')];
  const count = lv === 9 ? 3 : lv >= 8 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const sign = (i - (count - 1) * 0.5) * flip;
    effect(k === 0 ? glowGeo : octG, i === 0 ? colour : '#fff4c2', 0.205, (gem, t) => {
      const u = Math.min(1, t * 1.16),
        s = Math.sin(Math.PI * u);
      gem.position.lerpVectors(start, end, u).addScaledVector(normal, s * sign * 1.32);
      gem.position.y += s * [1.2, 1.8, 1, 0.4, 0.65, 1.6][k];
      gem.quaternion.setFromUnitVectors(up, d.clone().normalize());
      const w = k === 0 ? 0.39 : 0.19;
      gem.scale.set(w * s, (k === 0 ? 0.42 : 1.52) * s, w * s);
      gem.material.opacity = 0.78 * s;
    });
  }
}
