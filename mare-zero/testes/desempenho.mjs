/* Regulador de nitidez e de limite de quadros com celulares de mentira (sem navegador, ~2 s). O tempo de quadro e calculado, nao medido: prova a regra, nao prova fps de aparelho nenhum.
   Modelo: placa = base x nitidez^2, processador fixo, e o quadro so aparece no proximo sinal da tela. Uso: node testes/desempenho.mjs */
import {Regula,tetoDe,arrumaHz} from '../src/desempenho-regula.js';
let bons=0,ruins=0;const ok=(t,v,x='')=>{v?bons++:ruins++;console.log(v?'OK    ':'FALHOU',t,x)};
let s=7;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* min = minutos; gpu(t) = ms da placa na nitidez 1; cpu(t) = ms do processador; rodada de 100 s com 20 s de pausa; briga em 40% do tempo de jogo */
function roda({min=20,gpu,cpu=()=>4,hz=60,topo=1,piso=.75,alvo=60,hzDito=hz}){const R=new Regula();R.hz=hzDito;R.novo(topo,piso,alvo);let t=0,trocas=[],fora=0,quad=0,lentos=0,tiro=0;const v=1000/hz;
  while(t<min*60){const fase=t%120,pausa=fase<20,briga=!pausa&&fase%25<10;const trab=Math.max(cpu(t),gpu(t)*R.esc*R.esc)*(.94+rnd()*.12)+(rnd()<.01?5:0),lim=1000/R.teto-2;let ms=Math.max(1,Math.ceil(trab/v-.02))*v;while(ms<lim)ms+=v;t+=ms/1000;quad++;if(t>60&&ms>1000/Math.min(alvo,hz)*1.3)lentos++;const a=R.esc,m=R.quadro(ms+(rnd()-.5)*.6,t,!briga,pausa);if(m){trocas.push({t,m,de:a,para:R.esc,briga});if(briga)tiro++}if(R.esc<piso-1e-6||R.esc>topo+1e-6)fora++}
  let voltas=0,d=0;for(const x of trocas){const n=Math.sign(x.para-x.de);if(n&&d&&n!==d)voltas++;if(n)d=n}return {R,trocas,fora,voltas,lentos:lentos/quad,tiro}}
const conta=r=>`nitidez ${r.R.esc.toFixed(2)}, limite ${r.R.teto.toFixed(0)}, ${r.trocas.length} trocas, ${r.voltas} idas e voltas, ${(r.lentos*100).toFixed(1)}% de quadros lentos`;
let r=roda({gpu:()=>9});ok('celular com folga: nao mexe em nada em 20 min',r.trocas.length===0&&r.R.esc===1,conta(r));
r=roda({gpu:()=>22});ok('placa fraca: desce ate caber e fica',r.R.teto===60&&r.R.esc<=.87&&r.R.esc>=.75&&!r.fora&&r.lentos<.12,conta(r));
r=roda({min:40,gpu:()=>19.2});ok('no limite: nao fica oscilando (40 min)',r.voltas<=8&&r.trocas.length<=12,conta(r));
r=roda({gpu:()=>50,piso:.75});ok('muito fraca: para no piso e usa 30 quadros',!r.fora&&Math.abs(r.R.teto-30)<1,conta(r));
r=roda({gpu:()=>8,cpu:()=>24});ok('processador e o gargalo: devolve a nitidez e usa limite menor',r.R.esc===1&&Math.abs(r.R.teto-30)<1,conta(r));
r=roda({gpu:()=>8,hz:30,hzDito:60});ok('iPhone em economia de bateria (tela a 30): devolve a nitidez',r.R.esc===1&&r.R.teto<=31,conta(r));
r=roda({min:30,gpu:t=>t<480?15:21});ok('esquentou aos 8 min: desce um pouco e fica estavel',r.R.esc<1&&r.R.teto===60&&r.voltas<=8&&r.trocas[0]?.t>480,conta(r));
r=roda({min:30,gpu:t=>t>300&&t<600?24:13});ok('calor passou: a nitidez volta sozinha',r.R.esc===1,conta(r));
r=roda({gpu:()=>7,hz:120,alvo:120,topo:.8,piso:.7});ok('Competitivo em tela de 120',r.R.teto===120&&r.trocas.length===0,conta(r));
r=roda({gpu:()=>9,hz:90,alvo:60});ok('tela de 90: usa 90, nao 45',r.R.teto===90&&r.lentos<.02,conta(r));
r=roda({gpu:()=>20});ok('no tiroteio a troca espera um momento calmo',r.tiro<=1,r.tiro+' trocas no meio de briga');
{const R=new Regula();R.novo(1,.7,60);let m='';for(let i=0;i<400;i++)m+=R.quadro(16.7,i/60,true,false);for(let k=0;k<30;k++)m+=R.quadro(9000,10+k*9,true,false);ok('aba escondida nao conta',m===''&&R.esc===1)}
{const t=[[60,60,60],[90,60,90],[120,60,60],[144,60,72],[120,30,30],[90,30,30],[60,30,30],[120,120,120],[60,120,60],[90,120,90]];ok('limite sempre divide a taxa da tela',t.every(([h,a,e])=>Math.abs(tetoDe(h,a)-e)<.01),t.map(([h,a])=>h+'/'+a+'='+tetoDe(h,a)).join(' '));ok('taxa da tela arredondada',arrumaHz(16.6)===60&&arrumaHz(8.4)===120&&arrumaHz(11.2)===90&&arrumaHz(33.2)===30)}
{const R=new Regula();R.novo(1,.7,60);const a=[];globalThis.gc?.();const m0=process.memoryUsage().heapUsed;for(let i=0;i<36000;i++)R.quadro(16.7,i/60,true,false);const kb=(process.memoryUsage().heapUsed-m0)/1024;ok('nao enche a memoria (10 min de quadros)',kb<400,kb.toFixed(0)+' KB')}
console.log(`desempenho: ${bons} certos, ${ruins} errados`);process.exit(ruins?1:0);
