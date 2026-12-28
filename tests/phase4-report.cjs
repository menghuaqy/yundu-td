const fs = require('fs'),
  assert = require('assert/strict');
const dir = '.cache/reports/',
  rows = (k) =>
    fs
      .readFileSync(dir + 'p4-' + k + '.jsonl', 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse);
const before = rows('beforeFull'),
  after = rows('final'),
  waves = rows('allwaves'),
  cover = rows('coverage'),
  screen = rows('screen');
const label = ['', '普通', '困难'],
  styles = ['控场', '毒群', '斩将'];
const key = (r) => [r.mode, r.team, r.seed, r.group].join('-');
const earlier = new Map(before.map((r) => [key(r), r]));
assert.equal(earlier.size, 1260);
assert.equal(new Set(after.map(key)).size, 1260);
const csv = [
  [
    '版本',
    '难度',
    '阵型',
    '种子',
    '策略',
    '胜',
    '末关',
    '首六',
    '首八',
    '首九',
    '末关第五人八升九可付帧',
    '实升帧',
    '漏怪',
    '致命',
    '余血',
    '盾',
    '银',
    '利息',
    '人数',
    '阶级',
    '心法ID',
    '首领漏过(关/血/盾)',
  ],
];
for (const [name, data] of [
  ['原', before],
  ['新', after],
])
  for (const r of data) {
    const f = r.win ? null : r.fatal;
    csv.push([
      name,
      label[r.mode],
      r.team,
      r.seed,
      styles[r.group],
      +r.win,
      r.w,
      ...[6, 8, 9].map((i) => r.first[i]),
      r.ready,
      r.paid,
      r.leaks,
      f?.name,
      f?.hp,
      f?.shield,
      r.gold,
      r.interest,
      r.levels.length,
      r.levels.join('/'),
      r.boons.join('/'),
      r.rounds
        .flatMap((x, i) => x[4].filter((a) => a.k === 5).map((m) => [i + 1, m.hp, m.shield].join('/')))
        .join(' '),
    ]);
  }
function save(name, values) {
  fs.writeFileSync(dir + name + '.csv', '\ufeff' + values.map((row) => row.join(',')).join('\n'));
}
save('p4-campaign', csv);
const out = [],
  line = (...r) => out.push('| ' + r.join(' | ') + ' |');
const wins = (a) => a.filter((r) => r.win).length;
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1] ?? '—';
line(
  '难度',
  '阵型',
  '原→新 /90',
  '留出原→新 /60',
  '翻盘/反失',
  '首六/八/九（未达）',
  '失守关×场',
  '余银/利息中位'
);
line(...Array(8).fill('---'));
for (const mode of [1, 2])
  for (const team of ['F5', 'F5-U', 'F5-L', 'W12', 'W12-P', 'E9', 'E12']) {
    const a = after.filter((r) => r.mode === mode && r.team === team),
      b = a.map((r) => earlier.get(key(r))),
      hold = (x) => wins(x.filter((r) => r.seed > 10)),
      lost = {};
    for (const r of a) if (!r.win) lost[r.w] = (lost[r.w] || 0) + 1;
    line(
      label[mode],
      team,
      wins(b) + '→' + wins(a),
      hold(b) + '→' + hold(a),
      [true, false].map((v) => a.filter((r, i) => r.win === v && b[i].win !== v).length).join('/'),
      [6, 8, 9]
        .map((i) => {
          const x = a.map((r) => r.first[i]).filter(Boolean);
          return med(x) + '(' + (90 - x.length) + ')';
        })
        .join('/'),
      Object.entries(lost)
        .map((a) => a.join('×'))
        .join('、') || '—',
      med(a.map((r) => r.gold)) + '/' + med(a.map((r) => r.interest))
    );
  }
out.push('\n## 无尽守关\n');
line('难度', '策略', '样本', '守住 10/20/30/40/50 波', '最远');
line(...Array(5).fill('---'));
function waveGroup(m, name, a) {
  const b = a.filter((r) => r.mode === m);
  line(
    label[m],
    name,
    b.length,
    [10, 20, 30, 40, 50].map((w) => b.filter((r) => r.cleared >= w).length).join('/'),
    Math.max(...b.map((r) => r.cleared))
  );
}
for (const m of [1, 2]) {
  for (const curve of ['old', 'new'])
    for (const scroll of [false, true])
      waveGroup(
        m,
        (curve === 'old' ? '原' : '候选') + (scroll ? '交替' : '无卷'),
        waves.filter((r) => r.curve === curve && r.scroll === scroll && !r.expand && r.policy === 'alternate')
      );
  for (const policy of ['boss', 'alternate', 'send', 'adaptive'])
    waveGroup(
      m,
      { boss: '扩军全斩旗', alternate: '扩军交替', send: '两调兵后交替', adaptive: '多人动态' }[policy],
      waves.filter((r) => r.policy === policy && (r.expand || policy === 'adaptive'))
    );
}
for (const k of ['focus', 'support', 'east'])
  waveGroup(
    1,
    { focus: '唐门首领优先', support: '先补峨眉', east: '东侧布阵' }[k],
    cover.filter((a) => a[k])
  );
save('p4-endless', [
  [
    '难度',
    '胜阵',
    '种子',
    '策略',
    '曲线',
    '有卷',
    '选法',
    '扩军',
    '补峨眉',
    '东侧',
    '盯首领',
    '守住',
    '失败波',
    '致命',
    '血',
    '盾',
    '漏怪',
    '银',
    '调兵收入',
    '施法次数',
    '扩军波/x/z',
    '人数',
    '阶级',
    '心法',
    '秘卷',
  ],
  ...[...waves, ...cover].map((r) => [
    label[r.mode],
    r.team,
    r.seed,
    styles[r.group],
    r.curve,
    +r.scroll,
    r.policy,
    !!r.expand,
    !!r.support,
    !!r.east,
    !!r.focus,
    r.cleared,
    r.won ? '' : r.cleared + 1,
    r.fatal?.name,
    r.fatal?.hp,
    r.fatal?.shield,
    r.leaks,
    r.gold,
    r.income,
    r.casts,
    r.added.map(([n, p]) => [n, p.x, p.z].join('/')).join(' '),
    r.levels.length,
    r.levels.join('/'),
    r.boons.join('/'),
    r.scroll ? r.choices.join('/') : '',
  ]),
]);
fs.writeFileSync(dir + 'p4-summary.md', out.join('\n'));
console.log(out.join('\n'));
