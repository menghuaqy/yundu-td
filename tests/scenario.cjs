const order = require('./formation.json');
const bootstrap = `
const order=${JSON.stringify(order)};
${require('./strategy.cjs').toString()}
window.qa={scroll:id=>chooseScroll(id,g.endlessWave),
 localWin:()=>{qa.team();g.w=29;g.boons=[0,3,6,9,12,15];start();g.spawned=waves[29][3];tick(1/60)},
 menu:()=>switchMenu('campaign'),
 mode:()=>[g.mode,g.endlessWave,g.hp,g.gold,g.running,g.towers.length],
 team:()=>{g.auto=false;g.gold=5000;g.w=5;g.boons=[0];g.locked=true;for(const [k,x] of [[0,-29],[1,-17]]){const t=build(k,{x,z:-8});upgrade(t);upgrade(t)}follow(false);home();hud()},
 select:()=>inspect(g.towers[0]),
 pos:i=>Object.values(project(g.towers[i],2.06)),
 trigger:()=>{g.mobs=[];spawn();Object.assign(g.mobs[0],{x:-23,z:-8,d:30,k:0,hp:1e6,max:1e6});for(const t of g.towers)attack(t);return [g.report.damage>0,arts.length>0,'combo' in g.report]},
 info:()=>[g.towers.length,g.towers[0]?.x,g.totalInterest,g.cooldowns.drum>0,g.cooldowns.shift>0,spell,!!shifting],
 invalid:(v)=>{memory.delete(saveKey);localStorage.setItem(saveKey,v);offerContinue()},
 data:()=>localStorage.getItem(saveKey),
 resetStorage:()=>{protectSave=false;restart()},
 combat:()=>[g.seed,g.clock,g.w,g.towers.map(t=>[t.lv,t.cool,t.count]),g.mobs.map(m=>[m.id,m.hp,m.d])],
 branch:()=>g.towers[0]?.branch,
 fixture:()=>{g.seed=1},
 settle:amount=>{if(!g.towers.length)build(0,{x:-29,z:-8});g.auto=false;start();g.gold=amount;g.spawned=waves[g.w-1][3];tick(1/60);hud();if(g.draft)draft();return g.gold},
 pending:()=>{const t=build(4,{x:-29,z:-8});t.lv=6;g.w=6;g.draft=true;g.boons=[0];checkpoint=JSON.stringify({...g,schemaVersion:2});restore()},
 giftTest:()=>{g.w=6;g.boons=[0];build(1,{x:-29,z:-8});openDraft();storeGame();draft()},
 offers:()=>[options(),g.rerollsLeft,g.seed],
 reloadGame:()=>offerContinue(),
 target:()=>g.towers[0].aim,
 speedTrial:()=>{g.w=26;g.boons=[0,4,7,9,13,15];build(3,{x:-29,z:-8});g.speed=4;hud()},
 advance:()=>{const prev=emit;emit=()=>{};while(g.elapsed<10&&g.running)tick(1/60);emit=prev;hud();return [g.speed,g.mobs.every(m=>m.startD===0)]},
 readout:()=>{const t=build(2,{x:-29,z:-8});g.w=21;g.boons=[1,4,7,9,13];g.towers[0].lv=3;inspect(t)},

 legacy:()=>{build(0,{x:-29,z:-8});g.w=4;g.boons=[0];const legacy={...g};delete legacy.waveSilver;delete legacy.schemaVersion;delete legacy.difficulty;checkpoint=JSON.stringify(legacy);restore();inspect(g.towers[0])},
 moved:()=>!moving&&Math.abs(g.towers[0].x+16)<.45,
 ranks:()=>g.towers.map(t=>[t.lv,models.get(t)?.lv]),
 trial:()=>{g.gold=50000;g.w=21;g.boons=[0,4,7,9,13];const t=build(1,{x:-29,z:-8});inspect(t)},
 state:()=>[g.w,g.hp,g.gold,g.dead,g.draft,g.boons.length,g.towers.length,modalKind,Math.round(g.clock)],
 lose(){
   build(3,{x:41,z:-21});start();
   for(let i=0;i<9000&&!g.dead;i++)tick(1/60);
   hud()
 },
 run(preview=false){
  const prev=emit;
  emit=(ev,...args)=>{if(['clear','checkpoint','over'].includes(ev))prev(ev,...args)};
  for(let i=g.w;i<30&&!g.draft&&!g.dead;i++){
   prepare([[1,23,-7],[2,27,-7],[0,17,-7],[5,31,-6],[3,15,4]],[1,2,0,5,3],'pair','BABABA');
   if(!g.w||g.waiting<0)start();
   if(preview&&i===29){for(let f=0;f<60*39;f++)tick(1/60);break}
   let n=0;while((g.running||g.w<=i)&&!g.dead&&n++<15000){if(g.running&&!g.cooldowns.star&&g.mobs.length>6)cast(g.mobs[2]);tick(1/60)}
   if(n>=15000)throw Error('stalled')
  }
  emit=prev;hud();if(g.draft)draft()
 },
 finish(){
  const prev=emit;emit=(ev,...args)=>{if(ev==='over')prev(ev,...args)};
  for(let i=0;i<12000&&!g.dead;i++)tick(1/60);
  emit=prev;hud()
 },
 reset:restart,
 at:(x,z)=>project({x,z})
};
`;
module.exports = (html) => {
  const entry = '// main\n';
  if (html.split(entry).length !== 2) throw Error('missing entrypoint');
  return html.replace(entry, () => bootstrap + entry);
};
