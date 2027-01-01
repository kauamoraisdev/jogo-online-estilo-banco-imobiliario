# Tabuleiro: monta o casarao inteiro e fotografa de cima (62 graus, ortografica).
# uso: python3 planta_mapa.py saida.png [escala 1=2400px] [amostras] [c0,l0,c1,l1 recorte em casas] [fx0,fx1 faixa 0..1 da altura]
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from planta_lib import *; from planta_pecas import *
import planta_lib as PL
MP=json.load(open(TR+'/mapa.json')); G=MP['grade']; C,L=MP['C'],MP['L']; I=MP['img']
g=lambda c,l:G[l][c] if 0<=l<L and 0<=c<C else '#'
DD={'N':(0,-1),'S':(0,1),'L':(1,0),'O':(-1,0)}
PORT={}
for k,s in enumerate(MP['salas']):
    for p in s['portas']:
        d=DD[p['dir']]; c,l=p['c'],p['l']; PORT[(c,l,p['dir'])]=k
        PORT[(c+d[0],l+d[1],{'N':'S','S':'N','L':'O','O':'L'}[p['dir']])]=k
HI,HN=.44,1.30; E2=.065
def mats_parede():
    pap=lambda n,cor,esc=.9:tex('pap_'+n,'quatrefoil_jacquard_fabric',esc,ganho=2.0,sat=.0,mist=(cor,.80),rug=.75,relevo=.1)
    return {'a':tex('azulejo','long_white_tiles',1.0,rug=.15,relevo=.1),'b':pap('b','7a2438'),'c':tex('pedra_ad','stone_wall',1.6,ganho=.95,sat=.7,relevo=.4),'d':tex('tijolo_d','church_bricks_03',1.6,ganho=1.1,relevo=.3),'e':pap('e','1d5a40'),'f':pap('f','1c5c66'),
      'g':pap('g','4a3c96'),'h':pap('h','8a5a1c'),'i':pap('i','a5472c'),'j':pap('j','c98098'),'k':tex('bloco_k','white_plaster_02',2,tinta='9fb0ba',rug=.8),'.':pap('cor','d9c39a',1.1),'+':pap('cor','d9c39a',1.1),'#':tex('fach','white_sandstone_bricks',1.5,ganho=1.0,sat=.8,relevo=.4)}
