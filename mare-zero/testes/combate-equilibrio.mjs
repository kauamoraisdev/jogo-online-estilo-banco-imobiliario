/* Simulador de equilibrio: usa as regras de verdade (arma, recuo, espalhamento, dano) com um atirador que erra como gente num celular. node testes/combate-equilibrio.mjs [amostras] [--grava]
   --grava escreve Relatorios/equilibrio.md. Modelo do atirador (suposicao, nao foi medido em pessoas): ver H. */
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {regras,mundoDe} from './combate-ajuda.mjs';
const N=+(process.argv.find(x=>/^\d+$/.test(x))||200),M=await regras(),{J,E,V,atores:A,combate:B,config:K,Partida:P}=M,{ARMAS,PASSO}=K,D=[2,5,10,15,20,30,45,70];
const H={erro0:7,assenta:.11,mao:.3,atraso:.055,oscila:.2,segura:.7,decide:.06,demora:.07,toque:.155,lento:.4,rajada:[[12,99],[22,7],[35,5],[999,3]],mira:5,alvo:2.4};
/* erro0 = erro inicial da mira (graus, 1 desvio); assenta = tempo para corrigir (s); mao = tremor do dedo (graus); atraso = quanto a mira anda atras do alvo (s, vira erro maior de perto); oscila = rapidez com que o erro muda (s); segura = parte do recuo compensada;
   decide = tempo entre ver que esta certo e apertar (s); demora = variacao da reacao (s); toque = intervalo entre toques (s); lento = quanto o zoom atrasa a correcao; rajada = [ate tal distancia, tiros]; mira = distancia a partir da qual mira; alvo = velocidade lateral do alvo (m/s) */
mundoDe(M,[['concreto',0,-.5,0,200,1,200]]);J.dono=true;P.modo='todos';P.meta=1e9;P.fase='jogando';const a=A.novoAtor('a','a',-1,'bot'),b=A.novoAtor('b','b',-1,'bot'),G=Math.PI/180;const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(Math.random()*6.2832);
export function duelo(k,d){const agacha=k.endsWith('*');k=k.replace('*','');const w=ARMAS[k];A.nasce(a,[0,-.02,0,0]);A.nasce(b,[0,-.02,-d,Math.PI]);a.prote=b.prote=0;a.kit=[k];A.troca(a,k,true);a.estado='pronta';a.pronto=a.prox=0;a.ag=agacha?1:0;a.rs=1+Math.floor(Math.random()*4e9);const mira=d>=H.mira||w.luneta,c={x:0,z:0,mira,agacha},vl=(Math.random()<.5?-1:1)*H.alvo*(.4+Math.random()*.8);let vx=vl,ex=0,ey=0,e0x=gauss()*H.erro0,e0y=gauss()*H.erro0*.5,tq=0,raj=0,tir=0,ac=0,t=0;const lim=H.rajada.find(r=>d<=r[0])[1],alvoG=Math.atan2(.21,d)/G;let vira=.4+Math.random()*.6,certo=0;const r0=Math.abs(gauss())*H.demora,t00=J.t,f=E.on('tiro',e=>{tir++;if(e.hits.some(h=>h.alvo))ac++});
  while(b.vivo&&t<9){J.t+=PASSO;t=J.t-t00;if((vira-=PASSO)<0){vx=-vx;vira=.4+Math.random()*.6}b.pos.x+=vx*PASSO;if(Math.abs(b.pos.x)>2)vx=-Math.sign(b.pos.x)*Math.abs(vx);b.vel.set(vx,0,0);b.vida=Math.min(100,b.vida);
    const q=Math.sqrt(2*PASSO/H.oscila),z=1-(1-Math.sqrt(w.miraFov/74))*a.ads,rz=H.mao*z*(a.ads>.5?.8:1.15)+H.atraso*Math.abs(vx)/Math.max(d,1.5)/G;ex+=-ex*PASSO/H.oscila+gauss()*q*rz;ey+=-ey*PASSO/H.oscila+gauss()*q*rz*.7;const s=Math.exp(-Math.max(0,t-r0)/(H.assenta*(74/w.miraFov)**(H.lento*a.ads)));a.yaw=Math.atan2(-b.pos.x,d)+(ex+e0x*s)*G;a.pitch=Math.atan2(1.24-1.66+.52*a.ag,d)+(ey+e0y*s)*G;
    if(t-a.tTiro+t00>.05||a.rajada>1){const g=H.segura*Math.min(1,PASSO*9);a.recP-=a.recP*g;a.recY-=a.recY*g}
    const erro=Math.hypot(ex+e0x*s+a.recY/G,(ey+e0y*s+a.recP/G)*.6),vendo=t>r0&&erro<alvoG*1.15+(w.chumbos>1?1.2:.12)&&(!mira||a.ads>(w.luneta?.98:.6));certo=vendo?certo+PASSO:0;const bom=certo>=H.decide;c.atirou=false;c.atira=false;
    if(w.auto){if(raj>0){c.atira=true;if(a.rajada>=lim){raj=0;tq=t+.16+Math.random()*.08}}else if(bom&&t>=tq){raj=1;c.atira=true}}else if(bom&&t>=tq&&J.t>=a.prox){c.atirou=true;tq=t+Math.max(H.toque*(.9+Math.random()*.3),d>22&&!w.luneta?.24:0)}
    A.move(a,c,PASSO);A.arma(a,c,PASSO,B.atira)}
  E.m.get('tiro').splice(E.m.get('tiro').indexOf(f),1);return {t:b.vivo?9:t,tir,ac}}
