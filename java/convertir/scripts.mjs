// node scripts.mjs <dossier de sortie> <main.js> <dossier des modules @minecraft> : convertit chaque module en fonction ES5 pour Rhino
import fs from 'fs';import path from 'path';import * as esb from 'esbuild';import * as babel from '@babel/core';
// for (P of E) : boucle indexée sur un tableau (Map, Set et autres sont d'abord recopiés)
const forOf=({types:t})=>({visitor:{ForOfStatement(p){if(p.node.await)return;const a=p.scope.generateUidIdentifier('a'),i=p.scope.generateUidIdentifier('i');const v=t.memberExpression(t.cloneNode(a),t.cloneNode(i),true),L=p.node.left;
 const h=t.isVariableDeclaration(L)?t.variableDeclaration(L.kind,[t.variableDeclarator(L.declarations[0].id,v)]):t.expressionStatement(t.assignmentExpression('=',L,v));
 const lab=p.parentPath.isLabeledStatement();const b=t.isBlockStatement(p.node.body)?p.node.body:t.blockStatement([p.node.body]);b.body.unshift(h);
 p.replaceWith(t.forStatement(t.variableDeclaration('let',[t.variableDeclarator(t.cloneNode(a),t.callExpression(t.identifier('__A'),[p.node.right])),t.variableDeclarator(t.cloneNode(i),t.numericLiteral(0))]),t.binaryExpression('<',t.cloneNode(i),t.memberExpression(t.cloneNode(a),t.identifier('length'))),t.updateExpression('++',t.cloneNode(i)),b))}}});
const[out,entry,stub]=process.argv.slice(2);
const mods=new Map(),cle=f=>path.basename(f);
const res=(from,s)=>s==='fs'?'fs':s==='@minecraft/server'?path.join(stub,'server.js'):s==='@minecraft/server-ui'?path.join(stub,'server-ui.js'):path.resolve(path.dirname(from),s);
const todo=[path.resolve(entry)];let n=0;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});let tot=0;
while(todo.length){const f=todo.pop();if(mods.has(f)||f==='fs')continue;mods.set(f,1);
 let src=fs.readFileSync(f,'utf8').replace(/await\s+import\(/g,'require(');
 const deps=[];
 let c=esb.transformSync(src,{format:'cjs',target:'es2022',charset:'utf8',loader:'js'}).code;
 c=c.replace(/require\(["'`]([^"'`]+)["'`]\)/g,(m,s)=>{const r=res(f,s);deps.push(r);return`require(${JSON.stringify(cle(r))})`});
 c=babel.transformSync(c,{configFile:false,babelrc:false,compact:false,sourceType:'script',plugins:[forOf],generatorOpts:{jsescOption:{minimal:true}}}).code;
 c=babel.transformSync(c,{configFile:false,babelrc:false,compact:false,sourceType:'script',generatorOpts:{jsescOption:{minimal:true}},presets:[['@babel/preset-env',{targets:{ie:'11'},modules:false}]],assumptions:{iterableIsArray:false,noDocumentAll:true,noClassCalls:true,setPublicClassFields:true,privateFieldsAsProperties:true,constantSuper:true,superIsCallableConstructor:true,ignoreFunctionLength:true,ignoreToPrimitiveHint:true,mutableTemplateObject:true,noNewArrows:true,objectRestNoSymbols:true,pureGetters:true,setSpreadProperties:true,skipForOfIteratorClosing:false}}).code;
const o=`__M[${JSON.stringify(cle(f))}]=function(module,exports,require){${c}\n};\n`;tot+=o.length;fs.writeFileSync(path.join(out,String(n+1).padStart(3,'0')+'_'+path.basename(f).replace(/\.m?js$/,'')+'.js'),o);n++;todo.push(...deps);
}
fs.writeFileSync(path.join(out,'000_.js'),'var __M={};\n');fs.writeFileSync(path.join(out,'zzz.js'),`var __C={};function __req(k){var m=__C[k];if(m)return m.exports||m;m=__C[k]={exports:{}};__M[k](m,m.exports,__req);return m.exports}\n__req(${JSON.stringify(cle(path.resolve(entry)))});\n`);
console.log(n,'modules',(tot/1e6).toFixed(2),'Mo');
