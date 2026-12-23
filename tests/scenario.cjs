const order = require('./formation.json');
const bootstrap = `
const order=${JSON.stringify(order)};
window.qa={
 moved:()=>!moving&&Math.abs(g.towers[0].x+16)<.45,
 ranks:()=>g.towers.map(t=>[t.lv,models.get(t)?.lv]),
 trial:()=>{g.gold=50000;g.w=21;const t=build(1,{x:-29,z:-8});inspect(t)},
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
   for(let j=0;j<Math.min(4+Math.floor(i/2),15);j++){
    let [k,x,z]=order[j];if(!g.towers[j]&&!build(k,{x,z}))break
   }
   for(let lv=1;lv<maxLevel();lv++)for(let t of g.towers)if(t.lv===lv)upgrade(t);
   if(!g.w||g.waiting<0)start();
   if(preview&&i===29){for(let f=0;f<60*39;f++)tick(1/60);break}
   let n=0;while((g.running||g.w<=i)&&!g.dead&&n++<15000)tick(1/60);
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