const med=l=>{l=[...l].sort((x,y)=>x-y);return l[l.length>>1]},LISTA=[...K.PRIMARIAS,...K.SECUNDARIAS],R={};const NOME=k=>k.endsWith('*')?ARMAS[k.slice(0,-1)].nome+' (agachado)':ARMAS[k].nome,TODAS=[...LISTA.slice(0,9),'mastro*',...LISTA.slice(9)];for(const k of TODAS)R[k]=D.map(d=>{const l=[];for(let i=0;i<N;i++)l.push(duelo(k,d));return l});
/* escopeta: dano medio de 40 tiros de verdade mirados no meio do peito (chumbo que erra nao conta) */
const mem={};const chumbo=(k,d)=>mem[k+d]??=(()=>{A.nasce(a,[0,-.02,0,0]);A.nasce(b,[0,-.02,-d,Math.PI]);a.pos.y=b.pos.y=0;b.prote=0;a.arma=k;a.ads=1;a.solto=a.aereo=0;a.pitch=Math.atan2(1.24-1.66,d);let s=0;const f=E.on('dano',e=>s+=e.dano);for(let i=0;i<40;i++){b.vida=1e6;B.atira(a)}E.m.get('dano').splice(E.m.get('dano').indexOf(f),1);return s/40})();
/* conta exata: tiros no peito e tempo do primeiro ao ultimo */
export const peito=(k,d,col=0)=>{const w=ARMAS[k],x={vida:100,colete:col,capacete:false};let n=0;while(x.vida>0&&n<40){n++;const q=w.chumbos>1?Math.max(1,chumbo(k,d)):B.danoEm(w,d);x.vida-=Math.round(A.protege(x,q,k,'tronco'))}return [n,(n-1)*60/w.cad]};
const f2=x=>x.toFixed(2).replace('.',','),tab=(cab,l)=>'| '+cab.join(' | ')+' |\n|'+cab.map((_,i)=>i?'---:':'---').join('|')+'|\n'+l.map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n';
const tP=c=>tab(['Arma',...D.map(d=>d+' m')],LISTA.map(k=>[ARMAS[k].nome,...D.map(d=>{const [n,t]=peito(k,d,c);return n+' · '+f2(t)})]));
const melhor=D.map((_,i)=>Math.min(...TODAS.map(k=>med(R[k][i].map(x=>x.t)))));const tH=tab(['Arma','Preço',...D.map(d=>d+' m')],TODAS.map(k=>[NOME(k),ARMAS[k.replace('*','')].custo,...D.map((_,i)=>{const m=med(R[k][i].map(x=>x.t));return m<=melhor[i]*1.08?'**'+f2(m)+'**':m>=8.9?'—':f2(m)})]));
const vence=(x,y,i)=>{let v=0;const A1=R[x][i],B1=R[y][i];for(const p of A1)for(const q of B1)v+=p.t<q.t?1:p.t===q.t?.5:0;return Math.round(100*v/A1.length/B1.length)};
const tV=tab(['Contra o Serra-4',...D.map(d=>d+' m')],TODAS.filter(k=>k!=='serra4').map(k=>[NOME(k),...D.map((_,i)=>vence(k,'serra4',i)+'%')]));
const pr=tab(['Arma','Acerto a 10 m','Acerto a 30 m'],TODAS.map(k=>[NOME(k),...[2,5].map(i=>{const l=R[k][i];return Math.round(100*l.reduce((s,x)=>s+x.ac,0)/Math.max(1,l.reduce((s,x)=>s+x.tir,0)))+'%'})]));
console.log('\nNO PEITO (tiros · s)\n'+tP(0)+'\nCOM COLETE\n'+tP(100)+'\nCOM ERRO HUMANO (mediana, s, desde ver o alvo)\n'+tH+'\n'+tV+'\n'+pr);
if(process.argv.includes('--grava')){const RZ=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),TK=JSON.stringify(H);fs.writeFileSync(RZ+'/Relatorios/equilibrio.md',`# Equilíbrio das armas

Gerado por \`node testes/combate-equilibrio.mjs ${N} --grava\` com as regras do jogo (\`src/config.js\`, \`src/atores.js\`, \`src/combate.js\`). **Estado: simulado.** O atirador é um modelo de erro humano com valores escolhidos por mim, não medidos em pessoas; falta conferir em partida real no celular.

## Conta exata: tiros no peito e tempo do primeiro ao último tiro
Sem colete, todos os tiros acertando o tronco (na escopeta, dano médio de 40 tiros reais mirados no meio do peito). Formato: tiros · segundos.

${tP(0)}
### Com colete cheio
O colete deixa passar só uma parte do dano (campo \`colete\` da arma) e gasta metade do dano recebido.

${tP(100)}
## Com erro humano
Mediana, em segundos, do momento em que o alvo aparece até cair (inclui levar a mira até ele, mirar, compensar recuo e recarregar; não inclui o tempo de reação). Alvo andando de lado, ${N} duelos por casa. Em **negrito**, quem está a até 8% do melhor naquela distância. "—" = metade dos duelos passou de 9 s.

${tH}
### Chance de derrubar primeiro contra o Serra-4
Os dois começam a mirar no mesmo instante. 50% = empate.

${tV}
### Tiros que acertam
${pr}
## Como ler
- **Fuzis**: 0,25 a 0,40 s no peito sem colete em qualquer distância. Com colete cheio o Serra-4 passa disso de longe (ver a segunda tabela); o Vetor-6 e o Farol-8 compensam aí.
- **Giro** é a melhor automática de perto e perde força depois de 11 m; **Riacho** empata com o fuzil até uns 20 m e custa bem menos.
- **Duna** elimina com um tiro bem perto; a 5 m, metade das vezes já precisa do segundo, e depois de 10 m quase não serve.
- **Arco** elimina com um tiro no tronco, mas demora a mirar (0,46 s) e errar custa 1,3 s. **Vigia** ganha de longe e perde de perto.
- **Mastro** tem 80 balas e recuo pela metade agachado e parado; perde de perto e demora a sacar.
- **Pistolas**: Cais-9 (grátis) e Orla-5 derrubam em 3 tiros de perto; Lume-12 em 2, com recuo forte.
- O modelo não mede cobertura, barulho, posição nem trabalho em equipe.

## Modelo do atirador
\`${TK}\`
erro0 = erro inicial da mira em graus (1 desvio); assenta = segundos para corrigir; mao = tremor do dedo em graus; atraso = quanto a mira anda atrás do alvo em segundos (pesa mais de perto); oscila = rapidez com que o erro muda; segura = parte do recuo compensada; decide = tempo entre ver que está certo e apertar; demora = variação da reação; toque = intervalo entre toques nas armas de um tiro; lento = quanto o zoom atrasa a correção; rajada = [até tal distância, tiros por rajada]; mira = distância a partir da qual usa a mira; alvo = velocidade lateral do alvo (m/s).
`);console.log('gravado')}
process.exit(0);
