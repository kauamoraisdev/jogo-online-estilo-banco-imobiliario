# Pinta o chao do casarao inteiro (160 px por casa) e os tapetes. Saida em TX (fora do repositorio).
import numpy as np, json, os, glob, math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
AQ=os.path.dirname(os.path.abspath(__file__)); MAT=os.environ.get('MATERIAL','/home/user/_material')
TR=os.environ.get('TRAB','/tmp/claude-0/s/402155607738/scratchpad/quemfoi/planta'); TX=TR+'/tx'
Image.MAX_IMAGE_PIXELS=None
def acha(nome,tipo='diff'):
    f=glob.glob(f'{MAT}/polyhaven-textures-*/{nome}/2k/*_{tipo}_*')+(glob.glob(f'{MAT}/polyhaven-textures-*/{nome}/2k/*_col*') if tipo=='diff' else [])
    return sorted(f)[0]
def ruido(h,w,esc,sem=0,oit=5):
    r=np.random.default_rng(sem); a=np.zeros((h,w),np.float32); amp=1;tot=0
    for o in range(oit):
        gh,gw=max(2,int(h/esc*2**o)+2),max(2,int(w/esc*2**o)+2)
        g=Image.fromarray(r.random((gh,gw)).astype(np.float32)); a+=amp*np.asarray(g.resize((w,h),Image.BICUBIC)); tot+=amp; amp*=.5
    return a/tot
