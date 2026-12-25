const fs = require('node:fs'),
  cp = require('node:child_process'),
  assert = require('node:assert/strict');
const { source, simulation, file } = require('../tools/project.cjs');
const order = require('./formation.json');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

function exercise(config) {
  const {
    mode,
    spell,
    cap = 12,
    picks = '',
    move = false,
    shift = false,
    line = order.slice(0, cap).map((a) => a[0]),
    plan = 'even',
    aim = 0,
    tag,
  } = config;
  const autoPick = !!config.seed;
  const layout = structuredClone(config.layout || order);
  if (shift) [layout[0], layout[5]] = [layout[5], layout[0]];
  const outcomes = [],
    stages = Array.from({ length: 30 }, () => []);
  let ticks = 0,
    simulated = 0;
  const controls = [];
  function visit(prefix, leaks) {
    while (!g.dead) {
      if (g.draft) {
        if (autoPick) {
          if (config.refresh && [6, 15].includes(g.w)) assert(rerollDraft());
          const ids = options(),
            id = config.priority.find((n) => ids.includes(n)) ?? ids[0];
          assert(takeGift(id));
          prefix += ids.indexOf(id);
          continue;
        }
        const before = structuredClone(g);
        for (const choice of picks ? [Number(picks[prefix.length])] : [0, 1, 2]) {
          g = structuredClone(before);
          assert(takeGift(options()[choice]));
          visit(prefix + choice, leaks);
        }
        return;
      }
      const w = g.w + 1,
        gold = g.gold,
        clock = g.clock;
      prepare(layout, line, plan, config.paths);
      if (w === 27 && move) {
        const t = g.towers[2],
          p = { x: 31, z: 7 };
        assert.equal(t.k, 2);
        assert(!blocked(p, t));
        const ok = moveTower(t, p);
        controls.push({ w, ok, gold: g.gold });
      }
      if (w === 13 && aim) for (const t of g.towers) t.aim = aim;
      if (!g.w) start();
      let frames = 0;
      while ((g.running || g.w < w) && !g.dead) {
        if (spell && g.running && g.cooldowns.star <= 0 && g.mobs.length > 6) cast(g.mobs[2]);
        tick(1 / 60);
        if (++frames > 16000) throw Error('stalled ' + w);
      }
      ticks += frames;
      simulated++;
      for (const m of g.mobs) if (m.hp > 0) noteEnemy(m);
      const r = g.report;
      assert.equal(r.wave, w);
      leaks += r.leaks.length;
      stages[w - 1].push({
        ...r,
        gold,
        seconds: g.clock - clock,
        failed: g.dead < 0,
        prefix,
        weight: autoPick || picks ? 1 : 3 ** (6 - prefix.length),
      });
    }
    outcomes.push({
      prefix,
      weight: autoPick || picks ? 1 : 3 ** (6 - prefix.length),
      wave: g.w,
      win: g.dead === 1,
      hp: g.hp,
      leaks,
      kills: g.kills,
      seconds: g.clock,
      gold: g.gold,
      boons: g.boons.slice(),
      paths: g.towers.map((t) => t.branch || '-').join(''),
      ranks: g.towers.map((a) => a.lv).join(''),
      breach: g.report.leaks.at(-1),
    });
  }
  g = fresh(mode, config.seed || 1);
  if (!config.seed) g.draftPolicy = 'fixed';
  visit('', 0);
  const sum = (rows, fn = () => 1) => rows.reduce((n, r) => n + fn(r) * r.weight, 0);
  const total = sum(outcomes);
  assert.equal(total, autoPick || picks ? 1 : 729);
  const round = (x) => Math.round(x * 10000) / 10000;
  function stats(rows, get) {
    const list = rows.flatMap((r) => Array(r.weight).fill(get(r))).sort((a, b) => a - b);
    return {
      median: round(list[Math.floor((list.length - 1) / 2)]),
      p90: round(list[Math.ceil(list.length * 0.9) - 1]),
    };
  }
  const rounds = stages.map((rows, i) => {
    const n = sum(rows);
    if (!n) return { w: i + 1, n };
    const entries = {};
    for (const key of new Set(rows.flatMap((r) => Object.keys(r.entries)))) {
      const seen = rows.filter((r) => r.entries[key]);
      entries[key] = {
        seen: sum(seen),
        leaks: sum(seen, (r) => r.entries[key].leaks),
        kills: sum(seen, (r) => r.entries[key].kills),
        absolute: stats(seen, (r) => r.entries[key].absolute),
        relative: stats(seen, (r) => r.entries[key].relative),
      };
    }
    const result = {
      w: i + 1,
      n,
      fail: sum(rows, (r) => +r.failed),
      leaks: sum(rows, (r) => r.leaks.length),
      minHP: Math.min(...rows.map((r) => r.minHP)),
      entries,
    };
    for (const key of [
      'loss',
      'bossKills',
      'damage',
      'shield',
      'stun',
      'casts',
      'heals',
      'kills',
      'seconds',
      'gold',
    ])
      result[key] = round(sum(rows, (r) => r[key]));
    result.effective = round(result.damage + result.shield);
    return result;
  });
  const choices = drafts.map((w, i) =>
    [0, 1, 2].map((k) => {
      const r = outcomes.filter((o) => o.prefix[i] === String(k));
      return { w, k, reached: sum(r), won: sum(r, (o) => +o.win), past20: sum(r, (o) => +(o.wave > 20)) };
    })
  );
  return {
    config,
    total,
    simulated,
    ticks,
    nodes: outcomes.length,
    won: sum(outcomes, (r) => +r.win),
    zero: sum(outcomes, (r) => +(r.win && !r.leaks)),
    past20: rounds[20].n,
    choices,
    controls,
    rounds,
    outcomes,
    details: picks ? stages.flat() : undefined,
  };
}
function run(config, code) {
  return new Function(
    'order',
    'assert',
    'config',
    code + ';' + require('./strategy.cjs').toString() + ';return (' + exercise.toString() + ')(config)'
  )(order, assert, config);
}
const original = [
  [1, 15, '011010'],
  [1, 12, '222121'],
  [1, 10, '100202'],
  [0, 10, '100202'],
  [2, 15, '011010'],
  [2, 15, '011010', true],
  [2, 12, '222121'],
];
const examples = original.map(([mode, cap, picks, spell = false], i) => ({
  mode,
  cap,
  picks,
  spell,
  tag: 'original' + (i + 1),
}));
examples.push({ ...examples[1], shift: true, tag: 'swapped' });
for (const mode of [0, 1, 2])
  examples.push({ mode, line: [1, 2, 0, 1, 5, 2], picks: '011010', plan: 'pair', tag: 'focused' + mode });
