/* Roda as regras do jogo direto no Node (sem navegador): junta src/ com o esbuild, finge localStorage/tela e devolve os modulos.
   Uso: const M = await regras(); M.J, M.E, M.Mundo, M.atores, M.combate, M.config, M.Partida. FONTE=pasta usa outra copia de src/ (comparar antes e depois). */
import {build} from 'esbuild';import path from 'path';import fs from 'fs';import os from 'os';import {fileURLToPath,pathToFileURL} from 'url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function regras({fonte=process.env.FONTE||R+'/src'}={}){
  const g=globalThis,d={style:{setProperty(){}},classList:{add(){},toggle(){},remove(){}},addEventListener(){},append(){},querySelector:()=>null,querySelectorAll:()=>[]};
  g.localStorage??={getItem:()=>null,setItem(){}};g.matchMedia??=()=>({matches:false,addEventListener(){}});g.location??={search:'?blocos'};g.window??=g;g.self??=g;g.document??={...d,documentElement:d,createElement:()=>({...d}),createElementNS:()=>({...d})};
  const p=['base','config','atores','combate','partida','mundo'].map(m=>m==='base'||m==='mundo'||m==='partida'?`export * from ${JSON.stringify(fonte+'/'+m+'.js')};`:`export * as ${m} from ${JSON.stringify(fonte+'/'+m+'.js')};`).join('')+`export * as THREE from 'three';`;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mz-')),s=path.join(dir,'regras.mjs');
  await build({stdin:{contents:p,resolveDir:R,loader:'js'},bundle:true,format:'esm',platform:'node',outfile:s,nodePaths:[R+'/node_modules'],loader:{'.json':'json','.glsl':'text'},logLevel:'error'});
  delete g.__THREE__;const cw=console.warn;console.warn=(...x)=>/Multiple instances/.test(x[0])||cw(...x);const M=await import(pathToFileURL(s).href);console.warn=cw;fs.rmSync(dir,{recursive:true,force:true});return M}
/* mundo de caixas: [material, cx,cy,cz, lx,ly,lz, giroX] */
export function mundoDe(M,caixas){const T=M.THREE,g=new T.Group();for(const [m,x,y,z,a,b,c,rx] of caixas){const o=new T.Mesh(new T.BoxGeometry(a,b,c));o.position.set(x,y,z);if(rx)o.rotation.x=rx;o.name=m;g.add(o)}M.Mundo.montaColisao(g);M.Mundo.dados={spawns:[[[0,0,0,0]],[[0,0,-10,0]]]};M.Mundo.cel=[]}
let ruins=0,bons=0;
export const ok=(t,v,x='')=>{v?bons++:ruins++;if(!v||process.env.VER)console.log(v?'OK    ':'FALHOU',t,x)};
export const perto=(t,v,e,tol=1e-3)=>ok(t,Math.abs(v-e)<=tol,`deu ${v}, esperado ${e} ±${tol}`);
export const fim=(nome)=>{console.log(`${nome}: ${bons} certos, ${ruins} errados`);process.exitCode=ruins?1:0};
