const fs=require('fs'),vm=require('vm');for(const f of['data','sim','ai'])vm.runInThisContext(fs.readFileSync(require('path').join(__dirname,'..',f+'.js'),'utf8'),f);
const N=+process.argv[2]||6, diff=+(process.argv[3]||1), mode=+(process.argv[4]||5), verbose=process.argv[5];
const agg={};let wins=[0,0],times=[];
for(let s=1;s<=N;s++){const t0=Date.now();const g=new Game({seed:s*7919,hero:HERO_IDS[s%HERO_IDS.length],botPlayer:true,diff,mode});let first={},says={};
 while(!g.over&&g.t<1800){g.update();for(const e of g.ev){if(e.k==='say'){says[e.txt]=(says[e.txt]||0)+1;if(!first[e.txt])first[e.txt]=(g.t/60).toFixed(1)}}g.ev.length=0;
  for(const h of g.heroes){if(!isFinite(h.x)||!isFinite(h.hp))throw Error('NaN '+h.name+' '+g.t);if(!h.dead&&!h.dash&&navBlocked(h.x,h.y))h.bad=(h.bad||0)+1;}
  if(verbose&&g.tick0%1800===0)console.log((g.t/60).toFixed(0)+'m',g.kills,g.turretKills,g.strat.map(x=>x.k+(x.lane||x.b||'')).join(' '),g.heroes.map(h=>h.lvl).join(','),'units',g.units.length);}
 const w=g.over?g.over.win:-1;if(w>=0)wins[w]++;times.push(g.t/60);
 for(const h of g.heroes){const a=agg[h.hero]=agg[h.hero]||{n:0,w:0,k:0,d:0,a:0,gold:0,lvl:0,dd:0,cs:0,bad:0};a.n++;a.w+=h.team===w;a.k+=h.k;a.d+=h.de;a.a+=h.as_;a.gold+=h.earned/(g.t/60);a.lvl+=h.lvl;a.dd+=h.dd/(g.t/60);a.cs+=h.cs;a.bad+=h.bad||0}
 console.log('seed',s,'win',w,'t',(g.t/60).toFixed(1),'K',g.kills.join('-'),'T',g.turretKills.join('-'),'B',g.bossKills.join('-'),'ms/simsec',((Date.now()-t0)/g.t).toFixed(1),JSON.stringify(first));}
console.log('wins',wins,'avg',(times.reduce((a,b)=>a+b)/N).toFixed(1));
for(const k in agg){const a=agg[k],q=x=>(x/a.n).toFixed(1);console.log(k.padEnd(8),'win',(a.w/a.n*100).toFixed(0)+'%','KDA',q(a.k),q(a.d),q(a.a),'gpm',q(a.gold),'lvl',q(a.lvl),'dpm',q(a.dd),'cs',q(a.cs),'bad',q(a.bad))}
