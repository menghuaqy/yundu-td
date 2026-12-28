const fs = require('node:fs'),
  { pathToFileURL } = require('node:url');
const { file, read, textures } = require('../tools/project.cjs');
require('./runner.cjs')
  .run(async ({ send, ev, click, shot, wait, noGL, preview }) => {
    if (process.argv.includes('bake')) {
      const url = await preview(require('../tools/bake.cjs')());
      await send('Page.navigate', { url });
      for (let i = 0; i < 150 && !(await ev('!!window.chart')); i++) await wait(300);
      fs.writeFileSync(
        file('guide/ranks.jpg'),
        Buffer.from((await ev('window.chart')).split(',')[1], 'base64')
      );
      for (let k of textures) {
        let u = await ev('window.' + k);
        if (!u?.startsWith('data:image/webp')) throw Error('baking ' + k);
        fs.writeFileSync(file('assets/textures', k + '.webp'), Buffer.from(u.split(',')[1], 'base64'));
        console.log(k, u.length);
      }
      return;
    }
    const qa = process.argv.includes('scenario'),
      mobile = process.argv.includes('mobile');
    if (mobile)
      await send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 844,
        deviceScaleFactor: 1,
        mobile: true,
      });
    const url = qa
      ? await preview(require('./scenario.cjs')(read('docs/index.html')))
      : process.argv.find((arg) => arg.startsWith('https://')) || pathToFileURL(file('docs/index.html')).href;
    console.log(decodeURI(url));
    await send('Page.navigate', { url });
    for (let i = 0; i < 80; i++) {
      await wait(200);
      if (await ev("document.querySelector('#boot')?.hidden")) break;
    }
    console.log(
      await ev(
        `(()=>{let gl=document.querySelector('#view').getContext('webgl2');return [navigator.userAgent,innerWidth,innerHeight,document.querySelector('#money').innerText,document.querySelectorAll('.card').length,gl?.getExtension('WEBGL_debug_renderer_info')&&gl.getParameter(37446),document.body.dataset.mode,document.body.dataset.fps,performance.getEntriesByType('navigation')[0].domComplete]})()`
      )
    );
    await shot('start');
    if (
      !(await ev(
        'document.querySelector("#boot").hidden && document.querySelector("#money").textContent==="400" && document.querySelectorAll(".card").length===6'
      ))
    )
      throw Error('Game failed to initialize');
    if (process.argv.includes('smoke')) return;
    const cf = async (sel) => {
      let pos = await ev(
        `(()=>{let r=document.querySelector('${sel}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`
      );
      await click(...pos);
      if (sel.startsWith('.level')) await cf('#defaultSkills');
    };
    if (process.argv.includes('graphics')) {
      const assert = require('assert');
      await cf('.level[data-level="1"]');
      const readFollow = () => ev("document.querySelector('#follow').getAttribute('aria-pressed')");
      assert.equal(await readFollow(), 'true');
      await cf('#home');
      assert.equal(await readFollow(), 'false');
      await cf('#follow');
      assert.equal(await readFollow(), 'true');
      await cf('#pause');
      for (const mode of ['low', 'medium', 'high', 'auto']) {
        const state = await ev(
          "(()=>{let q=document.querySelector('.quality select');q.value='" +
            mode +
            "';q.dispatchEvent(new Event('change'));return [localStorage.getItem('yd-quality'),document.body.dataset.mode,document.querySelector('#view').width]})()"
        );
        console.log(state);
        assert.equal(state[0], mode);
        assert.equal(state[1], '3D');
      }
      await cf('#dialog>.cta');
      assert(await ev("document.querySelector('#overlay').hidden"));
      console.log('PASS graphics, overview, tracking and resume');
      return;
    }
    if (qa) {
      const tap = async (sel) => {
        const [x, y] = await ev(
          `(()=>{const b=document.querySelector('${sel}');b.scrollIntoView({block:'nearest'});let r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`
        );
        if (mobile) {
          await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
          await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await wait(55);
          await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await wait(200);
        } else await click(x, y);
      };
      const assert = require('assert'),
        state = () => ev('qa.state()');
      for (const data of ['broken', '{"schemaVersion":42}']) {
        await ev('qa.invalid(' + JSON.stringify(data) + ')');
        assert.equal((await state())[7], 'invalid');
        await cf('#dialog>.cta');
        await cf('.level[data-level="1"]');
        await ev('qa.lose()');
        assert.equal(await ev('qa.data()'), data);
        await ev('qa.resetStorage()');
      }
      await cf('.level[data-level="1"]');
      await ev(
        'window.storeOriginal=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error("storage unavailable")};qa.lose()'
      );
      assert.equal((await state())[3], -1);
      await cf('#dialog>.cta');
      assert.deepStrictEqual((await state()).slice(0, 4), [0, 18, 295, 0]);
      await ev('Storage.prototype.setItem=window.storeOriginal;qa.reset()');
      await cf('#demo');
      await wait(600);
      for (let n = 1; n <= 6; n++) {
        await cf('#schoolList button:nth-child(' + n + ')');
        await wait(n === 4 ? 408 : 488);
        await shot('art' + n);
      }
      for (let n = 1; n <= 6; n++) {
        await cf('#schoolList button:nth-child(' + n + ')');
        for (let j = 1; j <= 9; j++) {
          await cf('#ranks button:nth-child(' + j + ')');
          assert.deepStrictEqual(await ev('qa.ranks()'), [[j, j]]);
        }
        await wait(n === 3 ? 605 : 445);
        await tap('#styles button:last-child');
        assert.equal(await ev('qa.branch()'), 'B');
        await wait(450);
        await shot('rank' + n);
        await tap('#styles button:first-child');
        assert.equal(await ev('qa.branch()'), 'A');
      }
      await cf('#backFromDojo');
      for (let id of [0, 2]) {
        await cf('.level[data-level="' + id + '"]');
        let current = await state();
        assert.equal(current[1], id ? 12 : 25);
        assert.equal(current[2], id ? 380 : 500);
        await cf('#pause');
        await cf('#dialog>button:nth-of-type(3)');
        await wait(360);
        await cf('#backFromDojo');
        assert.deepStrictEqual((await state()).slice(0, 7), current.slice(0, 7));
        await cf('#dialog>button:last-child');
        await cf('#dialog>.cta');
      }
      await cf('.level[data-level="1"]');
      await cf('#atlas');
      assert.equal(await ev('document.querySelectorAll(".leg button").length'), 30);
      await cf('.leg:nth-child(3) button:last-child');
      assert(await ev('document.querySelector(".intel").textContent.includes("32%")'));
      await cf('.leg:nth-child(3) button:nth-of-type(7)');
      assert(
        await ev(
          'document.querySelector(".intel").textContent.includes("追魂飞骑") && !document.querySelector(".routeMap")'
        )
      );
      await shot('atlas');
      await cf('#dialog>.cta');
      await ev('qa.legacy()');
      assert.equal(await ev('document.querySelector("#move").textContent'), '迁移 免费');
      assert.equal(await ev('document.querySelector("#sell").textContent'), '撤回 100 银');
      await cf('#sell');
      assert.equal((await state())[2], 400);
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.speedTrial()');
      await tap('#start');
      assert.deepStrictEqual(await ev('qa.advance()'), [4, true]);
      assert(
        await ev(
          'document.querySelector("#speed").textContent==="4×" && !document.querySelector("#ambush,#keepRate")'
        )
      );
      await shot('wave27-speed');
      await tap('#pause');
      const combat = await ev('qa.combat()');
      await tap('#dialog>button:nth-of-type(3)');
      await tap('#ranks button:last-child');
      await tap('#styles button:last-child');
      await tap('#backFromDojo');
      assert.deepStrictEqual(await ev('qa.combat()'), combat);
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.readout()');
      await wait(260);
      await tap('#target');
      await shot('aims');
      await tap('[data-aim="4"]');
      assert.equal(await ev('qa.target()'), 4);
      assert(await ev('document.querySelector("#aimRule").textContent.includes("药师")'));
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.trial()');
      await wait(120);
      for (let lv = 2; lv <= 9; lv++) {
        if (lv === 6) await shot('rank-next');
        const money = (await state())[2];
        await wait(215);
        await tap('#up');
        if (lv === 6) {
          assert.equal((await state())[7], 'branch');
          await shot('path-' + (mobile ? 'phone' : 'desktop'));
          await tap('#cancelPath');
          assert.equal((await state())[2], money);
          await tap('#up');
          await tap('[data-path="B"]');
          assert.equal(await ev('qa.branch()'), 'B');
          assert.equal((await state())[2], money - 759);
        }
        await wait(75);
        assert.deepStrictEqual(await ev('qa.ranks()'), [[lv, lv]]);
      }
      await shot('rank-panel');
      await tap('#respec');
      await tap('[data-path="A"]');
      assert.equal(await ev('qa.branch()'), 'A');
      assert(await ev('document.querySelector("#respec").disabled'));
      await tap('#target');
      await tap('[data-aim="5"]');
      await tap('#move');
      await click(...(await ev('Object.values(qa.at(-16,0))')));
      await wait(180);
      assert.deepStrictEqual(await ev('qa.ranks()'), [[9, 9]]);
      assert(await ev('qa.moved()'));
      assert.equal(await ev('qa.target()'), 5);
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.lose()');
      assert.equal((await state())[3], -1);
      assert(await ev('document.querySelector("#dialog").textContent.includes("首漏")'));
      await shot('breach');
      await cf('#dialog>.cta');
      assert.deepStrictEqual((await state()).slice(0, 4), [0, 18, 295, 0]);
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.pending()');
      assert.equal((await state())[7], 'draft');
      await tap('.gift');
      assert.equal((await state())[7], 'inherit');
      await tap('#recommend');
      assert.equal(await ev('qa.branch()'), 'B');
      await ev('qa.reset()');
      await cf('.level[data-level="1"]');
      await ev('qa.giftTest()');
      const initial = await ev('qa.offers()');
      await tap('#reroll');
      const after = await ev('qa.offers()');
      assert.equal(after[1], 1);
      assert.notDeepStrictEqual(after[0], initial[0]);
      await send('Page.reload');
      for (let j = 0; j < 100; j++) {
        await wait(120);
        if (await ev("!!window.qa && document.querySelector('#boot').hidden")) break;
      }
      await tap('#dialog>.cta');
      assert.deepStrictEqual(await ev('qa.offers()'), after);
      await tap('.gift');
      await ev('qa.reset()');
      assert(await ev('!document.querySelector("#seed,#copySeed,#bank")'));
      await tap('.level[data-level="1"]');
      await tap('#defaultSkills');
      await ev('qa.fixture()');

      for (let w of [3, 6, 10, 15, 20, 25]) {
        await ev('qa.run()');
        let st = await state();
        console.log(st);
        assert.equal(st[0], w);
        assert.equal(st[7], 'draft');
        if (w === 10) await shot('draft');
        if (w === 3) await shot(mobile ? 'cards-phone' : 'cards-desktop');
        const boxes = await ev(
          'Array.from(document.querySelectorAll(".gift"),b=>[b.offsetWidth,b.offsetHeight,b.offsetTop,b.querySelector("b").offsetTop,b.scrollWidth-b.clientWidth])'
        );
        assert.equal(boxes.length, 3);
        assert(boxes.every((b) => b[0] === boxes[0][0] && Math.abs(b[1] - boxes[0][1]) <= 1 && b[4] <= 1));
        if (!mobile) assert(boxes.every((b) => b[2] === boxes[0][2] && b[3] === boxes[0][3]));
        assert(await ev('document.querySelector("#dialog .receipt").textContent.includes("利息 +")'));
        await tap('.gift');
        if (w === 20) {
          await send('Page.reload');
          for (let j = 0; j < 75; j++) {
            await wait(120);
            if (await ev("!!window.qa && document.querySelector('#boot').hidden")) break;
          }
          assert.equal((await state())[7], 'save');
          await tap('#dialog>.cta');
          assert.equal((await state())[0], 20);
          assert.equal((await state())[5], 5);
          await wait(120);
          assert(await ev('qa.ranks().every(([a,b])=>a===b)'));
        }
      }
      await ev('qa.run(true)');
      await wait(1300);
      await shot('final-battle');
      assert.equal(await ev('document.querySelectorAll(".leader").length'), 3);
      assert.equal(await ev('document.querySelectorAll(".meter em").length'), 2);
      assert(
        await ev(
          'document.querySelector("#debrief summary").getBoundingClientRect().bottom < document.querySelector("#toolbar").getBoundingClientRect().top'
        )
      );
      await tap('#debrief summary');
      assert(await ev('document.querySelector("#debrief").open'));
      await tap('#debrief summary');
      console.log('final battle', await state());
      await ev('qa.finish()');
      await wait(230);
      console.log(await state());
      assert.equal((await state())[3], 1);
      assert.equal(await ev('qa.data()'), null);
      assert.match(await ev('document.querySelector("#dialog h1").textContent'), /是否继续闯关/);
      await shot('continue-' + (mobile ? 'phone' : 'desktop'));
      await tap('#dialog>button:nth-of-type(2)');
      assert.match(await ev('document.querySelector("#dialog h1").textContent'), /三十关大捷/);
      await shot('ending');
      await tap('#dialog>button:nth-of-type(2)');
      await tap('.modeTabs [data-mode="endless"]');
      await tap('#dialog>.cta');
      assert.deepStrictEqual(await ev('qa.mode()'), ['endless', 0, 10, 500, false, 5]);
      await ev('qa.menu();qa.reset()');
      assert.deepStrictEqual((await state()).slice(0, 4), [0, 18, 400, 0]);
      await tap('.level[data-level="1"]');
      await tap('#defaultSkills');
      await ev('qa.menu()');
      await tap('.modeTabs [data-mode="endless"]');
      await tap('#dialog>.cta');
      assert.deepStrictEqual(await ev('qa.mode()'), ['endless', 0, 10, 500, false, 5]);
      await tap('#atlas');
      assert.equal(await ev('document.querySelectorAll("#dialog .recordList>div").length'), 6);
      await tap('#dialog>.cta');
      await tap('#start');
      assert((await ev('qa.mode()'))[4]);
      await send('Page.reload');
      for (let j = 0; j < 100; j++) {
        await wait(120);
        if (await ev("!!window.qa && document.querySelector('#boot').hidden")) break;
      }
      await tap('.modeTabs [data-mode="endless"]');
      await tap('#dialog>button:last-child');
      assert.equal((await state())[7], 'replace');
      await tap('#dialog>button:first-of-type');
      await tap('#dialog>.cta');
      assert.deepStrictEqual(await ev('qa.mode()'), ['endless', 0, 10, 500, false, 5]);
      console.log('PASS retry, atlas, drafts, reload, victory, restart and endless with overwrite guard');
      return;
    }
    await cf('.level[data-level="1"]');
    await cf('.card:nth-child(4)');
    await click(396, 403);
    await wait(350);
    await shot('placed');
    console.log(await ev('document.querySelector("#money").textContent'));
    if (process.argv.includes('toggle')) {
      const check = async (expected) => {
        await wait(700);
        const data = await ev(
          '[document.title,document.body.dataset.mode,document.querySelector("#money").textContent,document.querySelector("#boot").hidden]'
        );
        console.log('mode', data);
        if (data[1] !== expected || data[2] !== '295' || !data[3]) throw Error('switch failed');
      };
      await cf('#mode');
      await check('兼容');
      await cf('#mode');
      await check('3D');
      await ev(
        'document.querySelector("#view").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()'
      );
      await check('兼容');
    }
    await cf('#start');
    await cf('#speed');
    await cf('#speed');
    await wait(3500);
    await shot('battle');
    console.log(
      await ev('[document.querySelector("#time").textContent,document.querySelector("#kills").textContent]')
    );
    if (
      !(await ev(
        'document.querySelector("#time").textContent!=="00:00" && Number(document.querySelector("#kills").textContent)>0'
      ))
    )
      throw Error('Battle did not advance');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
