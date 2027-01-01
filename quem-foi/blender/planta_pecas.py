# Moveis modelados por nos (o que o acervo CC0 nao tem): piano, harpa, gramofone, sinuca, cama, carro, estantes, lareira, fogao...
from planta_lib import *
from planta_lib import _mats
import planta_lib as PL
LIV=['7d1f24','1f4a3a','203a66','b0802f','5a2f4a','d9c9a0','2b2b30','8c4a22','3f6b73','a33b2a']
def livros_mats(): return [liso('livro%d'%i,c,.55,varia=.12) for i,c in enumerate(LIV)]+[liso('papel','efe6cf',.8)]
def _caixas(nome,lst,mats):
    """muitas caixas num so objeto: (x0,y0,z0,x1,y1,z1,mat)"""
    vs=[];fs=[];mi=[]
    for a,b,c,d,e,f,m in lst:
        n=len(vs); vs+=[(a,b,c),(d,b,c),(d,e,c),(a,e,c),(a,b,f),(d,b,f),(d,e,f),(a,e,f)]
        for q in((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)): fs.append([n+i for i in q]); mi.append(m)
    me=bpy.data.meshes.new(nome); me.from_pydata(vs,[],fs); o=obj(nome,me,mats)
    for p,m in zip(me.polygons,mi): p.material_index=m
    return o
def estante(c0,l0,c1,l1,h,frente='S',niveis=4,sem=1,mat=None,topo=True,z0=.0):
    """estante cheia; frente S, L ou O"""
    R=random.Random(sem); mat=mat or nogueira(); e=.035; M=livros_mats(); lst=[]
    fundo={'S':(c0,l0,c1,l0+e),'N':(c0,l1-e,c1,l1),'L':(c0,l0,c0+e,l1),'O':(c1-e,l0,c1,l1)}[frente]; caixa(*fundo,z0,z0+h,mat,.004)
    if frente in 'SN': caixa(c0,l0,c0+e*1.4,l1,z0,z0+h+.02,mat,.006); caixa(c1-e*1.4,l0,c1,l1,z0,z0+h+.02,mat,.006)
    else: caixa(c0,l0,c1,l0+e*1.4,z0,z0+h+.02,mat,.006); caixa(c0,l1-e*1.4,c1,l1,z0,z0+h+.02,mat,.006)
    n=niveis; vao=(h-.06)/n
    for k in range(n+(0 if topo else 1)):
        z=z0+.06+k*vao; caixa(c0,l0,c1,l1,z-.03,z,mat,.004)
    comp=(c1-c0) if frente in 'SN' else (l1-l0); div=max(1,round(comp/1.1))
    for i in range(1,div):
        q=i*comp/div
        if frente in 'SN': caixa(c0+q-e/2,l0,c0+q+e/2,l1,z0,z0+h,mat,.004)
        else: caixa(c0,l0+q-e/2,c1,l0+q+e/2,z0,z0+h,mat,.004)
    prof=(l1-l0) if frente in 'SN' else (c1-c0)
    for k in range(n):
        z=z0+.06+k*vao
        for i in range(div):
            p=i*comp/div+e; fim=(i+1)*comp/div-e
            while p<fim-.05:
                if R.random()<.07: p+=R.uniform(.05,.14); continue
                w=R.uniform(.035,.075); hh=vao*R.uniform(.62,.9); d=prof*R.uniform(.62,.8); m=R.choice([R.randrange(len(LIV))]*3+[int(p*3)%len(LIV)])
                if p+w>fim: break
                if frente=='S': x0,x1,y0,y1=c0+p,c0+p+w,-(l0+e+d),-(l0+e)
                elif frente=='N': x0,x1,y0,y1=c0+p,c0+p+w,-(l1-e),-(l1-e-d)
                elif frente=='L': x0,x1,y0,y1=c0+e,c0+e+d,-(l0+p+w),-(l0+p)
                else: x0,x1,y0,y1=c1-e-d,c1-e,-(l0+p+w),-(l0+p)
                lst.append((x0,y0,z,x1,y1,z+hh,m)); g=.006
                if w>.045: lst.append((x0+g,y0+g*2,z+hh,x1-g,y1-g,z+hh+.002,len(LIV)))
                p+=w+.003
    return _caixas('livros',lst,M)
def pilha(c,l,z,n=3,sem=1,rot=10):
    R=random.Random(sem); M=livros_mats()
    for i in range(n):
        h=R.uniform(.03,.05); w,p=R.uniform(.20,.26),R.uniform(.15,.19); o=caixa(c-w/2,l-p/2,c+w/2,l+p/2,z,z+h,M[R.randrange(len(LIV))],.006); o.rotation_euler[2]=math.radians(R.uniform(-rot,rot)*3); z+=h
    return z
def livro_aberto(c,l,z,rot=0,s=1):
    for sx in(-1,1):
        o=caixa(-.15*s if sx<0 else 0,-.11*s,0 if sx<0 else .15*s,.11*s,0,.018,liso('papel','efe6cf',.8),.006); x=sx*.075*s; a=math.radians(rot); o.location=(c+x*math.cos(a),-l+x*math.sin(a),z+.014); o.rotation_euler=(0,-sx*.10,a)
