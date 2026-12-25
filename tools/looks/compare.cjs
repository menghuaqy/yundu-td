const { file, source, scene, read } = require('../project.cjs');
const fs = require('node:fs'),
  style = require('./style.cjs');
const script = style(source(scene)).replace(/alpha:\s*false/, 'alpha:true');
const html =
  read('tools/looks/layout.html') +
  '<script>/* ' +
  read('vendor/LICENSE.txt') +
  ' */\n' +
  read('vendor/three.min.js') +
  '\n;(()=>{\n' +
  script +
  '\n;' +
  read('tools/looks/controls.js') +
  '\n})();</script></html>';
const out = file('.cache', 'reports', 'compare.html');
fs.mkdirSync(file('.cache', 'reports'), { recursive: true });
fs.writeFileSync(out, html);
require('../../tests/runner.cjs')
  .run(async ({ send, ev, wait, shot }) => {
    await send('Page.navigate', { url: require('node:url').pathToFileURL(out).href });
    for (let i = 0; i < 80 && !(await ev('document.querySelector("#view")?.dataset.model')); i++)
      await wait(120);
    await wait(350);
    await shot('compare');
    const test = async (expr) => {
      const ok = await ev(
        '(()=>{' +
          expr +
          ';return document.getElementById("role").selectedOptions[0].textContent===document.getElementById("view").dataset.model})()'
      );
      if (!ok) throw Error('Model mismatch');
    };
    await test('document.getElementById("move").click();document.getElementById("spin").click()');
    for (let n = 0; n < 21; n++) {
      await test('document.getElementById("next").click()');
      await wait(60);
    }
    await test(
      'document.getElementById("body").click();const r=document.getElementById("rank");r.value=9;r.onchange()'
    );
    await wait(310);
    await shot('compare-body');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await test(
      'for(const n of ["spin","body","move","reset"])document.getElementById(n).click();document.getElementById("single").children[1].click()'
    );
    await wait(460);
    await shot('compare-mobile');
    console.log('PASS 21 x 3, movement, rank, responsive view');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
