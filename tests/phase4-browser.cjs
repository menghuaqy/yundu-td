const assert = require('node:assert/strict'),
  { read } = require('../tools/project.cjs');
function fixture() {
  window.p4 = {
    setup() {
      const a = fresh();
      Object.assign(a, { w: 29, auto: false, gold: 50000, boons: [0, 3, 6, 9, 12, 15], locked: true });
      resetBoard(a);
      const t = build(3, { x: 15, z: 4 }),
        h = build(5, { x: 31, z: -6 });
      while (t.lv < 8) upgrade(t, 'B');
      while (h.lv < 7) upgrade(h, 'B');
      g.gold = 2155;
      inspect(t);
      hud();
    },
    ready() {
      start();
      g.speed = 4;
      g.gold = 2310;
      checkRanks();
      hud();
    },
    inspect() {
      inspect(g.towers[0]);
    },
    get() {
      return [g.gold, g.towers[0].lv, watchId, g.scrollPending, g.scrollChoices?.length];
    },
    bosses() {
      while (g.spawned < waves[29][3]) spawn();
      hud();
    },
    loss() {
      const m = g.mobs.find((m) => m.name === '黑旗盟主');
      m.d = lengthRoad;
      tick(1 / 60);
    },
    recap() {
      g.w = 28;
      start();
      spawn();
      deal(g.mobs[0], 100, sourceHit(g.towers[0]));
      g.mobs = [];
      g.running = false;
      rememberBattle();
      $('debrief').open = true;
    },
    scroll() {
      g.dead = 1;
      g.w = 30;
      finishWave();
      saveVictory();
      newEndless();
      for (let i = 0; i < 5; i++) {
        start();
        g.spawned = getWavePlan().units.length;
        tick(1 / 60);
        if (i === 0 && !$('toast').textContent.includes('利息 +32 银'))
          throw Error('missing endless interest');
      }
    },
  };
}
require('./runner.cjs').run(async ({ send, preview, ev, click, shot, wait, noGL }) => {
  const url = await preview(
    read('docs/index.html').replace('// main\n', () => ';(' + fixture.toString() + ')();\n// main\n')
  );
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [390, 844],
    [844, 390],
  ]) {
    const mobile = width < 900,
      name = 'p4-' + width + (noGL ? '-lite' : '');
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
    await send('Page.navigate', { url: 'about:blank' });
    await wait(120);
    await send('Page.navigate', { url: url + '#' + width });
    await wait(700);
    for (let i = 0; i < 80 && !(await ev('!!window.p4')); i++) await wait(150);
    const tap = async (sel) => {
      const pos = await ev(
        '(()=>{const b=document.querySelector(' +
          JSON.stringify(sel) +
          ');b.scrollIntoView({block:"nearest"});const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,b.contains(document.elementFromPoint(x,y)),document.elementFromPoint(x,y)?.id]})()'
      );
      assert(pos[2], name + sel + JSON.stringify(pos));
      if (mobile) {
        for (const type of ['touchStart', 'touchEnd'])
          await send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchStart' ? [{ x: pos[0], y: pos[1] }] : [],
          });
      } else await click(pos[0], pos[1]);
      await wait(220);
    };
    await ev('p4.setup()');
    if (mobile) {
      await tap('#close');
      for (let k = 0; k < 6; k++) {
        await tap('.card:nth-child(' + (k + 1) + ')');
        assert(
          await ev('document.querySelectorAll(".card .tag")[' + k + '].getBoundingClientRect().height>0')
        );
        assert.match(await ev('document.getElementById("hint").innerText'), /射程/);
        if (k === 4) await shot(name + '-recruit');
      }
      await ev('p4.setup()');
    }
    await wait(200);
    const dims = await ev(
      '["map","toolbar"].map(k=>document.getElementById(k).getBoundingClientRect().toJSON())'
    );
    assert(dims[0].bottom <= dims[1].top || dims[0].right <= dims[1].left, JSON.stringify(dims));
    await tap('#track');
    await tap('#close');
    await tap('#scout button');
    await tap('[data-path="A"]');
    await tap('#close');
    assert.equal((await ev('p4.get()'))[0], 2005);
    await ev('p4.ready()');
    await wait(120);
    await shot(name + '-ready');
    if (mobile) await tap('#raise');
    else await ev('window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyR"}))');
    assert.deepEqual((await ev('p4.get()')).slice(0, 2), [0, 9]);
    await ev('p4.bosses()');
    await wait(120);
    await shot(name + '-boss');
    await ev('p4.loss()');
    await wait(160);
    await shot(name + '-loss');
    await tap('#dialog .cta');
    assert.deepEqual((await ev('p4.get()')).slice(0, 2), [2005, 8]);
    await ev('p4.ready();p4.bosses();p4.loss()');
    await wait(120);
    await shot(name + '-missed');
    await tap('#dialog .cta + button');
    assert.deepEqual((await ev('p4.get()')).slice(0, 3), [2005, 8, 1]);
    await ev('p4.recap()');
    await wait(150);
    await shot(name + '-report');
    await ev('p4.scroll()');
    await wait(200);
    assert.match(await ev('document.getElementById("dialog").textContent'), /守波.*利息.*到账后/);
    await shot(name + '-scroll');
    await tap('#dialog .scrollCard:last-child');
    assert.deepEqual((await ev('p4.get()')).slice(3), [null, 1]);
    await ev('localStorage.clear()');
    console.log('PASS', name);
  }
});
