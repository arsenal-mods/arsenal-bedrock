// Compléments pour Rhino : ce que les scripts du mod attendent d'un moteur récent.
var globalThis=this;
var console={log:function(){H.log(Array.prototype.map.call(arguments,String).join(' '))}};console.warn=console.error=console.info=console.log;
var performance={now:function(){return H.now()}};
(function(){function def(o,k,f){if(!o[k])Object.defineProperty(o,k,{value:f,writable:true,configurable:true,enumerable:false})}
 function at(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]}
 def(Array.prototype,'at',at);def(String.prototype,'at',at);
 def(Array.prototype,'flat',function(d){d=d===undefined?1:d;var r=[];for(var i=0;i<this.length;i++)if(i in this){var v=this[i];if(Array.isArray(v)&&d>0)r.push.apply(r,v.flat(d-1));else r.push(v)}return r});
 def(Array.prototype,'flatMap',function(f,t){return this.map(f,t).flat()});
 def(Array.prototype,'findLast',function(f){for(var i=this.length-1;i>=0;i--)if(f(this[i],i,this))return this[i]});def(Array.prototype,'findLastIndex',function(f){for(var i=this.length-1;i>=0;i--)if(f(this[i],i,this))return i;return -1});
 def(Object,'fromEntries',function(it){var r={};__A(it).forEach(function(e){r[e[0]]=e[1]});return r});
 def(String.prototype,'replaceAll',function(a,b){return a instanceof RegExp?this.replace(a,b):typeof b==='function'?this.split(a).join('\u0000').replace(/\u0000/g,function(){return b(a)}):this.split(a).join(b)});
 def(String.prototype,'matchAll',function(re){var s=String(this),r=[],m,q=new RegExp(re.source,re.flags||'g');while((m=q.exec(s))){r.push(m);if(m[0]==='')q.lastIndex++}return r[Symbol.iterator]()});
 def(Object,'hasOwn',function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
})();
function __A(x){if(Array.isArray(x))return x;if(typeof x==='string')return Array.from(x);if(x==null)throw new TypeError(x+' is not iterable');var r=[],i=x[Symbol.iterator](),s;while(!(s=i.next()).done)r.push(s.value);return r}
