const { read } = require('../tools/project.cjs');
const assert = require('node:assert/strict');
require('./runner.cjs')
  .run(async ({ ev, send, click, shot, wait, preview }) => {
    const mobile = process.argv.includes('mobile'),
      suffix = mobile ? 'landscape' : 'desktop';
    if (mobile) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: 844,
        height: 390,
        deviceScaleFactor: 1,
        mobile: true,
      });
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    }
    const url = await preview(require('./scenario.cjs')(read('docs/index.html')));
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) {
      await wait(100);
      if (await ev("!!window.qa && document.querySelector('#boot').hidden")) break;
    }
    const info = () => ev('qa.info()');
    async function tap(sel) {
      const [x, y] =
        typeof sel === 'string'
          ? await ev(
              `(()=>{const b=document.querySelector('${sel}');if(!b)throw Error('${sel}');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`
            )
          : sel;
      if (mobile) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await wait(50);
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else await click(x, y);
      await wait(135);
    }
    const at = (x, z) => ev('Object.values(qa.at(' + x + ',' + z + '))');
    try {
      assert.equal(await ev('document.querySelectorAll(".modeTabs button").length'), 0);
      await tap('.level[data-level="1"]');
      for (const k of ['drum', 'shift']) await tap('#dialog [data-skill="' + k + '"]');
      await tap('#acceptSkills');
      assert.equal(await ev('qa.settle(860)'), 903);
      await wait(200);
      await shot('interest-' + suffix);
      assert.match(
        await ev('document.querySelector("#toast").textContent'),
        /结余 860 银.*利息 \+43 银.*到账后 903 银/
      );
      assert.equal(await ev('qa.settle(19)'), 19);
      assert.match(await ev('document.querySelector("#toast").textContent'), /不足 20 银/);
      assert.equal(await ev('qa.settle(2100)'), 2200);
      assert.match(await ev('document.querySelector("#dialog").textContent'), /利息 \+100 银（已封顶）/);
      await tap('.gift');
      await ev('qa.reset()');
      await tap('.level[data-level="1"]');
      for (const k of ['drum', 'shift']) await tap('#dialog [data-skill="' + k + '"]');
      await tap('#acceptSkills');
      await ev('qa.team()');
      await wait(300);
      await ev('qa.select()');
      assert(await ev('!document.querySelector("#link,#suggest")&&!!document.querySelector("#target")'));
      assert.equal((await info())[0], 2);
      await tap('#close');
      await tap('#start');
      await wait(240);
      assert.deepEqual(await ev('qa.trigger()'), [true, true, false]);
      await wait(320);
      await shot('combat-' + suffix);
      await tap('#spell');
      await tap(await at(-23, -8));
      assert((await info())[3]);
      await tap('#second');
      await tap(await ev('qa.pos(0)'));
      assert((await info())[6]);
      await tap(await at(31, 7));
      const moved = await info();
      assert(moved[4]);
      assert(Math.abs(moved[1] - 31) < 0.6);
      assert.equal(moved[0], 2);
      await tap('#pause');
      await tap('#dialog>button:nth-of-type(4)');
      await tap('#dialog>.cta');
      assert.equal((await info())[1], -29);
      assert.equal((await info())[2], 0);
      await ev('Storage.prototype.setItem=()=>{throw Error("offline")};qa.reset()');
      await tap('.level[data-level="1"]');
      await tap('#defaultSkills');
      await ev('qa.localWin()');
      assert.equal((await ev('qa.state()'))[3], 1);
      assert.match(await ev('document.querySelector("#dialog h1").textContent'), /是否继续闯关/);
      await shot('continue-' + suffix);
      await tap('#dialog>.cta');
      assert.deepEqual(await ev('qa.mode()'), ['endless', 0, 10, 500, false, 2]);
      console.log('PASS', suffix, 'interest, skills, attack, impact, shift, reload and memory-only victory');
    } catch (e) {
      console.log(await ev('[qa.state(),qa.mode(),qa.info()]'));
      await shot('miss-' + suffix);
      throw e;
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
