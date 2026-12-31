/* Mede o mapa dentro do jogo: navegacao, spawns, visada, tempos.  PORTA=8210 SAIDA=pasta/ ferramentas/vez.sh nav node blender/mapa_mede.mjs */
import {nav,abre} from '../testes/ajuda.mjs';import fs from 'fs';const S=process.env.SAIDA||'/tmp/';const b=await nav();const {pg,erros}=await abre(b,{url:'?solo&q=economico'});
const r=await pg.evaluate(()=>{const {Mundo:M,J}=MZ,V=(x,y,z)=>J.camera.position.clone().set(x,y,z),D=M.dados,o={};const perto=p=>{const c=M.perto(p[0],p[1],p[2]);return c?Math.hypot(c.x-p[0],c.z-p[2]):99};
o.cel=M.cel.length;o.area=M.cel.length*.25;o.spawnLonge=D.spawns.map(l=>l.map(s=>+perto(s).toFixed(2)));
let vis=[];for(const a of D.spawns[0])for(const c of D.spawns[1])for(const h of [1.62,1.2,.6])if(M.visivel(V(a[0],h,a[2]),V(c[0],h,c[2])))vis.push([a,c,h]);o.visadaSpawns=vis.length;
const reg=l=>M.cel.filter(q=>q.x>=l[0]&&q.x<=l[1]&&q.z>=l[2]&&q.z<=l[3]&&q.y<1),z0=reg([-33,-23,3,20]),z1=reg([26,33,-5,15]);let nv=0,tot=0;for(const a of z0)for(const c of z1){tot++;if(M.visivel(V(a.x,1.62,a.z),V(c.x,1.62,c.z)))nv++}o.visadaAreas=nv+'/'+tot;
const comp=l=>{let d=0;for(let i=1;i<l.length;i++)d+=l[i].distanceTo(l[i-1]);return d};const K=D.objetivos,rota=(s,p)=>{const c=M.caminho(V(...s.slice(0,3)),V(...p));return c?comp(c):null};
o.rotas={};for(const [n,ob] of Object.entries(K))for(const t of [0,1]){const l=D.spawns[t].map(s=>rota(s,[ob.p[0],0,ob.p[2]+1.2]));o.rotas[n+t]={min:+Math.min(...l).toFixed(1),med:+(l.reduce((a,b)=>a+b,0)/l.length).toFixed(1)}}
// rotas forcadas: galeria (metal) x concreto: custo alto na galeria
const guarda=M.cel.map(q=>q.custo);const s0=D.spawns[0][0],s1=D.spawns[1][0];const semGal=()=>M.cel.forEach(q=>{if(q.z>-4.5&&q.z<1&&q.x>-14&&q.x<20)q.custo=50}),volta=()=>M.cel.forEach((q,i)=>q.custo=guarda[i]);
const A=K.A.p,B=K.B.p;semGal();o.semGaleria={A0:+rota(s0,[A[0],0,A[2]+1.2]).toFixed(1),A1:+rota(s1,[A[0],0,A[2]+1.2]).toFixed(1),AB:+rota([A[0],0,A[2]+1.2],[B[0],0,B[2]+1.2]).toFixed(1)};volta();o.AB=+rota([A[0],0,A[2]+1.2],[B[0],0,B[2]+1.2]).toFixed(1);
// capsula solta em cada spawn e em 400 celulas: cai no chao e nao fica presa
const testa=(x,y,z)=>{let ok=0;for(let k=0;k<8;k++){const a={pos:V(x,y+.05,z),vel:V(0,0,0),agachado:false};for(let i=0;i<45;i++){a.vel.x=Math.sin(k*Math.PI/4)*4;a.vel.z=Math.cos(k*Math.PI/4)*4;M.anda(a,1/60)}if(a.pos.y<-1)return -1;if(Math.hypot(a.pos.x-x,a.pos.z-z)>1.2)ok++}return ok};
o.presoSpawn=D.spawns.map(l=>l.map(s=>testa(s[0],0,s[2])));let preso=[],caiu=[];for(let i=0;i<M.cel.length;i+=Math.ceil(M.cel.length/500)){const q=M.cel[i],t=testa(q.x,q.y,q.z);if(t<0)caiu.push([q.x,q.y,q.z]);else if(t<2)preso.push([q.x,q.y,q.z,t])}o.preso=preso;o.caiu=caiu;
// visada mais longa e media
const am=M.cel.filter((q,i)=>i%37===0);let mx=0,som=0,n=0;for(const a of am)for(const c of am){const d=Math.hypot(a.x-c.x,a.z-c.z);if(d>2&&M.visivel(V(a.x,a.y+1.62,a.z),V(c.x,c.y+1.5,c.z))){if(d>mx)o.visadaOnde=[a.x,a.y,a.z,c.x,c.y,c.z];if(d>46)o.longas=(o.longas||0)+1;mx=Math.max(mx,d);som+=d;n++}}o.visadaMax=+mx.toFixed(1);o.visadaMedia=+(som/n).toFixed(1);
const T=D.treino;const tr=[];for(const a of T.alvos)tr.push(M.visivel(V(T.jogador[0],1.62,T.jogador[2]),V(a.p[0],1.4,a.p[2])));o.treino=tr;
return {o,cel:M.cel.map(q=>[q.x,q.y,q.z,q.v.length])}});fs.writeFileSync(S+'nav.json',JSON.stringify(r.cel));console.log(JSON.stringify(r.o,null,1));console.log('erros',erros);await b.close();