async function main() {
  const full = process.argv.includes('--full');
  const get = (flag, fallback) =>
    process.argv.find((x) => x.startsWith('--' + flag + '='))?.split('=')[1] ?? fallback;
  const label = get('label', full ? 'full' : 'quick');
  assert(/^[\w-]+$/.test(label));
  const begin = performance.now(),
    commit = cp.execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  let code = source(simulation);
  const endgame = full ? require('./endgame-balance.cjs')() : null;
  const groups = [];
  for (const mode of [1, 2])
    for (const spell of [false, true])
      groups.push({ mode, spell, cap: 12, tag: (mode === 1 ? 'normal' : 'hard') + (spell ? 'Cast' : '') });
  if (process.argv.includes('--focus'))
    for (const mode of [1, 2])
      groups.push({
        mode,
        spell: false,
        plan: 'pair',
        line: [1, 2, 0, 1, 5, 2],
        tag: mode === 1 ? 'normalAdjusted' : 'hardAdjusted',
      });
  if (process.argv.includes('--chief')) {
    groups.length = 0;
    for (const hp of [10.2, 10.0])
      groups.push({
        mode: 1,
        spell: false,
        plan: 'pair',
        line: [1, 2, 0, 1, 5, 2],
        tag: 'chief' + hp,
        chief: hp,
      });
  }
  if (full && get('only', ''))
    groups.splice(0, groups.length, ...groups.filter((c) => get('only', '').split(',').includes(c.tag)));
  const trialsPromise = full
    ? Promise.all(
        groups.map(
          (config) =>
            new Promise((ok, fail) => {
              const scenarioCode = config.chief
                ? code.replace('const chiefHealth = 10.5;', 'const chiefHealth = ' + config.chief + ';')
                : code;
              if (config.chief) assert.notEqual(scenarioCode, code);
              const w = new Worker(__filename, { workerData: { config, code: scenarioCode } });
              w.once('message', ok);
              w.once('error', fail);
            })
        )
      )
    : [];
  const cases = examples.slice();
  const builds = [
    { name: '控场', paths: 'ABAAAB', priority: [1, 31, 19, 22, 8, 9, 20, 14] },
    { name: '毒群', paths: 'BABBBB', priority: [2, 32, 24, 23, 20, 9, 16, 25] },
    { name: '斩将', paths: 'BABABA', priority: [0, 30, 7, 15, 27, 28, 11, 14] },
  ];
  for (const mode of [1, 2])
    for (const build of builds) {
      for (let seed = 1; seed <= (full ? 30 : 1); seed++)
        cases.push({ ...build, seed, mode, spell: true, tag: 'draw' + mode + build.name + seed });
      for (const variant of ['noSpell', 'refresh'])
        cases.push({
          ...build,
          seed: 1,
          mode,
          spell: variant === 'refresh',
          refresh: variant === 'refresh',
          tag: variant + mode + build.name,
        });
    }

  cases.push({
    mode: 2,
    line: [3, 2, 0, 3, 5, 2],
    picks: '011110',
    spell: true,
    plan: 'pair',
    tag: 'castFocus2',
  });
  for (const cap of [12, 15])
    for (const picks of ['011010', '222121'])
      for (const move of code.includes('function moveTower') ? [false, true] : [false])
        cases.push({ tag: 'wave27-' + cap + picks + (move ? 'moved' : ''), mode: 1, cap, picks, move });
  for (const aim of [0, 4]) cases.push({ tag: 'support' + aim, mode: 1, cap: 12, picks: '011010', aim });
  const layout = [
    [1, 23, -7],
    [2, 27, -7],
    [0, 17, -7],
    [5, 31, -6],
    [3, 15, 4],
  ];
  for (const [i, build] of builds.entries()) {
    const seed = [2, 2, 1][i];
    for (const spell of [true, false])
      cases.push({
        ...build,
        layout,
        mode: 1,
        plan: 'pair',
        line: layout.map((a) => a[0]),
        seed,
        spell,
        tag: 'route' + i + spell,
      });
  }
  for (const mode of [0, 2])
    cases.push({
      ...builds[0],
      layout,
      mode,
      plan: 'pair',
      line: [1, 2, 0, 5, 2],
      seed: 2,
      spell: true,
      tag: 'win' + mode,
    });
  if (full)
    for (const build of builds)
      for (let seed = 1; seed <= 30; seed++)
        cases.push({
          ...build,
          layout,
          mode: 1,
          plan: 'pair',
          line: layout.map((a) => a[0]),
          seed,
          spell: true,
          tag: 'concentrated' + build.name + seed,
        });
  const samples = cases.map((config) => run(config, code));
  for (const t of samples.filter((t) => /^route.true|^win/.test(t.config.tag))) assert(t.won, t.config.tag);
  const weaker = code.replace('15.4, 23.4, 35.4, 53', '14.08, 20.97, 31.34, 45.69');
  assert.notEqual(weaker, code);
  const candidate = cases.filter((c) => c.tag.startsWith('route')).map((c) => run(c, weaker).outcomes[0]);
  const repeat = samples.find((a) => a.config.seed);
  assert.deepEqual(run(repeat.config, code), repeat);
  if (!full) cp.execFileSync(process.execPath, ['tests/phase2.cjs'], { stdio: 'inherit' });
  const trials = await trialsPromise;
  await endgame;
  const result = {
    candidate,
    commit,
    label,
    config: {
      steps: 60,
      cap: 12,
      drafts: [3, 6, 10, 15, 20, 25],
      formation: order,
      adjustedStrategy: 'Six disciples 120152, fixed positions; no casts',
      strategy:
        'build in order, upgrade by rank then construction order, no sales, no moves, optional cast at index 2 above six enemies',
      code: require('node:crypto').createHash('sha256').update(code).digest('hex'),
    },
    sampleCount: trials.reduce((n, t) => n + t.total, 0) + samples.length,
    seconds: (performance.now() - begin) / 1000,
    trials,
    samples,
  };
  fs.mkdirSync(file('.cache/reports'), { recursive: true });
  fs.writeFileSync(file('.cache/reports/' + label + '.json'), JSON.stringify(result));
  for (const build of builds)
    for (const mode of [1, 2]) {
      const subset = samples.filter(
        (t) => t.config.name === build.name && t.config.mode === mode && t.config.tag.startsWith('draw')
      );
      console.log(build.name, mode, subset.filter((a) => a.won).length, '/', subset.length);
    }
  for (const t of [
    ...trials,
    ...samples.filter((s) => !s.config.seed || (s.config.layout && !s.config.tag.startsWith('concentrated'))),
  ])
    console.log(
      t.config.tag,
      '过20',
      t.past20,
      '胜/无漏/总',
      t.won,
      t.zero,
      t.total,
      '节点',
      t.nodes,
      '失败',
      t.rounds
        .filter((r) => r.fail)
        .map((r) => r.w + '关×' + r.fail)
        .join(','),
      '27关',
      t.rounds[26].entries?.['主道']?.relative.median ?? '未到'
    );
  console.log(label, result.sampleCount, 'samples', result.seconds.toFixed(2), 's');
}
if (!isMainThread) parentPort.postMessage(run(workerData.config, workerData.code));
else if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { run };