def piano(c0,l0,c1,l1,z=0):
    """piano de cauda sem a tampa: teclado ao sul, cauda ao norte"""
    w,h=c1-c0,l1-l0; P=preto(); fr=.20/h  # contorno: lado esquerdo reto, curva a direita
    pts=[(0,1),(0,.10),(.03,.03),(.12,0),(.30,0),(.42,.03),(.50,.10),(.545,.20),(.59,.32),(.68,.42),(.82,.50),(.93,.58),(.985,.68),(1,.78),(1,1)]
    def sua(p,n=6):
        r=[]
        for i in range(1,len(p)-2):
            a,b,c,d=[Vector(q) for q in p[i-1:i+3]]
            for k in range(n): t=k/n; r.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        return r
    cv=[Vector(pts[0])]+sua(pts)+[Vector(pts[-2]),Vector(pts[-1])]
    corpo=lambda f,dl=0:[(c0+w/2+(p.x-.5)*w*f,l0+h*.5*(1-f)+p.y*h*f*(1-.14)) for p in cv]
    prisma(corpo(1),z+.50,z+.56,P,.01); ext=corpo(1); inn=corpo(.94)
    # aro
    bm=bmesh.new(); A=[[bm.verts.new((c,-l,zz)) for c,l in cam] for cam,zz in((ext,z+.52),(ext,z+.86),(inn,z+.86),(inn,z+.52))]
    n=len(ext)
    for a,b in zip(A,A[1:]):
        for i in range(n): j=(i+1)%n; bm.faces.new((a[i],a[j],b[j],b[i]))
    o=_bm_('aro',bm,P); 
    mad=tex('tampo_piano','cherry_veneer',1,tinta='d08a3a',rug=.3,coat=.4); prisma(corpo(.945),z+.56,z+.66,mad,0)
    # placa de ferro dourada com vaos
    ou=liso('placa','c48a2e',.3,1); q=corpo(.86); prisma(q,z+.665,z+.685,ou,.004)
    R=random.Random(3); fio=liso('fio','e9e2cf',.2,1); base=l0+h*.80
    for i in range(46):
        x=c0+w*(.10+.80*i/45); u=(x-c0)/w; topo=max(p[1] for p in [(0,0)])
        # fim da corda segue a curva
        ys=[l for c,l in q if abs(c-x)<w*.035]; 
        if not ys: continue
        y0=min(ys)+.05; o=caixa(x-.004,y0,x+.004,base,z+.70,z+.706,fio,0)
    for i in range(6): x=c0+w*(.16+.135*i); ys=[l for c,l in q if abs(c-x)<w*.05]; caixa(x-.014,(min(ys) if ys else l0)+.03,x+.014,base,z+.685,z+.73,ou,.004)
    caixa(c0+.12*w,base-.05,c1-.10*w,base+.03,z+.69,z+.74,liso('feltro_v','7a1620',.9),.004)
    # estante de partitura e teclado
    caixa(c0,l1-.14*h-.16,c1,l1-.14*h-.04,z+.56,z+.88,P,.012); caixa(c0,l1-.14*h-.05,c1,l1,z+.50,z+.62,P,.015)
    caixa(c0,l1-.14*h-.05,c0+.10*w,l1,z+.5,z+.72,P,.012); caixa(c1-.10*w,l1-.14*h-.05,c1,l1,z+.5,z+.72,P,.012)
    k0,k1=c0+.105*w,c1-.105*w; n=36; b=[]
    for i in range(n): a=k0+(k1-k0)*i/n; b.append((a+.002,-(l1-.015),z+.62,a+(k1-k0)/n-.002,-(l1-.14*h-.03),z+.655,0))
    for i in range(n-1):
        if i%7 in(2,6): continue
        a=k0+(k1-k0)*(i+1)/n; b.append((a-.013,-(l1-.14*h+.10),z+.655,a+.013,-(l1-.14*h-.03),z+.678,1))
    _caixas('teclas',b,[liso('marfim','fbf6e8',.25),preto()])
    o=quadro((c0+c1)/2,-(l1-.14*h-.10),z+1.0,.72,.28,P); o.rotation_euler=(-.35,0,0)
    for s in(-1,1): o=quadro((c0+c1)/2+s*.13,-(l1-.14*h-.085),z+1.0,.23,.25,liso('papel','efe6cf',.8)); o.rotation_euler=(-.35,0,0)
    for (x,y) in((c0+.14*w,l1-.2*h),(c1-.14*w,l1-.2*h),(c0+.28*w,l0+.16*h)): torno(x,y,z,[(.035,0),(.04,.03),(.03,.06),(.05,.3),(.07,.5),(0,.5)],P,16); 
def _bm_(nome,bm,mat):
    me=bpy.data.meshes.new(nome); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=obj(nome,me,mat,True); _pl(o); return o
def _pl(o):
    try: o.data.set_sharp_from_angle(angle=.6)
    except Exception: pass
def harpa(c,l,z=0,s=1,rot=0):
    """harpa de concerto; plano da harpa no eixo leste-oeste"""
    a=math.radians(rot); W=lambda x,h:(c+x*s*math.cos(a),-l+x*s*math.sin(a),z+h*s); O=latao()
    caixa(c-.30*s,l-.14*s,c+.30*s,l+.14*s,z,z+.09*s,O,.02)
    tubo([W(-.30,.08),W(-.30,.5),W(-.30,1.0),W(-.30,1.42)],.035*s,O); torno(*((c-.30*s*math.cos(a)),l+.30*s*math.sin(a)),z+1.40*s,[(0,0),(.06,.0),(.045,.05),(.07,.09),(.03,.15),(0,.17)],O,20,s=s)
    pes=[(-.30,1.42),(-.16,1.50),(-.02,1.38),(.12,1.18),(.25,1.16),(.36,1.24)]; tubo([W(*p) for p in pes],.032*s,O)
    cx=[(-.22,.10),(-.08,.34),(.08,.66),(.22,.95),(.36,1.24)]; tubo([W(*p) for p in cx],.075*s,mogno(),tam=[1.25,1.1,.9,.65,.45])
    for i in range(15):
        t=.06+.86*i/14; f=t*(len(pes)-1); k=min(int(f),len(pes)-2); u=f-k; p=Vector(pes[k])*(1-u)+Vector(pes[k+1])*u; f=(.10+.88*i/14)*(len(cx)-1); k=min(int(f),len(cx)-2); u=f-k; q=Vector(cx[k])*(1-u)+Vector(cx[k+1])*u
        tubo([W(*p),W(*q)],.0035*s,liso('corda_r','c0392b',.4) if i%4==0 else liso('corda','f6efdc',.4),res=1)
