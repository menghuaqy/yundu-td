// Close-ups from the real rigs. Same light and camera in each column.
const { file } = require('../tools/project.cjs');
const expressions = process.argv.includes('expressions');
const side = process.argv.includes('side');
const html = require('../tools/bake.cjs')().replace(
  'renderer.setSize(128,128,false);',
  `
const page=document.createElement('canvas'),brush=page.getContext('2d');
page.width=1320;page.height=1000;renderer.setSize(660,500,false);
const camFace=new T.OrthographicCamera(-.778,.778,.59,-.59,.1,50);
camFace.position.set(0,3.48,8);camFace.lookAt(0,3.026,0);
const frames=${expressions};
const samples=frames?[2,2,2,2,0,0,0,0,11,11,11,11]:[0,1,2,3,4,5,6,11,15,17,9,20];
if(frames){
 for(let n=0;n<21;n++){
 const k=Math.min(n<6?n:n-6,5),f=actor(k,n>=6,1,captains[n-11]),other=f.clone(true),a=rig(f),b=rig(other);
 const base=b.visage.material;
 if(!a.visage||a.visage.userData.castId!==n||!a.neck||!a.visage.geometry.attributes.position.array.every(Number.isFinite))throw Error('Invalid face '+n);
 const states=new Set();
 for(const phase of [0,3.45,3.62,4.2]){
 expressionRig(a,phase,phase===4.2?1:0,n>=6);states.add(a.visage.material);
 if(b.visage.material!==base)throw Error('Linked expressions '+n)
 }
 if(states.size!==4)throw Error('Missing expressions '+n)
 }
}
for(const [i,n] of samples.entries()){
const k=Math.min(n<6?n:n-6,5),f=actor(k,n>=6,1,captains[n-11]);
if(frames)expressionRig(rig(f),[0,3.45,3.62,4.2][i%4],i%4===3?1:0,n>=6);
const x=i%4*330,y=Math.floor(i/4)*333;
const bg=brush.createLinearGradient(0,y,0,y+333);bg.addColorStop(0,'#31434a');bg.addColorStop(1,'#0d1723');
brush.fillStyle=bg;brush.fillRect(x,y,330,333);
sh.add(f);f.rotation.y=${side ? -1.15 : -0.26};
renderer.render(sh,camFace);brush.drawImage(renderer.domElement,x,y+24,330,250);
brush.fillStyle='#ffdc91';brush.font='bold 23px KaiTi';brush.textAlign='center';brush.fillText(frames?['自然','半闭','眨眼',n<6?'出招':'受击'][i%4]:n<6?schools[n][0]:n<11?types[k]:captains[n-11],x+165,y+310);
sh.remove(f)
}
window.result=page.toDataURL('image/jpeg',.965).split(',')[1];return;`
);
require('./runner.cjs')
  .run(async ({ ev, send, wait, preview }) => {
    await send('Page.navigate', { url: await preview(html) });
    for (let i = 0; i < 50 && !(await ev('!!window.result')); i++) await wait(180);
    require('fs').writeFileSync(
      file('.cache/reports', (process.argv[2] || 'portraits') + '.jpg'),
      Buffer.from(await ev('window.result'), 'base64')
    );
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
