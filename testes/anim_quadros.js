// quadros exatos com relogio falso: node anim_quadros.js <pasta de saida> [largura] [altura] [nomes...]
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const RAIZ=path.join(__dirname,'..'),FONTES=process.env.FONTES,T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const [saida,L=390,A=780,...so]=process.argv.slice(2);
const Q={dados:[150,400,600,980,1330],compra:[250,500,860,1130,1200,1500,2050],compraLonga:[1500],constroi1:[300,560,700,1000],constroi4:[600,800,980,1300],hotel:[300,650,850,1010,1100,1500],
 demole:[350,700,860,1000,1400],demoleHotel:[500,900,1400],hipoteca:[600,780,1100],resgata:[500,700,1080,1300],grana:[150,300,500,700,850],granaBanco:[250,450,700],lateral:[400],
 sorte:[250,500,650,800,1000,1400],prenda:[300,1400],faixa:[120,300,450,700,980],faixaLonga:[800],falencia:[300,850,1040,1250,1500,2000],vitoria:[500,720,900,1200,1700,2300,3000],confete:[150,500,1000]};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(RAIZ,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(RAIZ)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0,'127.0.0.1');
await new Promise(o=>srv.on('listening',o));fs.mkdirSync(saida,{recursive:true});
const nav=await chromium.launch(),pg=await nav.newPage({viewport:{width:+L,height:+A}});pg.on('pageerror',e=>console.log('ERRO',e.message));pg.on('console',m=>m.type()==='warning'&&console.log(m.text()));
await pg.route(/fonts\.g/,r=>r.abort());
await pg.addInitScript(()=>{let t=0,id=1,F=new Map(),an=[];const ea=Element.prototype.animate;
 window.setTimeout=(f,ms=0)=>(F.set(id,{f,q:t+ms}),id++);window.clearTimeout=i=>F.delete(i);window.requestAnimationFrame=f=>(F.set(id,{f,q:t+16,r:1}),id++);window.cancelAnimationFrame=i=>F.delete(i);
 Element.prototype.animate=function(k,o){const a=ea.call(this,k,o);a.pause();a.currentTime=0;an.push([a,t]);return a};
 window.ate=async m=>{while(t<m){t=Math.min(m,t+8);for(const[i,x]of[...F])if(x.q<=t&&F.has(i)){F.delete(i);x.f(t)}for(let i=0;i<4;i++)await null}an.forEach(([a,s])=>{a.currentTime=t-s})};window.agora=()=>t});
await pg.goto(`http://127.0.0.1:${srv.address().port}/testes/anim.html`);
if(FONTES)await pg.evaluate(async l=>{for(const[n,b,p]of l){const f=new FontFace(n,`url(data:font/woff2;base64,${b})`,{weight:p});document.fonts.add(await f.load())}},fs.readdirSync(FONTES).map(f=>[/lilita/.test(f)?'Lilita One':'Nunito',fs.readFileSync(path.join(FONTES,f)).toString('base64'),/800/.test(f)?'800':'400']));
await pg.evaluate(()=>Promise.all(['cristo','botanico','pao','lencois','ponte','masp','casa','hotel','sorte','prenda','b00','b60','b30','b20','b40'].map(n=>{const i=new Image();i.src='../img/'+n+'.webp';(window.g=window.g||[]).push(i);return i.decode()})));
for(const k of so.length?so:Object.keys(Q)){const t0=await pg.evaluate(k=>{D[k]();return agora()},k);
 await pg.evaluate(()=>new Promise(o=>{const c=new MessageChannel;let n=0;c.port1.onmessage=()=>n++<30?c.port2.postMessage(0):o();c.port2.postMessage(0)}));
 for(const q of Q[k]){await pg.evaluate(t=>ate(t),t0+q);await pg.screenshot({path:path.join(saida,k+'_'+String(q).padStart(4,'0')+'.png')})}
 await pg.evaluate(t=>ate(t),t0+7000);const n=await pg.evaluate(()=>document.querySelectorAll('.an-camada *').length);if(n)console.log('SOBROU',k,n)}
await nav.close();srv.close()})();