def gramofone(c,l,z=0,s=1,rot=25):
    a=math.radians(rot); caixa(c-.24*s,l-.24*s,c+.24*s,l+.24*s,z,z+.20*s,mogno(),.02); caixa(c-.27*s,l-.27*s,c+.27*s,l+.27*s,z,z+.035*s,mogno(),.012)
    cil(c,l,z+.20*s,z+.225*s,.19*s,preto(),n=48); cil(c,l,z+.225*s,z+.228*s,.065*s,liso('selo','b3262a',.5),n=32)
    O=latao(); d=Vector((math.sin(a),-math.cos(a),0))  # boca aponta para o sul girada
    b=Vector((c,-l,z))-d*.20*s; pts=[b+Vector((0,0,.24*s)),b+Vector((0,0,.45*s))-d*.05*s,b+Vector((0,0,.62*s))+d*.02*s,b+Vector((0,0,.72*s))+d*.16*s]; tubo([tuple(p) for p in pts],.028*s,O)
    perf=[(.028,0),(.045,.10),(.075,.20),(.125,.30),(.21,.38),(.31,.42),(.325,.415),(.30,.405),(.20,.365),(.11,.28),(.05,.16),(.02,.06)]
    o=torno(0,0,0,perf,O,48); n=len(o.data.vertices)
    for v in o.data.vertices:
        t=math.atan2(v.co.y,v.co.x); r=math.hypot(v.co.x,v.co.y); k=1+.055*math.cos(8*t)*min(1,r/.3); v.co.x*=k; v.co.y*=k
    o.location=pts[-1]-d*.02*s-Vector((0,0,.01*s)); o.scale=(s,)*3; o.rotation_euler=(d+Vector((0,0,.55))).to_track_quat('Z','Y').to_euler()
def sinuca(c0,l0,c1,l1,z=0):
    M=mogno(); F=tex('feltro','scuba_suede',1.2,tinta=(.12,1.0,.28,1),ganho=1.5,sat=.5,rug=.95,relevo=.05,sheen=.3); b=.15
    caixa(c0+.1,l0+.1,c1-.1,l1-.1,z+.50,z+.74,M,.03)
    for x in(c0+.3,c1-.3,(c0+c1)/2):
        for y in(l0+.28,l1-.28): torno(x,y,z,[(.09,0),(.10,.04),(.06,.08),(.075,.2),(.11,.38),(.09,.5),(0,.5)],M,20)
    caixa(c0+b*.6,l0+b*.6,c1-b*.6,l1-b*.6,z+.70,z+.79,F,.002)
    caixa(c0,l0,c1,l0+b,z+.70,z+.865,M,.025); caixa(c0,l1-b,c1,l1,z+.70,z+.865,M,.025); caixa(c0,l0,c0+b,l1,z+.70,z+.865,M,.025); caixa(c1-b,l0,c1,l1,z+.70,z+.865,M,.025)
    q=.055; cm=(c0+c1)/2
    for y0,y1 in((l0+b,l0+b+q),(l1-b-q,l1-b)):
        for x0,x1 in((c0+b+.09,cm-.09),(cm+.09,c1-b-.09)): caixa(x0,y0,x1,y1,z+.79,z+.85,F,.012)
    for x0,x1 in((c0+b,c0+b+q),(c1-b-q,c1-b)): caixa(x0,l0+b+.09,x1,l1-b-.09,z+.79,z+.85,F,.012)
    for x in(c0+b*.85,cm,c1-b*.85):
        for y,k in((l0+b*.85,1),(l1-b*.85,-1)):
            yy=y-(0 if x!=cm else .03*k); cil(x,yy,z+.80,z+.868,.085,liso('fundo','050505',.9),n=28); torno(x,yy,z+.862,[(.082,0),(.082,.012),(.105,.012),(.11,0)],latao(),28)
    for i in range(1,8):
        if i==4: continue
        for y in(l0+b*.4,l1-b*.4): cil(c0+(c1-c0)*i/8,y,z+.863,z+.868,.014,creme(),n=12)
    cb=['f2c21b','2453b8','d7322f','5a2f8f','ee7d1c','1f7a45','7a1f24','111114','f2c21b','2453b8','d7322f','5a2f8f','ee7d1c','1f7a45','7a1f24']; r=.047; k=0; x0=c0+(c1-c0)*.70; y0=(l0+l1)/2
    for i in range(5):
        for j in range(i+1): bola(x0+i*r*1.76,y0+(j-i/2)*r*2.03,z+.79+r,r,liso('bola'+cb[k],cb[k],.06,coat=1)); k+=1
    bola(c0+(c1-c0)*.30,y0+.10,z+.79+r,r,liso('bolab','fbf6ea',.06,coat=1)); bola(c0+(c1-c0)*.46,y0-.33,z+.79+r,r,liso('bolad7322f','d7322f',.06))
    taco((c0+.34,l1-.18,z+.90),(c0+1.75,y0+.24,z+.86))
def bola(c,l,z,r,mat):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=16,radius=r); me=bpy.data.meshes.new('bola'); bm.to_mesh(me); bm.free(); o=obj('bola',me,mat,True); o.location=(c,-l,z); return o
def taco(a,b):
    A=Vector((a[0],-a[1],a[2])); B=Vector((b[0],-b[1],b[2])); tubo([tuple(A),tuple(A.lerp(B,.4))],.022,mogno(),tam=[1,.8]); tubo([tuple(A.lerp(B,.4)),tuple(B)],.0165,carvalho(),tam=[1,.5]); tubo([tuple(A.lerp(B,.985)),tuple(B)],.009,liso('giz','3a78c2',.9))
def mesa(c0,l0,c1,l1,h,mat,esp=.05,pe=.05,z=0,torneado=False,rec=.06):
    caixa(c0,l0,c1,l1,z+h-esp,z+h,mat,.015); caixa(c0+rec,l0+rec,c1-rec,l1-rec,z+h-esp-.09,z+h-esp,mat,.006)
    for x in(c0+rec+pe/2,c1-rec-pe/2):
        for y in(l0+rec+pe/2,l1-rec-pe/2):
            if torneado: torno(x,y,z,[(pe*.5,0),(pe*.7,.03),(pe*.4,.08),(pe*.75,h*.35),(pe*.45,h*.5),(pe*.7,h*.7),(pe*.6,h-esp),(0,h-esp)],mat,18)
            else: caixa(x-pe/2,y-pe/2,x+pe/2,y+pe/2,z,z+h-esp,mat,.006)
