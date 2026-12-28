import fs from 'fs';import {system,S} from '@minecraft/server';
export const seen=[];const RP=S.OUT+'/Arsenal_RP/';
const icon=i=>{if(i&&!i.startsWith('textures/ui/')&&!fs.existsSync(RP+i+'.png'))S.bad('icône absente '+i)};
const serve=(p,form)=>new Promise(async ok=>{ // réponse au joueur : p.script = liste de textes (bouton contenant ce texte), fonction, ou tableau de valeurs
  if(!p?.isValid){ok({canceled:true,cancelationReason:'UserClosed'});return}
  if(p.menuOuvert){ok({canceled:true,cancelationReason:'UserBusy'});return}
  p.menuOuvert=true;seen.push({p:p.name,...form});p.vus.push(form);await new Promise(r=>system.later(r,p.lent??3));p.menuOuvert=false;let w=p.script.shift();if(typeof w==='function')w=w(form);
  if(w===undefined||w===null){ok({canceled:true,cancelationReason:'UserClosed'});return}
  if(form.k==='action'){const i=typeof w==='number'?w:form.b.findIndex(b=>b.replace(/§./g,'').includes(w));if(i<0||i>=form.b.length){S.bad('bouton introuvable « '+w+' » dans '+form.t+' : '+form.b.map(b=>b.replace(/§./g,'').split('\n')[0]).join(' / '));ok({canceled:true});return}ok({canceled:false,selection:i})}
  else{const v=form.f.map((x,i)=>x.t==='h'?undefined:(w&&typeof w==='object'&&x.l.replace(/§./g,'') in w)?w[x.l.replace(/§./g,'')]:x.v);ok({canceled:false,formValues:v})}});
const txt=(t,w)=>{if(typeof t!=='string'&&typeof t!=='object')S.bad('texte de menu invalide '+w+' '+t);if(/undefined|NaN|\[object/.test(String(typeof t==='string'?t:JSON.stringify(t))))S.bad('texte douteux '+w+' : '+t);return typeof t==='object'?(t.rawtext??[t]).map(q=>q.text??'{'+q.translate+'}').join(''):t};
export class ActionFormData{constructor(){this.k='action';this.b=[];this.ic=[]}title(t){this.t=txt(t,'titre');return this}body(t){this.x=txt(t,'corps');return this}button(t,i){icon(i);this.b.push(txt(t,'bouton'));this.ic.push(i);return this}divider(){return this}header(t){txt(t);return this}label(t){txt(t);return this}show(p){if(!this.b.length)S.bad('menu sans bouton '+this.t);return serve(p,this)}}
export class ModalFormData{constructor(){this.k='modal';this.f=[]}title(t){this.t=txt(t,'titre');return this}add(t,l,v){this.f.push({t,l:txt(l,'champ'),v});return this}
 textField(l,h,o){return this.add('text',l,o?.defaultValue??'')}toggle(l,o){return this.add('tog',l,o?.defaultValue??false)}
 slider(l,a,b,o={}){const d=o.defaultValue??a;if(!(a<b)||d<a||d>b)S.bad(`curseur ${l} ${a}..${b} défaut ${d}`);this.add('sl',l,d);Object.assign(this.f.at(-1),{a,b,st:o.valueStep??1});return this}
 dropdown(l,i,o={}){const d=o.defaultValueIndex??0;if(!i.length||d<0||d>=i.length||!Number.isInteger(d))S.bad(`liste ${l} défaut ${d}/${i.length}`);i.forEach(x=>txt(x));this.add('dd',l,d);this.f.at(-1).n=i.length;return this}
 header(l){return this.add('h',l)}label(l){return this.add('h',l)}divider(){return this.add('h','')}submitButton(){return this}show(p){return serve(p,this)}}
export class MessageFormData{constructor(){this.k='action';this.b=[]}title(t){this.t=t;return this}body(t){return this}button1(t){this.b[0]=t;return this}button2(t){this.b[1]=t;return this}show(p){return serve(p,this)}}