# ---------- tapetes ----------
def tapete(nome,w,h,pal,sem=1,redondo=False,med=True,lob=8,am=.12):
    """pal = [campo, borda, ouro, claro, detalhe]; w,h em casas"""
    E=260; W,H=int(w*E),int(h*E); im=Image.new('RGB',(W,H),pal[1]); d=ImageDraw.Draw(im); R=random.Random(sem)
    B=int(min(W,H)*.15)
    def lobo(cx,cy,r,n,am,cor,esp=None,sx=1,sy=1,fase=0):
        p=[(cx+sx*r*(1+am*math.cos(n*t+fase))*math.cos(t),cy+sy*r*(1+am*math.cos(n*t+fase))*math.sin(t)) for t in np.linspace(0,2*math.pi,240,endpoint=False)]
        d.polygon(p,fill=cor) if esp is None else d.line(p+[p[0]],fill=cor,width=esp,joint='curve')
    def flor(x,y,r,c1,c2):
        lobo(x,y,r,6,.28,c1); lobo(x,y,r*.5,6,.2,c2); d.ellipse([x-r*.2,y-r*.2,x+r*.2,y+r*.2],fill=c1)
    def folha(x,y,a,t,cor):
        p=[(x+math.cos(a)*t*u-math.sin(a)*t*.3*math.sin(math.pi*u)*s,y+math.sin(a)*t*u+math.cos(a)*t*.3*math.sin(math.pi*u)*s) for s in(1,-1) for u in (np.linspace(0,1,12) if s==1 else np.linspace(1,0,12))]
        d.polygon(p,fill=cor)
    if not redondo:
        t=int(B*.10); d.rectangle([0,0,W,H],fill=pal[2]); d.rectangle([t,t,W-t,H-t],fill=pal[1])
        d.rectangle([B-t*2,B-t*2,W-B+t*2,H-B+t*2],fill=pal[2]); d.rectangle([B-t,B-t,W-B+t,H-B+t],fill=pal[3]); d.rectangle([B,B,W-B,H-B],fill=pal[0])
        m=B*.5
        for (L,eixo) in((W,0),(H,1)):
            n=max(3,round((L-B)/(B*.95))); 
            for i in range(n+1):
                q=m+(L-2*m)*i/n
                for lado in(m,(H if eixo==0 else W)-m):
                    x,y=(q,lado) if eixo==0 else (lado,q); flor(x,y,B*.27,pal[2] if i%2 else pal[3],pal[4] if i%2 else pal[0])
                    if i<n:
                        q2=q+(L-2*m)/n/2; x2,y2=(q2,lado) if eixo==0 else (lado,q2)
                        for s in(1,-1): folha(x2,y2,(0 if eixo==0 else math.pi/2)+(0 if s==1 else math.pi),B*.24,pal[2])
        cx,cy=W/2,H/2; rx,ry=(W/2-B)*.62,(H/2-B)*.72; r=min(W,H)/2-B
        # cantos
        msk=Image.new('L',(W,H),0); md=ImageDraw.Draw(msk); md.rectangle([B,B,W-B,H-B],fill=255); base=im.copy()
        for x in(B,W-B):
            for y in(B,H-B):
                lobo(x,y,r*.62,8,.10,pal[2]); lobo(x,y,r*.57,8,.10,pal[1]); lobo(x,y,r*.30,8,.16,pal[2]); lobo(x,y,r*.24,8,.16,pal[4])
        im.paste(base,(0,0),ImageChops.invert(msk)); d=ImageDraw.Draw(im)
        pts=[(R.uniform(.06,.94),R.uniform(.06,.94)) for _ in range(26 if med else 60)]
        for u,v in pts:
            x0,y0=B+u*(W/2-B),B+v*(H/2-B)
            if med and math.hypot((x0-cx)/max(rx,1),(y0-cy)/max(ry,1))<1.08 or math.hypot(x0-B,y0-B)<r*.7: continue
            tam=B*.14; a=R.uniform(0,6.28); c=R.choice([pal[2],pal[3],pal[4]])
            for sx in(1,-1):
                for sy in(1,-1):
                    x=cx+sx*(cx-x0); y=cy+sy*(cy-y0); flor(x,y,tam,c,pal[1]); aa=math.atan2(sy*math.sin(a),sx*math.cos(a)); folha(x,y,aa,tam*2.2,pal[2])
        if med:
            sx,sy=rx/max(rx,ry),ry/max(rx,ry); M=max(rx,ry)
            for k,(f,c) in enumerate([(1,pal[2]),(.94,pal[1]),(.72,pal[2]),(.68,pal[3]),(.60,pal[0]),(.36,pal[2]),(.32,pal[4]),(.16,pal[3])]): lobo(cx,cy,M*f,lob*2 if k<2 else lob,am*.5 if k<2 else am,c,sx=sx,sy=sy)
            for i in range(16):
                a=2*math.pi*i/16; flor(cx+math.cos(a)*M*.83*sx,cy+math.sin(a)*M*.83*sy,M*.055,pal[3] if i%2 else pal[2],pal[0])
                if i%2==0: flor(cx+math.cos(a)*M*.48*sx,cy+math.sin(a)*M*.48*sy,M*.07,pal[2],pal[1])
    else:
        cx,cy=W/2,H/2; M=min(W,H)/2
        for k,(f,c,n,am) in enumerate([(1,pal[2],0,0),(.965,pal[1],0,0),(.80,pal[2],0,0),(.78,pal[3],0,0),(.755,pal[0],0,0),(.56,pal[2],16,.07),(.53,pal[1],16,.07),(.36,pal[2],8,.12),(.33,pal[4],8,.12),(.15,pal[3],8,.15)]): lobo(cx,cy,M*f,n,am,c)
        for i in range(24): a=2*math.pi*i/24; flor(cx+math.cos(a)*M*.88,cy+math.sin(a)*M*.88,M*.055,pal[2] if i%2 else pal[3],pal[4])
        for i in range(16): a=2*math.pi*(i+.5)/16; flor(cx+math.cos(a)*M*.665,cy+math.sin(a)*M*.665,M*.05,pal[3] if i%2 else pal[2],pal[1])
        for i in range(8): a=2*math.pi*(i+.5)/8; flor(cx+math.cos(a)*M*.43,cy+math.sin(a)*M*.43,M*.045,pal[2],pal[0])
    a=np.asarray(im).astype(np.float32); n=ruido(H,W,90,sem)[...,None]; f=np.random.default_rng(sem).random((H,W,1)).astype(np.float32)
    lin=(np.sin(np.arange(H)*2*math.pi/5)*.03)[:,None,None]
    a=a*(.86+.28*n+.10*(f-.5)+lin); Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(f'{TX}/tap_{nome}.png')