def vela(c,l,z,h=.16,r=.018,fogo=True,w=0):
    cil(c,l,z,z+h,r,liso('cera','f6ecd2',.6,sss=.1),n=14); 
    if fogo: o=torno(c,l,z+h+.005,[(0,0),(.011,.012),(.014,.028),(.007,.05),(0,.066)],liso('chama','ffb347',.5,emite=14),10)
    if w: ponto(c,l,z+h+.12,w,'ffad5c',.03)
def fogo(c,l,z,w,h,f=9,n=9,sem=2):
    R=random.Random(sem); ch=[liso('fogo1','ff6a1a',.5,emite=f),liso('fogo2','ffb13a',.5,emite=f*1.5),liso('fogo3','ffe08a',.5,emite=f*2)]
    for i in range(n):
        x=c+(i/(n-1)-.5)*w; k=1-abs(i/(n-1)-.5)*1.3; hh=h*k*R.uniform(.75,1.1); r=w/n*R.uniform(.8,1.15); o=torno(x,l+R.uniform(-.05,.05),z,[(0,0),(r*.8,hh*.10),(r,hh*.26),(r*.72,hh*.5),(r*.34,hh*.76),(0,hh)],ch[i%3],12)
        for v in o.data.vertices: v.co.x+=math.sin(v.co.z/hh*3+i)*.05*v.co.z/hh
    for a in(-.18,.05,.2): o=cil(c+a*w,l,z+.01,z+.01,.045,tex('lenha','dark_wood',.5,ganho=.5),n=12,eixo='x',comp=w*.55); o.rotation_euler[2]=a*1.6
def lareira(c,l0,z=0,w=2.3,h=1.5,prof=.62,quente=1):
    """encostada no norte, l0 = linha da parede"""
    P=tex('marm_cl','marble_01',3,ganho=1.1,sat=.5,rug=.25,relevo=0); E=liso('fuligem','15110f',.95); T=tex('tijolo_l','church_bricks_03',1.3,ganho=.55,sat=.8)
    bw=w*.5; bh=.62; y=l0
    caixa(c-w/2,y,c-bw/2,y+prof*.75,z,z+.95,P,.02); caixa(c+bw/2,y,c+w/2,y+prof*.75,z,z+.95,P,.02); caixa(c-w/2,y,c+w/2,y+prof*.75,z+bh,z+.95,P,.02); caixa(c-bw/2-.02,y,c+bw/2+.02,y+.07,z,z+bh,T,0)
    caixa(c-bw/2,y+.05,c-bw/2+.05,y+prof*.7,z,z+bh,T,0); caixa(c+bw/2-.05,y+.05,c+bw/2,y+prof*.7,z,z+bh,T,0)
    for s in(-1,1): caixa(c+s*w*.38-.10,y+prof*.7,c+s*w*.38+.10,y+prof*.86,z+.05,z+.90,P,.02); caixa(c+s*w*.38-.13,y+prof*.7,c+s*w*.38+.13,y+prof*.9,z,z+.10,P,.015)
    caixa(c-w/2-.08,y,c+w/2+.08,y+prof,z+.95,z+1.03,P,.02); caixa(c-w/2-.02,y+prof*.5,c+w/2+.02,y+prof*.93,z+.88,z+.95,P,.015)
    caixa(c-w/2-.1,y+prof*.5,c+w/2+.1,y+prof+.34,z,z+.05,tex('marm_esc','slab_tiles',2.5,rug=.2,relevo=0),.012)
    caixa(c-w*.42,y,c+w*.42,y+prof*.42,z+1.03,z+h,liso('chamine','5a1c1a',.8),.01) if h>1.05 else None
    fogo(c,y+prof*.42,z+.07,bw*.62,.42); 
    for s in(-1,1): tubo([(c+s*bw*.30,-(y+prof*.78),z+.05),(c+s*bw*.30,-(y+prof*.78),z+.26)],.014,latao()); bola(c+s*bw*.30,y+prof*.78,z+.29,.032,latao())
    ponto(c,y+prof*.75,z+.32,26*quente,'ff8a3a',.10)
def fogao(c0,l0,c1,l1,h=.92,z=0):
    E=liso('esmalte','20343c',.2,coat=.6); O=latao(); w=c1-c0
    caixa(c0,l0,c1,l1,z+.10,z+h-.04,E,.02); caixa(c0+.05,l0+.05,c1-.05,l1-.06,z,z+.10,ferro(),.01); caixa(c0-.02,l0,c1+.02,l1+.03,z+h-.05,z+h,ferro(),.012)
    n=3 if w>1.3 else 2
    for i in range(n):
        for y in(l0+(l1-l0)*.30,l0+(l1-l0)*.72):
            x=c0+w*(i+.5)/n; cil(x,y,z+h,z+h+.008,.135,liso('ferro2','2c2f33',.5,.6),n=32); torno(x,y,z+h+.006,[(.10,0),(.10,.008),(.125,.008),(.125,0)],liso('ferro3','55595e',.4,.8),32)
    for i in range(2): x0=c0+.05+i*(w-.05)/2; caixa(x0,l1-.02,x0+(w-.15)/2,l1+.02,z+.18,z+h-.20,E,.012); tubo([(x0+.05,-(l1+.05),z+h-.25),(x0+(w-.15)/2-.05,-(l1+.05),z+h-.25)],.012,O)
    tubo([(c0,-(l1+.07),z+h-.06),(c1,-(l1+.07),z+h-.06)],.016,O)
    for i in range(5): o=cil(c0+w*(i+.5)/5,l1+.03,0,0,.028,O,n=16,eixo='y',comp=.05); o.location.z=z+h-.12
