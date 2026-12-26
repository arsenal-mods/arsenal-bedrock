// un joueur qui ne connaît rien au mod : il suit le bandeau et le rayon, et clique sur le bouton cité
// partie en anglais (LANGUE=en) : le joueur lit les consignes dans l'autre sens
import fs_ from 'fs';const EN=process.env.LANGUE==='en'?Object.entries(JSON.parse(fs_.readFileSync(new URL('./textes_en.json',import.meta.url)))).filter(([a,b])=>a!==b&&/[A-Za-z]{3}/.test(b.replace(/§./g,''))&&!b.includes('\n')):[];
const DIRECT=new Map(EN.map(([a,b])=>[b.replace(/§./g,''),a])),MODELES=EN.filter(([,b])=>/\{\d/.test(b)).sort((a,b)=>b[1].length-a[1].length).map(([a,b])=>{const n=[];return[new RegExp('^'+b.replace(/§./g,'').split(/(\{\d+\})/).map(t=>/^\{\d+\}$/.test(t)?(n.push(t),'(.*?)'):t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$'),n,a]}),LU=new Map();
const fr=t=>{if(!EN.length||!t)return t;if(LU.has(t))return LU.get(t);const u=String(t).replace(/§./g,'').split('\n')[0];let r=DIRECT.get(u);if(r===undefined){for(const[x,n,a]of MODELES){const m=x.exec(u);if(m){r=a;n.forEach((k,i)=>{r=r.split(k).join(fr2(m[i+1]))});break}}}LU.set(t,r??=u.replace(/"([^"]+)"/g,(_,x)=>'« '+fr2(x)+' »'));return r},fr2=t=>DIRECT.get(t)??t;
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);let CA;const im=n=>import('./src/'+n+'.js');CA=await im('campagne');const FIL=await im('fil'),GE=await im('gestes');
const G_=(o,x,z)=>o.S.ground(Math.floor(x),Math.floor(z));let mem={},FF;
export default async function(X,p,s,o){
 const B=X.B,F=X.F;FF=F;p.hp=Math.min(20,p.hp+(Number(process.env.SOIN)||1));const v=CA.maintenant(B,p);if(!v){mem.rien=(mem.rien??0)+1;return}mem.rien=0;const l=fr(v.l??''),w=v.w;
 const E=CA.M_(X.J.k).etapes[X.J.et];const act=()=>(E?.act?.(X,p)??[]).map(a=>[fr(a[0]),...a.slice(1)]);
 const inF=o.FO.local(F,p.location),dedans=Math.abs(inF.x)<24&&Math.abs(inF.z)<15&&inF.y<-3;
 let m;if((m=/choisis l'étage (\d+)/.exec(l))){if(mem.att!==l){mem.att=l;return}mem.att='';const P=o.PL[F.t].et[m[1]-1].b;p.teleport(o.FO.pt(F,P[0]+.1,P[1]+.1,P[2]));return}
 if(/choisis Surface/.test(l)){if(mem.att!==l){mem.att=l;return}mem.att='';p.teleport(o.FO.pt(F,-20,1.1,9));return}
 if(/Rentre dans ta base/.test(l)){if(w&&D(p.location,w)>8){va(p,o,w);return}const P=o.PL[F.t].et[6].b;p.teleport(o.FO.pt(F,P[0]+.1,P[1]+.1,P[2]));return}
 if(/Escalier : /.test(l)){const G=X.G,q=o.FO.local(G,p.location),k=(await im('etages')).etageDe(G,q.y);if(/remonte à la surface/.test(l)){if(++mem.esc%5===0){const j=k-1;if(j<0){const z=o.FO.pt(G,-20,1,16);p.teleport({x:z.x,y:G_(o,z.x,z.z),z:z.z})}else p.teleport(o.FO.pt(G,-12,o.PL[G.t].et[j].b[1]+.1,2))}mem.esc??=0;return}const c=Number(/étage (\d+)/.exec(l)[1])-1,j=k+Math.sign(c-k);mem.esc=(mem.esc??0)+1;if(mem.esc%5===0)p.teleport(o.FO.pt(G,-12,o.PL[G.t].et[Math.max(0,j)].b[1]+.1,2));return}
 if(/Force la porte/.test(l)){mem.por=(mem.por??0)+1;if(mem.por>6){mem.por=0;const G=X.G;p.teleport(o.FO.pt(G,-12,o.PL[G.t].et[0].b[1]+.1,2))}return}
 if(/Prends l'outil/.test(l)){GE.enMain(p,'arsenal:outil');return}
 if(/Répare|Clique sur la centrale/.test(l)){if(w)near(p,w);const i=/Clique/.test(l)?6:GE.urgence(F);if(i!==undefined)for(let k=0;k<4;k++)o.ET.avancer(F,i,9);return}
 if(/Sabote/.test(l)){if(tireSold(p,o,16))return;near(p,w);for(let k=0;k<3;k++)o.ET.saboter(p,X.G,p.location,()=>{},o.system.currentTick);return}
 if(/Arrête les intrus|L'Ombre est/.test(l)){if(!tue(p,o)&&w)near(p,w,3);return}
 if(/désamorce|bouge plus/i.test(l)){near(p,w??p.location,0);return}
 if(process.env.STA&&X.J.sta&&s%4===0)o.log('   sta',X.B.ecoule,X.J.sta.map(t=>t.k+' mun'+t.mun+' t'+t.t+' '+o.TR.ciblesDebout().filter(c=>c.g===t.k).map(c=>c.pv+'@'+c.x+','+c.y+','+c.z)).join(' | '));if(/cœur/.test(l)&&w){if(!(s%2&&tireSold(p,o,16)))near(p,w,1);return}if(/Leur bouclier|Regarde/.test(l))return;const q=/«\s*(.+?)\s*»/.exec(l)?.[1],A=act();let b=q&&A.find(a=>net(a[0]).startsWith(q)||net(a[0])===q);if(!b&&/bouclier/.test(l))b=A.find(a=>/bouclier/.test(a[0]));if(!b&&/Tire sur ses rampes|Attaque-le/i.test(l))b=A.find(a=>/Attaquer|Tirer/.test(a[0]));
 if(q&&!b&&!mem['q'+q]){mem['q'+q]=1;o.log('   !! bouton cité introuvable :',q,'parmi',A.map(a=>net(a[0])).join(' / '))}
 if(b){if(s%3===0)await b[3]();if(!/«/.test(l)||!w)return}
 if(/Prends l'antenne/.test(l)){GE.enMain(p,'arsenal:guidage');return}if(/Pose l'antenne|ciel ouvert/.test(l)){const x=Math.floor(p.location.x),z=Math.floor(p.location.z);p.regarde({x:x+3,y:p.location.y-1,z});p.utilise('arsenal:guidage');mem.ant??=0;if(s%8===0)o.log('      antenne',String(p.bar??p.hud??'').slice(0,90),JSON.stringify(p.location));if(/ciel/.test(l)||++mem.ant%12===0){const u=Math.random()*6.28,G=B.eq[1]&&o.BA.fort(B.eq[1]);const xx=Math.floor(G.x+Math.cos(u)*42),zz=Math.floor(G.z+Math.sin(u)*42);p.teleport({x:xx,y:G_(o,xx,zz),z:zz})}mem.ant??=0;return}
 if(/Tourne-toi/.test(l)){if(process.env.TRACE&&s%10===0)o.log('   pos',JSON.stringify(p.location),o.TR.ciblesDebout().map(t=>Math.round(D(t,p.location))+(t.vu?'v':'')+'/'+t.pv).join(' '),X.t);const T=o.TR.ciblesDebout().filter(t=>!t.vu).sort((a,b)=>D(a,p.location)-D(b,p.location));let best=0,ba=0;for(let k=0;k<16;k++){const a=k*.3927;p.regarde({x:p.location.x+Math.cos(a)*20,y:p.location.y+1.6,z:p.location.z+Math.sin(a)*20});const z=CA.maintenant(B,p).k;if(z>best){best=z;ba=a}}const u={x:p.location.x+Math.cos(ba)*20,z:p.location.z+Math.sin(ba)*20};if(!tireSold(p,o))va(p,o,u);return}
 if(/Détruis le brouilleur/.test(l)){if(tireSold(p,o))return;if(D(p.location,w)>5)va(p,o,w);else o.MM.explode(X.dim,{x:w.x,y:w.y+1,z:w.z},'c4',p);return}
 if(/Élimine leur commandant/.test(l)&&w){if(!tireSold(p,o,16))near(p,w,3);return}
 if(/Élimine|Défends/.test(l)){if(!tireSold(p,o)){const t=w??o.TR.debout().sort((a,b)=>D(a,p.location)-D(b,p.location))[0];if(t&&D(t,p.location)>14)va(p,o,t)}return}
 if(w&&!dedans&&!v.dedans){if(!tireSold(p,o,18))va(p,o,w)}else if(w)near(p,w,1);
}
const net=t=>String(t).replace(/§./g,'');
const near=(p,w,r=1.4)=>p.teleport({x:w.x+r*.7,y:w.y,z:w.z+r*.7});
const va=(p,o,w,v=4.6)=>{const d=D(p.location,w);if(d<1)return;const k=Math.min(1,v/d),x=p.location.x+(w.x-p.location.x)*k,z=p.location.z+(w.z-p.location.z)*k;const q=o.FO.local(FF,{x,y:0,z}),b=Math.abs(q.x)<28&&Math.abs(q.z)<22;p.teleport({x,y:b?Math.max(FF.y+1,G_(o,x,z)):G_(o,x,z),z})};
const tireSold=(p,o,r=34)=>{for(const s of o.TR.debout().sort((a,b)=>D(a,p.location)-D(b,p.location))){if(D(s,p.location)>r||(s.et!==undefined&&Math.abs(s.y-p.location.y)>4))continue;const e=[...o.S.ents.values()].find(e=>e.typeId==='arsenal:escorte'&&e.isValid&&D(e.location,s)<1.2);if(!e)continue;e.applyDamage(8,{cause:'entityAttack',damagingEntity:p});return true}return false};
const tue=(p,o)=>{for(const e of o.S.ents.values())if(e.typeId==='arsenal:escorte'&&e.isValid&&/Commando|Ombre|Garde|Raider|Shadow|Guard/.test(e.nameTag??'')&&D(e.location,p.location)<20&&Math.abs(e.location.y-p.location.y)<4){e.applyDamage(8,{cause:'entityAttack',damagingEntity:p});return true}return false};
