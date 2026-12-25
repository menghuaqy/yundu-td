const extraGaps = {};

const planCache = new Map();
function planFor(w, mode = g.difficulty) {
  const key = mode * 100 + w;
  if (planCache.has(key)) return planCache.get(key);
  const [, , base, count, gap, set, , mods = ''] = waves[w - 1],
    names = bosses[w] || [],
    elite = eliteWaves[w];
  const unit = difficulties[mode].gap * gap * 1.19;
  let at = 0,
    seen = 0;
  const units = Array.from({ length: count }, (_, i) => {
    const name = names[names.length - 1 - (count - 1 - i) / (w === 30 ? 14 : 9)];
    const k = name ? 5 : set[i % set.length];
    const eliteId = elite && k === elite[1] && elite[2].includes(++seen) ? elite[0] : null;
    const delay =
      unit *
      ((mods.includes('阵') ? (i % 6 === 5 ? 3.5 : 0.5) : 1) +
        (mode === 2 && i === count - 2 ? extraGaps[w] || 0 : 0));
    const item = {
      k,
      name,
      i,
      entryId: '主道',
      startD: 0,
      eliteId,
      at,
      delay,
    };
    at += delay;
    return item;
  });
  const leaders = units.filter((a) => a.name);
  const plan = { units, leaders, mods, base, elite: elite?.[0] };
  planCache.set(key, plan);
  return plan;
}
