const { read, file } = require('../tools/project.cjs');
const foes = process.argv[2] === 'foes';
const html = require('../tools/bake.cjs')().replace(
  'renderer.setSize(128,128,false);',
  `
const wall=document.createElement('canvas');wall.width=${foes ? 1350 : 1620};wall.height=1150;
const brush=wall.getContext('2d');
renderer.setSize(540,720,false);
const galleryLens=new T.OrthographicCamera(-2.25,2.25,3,-3,.1,100);
galleryLens.position.set(0,5.2,19);galleryLens.lookAt(0,2,0);
let stats=[];
for(const [row,lv] of [1,4,9].entries()){
 for(let col=0;col<${foes ? 5 : 6};col++){
 const enemy=${foes},id=row*5+col,k=enemy?Math.min(id,5):col,title=captains[id-5];
   const body=actor(k,enemy,lv,title),joints=rig(body);
   if(enemy)march(joints,k,.68,.41);else pose(joints,k,0);body.rotation.y=enemy?(k===1?-1.01:-.36):-.28;sh.add(body);
   renderer.render(sh,galleryLens);
   const x=col*270,y=row*383,grad=brush.createLinearGradient(0,y,0,y+380);
   grad.addColorStop(0,'#25383e');grad.addColorStop(1,'#101824');brush.fillStyle=grad;brush.fillRect(x,y,270,383);
   brush.drawImage(renderer.domElement,x,y,270,360);
   brush.fillStyle='#ffdc91';brush.font='bold 20px KaiTi';brush.textAlign='center';brush.fillText(enemy?(title||types[k]):schools[k][0]+' · '+lv+'阶',x+135,y+364);
   stats.push(renderer.info.render.triangles);sh.remove(body);
 }
}
window.stats=stats;window.grid=wall.toDataURL('image/jpeg',.95).split(',')[1];return;
renderer.setSize(128,128,false);`
);
require('./runner.cjs')
  .run(async ({ preview, send, wait, ev }) => {
    await send('Page.navigate', { url: await preview(html) });
    for (let i = 0; i < 60; i++) {
      await wait(200);
      if (await ev('!!window.grid')) break;
    }
    console.log(await ev('stats'));
    require('node:fs').writeFileSync(
      file('.cache', 'reports', (process.argv[2] || 'heroes') + '.jpg'),
      Buffer.from(await ev('grid'), 'base64')
    );
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
