// Remplace "@minecraft/server-ui" : les menus sont décrits en JSON et affichés par le client Java.
import {system} from "@minecraft/server";
const T=(t)=>t===undefined||t===null?'':typeof t==='string'?t:t.rawtext?t.rawtext.map(T).join(''):t.text!==undefined?String(t.text):t.translate?H.traduit(t.translate):String(t);
export const FormCancelationReason={UserBusy:'UserBusy',UserClosed:'UserClosed'};
const montre=(p,f)=>new Promise((ok,non)=>{if(!p||!p.isValid){non(Error('joueur parti'));return}if(!H.menu(p.h,JSON.stringify(f),(r)=>ok(r===null?{canceled:true,cancelationReason:'UserClosed'}:r==='occupe'?{canceled:true,cancelationReason:'UserBusy'}:f.k==='modal'?{canceled:false,formValues:JSON.parse(r)}:{canceled:false,selection:Number(r)})))ok({canceled:true,cancelationReason:'UserBusy'})});
export class ActionFormData{constructor(){this.f={k:'action',t:'',x:'',e:[]}}title(t){this.f.t=T(t);return this}body(t){this.f.x=T(t);return this}button(t,i){this.f.e.push({t:'b',l:T(t),i:i??null});return this}divider(){this.f.e.push({t:'d'});return this}header(t){this.f.e.push({t:'h',l:T(t)});return this}label(t){this.f.e.push({t:'l',l:T(t)});return this}show(p){return montre(p,this.f)}}
export class ModalFormData{constructor(){this.f={k:'modal',t:'',e:[]}}title(t){this.f.t=T(t);return this}
 textField(l,h,o){this.f.e.push({t:'text',l:T(l),h:T(h),v:typeof o==='string'?o:T(o?.defaultValue??'')});return this}toggle(l,o){this.f.e.push({t:'tog',l:T(l),v:typeof o==='boolean'?o:!!o?.defaultValue});return this}
 slider(l,a,b,o={}){this.f.e.push({t:'sl',l:T(l),a,b,s:o.valueStep??1,v:o.defaultValue??a});return this}dropdown(l,i,o={}){this.f.e.push({t:'dd',l:T(l),i:i.map(T),v:o.defaultValueIndex??0});return this}
 header(l){this.f.e.push({t:'h',l:T(l)});return this}label(l){this.f.e.push({t:'l',l:T(l)});return this}divider(){this.f.e.push({t:'d'});return this}submitButton(t){this.f.s=T(t);return this}show(p){return montre(p,this.f)}}
export class MessageFormData{constructor(){this.f={k:'message',t:'',x:'',e:[]}}title(t){this.f.t=T(t);return this}body(t){this.f.x=T(t);return this}button1(t){this.f.e[0]={t:'b',l:T(t)};return this}button2(t){this.f.e[1]={t:'b',l:T(t)};return this}show(p){return montre(p,this.f)}}
export const uiManager={closeAllForms(p){H.fermeMenus(p.h)}};
