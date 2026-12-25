// One-time import from the CC0 packs listed in guide/CREDITS.md. No runtime loader.
// node tools/gear.cjs <folder containing GLB and GLTF/BIN pairs>
const fs = require('node:fs'),
  path = require('node:path');
const from = (name) => fs.readFileSync(path.join(process.argv[2], name));
function extract(name, isGlb = false) {
  const b = from(name + (isGlb ? '.glb' : '.bin')),
    end = isGlb ? 20 + b.readUInt32LE(12) : 0,
    doc = JSON.parse(isGlb ? b.toString('utf8', 20, end) : from(name + '.gltf'));
  function access(id) {
    const a = doc.accessors[id],
      v = doc.bufferViews[a.bufferView],
      start = (isGlb ? end + 8 : 0) + (v.byteOffset || 0) + (a.byteOffset || 0);
    if ((v.byteStride && v.byteStride !== 12) || ![5121, 5123, 5125, 5126].includes(a.componentType))
      throw Error(name);
    return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, i) =>
      a.componentType === 5121
        ? b[start + i]
        : a.componentType === 5126
          ? b.readFloatLE(start + 4 * i)
          : a.componentType === 5125
            ? b.readUInt32LE(start + 4 * i)
            : b.readUInt16LE(start + 2 * i)
    );
  }
  const verts = [],
    index = new Map(),
    parts = [[], [], [], []];
  for (const pr of doc.meshes[0].primitives) {
    const p = access(pr.attributes.POSITION),
      idx = access(pr.indices);
    for (let i = 0; i < idx.length; i += 3) {
      const tri = idx.slice(i, i + 3),
        [x, y, z] = [0, 1, 2].map((j) => tri.reduce((s, t) => s + p[t * 3 + j], 0) / 3),
        r = Math.hypot(x, y);
      let mat;
      if (name === 'axe_2handed')
        mat = Math.abs(x) > 0.18 ? (Math.abs(x) > 0.44 ? 3 : 2) : y > 1 || y < -0.34 ? 1 : 0;
      if (name === 'quiver') mat = y > 0.3 ? 3 : y > 0.18 || y < -0.38 ? 1 : 0;
      if (name === 'crossbow_2handed')
        mat = Math.abs(x) > 0.44 ? 1 : Math.abs(x) > 0.16 ? 2 : y > 0.17 ? 3 : 0;
      if (name === 'shield-round') mat = r > 0.16 || r < 0.064 ? 1 : Math.abs(z) > 0.032 ? 2 : 0;
      if (name === 'weapon-spear') mat = y > 0.49 ? 3 : y > 0.43 || y < 0.03 ? 1 : 0;
      for (const t of tri) {
        const v = p.slice(t * 3, t * 3 + 3).map((x) => Math.round(x * 10000)),
          key = v.join();
        if (!index.has(key)) {
          index.set(key, verts.length / 3);
          verts.push(...v);
        }
        parts[mat].push(index.get(key));
      }
    }
  }
  return [verts, parts];
}
const gear = {
  bow: extract('crossbow_2handed'),
  axe: extract('axe_2handed'),
  quiver: extract('quiver'),
  shield: extract('shield-round', true),
  spear: extract('weapon-spear', true),
};
const file = path.join(__dirname, '../assets/gear.json');
fs.writeFileSync(file, JSON.stringify(gear) + '\n');