H=lambda s:tuple(int(s[i:i+2],16) for i in(0,2,4))
def tapetes():
    T=lambda n,w,h,p,**k:tapete(n,w,h,[H(x) for x in p],**k)
    T('estar',4.6,4.6,['a8281f','3a0f18','d9a441','f0dfb8','1f4a5a'],sem=3)
    T('jantar',4.4,3.4,['7a1c34','2b0f22','d6a24a','efdcb6','2f5d62'],sem=5,med=False)
    T('biblio',4.6,3.4,['1f6b46','0f3326','d2a548','efe2bd','8c2f26'],sem=8,lob=12,am=.08)
    T('escrit',5.4,3.6,['1c6f78','0f3440','d8a94a','f1e3c2','b5502c'],sem=11,lob=6,am=.10)
    T('musica',3.6,3.6,['4b3ba8','251b5e','dcb057','f2e6cb','b8467e'],sem=14,redondo=True)
    T('jogos',5.6,3.2,['b5651d','4a1f12','e3b558','f3e3bd','1d5a46'],sem=17,med=False)
    T('suite',5.2,4.6,['d98aa2','8d3f63','e6c077','fbeede','6d4a8c'],sem=21,lob=10,am=.10)
    T('hall',5.0,4.0,['8f1d22','3a0d14','d9a441','f2e2bd','20404c'],sem=25,redondo=False,med=False)
    T('porta',0.9,0.55,['8f1d22','3a0d14','d9a441','f2e2bd','20404c'],sem=29,med=False)
