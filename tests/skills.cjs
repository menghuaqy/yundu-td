const { read, file, particles } = require('../tools/project.cjs'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const lite = process.argv.includes('nogl');
const check = `
let captures=[];const advanced=[];
window.checkArt=(k,lv,b,save)=>{
  openDojo(k,lv,b);practice.delay=0;dojoFrame(.001);
  const f=arts.find(f=>f.a===g.towers[0]);
  if(!f||f.level!==lv||lv>=6&&(!f.signature||f.branch!==b))throw Error(JSON.stringify([k,lv,b,f?.level,f?.branch]));
  practice.delay=4;
  dojoFrame(f.d*.45);
  if(save||lv===6){
    const dst=document.createElement('canvas'),pen=dst.getContext('2d');
    dst.width=348;dst.height=212;
    const pos=project(g.mobs[0],1.8);
    for(const src of [flat?$('safeview'):$('view'),labels]){
      const W=src.width/innerWidth,H=src.height/innerHeight;
      pen.drawImage(src,(pos.x-440)*W,(pos.y-245)*H,740*W,451*H,0,0,348,212);
    }
    const record=[dst,schools[k][0]+'  ·  '+lv+'阶  '+(lv>=6?pathName(g.towers[0]):lv===1?'入门':schools[k][8])];if(save)captures.push(record);if(lv>=6)advanced.push(record);
  }
  return [...masks.values()].filter(m=>m.naturalWidth>0).length;
};
window.sheetArt=(branches=false)=>{if(branches)captures=advanced;
 const dst=document.createElement('canvas'),pen=dst.getContext('2d');
 dst.width=1440;dst.height=1552;
 pen.fillStyle='#111f27';pen.fillRect(0,0,dst.width,dst.height);
 for(const [i,[tile,caption]] of captures.entries()){
   const x=(i%4)*358+9,y=Math.floor(i/4)*257+6;
   pen.drawImage(tile,x,y);
   pen.fillStyle='#ffde99';pen.font='bold 20px KaiTi';pen.textAlign='center';pen.fillText(caption,x+174,y+239);
 }
 return dst.toDataURL('image/jpeg',.93).split(',')[1];
};`;
require('./runner.cjs')
  .run(async ({ preview, send, ev, wait }) => {
    const url = await preview(read('docs/index.html').replace('// main\n', () => check + '\n// main\n'));
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) {
      await wait(120);
      if (await ev('!!window.checkArt&&document.getElementById("boot").hidden')) break;
    }
    await wait(350);
    for (let k = 0; k < 6; k++)
      for (let lv = 1; lv <= 9; lv++)
        for (const b of lv >= 6 ? ['A', 'B'] : ['A']) {
          const result = await ev(
            'checkArt(' + [k, lv, JSON.stringify(b), [1, 3, 9].includes(lv)].join(',') + ')'
          );
          assert.equal(result, particles.length);
        }
    const data = await ev('sheetArt()');
    fs.writeFileSync(
      file('.cache', 'reports', lite ? 'skills-lite.jpg' : 'skills.jpg'),
      Buffer.from(data, 'base64')
    );
    fs.writeFileSync(
      file('.cache', 'reports', lite ? 'mastery-lite.jpg' : 'mastery.jpg'),
      Buffer.from(await ev('sheetArt(true)'), 'base64')
    );
    console.log('PASS 78 school/rank/branch previews', lite ? 'compat' : '3D');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
