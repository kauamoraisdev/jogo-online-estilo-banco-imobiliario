/* O corpo de verdade (move() + a mesma colisao do jogo) anda, saindo PARADO, por toda ligacao do caminho dos bots que nao pede pulo. Onde o corpo nao passa, bot e pessoa ficam empurrando o degrau.
   node testes/qa-nav.mjs   (TESTES=<pasta testes de uma copia congelada>) */
const T=process.env.TESTES?'file://'+process.env.TESTES+'/':'./';const {jogo,ok,fim}=await import(new URL(T+'bots-ajuda.mjs',import.meta.url));const M=await jogo(),{J,Mundo,atores}=M;M.semente(1);M.inicia({modo:'equipes',nivel:'facil',total:10});
const n=Mundo.N,a=J.atores.get('b4'),f=x=>+x.toFixed(2),qtd=n.x.length;
/* vai de (x,y,z) ate (X,Y,Z) com o comando de andar; dt = 1/60 bot, 1/120 pessoa */
function vai(x,y,z,X,Y,Z,dt,t=1.5){a.pos.set(x,y+.01,z);a.vel.set(0,0,0);a.chao=true;a.tAr=0;a.ag=0;a.agachado=false;a.ads=0;for(let p=0;p<t/dt;p++){const dx=X-a.pos.x,dz=Z-a.pos.z,d=Math.hypot(dx,dz);if(d<.16&&Math.abs(a.pos.y-Y)<.3)return true;a.yaw=Math.atan2(-dx,-dz);J.t+=dt;atores.move(a,{x:0,z:-Math.min(1,Math.max(.35,d*3))},dt)}return false}
/* controle: o teste sabe dizer sim (chao livre) e nao (parede) */
let sim=0,nao=0;for(let i=0;i<qtd&&sim<300;i+=7)if(!n.zona[i])for(let k=0;k<8;k++){const j=n.viz[i*8+k];if(j>=0&&!n.pulo[i*8+k]&&Math.abs(n.y[i]-n.y[j])<.02){sim+=vai(n.x[i],n.y[i],n.z[i],n.x[j],n.y[j],n.z[j],1/60)?1:0;break}}
for(let i=0,c=0;i<qtd&&c<300;i+=5)if(!n.zona[i]&&n.viz.slice(i*8,i*8+8).some(v=>v<0)){const o=M.THREE?new M.THREE.Vector3(n.x[i],n.y[i]+.9,n.z[i]):null;for(const [ux,uz] of [[1,0],[-1,0],[0,1],[0,-1]]){const r=Mundo.raio(o,new M.THREE.Vector3(ux,0,uz),.7);if(r&&Mundo.casa(n.x[i]+ux*1.3,n.y[i],n.z[i]+uz*1.3)<0){c++;nao+=vai(n.x[i],n.y[i],n.z[i],n.x[i]+ux*1.3,n.y[i],n.z[i]+uz*1.3,1/60,1)?1:0;break}}}
ok('controle: anda em chao livre',sim>=295,sim+' de 300');ok('controle: nao atravessa parede (destino sem casa do outro lado; com casa o corpo contorna objeto fino)',nao===0,nao+' de 300');
for(const [quem,dt] of [['bot',1/60],['pessoa',1/120]]){const ruins=[];let tot=0,deg=0;for(let i=0;i<qtd;i++){if(n.zona[i])continue;for(let k=0;k<8;k++){const j=n.viz[i*8+k];if(j<0||n.pulo[i*8+k])continue;tot++;const dy=n.y[j]-n.y[i];if(dy>.12)deg++;if(!vai(n.x[i],n.y[i],n.z[i],n.x[j],n.y[j],n.z[j],dt))ruins.push([f(n.x[i]),f(n.y[i]),f(n.z[i]),f(n.x[j]),f(n.y[j]),f(n.z[j]),f(dy),f(a.pos.x),f(a.pos.y),f(a.pos.z)])}}
 const g=new Map();for(const r of ruins){const k=Math.round(r[0]/2)+','+Math.round(r[2]/2);g.set(k,(g.get(k)||[]).concat([r]))}
 ok(quem+': o corpo passa por todas as ligacoes sem pulo',!ruins.length,ruins.length+' de '+tot+' nao passam, em '+g.size+' lugares ('+ruins.filter(r=>r[6]>.12).length+' de '+deg+' sao degraus para cima)');
 for(const l of [...g.values()].sort((p,q)=>q.length-p.length).slice(0,16)){const r=l[0];console.log('  x'+l.length,`de (${r.slice(0,3)}) para (${r.slice(3,6)}) degrau ${r[6]}: parou em (${r.slice(7)})`)}}
fim('qa-nav');
