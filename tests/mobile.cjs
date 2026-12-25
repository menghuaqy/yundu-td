const assert = require('node:assert/strict');
const { read } = require('../tools/project.cjs');
require('./runner.cjs')
  .run(async ({ send, ev, shot, wait, noGL, preview }) => {
    const url = process.argv.find((v) => /^https?:/.test(v)) || (await preview(read('docs/index.html')));
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setUserAgentOverride', {
      userAgent:
        'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.55',
    });
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) {
      await wait(300);
      if (await ev('document.querySelector("#boot")?.hidden')) break;
    }
    console.log(
      await ev(
        '[document.title,document.body.dataset.mode,document.querySelectorAll(".level").length,document.querySelector("#bootNote")?.textContent]'
      )
    );
    assert(await ev('document.querySelector("#boot")?.hidden'));
    assert.equal(await ev('document.body.dataset.mode'), noGL ? '兼容' : '3D');
    await shot((noGL ? 'lite-' : '3d-') + 'share-start');
    const tap = async (x, y) => {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await wait(65);
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await wait(270);
    };
    const button = async (s) =>
      tap(
        ...(await ev(
          '(()=>{let r=document.querySelector(' +
            JSON.stringify(s) +
            ').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()'
        ))
      );
    assert.equal(await ev('document.querySelectorAll(".level").length'), 3);
    await button('#demo');
    await button('#schoolList button:nth-child(3)');
    await button('#ranks button:last-child');
    assert((await ev('document.querySelector("#moveName").textContent')).includes('月照寒江'));
    await button('#styles button:last-child');
    assert.equal(
      await ev('document.querySelector("#styles button:last-child").getAttribute("aria-pressed")'),
      'true'
    );
    await button('#backFromDojo');
    await button('.level[data-level="1"]');
    await button('#defaultSkills');
    await button('.card:nth-child(4)');
    if (noGL) await tap(230, 200);
    else await tap(244, 231);
    await shot((noGL ? 'lite-' : '3d-') + 'share-placement');
    const money = await ev('document.querySelector("#money").textContent');
    console.log(money);
    assert.equal(money, '295');
    await button('#start');
    await button('#speed');
    await button('#speed');
    await wait(2700);
    console.log(
      await ev(
        '[document.querySelector("#time").textContent,document.querySelector("#kills").textContent,performance.getEntriesByType("resource").filter(e=>e.responseStatus>=400).map(e=>e.name)]'
      )
    );
    await shot((noGL ? 'lite-' : '3d-') + 'share-battle');
    assert(await ev('Number(document.querySelector("#kills").textContent)>0'));
    assert(await ev('Number(document.querySelector("#money").textContent)>295'));
    assert.equal(
      await ev('performance.getEntriesByType("resource").filter(r=>/^https?:/.test(r.name)).length'),
      0
    );
    console.log('PASS mobile touch, rank 9, placement and combat');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
