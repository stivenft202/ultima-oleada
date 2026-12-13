const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_dificultad_supervivencia_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
// semilla cuyo respiro semana1 no caiga en 1,2,3,5,6 y semana2 no en 9,14
let r=await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;st='play';godMode=true;
 const rests=[];for(let d=1;d<=21;d++)if(survRestNight(d))rests.push(d);
 return{seed:mapSeed,rests}});
console.log('semilla/respiros',JSON.stringify(r));
ck('respiro exactamente 1 por semana (días 1-21 = 3)',r.rests.length===3&&r.rests[0]<=7&&r.rests[1]>=8&&r.rests[1]<=14&&r.rests[2]>=15);
// tabla total/tope sin respiro (días no respiro de cada tramo)
r=await page.evaluate(()=>{const out={};for(const df of['FACIL','NORMAL','DIFICIL']){diff=df;out[df]=[1,4,6].map(d=>{let dd=d;while(survRestNight(dd))dd++;const p=survNightPlan(dd);return[d,dd,p.total,p.cap]})}return out});
console.log('tabla',JSON.stringify(r));
ck('tabla FÁCIL 6/2, 8/3, 10/3',JSON.stringify(r.FACIL.map(x=>x.slice(2)))===JSON.stringify([[6,2],[8,3],[10,3]]));
ck('tabla NORMAL 9/3, 11/3, 14/4',JSON.stringify(r.NORMAL.map(x=>x.slice(2)))===JSON.stringify([[9,3],[11,3],[14,4]]));
ck('tabla DIFÍCIL 12/3, 15/4, 18/5',JSON.stringify(r.DIFICIL.map(x=>x.slice(2)))===JSON.stringify([[12,3],[15,4],[18,5]]));
// horarios
r=await page.evaluate(()=>{const t=(df,day,min)=>{diff=df;survDay=day;gameMin=min;return survIsNight()};
 return{facil1930:t('FACIL',1,1170),facil2000:t('FACIL',1,1200),facil2330:t('FACIL',1,1410),facil0030:t('FACIL',2,30),
 normal1900:t('NORMAL',1,1140),normal0030:t('NORMAL',2,30),normal0130:t('NORMAL',2,90),
 dificil0130:t('DIFICIL',2,90),dificil0230:t('DIFICIL',2,150),dia:t('NORMAL',1,720)}});
console.log('horarios',JSON.stringify(r));
ck('horarios FÁCIL 20-00, NORMAL 19-01, DIFÍCIL 19-02',!r.facil1930&&r.facil2000&&r.facil2330&&!r.facil0030&&r.normal1900&&r.normal0030&&!r.normal0130&&r.dificil0130&&!r.dificil0230&&!r.dia);
// tipos por día (muestreo)
r=await page.evaluate(()=>{diff='NORMAL';const out={};for(const d of[1,2,3,4,5,6,9]){let dd=d;while(survRestNight(dd))dd++;survDay=dd;gameMin=1320;const c={};for(let i=0;i<6000;i++){const t=survZombieType();c[t]=(c[t]||0)+1}out[d]={dia:dd,c}}return out});
console.log('tipos',JSON.stringify(r));
ck('día1 solo normal',Object.keys(r[1].c).length===1&&r[1].c[0]===6000);
ck('sin explosivo días 2-5',![2,3,4,5].some(d=>r[d].c[6]));
ck('explosivo aparece desde día 6',(r[6].c[6]||0)>0);
ck('sin tanque antes del día 9, con tanque día 9+',!r[6].c[3]&&(r[9].c[3]||0)>0);
ck('corredor día2, hinchado día3, escupidor día4',(r[2].c[1]||0)>0&&(r[3].c[2]||0)>0&&(r[4].c[4]||0)>0);
// simulación de noches completas: se mata lo que nace para no bloquear el tope
async function simNight(df,day){return page.evaluate(([df,day])=>{diff=df;calmMode=false;godMode=true;Z=[];survNightState={night:0,spawned:0};spawnT=0;
 let dd=day;while(survRestNight(dd))dd++;
 const w=survNightWindow(),plan=survNightPlan(dd);const tipos={};let maxSim=0,fuera=0;
 for(let t=-60;t<=w.dur+60;t+=10){const gm=(w.start+t+1440)%1440;gameMin=gm;survDay=gm<720?dd+1:dd;
  const antes=Z.length;survSpawnTick(30);
  if(Z.length>antes){const z=Z[Z.length-1];tipos[z.t]=(tipos[z.t]||0)+1;if(t<0||t>=w.dur)fuera++}
  maxSim=Math.max(maxSim,Z.filter(z=>!z.dead).length);
  Z.forEach(z=>z.dead=1);Z=[];}
 return{dia:dd,plan,spawned:survNightState.spawned,tipos,maxSim,fuera}},[df,day])}
for(const df of['FACIL','NORMAL','DIFICIL'])for(const d of[1,4,6]){
 const s=await simNight(df,d);console.log('noche',df,JSON.stringify(s));
 ck(`noche ${df} día${s.dia}: total=${s.plan.total} tope=${s.plan.cap} sin fuera de horario`,s.spawned===s.plan.total&&s.maxSim<=s.plan.cap&&s.fuera===0);
 if(d<6)ck(`noche ${df} día${s.dia}: sin explosivo`,!s.tipos[6]);
}
// noche de respiro
r=await page.evaluate(()=>{diff='DIFICIL';let dd=1;while(!survRestNight(dd))dd++;const p=survNightPlan(dd);return{dia:dd,total:p.total,cap:p.cap,respiro:p.respiro}});
console.log('respiro',JSON.stringify(r));ck('respiro total 1 tope 1 incluso en DIFÍCIL',r.total===1&&r.cap===1&&r.respiro);
// captura noche fácil día 1 con pocos zombis
await page.evaluate(()=>{diff='FACIL';calmMode=true;godMode=false;survDay=1;gameMin=1260;Z=[];survNightState={night:0,spawned:0};spawnT=0;weather='sunny';
 for(let i=0;i<2;i++){survSpawnTick(30);spawnT=0}if(Z[0]){Z[0].x=P.x+130;Z[0].y=P.y-30}if(Z[1]){Z[1].x=P.x-150;Z[1].y=P.y+20}camX=P.x-VW/2;camY=P.y-VH/2});
await page.waitForTimeout(700);await page.screenshot({path:OUT+'/01_noche_facil_dia1.png'});
r=await page.evaluate(()=>({z:Z.length,plan:survNightPlan(1),hora:gameMin}));
console.log('captura facil',JSON.stringify(r));ck('captura FÁCIL 21:00 con máximo 2 a la vez',r.z<=2&&r.plan.cap===2);
// captura día 6+ con explosivo
await page.evaluate(()=>{diff='NORMAL';calmMode=true;survDay=6;gameMin=1320;Z=[];spawnZAt(P.x+150,P.y-40,6);spawnZAt(P.x-160,P.y+30,0);camX=P.x-VW/2;camY=P.y-VH/2});
await page.waitForTimeout(700);await page.screenshot({path:OUT+'/02_dia6_explosivo.png'});
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(pass+' PASS / '+fail+' FAIL');await browser.close();process.exit(fail?1:0)})();
