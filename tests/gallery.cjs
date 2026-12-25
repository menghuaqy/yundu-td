// Local QA turntable. Rebuild from the live models with node tests/gallery.cjs.
const { file, read, source, scene } = require('../tools/project.cjs');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const script = source(scene).replace(/alpha:\s*false/, 'alpha:true');
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>云渡守关 · 人物图鉴</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 44%,#38575b,#14212c 57%,#0b141e);color:#ffdc9c;font:16px "Microsoft YaHei",sans-serif;text-align:center;height:100dvh;overflow:hidden}
#view{position:absolute;inset:0;cursor:grab;touch-action:none}#view:active{cursor:grabbing}
header,footer{position:absolute;width:100%;padding:15px;pointer-events:none}header{top:0}footer{bottom:1.2vh}
button,select{pointer-events:auto;margin:3px;background:#132735ee;color:#efdfbf;border:1px solid #866944;border-radius:8px;font:inherit;padding:9px 14px;cursor:pointer}button:hover,button[aria-pressed=true]{background:#ffdb91;color:#341f13}strong{font:700 clamp(25px,4vh,44px) KaiTi,serif;display:block;margin:8px}small{display:block;color:#aac6c7;letter-spacing:.22em;margin:7px}
@media(max-height:600px),(max-width:600px){button,select{font-size:14px;padding:7px}header,footer{padding:3px}small{font-size:11px}strong{margin:4px}}
body:has(#closeup[aria-pressed=true]) footer{bottom:0;background:linear-gradient(transparent,#0b141ec7 28%,#0b141ef2);padding-top:26px}body:has(#closeup[aria-pressed=true]) header{background:linear-gradient(#0b141efa,transparent);text-shadow:0 1px 4px #000}
</style>
<canvas id="view"></canvas><canvas id="safeview" hidden></canvas>
<header><small>云渡守关　／　人物图鉴</small><select id="role" aria-label="人物"></select><select id="level" aria-label="阶级"></select><button id="closeup" aria-pressed="false">面部</button><button id="spin">旋转</button><button id="act">动作</button></header>
<footer><strong id="title"></strong><button id="prev">‹　上一位</button><button id="next">下一位　›</button><small>拖动旋转　·　滚轮缩放</small></footer>
<script>/* ${read('vendor/LICENSE.txt')} */
${read('vendor/three.min.js')}
;(()=>{
${script}
if(flat){$('title').textContent='请使用支持 WebGL 2 的浏览器查看模型';return}
const role=$('role'),level=$('level'),stage=new T.Scene(),lens=new T.OrthographicCamera(-4,4,4,-4,.01,60);
stage.add(sun.clone(),sky.clone(),rim.clone());renderer.setClearColor(0,0);
const fill=new T.DirectionalLight(0xfff2df,1.42);fill.position.set(-3,4,5);stage.add(fill);
const pad=group(stage);tube(pad,'#182630',0,-.095,0,1.91,1.961,.169,80);hoop(pad,gold,0,-.012,0,1.891,.014,Math.PI/2);
const names=[...schools.map(s=>s[0]),...types.slice(0,5),...captains];
for(const [label,first,last] of [['六派弟子',0,6],['敌兵',6,11],['首领',11,names.length]]){
const opt=document.createElement('optgroup');opt.label=label;
for(let i=first;i<last;i++)opt.append(new Option(names[i],i));role.append(opt)
}
for(let i=1;i<=9;i++)level.add(new Option('第 '+i+' 阶',i));level.value=9;role.value=2;
let model,joints,k,enemy,angle,anim=0,time=0,scale=1,last=performance.now(),drag=null;
function select(){
 const id=+role.value,lv=+level.value;
 enemy=id>=6;k=enemy?Math.min(id-6,5):id;level.hidden=enemy;
 if(model)stage.remove(model);
 model=actor(k,enemy,lv,names[id]);stage.add(model);joints=rig(model);
 angle=enemy?(k===1?-1.096:-.33):-.26;
 $('title').textContent=names[id]+(enemy?'':' · '+regalia[k][lv-1]);anim=0
}
role.onchange=level.onchange=select;select();
for(let [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{role.selectedIndex=(role.selectedIndex+n+names.length)%names.length;select()};
for(let id of ['spin','act','closeup'])$(id).onclick=()=>$(id).setAttribute('aria-pressed',$(id).getAttribute('aria-pressed')!=='true');
const canvas=$('view');
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);$('spin').setAttribute('aria-pressed','false')};
canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.012;drag=e.clientX}};
canvas.onlostpointercapture=()=>drag=null;canvas.onwheel=e=>scale=clamp(scale*Math.exp(-.001*e.deltaY),.64,2.41);
function draw(now){
 const dt=Math.min(.07,(now-last)*.001);last=now;time+=dt;
 const close=$('closeup').ariaPressed==='true';
 const h=(close?Math.max(innerHeight<600?1.63:1.224,1.027/wide):Math.max(innerHeight<600?4.32:3.76,2.647/wide))/scale;
 lens.left=-h*wide;lens.right=h*wide;lens.top=h;lens.bottom=-h;const center=close?(enemy?(k===1?3.269:3.04):3.054):1.91;
 lens.position.set(0,close?center+.788:5,19);lens.lookAt(0,center,0);lens.updateProjectionMatrix();
 if($('spin').ariaPressed==='true')angle+=dt*.58;
 if($('act').ariaPressed==='true')anim+=dt;else anim=0;
 if(enemy)march(joints,k,anim*6,time*2);else pose(joints,k,Math.min(1,(anim%2)/1.05),time*2);
 model.rotation.y=angle;
 renderer.render(stage,lens);requestAnimationFrame(draw)
}
if(location.hash==="#face")$("closeup").click();
draw(last)
})();</script></html>`;
const dest = file('.cache', 'reports', 'models.html');
fs.mkdirSync(file('.cache', 'reports'), { recursive: true });
fs.writeFileSync(dest, html);
require('./runner.cjs')
  .run(async ({ send, ev, shot, wait }) => {
    await send('Page.navigate', { url: require('node:url').pathToFileURL(dest).href });
    await wait(1200);
    assert.equal(await ev('document.getElementById("role").length'), 21);
    await shot('gallery');
    await ev('document.getElementById("closeup").click()');
    await wait(240);
    await shot('gallery-face');
    await ev('document.getElementById("act").click();document.getElementById("spin").click()');
    for (let i = 0; i < 21; i++) {
      await ev('document.getElementById("next").click()');
      await wait(65);
      assert.equal(
        await ev(
          'document.getElementById("title").textContent.startsWith(document.getElementById("role").selectedOptions[0].textContent)'
        ),
        true
      );
    }
    console.log('PASS 21 character previews');
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