# ---------- chao ----------
def chao():
    M=json.load(open(TR+'/mapa.json')); P=160; C,L=M['C'],M['L']; W,Hh=C*P,L*P; g=M['grade']
    alb=np.zeros((Hh,W,3),np.float32); rug=np.full((Hh,W),.5,np.float32); alt=np.full((Hh,W),.5,np.float32)
    def enche(nome,casas,rot=0,ganho=1,tinta=(1,1,1),sat=1,gama=1):
        n=int(casas*P); r=[]
        for tp in('diff','rough'):
            a=Image.open(acha(nome,tp)).convert('RGB').resize((n,n),Image.LANCZOS)
            if rot: a=a.rotate(rot)
            a=np.asarray(a).astype(np.float32)/255; r.append(np.tile(a,(Hh//n+1,W//n+1,1))[:Hh,:W])
        d=r[0]; m=d.mean(2,keepdims=True); d=np.clip(m+(d-m)*sat,0,1)**gama*ganho*np.array(tinta); return np.clip(d,0,1),r[1][...,0]
    casa=np.array([list(x) for x in g]); K=np.kron(casa.view('U1').reshape(L,C)=='.',np.ones((P,P))).astype(bool)
    masc=lambda ch:np.kron(casa==ch,np.ones((P,P))).astype(bool)
    def poe(ch,d,r,b=None):
        m=masc(ch) if isinstance(ch,str) else ch; alb[m]=d[m]; rug[m]=r[m]
        alt[m]=(d.mean(2) if b is None else b)[m]
    yy,xx=np.mgrid[0:Hh,0:W].astype(np.float32); cx,cy=xx/P-.5,yy/P-.5  # coordenada em casas
    # madeira e pedra dos comodos
    poe('b',*enche('herringbone_parquet',2.6,ganho=1.25,tinta=(1.05,.95,.82)))
    poe('c',*enche('stone_pathway',3.6,ganho=1.05,sat=.75,tinta=(1,1,1.02)))
    poe('d',*enche('patterned_terracotta_tiling',3.5,ganho=1.75,tinta=(1,1.02,.95),sat=.9))
    poe('e',*enche('old_wooden_floor_02',3.2,ganho=1.7,tinta=(1.05,.92,.82)))
    poe('f',*enche('old_wooden_floor_01',3,rot=90,ganho=.8,tinta=(1,.92,.85)))
    poe('g',*enche('wooden_floor_01',3.2,ganho=1.12,tinta=(1.03,.97,.9)))
    poe('h',*enche('plank_flooring_04',3.4,ganho=1.6,tinta=(1.05,.95,.9)))
    poe('i',*enche('diagonal_parquet',3.0,ganho=1.1,tinta=(1,.95,.88)))
    poe('j',*enche('wood_floor',3.0,ganho=1.45,tinta=(1.05,1,.95)))
    d,r=enche('garage_floor',5,ganho=1.25,sat=.25,tinta=(.95,1,1.06))
    gx,gy=cx-7.5,cy-22.5; of=np.clip((ruido(Hh,W,110,21)-.5)*2.2,-1,1)
    for ox,oy,ra in((4.62,3.9,.55),(4.5,5.1,.42),(1.9,4.6,.30)):
        m=np.clip(1.25-np.hypot(gx-ox,(gy-oy)*1.3)/ra-of*.7,0,1)[...,None]*.55; d=d*(1-m)+np.array([.10,.10,.11])*m; r=r*(1-m[...,0]*.8)
    jg=(np.minimum(np.abs((gx%3)-0),np.abs(3-(gx%3)))<.012)|(np.minimum(np.abs(gy%3),np.abs(3-gy%3))<.012); d=d.copy(); d[jg]*=.55
    fa=(np.abs(gx-.95)<.05)&(gy>.9)&(gy<5.7)&(False); 
    poe('k',d.astype(np.float32),r.astype(np.float32))
    # cozinha: ladrilho quadriculado
    q=.5; ix,iy=np.floor((cx+.5)/q),np.floor((cy+.5)/q); fx,fy=((cx+.5)/q)%1,((cy+.5)/q)%1; par=((ix+iy)%2)[...,None]
    nz=ruido(Hh,W,60,4)[...,None]; var=(np.sin(ix*12.9898+iy*78.233)*43758.5453%1)[...,None]
    a=np.where(par>0,np.array([.93,.91,.85]),np.array([.20,.42,.45]))*(.90+.10*var+.12*(nz-.5)); j=np.minimum(np.minimum(fx,1-fx),np.minimum(fy,1-fy))
    a[j<.018]=[.45,.44,.40]; poe('a',a.astype(np.float32),np.where(j<.018,.8,.16).astype(np.float32),np.where(j<.018,.2,.6).astype(np.float32))
    # corredor: marmore creme, junta fina, losango escuro nas quinas
    n1=ruido(Hh,W,300,7,6); n2=ruido(Hh,W,170,9,6); veio=np.exp(-np.abs(n1-.5)*55)*.6+np.exp(-np.abs(n2-.52)*80)*.5
    ic,il=np.round(cx),np.round(cy); par=(ic+il)%2; var=(np.sin(ic*127.1+il*311.7)*43758.5453)%1
    base=np.where(par[...,None]>0,np.array([.90,.835,.70]),np.array([.80,.715,.565]))
    a=base*(1.0+.07*(var[...,None]-.5)+.20*(n2[...,None]-.5))-veio[...,None]*np.array([.10,.13,.17])
    u,v=np.abs(cx-ic),np.abs(cy-il); junta=(np.maximum(u,v)>.5-.026); los=(u+v)>(1-.165); losb=(u+v)>(1-.205)
    a[junta]=[.26,.165,.08]; a[losb]=[.72,.50,.20]; a[los]=[.075,.15,.15]
    cor=masc('.')|masc('+'); poe(cor,np.clip(a,0,1).astype(np.float32),np.where(junta,.6,np.where(los,.12,.20+.1*n1)).astype(np.float32),np.where(junta,.1,.6).astype(np.float32))
    # hall: rosa dos ventos em pedra, filete de latao
    h=masc('+'); ex,ey=M['envelope']; X,Y=cx-ex,cy-ey; rr=np.hypot(X,Y); th=np.arctan2(Y,X)
    verde=np.array([.05,.17,.15]);creme=np.array([.90,.83,.69]);vinho=np.array([.34,.06,.07]);ouro=np.array([.80,.56,.22]);preto=np.array([.05,.07,.08])
    mar=(1+.25*(n2-.5))[...,None]; b=np.broadcast_to(verde,(Hh,W,3))*mar+veio[...,None]*.10
    dx,dy=3-np.abs(X),2.5-np.abs(Y); bd=np.minimum(dx,dy)
    def pinta(m,c,vv=.0): b[m]=(c*mar-veio[...,None]*vv)[m]
    pinta(bd<.42,creme,.12); pinta((bd<.46)&(bd>.42),ouro); pinta(bd<.06,ouro)
    zig=np.abs(((X if 0 else X)*2)%1-.5)
    def lo(x,y,s): return np.abs(x)+np.abs(y)<s
    for i in range(12):
        t=-2.75+i*.5; pinta(lo(X-t,np.abs(Y)-2.27,.13),verde)
    for i in range(10):
        t=-2.25+i*.5; pinta(lo(np.abs(X)-2.77,Y-t,.13),verde)
    pinta(rr<2.02,ouro); pinta(rr<1.97,creme,.12); pinta(rr<1.55,ouro); pinta(rr<1.51,vinho,-.05)
    for i in range(24):
        t=2*math.pi*i/24; pinta(lo((X-1.76*math.cos(t))*1.0,(Y-1.76*math.sin(t)),.13),verde if i%2 else vinho)
    def estrela(n,ro,ri,fase,c1,c2):
        s=2*math.pi/n; tt=(th-fase+s/2)%s-s/2; at=np.abs(tt); # borda da ponta
        x,y=rr*np.cos(at),rr*np.sin(at); hx,hy=ri*math.cos(s/2),ri*math.sin(s/2); den=(x-ro)*(hy)-(y)*(hx-ro); dentro=((hx-ro)*(y-0)-(hy)*(x-ro))>0
        dentro&=rr<ro+.01; pinta(dentro&(tt>=0),c1,.06); pinta(dentro&(tt<0),c2,.06)
    estrela(8,1.47,.62,math.pi/8,ouro,ouro*.7); estrela(8,1.47,.62,0,creme,np.array([.62,.52,.38]))
    alb[h]=np.clip(b,0,1)[h].astype(np.float32); rug[h]=.14; alt[h]=.6
    # inicio de cada pessoa: medalhao de esmalte na cor dela
    cores=['2f6fde','2aa35a','ee7d1c','8a4bd6','17b5b8','d7322f','f2c21b','f0609e']
    for i,(c,l) in enumerate(M['inicio']):
        if 0<l<L-1: l-=.08
        q=np.hypot(cx-c,cy-l); k=np.array(H(cores[i]))/255.
        for r0,co in((.33,ouro),(.30,k**1.6*1.0),(.17,ouro),(.145,creme)): m=q<r0; alb[m]=np.clip(co*mar,0,1)[m].astype(np.float32)
        rug[q<.33]=.15; alt[q<.33]=.65
    S=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{TX}/{n}.png')
    S(alb,'piso_cor'); S(rug,'piso_rug'); S(alt,'piso_alt')
    Image.open(f'{TX}/piso_cor.png').resize((W//4,Hh//4),Image.LANCZOS).save(TR+'/v_piso.png')
if __name__=='__main__':
    tapetes(); chao()
    ns=['estar','jantar','biblio','escrit','musica','jogos','suite','hall']; im=Image.new('RGB',(1600,800))
    for i,n in enumerate(ns): a=Image.open(f'{TX}/tap_{n}.png'); a.thumbnail((396,396)); im.paste(a,(i%4*400,i//4*400))
    im.save(TR+'/v_tap.png')