def bancada(c0,l0,c1,l1,h=.9,z=0,frente='S',mat=None,tampo=None,portas=True):
    m=mat or tex('arm_coz','white_plaster_02',2,tinta='c9dcd2',rug=.45,relevo=0); t=tampo or tex('marm_cl','marble_01',3,ganho=1.1,sat=.5,rug=.25,relevo=0)
    caixa(c0+.02,l0,c1-.02,l1-.03 if frente=='S' else l1,z+.06,z+h-.05,m,.008); caixa(c0,l0,c1,l1,z+h-.05,z+h,t,.012); O=latao()
    if not portas: return
    if frente=='S':
        n=max(1,round((c1-c0)/.5))
        for i in range(n): a=c0+.04+(c1-c0-.08)*i/n; b=a+(c1-c0-.08)/n-.02; caixa(a,l1-.045,b,l1-.015,z+.12,z+h-.26,m,.01); caixa(a,l1-.045,b,l1-.015,z+h-.23,z+h-.08,m,.01); bola((a+b)/2,l1-.005,z+h-.155,.014,O); bola(b-.05,l1-.005,z+h-.34,.014,O)
    else:
        x=c1 if frente=='L' else c0; s=1 if frente=='L' else -1; n=max(1,round((l1-l0)/.55))
        for i in range(n): a=l0+.04+(l1-l0-.08)*i/n; b=a+(l1-l0-.08)/n-.02; caixa(min(x,x+s*.02),a,max(x,x+s*.02),b,z+.12,z+h-.10,m,.01)
def cama(c0,l0,c1,l1,z=0,dossel=1.08,cor='e7a9bb',cor2='8d3f63'):
    M=mogno(); T=tex('colcha','quatrefoil_jacquard_fabric',1.1,tinta=None,ganho=2.2,sat=.35,mist=(cor,.72),rug=.55,relevo=.35,sheen=.4); L=liso('lencol','fbf3ea',.8,sheen=.3); V=tex('voal','crepe_satin',1,tinta=cor,sat=.15,ganho=1.35,rug=.5,relevo=.1,sheen=.4); w=c1-c0; c=(c0+c1)/2
    caixa(c0+.05,l0+.05,c1-.05,l1-.05,z+.14,z+.34,M,.02); almofada(c,(l0+l1)/2,z+.30,w-.16,l1-l0-.14,.26,L,mole=.25)
    o=almofada(c,(l0+l1)/2+.36,z+.33,w-.06,l1-l0-.80,.30,T,mole=.35); almofada(c,l0+.86,z+.46,w-.04,.26,.16,L,mole=.7)
    for s in(-1,1): almofada(c+s*w*.23,l0+.34,z+.50,w*.40,.44,.20,L,rot=s*4,mole=.95,tomba=.25); almofada(c+s*w*.17,l0+.56,z+.56,w*.28,.32,.17,tex('alm_r','velour_velvet',.8,tinta=None,ganho=.8,rug=.7,sheen=.6),rot=s*12,mole=1,tomba=.3)
    bm=[(c0+.02,l0+.10)]; caixa(c0,l0,c1,l0+.09,z+.1,z+.80,M,.02); caixa(c0+.12,l0+.08,c1-.12,l0+.13,z+.42,z+.76,tex('capitone','velour_velvet',.8,ganho=.85,rug=.7,sheen=.6),.03)
    caixa(c0,l1-.07,c1,l1,z+.1,z+.52,M,.02)
    for x in(c0+.04,c1-.04):
        for y in(l0+.05,l1-.04):
            torno(x,y,z,[(.05,0),(.055,.05),(.035,.10),(.055,.35),(.04,.5),(.03,dossel*.75),(.04,dossel),(.028,dossel+.03),(.04,dossel+.07),(0,dossel+.10)],M,18)
            n=7  # cortina presa no poste
            for k in range(n):
                a=math.pi*2*k/n; sx=1 if x<c else -1; r=.07; o=torno(x+sx*.05+r*.7*math.cos(a)*.6,y+r*.7*math.sin(a),z+.12,[(.030,0),(.040,.12),(.020,dossel*.42),(.028,dossel*.5),(.042,dossel*.88)],V,10)
    b=.035
    for a in((c0,l0+.02,c1,l0+.02+b*2),(c0,l1-.075,c1,l1-.005),(c0+.005,l0,c0+.075,l1),(c1-.075,l0,c1-.005,l1)): caixa(*a,z+dossel-.03,z+dossel+.02,M,.012)
    # sanefa em ondas
    for x0,y0,x1,y1 in((c0+.04,l1-.03,c1-.04,l1-.03),(c0+.03,l0+.06,c0+.03,l1-.06),(c1-.03,l0+.06,c1-.03,l1-.06)):
        comp=math.hypot(x1-x0,y1-y0); n=round(comp/.42); 
        for i in range(n):
            A=Vector((x0+(x1-x0)*i/n,-(y0+(y1-y0)*i/n),z+dossel-.01)); B=Vector((x0+(x1-x0)*(i+1)/n,-(y0+(y1-y0)*(i+1)/n),z+dossel-.01))
            for d,rr in((.10,.03),(.17,.035)): tubo([tuple(A),tuple(A.lerp(B,.25)-Vector((0,0,d*.8))),tuple(A.lerp(B,.5)-Vector((0,0,d))),tuple(A.lerp(B,.75)-Vector((0,0,d*.8))),tuple(B)],rr,V,res=3)
def globo(c,l,z=0,r=.26):
    M=mogno(); f=TX+'/globo.png'
    o=bola(c,l,z+.62,r,_globo()); o.rotation_euler=(.2,.4,.6); torno(c,l,z+.60,[(r+.03,0),(r+.03,.03),(r+.10,.03),(r+.10,0),(r+.03,0)],M,40)
    for i in range(4): a=math.pi/4+i*math.pi/2; x,y=c+math.cos(a)*(r+.06),l+math.sin(a)*(r+.06); tubo([(x,-y,z+.62),(x+math.cos(a)*.03,-y-math.sin(a)*.03,z)],.018,M)
