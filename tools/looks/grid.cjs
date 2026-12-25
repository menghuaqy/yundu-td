const { file } = require('../../tools/project.cjs'),
  style = require('./style.cjs');
const html = style(require('../bake.cjs')()).replace(
  'renderer.setSize(128,128,false);',
  `
const page=document.createElement('canvas'),brush=page.getContext('2d');
page.width=1440;page.height=1062;renderer.setSize(720,600,false);
const camFace=new T.OrthographicCamera(-.785,.785,.654,-.654,.1,50);
camFace.position.set(0,3.48,8);camFace.lookAt(0,3.052,0);
for(look=0;look<3;look++){
 const samples=${JSON.stringify(process.argv[2] === 'b' ? [1, 4, 6, 15] : [2, 5, 0, 3])};
 for(const [i,n] of samples.entries()){
 const k=Math.min(n<6?n:n-6,5),f=actor(k,n>=6,1,captains[n-11]);
 const x=i*360,y=look*354;
 const bg=brush.createLinearGradient(0,y,0,y+353);bg.addColorStop(0,'#405467');bg.addColorStop(1,'#101c28');
 brush.fillStyle=bg;brush.fillRect(x,y,359,353);
 sh.add(f);f.rotation.y=-.21;
 renderer.render(sh,camFace);brush.drawImage(renderer.domElement,x,y,360,300);
 brush.fillStyle='#ffdc91';brush.font='bold 22px KaiTi';brush.textAlign='center';brush.fillText(['灵动国漫','清逸江湖','圆脸小侠'][look]+'   /   '+(n<6?schools[n][0]:n<11?types[k]:captains[n-11]),x+180,y+334);
 sh.remove(f)
 }
}
window.result=page.toDataURL('image/jpeg',.97).split(',')[1];return;`
);
require('../../tests/runner.cjs')
  .run(async ({ ev, send, wait, preview }) => {
    await send('Page.navigate', { url: await preview(html) });
    for (let i = 0; i < 60 && !(await ev('!!window.result')); i++) await wait(180);
    require('fs').writeFileSync(
      file('.cache/reports/looks' + (process.argv[2] || '') + '.jpg'),
      Buffer.from(await ev('window.result'), 'base64')
    );
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
