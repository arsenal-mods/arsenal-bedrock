import {world,system,S,Player,ItemStack} from "@minecraft/server";import {seen} from "@minecraft/server-ui";
export {world,system,S,Player,ItemStack,seen};export const log=(...a)=>console.log(...a);
export const M=await import('./src/main.js');const imp=async n=>import('./src/'+n+'.js');
export const BA=await imp('bataille'),FO=await imp('forts'),MI=await imp('missiles'),RA=await imp('radar'),CA=await imp('cameras'),MU=await imp('mur'),PO=await imp('postes'),RE=await imp('reacteur'),SO=await imp('soutien'),EQ=await imp('equipes'),CO=await imp('corps'),CF=await imp('confort'),FP=await imp('fpv'),PL=(await imp('plans')).PLANS,HY=await imp('hyper'),MA=await imp('machines');
// LANGUE=en : toute la partie en anglais ; LANGUE=? : monde neuf où rien n'est encore choisi
const tot=S.early;S.early=false;if(process.env.LANGUE!=='?')world.setDynamicProperty('arsenal:langue',process.env.LANGUE??'fr');
if(process.env.MONDE&&!process.env.SAUVE)for(const[k,v]of Object.entries(JSON.parse((await import('fs')).readFileSync(process.env.MONDE,'utf8'))))world.setDynamicProperty(k,v);S.early=tot;
const D0=1766570000000;Date.now=()=>D0+system.currentTick*50;
S.start();
export let ms=0,mx=0,mt=0,nt=0;const hist=[];
export const run=async(k,f)=>{for(let i=0;i<k;i++){const t=performance.now();await system.step();const d=performance.now()-t;ms+=d;nt++;if(d>mx){mx=d;mt=system.currentTick}hist.push(d);if(f&&f(i)===false)break}};
export const perf=(l)=>{hist.sort((a,b)=>a-b);log(`perf ${l} : moyenne ${(ms/nt).toFixed(2)} ms, 95% ${hist[Math.floor(hist.length*.95)]?.toFixed(1)}, max ${mx.toFixed(1)} (tick ${mt}), entités ${S.ents.size} (max ${S.maxE}), chunks max ${S.maxChunks}, refus ${S.refus??0}`);ms=mx=nt=0;hist.length=0};
export const fin=()=>{log('--- sons',Object.keys(S.snd).length,'particules',Object.keys(S.part).length,'commandes',JSON.stringify(S.cmd));log('--- erreurs rattrapées');for(const[k,n]of [...S.errs].sort((a,b)=>b[1]-a[1]).slice(0,60))log('  '+n+' × '+k);log('--- anomalies');for(const[k,n]of S.bads)log('  '+n+' × '+k);log('--- lents');for(const[k,q]of [...S.lent].sort((a,b)=>b[1].m-a[1].m).slice(0,8))log('  '+q.n+' × max '+q.m.toFixed(0)+' ms '+k)};
export const vus=(p,n=3)=>{for(const f of p.vus.slice(-n))log(`   [${f.t}] `+(f.k==='action'?f.b.map(b=>b.replace(/§./g,'').split('\n')[0]).join(' / '):f.f.map(x=>x.l+'='+x.v).join(', ')))};
// carte ASCII d'une coupe
export const carte=(x0,x1,z0,z1,y)=>{const C={'minecraft:air':' ','minecraft:grass_block':'"','minecraft:dirt':':','minecraft:stone':'.'};for(let z=z0;z<=z1;z++){let s='';for(let x=x0;x<=x1;x++){const t=S.get(x,y,z);s+=C[t]??t.split(':')[1][0]}log(s)}};

// les cadeaux des premiers pas dérangeraient les inventaires des essais
{const c=S.connect;S.connect=(p,...a)=>{if(!globalThis.PAS)p.dyn['arsenal:pas']??=99;return c(p,...a)}}
