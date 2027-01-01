/* O jogo guardado no aparelho (sw.js): segunda abertura sem internet, versao nova entra inteira ou nao entra, jogos vizinhos intactos.
   Monta um site de mentira numa pasta temporaria (jogo de verdade + um jogo vizinho) com o mesmo tempo de guarda do GitHub Pages (10 min). Uso: ferramentas/vez.sh nav timeout 110 node testes/sw.mjs */
import http from 'http';import fs from 'fs';import os from 'os';import path from 'path';import {execFileSync} from 'child_process';import {fileURLToPath} from 'url';import {nav} from './desempenho-ajuda.mjs';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),S=fs.mkdtempSync(path.join(os.tmpdir(),'mz-sw-')),M=S+'/mare-zero';let bons=0,ruins=0;const T0=Date.now(),ok=(t,v,x='')=>{v?bons++:ruins++;console.log(v?'OK    ':'FALHOU',t,x)},no=(...a)=>execFileSync('node',a,{cwd:R,encoding:'utf8'}).trim();
process.on('exit',()=>fs.rmSync(S,{recursive:true,force:true}));
fs.mkdirSync(M);fs.mkdirSync(S+'/quiz');for(const f of ['index.html','ui.css','hud.css','app.webmanifest','icone.png','icone-180.png','capa.jpg','sw.js','fontes','lib','dados'])fs.cpSync(R+'/'+f,M+'/'+f,{recursive:true});no('ferramentas/monta.mjs',M+'/jogo.js');fs.writeFileSync(S+'/quiz/index.html','<title>vizinho</title>');
/* index.html ja tem o script de troca? senao poe aqui (o trecho esta em Relatorios/desempenho.md) */
let h=fs.readFileSync(M+'/index.html','utf8');const temTroca=h.includes('r.waiting');if(!temTroca)fs.writeFileSync(M+'/index.html',h.replace('<script type="module"',`<script>${'if("serviceWorker"in navigator)navigator.serviceWorker.getRegistration().then(function(r){if(!r||!r.waiting||!navigator.serviceWorker.controller)return;navigator.serviceWorker.addEventListener("controllerchange",function(){location.reload()},{once:true});r.waiting.postMessage("entra")})'}</script>\n<script type="module"`));
const publica=()=>no('ferramentas/lista-sw.mjs','--pasta',M);const v1=publica();console.log(v1);
/* servidor */
let ligado=true,pedidos=[],velho={};const TP={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/json',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',mp3:'audio/mpeg',wasm:'application/wasm',glb:'model/gltf-binary',ktx2:'image/ktx2'};
const srv=http.createServer((q,s)=>{if(!ligado)return q.socket.destroy();let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=S+u;pedidos.push(u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404,{'content-type':'text/html'});return s.end('nao tem')}const b=velho[u]||fs.readFileSync(f);s.writeHead(200,{'content-type':TP[f.split('.').pop()]||'application/octet-stream','cache-control':'max-age=600','content-length':b.length});s.end(b)});await new Promise(f=>srv.listen(0,f));const U=`http://localhost:${srv.address().port}/`;
const b=await nav(),cx=await b.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true}),erros=[];
const abre=async(x='')=>{const pg=await cx.newPage();pg.on('pageerror',e=>erros.push(e.message));await pg.addInitScript(()=>{window.MZ_SERVIDORES=[]});await pg.goto(U+'mare-zero/?sw&q=economico'+x).catch(e=>erros.push(e.message));const foi=await pg.waitForSelector('html[data-pronto]',{timeout:60000}).then(()=>true).catch(()=>false);return {pg,foi}};
const caches_=pg=>pg.evaluate(async()=>{const o={};for(const n of await caches.keys())o[n]=(await (await caches.open(n)).keys()).map(r=>r.url);return o}),marcas=()=>{const m=fs.readFileSync(M+'/sw.js','utf8').match(/LISTA = (\{.*?\});\/\*FIM/)[1];return new Set(Object.values(JSON.parse(m)))};
/* vizinho com cache proprio */
const viz=await cx.newPage();await viz.goto(U+'quiz/');await viz.evaluate(async()=>{const c=await caches.open('quiz-v3');await c.put('/quiz/dados.json',new Response('{"a":1}'))});await viz.close();
let {pg,foi}=await abre();ok('primeira abertura, da rede',foi);
const ativo=await pg.evaluate(async()=>{for(let i=0;i<300;i++){const r=await navigator.serviceWorker.getRegistration();if(r?.active)return {e:r.scope,c:!!navigator.serviceWorker.controller};await new Promise(f=>setTimeout(f,100))}return null});ok('guardou tudo e ligou',!!ativo,ativo?.e?.replace(U,'/')||'');
let g=await caches_(pg);ok('um arquivo guardado por conteudo da lista',g['marezero-arquivos']?.length===marcas().size,`${g['marezero-arquivos']?.length} de ${marcas().size}`);
const dobro=pedidos.length;await pg.close();
/* sem internet */
ligado=false;pedidos=[];await cx.setOffline(true);const t=Date.now();({pg,foi}=await abre('&solo'));ok('segunda abertura sem internet',foi,`${Date.now()-t} ms`);
if(foi){await pg.waitForTimeout(2500);const e=await pg.evaluate(()=>({f:MZ.J.fase,b:!!MZ.Mundo.blocos,n:MZ.J.atores.size,m:MZ.J.render.info.memory.textures}));ok('partida sozinho sem internet, com o mapa de verdade',e.f==='jogo'&&!e.b&&e.n>1,JSON.stringify(e))}ok('nenhum pedido chegou ao servidor',pedidos.length===0,pedidos.join());await pg.close();
/* publicacao pela metade: o servidor ja tem o sw.js novo, mas ainda entrega um arquivo velho */
ligado=true;await cx.setOffline(false);const css=fs.readFileSync(M+'/ui.css');velho['/mare-zero/ui.css']=css;fs.writeFileSync(M+'/ui.css',css+'\n:root{--versao-nova:2}');fs.writeFileSync(M+'/dados/mapa/mapa.json',fs.readFileSync(M+'/dados/mapa/mapa.json')+' ');publica();pedidos=[];
({pg,foi}=await abre());const estado=p=>p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {esp:!!r.waiting,inst:!!r.installing,css:getComputedStyle(document.documentElement).getPropertyValue('--versao-nova')}});
await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update().catch(()=>{});for(let i=0;i<100&&r.installing;i++)await new Promise(f=>setTimeout(f,100))});let e=await estado(pg);ok('publicacao pela metade nao entra',!e.esp&&!e.css);await pg.close();
/* publicacao completa */
velho={};pedidos=[];({pg,foi}=await abre());await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update().catch(()=>{});for(let i=0;i<100&&!r.waiting;i++)await new Promise(f=>setTimeout(f,100))});e=await estado(pg);ok('versao nova baixada, esperando; a aberta continua na velha',foi&&e.esp&&!e.css);
ok('so baixou o que mudou',new Set(pedidos.filter(p=>!p.endsWith('sw.js'))).size<=2,[...new Set(pedidos)].join(' '));
const dois=await cx.newPage();await dois.goto(U+'mare-zero/app.webmanifest');await dois.close();await pg.close();
({pg,foi}=await abre());await pg.waitForTimeout(1500);await pg.waitForSelector('html[data-pronto]',{timeout:60000}).catch(()=>{});e=await estado(pg);ok('abriu de novo: versao nova inteira no lugar',e.css.trim()==='2'&&!e.esp,JSON.stringify(e));
g=await caches_(pg);const ms=marcas();ok('marcas velhas apagadas',g['marezero-arquivos'].length===ms.size&&g['marezero-arquivos'].every(u=>ms.has(u.split('/').pop())),g['marezero-arquivos'].length+'');
ok('cache do jogo vizinho intacto',g['quiz-v3']?.length===1,Object.keys(g).join());
const r404=await pg.evaluate(async()=>{const r=await fetch('dados/nao-existe.glb');return r.status});g=await caches_(pg);ok('erro 404 nao fica guardado',r404===404&&g['marezero-arquivos'].length===ms.size);
ok('sem erro na pagina',!erros.length,erros.join(' | '));if(!temTroca)console.log('AVISO: index.html ainda sem o script de troca (o teste colocou por conta propria)');
await b.close();srv.close();console.log(`sw: ${bons} certos, ${ruins} errados, ${((Date.now()-T0)/1000).toFixed(1)} s`);process.exit(ruins?1:0);
