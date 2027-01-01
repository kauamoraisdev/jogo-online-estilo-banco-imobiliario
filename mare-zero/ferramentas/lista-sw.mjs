/* Escreve em sw.js a lista dos arquivos do jogo com a marca do conteudo de cada um. Rode DEPOIS de montar jogo.js e antes de publicar.
   node ferramentas/lista-sw.mjs            escreve
   node ferramentas/lista-sw.mjs --confere  so confere (sai com erro se a lista estiver velha)
   node ferramentas/lista-sw.mjs --pasta X  trabalha em outra copia do jogo
   O que entra: o que o jogo baixa. Fontes de codigo, blender, testes e relatorios ficam de fora. */
import fs from 'fs';import path from 'path';import crypto from 'crypto';import {fileURLToPath} from 'url';
const a=process.argv,R=a.includes('--pasta')?path.resolve(a[a.indexOf('--pasta')+1]):path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
export const SOLTOS=['index.html','jogo.js','ui.css','hud.css','app.webmanifest','icone.png','icone-180.png','capa.jpg'],PASTAS=['fontes','lib','dados'],FORA=new Set(['dados/armas/poses.json']),EXT=/\.(woff2|js|wasm|json|glb|ktx2|mp3|bin)$/; // poses.json ja vai dentro de jogo.js
export function lista(raiz=R){const l=[...SOLTOS.filter(f=>fs.existsSync(raiz+'/'+f))],anda=d=>{for(const e of fs.readdirSync(raiz+'/'+d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())anda(f);else if(EXT.test(f)&&!FORA.has(f))l.push(f)}};for(const p of PASTAS)if(fs.existsSync(raiz+'/'+p))anda(p);l.sort();let bytes=0;const o={};for(const f of l){const b=fs.readFileSync(raiz+'/'+f);bytes+=b.length;o[f]=crypto.createHash('sha256').update(b).digest('hex').slice(0,16)}return {o,bytes,versao:crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,10)}}
const MARCA=/\/\*LISTA\*\/[\s\S]*?\/\*FIM\*\//;
if(process.argv[1]===fileURLToPath(import.meta.url)){const s=fs.readFileSync(R+'/sw.js','utf8'),{o,bytes,versao}=lista();if(!MARCA.test(s))throw new Error('sw.js sem a marca da lista');const novo=s.replace(MARCA,()=>`/*LISTA*/const VERSAO = '${versao}', LISTA = ${JSON.stringify(o)};/*FIM*/`),igual=novo===s;
  if(a.includes('--confere')){console.log(igual?'lista em dia':'LISTA VELHA: rode node ferramentas/lista-sw.mjs',versao);process.exit(igual?0:1)}
  fs.writeFileSync(R+'/sw.js',novo);console.log(`sw.js: versao ${versao}, ${Object.keys(o).length} arquivos, ${(bytes/1048576).toFixed(1)} MB${igual?' (sem mudanca)':''}`)}
