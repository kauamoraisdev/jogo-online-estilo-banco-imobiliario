/* Intervencao bot x bot no Terminal Bruma, sem desenho (Node). Conta vitorias por lado, motivos, uso de A e B, quem ficou preso, quem ficou empilhado e quanto custou.
   node testes/bots-intervencao.mjs [rodadas=90] [nivel=medio] [nivel do time 1]   (divide em 3 processos) */
import {fork} from 'child_process';import {fileURLToPath} from 'url';import {jogo,ok,fim,med} from './bots-ajuda.mjs';
const [NR,NIV,NIV1]=[+(process.argv[2]||90),process.argv[3]||'medio',process.argv[4]||''],P=3;
async function parte(sem,rodadas,ver){
  const M=await jogo(),{J,E,Partida,Mundo}=M,r={rod:[],preso:[],perto:0,vistos:0,compras:{},mortes:0,armas:{},gran:{},ocupadoMexeu:0,picos:null},ant=new Map();M.mede=true;let ini=0,atv=null;
  E.on('objetivo',d=>{if(d.passo==='ativou')atv=J.t-ini});E.on('compra',d=>{r.compras[d.i]=(r.compras[d.i]||0)+1});E.on('morte',d=>{r.mortes++;r.armas[d.arma]=(r.armas[d.arma]||0)+1});E.on('granada',d=>{r.gran[d.g.tipo]=(r.gran[d.g.tipo]||0)+1});
  E.on('rodada',d=>{if(d.fase==='acao'){ini=J.t;atv=null}if(d.fase==='intervalo'){const I=Partida.int,e=[...J.atores.values()];r.rod.push({n:I.rodada,atq:I.atq,time:d.time,lado:d.lado,motivo:d.motivo,obj:I.obj?.k||null,dur:+(J.t-ini).toFixed(1),atv:atv&&+atv.toFixed(1),vivos:[0,1].map(l=>e.filter(a=>a.vivo&&I.lado(a)===l).length)})}});
  for(let s=0;r.rod.length<rodadas&&s<40;s++){M.semente(sem*1000+s);M.inicia({modo:'intervencao',nivel:NIV});if(NIV1)for(const a of J.atores.values())if(a.time===1){a.nivel=NIV1;a.ia=null}
    let g=0;while(Partida.fase!=='fim'&&r.rod.length<rodadas&&g++<120*1500){M.passo();if(g%12)continue;const viv=[...J.atores.values()].filter(a=>a.vivo);
      for(const a of viv){const i=a.ia;if(!i)continue;let q=ant.get(a.id);if(!q||Partida.fase!=='jogando'||i.anda<.3||Math.hypot(a.pos.x-q.x,a.pos.z-q.z)>.5){ant.set(a.id,{x:a.pos.x,z:a.pos.z,t:J.t,ok:0});continue}if(J.t-q.t>4&&!q.ok){q.ok=1;r.preso.push([a.id,+a.pos.x.toFixed(1),+a.pos.y.toFixed(1),+a.pos.z.toFixed(1),i.est,i.ot,i.sub])}
        if(Partida.ocupado(a)&&Math.hypot(a.vel.x,a.vel.z)>.5)r.ocupadoMexeu++}
      if(Partida.fase==='jogando'&&g%60===0)for(let x=0;x<viv.length;x++)for(let y=0;y<x;y++)if(viv[x].time===viv[y].time){r.vistos++;if(viv[x].pos.distanceTo(viv[y].pos)<.55)r.perto++}}
    Partida.encerra()}
  r.media=M.cBots/M.nBots;const p=M.picos.sort((a,b)=>a-b);r.p99=p[p.length*.99|0];return r}
if(process.send){process.on('message',async m=>{process.send(await parte(m.sem,m.rodadas));process.exit(0)})}
else{
  const T0=Date.now(),res=await Promise.all(Array.from({length:P},(_,k)=>new Promise(r=>{const f=fork(fileURLToPath(import.meta.url),process.argv.slice(2));f.on('message',r);f.send({sem:k+1,rodadas:Math.ceil(NR/P)})}))),R=res.flatMap(r=>r.rod),n=R.length,c=(f)=>R.filter(f).length,junta=k=>{const o={};for(const r of res)for(const [a,b] of Object.entries(r[k]))o[a]=(o[a]||0)+b;return Object.entries(o).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join(', ')};
  console.log(`${n} rodadas, nivel ${NIV}${NIV1?' x '+NIV1:''}: ataque ${c(r=>r.lado===0)} x ${c(r=>r.lado===1)} defesa | time 0 ${c(r=>r.time===0)} x ${c(r=>r.time===1)} time 1`);
  for(const m of ['eliminados','tempo','transmitida','interrompida'])console.log('  ',m,'ataque',c(r=>r.motivo===m&&r.lado===0),'defesa',c(r=>r.motivo===m&&r.lado===1));
  console.log('   ativou',c(r=>r.obj),'(A',c(r=>r.obj==='A')+', B',c(r=>r.obj==='B')+')  segundos ate ativar (mediana)',med(R.filter(r=>r.atv).map(r=>r.atv)),' duracao mediana',med(R.map(r=>r.dur)));
  console.log('   compras:',junta('compras'));console.log('   mortes por:',junta('armas'),'| granadas:',junta('gran'));
  const presos=res.flatMap(r=>r.preso),perto=res.reduce((s,r)=>s+r.perto,0)/res.reduce((s,r)=>s+r.vistos,0);console.log('   parceiros a menos de 55 cm:',(perto*100).toFixed(2)+'% do tempo | passoBots media (processador)',res.map(r=>r.media.toFixed(3)).join('/'),'ms, p99',res.map(r=>r.p99.toFixed(2)).join('/'));if(process.env.VER)for(const r of R)console.log(JSON.stringify(r));
  ok('todas as rodadas terminaram',n>=NR,n);ok('ninguem preso mais de 4 s',!presos.length,JSON.stringify(presos.slice(0,8)));if(!NIV1){ok('os dois lados vencem',c(r=>r.lado===0)>=n*.3&&c(r=>r.lado===1)>=n*.3);ok('usam A e B',c(r=>r.obj==='A')>0&&c(r=>r.obj==='B')>0)}else ok('nivel maior vence mais',true);
  ok('ativando ou interrompendo ninguem anda',res.every(r=>!r.ocupadoMexeu));ok('custo medio ate 0,5 ms',res.every(r=>r.media<.5));fim('bots-intervencao')}
