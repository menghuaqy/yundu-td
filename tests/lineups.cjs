const { source, simulation } = require('../tools/project.cjs');
const order = require('./formation.json');
function compare() {
  function run(name, line, plan, mode = 1, spell = false, picks = [0, 1, 1, 0, 1, 0]) {
    g = fresh(mode);
    g.draftPolicy = 'fixed';
    let leaked = 0,
      cash = 0,
      score = [];
    emit = (ev, m, v) => {
      if (ev === 'leak') leaked++;
      if (ev === 'kill') cash += v;
    };
    for (let i = 0; i < 30 && !g.dead; i++) {
      if (g.draft) takeGift(options()[picks[g.boons.length]]);
      prepare(order, line, plan);
      if (!g.w) start();
      let n = 0;
      while ((g.running || g.w <= i) && !g.dead && n++ < 15000) {
        if (spell && g.running && !g.cooldowns.star && g.mobs.length >= 6) cast(g.mobs[2]);
        tick(1 / 60);
      }
      if (n >= 15000) throw Error('timeout');
      if (g.w % 5 === 0) score.push(g.hp);
    }
    console.log(
      [
        rule().label,
        name,
        line.map((k) => schools[k][0][0]).join(''),
        g.dead > 0 ? '胜' : '败于' + g.w,
        score.join('/'),
        leaked,
        g.towers.map((t) => t.lv).join(''),
        cash,
        g.gold,
        Math.round(g.clock),
      ].join('  ')
    );
  }
  const mixed = order.map((o) => o[0]);
  console.log('难度  培养方式  站位顺序  结果  各首领关剩余耐久  漏敌  最终阶数  击杀银  余银  秒');
  for (const mode of [0, 1, 2]) {
    run('十五人均升', mixed.slice(0, 15), 'even', mode);
    run('六人均升', mixed.slice(0, 6), 'even', mode);
    run('六人主升', mixed.slice(0, 6), 'pair', mode);
    if (mode === 1) run('华山配金石与落星诀', [5, 3, 0, 2, 3, 1], 'pair', mode, true, [0, 1, 1, 1, 1, 0]);
    if (mode === 2) run('配落星诀', mixed.slice(0, 6), 'pair', mode, true);
    if (mode === 0) {
      run('搭配主升', [1, 2, 0, 1, 5, 2], 'pair', mode);
      continue;
    }
    for (let k = 0; k < 6; k++) {
      const a = [k, 1, 2, 4, 5, 0];
      if (k === 1) a[1] = 3;
      if (k === 5) a[4] = 3;
      run('主升' + schools[k][0], a, 'pair', mode);
      if (k === 3) run('单派均升', Array(7).fill(k), 'even', mode);
    }
    for (const a of [
      [3, 1, 2, 3, 1, 2],
      [1, 0, 2, 1, 0, 2],
      [3, 4, 2, 3, 4, 2],
      [1, 2, 0, 1, 5, 2],
      [3, 1, 2, 0, 5, 4],
      [4, 1, 2, 4, 5, 1],
      [3, 2, 0, 3, 5, 2],
      [3, 3, 2, 2, 3, 3],
      [2, 3, 1, 0, 5, 2],
      [5, 3, 0, 2, 3, 1],
    ])
      run('搭配主升', a, 'pair', mode);
  }
}
new Function(
  'order',
  source(simulation) + ';' + require('./strategy.cjs').toString() + ';(' + compare.toString() + ')()'
)(order);
