// Extract only the indexed geometry of the selected CC0 Nature Kit meshes.
// The color key per triangle replaces textures. Center each footprint and ground it at y=0.
const fs = require('node:fs');
const path = require('node:path');
const names = [
  'tree_detailed_fall',
  'tree_pineTallB_detailed',
  'tree_oak_fall',
  'plant_bushDetailed',
  'lily_large',
  'grass_leafsLarge',
  'flower_yellowC',
  'flower_redA',
  'rock_largeA',
  'rock_tallC',
  'rock_smallFlatA',
];
function pack(name) {
  const b = fs.readFileSync(path.join(__dirname, '../assets/nature', name + '.glb'));
  const end = 20 + b.readUInt32LE(12),
    doc = JSON.parse(b.toString('utf8', 20, end));
  if (b.toString('ascii', 0, 4) !== 'glTF' || doc.meshes.length !== 1) throw Error(name);
  function access(id) {
    const a = doc.accessors[id],
      v = doc.bufferViews[a.bufferView],
      start = end + 8 + (v.byteOffset || 0) + (a.byteOffset || 0);
    if (v.byteStride || ![5125, 5126, 5123].includes(a.componentType))
      throw Error('Unexpected Nature Kit layout');
    return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, i) =>
      a.componentType === 5126
        ? b.readFloatLE(start + 4 * i)
        : a.componentType === 5125
          ? b.readUInt32LE(start + 4 * i)
          : b.readUInt16LE(start + 2 * i)
    );
  }
  const p = access(0),
    { min, max } = doc.accessors[0],
    mid = max.map((v, i) => (i === 1 ? min[i] : (v + min[i]) / 2));
  const vertices = [],
    interned = new Map();
  const parts = doc.meshes[0].primitives.map((pr) => {
    if (pr.attributes.POSITION !== 0 || pr.mode !== 4) throw Error(name);
    const ix = access(pr.indices).map((i) => {
      const xyz = [0, 1, 2].map((k) => Math.round(10000 * (p[i * 3 + k] - mid[k]))),
        key = xyz.join();
      if (!interned.has(key)) {
        interned.set(key, vertices.length / 3);
        vertices.push(...xyz);
      }
      return interned.get(key);
    });
    return [doc.materials[pr.material].name, ix];
  });
  return [vertices, parts];
}
module.exports = () => Object.fromEntries(names.map((n) => [n, pack(n)]));
