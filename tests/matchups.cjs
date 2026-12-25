const { source, simulation, file } = require('../tools/project.cjs');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
function matchups() {
  const result = [];
  for (let k = 0; k < 6; k++)
    for (const scene of ['首领', '密集', '盾医', '刺客'])
      for (const branch of ['A', 'B']) {
        g = fresh();
        g.w = 29;
        g.gold = 50000;
        g.hp = 18;
        const t = build(k, { x: 26, z: -6 });
        while (t.lv < 9) assert(upgrade(t, branch));
        start();
        const n = scene === '首领' ? 1 : 20;
        for (let j = 0; j < n; j++) {
          spawn();
          const m = g.mobs.at(-1);
          const type =
            scene === '首领' ? 5 : scene === '盾医' ? (j % 4 === 1 ? 4 : 2) : scene === '刺客' ? 3 : 0;
          const d = lengthRoad - 115 - j * 1.6;
          const hp = type === 5 ? 400000 : type === 2 ? 22000 : 18000;
          Object.assign(m, point(d), {
            d,
            k: type,
            name: '演练',
            eliteId: null,
            aid: type === 4 ? 4 : 0,
            shield: type === 2 ? 12000 : 0,
            speed: ([1, 1, 0.82, 1.2, 1, 0.88][type] * lengthRoad) / 39,
            hp,
            max: hp,
          });
        }
        g.spawned = waves[29][3];
        g.hp = n + 6;
        while (g.running) tick(1 / 60);
        const r = g.report;
        result.push({
          k,
          scene,
          branch,
          spent: t.spent,
          effective: Math.round(t.total),
          slow: +(r.slow || 0).toFixed(2),
          stun: +r.stun.toFixed(2),
          shield: Math.round(r.shield),
          excess: Math.round(r.excess || 0),
          leaks: r.leaks.length,
        });
      }
  return result;
}
const data = new Function('assert', source(simulation) + ';return (' + matchups.toString() + ')()')(assert);
console.table(data);
fs.mkdirSync(file('.cache/reports'), { recursive: true });
fs.writeFileSync(file('.cache/reports/matchups.json'), JSON.stringify(data));
