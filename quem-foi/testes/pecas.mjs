/* Confere arte e som entregues contra o combinado. node testes/pecas.mjs [pessoas|salas|som|tudo] ; folhas de prova em FORA */
import fs from 'fs'; import { execFileSync } from 'child_process'; import { conta, JOGO, FORA } from './ajuda.mjs';
const diz = conta(), q = process.argv[2] || 'tudo';
if (q !== 'som') { fs.writeFileSync(FORA + '/pecas.py', `
import sys,os;from PIL import Image;import numpy as np
J='${JOGO}/img/';F='${FORA}/';q='${q}'
def d(ok,n,x=''):print(('ok   ' if ok else 'RUIM ')+n,x)
def abre(f):
  try:return Image.open(J+f)
  except Exception as e:d(False,f+' nao abre',e)
def peso(f):return os.path.getsize(J+f)//1024
def folha(l,out,w,h,col,fundo=(70,80,90)):
  r=Image.new('RGB',(col*w,-(-len(l)//col)*h),fundo)
  for i,m in enumerate(l):
    m=m.convert('RGBA').resize((w,h));r.paste(m,((i%col)*w,(i//col)*h),m)
  r.save(F+out)
def carta(f,lim=45):
  m=abre(f)
  if m:d(m.size==(480,640) and peso(f)<=lim,f,f'{m.size} {peso(f)} KB');return m
if q in('tudo','pessoas'):
  folha([m for m in [carta(f'pessoas/p{k}.webp') for k in range(8)] if m],'p-retratos.png',240,320,4);folha([m for m in [carta(f'objetos/o{k}.webp') for k in range(8)] if m],'p-objetos.png',240,320,4)
  ps=[]
  for k in range(8):
    f=f'objetos/o{k}-p.webp';m=abre(f)
    if m:
      a=np.asarray(m.convert('RGBA'))[:,:,3];d(m.size==(128,128) and a[0].max()<20 and a[:,0].max()<20 and a[-1].max()<20 and a[:,-1].max()<20 and .02<(a>128).mean()<.6,f,f'cobre {(a>128).mean():.2f}');ps.append(m)
  folha(ps,'p-miudos.png',192,192,8,(200,190,160))
  tam=[]
  for k in range(8):
    f=f'passos/p{k}.webp';m=abre(f)
    if not m:continue
    m=m.convert('RGBA');A=np.asarray(m).astype(int);d(m.size==(1280,800) and peso(f)<=130,f,f'{m.size} {peso(f)} KB')
    if m.size!=(1280,800):continue
    pes=[];cen=[];vaza=0;alt=[];dif=[]
    for l in range(4):
      qs=[A[l*200:l*200+200,c*160:c*160+160] for c in range(8)]
      for c,t in enumerate(qs):
        al=t[:,:,3];y,x=np.where(al>100)
        if not len(y):d(False,f+f' linha {l} quadro {c} vazio');continue
        if al[0].max()>40 or al[:,0].max()>40 or al[:,-1].max()>40 or al[-1].max()>40:vaza+=1
        pes.append((l,c,y.max()));pe=al[y.max()-22:y.max()+1];xx=np.where(pe>100)[1];cen.append((l,c,round(xx.mean(),1)));alt.append(y.max()-y.min())
      n=8 if l<3 else 4;pre=[t*(t[:,:,3:]/255.) for t in qs[:n]];s=[float(np.abs(pre[i][:,:,:3]-pre[(i+1)%n][:,:,:3]).mean()) for i in range(n)];dif.append((l,max(s)/(sorted(s)[n//2]+1e-6),s[-1]/(sorted(s)[n//2]+1e-6)))
      if l<3:
        sim=min(float(np.abs(pre[i][:,:,:3]-pre[j][:,:,:3]).mean()) for i in range(8) for j in range(i+1,8));
        if sim<.15:d(False,f+f' linha {l} tem quadro repetido',round(sim,2))
    mau=[p for p in pes if not 168<=p[2]<=199];d(not mau,f+' pes em y=180',mau[:6] or 'de %d a %d'%(min(p[2] for p in pes),max(p[2] for p in pes)));mc=[p for p in cen if abs(p[2]-80)>(18 if p[0]==1 else 10)];d(not mc,f+' pes em x=80',mc[:6]);d(not vaza,f+' nada cortado na beirada do quadro',vaza);d(all(x[2]<1.8 for x in dif),f+' ciclo fecha sem pulo',[(l,round(a,2),round(b,2)) for l,a,b in dif])
    fr=A[:,:,:3][(A[:,:,3]>20)&(A[:,:,3]<200)];tam.append(max(alt));im=Image.new('RGBA',m.size,(196,176,140,255));im.alpha_composite(m);im.convert('RGB').save(F+f'passos{k}.png')
  if tam:d(max(tam)-min(tam)<45,'alturas dos personagens parecidas',tam)
  for f,s in(('verso.webp',(480,640)),('envelope.webp',(720,520)),('envelope-aberto.webp',(720,520))):
    m=abre(f)
    if m:
      a=np.asarray(m.convert('RGBA'))[:,:,3];d(m.size==s and (f=='verso.webp' or a[0,0]==0),f,f'{m.size} {peso(f)} KB')
  m=Image.open('${JOGO}/icone.png');d(m.size==(512,512) and ('A' not in m.getbands() or np.asarray(m)[:,:,-1].min()==255),'icone.png',f'{m.size} {m.mode}')
if q in('tudo','salas'):
  folha([m for m in [carta(f'salas/s{k}.webp') for k in range(11)] if m],'p-salas.png',240,320,6)
  m=abre('tabuleiro.webp')
  if m:d(peso('tabuleiro.webp')<=1640,'tabuleiro.webp',f'{m.size} {peso("tabuleiro.webp")} KB')
  m=abre('capa.webp')
  if m:
    a=np.asarray(m.convert('L')).astype(float);h=a.shape[0];d(m.size==(1170,2532) and peso('capa.webp')<=400,'capa.webp',f'{m.size} {peso("capa.webp")} KB');d(a[int(h*.66):].mean()<70 and a[int(h*.66):].std()<45,'capa: terco de baixo calmo e escuro',f'media {a[int(h*.66):].mean():.0f} variacao {a[int(h*.66):].std():.0f}')
`); const s = execFileSync('python3', [FORA + '/pecas.py'], { maxBuffer: 1e8 }).toString().trim().split('\n'); s.forEach(l => diz(l.startsWith('ok'), l.slice(5))); }
if (q === 'som' || q === 'tudo') { const t = fs.readFileSync(JOGO + '/som.js', 'utf8'), TAB = eval('({' + t.split('/*TAB*/{')[1].split('}/*FIM*/')[0] + '})'), MUS = JSON.parse(t.split('/*MUS*/')[1].split('/*FIMMUS*/')[0]), tela = fs.readFileSync(JOGO + '/tela.js', 'utf8'), anim = fs.readFileSync(JOGO + '/anim.js', 'utf8');
  const N = 'clique abre fecha dadosacode dadosrola passomadeira passotapete passopedra porta passagem carta cartavira reparte lacre palpite naotem mostra acusa envelope certo errado vitoria derrota suavez relogio lapis trovao entra sai erro'.split(' '), fal = N.filter(n => !TAB[n]); diz(!fal.length, 'os 30 nomes combinados existem', fal); diz(['menu', 'casa', 'suspense', 'ambiente'].every(n => MUS[n]), 'musicas menu, casa e suspense e o ambiente', Object.keys(MUS).join());
  const usa = [...new Set([...(tela + anim).matchAll(/(?:SOM|som|toca)\('([a-z]+)'/g)].map(m => m[1]))]; diz(usa.every(n => TAB[n] || n === 'passo'), 'todo som pedido pela tela e pela animacao existe', usa.filter(n => !TAB[n] && n !== 'passo')); const naoUsa = N.filter(n => !usa.includes(n) && !n.startsWith('passo')); console.log('   nunca pedidos:', naoUsa.join(', '));
  const kb = fs.readdirSync(JOGO + '/som').reduce((a, f) => a + fs.statSync(JOGO + '/som/' + f).size, 0) / 1048576; diz(kb <= 3, 'peso do som', kb.toFixed(2) + ' MB'); fs.writeFileSync(FORA + '/som.json', JSON.stringify({ TAB, MUS })); fs.writeFileSync(FORA + '/som.py', `
import json,subprocess,numpy as np
T=json.load(open('${FORA}/som.json'));S='${JOGO}/som/';R=48000;A={}
def d(ok,n,x=''):print(('ok   ' if ok else 'RUIM ')+n,x)
def ab(f):
  if f not in A:
    p=subprocess.run(['ffmpeg','-v','error','-i',S+f+'.mp3','-f','f32le','-ac','2','-ar','48000','-'],capture_output=True);x=np.frombuffer(p.stdout,np.float32).reshape(-1,2);m=int(np.argmax(np.abs(x[:int(R*.16),0])));A[f]=(x,m)
  return A[f]
db=lambda v:20*np.log10(max(v,1e-9));linha=[]
for n,(f,g,l) in T['TAB'].items():
  x,m=ab(f);r=[]
  for a,dur in l:
    i=m+int(a*R);y=x[i:i+int(dur*R)];e=np.abs(y).max(1);p=e.max();w=int(.05*R);k=max(np.sqrt((y[j:j+w]**2).mean()) for j in range(0,max(1,len(y)-w),w//2));ini=np.argmax(e>p*.1)/R;r.append((db(p),db(k),ini*1000,db(e[-int(.004*R):].max())-db(p),db(e[:48].max())-db(p)))
  r=np.array(r);linha.append((n,db(k*g)));pk=max(r[:,0]);linha[-1]=(n,max(r[:,1])+db(g));mau=[]
  if pk>-.05:mau.append('estoura %.1f dB'%pk)
  if n not in('palpite','passagem','acusa','trovao','vitoria','derrota','reparte','certo','errado','envelope') and max(r[:,2])>45:mau.append('demora %.0f ms para soar'%max(r[:,2]))
  if max(r[:,3])>-26:mau.append('fim cortado (%.0f dB)'%max(r[:,3]))
  d(not mau,'som '+n,mau or 'pico %.1f, forca %.1f dB, %d versoes'%(pk,linha[-1][1],len(l)))
s=sorted(linha,key=lambda q:q[1]);print('   do mais fraco ao mais forte:',', '.join('%s %.0f'%q for q in s))
for n,M in T['MUS'].items():
  x,m=ab(M['a'])
  if 'partes' in M:
    # nao anda em volta: som.js toca trechos sorteados, um a cada 'passo' segundos, e o rabo do anterior soa por cima do seguinte. Mede cada trecho sozinho e toda troca possivel, montada como no som.js
    P={k:x[m+int(round(i*R)):m+int(round((i+t)*R))] for k,(i,t) in M['partes'].items()};falta=[k for k,(i,t) in M['partes'].items() if m+int(round((i+t)*R))>len(x)];d(not falta,'musica %s: %d trechos dentro do arquivo'%(n,len(P)),falta)
    pon={k:(db(np.abs(y[:int(.002*R)]).max())-db(np.abs(y).max()),db(np.abs(y[-int(.005*R):]).max())-db(np.abs(y).max())) for k,y in P.items()};mau={k:'comeco %.0f dB, fim %.0f dB'%v for k,v in pon.items() if v[0]>-30 or v[1]>-45};d(not mau,'musica %s: trechos comecam e acabam em silencio'%n,mau or 'pior comeco %.0f dB, pior fim %.0f dB'%(max(v[0] for v in pon.values()),max(v[1] for v in pon.values())))
    q=int(round(M['passo']*R));cur=[k for k in P if k[0] in 'bp' and len(P[k])<q];d(not cur,'musica %s: nenhum trecho acaba antes da troca'%n,cur);pior=(0,'');niv=(-99,'');forte=(0,'');pk=0;seg=lambda w:[db(np.sqrt((w[j*R:(j+1)*R]**2).mean())) for j in range(q//R)];dent={c0:max(abs(u-v) for h in 'AB' for L in [seg(P[c0+h])] for u,v in zip(L,L[1:])) for c0 in 'bp'}   # quanto cada camada ja varia sozinha de um segundo para o outro, contando os trechos A e B: e a regua da troca
    for cam in (['b'],['p'],['b','p']):
      for A1 in 'AB':
        for B1 in 'AB':
          z=np.zeros((2*q+2*R,2))
          for c0 in cam:
            for h,o in((A1,0),(B1,q)):y=P[c0+h];z[o:o+len(y)]+=y*1.05
          t='+'.join(cam)+' '+A1+'>'+B1;df=np.abs(np.diff(z,axis=0)).max(1);ref=np.sort(df[q-2*R:q+2*R])[int(4*R*.999)]
          for o in [q]+[len(P[c0+A1]) for c0 in cam]:
            v=df[max(0,o-3):o+3].max()/(ref+1e-9);pior=max(pior,(v,t))
          a1,b1=db(np.sqrt((z[q-R:q]**2).mean())),db(np.sqrt((z[q:q+R]**2).mean()));se=lambda w,n0:[db(np.sqrt((w[j*R:(j+1)*R]**2).mean())) for j in range(n0)];n0=q//R;D0=se(z[:q],n0);D1=se(z[q:2*q],n0);dentro=max(dent[c0] for c0 in cam) if len(cam)<2 else max(abs(u-v) for L in(D0,D1) for u,v in zip(L,L[1:]));niv=max(niv,(abs(a1-b1)-dentro,t+': %.1f -> %.1f dB na troca; dentro do trecho a musica ja varia %.1f dB de um segundo para o outro'%(a1,b1,dentro)));forte=max(forte,(abs(max(D0)-max(D1)),t+' %.1f e %.1f dB'%(max(D0),max(D1))));y=np.abs(z[:q+R]).max()
          for f in [k for k in P if k[0]=='f']:y=max(y,np.abs(z[R*2:R*2+len(P[f])]+P[f]*1.05).max())
          pk=max(pk,y)
    d(pior[0]<1.5,'musica %s: troca de trecho sem salto de amostra'%n,'pior %.2f do normal (%s), 12 trocas'%pior);d(niv[0]<=0,'musica %s: a troca nao muda o volume mais do que a propria musica muda'%n,niv[1]);d(forte[0]<4,'musica %s: trechos vizinhos com a mesma forca'%n,'maior diferenca %.1f dB (%s)'%forte);d(pk*M['g']*1.35<.5,'musica %s: trechos somados nao estouram'%n,'pico no jogo %.1f dB'%db(pk*M['g']*1.35*.82));print('   musica %s: forca no jogo %.1f dB'%(n,db(np.sqrt((np.concatenate([P[k] for k in P if k[0] in 'bp'])**2).mean())*1.41)+db(M['g'])));continue
  a,b=[m+int(round(v*R)) for v in M['volta']];
  if b>len(x):d(False,'volta de '+n,'passa do fim do arquivo');continue
  w=int(.03*R);p=x[b-w:b];q=x[a:a+w];em=np.concatenate([p,q]);j=np.abs(np.diff(em,axis=0)).max(1);salto=j[w-2:w+1].max()/(np.sort(j)[int(len(j)*.99)]+1e-9);n1=db(np.sqrt((x[b-R//4:b]**2).mean()));n2=db(np.sqrt((x[a:a+R//4]**2).mean()));z=x[max(0,a-w):a];c=float(np.corrcoef(p.ravel()[-len(z)*2:],z.ravel())[0,1]) if len(z)==w else 0
  d(salto<2.5 and (abs(n1-n2)<6 or c>.95),'emenda da volta de '+n,'salto %.2f, antes %.1f dB, depois %.1f dB, semelhanca com o trecho anterior %.2f'%(salto,n1,n2,c));r=np.sqrt((x[a:b]**2).mean());d(np.abs(x).max()<.999,'musica '+n,'%.0f s, forca no jogo %.1f dB'%((b-a)/R,db(r)+db(M['g'])))
`); const s = execFileSync('python3', [FORA + '/som.py'], { maxBuffer: 1e8 }).toString().trim().split('\n'); s.forEach(l => l.startsWith('   ') ? console.log(l) : diz(l.startsWith('ok'), l.slice(5))); }
diz.fim();
