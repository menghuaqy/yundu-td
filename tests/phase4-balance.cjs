const { Worker, isMainThread, parentPort } = require('worker_threads'),
  fs = require('fs'),
  { source, simulation } = require('../tools/project.cjs'),
  order = require('./formation.json'),
  assert = require('assert/strict');
const plans = [
  ['ABAAAB', [1, 31, 19, 22, 8, 9, 20, 14]],
  ['BABBBB', [2, 32, 24, 23, 20, 9, 16, 25]],
  ['BABABA', [0, 30, 7, 15, 27, 28, 11, 14]],
];
function experimental(src) {
  if (process.argv.includes('--endless'))
    return (
      src
        .replace('0.055 * x + 0.0012', '(oldCurve?.065:.055)*x+(oldCurve?.002:.0012)')
        .replace(/v\s*\*=\s*scrollFactor\(m\)/, 'v*=withScroll?scrollFactor(m):1') +
      ';let variant,chiefTest,poisonStep,oldCurve,withScroll;'
    );
  if (
    !process.argv.some((x) =>
      ['--bench', '--verify', '--double', '--screen', '--baseline'].includes(x.split('=')[0])
    )
  )
    return src + ';let variant,chiefTest,poisonStep;';
  return (
    src
      .replace(/let pct = groupPower;/, 'let pct = bonusTest();')
      .replace(/let head[\s\S]*?let lead = 0;/, 'let lead = 0;')
      .replace('next: until(0.5), layers', 'born:frame(),next: until(0.5), layers')
      .replace(
        'a.D * a.s.poison',
        '(m.k===5?1+poisonStep*Math.min(8,Math.floor((frame()-a.born)/60)):1)*a.D * a.s.poison'
      )
      .replace(
        'function teaching(t) {',
        'function teaching(t) {if(chiefTest){const head=g.towers.filter(a=>a.k===t.k&&a.lv===9).sort((a,b)=>a.id-b.id)[0];if(head)return t.id===head.id?0:t.lv===9?10:t.lv>=6?25:35}'
      )
      .replace('g.gold < price(t.k, t.lv)', 'g.gold < quote(t)')
      .replace(
        'let v = price(t.k, t.lv);',
        'let v = quote(t);if(v<price(t.k,t.lv))g.mask=(g.mask||0)|(1<<t.k);'
      ) +
    `
let poisonStep=0,chiefTest=false,variant=''
function quote(t){
const group=g.towers.filter(t=>t.lv>=3)
return Math.round(price(t.k,t.lv)*(variant.includes('D')&&!endless()&&t.lv===5&&!(g.mask&(1<<t.k))&&group.length>=9&&new Set(group.map(a=>a.k)).size>=4?.8:1))
}
function bonusTest(){
if(!variant.startsWith('M')||endless())return 0
const n=g.towers.filter(t=>t.lv>=3).length
return n<9?0:variant.startsWith('M3')?(n>=13?12:n>=11?8:0):(n>=13?8:n>=11?6:4)*(variant.startsWith('M2')?2:1)
}`
  );
}
function trial(config) {
  const { seed, mode, group, team, test } = config;
  variant = test;
  chiefTest = test === 'T' || test === 'TU';
  poisonStep = test === 'P1' ? 0.03 : test === 'P2' ? 0.05 : 0;
  let [paths, priority] = plans[group];
  if (test === 'Tang') paths = 'BABABB';
  if (test === 'Hua') paths = 'BABBBA';
  const core = [
    [1, 23, -7],
    [2, 27, -7],
    [0, 17, -7],
    [5, 31, -6],
    [3, 15, 4],
  ];
  let line = team.startsWith('W')
    ? order.slice(0, 12)
    : core
        .concat([0, 1, 2, 3, 7, 8, 9].map((i) => order[i]))
        .slice(0, team === 'E9' ? 9 : team === 'E12' ? 12 : 5);
  if (team === 'X') line = order.slice(0, 9).map(([k, x, z], i) => [i % 2 ? 1 : 3, x, z]);
  if (team.startsWith('T')) {
    line = core;
    line[4][0] = +team[1];
    line[0][0] = +team[2];
  }
  let r = { ...config, paths, line, first: {}, leaks: 0, rounds: [], casts: 0 };
  g = fresh(mode, seed);
  function up(t) {
    return upgrade(t, t.lv === 5 ? paths[t.k] : undefined);
  }
  function buy() {
    if (!team.startsWith('E') && team !== 'W12-P')
      return prepare(
        line,
        line.map((a) => a[0]),
        team[0] === 'W' ? 'even' : 'pair',
        paths
      );
    const cap = Math.min(
      line.length,
      team === 'W12-P' ? 4 + Math.floor(g.w / 2) : 5 + Math.max(0, Math.floor((g.w - 10) / 2))
    );
    while (g.towers.length < cap) {
      const [k, x, z] = line[g.towers.length];
      if (!build(k, { x, z })) break;
    }
    for (let l = 1; l < 3; l++) for (const t of g.towers) if (t.lv === l && !up(t)) return;
    const w = team === 'W12-P';
    if (!w) for (const t of g.towers.slice(0, 5)) if (t.lv === 3 && !up(t)) return;
    for (const [i, l] of w
      ? [
          [0, 6],
          [1, 6],
          [4, 6],
          [4, 9],
        ]
      : [
          [0, 9],
          [1, 6],
          [2, 4],
          [3, 7],
          [4, 9],
        ]) {
      const t = g.towers[i];
      while (t && t.lv < Math.min(l, maxLevel())) if (!up(t)) return;
    }
    if (w) for (let l = 3; l < maxLevel(); l++) for (const t of g.towers) if (t.lv === l && !up(t)) return;
  }
  function play() {
    if (config.capture && !endless() && g.w === config.capture - 1) r.save = snapshot(g);
    start();
    assert(g.running);
    let n = 0;
    while (g.running) {
      if (!endless() && g.w === 30 && g.towers[4]?.lv === 8 && g.gold >= price(g.towers[4].k, 8)) {
        r.ready ??= n;
        if (
          team === 'F5-U' ||
          (team.startsWith('T') && test.endsWith('U')) ||
          (team === 'F5-L' && n >= r.ready + 360)
        ) {
          assert(up(g.towers[4]));
          r.paid = n;
        }
      }
      if (!g.cooldowns.star && g.mobs.length > 6 && cast(g.mobs[2])) r.casts++;
      if (!g.cooldowns.anchor) {
        let f;
        for (const m of g.mobs) if (m.hp > 0 && m.d >= lengthRoad * 0.7 && (!f || m.d > f.d)) f = m;
        if (f && castSkill('anchor', f)) r.casts++;
      }
      tick(1 / 60);
      if (++n > 16000) throw Error('stall');
    }
    const a = g.report;
    r.leaks += a.leaks.length;
    r.rounds.push([
      n,
      a.leaks.length,
      g.gold,
      g.towers.map((t) => t.lv).join(''),
      a.leaks,
      a.bossRoad,
      g.waveSilver,
      g.lastInterest,
      Math.max(0, ...Object.values(a.entries).map((e) => e.absolute)),
    ]);
  }
  if (config.victory) {
    oldCurve = config.curve === 'old';
    withScroll = config.scroll;
    extendedPlans.clear();
    g = inheritVictory(config.victory);
    delete r.victory;
    r.added = [];
    r.boons = g.boons;
    let policy = config.policy;
    if (config.focus) g.towers[4].aim = 3;
    while (!g.dead) {
      const a = g.towers;
      if (g.scrollPending) {
        const prev = g.report;
        const id =
          policy === 'adaptive'
            ? prev.leaks.some((x) => x.k === 5) || prev.bossRoad.some((x) => x[1] >= 0.85)
              ? 'flag'
              : prev.leaks.length
                ? 'mob'
                : 'send'
            : policy === 'send' && g.scrollChoices.length < 2
              ? 'send'
              : policy === 'boss' || g.scrollChoices.length % 2 === 0
                ? 'flag'
                : 'mob';
        assert(chooseScroll(id, g.endlessWave));
      }
      function boost(t) {
        while (t.lv < 9) if (!upgrade(t, t.k === 5 ? 'A' : paths[t.k])) return false;
        return true;
      }
      if (policy === 'adaptive') {
        for (const k of [5, 3, 2, 1, 0, 4]) for (const t of a.filter((t) => t.k === k)) if (!boost(t)) break;
      } else if (!config.expand) {
        for (const t of [a[4], a[3], a[1], a[2]]) boost(t);
      } else if (boost(a[4]) && boost(a[3])) {
        for (let i = 0; i < 3; i++) {
          if (!a[i + 5]) {
            const p = (
                config.east
                  ? [
                      [26, 7],
                      [27, -11],
                      [15, -3],
                    ]
                  : [
                      [26, 7],
                      [-16, 0],
                      [-29, -8],
                    ]
              )[i],
              spot = [p, ...order.map((x) => x.slice(1))]
                .map(([x, z]) => ({ x, z }))
                .find((q) => !blocked(q));
            if (!spot || !build(5, spot)) break;
            r.added.push([g.endlessWave + 1, spot]);
          }
          if (!boost(a[i + 5])) break;
          if (config.support && !boost(a[1])) break;
        }
      }
      play();
      if (r.rounds.length > 50) throw Error('overflow');
    }
    return {
      ...r,
      won: g.dead === 1,
      cleared: g.endlessWave,
      gold: g.gold,
      income: g.scrollChoices.filter((s) => s === 'send').length * 300,
      choices: g.scrollChoices,
      levels: g.towers.map((t) => t.lv),
      fatal: g.report.fatal,
    };
  }
  while (!g.dead) {
    if (g.draft) {
      const ids = options();
      assert(takeGift(priority.find((i) => ids.includes(i)) ?? ids[0]));
    }
    buy();
    if (g.w === 29) {
      if (test === 'reset') assert(respec(g.towers[3], 'A'));
      if (test === 'aim') g.towers[4].aim = 3;
    }
    for (const l of [6, 8, 9]) if (g.towers.some((t) => t.lv >= l)) r.first[l] ??= g.w + 1;
    play();
  }
  Object.assign(r, {
    win: g.dead === 1,
    w: g.w,
    gold: g.gold,
    interest: g.totalInterest,
    boons: g.boons,
    fatal: g.report.leaks.at(-1),
    levels: g.towers.map((t) => t.lv),
  });
  if (r.win && mode && ['E9', 'E12', 'F5', 'F5-U'].includes(team)) r.victory = victorySnapshot(g);
  return r;
}
const args = process.argv,
  label = args.find((x) => x.startsWith('--label='))?.slice(8) || 'run',
  quick = args.includes('--quick');
