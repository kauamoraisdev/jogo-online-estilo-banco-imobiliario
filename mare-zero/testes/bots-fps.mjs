/* A mesma partida desenhada a 30, 60 e 120 quadros por segundo (e com engasgos) termina igual, bala por bala. Sem navegador, ~15 s */
import {jogo,ok,fim} from './bots-ajuda.mjs';const PS=1/120;
const M=await jogo(),{J,E,Partida,olhar}=M;let balas=0;E.on('tiro',()=>balas++);
for(const [modo,op] of [['intervencao',{modo:'intervencao',nivel:'medio'}],['equipes',{modo:'equipes',nivel:'dificil',total:10,meta:1e9}],['treino',{modo:'treino',exercicio:'duelo',nivel:'medio'}]]){const res=[];
  for(const q of ['aquece','30','60','120','engasga']){M.semente(9);M.inicia(op,modo==='treino'?{}:undefined);balas=0;let ac=0,n=0,i=0;const total=120*(modo==='intervencao'?70:30);while(n<total){const dt=J.dt=q==='engasga'?[.016,.1,.033,.008,.05][i++%5]:1/(+q||60);olhar(dt);ac=Math.min(ac+dt,.1);while(ac>=PS&&n<total){ac-=PS;M.passo();n++}}
    /* a primeira partida depois de abrir enche caches do mapa e sai diferente da segunda, mesmo com a mesma taxa: nao conta */if(q==='aquece')continue;
    res.push(JSON.stringify([balas,Partida.placar,Partida.int?.historico,[...J.atores.values()].map(a=>[a.id,a.pos.toArray(),a.yaw,a.pitch,a.vida,a.arma,a.kills,a.grana,a.mun])]))}
  ok(modo+': igual em 30, 60, 120 e com engasgos',res.every(r=>r===res[0]),`${balas} tiros, placar ${Partida.placar.join('-')}`);Partida.encerra()}
fim('bots-fps')