AW,AH=.44,.38
def fundo():
    # chao unico pintado
    m=bpy.data.materials.new('piso'); m.use_nodes=True; t=m.node_tree; Lk=t.links.new; b=t.nodes['Principled BSDF']; no=PL._no
    im=[no(t,'ShaderNodeTexImage') for _ in range(3)]
    for i,(n,f) in enumerate(zip(im,('cor','rug','alt'))): n.image=img(f'{TX}/piso_{f}.png',i==0); n.extension='EXTEND'
    Lk(im[0].outputs[0],b.inputs['Base Color']); Lk(im[1].outputs[0],b.inputs['Roughness']); bp=no(t,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.3; bp.inputs['Distance'].default_value=.012; Lk(im[2].outputs[0],bp.inputs['Height']); Lk(bp.outputs[0],b.inputs['Normal']); b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.15
    furos=[(s['alcapao'][0]-AW,s['alcapao'][1]-AH,s['alcapao'][0]+AW,s['alcapao'][1]+AH) for s in MP['salas'] if s['alcapao']]
    xs=sorted({-.5,C-.5}|{f[i] for f in furos for i in(0,2)}); ys=sorted({-.5,L-.5}|{f[i] for f in furos for i in(1,3)}); bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap')
    for x0,x1 in zip(xs,xs[1:]):
        for y0,y1 in zip(ys,ys[1:]):
            if any(f[0]<(x0+x1)/2<f[2] and f[1]<(y0+y1)/2<f[3] for f in furos): continue
            fc=bm.faces.new([bm.verts.new((x,-y,0)) for x,y in((x0,y1),(x1,y1),(x1,y0),(x0,y0))])
            for lp in fc.loops: lp[uv].uv=((lp.vert.co.x+.5)/C,1-(-lp.vert.co.y+.5)/L)
    PL._bm('piso',bm,m)
def paredes():
    W=mats_parede(); cap=tex('cimalha','dark_wood',1.4,ganho=.62,rug=.35,coat=.4); rod=liso('rodape','f1e6cf',.5); nucleo=liso('nucleo','cdbf9f',.7); O=latao(); capf=tex('cim_f','marble_01',3,ganho=.95,sat=.45,rug=.4,relevo=0)
    vidraca=liso('vidraca','bfe9e2',.05,alfa=.22,coat=1); caix=liso('caixilho','1f5a48',.4)
    def alt(a,b,hz,l,c):
        if '#' in(a,b): return HN if hz and l<0 else HI
        return HI
    def trecho(x0,x1,fix,hz,a,b,h,ext0,ext1):
        """parede entre as areas a (norte/oeste) e b (sul/leste). hz = corre leste-oeste na linha fix"""
        box=(lambda u0,u1,v0,v1:(u0,v0,u1,v1)) if hz else (lambda u0,u1,v0,v1:(v0,u0,v1,u1))
        u0,u1=x0-(E2 if ext0 else 0),x1+(E2 if ext1 else 0); vd='d' in(a,b) and '#' in(a,b); hh=.34 if vd else h
        caixa(*box(u0,u1,fix-E2+.012,fix+E2-.012),0,hh-.05,nucleo,0)
        for ar,s in((a,-1),(b,1)):
            v0,v1=(fix-E2,fix-E2+.014) if s<0 else (fix+E2-.014,fix+E2); caixa(*box(u0,u1,v0,v1),0,hh-.05,W[ar],0)
            if ar not in '#dck': r0,r1=(fix-E2-.016,fix-E2) if s<0 else (fix+E2,fix+E2+.016); caixa(*box(u0,u1,r0,r1),0,.11,rod,.005); 
            if ar not in '#dck': r0,r1=(fix-E2-.02,fix-E2) if s<0 else (fix+E2,fix+E2+.02); caixa(*box(u0,u1,r0,r1),hh-.085,hh-.05,cap,.005)
        if not hz: hh-=.004
        sob=.022 if '#' not in(a,b) else .05; caixa(*box(u0-(sob if ext0 else 0),u1+(sob if ext1 else 0),fix-E2-sob,fix+E2+sob),hh-.05,hh,caix if vd else (capf if '#' in(a,b) else cap),.014)
        if vd:
            top=1.25 if hz and a=='#' else .95 if not hz else .34
            if top>.5:
                caixa(*box(u0,u1,fix-.012,fix+.012),hh,top,vidraca,0); n=max(1,round((u1-u0)/.5))
                for i in range(n+1): q=u0+(u1-u0)*i/n; caixa(*box(q-.018,q+.018,fix-.025,fix+.025),hh,top,caix,.004)
                for z in((hh+top)/2+.12,top): caixa(*box(u0,u1,fix-.028,fix+.028),z-.02,z+.02,caix,.005)
    # recolhe trechos iguais seguidos
    for hz in(True,False):
        A,B=(L,C) if hz else (C,L)
        for f in range(-1,A):
            run=None
            for u in range(B+1):
                a,b=(g(u,f),g(u,f+1)) if hz else (g(f,u),g(f+1,u)); ch=None
                if u<B and a!=b and {a,b}!={'.','+'}:
                    porta=((u,f,'S') if hz else (f,u,'L')) in PORT
                    if not porta: ch=(a,b,alt(a,b,hz,f,u))
                if run and ch!=run[1]: trecho(run[0]-.5,u-.5,f+.5,hz,*run[1],True,True); run=None
                if ch and not run: run=(u,ch)
    tem=lambda c,l,hz:(lambda a,b:a!=b and {a,b}!={'.','+'})(g(c,l),g(c,l+1) if hz else g(c+1,l))
    for l in range(-1,L):
        for c in range(-1,C):
            viz=[(c,l,True),(c+1,l,True),(c,l,False),(c,l+1,False)]; ok=[(v,tem(*v)) for v in viz]; n=[v for v,q in ok if q]
            if not n or (len(n)==2 and n[0][2]==n[1][2]): continue
            ars={g(c+i,l+j) for i in(0,1) for j in(0,1)}; fora='#' in ars; x,y=c+.5,l+.5
            if 'd' in ars and fora and ars<={'d','#'}: caixa(x-.07,y-.07,x+.07,y+.07,0,1.27 if l<0 or c<1 and l<5 or c==5 and l<1 else .97,caix,.012); continue
            hh=(HN if l<0 and any(v[2] for v in n) else HI)+.012; m=.122 if fora else .092; caixa(x-m,y-m,x+m,y+m,0,hh,capf if fora else cap,.016)
    # portas: batentes, soleira dourada e folha aberta
    folha=tex('folha_p','wooden_panels',1.0,ganho=1.25,rug=.35,coat=.3)
    vistos=set()
    for k,s in enumerate(MP['salas']):
        for p in s['portas']:
            c,l=p['c'],p['l']; d=DD[p['dir']]; hz=d[0]==0; fx=(l if hz else c)+.5*(d[1] if hz else d[0]); u=c if hz else l
            dupla=any((q['c']-c,q['l']-l)==(1,0) for q in s['portas']); segu=any((q['c']-c,q['l']-l)==(-1,0) for q in s['portas'])
            P=lambda u0,u1,v0,v1,z0,z1,m,ch=.01:caixa(*((u0,v0,u1,v1) if hz else (v0,u0,v1,u1)),z0,z1,m,ch)
            P(u-(.5 if segu else .43),u+(.5 if dupla else .43),fx-.11,fx+.11,-.01,.016,O,.006)
            for sgn in(-1,1):
                if (sgn==1 and dupla) or (sgn==-1 and segu): continue
                q=u+sgn*.46; P(q-.075,q+.075,fx-.105,fx+.105,0,.70,cap,.014); P(q-.095,q+.095,fx-.125,fx+.125,.68,.73,O,.012); cx,cl=(q,fx) if hz else (fx,q); bola(cx,cl,.775,.055,O)
                P(q-.085,q+.085,fx-.115,fx+.115,0,.07,O,.008)
            # folha encostada do lado de dentro
            lado=-1 if not(dupla) else -1; folhas=[-1] if dupla else [1] if segu else [-1,1]
            for sgn in folhas:
                q=u+sgn*.40; n=d[1] if hz else d[0]; comp=.40; v0,v1=sorted((fx+n*.07,fx+n*(.07+comp))); P(q-.02,q+.02,v0,v1,.02,.62,folha,.006); cx,cl=(q-sgn*.03,fx+n*(.07+comp*.85)) if hz else (fx+n*(.07+comp*.85),q-sgn*.03); bola(cx,cl,.30,.022,O)
    # entradas: porta de fora em cada inicio
    for i,(c,l) in enumerate(MP['inicio']):
        d=next(D for D in DD.values() if g(c+D[0],l+D[1])=='#' and not(0<=c+D[0]<C and 0<=l+D[1]<L)); hz=d[0]==0
        fx=(l if hz else c)+.5*(d[1] if hz else d[0]); u=c if hz else l; h=1.02 if (hz and d[1]<0) else .47
        P=lambda u0,u1,v0,v1,z0,z1,m,ch=.01:caixa(*((u0,v0,u1,v1) if hz else (v0,u0,v1,u1)),z0,z1,m,ch)
        n=-(d[1] if hz else d[0]); a,b=sorted((fx+n*.05,fx+n*.10)); P(u-.36,u-.01,a,b,.02,h,folha,.008); P(u+.01,u+.36,a,b,.02,h,folha,.008)
        for s in(-1,1): P(u+s*.40-.04,u+s*.40+.04,min(a,b)-.01,max(a,b)+.02,0,h+.05,rod,.008); cx,cl=(u+s*.05,(fx+n*.12)) if hz else (fx+n*.12,u+s*.05); bola(cx,cl,h*.5,.022,O)
        P(u-.44,u+.44,min(a,b)-.01,max(a,b)+.03,h,h+.07,rod,.01)
        # degrau e lampiao do lado de fora
        for k in range(2): v=fx-n*(.12+.30*k); a,b=sorted((v,v-n*.34)); P(u-.48,u+.48,a,b,-.12-.10*k,-.03-.09*k,capf,.02)
def hall():
    c,l=MP['envelope']; M=mogno(); O=latao()
    torno(c,l,0,[(.0,.0),(.42,0),(.44,.03),(.40,.07),(.20,.13),(.12,.20),(.10,.34),(.17,.44),(.13,.52),(.30,.58),(.34,.62),(0,.62)],M,48)
    torno(c,l,.62,[(0,0),(.98,0),(1.02,.025),(1.02,.055),(.98,.075),(0,.075)],M,72); torno(c,l,.695,[(0,0),(.90,0),(.90,.006),(0,.006)],tex('couro_v','leather_red_03',.8,tinta=None,ganho=.55,rug=.5),64); torno(c,l,.695,[(.90,0),(.915,.010),(.93,0)],O,72)
    envelope(c,l+.03,.703,1.12,.74)
    for a in(205,-25,155,25): 
        x,y=c+math.cos(math.radians(a))*.80,l-math.sin(math.radians(a))*.80; torno(x,y,.70,[(0,0),(.055,0),(.058,.01),(.02,.03),(.014,.07),(.024,.09),(.014,.11),(.036,.14),(.0,.14)],O,20); vela(x,y,.84,.13,.02,True,2.2)
    # quatro pedestais com escultura e vasos nas quinas, cordao de veludo
    P=tex('marm_cl','marble_01',3,ganho=1.1,sat=.5,rug=.25,relevo=0)
    for (x,y,q) in((c-2.62,l-2.12,'marble_bust_01'),(c+2.62,l-2.12,'marble_bust_01'),(c-2.62,l+2.12,None),(c+2.62,l+2.12,None)):
        caixa(x-.24,y-.24,x+.24,y+.24,0,.08,P,.015); caixa(x-.19,y-.19,x+.19,y+.19,.08,.50 if q else .30,P,.015); caixa(x-.23,y-.23,x+.23,y+.23,.50 if q else .30,.56 if q else .36,P,.015)
        if q: poe(q,x,y,.56,rot=0,alt=.55)
        else: poe('potted_plant_02',x,y,.36,rot=40*x,alt=.62)
    post=[]
    def pilar(x,y): torno(x,y,0,[(0,0),(.085,0),(.088,.015),(.03,.035),(.018,.06),(.018,.50),(.03,.52),(.018,.55),(.034,.58),(.0,.62)],O,20)
    V=tex('corda_v','velour_velvet',.3,ganho=.75,rug=.6,sheen=.5); hx,hy=2.62,2.12
    for y in(-hy,hy):
        xs=[-hx+.24,-.88,.88,hx-.24]; 
        for x in xs[1:3]: pilar(c+x,l+y)
        for a,b in zip(xs,xs[1:]): tubo([(c+a,-(l+y),.50),(c+a+(b-a)*.25,-(l+y),.37),(c+(a+b)/2,-(l+y),.33),(c+a+(b-a)*.75,-(l+y),.37),(c+b,-(l+y),.50)],.026,V)
    for x in(-hx,hx):
        ys=[-hy+.24,0,hy-.24]; pilar(c+x,l)
        for a,b in zip(ys,ys[1:]): tubo([(c+x,-(l+a),.50),(c+x,-(l+a+(b-a)*.25),.37),(c+x,-(l+(a+b)/2),.33),(c+x,-(l+a+(b-a)*.75),.37),(c+x,-(l+b),.50)],.026,V)
    ponto(c,l+.2,2.6,70,'ffd9a0',.35)
def alcapao(c,l):
    """passagem secreta: alcapao aberto, degraus de pedra e luz fria la de dentro; igual nos quatro comodos"""
    O=latao(); P=tex('pedra_p','stone_wall',1.0,ganho=1.0,sat=.5,relevo=.4); F=tex('tabua_a','wood_floor_worn',.9,ganho=1.05,rug=.5); E=ferro()
    for a in((c-AW-.02,l-AH,c-AW+.01,l+AH),(c+AW-.01,l-AH,c+AW+.02,l+AH),(c-AW,l-AH-.02,c+AW,l-AH+.01),(c-AW,l+AH-.01,c+AW,l+AH+.02)): caixa(*a,-1.1,-.005,P,0)
    caixa(c-AW,l-AH,c+AW,l+AH,-1.15,-1.05,P,0); n=5
    for i in range(n):
        w=2*AW/n; x1=c-AW+(i+1)*w; z=-.07-i*.135; caixa(c-AW+i*w,l-AH,x1,l+AH,-1.1,z,liso('degrau%d'%i,('c8c2b2','9a9788','6f7471','4b5a5e','33505a')[i],.75,varia=.15),.004)
        if i<n-1: caixa(x1-.030,l-AH,x1+.006,l+AH,z-.02,z+.008,liso('beira_deg','2a2018',.6),.003); caixa(x1-.046,l-AH,x1-.030,l+AH,z-.01,z+.007,O,.002)
    b=.055
    for a in((c-AW-b,l-AH-b,c-AW,l+AH+b),(c+AW,l-AH-b,c+AW+b,l+AH+b),(c-AW,l-AH-b,c+AW,l-AH),(c-AW,l+AH,c+AW,l+AH+b)): caixa(*a,-.01,.035,O,.010)
    # tampa aberta para o norte
    g=[caixa(-AW,0,AW,.03,0,.70,F,.006)]
    for i in range(1,5): g.append(caixa(-AW+i*2*AW/5-.004,.03,-AW+i*2*AW/5+.004,.034,0,.70,liso('fresta','120a06',.9),0))
    for z in(.14,.52): g.append(caixa(-AW+.03,.03,AW-.03,.055,z,z+.07,E,.005))
    k=torno(0,0,0,[(.050,-.01),(.062,0),(.050,.01),(.040,0),(.050,-.01)],O,24); k.location=(0,-.06,.40); k.rotation_euler=(math.pi/2,0,0); g.append(k)
    e=bpy.data.objects.new('tampa',None); PL.COL.objects.link(e); e.location=(c,-(l-AH-.02),.03); e.rotation_euler=(-.16,0,0)
    for o in g: o.parent=e
    ponto(c+.34,l+.05,-.46,2.6,'4fe0ff',.04); ponto(c+.10,l,.10,.7,'4fe0ff',.06)
def tap(nome,c,l,w,h,z=.012,ganho=.9,sat=.85,mist=None): plano(c-w/2,l-h/2,c+w/2,l+h/2,z,figura('tap_'+nome,f'{TX}/tap_{nome}.png',.95,ganho,sat*.9,sheen=.25,mist=mist),esp=.012)
# ---------------- comodos ----------------
def cozinha():
    fogao(1.45,12.60,3.05,13.34); bancada(-.45,12.60,1.42,13.28); bancada(3.08,12.60,3.95,13.28); bancada(-.45,13.28,.34,17.5,frente='L')
    poe('brass_pot_01',1.75,12.85,.935,alt=.27); poe('pot_enamel_01',2.3,13.12,.935,larg=.34,rot=20); poe('brass_pan_01',2.78,12.95,.935,s=1.15,rot=150); poe('vintage_electric_kettle',2.75,13.15,.94,alt=.22,rot=200) if False else None
    poe('jug_01',.35,12.85,.9,alt=.24,rot=-30); poe('ceramic_pot',.85,12.9,.9,larg=.42); poe('wooden_cutting_board',3.5,12.95,.9,s=1.1,rot=12); poe('croissant',3.45,12.95,.945,s=1.1,rot=40); poe('carrot_cake',-.1,13.05,.9,s=1.3)
    # pia de cobre
    caixa(-.34,15.22,.22,15.78,.90,.935,cobre(),.02); caixa(-.29,15.27,.17,15.73,.93,.938,liso('fundo_pia','3a1d10',.5,.6),.01); tubo([(-.38,-15.5,.9),(-.38,-15.5,1.12),(-.30,-15.5,1.20),(-.17,-15.5,1.16),(-.15,-15.5,1.08)],.016,latao())
    poe('metal_jug',-.28,13.75,.9,alt=.26); poe('wooden_bowl_02',0,16.62,.9,s=2.0); poe('food_pomegranate_01',0,16.62,.96,s=.9)
    M=tex('tampo_mesa','wood_floor_worn',1.3,ganho=1.2,rug=.45); mesa(1.62,14.62,3.58,15.68,.80,M,.07,.09,torneado=True)
    poe('wooden_bowl_01',2.6,15.33,.80,s=1.25); 
    for x,y,n in((2.55,15.30,'food_apple_01'),(2.66,15.38,'food_apple_01'),(2.62,15.24,'lemon'),(2.5,15.40,'lemon')): poe(n,x,y,.85,s=1.0,rot=x*900)
    poe('tea_set_01',2.0,15.45,.80,partes=[0],alt=.16) if False else None
    poe('wicker_basket_02',-.02,19.15,0,s=1.7,partes=[0]); poe('wicker_basket_01',.62,19.12,0,s=1.3,rot=8)
    for i in range(6): poe('yellow_onion',.50+.10*(i%3),19.06+.11*(i//3),.06,s=1.15,rot=i*50,tomba=(i*20,0))
    poe('wooden_crate_01',-.02,18.15,0,s=.85,rot=90); poe('wooden_stool_01',5.2,15.55,0,s=1.0)
    ponto(2.6,14.6,1.9,42,'ffd6a0',.25); ponto(1.0,17.6,1.9,26,'ffd6a0',.3); ponto(2.2,13.5,.7,5,'ff9a4a',.15); ponto(4.4,18,1.9,20,'ffd6a0',.3)
def jantar():
    tap('jantar',11.1,16.55,4.5,3.5,mist=('7d3a40',.50)); M=mogno(); mesa(9.72,15.72,12.48,16.98,.78,M,.06,.11,torneado=True)
    plano(9.66,16.22,12.54,16.50,.793,tex('trilho_m','rough_linen',1,tinta='e0cfae',sat=0,ganho=1.0,rug=.9),esp=.008)
    pr=liso('louca','e6dfcf',.18,coat=.5); O=latao()
    for x in(10.25,11.1,11.95):
        for y,s in((15.96,1),(16.75,-1)):
            torno(x,y,.785,[(0,0),(.09,0),(.155,.018),(.15,.022),(.09,.008),(0,.008)],pr,36); torno(x,y,.787,[(.140,.018),(.150,.0225),(.155,.018)],O,36); torno(x+.20,y-.04*s-.02,.785,[(0,0),(.035,0),(.006,.01),(.006,.07),(.035,.11),(.032,.16),(.028,.16),(.03,.11),(0,.075)],vidro(),18)
            for q in(-.19,.19): caixa(x+q*(1 if s>0 else -1)-.008+(0 if q<0 else -.03),y-.10,x+q*(1 if s>0 else -1)+.008+(0 if q<0 else -.03),y+.10,.785,.792,cromo(),.002)
        for y,r in((15.36,0),(17.36,180)): poe('dining_chair_02',x,y,0,rot=r,s=1.02)
    for x,r in((9.42,90),(12.80,-90)): poe('GreenChair_01',x,16.35,0,rot=r,s=.92)
    for x in(10.66,11.54): poe('brass_candleholders',x,16.36,.79,partes=[1],alt=.38) if len(INFO['brass_candleholders'])>1 else None; 
    for x in(10.66,11.54): ponto(x,16.36,1.45,8,'ffb261',.05)
    caixa(9.7,14.58,13.3,14.93,0,.72,M,.015); caixa(9.66,14.57,13.34,14.96,.72,.76,M,.01)
    for i in range(6): a=9.76+i*.59; caixa(a,14.93,a+.54,14.945,.08,.66,M,.01); bola(a+.27,14.955,.40,.016,O)
    poe('brass_vase_02',10.1,14.76,.76,alt=.30); poe('antique_ceramic_vase_01',12.9,14.76,.76,alt=.30); poe('brass_goblets',11.5,14.76,.76,s=.8)
    ponto(11.1,17.9,2.2,48,'ffc98a',.3); ponto(8.9,19.4,2.0,22,'ffc98a',.3); ponto(12.4,19.5,2.0,20,'ffc98a',.3)
def barril(c,l,z=0,deita=False,s=1.05,rot=0): return poe('wine_barrel_01',c,l,z,s=s,tomba=(90,0) if deita else (0,0),rot=rot)
def adega():
    for i in range(5):
        x=.42+i*.84; barril(x,22.15,.10,True,1.06,0)
        for y in(21.95,22.45): caixa(x-.36,y-.05,x+.36,y+.05,0,.16,nogueira(),.01)
        cil(x,22.66,0,0,.05,latao(),n=16,eixo='y',comp=.10).location.z=.34; cil(x,22.72,.30,.42,.016,latao(),n=10)
    adega_rack(-.46,23.15,.06,27.35,1.05)
    for x,r,s in((1.0,4,1.05),(2.15,-5,1.05),(3.35,3,1.05)): poe('wooden_crate_01',x,28.05,0,s=s,rot=r)
    barril(4.95,27.75,0,False,1.0); barril(5.85,27.65,0,False,1.0); barril(5.42,28.05,0,False,.96)
    poe('wooden_lantern_01',4.95,27.75,.87,alt=.40,rot=20); ponto(4.95,27.75,1.5,16,'ffab55',.06); poe('wine_bottles_01',5.85,27.65,.87,partes=[1],alt=.33); poe('wine_bottles_01',5.72,27.78,.87,partes=[2],alt=.33); poe('brass_goblets',5.95,27.82,.87,s=.55)
    caixa(6.05,23.0,6.4,23.6,0,.0,ferro()) if False else None
    poe('wooden_bucket_02',.55,28.05,0,s=.9) if False else None
    alcapao(*MP['salas'][2]['alcapao'])
    for x,y,w in((1.6,24.4,60),(4.6,24.4,60),(3.2,26.8,54),(5.9,26.2,24)): ponto(x,y,2.0,w,'ffcf98',.25)
def estufa():
    M=None; F=liso('caixilho','1f5a48',.4)
    def banc(c0,l0,c1,l1,h): 
        caixa(c0,l0,c1,l1,h-.05,h,tex('banc_m','wood_floor',1.2,ganho=1.15,rug=.7),.01)
        for x in(c0+.06,c1-.06):
            for y in(l0+.06,l1-.06): caixa(x-.025,y-.025,x+.025,y+.025,0,h-.05,F,.004)
    banc(.62,-.40,5.38,.12,.62); banc(.62,.12,5.38,.58,.34); banc(-.40,.72,.08,4.35,.55); banc(.08,.72,.50,4.35,.30)
    R=random.Random(7); PT=tex('barro','terracotta_floor_tiles',3,tinta=None,ganho=1.9,sat=.9,rug=.8,relevo=0); TE=liso('terra','2a1a10',1)
    def vaso(x,y,z,r=.13,h=.20): torno(x,y,z,[(0,0),(r*.68,0),(r*.9,h*.8),(r*1.08,h*.8),(r*1.08,h),(r*.9,h),(r*.86,h*.86),(0,h*.86)],PT,24); cil(x,y,z+h*.80,z+h*.88,r*.85,TE,n=20); return z+h*.86
    esp=[('potted_plant_01',None,.95),('potted_plant_02',None,.62),('calathea_orbifolia_01',[0],.46),('anthurium_botany_01',[0],.48),('anthurium_botany_01',[2],.44),('fern_02',[0],.34),('fern_02',[1],.34),('calathea_orbifolia_01',[1],.42),('anthurium_botany_01',[1],.45)]
    def planta(x,y,z,i,k=1):
        n,p,a=esp[i%len(esp)]; 
        if p is None: poe(n,x,y,z,rot=R.uniform(0,360),alt=a*k); return
        zz=vaso(x,y,z,.13*k**.5,.18*k**.5); poe(n,x,y,zz-.02,partes=p,alt=a*k,rot=R.uniform(0,360))
    flor=lambda x,y,z,n,p,k:(vaso(x,y,z,.11,.14),[poe(n,x+R.uniform(-.06,.06),y+R.uniform(-.05,.05),z+.11,partes=[q],s=k,rot=R.uniform(0,360)) for q in p])
    for i,x in enumerate((.85,1.35,1.95,2.5,3.1,3.65,4.25,4.75,5.2)): planta(x,-.14+.05*(i%2),.62,(0,3,5,1,2,0,7,3,1)[i],1.45)
    for i,x in enumerate((.85,1.3,1.75,2.2,2.65,3.1,3.55,4.0,4.45,4.9,5.2)): (planta(x,.36,.34,(6,8,4,2,5,3)[i%6],.95) if i%2==0 else flor(x,.38,.34,('flower_gazania','flower_gazania','periwinkle_plant')[i%3],(0,1,2,3),1.5))
    for i,y in enumerate((.95,1.45,2.0,2.55,3.1,3.6,4.1)): planta(-.16,y,.55,(1,5,0,3,6,2,1)[i],1.35)
    for i,y in enumerate((1.0,1.45,1.9,2.35,2.8,3.25,3.7,4.15)): (planta(.28,y,.30,(8,2,6,4,5)[i%5],.85) if i%2 else flor(.30,y,.30,('flower_gazania','periwinkle_plant','flower_gazania')[i%3],(1,3,4),1.5))
    for x,y,k in((5.85,1.05,1.0),): 
        torno(x,y,0,[(0,0),(.26,0),(.36,.34),(.40,.36),(.40,.42),(.33,.42),(.31,.36),(0,.36)],PT,36); poe('pachira_aquatica_01',x,y,.34,partes=[7],alt=1.35,rot=30)
    poe('potted_plant_02',6.0,1.80,0,alt=.75,rot=90); poe('watering_can_metal_01',5.35,1.25,0,s=1.1,rot=60)
    fonte(3,2,0,.80); alcapao(*MP['salas'][3]['alcapao'])
    for x,y in((.15,5.25),): pass
    for i,(x,y,k) in enumerate(((6.22,4.05,.8),(6.24,4.55,.7),(6.22,5.1,.8))): planta(x,y,0,(3,2,0)[i],k*1.1)
    for i,(x,y) in enumerate(((3.72,6.24),(5.15,6.26),(2.42,6.33))): (planta(x,y,0,(5,3,6)[i],(.8,.7,.6)[i]))
    flor(.72,6.28,0,'flower_gazania',(0,1,3),1.5); flor(3.95,6.3,0,'periwinkle_plant',(0,2),1.2); poe('planter_box_02',.02,4.95,0,s=.0001) if False else None
    poe('watering_can_metal_01',.05,4.85,0,s=1.5,rot=200); poe('wooden_bucket_01',5.45,.95,0,s=.8) if False else None; poe('trowel_01',.35,5.35,0,s=1.0,rot=30)
    # cordao de luzes
    pts=[(.6,-.40,1.22),(2.2,-.40,1.16),(3.8,-.40,1.16),(5.4,-.40,1.22)]; 
    for a,b in zip(pts,pts[1:]):
        for i in range(5): t=i/5; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t; bola(x,y-.05,a[2]+(b[2]-a[2])*t-.10*math.sin(math.pi*t),.028,liso('gota','ffd890',.4,emite=14))
    ponto(1.6,1.0,1.6,22,'ffe2b0',.15); ponto(4.6,1.0,1.6,22,'ffe2b0',.15); ponto(3,4.4,2.4,48,'e9ffe0',.4); ponto(3,1.6,1.25,8,'9ff0e0',.1)
def biblioteca():
    tap('biblio',17.72,4.15,3.75,3.2,mist=('2f6b4c',.35)); estante(14.56,-.43,21.44,-.05,1.55,'S',5,3); estante(21.06,-.02,21.43,4.95,1.25,'O',4,5); estante(14.57,-.02,14.92,2.2,1.05,'L',3,6)
    for x in(15.6,17.2,19.4,20.6): pilha(x,-.24,1.60,3,int(x*10))
    poe('marble_bust_01',18.2,-.24,1.58,alt=.42); poe('lion_head',16.4,-.24,1.58,alt=.34); poe('mantel_clock_01',20.0,-.24,1.58,s=1.3)
    for y in(.6,1.9,3.2,4.3): pilha(21.24,y,1.28,2,int(y*17),30)
    # escada de mao encostada
    E=carvalho(); 
    for s in(-1,1): tubo([(17.0+s*.19,-.78,0),(17.0+s*.17,-.02,1.52)],.022,E)
    for i in range(6): t=(i+.6)/6.4; tubo([(17.0-.19,-(.78-.76*t),1.52*t),(17.0+.19,-(.78-.76*t),1.52*t)],.016,E)
    mesa(17.34,1.72,19.46,2.72,.78,mogno(),.06,.09,torneado=True); caixa(17.50,1.86,19.30,2.58,.778,.784,tex('couro_mv','leather_white',.8,tinta='2f6b4a',ganho=1.1,rug=.5),.002)
    banqueiro(18.42,1.92,.78,0,9); livro_aberto(18.45,2.36,.785,6,1.25); z=pilha(17.6,1.95,.785,3,4); pilha(19.22,1.92,.785,2,9); poe('magnifying_glass_01',18.85,2.48,.79,s=.9,tomba=(90,0),rot=30)
    poe('GreenChair_01',18.4,1.28,0,rot=0,s=.9)
    poe('ArmChair_01',20.5,6.75,0,rot=-145,s=1.12); abajur(21.15,6.15,0,.95,w=18,pe=1.05); globo(21.02,7.15,0,.20) if False else None; globo(19.72,7.05,0,.22)
    alcapao(*MP['salas'][4]['alcapao'])
    ponto(18.3,2.6,2.2,70,'ffd5a0',.3); ponto(15.8,1.6,1.9,34,'ffd5a0',.25); ponto(18,5.6,2.1,62,'ffd5a0',.3); ponto(20.3,3.4,1.9,32,'ffd5a0',.25)
def escritorio():
    tap('escrit',18.75,11.55,5.3,3.5,mist=('2c6a72',.38)); estante(18.95,8.60,21.42,8.93,.72,'S',2,12); 
    for x in(19.4,20.9): pilha(x,8.76,.75,2,int(x*7))
    poe('bronze_shark_statue',20.15,8.76,.75,s=.5) if 'bronze_shark_statue' in INFO else None
    M=mogno(); z=.78
    for a,b in((18.94,19.50),(20.50,21.06)):
        caixa(a,9.68,b,10.62,.06,z-.06,M,.012)
        for k in range(3): caixa(a+.04,10.62,b-.04,10.645,.10+k*.20,.27+k*.20,M,.01); bola((a+b)/2,10.655,.185+k*.20,.016,latao())
    caixa(19.5,9.68,20.5,9.74,.2,z-.06,M,.008); caixa(18.86,9.60,21.14,10.70,z-.06,z,M,.018); caixa(19.0,9.74,21.0,10.56,z,z+.005,tex('couro_mt','leather_white',.8,tinta='2c5f68',ganho=1.1,rug=.5),.002)
    banqueiro(20.02,9.86,z,0,9); 
    for i in range(3): o=caixa(-.10,-.14,.10,.14,0,.004,liso('papel','efe6cf',.8),0); o.location=(19.98+i*.07,-(10.32-i*.03),z+.006+i*.004); o.rotation_euler[2]=.2-i*.25
    # telefone de disco
    P=preto(); t=(20.86,9.88); caixa(t[0]-.10,t[1]-.085,t[0]+.10,t[1]+.085,z,z+.07,P,.03); cil(t[0],t[1]+.02,z+.07,z+.085,.055,latao(),n=24); tubo([(t[0]-.13,-(t[1]-.03),z+.12),(t[0]-.07,-(t[1]-.03),z+.15),(t[0]+.07,-(t[1]-.03),z+.15),(t[0]+.13,-(t[1]-.03),z+.12)],.022,P)
    pilha(19.12,9.84,z,2,41); poe('mid_century_lounge_chair',20.0,9.30,0,rot=0,s=.80)
    poe('sofa_02',16.05,12.48,0,rot=90,s=1.02); poe('throw_pillows_01',16.0,11.95,.40,partes=[0],s=.75,rot=80) if False else None
    globo(15.98,9.02,0,.24)
    ponto(20,10.9,2.1,40,'ffcb8c',.3); ponto(17.4,11.0,2.1,32,'ffcb8c',.3); ponto(19.2,12.7,2.1,26,'ffcb8c',.3); ponto(16.2,12.6,1.7,10,'ffcb8c',.2)
def musica():
    disco(3.15,10.45,1.85,.012,figura('tap_musica',f'{TX}/tap_musica.png',.95,.95,.8,sheen=.25,mist=('5a4f9c',.35))); piano(-.34,7.78,1.98,10.10); poe('WoodenTable_02',.82,10.44,0,larg=.46,esc=(1,1,1.05))
    gt=(4.86,8.10); torno(*gt,0,[(0,0),(.24,0),(.25,.02),(.05,.06),(.04,.30),(.06,.34),(.30,.37),(.30,.40),(0,.40)],mogno(),36); gramofone(*gt,.40,.88,25)
    harpa(.02,11.95,0,1.2,-30); 
    for x,y,r in((5.25,11.0,-60),): pass
    ponto(.9,9.0,1.9,30,'ffd29a',.25); ponto(3.4,9.0,2.0,30,'ffd29a',.3); ponto(2.0,11.4,2.0,28,'ffd29a',.3); ponto(4.6,11.4,1.9,22,'ffd29a',.3)
def jogos():
    tap('jogos',17.95,16.05,5.3,3.3,mist=('8a4f22',.35)); sinuca(16.32,14.72,19.68,16.53)
    R=mogno(); caixa(15.95,13.58,18.5,13.66,.10,.48,R,.008)
    for i in range(6): x=16.15+i*.42; taco((x,13.72,.06),(x+.03,13.69,.50)) if False else None
    # bar
    caixa(20.72,13.68,21.42,14.05,0,.80,R,.012); caixa(20.45,13.95,21.0,16.68,0,.86,R,.015); caixa(20.38,13.88,21.06,16.74,.86,.92,tex('tampo_bar','slab_tiles',2,rug=.12,relevo=0),.014); tubo([(20.34,-14.0,.30),(20.34,-16.66,.30)],.02,latao())
    for i in range(5): a=14.02+i*.53; caixa(20.43,a,20.46,a+.47,.12,.78,R,.01)
    cs=['7a3a10','1c4a2a','b06a1c','5a1420','d9c27a','204a6a']
    for i in range(6): garrafa(20.80,14.15+i*.22,.92,cs[i],1.0)
    for i in range(4): torno(20.58,15.75+i*.20,.92,[(0,0),(.035,0),(.04,.10),(.036,.10),(.032,.01),(0,.01)],vidro(),16)
    estante_b=[garrafa(21.2,13.86+0*i,.80,cs[(i+2)%6],.9) for i in range(1)]
    for y in(14.75,15.75): poe('bar_chair_round_01',20.08,y,0,s=.92)
    # carteado
    cx,cy=20.42,18.95; torno(cx,cy,0,[(0,0),(.30,0),(.30,.03),(.08,.10),(.07,.5),(.20,.62),(0,.62)],R,32); torno(cx,cy,.62,[(0,0),(.60,0),(.64,.02),(.64,.05),(.60,.07),(.54,.07),(.54,.058),(0,.058)],R,64); cil(cx,cy,.675,.682,.54,tex('feltro2','scuba_suede',1.2,tinta=(1,.25,.22,1),ganho=1.6,sat=.3,rug=.95,relevo=.05),n=64)
    Rn=random.Random(5); ca=liso('cartab','fdfaf0',.5); cv=liso('cartav','a3222a',.5)
    for i,a in enumerate((200,340,90)):
        for k in range(3): o=caixa(-.045,-.065,.045,.065,0,.003,ca if k else cv,.002); b=math.radians(a); o.location=(cx+math.cos(b)*.36+k*.05*math.sin(b),-cy+math.sin(b)*.36-k*.05*math.cos(b),.684+k*.003); o.rotation_euler[2]=b+math.pi/2+(k-1)*.22
    for i in range(5): cil(cx+Rn.uniform(-.12,.12),cy+.05+Rn.uniform(-.1,.12),.684,.684+.012*Rn.randint(2,6),.030,liso('ficha%d'%(i%3),('d7322f','2453b8','f2c21b')[i%3],.4),n=20)
    for a,r in((180,90),(0,-90),(270,180)): b=math.radians(a); poe('gallinera_chair',cx+math.cos(b)*.80,cy-math.sin(b)*.80,0,rot=r,s=.80)
    ponto(17.2,15.6,2.2,38,'ffe2ae',.25); ponto(18.9,15.6,2.2,38,'ffe2ae',.25); ponto(20.3,18.4,1.9,26,'ffc98a',.2); ponto(16.8,18.9,2.1,34,'ffc98a',.3); ponto(20.9,15.3,1.7,10,'ffc98a',.1)
def estar():
    tap('estar',10.5,3.55,4.7,4.9,mist=('96352c',.38)); lareira(10.7,-.43,w=2.5,h=1.5)
    poe('fancy_picture_frame_01',10.7,-.10,1.02,larg=.95) ; poe('brass_candleholders',9.85,-.05,1.03,partes=[0],alt=.34); poe('brass_candleholders',11.55,-.05,1.03,partes=[0],alt=.34); poe('mantel_clock_01',10.7,-.02,1.03,s=.95) if False else None
    poe('sofa_03',8.12,2.30,0,rot=90,larg=2.35); poe('ArmChair_01',12.88,1.45,0,rot=-80,s=1.02); poe('ArmChair_01',12.88,2.50,0,rot=-100,s=1.02)
    mesa(10.02,1.62,11.58,2.50,.40,mogno(),.05,.07,torneado=True); poe('tea_set_01',10.8,2.25,.40,s=.5) if False else None; 
    poe('vintage_grandfather_clock_01',8.22,-.20,0,alt=1.75); poe('round_wooden_table_02',13.0,.35,0,s=.72); abajur(13.0,.35,.54,1.05,w=18,pe=.34); poe('potted_plant_01',7.9,.55,0,alt=.9) if False else None
    estante(12.15,-.43,12.62,-.15,1.05,'S',3,31) if False else None
    poe('fancy_picture_frame_02',9.0,-.34,.55,larg=.42); poe('hanging_picture_frame_03',12.4,-.36,.62,alt=.45); poe('Ottoman_01',9.35,1.95,0,s=.62,rot=90) if False else None
    ponto(10.5,3.6,2.4,58,'ffc283',.35); ponto(9.0,5.8,2.1,26,'ffc283',.3); ponto(12,5.8,2.1,26,'ffc283',.3)
def suite():
    tap('suite',18.5,25.75,4.55,4.1,mist=('c98d9d',.55)); cama(18.45,21.76,20.95,24.62); poe('ClassicNightstand_01',18.02,21.95,0,s=.82); abajur(18.02,21.95,.57,.8,w=11,pe=.28,cup='f7d9d6')
    poe('ClassicConsole_01',21.08,26.1,0,rot=-90,s=1.05,esc=(1,.85,.80)); o=poe('ornate_mirror_01',21.40,26.1,.80,rot=-90,alt=.80); poe('brass_vase_01',21.12,25.5,.80,alt=.3); poe('brass_vase_03',21.02,26.5,.80,alt=.16); poe('tea_set_01',21.05,26.15,.80,partes=[1],s=.9) if False else None
    poe('WoodenTable_02',20.55,26.1,0,larg=.40) if False else None
    banco_est(16.7,27.72,19.4,28.42,.50,tex('banco_t','velour_velvet',.9,ganho=1.0,rug=.7,sheen=.6)); alcapao(*MP['salas'][9]['alcapao'])
    ponto(17.2,23.4,2.1,34,'ffd0b0',.3); ponto(18.6,26.2,2.3,50,'ffd0b0',.35); ponto(16,26.6,2.0,22,'ffd0b0',.3); ponto(20.7,26.1,1.7,10,'ffd0b0',.1)
def bomba(c,l):
    V=liso('bomba_v','b3141c',.22,coat=1); K=liso('bomba_c','f0e6cf',.3,coat=.5); O=latao()
    torno(c,l,0,[(0,0),(.21,0),(.21,.05),(.165,.07),(.155,.60),(.175,.63),(.175,.80),(.12,.84),(0,.84)],V,40); torno(c,l,.84,[(0,0),(.06,0),(.06,.03),(.11,.06),(.13,.13),(.10,.20),(0,.23)],liso('bomba_g','fff3d6',.3,emite=1.4),32)
    o=cil(c,l,0,.02,.115,K,n=36,eixo='y',comp=.02); o.location=(c,-(l+.168),.71); tubo([(c+.17,-l,.55),(c+.26,-(l+.02),.35),(c+.24,-(l+.05),.14),(c+.18,-(l+.06),.30),(c+.17,-(l+.03),.45)],.018,preto()); caixa(c-.08,l+.15,c+.08,l+.165,.25,.45,O,.01)
def garagem():
    am=liso('tinta_am','e8b32a',.6)
    for a in((10.98,24.20,11.04,28.45),(13.20,24.20,13.26,28.45),(10.98,24.20,13.26,24.26)): caixa(*a,0,.004,am,0)
    carro(12.12,24.36,1.02)
    M=tex('tampo_g','wood_table_large',1.3,ganho=1.1,rug=.6); mesa(7.56,23.92,8.16,26.78,.86,M,.07,.08); caixa(7.60,24.0,8.1,26.7,.25,.28,M,.006)
    poe('metal_toolbox',7.80,24.10,.86,s=.9,rot=90); poe('metal_tool_chest',7.84,24.55,.28,s=.75,rot=90); poe('metal_jerrycan',7.84,25.3,.28,alt=.42,rot=90); poe('small_oil_can_01',7.84,26.55,.86,s=1) if 'small_oil_can_01' in INFO else None
    poe('metal_jerrycan',7.86,25.75,.28,alt=.42,rot=80); poe('handsaw_wood',7.85,25.0,.86,s=.7,rot=10,tomba=(0,90)); poe('pipe_wrench',7.85,25.95,.86,s=.8,tomba=(90,0),rot=60)
    for i in range(3): poe('old_tyre',13.08,22.95,i*.18,larg=.66,tomba=(90,0),rot=i*30)
    poe('barrel_03',13.10,23.66,0,alt=.80,rot=40); poe('tool_cart',10.72,22.80,0,s=.62); poe('metal_toolbox',10.72,22.80,.57,s=.70,rot=10); bomba(10.06,22.80)
    for i,(x,y,t) in enumerate(((13.36,25.0,86),(13.36,27.4,86))): poe('old_tyre',x,y,0,larg=.62,rot=90,tomba=(0,0))
    poe('cross_pein_hammer',7.95,24.85,.86,s=.9,tomba=(90,0),rot=70); poe('metal_jerrycan',7.72,28.22,0,alt=.44,rot=75); poe('tire_pump',7.68,22.72,0,alt=.55,rot=30)
    pl=caixa(7.545,24.0,7.57,26.7,.90,1.55,tex('painel_f','wood_table_large',1,ganho=.9,rug=.7),.006)
    for i in range(7): y=24.25+i*.37; poe(('pipe_wrench','cross_pein_hammer','handsaw_wood')[i%3],7.60,y,1.02,alt=(.42,.34,.20)[i%3],rot=90,tomba=(0,0))
    ponto(9.4,24.4,2.2,62,'ffeccc',.3); ponto(9.4,27.2,2.2,62,'ffeccc',.3); ponto(12.1,26.0,2.6,60,'ffeccc',.35); ponto(12.1,29.0,.8,6,'fff0c8',.2)
def corredor():
    for c,l,w in((6.5,8.5,20),(6.5,12,26),(6.5,16,26),(6.5,19.8,24),(2.5,20.5,30),(10.5,8,22),(14.5,7,26),(14.5,11,26),(18.5,8,22),(10.5,14,22),(14,17.5,20),(11,21.5,34),(18,21,24),(7,25,20),(14,25,20),(7,2.5,20),(14,2,20),(3,7,22)): ponto(c,l,1.9,w*.8,'ffdcae',.35)
def jardim():
    G=tex('grama','grass_ground',3.5,tinta=(.30,.66,.74,1),ganho=1.35,rug=.28,relevo=.6,mundo=True); 
    for a in((-9,-9,C+8,-.55),(-9,L-.45,C+8,L+8),(-9,-.55,-.55,L-.45),(C-.45,-.55,C+8,L-.45),(-.55,-.55,.5,.5),(5.5,-.55,6.5,.5),(-.55,5.5,.5,6.5)): PL.plano(*a,-.25 if a[2]-a[0]>1.1 or a[3]-a[1]>1.1 else -.02,G,'grama',esp=0)
    R=random.Random(11); cs={}
    def moita(x,y,a,n=None):
        q=R.choice([('shrub_02',[0]),('shrub_02',[1]),('shrub_02',[2]),('fern_02',[0]),('fern_02',[1]),('celandine_01',[0])]) if n is None else n
        poe(q[0],x,y,-.27,partes=q[1],alt=a,rot=R.uniform(0,360))
    livre=lambda x,y:all(not(abs(x-c)<.7 and abs(y-l)<1.9 or abs(y-l)<.7 and abs(x-c)<1.9) for c,l in MP['inicio'])
    x=-1.2
    while x<C+.3:
        for y,a in((-1.0,.45),(-1.55,.7),(L-.05,.28),(L+.25,.42)):
            xx=x+R.uniform(-.2,.2); 
            if livre(xx,y): moita(xx,y+R.uniform(-.1,.1),a*R.uniform(.8,1.2))
        x+=.42
    y=-1
    while y<L+.3:
        for x,a in((-.95,.36),(C-.05,.36)):
            yy=y+R.uniform(-.15,.15)
            if livre(x,yy): moita(x+R.uniform(-.1,.1),yy,a*R.uniform(.8,1.2))
        y+=.45
    for x,y in((0,-.3),(6,-.35),(0,6)): [moita(x+R.uniform(-.3,.3),y+R.uniform(-.1,.45),R.uniform(.35,.55)) for _ in range(6)]
    # lampioes do jardim
    for c,l in((5.6,-.95),(15.4,-.95) ): pass
TRATA.update({'anthurium_botany_01':dict(ganho=1.5),'calathea_orbifolia_01':dict(ganho=1.5),'potted_plant_01':dict(ganho=1.4),'potted_plant_02':dict(ganho=1.4),'flower_gazania':dict(ganho=1.4),'periwinkle_plant':dict(ganho=1.4),'shrub_02':dict(ganho=1.15,tinta='8fd8d8'),'fern_02':dict(ganho=1.0),'celandine_01':dict(ganho=.8,tinta='9fdcd8'),'sofa_03':dict(ganho=1.3,tinta='c9805a'),'ArmChair_01':dict(ganho=.9,tinta='4f8f86'),'dining_chair_02':dict(ganho=1.5),'pachira_aquatica_01':dict(ganho=1.2),'wine_barrel_01':dict(ganho=1.25)})
def monta():
    nova(); grupo('casa'); fundo(); paredes(); hall()
    for f in(cozinha,jantar,adega,estufa,biblioteca,escritorio,musica,jogos,estar,suite,garagem): grupo(f.__name__); f()
    grupo('luzes'); corredor(); jardim()
def luz():
    mundo('8fa4c8',.55)
    area((-9,6,26),(10.5,-14,0),5200,9,'ffeeda')        # chave: alto, a esquerda
    area((34,-30,20),(10.5,-14,0),900,12,'7fa8ff')       # contraluz fria
def camera():
    cam=bpy.data.cameras.new('cam'); cam.type='ORTHO'; o=bpy.data.objects.new('cam',cam); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o
    e=math.radians(62); cc=(I['w']/2-I['x0'])/I['dx']; ll=(I['h']/2-I['y0'])/I['dy']; cam.ortho_scale=max(I['w'],I['h'])/I['dx']; cam.clip_end=200
    o.location=(cc,-ll-60*math.cos(e),60*math.sin(e)); o.rotation_euler=(math.pi/2-e,0,0)
if __name__=='__main__':
    a=sys.argv; sai=a[1]; esc=float(a[2]) if len(a)>2 else .25; am=int(a[3]) if len(a)>3 else 24
    monta(); luz(); camera(); motor(round(I['w']*esc),round(I['h']*esc),am,.03 if am<100 else .012,exp=.58); s=bpy.context.scene; r=s.render
    if len(a)>4 and a[4]!='-':
        c0,l0,c1,l1=map(float,a[4].split(',')); r.use_border=True; r.use_crop_to_border=True; px=lambda c:(I['x0']+c*I['dx'])/I['w']; py=lambda l:1-(I['y0']+l*I['dy'])/I['h']
        r.border_min_x,r.border_max_x=px(c0-.5),px(c1+.5); r.border_min_y,r.border_max_y=py(l1+.6),py(l0-.9)
    if len(a)>5: f0,f1=map(float,a[5].split(',')); r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x=0,1; r.border_min_y,r.border_max_y=f0,f1
    if os.environ.get('SALVA'): bpy.ops.wm.save_as_mainfile(filepath=TR+'/mapa.blend',compress=True)
    r.filepath=sai; bpy.ops.render.render(write_still=True)
