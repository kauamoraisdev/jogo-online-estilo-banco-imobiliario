/* Roda o jogo de verdade no Node, sem navegador e sem desenho, no mapa Terminal Bruma (dados/mapa/colisao.glb + mapa.json).
   const M = await jogo(); M.J M.E M.Mundo M.Partida M.Bots M.Treino M.Eco M.atores M.combate M.config M.C(comandos do jogador) M.simula(passos) M.semente(n)
   tBots/nBots = ms de relogio por passoBots; com M.mede, cBots = ms de processador (nao muda quando a maquina esta cheia de outros testes).
   semente(n) troca Math.random por um sorteio com semente: a mesma partida pode ser repetida igual. FONTE=pasta usa outra copia de src/. */
import {build} from 'esbuild';import path from 'path';import fs from 'fs';import os from 'os';import {fileURLToPath,pathToFileURL} from 'url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function jogo({fonte=process.env.FONTE||R+'/src',mapa=true,sob=''}={}){
  const g=globalThis,ouv=()=>{},el=()=>({style:{setProperty(){}},classList:{add(){},toggle(){},remove(){},contains:()=>false},addEventListener:ouv,removeEventListener:ouv,append(){},prepend(){},remove(){},replaceChildren(){},setAttribute(){},getBoundingClientRect:()=>({left:0,top:0,width:640,height:320}),querySelector:()=>el(),querySelectorAll:()=>[],children:[],dataset:{},getContext:()=>null});
  const guardado=new Map();g.localStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};g.matchMedia??=()=>({matches:false,addEventListener(){}});g.location??={search:mapa?'':'?blocos'};g.window??=g;g.self??=g;g.addEventListener??=ouv;g.innerWidth??=640;g.innerHeight??=320;g.requestAnimationFrame??=()=>0;g.screen??={orientation:{addEventListener:ouv}};
  const de=el();g.document??={...el(),documentElement:de,body:el(),hidden:false,createElement:()=>el(),createElementNS:()=>el(),getElementById:()=>el()};
  const src=m=>JSON.stringify(fonte+'/'+m+'.js'),p=['base','mundo','partida','treino','eco'].map(m=>`export * from ${src(m)};`).join('')+['config','atores','combate'].map(m=>`export * as ${m} from ${src(m)};`).join('')+`export * as Bots from ${src('bots')};export { passoJogador, olhar } from ${src('jogador')};export { C, lePassos } from ${src('entrada')};export * as THREE from 'three';export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';export { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';`+sob;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mz-')),s=path.join(dir,'jogo.mjs');
  await build({stdin:{contents:p,resolveDir:R,loader:'js'},bundle:true,format:'esm',platform:'node',outfile:s,nodePaths:[R+'/node_modules'],loader:{'.json':'json','.glsl':'text'},logLevel:'error',sourcemap:process.env.PROF?'inline':false});
  delete g.__THREE__;const cw=console.warn;console.warn=(...x)=>/Multiple instances/.test(x[0])||cw(...x);const M={...await import(pathToFileURL(s).href)};console.warn=cw;if(!process.env.PROF)fs.rmSync(dir,{recursive:true,force:true});
  const {J,Mundo,Partida,Bots,combate}=M;let par=0;
  if(mapa){await M.MeshoptDecoder.ready;const b=fs.readFileSync(R+'/dados/mapa/colisao.glb'),gl=await new M.GLTFLoader().setMeshoptDecoder(M.MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');Mundo.dados=JSON.parse(fs.readFileSync(R+'/dados/mapa/mapa.json'));Mundo.montaColisao(gl.scene);const t=performance.now();Mundo.montaNav();M.tNav=performance.now()-t;Mundo.pronto=true}
  J.dono=true;J.fase='jogo';J.camera=new M.THREE.PerspectiveCamera(74,2);J.camera.rotation.order='YXZ';M.tBots=0;M.cBots=0;M.nBots=0;M.picos=[];
  /* igual ao simula() de main.js (desenho e tela ficam de fora) */
  M.passo=()=>{J.t+=M.config.PASSO;J.n=(J.n||0)+1;for(const a of J.atores.values())a.ant0.copy(a.pos);if(J.eu)J.eu.quer=!!M.C.interage&&J.eu.vivo;M.passoJogador(M.config.PASSO);if((par^=1)){const u=M.mede&&process.cpuUsage(),t=performance.now();Bots.passoBots(M.config.PASSO*2);const d=performance.now()-t;M.tBots+=d;if(u){const c=process.cpuUsage(u);M.cBots+=(c.user+c.system)/1e3}M.nBots++;if(M.mede)M.picos.push(d);combate.passoCombate(M.config.PASSO*2)}Partida.passo(M.config.PASSO)};
  M.simula=(n,cada)=>{for(let i=0;i<n;i++){M.passo();cada?.(i)}};
  /* zera relogio e sorteio: a proxima partida sai sempre igual para a mesma semente */
  M.semente=n=>{let s=n|0;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};J.t=100;J.n=0;par=0};
  M.inicia=(o,eu)=>{Partida.comeca(o,eu?[{id:'eu',nome:'Eu',eu:true,kit:['serra4','cais9','faca'],...eu}]:[])};
  return M}
let ruins=0,bons=0;const T0=Date.now();
export const ok=(t,v,x='')=>{v?bons++:ruins++;console.log(v?'OK    ':'FALHOU',t,x)};
export const fim=nome=>{console.log(`${nome}: ${bons} certos, ${ruins} errados, ${((Date.now()-T0)/1000).toFixed(1)} s`);process.exit(ruins?1:0)};
export const med=l=>l.length?[...l].sort((a,b)=>a-b)[l.length>>1]:NaN;