def _globo():
    if 'globo' in _mats: return _mats['globo']
    from planta_lib import _no
    m=bpy.data.materials.new('globo'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; g=_no(t,'ShaderNodeTexCoord'); n=_no(t,'ShaderNodeTexNoise',Scale=5.,Detail=8.); r=_no(t,'ShaderNodeValToRGB'); t.links.new(g.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs[0],r.inputs[0])
    e=r.color_ramp.elements; e[0].position=.50; e[0].color=H('2f6f7a'); e[1].position=.515; e[1].color=H('d8b56a'); t.links.new(r.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.25; b.inputs['Coat Weight'].default_value=.6; _mats['globo']=m; return m
def abajur(c,l,z,s=1,cor='ffcf8a',w=14,pe=.9,cup='f3dcae'):
    """luminaria de pe (pe>0.5) ou de mesa"""
    O=latao(); torno(c,l,z,[(.0,0),(.13*s,0),(.13*s,.02),(.04*s,.05),(.018*s,.09),(.018*s,pe*.5),(.03*s,pe*.52),(.016*s,pe*.55),(.016*s,pe),(0,pe)],O,24)
    k=liso('cupula_'+cup,cup,.8,emite=2.2); torno(c,l,z+pe-.05*s,[(.20*s,0),(.12*s,.24*s),(.118*s,.24*s),(.197*s,0)],k,36); 
    cil(c,l,z+pe+.02*s,z+pe+.06*s,.03*s,liso('lampada','ffe2b0',.5,emite=25),n=12); ponto(c,l,z+pe+.10*s,w,cor,.06)
def banqueiro(c,l,z,rot=0,w=6):
    """lampada verde de mesa"""
    O=latao(); cil(c,l,z,z+.02,.09,O,n=28,ch=.006); tubo([(c,-l,z+.02),(c,-l,z+.24)],.011,O); a=math.radians(rot)
    bm=bmesh.new(); n=14; L=.15
    for s in(0,1): pass
    vs=[[bm.verts.new((sx*L,.075*math.cos(t),.075*math.sin(t)*.9)) for t in [math.pi*i/n for i in range(n+1)]] for sx in(-1,1)]
    for i in range(n): bm.faces.new((vs[0][i],vs[1][i],vs[1][i+1],vs[0][i+1]))
    for s in(0,1): bm.faces.new(vs[s])
    o=_bm_('cupv',bm,liso('vidro_verde','0f8a4a',.08,emite=.55,coat=1)); o.location=(c,-l,z+.235); o.rotation_euler=(0,0,a); ponto(c,l+.03,z+.20,w,'ffe0a0',.04)
def garrafa(c,l,z,cor='1c4a2a',s=1,deita=None,cheia=True):
    p=[(0,0),(.036,0),(.038,.01),(.038,.17),(.030,.20),(.013,.23),(.013,.29),(.016,.29),(.016,.305),(0,.305)]; o=torno(c,l,z,p,liso('gar_'+cor,cor,.08,transp=.35 if cheia else .8,coat=1),16,s=s)
    if deita is not None: o.rotation_euler=(0,math.pi/2,math.radians(deita))
    return o
def adega_rack(c0,l0,c1,l1,h,z=0,sem=4):
    """estante de vinho na parede oeste, gargalos para o leste"""
    M=nogueira(); R=random.Random(sem); cor=['1c3a24','3a0f16','20301a','4a2a10','16242e']; caixa(c0,l0,c0+.04,l1,z,z+h,M,.004)
    n=round((l1-l0)/.55); cap=[liso('caps%d'%i,c,.35,.3) for i,c in enumerate(['b3262a','d9a441','2a5a3a','e8e0cf'])]
    for i in range(n+1): y=l0+(l1-l0)*i/n; caixa(c0,y-.025,c1,y+.025,z,z+h,M,.008)
    k=round(h/.26)
    for j in range(k+1):
        zz=z+.05+j*(h-.1)/k; caixa(c0,l0,c1,l1,zz-.025,zz,M,.005)
        for i in range(n):
            for q in range(4):
                if R.random()<.08: continue
                y=l0+(l1-l0)*(i+(q+.5)/4.0*.88+.06)/n; co=R.choice(cor); o=torno(c0+.10,y,zz+.055,[(0,0),(.05,0),(.052,.01),(.052,.26),(.04,.31),(.018,.36),(.018,.45),(0,.45)],liso('gar_'+co,co,.1,coat=1),14); o.rotation_euler=(0,math.pi/2,0)
                p=cil(c0+.52,y,zz+.055,zz+.055,.021,R.choice(cap),n=10,eixo='x',comp=.09)
def fonte(c,l,z=0,r=.85):
    P=tex('pedra_f','white_plaster_02',1.5,tinta='cfd6cc',relevo=.3); torno(c,l,z,[(r*.97,0),(r,.02),(r,.06),(r*.94,.10),(r*.95,.30),(r*1.0,.34),(r*1.0,.40),(r*.86,.40),(r*.86,.12),(0,.12)],P,64,ang=.5)
    A=liso('agua','4fb0b0',.03,transp=.0,coat=1,varia=.25); cil(c,l,z+.12,z+.33,r*.87,A,n=64)
    torno(c,l,z+.12,[(.16,0),(.12,.08),(.08,.16),(.10,.30),(.07,.42),(.12,.47),(.42,.55),(.45,.60),(.42,.61),(.36,.585),(.10,.56),(.07,.62),(.06,.74),(.10,.78),(.22,.83),(.235,.865),(.21,.87),(.06,.84),(.05,.95),(0,.98)],P,48); cil(c,l,z+.69,z+.715,.395,A,n=48)
    for i in range(8):
        a=i*math.pi/4+.2; f=lambda rr,h:(c+rr*math.cos(a),-l+rr*math.sin(a),z+h); tubo([f(.43,.725),f(.50,.70),f(.55,.55),f(.57,.34)],.011,liso('fio_agua','dff6f4',.05,emite=.25,alfa=.75),res=2)
def carro(c,l0,s=1.0,cor='a3121a',z=0):
    """roadster dos anos 30, frente para o sul; l0 = linha da traseira"""
    P=liso('lataria',cor,.16,coat=1); C=cromo(); K=tex('couro_c','brown_leather',.5,ganho=1.9,tinta='ffb070',rug=.45); cmp=4.0
    Y=lambda t:-(l0+(cmp-t)*s)   # t = distancia da frente
    X=lambda x:c+x*s
    sec=[(.34,.20,.84,.34),(.38,.30,.90,.32),(.60,.335,.915,.30),(1.0,.385,.94,.30),(1.45,.455,.965,.30),(1.72,.56,.985,.29),(1.95,.645,.96,.28),(2.3,.68,.93,.28),(2.7,.68,.92,.28),(3.0,.655,.93,.29),(3.3,.59,.90,.31),(3.6,.47,.80,.34),(3.82,.32,.66,.38),(3.95,.15,.52,.42)]
    bm=bmesh.new(); an=[]; n=22
    for t,w,h,zb in sec:
        r=[]
        for i in range(n+1):
            a=math.pi*i/n; e=.62; co,si=math.cos(a),math.sin(a); r.append(bm.verts.new((X(w*math.copysign(abs(co)**e,co)),Y(t),z+s*(zb+(h-zb)*abs(si)**.72))))
        an.append(r)
    for a,b in zip(an,an[1:]):
        for i in range(n): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
        bm.faces.new((a[0],b[0],b[n],a[n]))
    bm.faces.new(an[0]); bm.faces.new(an[-1]); corpo=_bm_('lataria',bm,[P,liso('dentro','2a1610',.8)])
    # cabine aberta
    bm=bmesh.new(); pts=[(X(.53*math.copysign(abs(math.cos(a))**.5,math.cos(a))),Y(2.38)+s*.52*math.copysign(abs(math.sin(a))**.6,math.sin(a))) for a in [2*math.pi*i/40 for i in range(40)]]
    v0=[bm.verts.new((x,y,z+s*.48)) for x,y in pts]; v1=[bm.verts.new((x,y,z+s*1.4)) for x,y in pts]; bm.faces.new(v0); bm.faces.new(v1)
    for i in range(40): bm.faces.new((v0[i],v0[(i+1)%40],v1[(i+1)%40],v1[i]))
    furo=_bm_('furo',bm,liso('dentro','2a1610',.8)); furo.hide_render=True; furo.hide_viewport=True; md=corpo.modifiers.new('b','BOOLEAN'); md.object=furo; md.operation='DIFFERENCE'; md.solver='EXACT'
    tubo([(x,y,z+s*(.945)) for x,y in pts[::2]],.022*s,K,fecha=True)
    for sx in(-1,1):
        almofada(X(sx*.25),-Y(2.48),z+.50*s,.46*s,.52*s,.20*s,K,mole=.6); almofada(X(sx*.25),-Y(2.76),z+.58*s,.46*s,.17*s,.46*s,K,mole=.6,tomba=-.18)
        for k in range(4): tubo([(X(sx*.25+(k-1.5)*.10),Y(2.30),z+.70*s),(X(sx*.25+(k-1.5)*.10),Y(2.66),z+.70*s)],.006*s,liso('vinco','3a1c0e',.8))
    o=torno(X(-.25),-Y(2.06),z+.90*s,[(.150,-.012),(.165,0),(.150,.012),(.138,0),(.150,-.012)],preto(),32,s=s); o.rotation_euler=(-.9,0,0); o=caixa(X(-.40),-Y(2.06)-.008,X(-.10),-Y(2.06)+.008,z+.89*s,z+.91*s,C,.004)
    caixa(X(-.50),-Y(1.93)-.02,X(.50),-Y(1.93)+.02,z+.80*s,z+.96*s,mogno(),.01)
    # para-brisa
    W=[(-.56,.95),(-.52,1.24),(.52,1.24),(.56,.95)]; tubo([(X(a),Y(1.80+(b-.95)*.35),z+b*s) for a,b in W[:2]],.014*s,C); tubo([(X(a),Y(1.80+(b-.95)*.35),z+b*s) for a,b in W[2:]],.014*s,C); tubo([(X(a),Y(1.80+(b-.95)*.35),z+b*s) for a,b in W[1:3]],.014*s,C); tubo([(X(0),Y(1.80),z+.96*s),(X(0),Y(1.90),z+1.24*s)],.010*s,C)
    bm=bmesh.new(); bm.faces.new([bm.verts.new((X(a),Y(1.80+(b-.95)*.35),z+b*s)) for a,b in W]); _bm_('pb',bm,vidro())
    # paralamas e estribo
    cam=[(.16,.40),(.20,.56),(.36,.72),(.62,.785),(.90,.765),(1.15,.66),(1.38,.48),(1.62,.335),(1.95,.30),(2.35,.30),(2.62,.335),(2.80,.50),(2.98,.68),(3.22,.79),(3.48,.79),(3.72,.69),(3.90,.50),(3.98,.34)]
    for sx in(-1,1):
        bm=bmesh.new(); L=[]
        for t,h in cam:
            est=1.5<t<2.7; x0,x1=(.52,.88) if est else (.44,.90); r=[]
            for i in range(9): u=i/8; q=0 if est else .13*abs(2*u-1)**3; r.append(bm.verts.new((X(sx*(x0+(x1-x0)*u)),Y(t),z+s*(h-q))))
            L.append(r)
        for a,b in zip(L,L[1:]):
            for i in range(8): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
        o=_bm_('paralama',bm,P); m=o.modifiers.new('e','SOLIDIFY'); m.thickness=.035*s; m.offset=-1; m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=2
        caixa(X(min(sx*.56,sx*.86)),-Y(2.55),X(max(sx*.56,sx*.86)),-Y(1.72),z+.30*s,z+.325*s,liso('borracha','17181a',.8),.006)
        for k in range(3): x=sx*(.62+.09*k); tubo([(X(x),Y(1.74),z+.33*s),(X(x),Y(2.52),z+.33*s)],.007*s,C)
        for t in(.76,3.34):
            o=torno(0,0,0,[(.20,-.085),(.33,-.085),(.37,-.05),(.375,0),(.37,.05),(.33,.085),(.20,.085)],liso('pneu','141517',.85),40,s=s); o.location=(X(sx*.68),Y(t),z+.375*s); o.rotation_euler=(0,math.pi/2,0)
            o=torno(0,0,0,[(.205,-.09),(.30,-.092),(.30,.092),(.205,.09)],liso('faixa_b','f1ead8',.6),40,s=s); o.location=(X(sx*.68),Y(t),z+.375*s); o.rotation_euler=(0,math.pi/2,0)
            o=torno(0,0,0,[(0,-.07),(.21,-.05),(.21,.05),(.06,.07),(.05,.10),(0,.11)],C,32,s=s); o.location=(X(sx*.68),Y(t),z+.375*s); o.rotation_euler=(0,sx*math.pi/2,0)
        # farol
        o=torno(0,0,0,[(0,-.15),(.05,-.14),(.10,-.08),(.125,0),(.130,.02),(.118,.025),(0,.03)],C,32,s=s); o.location=(X(sx*.42),Y(.34),z+.86*s); o.rotation_euler=(math.pi/2,0,0)
        o=torno(0,0,0,[(.115,.0),(.08,.022),(0,.032)],liso('lente','fff0c8',.1,emite=3.5),32,s=s); o.location=(X(sx*.42),Y(.315),z+.86*s); o.rotation_euler=(math.pi/2,0,0)
        tubo([(X(sx*.42),Y(.38),z+.75*s),(X(sx*.30),Y(.5),z+.62*s)],.018*s,C)
        bola(X(sx*.46),-Y(3.94),z+.58*s,.045*s,liso('lanterna_t','ff2a1a',.2,emite=2))
    # grade, para-choques, friso, estepe
    o=prisma([(X(a),-Y(b)) for a,b in((-.23,.30),(.23,.30),(.25,.40),(-.25,.40))],z+.36*s,z+.93*s,C,.02)
    for i in range(9): x=-.18+.045*i; tubo([(X(x),Y(.288),z+.40*s),(X(x),Y(.288),z+.88*s)],.008*s,liso('grade_e','22262a',.4,.8),res=2)
    bola(X(0),-Y(.35),z+.97*s,.035*s,C)
    for t,h in((.06,.42),(4.06,.44)): d=.10 if t<1 else -.10; tubo([(X(-.84),Y(t+d),z+h*s),(X(-.5),Y(t+.01),z+h*s),(X(0),Y(t),z+h*s),(X(.5),Y(t+.01),z+h*s),(X(.84),Y(t+d),z+h*s)],.030*s,C)
    tubo([(X(0),Y(.42),z+.925*s),(X(0),Y(1.0),z+.948*s),(X(0),Y(1.5),z+.975*s),(X(0),Y(1.76),z+.992*s)],.009*s,C)
    for sx in(-1,1):
        for k in range(8): t=.72+k*.09; tubo([(X(sx*(.345+.0*k)),Y(t),z+.80*s),(X(sx*(.375+.008*k)),Y(t),z+.62*s)],.007*s,C,res=2)
    o=torno(0,0,0,[(.20,-.07),(.31,-.07),(.345,0),(.31,.07),(.20,.07)],liso('pneu','141517',.85),40,s=s); o.location=(X(0),Y(3.86),z+.80*s); o.rotation_euler=(.95,0,0); o=torno(0,0,0,[(.21,-.05),(.21,.06),(.07,.085),(0,.09)],C,32,s=s); o.location=(X(0),Y(3.86),z+.80*s); o.rotation_euler=(.95,0,0)
def cortina(x0,x1,y,z0,z1,mat,onda=.05,n=8):
    """pano com pregas, de pe, virado para o sul"""
    bm=bmesh.new(); N=n*10; a=[]
    for zz in(z0,z0+(z1-z0)*.5,z1): a.append([bm.verts.new((x0+(x1-x0)*i/N,y+onda*math.sin(i/N*n*2*math.pi)*(1 if zz<z1 else .6)+onda*.4*math.sin(i*1.7),zz)) for i in range(N+1)])
    for p,q in zip(a,a[1:]):
        for i in range(N): bm.faces.new((p[i],p[i+1],q[i+1],q[i]))
    o=_bm_('cortina',bm,mat); m=o.modifiers.new('e','SOLIDIFY'); m.thickness=.012; return o
def banco_est(c0,l0,c1,l1,h,tec,mad=None):
    m=mad or mogno(); caixa(c0+.02,l0+.02,c1-.02,l1-.02,h-.20,h-.12,m,.01); almofada((c0+c1)/2,(l0+l1)/2,h-.15,c1-c0,l1-l0,.17,tec,mole=.3)
    for x in(c0+.08,c1-.08):
        for y in(l0+.08,l1-.08): torno(x,y,0,[(.025,0),(.03,.03),(.02,.08),(.04,h-.2),(0,h-.2)],m,14)
def envelope(c,l,z,w=.95,p=.62,rot=-8):
    a=math.radians(rot); P=liso('env_p','f3e6c6',.7,varia=.05); D=liso('env_d','e0cc9e',.7); g=bpy.data.objects.new('env',None); PL.COL.objects.link(g); g.location=(c,-l,z); g.rotation_euler=(0,0,a); fs=[]
    fs.append(caixa(-w/2,-p/2,w/2,p/2,0,.022,P,.006))
    def tri(pts,h0,h1,m):
        bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,y,h)) for x,y,h in pts]); o=_bm_('aba',bm,m); md=o.modifiers.new('e','SOLIDIFY'); md.thickness=.006; fs.append(o)
    e=.006; tri([(-w/2+e,-p/2+e,.026),(w/2-e,-p/2+e,.026),(.04,.02,.034),(-.04,.02,.034)],0,0,D)
    tri([(w/2-e,p/2-e,.036),(-w/2+e,p/2-e,.036),(-.05,-.06,.046),(.05,-.06,.046)],0,0,P)
    for s in(-1,1): tubo_=None
    o=torno(0,0,.044,[(0,0),(.118,0),(.125,.012),(.112,.026),(.085,.026),(.08,.018),(0,.018)],liso('lacre','b3141c',.25,coat=.6),40); 
    for v in o.data.vertices:
        t=math.atan2(v.co.y,v.co.x); k=1+.05*math.sin(5*t)+.03*math.sin(9*t+1); v.co.x*=k; v.co.y*=k
    o.location=(0,.03,.044); fs.append(o); t=torno(0,0,.06,[(.055,0),(.055,.008),(.040,.008),(.040,0)],liso('lacre','b3141c',.25),24); t.location=(0,.03,.060); fs.append(t)
    for f in fs: f.parent=g
    return g
