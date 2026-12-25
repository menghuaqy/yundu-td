// Use the actual game rigs in an isolated character look-development build.
const { read } = require('../../tools/project.cjs');
const replaceSection = (s, a, b, code) => {
  const start = s.indexOf(a),
    end = s.indexOf(b, start + 1);
  if (start < 0 || end < 0) throw Error('Missing ' + a + ' or ' + b);
  return s.slice(0, start) + code + '\n' + s.slice(end);
};
function style(s) {
  s = replaceSection(s, 'function faceSurface(', 'function attachFace(', read('tools/looks/paint.js'));
  s = replaceSection(s, 'function sculptHead(', 'function schoolDress(', read('tools/looks/locks.js'));
  return s
    .replaceAll('facesCache.has(id)', 'facesCache.has(look*21+id)')
    .replaceAll('facesCache.set(id,', 'facesCache.set(look*21+id,')
    .replaceAll('facesCache.get(id)', 'facesCache.get(look*21+id)')
    .replace('face.userData.castId = id;', 'face.userData.castId = id;face.userData.look=look;')
    .replace(
      "name = enemy ? 'm' + id : 'h' + k + '-' + lv;",
      "name = look+'-'+(enemy ? 'm' + id : 'h' + k + '-' + lv);"
    );
}
module.exports = style;
