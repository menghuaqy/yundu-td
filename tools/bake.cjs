const { read, source, scene } = require('./project.cjs');
module.exports = () => {
  let body =
    read('vendor/three.min.js') +
    '\n;(()=>{' +
    source(scene).replace(/alpha:\s*false/, 'alpha:true') +
    `
setupWorld();animateLand(1);renderer.setPixelRatio(1);
renderer.setSize(1960,1008,false);
const cam=new T.OrthographicCamera(-70,70,36,-36,.1,250);
cam.position.set(0,80,60);cam.lookAt(0,0,0);
scene.userData.animated.forEach(o=>o.visible=false);
renderer.render(scene,cam);
window.field=renderer.domElement.toDataURL('image/webp',.82);
renderer.setSize(520,300,false);
const vistaCam=new T.PerspectiveCamera(33,520/300,.2,180);
const portraitGroup=group(scene);
for(const [i,x,z,k] of [[0,-39,-18,1],[1,-4,2,0],[2,42,10,5]]){
 portraitGroup.clear();
 for(let side of [1,-1]){
  const base=group(portraitGroup,x+side*1.84,0,z);
  let f=actor((k+(side<0?3:0))%6,false,4);base.add(f,plinth((k+(side<0?3:0))%6,4));f.position.y=.56;f.scale.setScalar(1.29);
  f.rotation.y=side*.33-.12
 }
 vistaCam.position.set(x-4,6.85,z+14);vistaCam.lookAt(x,2.77,z);
 renderer.render(scene,vistaCam);
 window['vista'+i]=renderer.domElement.toDataURL('image/webp',.85)
}
scene.remove(portraitGroup);
const sh=new T.Scene(),hem=scene.children[0].clone();
sh.add(hem,sun.clone(),rim.clone());
sh.background=null;renderer.setClearColor(0,0);renderer.shadowMap.enabled=false;
renderer.setSize(128,128,false);
const lens=new T.OrthographicCamera(-4.8,4.8,4.8,-4.8,.1,100);lens.position.set(0,14,18);lens.lookAt(0,1.54,0);
let sheet=document.createElement('canvas');sheet.width=128*18;sheet.height=128*20;
let c=sheet.getContext('2d');
for(let i=0;i<42;i++){
 const enemy=i>=36,k=i%6,rank=1+Math.floor(i/6),obj=group(sh),f=actor(k,enemy,rank);
 obj.add(f);
 if(!enemy){obj.add(plinth(k,rank));f.position.y=.56}
 f.rotation.y=enemy?1.06:.55;
 const joints=Object.fromEntries(['body','right','left','hand','off','silk'].map(k=>[k,f.getObjectByName(k)]));
 for(let j=0;j<(enemy?4:8);j++){
  if(!enemy)pose(joints,k,[0,.1,.21,.33,.46,.58,.73,.88][j]);
  else{
   let t=[0,1,0,-1][j];joints.left.rotation.x=t*.84;joints.right.rotation.x=-t*.84;
   joints.hand.rotation.x=t*.68;joints.off.rotation.x=-t*.5
  }
  renderer.render(sh,lens);c.drawImage(renderer.domElement,(i%18)*128,(Math.floor(i/18)*8+j)*128)
 }sh.remove(obj)
}
if(c.getImageData(0,0,1,1).data[3]!==0)throw Error('Sprite background must be transparent');
window.sheet=sheet.toDataURL('image/webp',.81);
const faces=document.createElement('canvas');faces.width=864;faces.height=180;
renderer.setSize(144,180,false);
const faceCam=new T.OrthographicCamera(-1.52,1.52,1.9,-1.9,.1,100);faceCam.position.set(0,5,15);faceCam.lookAt(0,2.14,0);
for(let k=0;k<6;k++){
 const f=actor(k,false,4);f.rotation.y=-.33;sh.add(f);
 renderer.render(sh,faceCam);faces.getContext('2d').drawImage(renderer.domElement,k*144,0);sh.remove(f)
}
window.faces=faces.toDataURL('image/webp',.92);
// A contact sheet from the same 36 rigs used by the game.
const plate=document.createElement('canvas');plate.width=1620;plate.height=1610;
const pen=plate.getContext('2d');
pen.fillStyle='#0c1c22';pen.fillRect(0,0,1620,1610);
const label=(s,x,y,size,col='#ffe1a1',font='Microsoft YaHei')=>{
 pen.font='bold '+size+'px '+font;pen.fillStyle=col;pen.fillText(s,x,y)
};
label('云渡守关',45,67,43,'#ffda91','KaiTi');
label('六派演武    /    弟子升阶图鉴',275,60,23,'#d3e7e1');
pen.textAlign='right';label('三阶领悟绝技    ·    过第 10 关解锁五阶    ·    过第 20 关解锁六阶',1578,59,20,'#bfcec4');
pen.textAlign='center';renderer.setSize(270,270,false);
lens.position.set(0,9,22);lens.lookAt(0,2.1,0);lens.zoom=1.44;lens.updateProjectionMatrix();
for(let rank=1;rank<=6;rank++){
 const x=255+(rank-1)*241;
 label('一二三四五六'[rank-1]+' 阶',x,128,27,rank===6?'#ffcf67':'#eedcb7','KaiTi');
 for(let k=0;k<6;k++){
  const y=150+239*k,tone=schools[k][6];
  if(rank===1)label(schools[k][0],77,y+123,32,tone,'KaiTi');
  const grad=pen.createLinearGradient(0,y,0,y+230);
  grad.addColorStop(0,tone+'32');grad.addColorStop(1,'#14292c');
  pen.fillStyle=grad;pen.beginPath();pen.roundRect(x-116,y,232,231,12);pen.fill();
  pen.fillStyle='#00000066';pen.beginPath();pen.ellipse(x,y+169,56,12,0,0,Math.PI*2);pen.fill();
  const f=actor(k,false,rank);sh.add(f);f.rotation.y=.39;
  const joints=Object.fromEntries(['body','right','left','hand','off','silk'].map(key=>[key,f.getObjectByName(key)]));
  pose(joints,k,0);renderer.render(sh,lens);pen.drawImage(renderer.domElement,x-105,y-2,210,210);sh.remove(f);
  label(regalia[k][rank-1],x,y+213,19,rank===6?'#ffdb8f':'#d1e0da')
 }
}
window.chart=plate.toDataURL('image/jpeg',.95)
})();`;

  return '<canvas id="view"></canvas><canvas id="safeview"></canvas><script>' + body + '</script>';
};