function bench() {
  const rows = [];
  for (const pair of ['11', '33', '13', '31'])
    for (const reverse of [false, true])
      for (const last of [8, 9])
        for (const count of [1, 8])
          for (const on of [false, true]) {
            chiefTest = on;
            g = fresh();
            g.w = 29;
            g.boons = [0, 3, 6, 9, 12, 15];
            g.gold = 50000;
            for (let i = 0; i < 2; i++) build(+pair[i], { x: 23 + 4 * i, z: -7 });
            const [a, b] = reverse ? [...g.towers].reverse() : g.towers;
            for (const t of [a, b]) while (t.lv < (t === a ? 9 : last)) assert(upgrade(t, 'A'));
            const sum = g.towers.reduce((n, t) => n + damage(t), 0);
            const raw = snapshot(g);
            g = migrateSave(raw);
            assert.equal(
              g.towers.reduce((n, t) => n + damage(t), 0),
              sum
            );
            if (on && pair[0] === pair[1]) {
              assert.equal(teaching(g.towers[0]) + teaching(g.towers[1]), last === 9 ? 10 : 25);
              assert(moveTower(g.towers[0], { x: 17, z: -7 }));
              sell(g.towers[0]);
              assert.equal(teaching(g.towers[0]), 0);
              g = migrateSave(raw);
            }
            start();
            for (let j = 0; j < count; j++) {
              spawn();
              Object.assign(g.mobs[j], { x: 25, z: -4, d: 1, hp: 1e10, max: 1e10, k: count === 1 ? 5 : 0 });
            }
            for (let n = 0; n < 3600; n++) {
              advanceStatus();
              for (const t of g.towers) if ((t.cool -= 1 / 60) <= 0) attack(t);
            }
            rows.push({ pair, reverse, last, count, on, sum, damage: g.report.damage });
          }
  return rows;
}
if (args.includes('--bench')) {
  const rows = new Function(
    'assert',
    experimental(source(simulation)) + ';return (' + bench.toString() + ')()'
  )(assert);
  fs.writeFileSync('.cache/reports/p4-bench.json', JSON.stringify(rows));
  console.log(rows.filter((r) => r.pair === '11' && r.last === 9 && !r.reverse));
} else if (!isMainThread || require.main !== module) {
  const run = new Function(
    'assert',
    'order',
    'plans',
    experimental(source(simulation)) +
      ';' +
      require('./strategy.cjs').toString() +
      ';return ' +
      trial.toString()
  )(assert, order, plans);
  if (parentPort) parentPort.on('message', (job) => parentPort.postMessage(run(job)));
  else module.exports = run;
} else {
  const jobs = [];
  if (args.includes('--endless')) {
    const rows = fs
      .readFileSync(
        '.cache/reports/p4-' + (args.find((x) => x.startsWith('--from='))?.slice(7) || 'final') + '.jsonl',
        'utf8'
      )
      .trim()
      .split('\n')
      .map(JSON.parse)
      .filter((r) => r.victory)
      .sort((a, b) => a.seed - b.seed);
    for (const mode of [1, 2])
      for (let group = 0; group < 3; group++) {
        const wins = rows.filter((r) => r.mode === mode && r.group === group);
        const five = wins
          .filter(
            (r) =>
              r.team === 'F5' &&
              (mode === 2 ||
                [
                  [2, 4],
                  [2, 8],
                  [1, 7],
                ][group].includes(r.seed))
          )
          .slice(0, 2);
        if (five.length < 2)
          five.push(
            ...wins
              .filter((r) => r.team === 'F5-U' && !five.some((a) => a.seed === r.seed))
              .slice(0, 2 - five.length)
          );
        const many = ['E9', 'E12'].map((team) => wins.find((r) => r.team === team)).filter(Boolean);
        for (const { team, seed, victory } of [...five, ...many]) {
          const base = { team, seed, victory, mode, group, test: 'base' };
          for (const curve of ['old', 'new'])
            for (const scroll of [false, true]) jobs.push({ ...base, curve, scroll, policy: 'alternate' });
          if (team[0] === 'F')
            for (const policy of ['boss', 'alternate', 'send'])
              jobs.push({ ...base, curve: 'new', scroll: true, expand: true, policy });
          else jobs.push({ ...base, curve: 'new', scroll: true, policy: 'adaptive' });
        }
      }
  } else if (args.includes('--double')) {
    for (let seed = 1; seed <= 10; seed++)
      for (const test of ['TU', 'baseU'])
        for (const team of ['T11', 'T33', 'T13', 'T31']) jobs.push({ seed, mode: 1, group: 0, team, test });
  } else if (args.includes('--screen')) {
    for (let seed = 1; seed <= 30; seed++) {
      for (const test of ['Tang', 'Hua', 'P1', 'P2', 'aim', 'reset'])
        for (const team of ['F5', 'F5-U']) jobs.push({ seed, mode: 1, group: 1, team, test });
      if (seed <= 10)
        for (const test of ['M1', 'M2', 'D', 'base', 'T'])
          for (const team of test === 'T' || test === 'base'
            ? ['T11', 'T33', 'T13', 'T31', ...(test === 'base' ? ['X'] : [])]
            : ['W12-P', 'E9', 'E12', 'W12', 'X'])
            for (let group = 0; group < (team === 'X' || team[0] === 'T' ? 1 : 3); group++)
              jobs.push({ seed, mode: 1, group, team, test });
    }
  } else if (args.some((x) => x.startsWith('--verify='))) {
    for (let seed = 11; seed <= 30; seed++)
      for (const test of args
        .find((x) => x.startsWith('--verify='))
        .slice(9)
        .split(','))
        for (const mode of test.endsWith('D') ? [1] : [1, 2])
          for (let group = 0; group < 3; group++)
            for (const team of test === 'M3' || test.endsWith('D')
              ? ['E12']
              : test === 'T'
                ? ['E9']
                : ['E9', 'E12'])
              jobs.push({ seed, mode, group, team, test });
  } else
    for (let seed = 1; seed <= (quick ? 1 : 30); seed++)
      for (const mode of [1, 2])
        for (let group = 0; group < 3; group++)
          for (const team of ['F5', 'F5-U', 'F5-L', 'W12', 'E9', 'E12', 'W12-P'])
            jobs.push({ seed, mode, group, team, test: 'base' });
  fs.mkdirSync('.cache/reports', { recursive: true });
  if (args.includes('--coverage')) {
    jobs.length = 0;
    const pool = fs.readFileSync('.cache/reports/p4-final.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
    for (const { seed, team, group, mode, victory } of pool.filter(
      (r) => r.victory && r.mode === 1 && r.team === 'F5' && r.group === 2 && r.seed <= 15
    )) {
      for (const settings of [{}, { focus: true }, { support: true }, { east: true }])
        jobs.push({
          seed,
          team,
          group,
          mode,
          victory,
          test: 'base',
          policy: 'alternate',
          expand: true,
          curve: 'new',
          scroll: true,
          ...settings,
        });
    }
  }
  if (args.includes('--tune')) {
    jobs.length = 0;
    const pool = fs.readFileSync('.cache/reports/p4-final.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
    for (const { seed, team, group, mode, victory } of pool.filter(
      (r) => r.victory && r.team === 'F5' && r.seed <= 15 && (r.group === 2 || r.seed <= 4)
    )) {
      for (const settings of mode === 1 && group === 2
        ? [{ support: true }, { east: true }]
        : [{ support: true }])
        jobs.push({
          seed,
          team,
          group,
          mode,
          victory,
          test: 'base',
          policy: 'alternate',
          expand: true,
          curve: 'new',
          scroll: true,
          ...settings,
        });
    }
  }
  assert(/^[a-z0-9_-]+$/i.test(label));
  const out = '.cache/reports/p4-' + label + '.jsonl';
  fs.writeFileSync(out, '');
  let count = 0;
  for (let i = 0; i < (args.includes('--tune') ? 8 : args.includes('--endless') ? 4 : 10); i++) {
    const w = new Worker(__filename, { argv: process.argv.slice(2) });
    function next() {
      if (jobs.length) w.postMessage(jobs.shift());
      else w.terminate();
    }
    w.on('message', (r) => {
      fs.appendFileSync(out, JSON.stringify(r) + '\n');
      if (++count % 100 === 0 || !jobs.length) console.log(label, count);
      next();
    });
    next();
  }
}
