// Embedded in the browser and simulation harnesses so all trials use the same spending policy.
module.exports = function prepare(order, line, plan = 'pair', paths = 'AAAABA') {
  const count = Math.min(line.length, 4 + Math.floor(g.w / 2));
  for (let j = g.towers.length; j < count; j++) {
    const [, x, z] = order[j];
    if (!build(line[j], { x, z })) break;
  }
  const cap = plan === 'even' ? maxLevel() : 4;
  for (let lv = 1; lv < cap; lv++)
    for (const t of g.towers) if (t.lv === lv) upgrade(t, t.lv === 5 ? paths[t.k] : undefined);
  if (plan === 'even') return;
  const priorities = [9, 6, 4, 7, 9, 4];
  for (const [i, t] of g.towers.entries()) {
    const goal = Math.min(maxLevel(), priorities[i] || 4);
    while (t.lv < goal) if (!upgrade(t, t.lv === 5 ? paths[t.k] : undefined)) return;
  }
};
