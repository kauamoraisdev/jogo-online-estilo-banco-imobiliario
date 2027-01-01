# Cartas de comodo: cada comodo visto de dentro, clima de filme de misterio.
# uso: python3 planta_salas.py saida_sem_extensao lista(0,3,5|todas) [altura 960] [amostras 160]
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from planta_lib import *; from planta_pecas import *
import planta_lib as PL
# coordenadas: c = esquerda(-)/direita(+), l = profundidade (0 = parede do fundo, cresce para a camera), z = altura em metros
def cam(c,l,z,alvo,mm=28,f=0,foc=None):
    k=bpy.data.cameras.new('cam'); k.lens=mm; k.sensor_fit='VERTICAL'; k.sensor_height=36; o=bpy.data.objects.new('cam',k); bpy.context.scene.collection.objects.link(o); o.location=(c,-l,z); a=Vector((alvo[0],-alvo[1],alvo[2])); o.rotation_euler=(a-o.location).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
    if f: k.dof.use_dof=True; k.dof.aperture_fstop=f; q=foc or alvo; k.dof.focus_distance=(Vector((q[0],-q[1],q[2]))-o.location).length
def nevoa(d,w=8,p=10,h=6,cor='ffffff',an=.35):
    m=bpy.data.materials.new('nevoa'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=PL._no(t,'ShaderNodeOutputMaterial'); v=PL._no(t,'ShaderNodeVolumePrincipled') ; v.inputs['Density'].default_value=d; v.inputs['Anisotropy'].default_value=an; v.inputs['Color'].default_value=H(cor); t.links.new(v.outputs[0],o.inputs['Volume'])
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,p,h),verts=bm.verts); b=PL._bm('nevoa',bm,m); b.location=(0,-p/2+.5,h/2-.1); bpy.context.scene.cycles.volume_bounces=0; bpy.context.scene.cycles.volume_step_rate=2; return b
def papel(ch,cor,esc=.8,f=.72): return tex(ch,'quatrefoil_jacquard_fabric',esc,ganho=2.2,sat=0,mist=(cor,f),rug=.7,relevo=.25)
def casca(w,d,h,par,chao,lambri=None,teto=None,corn=True,alt_l=1.0,lados=(1,1),rod=None):
    """caixa do comodo: fundo, lados, piso, forro, lambri e cimalha"""
    caixa(-w/2,-.0,w/2,d,-.05,0,chao,0,'piso'); caixa(-w/2,-.15,w/2,0,0,h,par,0); 
    if lados[0]: caixa(-w/2-.15,-.15,-w/2,d,0,h,par,0)
    if lados[1]: caixa(w/2,-.15,w/2+.15,d,0,h,par,0)
    caixa(-w/2-.15,-.15,w/2+.15,d,h,h+.1,teto or liso('forro','d9ccb0',.8),0)
    L=lambri or rod
    if lambri:
        caixa(-w/2,0,w/2,.03,0,alt_l,lambri,0); caixa(-w/2,0,w/2,.06,alt_l,alt_l+.05,lambri,.01)
        for s,ok in((-1,lados[0]),(1,lados[1])):
            if ok: a=sorted((s*w/2,s*(w/2-.03))); caixa(a[0],0,a[1],d,0,alt_l,lambri,0); a=sorted((s*w/2,s*(w/2-.06))); caixa(a[0],0,a[1],d,alt_l,alt_l+.05,lambri,.01)
        n=max(2,round(w/.62)); e=w/n
        for i in range(n): moldura(-w/2+e*(i+.5),.03,alt_l*.52,e*.74,alt_l*.66,lambri)
        for s,ok in((-1,lados[0]),(1,lados[1])):
            if ok:
                for i in range(round(d/.62)): moldura(s*(w/2-.03),.31+i*.62,alt_l*.52,.46,alt_l*.66,lambri,lado=s)
    if L:
        caixa(-w/2,0,w/2,.05,0,.16,L,.012)
        for s,ok in((-1,lados[0]),(1,lados[1])):
            if ok: a=sorted((s*w/2,s*(w/2-.05))); caixa(a[0],0,a[1],d,0,.16,L,.012)
    if corn:
        g=liso('gesso','e9dfc8',.6)
        for k,(r,z) in enumerate(((.16,.05),(.11,.10),(.06,.16))):
            caixa(-w/2,0,w/2,r,h-z,h-z+.055,g,.012)
            for s,ok in((-1,lados[0]),(1,lados[1])):
                if ok: a=sorted((s*w/2,s*(w/2-r))); caixa(a[0],0,a[1],d,h-z,h-z+.055,g,.012)
def moldura(c,l,z,w,h,m,lado=0,e=.022,p=.018):
    for a in((-w/2,-h/2,w/2,-h/2+e),(-w/2,h/2-e,w/2,h/2),(-w/2,-h/2,-w/2+e,h/2),(w/2-e,-h/2,w/2,h/2)):
        if lado==0: caixa(c+a[0],l,c+a[2],l+p,z+a[1],z+a[3],m,.005)
        else: x=sorted((c,c-lado*p)); caixa(x[0],l+a[0],x[1],l+a[2],z+a[1],z+a[3],m,.005)
def ceu_lua(c,l,z,w,h,lua=None,forca=1.3,cor=('0c1a38','3f6aa8'),esc=1.3):
    """fundo de noite atras da janela"""
    m=bpy.data.materials.new('noite'); m.use_nodes=True; t=m.node_tree; Lk=t.links.new; t.nodes.clear(); o=PL._no(t,'ShaderNodeOutputMaterial'); e=PL._no(t,'ShaderNodeEmission'); e.inputs[1].default_value=forca; Lk(e.outputs[0],o.inputs[0])
    g=PL._no(t,'ShaderNodeTexCoord'); n=PL._no(t,'ShaderNodeTexNoise',Scale=esc,Detail=7.); Lk(g.outputs['Object'],n.inputs['Vector']); r=PL._no(t,'ShaderNodeValToRGB'); Lk(n.outputs[0],r.inputs[0]); q=r.color_ramp.elements; q[0].position=.35; q[0].color=H(cor[0]); q[1].position=.72; q[1].color=H(cor[1]); Lk(r.outputs[0],e.inputs[0])
    quadro(c,-l,z,w,h,m); 
    if lua: o=bola(lua[0],l+.05,lua[1],lua[2],liso('lua','dfe8f6',1,emite=1.9,varia=.35))
def janela(c,l,z0,w,h,mc=None,arco=False,nx=2,nz=4,luz=120,cor='8fb4ff',chuva=True,peitoril=True,lua=None,fundo=1.1):
    """janela na parede do fundo com luar entrando"""
    l+=.15; m=mc or liso('caixilho_b','ece4d2',.45); ceu_lua(c,l-.14,z0+h/2,w,h,None,fundo); v=liso('vid_j','cfe0ff',.03,alfa=.12,coat=1); caixa(c-w/2,l-.07,c+w/2,l-.06,z0,z0+h,v,0)
    for s in(-1,1): caixa(c+s*w/2-.05,l-.10,c+s*w/2+.05,l+.05,z0-.05,z0+h+.05,m,.012)
    caixa(c-w/2-.10,l-.10,c+w/2+.10,l+.07,z0+h,z0+h+.10,m,.015); 
    if peitoril: caixa(c-w/2-.12,l-.10,c+w/2+.12,l+.14,z0-.09,z0,m,.015)
    for i in range(1,nx): x=c-w/2+w*i/nx; caixa(x-.022,l-.085,x+.022,l-.02,z0,z0+h,m,.006)
    for i in range(1,nz): z=z0+h*i/nz; caixa(c-w/2,l-.085,c+w/2,l-.03,z-.014,z+.014,m,.006)
    if chuva:
        R=random.Random(int(c*10)+5); g=liso('gota_ch','dfeaff',.02,coat=1,emite=.35)
        for i in range(int(90*w*h/2)): x,z=c+R.uniform(-.48,.48)*w,z0+R.uniform(.02,.98)*h; b=bola(x,l-.052,z,R.uniform(.005,.012),g); b.scale=(1,.4,R.uniform(1,3.5))
    if luz: area((c,-l+.02,z0+h*.55),(c,-l-3,z0-.6),luz,w*.9,cor,h*.9).visible_camera=False
def cortinas(c,l,w,z1,mat,aberta=.55,z0=0,n=5):
    b=w/2+.18; f=w*(1-aberta)/2+.18
    for s in(-1,1): a=sorted((c+s*b,c+s*(b-f))); cortina(a[0],a[1],-(l+.29),z0,z1,mat,.045,n)
    tubo([(c-b-.12,-(l+.29),z1+.02),(c+b+.12,-(l+.29),z1+.02)],.025,latao()); [bola(c+s*(b+.14),l+.29,z1+.02,.045,latao()) for s in(-1,1)]
def telas(n,c,l,z,w,rot=0,s=1): return poe(n,c,l,z,rot=rot,larg=w)
def lustre(c,l,z,nome='Chandelier_01',w=1.1,f=60,cor='ffc27a'):
    poe(nome,c,l,z,larg=w); ponto(c,l,z+.45,f,cor,.25)
def xadrez(ch,a,b,n=.5,rug=.14):
    if ch in PL._mats: return PL._mats[ch]
    m=bpy.data.materials.new(ch); m.use_nodes=True; t=m.node_tree; p=t.nodes['Principled BSDF']; g=PL._no(t,'ShaderNodeNewGeometry'); x=PL._no(t,'ShaderNodeTexChecker'); x.inputs['Scale'].default_value=1/n; x.inputs[1].default_value=H(a); x.inputs[2].default_value=H(b); mp=PL._no(t,'ShaderNodeMapping'); mp.inputs['Location'].default_value=(.01,.01,.013); t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],x.inputs[0]); t.links.new(x.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=rug; p.inputs['Coat Weight'].default_value=.3; PL._mats[ch]=m; return m
def tapm(nome,c,l,w,h,mist=None,ganho=.8): plano(c-w/2,l-h/2,c+w/2,l+h/2,.014,figura('tap_'+nome,f'{TX}/tap_{nome}.png',.95,ganho,.85,sheen=.3,mist=mist),esp=.014)
def piso(n,esc=1.8,**k): return tex('piso_'+n,n,esc,mundo=True,coat=k.pop('coat',.25),**k)
def pinta_quadro(p):
    import numpy as np; from PIL import Image, ImageFilter
    w,h=640,820; R_=np.random.default_rng(6); y,x=np.mgrid[0:h,0:w].astype(np.float32); u,v=x/w,y/h; n=sum(np.asarray(Image.fromarray((R_.random((4*2**k,3*2**k))*255).astype('uint8')).resize((w,h),3),np.float32)/255/2**k for k in range(6))/2
    mar=.60; t=np.clip(v/mar,0,1)[...,None]; a=np.array([.10,.16,.24])*(1-t)+np.array([.62,.52,.36])*t; nu=np.clip((n-.48)*3,0,1)[...,None]; a=a*(1-.55*nu)+np.array([.78,.66,.46])*.55*nu; d=np.hypot((u-.62)*w,(v-.24)*h)
    a+=np.exp(-d/90)[...,None]*np.array([.55,.50,.36]); a[d<34]=[.98,.94,.78]; m=v>mar; prof=((v-mar)/(1-mar))[...,None]; ag=np.array([.30,.32,.30])*(1-prof)+np.array([.05,.10,.13])*prof; br=np.exp(-((u-.62)/(.05+.16*np.clip(prof[...,0],0,1)))**2)*(np.sin(v*420+n*26)>.1); ag=ag+br[...,None]*np.array([.62,.54,.34]); a[m]=ag[m]
    mo=v>(mar-.13*np.clip(1-u/.5,0,1)*(.7+.6*n)); a[mo&~m]=[.07,.09,.09]; cas=(np.abs(u-.16)<.05)&(v>.40)&(v<.52)|(np.abs(u-.135)<.014)&(v>.35)&(v<.5); a[cas]=[.05,.06,.07]; a[(np.abs(u-.18)<.008)&(np.abs(v-.45)<.012)]=[1,.75,.3]
    im=Image.fromarray((np.clip(a*(.92+.16*(n[...,None]-.5)),0,1)*255).astype('uint8')).filter(ImageFilter.ModeFilter(7)).filter(ImageFilter.GaussianBlur(.8)); im.save(p)
CENAS={}
def cena_(k): return lambda f:CENAS.setdefault(k,f)
@cena_(0)
def cozinha():
    az=tex('azul_c','long_white_tiles',1.1,tinta='cfe3dc',rug=.14,relevo=.2); casca(4.4,6,3.2,az,xadrez('xad','ece6d6','1f5458',.45),rod=liso('rod','e9dfc8',.5),corn=True)
    fogao(-1.0,.02,.75,.78,.92); H_=cobre(); 
    # coifa de cobre
    prisma([(-.95,.02),(.70,.02),(.70,.72),(-.95,.72)],1.85,1.98,H_,.02); bm=bmesh.new(); A=[bm.verts.new(v) for v in((-.92,-.02,1.98),(.67,-.02,1.98),(.67,-.70,1.98),(-.92,-.70,1.98))]; B=[bm.verts.new(v) for v in((-.45,-.02,2.75),(.20,-.02,2.75),(.20,-.38,2.75),(-.45,-.38,2.75))]
    for i in range(4): bm.faces.new((A[i],A[(i+1)%4],B[(i+1)%4],B[i]))
    PL._bm('coifa',bm,H_); caixa(-.45,.02,.20,.38,2.74,3.2,H_,.01)
    poe('brass_pot_01',-.68,.42,.935,alt=.30); poe('pot_enamel_01',-.1,.5,.935,larg=.36,rot=15); poe('vintage_electric_kettle',.48,.40,.935,alt=.30,rot=200)
    fogo(-.1,.30,.945,.26,.05,8,7)
    bancada(.80,.02,2.2,.62,.92); bancada(-2.2,.02,-1.04,.62,.92); poe('wooden_cutting_board',1.25,.35,.92,s=1,rot=10); poe('jug_01',1.75,.3,.92,alt=.26); poe('metal_jug',1.95,.35,.92,alt=.30); poe('ceramic_pot',-1.6,.3,.92,larg=.5)
    tubo([(-2.0,-.16,1.72),(-1.1,-.16,1.72)],.014,latao()); tubo([(.95,-.16,1.72),(2.15,-.16,1.72)],.014,latao())
    for i,x in enumerate((1.05,1.38,1.72,2.05)): poe('brass_pan_01',x,.14,1.24,s=(1.05,.9,1.1,.8)[i],tomba=(90,0),rot=180)
    for i,x in enumerate((-1.9,-1.55,-1.22)): poe('brass_pan_01',x,.14,1.26,s=(.95,1.05,.85)[i],tomba=(90,0),rot=180)
    poe('painted_wooden_cabinet_02',-1.93,2.0,0,rot=90,alt=2.5)
    M=tex('mesa_c','wood_floor_worn',1.2,ganho=1.0,rug=.4); mesa(-.55,2.35,1.75,3.45,.82,M,.07,.10,torneado=True)
    poe('wooden_bowl_01',.95,2.75,.82,s=1.35); [poe(n,.95+dx,2.75+dy,.87+dz,rot=dx*999) for n,dx,dy,dz in(('food_apple_01',-.06,0,0),('food_apple_01',.07,.04,0),('lemon',.0,-.08,0),('lemon',.02,.07,.03),('food_pomegranate_01',0,0,.06))]
    poe('wooden_cutting_board',.20,2.95,.82,s=1.2,rot=-18); poe('croissant',.12,2.92,.865,s=1.3,rot=20); poe('croissant',.30,3.0,.865,s=1.3,rot=70); poe('brass_candleholders',-.25,2.62,.82,partes=[0],alt=.36); poe('carrot_cake',1.45,3.05,.82,s=1.15); poe('yellow_onion',.62,3.2,.82,s=1.1); poe('yellow_onion',.73,3.12,.82,s=1.0,rot=90)
    o=caixa(-.01,-.16,.01,.16,0,.005,cromo(),.002); o.location=(.50,-2.72,.83)
    janela(1.48,0,1.12+.82,.0,.0) if False else None
    ponto(-.25,2.62,1.30,9,'ffae5e',.03); ponto(-.1,.5,1.75,10,'ffbe7a',.12); foco(.6,2.9,3.05,(.6,2.85,.8),150,'ffcf94',70,.12); ponto(-.1,.4,1.1,3,'ff8a3a',.05)
    area((2.0,-3.4,2.6),(-.4,-.6,1.0),60,.8,'8fb8ff',1.4); area((-.6,-5.2,2.9),(0,-1.5,1.2),60,1.6,'ffd9a8',1.2); foco(-.1,1.7,3.1,(-.1,.3,2.2),40,'ffdcae',55,.15); nevoa(.007)
    cam(.35,5.35,1.58,(-.02,1.0,1.22),25)
@cena_(1)
def jantar():
    casca(4.4,8,3.5,papel('pj','6d1f33'),piso('herringbone_parquet',2.2,ganho=.8,tinta='ffd9b0'),lambri=mogno(),alt_l=1.05)
    tapm('jantar',0,3.9,3.2,5.6,('4a1720',.3),.6); M=mogno(); mesa(-.62,1.75,.62,5.6,.78,M,.06,.12,torneado=True); plano(-.24,1.7,.24,5.65,.795,tex('linho','rough_linen',1,sat=0,ganho=1.2,rug=.9),esp=.01)
    pr=liso('louca','fbf7ec',.1,coat=1); O=latao()
    for i,y in enumerate((2.3,3.15,4.0,4.85)):
        for s in(-1,1):
            torno(s*.43,y,.783,[(0,0),(.09,0),(.14,.018),(.135,.022),(.085,.008),(0,.008)],pr,40); torno(s*.43,y,.785,[(.126,.018),(.136,.0225),(.14,.018)],O,40); poe('brass_goblets',s*.30,y-.20,.785,partes=[0],alt=.17)
            poe('dining_chair_02',s*.98,y,0,rot=-90*s+ (4*s if i%2 else -3*s),s=1.05)
    poe('GreenChair_01',0,1.25,0,rot=0,s=1.12)
    for y in(2.75,4.45): poe('brass_candleholders',0,y,.80,partes=[2] if len(INFO['brass_candleholders'])>2 else [0],alt=.62); ponto(0,y,1.62,16,'ffb266',.05)
    poe('antique_ceramic_vase_01',0,3.6,.80,alt=.26)
    lustre(0,3.3,2.45,'Chandelier_03',1.15,46)
    pinta_quadro(TX+'/quadro_mar.png'); poe('fancy_picture_frame_02',0,.02,1.35,larg=1.15); quadro(0,-.085,1.35+.671*1.0,.69,.88,figura('q_mar',TX+'/quadro_mar.png',.5)); foco(0,1.3,3.3,(0,0,1.9),26,'ffd9a0',50,.05)
    for s in(-1,1): poe('ClassicConsole_01',s*1.5,.36,0,s=.9); poe('brass_vase_01',s*1.5,.34,.86,alt=.55); poe('ornate_mirror_01',s*1.5,.05,1.35,alt=1.05)
    for s in(-1,1): ponto(s*1.5,.6,1.5,4,'ffb870',.06)
    area((-2.05,-5.6,2.8),(.3,-3.4,.4),85,1.2,'8fb0f0',1.8); area((2.05,-5.8,2.9),(-.3,-3.6,.5),80,1.2,'ffd2a0',1.6); area((0,-7.2,1.9),(0,-4.5,.1),26,1.6,'ffcf9a',.6); nevoa(.012)
    cam(.0,7.55,1.66,(0,1.2,1.34),27)
@cena_(2)
def adega():
    P=tex('ped_a','stone_wall',1.7,ganho=.75,sat=.7,relevo=.7); w=3.6; caixa(-w/2,-.2,w/2,9,-.05,0,tex('lajes','monastery_stone_floor',2.2,ganho=1.1,rug=.45,relevo=.5,mundo=True),0)
    # abobada de pedra com nervuras
    def arco(y0,y1,r,m,h0=1.35,esp=.25):
        bm=bmesh.new(); n=28; A=[]
        for y in(y0,y1): A.append([bm.verts.new((r*math.cos(a)*1.0,-y,h0+r*.82*math.sin(a))) for a in [math.pi*i/n for i in range(n+1)]])
        B=[[bm.verts.new((v.co.x*(1+esp/r),v.co.y,h0+(v.co.z-h0)*(1+esp/r))) for v in l] for l in A]
        for i in range(n): bm.faces.new((A[0][i],A[1][i],A[1][i+1],A[0][i+1])); bm.faces.new((A[0][i],A[0][i+1],B[0][i+1],B[0][i])); bm.faces.new((A[1][i],B[1][i],B[1][i+1],A[1][i+1])); bm.faces.new((B[0][i],B[0][i+1],B[1][i+1],B[1][i]))
        PL._bm('arco',bm,m,True)
    arco(0,8.5,w/2,P); 
    for s in(-1,1): a=sorted((s*w/2,s*(w/2+.2))); caixa(a[0],-.2,a[1],9,0,1.36,P,0)
    T=tex('tij_a','church_bricks_03',1.2,ganho=.6,relevo=.5)
    for y in(.9,3.0,5.1): arco(y,y+.34,w/2-.14,T,1.35,.16); [caixa(*sorted((s*(w/2-.14),s*w/2))[:1],y,sorted((s*(w/2-.14),s*w/2))[1],y+.34,0,1.36,T,0) for s in(-1,1)]
    caixa(-w/2,-.25,-.62,0,0,3.2,P,0); caixa(.62,-.25,w/2,0,0,3.2,P,0); caixa(-.65,-.25,.65,0,2.05,3.2,P,0)
    for i in range(13): caixa(-.62,-.25-.30*(i+1),.62,-.25-.30*i,-.1,.19*(i+1),tex('ped_d','stone_tile_wall',1,ganho=.8,rug=.7),.015)
    caixa(-.85,-4.6,-.62,-.2,0,5,P,0); caixa(.62,-4.6,.85,-.2,0,5,P,0); foco(0,-1.9,3.7,(0,-.3,.5),240,'ffc67e',60,.2); caixa(-.7,-4.7,.7,-4.6,0,5,P,0)
    for s in(-1,1):
        for i,y in enumerate((1.6,2.5,3.7,4.6)):
            x=s*1.22; poe('wine_barrel_01',x,y,.16,s=1.02,tomba=(90,0),rot=90*s); [caixa(x-.34,y+q-.05,x+.34,y+q+.05,0,.20,nogueira(),.01) for q in(-.22,.22)]
            cil(x-s*.50,y,0,0,.05,latao(),n=16,eixo='x',comp=.12).location.z=.40
            if i in(0,1,2): poe('wine_barrel_01',x+s*.10,y+.45,.98,s=.98,tomba=(90,0),rot=90*s)
    poe('wine_barrel_01',.72,6.0,0,s=1.06); poe('wooden_lantern_01',.62,5.95,.92,alt=.50,rot=25); ponto(.62,5.95,1.20,13,'ffa550',.04); ponto(.45,6.35,1.55,12,'ffb060',.10); poe('wine_bottles_01',.88,5.86,.92,partes=[1],alt=.34); poe('wine_bottles_01',.98,6.02,.92,partes=[3],alt=.34); poe('brass_goblets',.86,6.18,.92,s=.62)
    poe('wooden_crate_02',-.85,6.1,0,rot=25,s=1.0); [garrafa(-.95+.13*i,6.0+.05*i,.30,('1c3a24','3a0f16','20301a')[i%3],1.15) for i in range(4)]; poe('wooden_bucket_02',-.35,5.2,0,s=.8)
    poe('Lantern_01',-1.22,3.05,1.25,alt=.5) if False else None
    for y in(1.07,3.17): ponto(-1.35,y,1.75,10,'ffa550',.05)
    area((-1.0,-7.4,2.5),(-.3,-4.6,.2),95,1.1,'86a4e0'); area((1.0,-7.2,2.5),(-.2,-5,.2),45,.8,'ffcf98'); ponto(0,4.0,2.3,26,'ffb870',.3); ponto(0,1.9,2.2,20,'ffb870',.3); foco(.5,6.9,2.5,(-1.2,3.9,.9),420,'ffc685',50,.15); foco(-.5,6.6,2.5,(1.2,3.6,.9),260,'ffc685',46,.15); ponto(0,5.4,2.2,16,'ffb870',.3); nevoa(.016,w=5,p=11,h=5)
    cam(-.15,8.1,1.55,(.08,2.0,1.22),29)
@cena_(3)
def estufa():
    F=liso('ferro_e','1c5446',.4,.2); w,d,h=4.6,8,2.7; caixa(-w/2,0,w/2,d,-.05,0,tex('ladr_e','patterned_terracotta_tiling',1.9,ganho=1.2,rug=.3,mundo=True,coat=.3),0)
    T=tex('tij_e','church_bricks_03',1.3,ganho=.8,relevo=.4); caixa(-w/2,-.12,w/2,0,0,.55,T,0); [caixa(*(sorted((s*w/2,s*(w/2+.12)))[0],0,sorted((s*w/2,s*(w/2+.12)))[1],d),0,.55,T,0) for s in(-1,1)]
    V=liso('vid_e','bfe0ff',.03,alfa=.10,coat=1)
    def arc(y,e=.03):
        p=[(-w/2,0),(-w/2,h)]+[(w/2*math.cos(a),h+1.35*math.sin(a)) for a in [math.pi-math.pi*i/14 for i in range(1,14)]]+[(w/2,h),(w/2,0)]
        for a,b in zip(p,p[1:]): tubo([(a[0],-y,a[1]),(b[0],-y,b[1])],e,F)
        return p
    for i in range(7): p=arc(i*1.2+.0,.035 if i else .05)
    for x,z in p[1:-1]: tubo([(x,0,z),(x,-d,z)],.018,F)
    for s in(-1,1):
        for z in(.6,1.3,2.0): tubo([(s*w/2,0,z),(s*w/2,-d,z)],.018,F)
    for i in range(1,8): x=-w/2+w*i/8; tubo([(x,0,.55),(x,0,h+1.35*math.sqrt(max(0,1-(x/(w/2))**2)))],.018 if i!=4 else .035,F)
    for z in(1.2,1.9,2.7): tubo([(-w/2,0,z),(w/2,0,z)],.02,F)
    ceu_lua(0,-9,5,34,18,(1.9,6.2,.85),.8,('071226','2a5288'),.16)
    R=random.Random(4)
    for i in range(26): x=-9+i*.75; poe('shrub_02',x,-2.6-R.random()*2,-.2,partes=[R.randrange(4)],alt=R.uniform(1.2,2.6),rot=R.uniform(0,360))
    fonte(0,2.6,0,.80); ponto(0,2.6,.75,10,'7ff0e0',.1)
    def pv(n,x,y,a,z=0,p=None,r=0): poe(n,x,y,z,partes=p,alt=a,rot=r)
    PT=tex('barro','terracotta_floor_tiles',3,ganho=1.5,sat=.9,rug=.8,relevo=0)
    def vaso(x,y,z,r,h): torno(x,y,z,[(0,0),(r*.68,0),(r*.9,h*.8),(r*1.08,h*.8),(r*1.08,h),(r*.9,h),(r*.86,h*.86),(0,h*.86)],PT,28); cil(x,y,z+h*.8,z+h*.88,r*.85,liso('terra','2a1a10',1)); return z+h*.86
    for x,y,n,p,a,r in((-1.75,1.0,'pachira_aquatica_01',[7],2.2,0),(1.75,.9,'pachira_aquatica_01',[6],1.9,70),(-1.8,2.7,'pachira_aquatica_01',[3],1.9,20),(1.85,2.6,'anthurium_botany_01',[0],1.1,0),(-1.75,4.1,'calathea_orbifolia_01',[0],.95,10),(1.8,4.2,'calathea_orbifolia_01',[1],.95,60),(.95,.7,'anthurium_botany_01',[2],.95,30),(-.9,.7,'calathea_orbifolia_01',[2],.9,80),(1.75,5.5,'anthurium_botany_01',[1],1.0,0),(-1.8,5.4,'fern_02',[0],.75,0),(-1.2,1.8,'fern_02',[1],.6,0),(1.25,1.9,'fern_02',[0],.6,99)): z=vaso(x,y,0,.24,.34); pv(n,x,y,a,z-.03,p,r)
    poe('potted_plant_01',-1.1,5.0,0,alt=1.15,rot=30); poe('potted_plant_02',1.2,5.15,0,alt=.85); poe('watering_can_metal_01',.72,4.55,0,s=1.25,rot=70); poe('potted_plant_02',-1.15,3.5,0,alt=.7,rot=70); poe('potted_plant_01',1.3,3.4,0,alt=.95,rot=130)
    for x,y,n in((-.55,4.9,'flower_gazania'),(.55,1.25,'flower_gazania')): z=vaso(x,y,0,.15,.2); [poe(n,x+R.uniform(-.08,.08),y+R.uniform(-.08,.08),z-.02,partes=[q],s=1.6,rot=R.uniform(0,360)) for q in range(5)]
    g=liso('gota','ffc468',.4,emite=7)
    for k,(y,z0) in enumerate(((1.2,2.9),(3.6,2.9),(6,2.9))):
        for i in range(17): t=i/16; bola(-w/2+w*t,y,z0-.35*math.sin(math.pi*t),.026,g)
        ponto(0,y,2.45,13,'ffcf8a',.5)
    area((5,-.5,9),(0,-3,0),900,3,'8fb8ff'); area((-2.0,-7.0,2.9),(-.4,-3.8,.5),120,1.2,'ffdcae'); area((2.0,-7.0,3.0),(.6,-3.6,.5),120,1.2,'bfe0ff'); ponto(0,1.3,2.0,34,'ffd9a0',.4); nevoa(.010,w=7,p=10,h=6,cor='dff0ff')
    cam(.1,7.5,1.5,(0,1.6,1.55),25)
@cena_(4)
def biblioteca():
    casca(4.6,7,3.9,papel('pb','1c4a36'),piso('old_wooden_floor_02',2.2,ganho=1.1),lambri=None,rod=nogueira()); N=nogueira()
    estante(-2.25,.02,.62,.36,3.35,'S',9,3,topo=True); caixa(-2.28,.0,.66,.42,3.33,3.46,N,.02); estante(-2.28,.40,-1.95,4.6,3.35,'L',9,8); caixa(-2.3,.36,-1.9,4.65,3.33,3.46,N,.02)
    janela(1.48,0,.75,1.05,2.35,N,nx=2,nz=5,luz=130); cortinas(1.48,0,1.05,3.3,tex('cort_b','velour_velvet',.9,ganho=.5,tinta='5fae7a',sat=.0,rug=.8,sheen=.5),.75)
    for s in(-1,1): tubo([(-.95+s*.20,-1.25,0),(-.95+s*.18,-.40,3.2)],.024,carvalho())
    for i in range(11): t=(i+.6)/11.4; tubo([(-.95-.19,-(1.25-.85*t),3.2*t),(-.95+.19,-(1.25-.85*t),3.2*t)],.016,carvalho())
    tapm('biblio',.25,3.3,3.4,2.9,('1d4a33',.3),.6); poe('ArmChair_01',.72,2.45,0,rot=-28,s=1.16); poe('round_wooden_table_02',-.30,2.55,0,s=.80); abajur(-.34,2.48,.60,1.15,w=26,pe=.42); livro_aberto(-.18,2.78,.60,20,.95); pilha(1.55,2.0,0,6,5,12); pilha(1.72,3.1,0,4,8,20); pilha(-1.35,3.2,0,5,2,15)
    globo(-1.35,1.95,0,.30); poe('Ottoman_01',1.15,3.55,0,s=.72,rot=-20); livro_aberto(1.12,3.52,.45,-35,1.0); poe('marble_bust_01',1.98,.9,0,alt=.01) if False else None
    caixa(1.78,1.05,2.18,1.45,0,1.05,tex('marm_cl','marble_01',3,ganho=1.0,sat=.5,rug=.25,relevo=0),.02); poe('marble_bust_01',1.98,1.25,1.05,alt=.68,rot=-25)
    ponto(.1,3.1,2.9,44,'ffd49a',.5); foco(-.6,3.2,3.7,(-1.0,.3,1.6),120,'ffc98a',75,.3); foco(.1,4.6,3.6,(.6,2.5,.5),70,'ffdcae',48,.2); nevoa(.018)
    cam(.15,6.35,1.50,(-.05,1.0,1.50),26)
@cena_(5)
def escritorio():
    casca(4.4,7,3.4,papel('pe','174e58'),piso('wood_floor_worn',2.0,ganho=.65,tinta='ffd0a0'),lambri=nogueira(),alt_l=1.1)
    janela(0,0,.95,1.9,2.05,nogueira(),nx=4,nz=4,luz=85,cor='9fc0ff',fundo=1.5)
    # persiana de madeira
    for i in range(17): z=1.02+i*.115; o=caixa(-.94,.18,.94,.25,z,z+.012,nogueira(),.003); o.rotation_euler[0]=.55
    estante(-2.18,.02,-1.12,.34,2.7,'S',7,12); estante(1.12,.02,2.18,.34,2.7,'S',7,15); tapm('escrit',0,3.2,3.6,3.2,('164a54',.35),.55)
    M=mogno(); z=.80
    for s in(-1,1): a=sorted((s*.55,s*1.10)); caixa(a[0],1.75,a[1],2.62,.06,z-.06,M,.012); moldura(s*.825,2.62,.40,.42,.50,M)
    caixa(-.55,2.45,.55,2.50,.1,z-.06,M,.01); moldura(0,2.50,.42,.90,.46,M); caixa(-1.20,1.66,1.20,2.70,z-.06,z,M,.02); caixa(-1.02,1.80,1.02,2.56,z,z+.005,tex('couro_mt','leather_white',.8,tinta='24505a',ganho=1.0,rug=.45),.002)
    banqueiro(-.55,2.12,z,10,30); R=random.Random(3)
    for i in range(6): o=caixa(-.105,-.148,.105,.148,0,.003,liso('papel','efe6cf',.8),0); o.location=(.02+R.uniform(-.25,.35),-(2.25+R.uniform(-.1,.14)),z+.007+i*.003); o.rotation_euler[2]=R.uniform(-.6,.6)
    P=preto(); t=(.86,2.05); caixa(t[0]-.12,t[1]-.10,t[0]+.12,t[1]+.10,z,z+.08,P,.035); cil(t[0],t[1]+.02,z+.08,z+.10,.065,latao(),n=28); tubo([(t[0]-.15,-(t[1]-.04),z+.14),(t[0]-.08,-(t[1]-.04),z+.18),(t[0]+.08,-(t[1]-.04),z+.18),(t[0]+.15,-(t[1]-.04),z+.14)],.026,P)
    pilha(-.92,2.35,z,4,7); poe('magnifying_glass_01',.32,2.42,z+.02,s=1.1,tomba=(90,0),rot=25); poe('mantel_clock_01',.45,1.86,z,s=.9); poe('bronze_shark_statue',-.1,1.85,z,s=.5) if False else None
    poe('ArmChair_01',.0,1.15,0,rot=0,s=1.18); poe('sofa_02',1.55,4.1,0,rot=-78,s=1.0) if False else None; pass
    globo(-1.75,1.3,0,.30); poe('bull_head',1.65,.2,2.72,alt=.5); poe('horse_head',-1.65,.2,2.72,alt=.5)
    ponto(-.55,2.40,1.18,24,'ffc870',.05); ponto(-.35,2.85,1.50,26,'ffc470',.15); foco(.3,4.8,3.2,(0,2.2,.7),330,'ffc078',52,.3); foco(-.4,2.6,2.6,(-.4,2.2,.8),90,'ffc878',60,.1); foco(-1.65,2.2,3.3,(-1.65,.3,1.5),30,'ffc98c',60,.1); foco(1.65,2.2,3.3,(1.65,.3,1.5),30,'ffc98c',60,.1); nevoa(.018,cor='dfeaff')
    cam(.1,5.45,1.66,(0,1.0,1.30),26)
@cena_(6)
def musica():
    casca(5,7.5,4.0,papel('pm','43348c'),piso('wooden_floor_01',2.4,ganho=.62,tinta='ffd6b0',coat=.5),rod=liso('rod','e9dfc8',.5),lambri=liso('lamb_m','d8cdb6',.5),alt_l=.9)
    for x in(-1.35,.95): janela(x,0,.35,1.15,3.0,nx=2,nz=6,luz=170,fundo=1.6); cortinas(x,0,1.15,3.55,tex('cort_m','velour_velvet',.9,ganho=.55,tinta='8a6af0',sat=0,rug=.8,sheen=.6),.72)
    disco(.1,2.9,2.0,.014,figura('tap_musica',f'{TX}/tap_musica.png',.95,.6,.8,sheen=.3,mist=('332a66',.25)),.014)
    g=bpy.data.collections.new('pi'); a0=set(PL.COL.objects); piano(-1.15,1.5,.55,4.0); tampa_piano(-1.15,1.5,.55,4.0); novos=[o for o in PL.COL.objects if o not in a0]; e=bpy.data.objects.new('eixo',None); PL.COL.objects.link(e); e.location=(-.3,-2.75,0); bpy.context.view_layer.update()
    for o in novos: o.parent=e; o.matrix_parent_inverse=e.matrix_world.inverted()
    e.rotation_euler[2]=math.radians(-118); e.location=(.15,-2.75,0)
    poe('WoodenTable_02',-1.55,2.35,0,larg=.52) 
    poe('brass_candleholders',.95,3.15,.89,partes=[0],alt=.42) if False else None
    harpa(-1.75,1.35,0,1.32,-25); gt=(1.85,1.7); torno(*gt,0,[(0,0),(.26,0),(.27,.02),(.05,.06),(.04,.40),(.07,.44),(.32,.47),(.32,.50),(0,.50)],mogno(),40); gramofone(*gt,.50,1.15,-25)
    lustre(.1,3.0,2.95,'Chandelier_02',1.0,40); ponto(1.9,2.9,1.6,24,'ffb870',.1); ponto(-1.9,3.2,1.6,24,'ffb870',.1); foco(.6,5.4,3.6,(.1,2.6,.6),110,'ffcf9a',50,.3); nevoa(.022,cor='e3e8ff')
    cam(.2,7.0,1.72,(.05,1.0,1.58),25)
def tampa_piano(c0,l0,c1,l1):
    w,h=c1-c0,l1-l0; P=preto(); pts=[(0,.80),(0,.10),(.03,.03),(.12,0),(.30,0),(.42,.03),(.50,.10),(.545,.20),(.59,.32),(.68,.42),(.82,.50),(.93,.58),(.985,.68),(1,.80)]
    o=prisma([(c0+x*w,l0+y*h*.86) for x,y in pts],.865,.895,P,.008); ang=math.radians(-48)
    for v in o.data.vertices: x,z=v.co.x-c0,v.co.z-.88; v.co.x=c0+x*math.cos(-ang)-z*math.sin(-ang); v.co.z=.88+x*math.sin(-ang)+z*math.cos(-ang)
    tubo([(c0+.62*w,-(l0+.55*h),.86),(c0+.62*w-.10,-(l0+.55*h),.86+.62*w*math.tan(math.radians(46))*.98)],.012,latao())
@cena_(7)
def jogos():
    casca(4.8,7.5,3.3,papel('pg','6b4214'),piso('plank_flooring_04',2.2,ganho=1.1),lambri=mogno(),alt_l=1.15); tapm('jogos',0,3.6,3.4,4.6,('5a3014',.35),.55)
    a0=set(PL.COL.objects); sinuca(-1.5,-.82,1.5,.82); novos=[o for o in PL.COL.objects if o not in a0]; e=bpy.data.objects.new('eixo',None); PL.COL.objects.link(e); bpy.context.view_layer.update()
    for o in novos: o.parent=e
    e.location=(0,-3.35,0); e.rotation_euler[2]=math.radians(-90)
    # luminaria tripla de sinuca
    V=liso('cup_verde','0d6b3c',.25,emite=.12,coat=1); O=latao(); tubo([(0,-2.35,2.35),(0,-4.35,2.35)],.022,O)
    for y in(2.55,4.15): tubo([(0,-y,2.35),(0,-y,3.3)],.010,O)
    for y in(2.5,3.35,4.2): torno(0,y,1.98,[(.30,0),(.24,.10),(.10,.20),(.05,.24),(.04,.37),(.0,.37)],V,40); torno(0,y,1.985,[(.0,.20),(.095,.195),(.23,.095),(.29,0)],liso('cup_dentro','ffe9bd',.6,emite=5),40); foco(0,y,2.12,(0,y,0),170,'ffe0a6',105,.07,.35)
    # parede: tacos, alvo, garrafas
    caixa(-1.95,.03,-.85,.09,1.25,2.75,mogno(),.015); [caixa(-1.90,.08,-.90,.13,zz,zz+.05,nogueira(),.01) for zz in(1.42,2.45)]
    for i in range(6): x=-1.80+i*.16; taco((x,.15,1.20),(x,.13,2.68))
    poe('dartboard',0,.06,1.50,larg=.72); torno(0,0,0,[(.37,0),(.50,0),(.50,.05),(.37,.05)],mogno(),48).matrix_world=Matrix.Translation((0,-.02,1.86))@Matrix.Rotation(math.pi/2,4,'X'); foco(0,1.2,3.2,(0,.05,1.85),30,'ffdcae',38,.04)
    estante_bar(.95,.02,2.1,.30,1.25,2.75); caixa(.85,.02,2.2,.50,0,1.05,mogno(),.015); caixa(.80,.02,2.25,.56,1.05,1.10,tex('tampo_bar','slab_tiles',2,rug=.12,relevo=0),.012); ponto(1.5,.55,2.1,7,'ffb870',.08)
    poe('bar_chair_round_01',1.95,1.25,0,s=1.0); poe('bar_chair_round_01',1.35,1.15,0,s=1.0,rot=30); poe('sofa_02',-1.95,2.6,0,rot=90,s=1.0)
    ponto(-1.9,1.3,1.9,16,'ffb870',.1); area((1.9,-6.6,2.7),(0,-4.2,.3),85,1.3,'ffc890',1.3); area((-2.2,-6.0,2.4),(.2,-3.5,.3),34,1,'8fb0e8',1.3); nevoa(.032,cor='fff0dc')
    cam(.28,7.05,1.72,(0,1.4,1.30),26)
def estante_bar(c0,l0,c1,l1,z0,z1):
    M=nogueira(); R=random.Random(9); cs=['7a3a10','1c4a2a','b06a1c','5a1420','d9c27a','204a6a','8a5a20']; caixa(c0,l0,c1,l0+.03,z0,z1,liso('espelho','c9d2d0',.05,1),0)
    for x in(c0,c1): caixa(x-.03,l0,x+.03,l1,z0-.1,z1+.05,M,.01)
    for i in range(4):
        z=z0+(z1-z0)*i/3; caixa(c0,l0,c1,l1,z-.03,z,M,.008)
        if i<3:
            x=c0+.08
            while x<c1-.08: garrafa(x,(l0+l1)/2+R.uniform(-.03,.05),z,R.choice(cs),R.uniform(1.0,1.35)); x+=R.uniform(.09,.14)
@cena_(8)
def estar():
    casca(4.6,7,3.6,papel('pi','8c3420'),piso('old_wooden_floor_01',2.0,ganho=.75),lambri=mogno(),alt_l=1.05); tapm('estar',0,3.2,3.6,3.6,('6b1f1c',.3),.6)
    lareira(0,.0,w=2.3,h=3.6,prof=.66,quente=2.4); poe('fancy_picture_frame_01',0,.30,1.45,larg=1.35); foco(0,1.9,3.45,(0,.3,2.0),40,'ffdca8',45,.05)
    poe('brass_candleholders',-.88,.35,1.03,partes=[2] if len(INFO['brass_candleholders'])>2 else [0],alt=.62); poe('brass_candleholders',.88,.35,1.03,partes=[2] if len(INFO['brass_candleholders'])>2 else [0],alt=.62); poe('mantel_clock_01',0,.38,1.03,s=1.1); [ponto(s*.88,.42,1.85,5,'ffad5c',.05) for s in(-1,1)]
    poe('ArmChair_01',-1.15,2.35,0,rot=52,s=1.18); poe('ArmChair_01',1.15,2.35,0,rot=-52,s=1.18); poe('gothic_coffee_table',0,3.3,0,s=.72); poe('tea_set_01',.02,3.3,.405,s=.85,rot=15); poe('round_wooden_table_02',1.9,1.6,0,s=.8); abajur(1.9,1.6,.60,1.1,w=18,pe=.40)
    poe('vintage_grandfather_clock_01',-1.85,.34,0,alt=2.45); poe('bull_head',1.75,.12,2.0,alt=.62); poe('potted_plant_01',-2.0,3.2,0,alt=1.25) if False else None
    ponto(0,1.3,.55,18,'ff8a42',.25); ponto(0,4.2,2.9,10,'ffcf92',.5); area((-2.1,-5.2,2.7),(.4,-2.2,.5),75,1.2,'8fb0f0',1.8); area((2.1,-5.0,2.9),(-.6,-1.8,.7),42,.9,'ffd9ac',1.2); foco(-1.85,1.7,3.4,(-1.85,.4,1.5),26,'ffe0b0',45,.08); nevoa(.018,cor='fff0e0')
    cam(.0,6.5,1.42,(0,1.0,1.44),26)
@cena_(9)
def suite():
    casca(4.8,7,3.6,papel('ps','b87488'),piso('wood_floor',2.0,ganho=1.0),lambri=liso('lamb_s','efe2d4',.5),alt_l=.95); tapm('suite',0,3.7,4.0,3.4,('b07a8a',.3),.75)
    cama(-1.55,.15,.75,2.75,0,2.35); janela(1.55,0,.55,1.0,2.45,nx=2,nz=5,luz=150,fundo=1.5); cortinas(1.55,0,1.0,3.2,tex('cort_s','crepe_satin',1,tinta='f0b6c6',sat=.1,ganho=1.1,rug=.5,sheen=.4),.70)
    poe('ClassicNightstand_01',-1.95,.55,0,s=.95); abajur(-1.95,.55,.66,1.05,w=20,pe=.38,cup='f7d9d6'); poe('ClassicConsole_01',1.72,2.7,0,rot=-90,s=.98); poe('ornate_mirror_01',2.30,2.7,1.0,rot=-90,alt=1.35); poe('brass_vase_01',1.75,2.2,.93,alt=.42); poe('brass_candleholders',1.7,3.15,.93,partes=[0],alt=.36); ponto(1.6,3.1,1.5,8,'ffb870',.05)
    poe('GreenChair_01',.95,3.3,0,rot=70,s=.95) if False else None; banco_est(-1.3,3.0,.5,3.5,.50,tex('banco_t','velour_velvet',.9,ganho=.9,rug=.7,sheen=.6)); poe('treasure_chest',-1.9,3.9,0,rot=75,s=.9) if False else None
    poe('throw_pillows_01',-.9,3.25,.50,partes=[0],s=.8,rot=15) if False else None
    ponto(-.4,1.6,2.0,10,'ffc9a8',.3); ponto(0,4.6,2.9,16,'ffd0b0',.5); nevoa(.024,cor='fff0f2')
    cam(.45,6.6,1.60,(-.05,1.0,1.42),26)
@cena_(10)
def garagem():
    T=tex('tij_g','church_bricks_03',1.5,ganho=1.0,sat=.6,relevo=.4); casca(5.0,8,3.4,T,tex('ciment','garage_floor',2.6,ganho=1.0,sat=.3,tinta='b8c8d8',rug=.22,coat=.5,mundo=True),corn=False,teto=nogueira())
    for i in range(5): caixa(-2.5,.5+i*1.5,2.5,.72+i*1.5,3.12,3.4,tex('viga','dark_wood',1,ganho=.7),.015)
    carro(.25,.95,1.10); area((.25,-6.0,.9),(.25,-8,.0),26,.9,'fff0cc',.3)
    M=tex('tampo_g','wood_table_large',1.3,ganho=.9,rug=.6); caixa(-2.3,.03,2.3,.06,1.35,2.45,tex('painel_f','wood_table_large',1,ganho=.8,rug=.7),.008); mesa(-2.4,.05,2.4,.62,.92,M,.07,.08)
    for i in range(9): x=-2.0+i*.5; poe(('pipe_wrench','cross_pein_hammer','handsaw_wood')[i%3],x,.09,(1.65,1.70,1.60)[i%3],alt=(.52,.42,.24)[i%3],rot=90 if i%3==2 else 0)
    poe('metal_toolbox',-1.7,.35,.92,s=1.1,rot=8); poe('metal_jerrycan',-1.15,.35,.92,alt=.42); poe('metal_tool_chest',1.75,.36,.92,s=.9); poe('wooden_ladder_02',-2.05,1.6,0,alt=2.3,rot=90)
    for i in range(4): poe('old_tyre',1.95,2.1,i*.19,larg=.74,tomba=(90,0),rot=i*25)
    poe('old_tyre',2.25,3.1,0,larg=.74,rot=78); poe('barrel_03',-1.95,2.9,0,alt=.92); poe('metal_jerrycan',-1.65,3.55,0,alt=.46,rot=35); poe('tool_cart',-1.95,4.3,0,rot=90,s=.85)
    poe('hanging_industrial_lamp',.25,3.0,1.98,alt=1.15); foco(.25,3.0,2.02,(.25,3.0,0),420,'ffdca0',120,.08,.5); foco(-1.0,1.9,3.0,(-1.0,.1,1.7),150,'ffd49a',80,.2); foco(1.3,1.9,3.0,(1.3,.1,1.6),150,'ffd49a',80,.2); area((-2.2,-6.6,2.8),(.1,-4.3,.6),240,1.4,'ffdcb0',1.8); area((2.3,-6.0,2.8),(.3,-4.0,.6),170,.7,'9fc0ff',2.4); ponto(-1.6,4.2,2.3,30,'ffcf92',.4); nevoa(.010,cor='e6eeff')
    cam(-.55,7.75,1.28,(.12,2.5,1.08),27)
def brilho(p,f=.32):
    import numpy as np; from PIL import Image, ImageFilter
    im=Image.open(p).convert('RGB'); a=np.asarray(im,np.float32)/255; l=a.max(2,keepdims=True); q=a*np.clip((l-.78)/.22,0,1); W=im.size[0]; g=0
    for k,w in((.008,.5),(.03,.35),(.09,.25)): g=g+w*np.asarray(Image.fromarray((q*255).astype('uint8')).filter(ImageFilter.GaussianBlur(W*k)),np.float32)/255
    y,x=np.mgrid[-1:1:a.shape[0]*1j,-1:1:a.shape[1]*1j]; v=1-.20*np.clip(np.hypot(x,y)-.55,0,1)[...,None]
    a=(1-(1-a)*(1-np.clip(g*f*2.2,0,1)))*v; Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(p.replace('.png','b.png'))
if __name__=='__main__':
    a=sys.argv; sai=a[1]; quais=list(range(11)) if a[2]=='todas' else [int(x) for x in a[2].split(',')]; alt=int(a[3]) if len(a)>3 else 960; am=int(a[4]) if len(a)>4 else 160
    TRATA.update({'ArmChair_01':dict(ganho=.8,tinta='8a5a3a'),'dining_chair_02':dict(ganho=1.3),'shrub_02':dict(ganho=.5,tinta='8fc0c0'),'pachira_aquatica_01':dict(ganho=1.1),'wine_barrel_01':dict(ganho=1.55)})
    EXP={0:.5,1:.6,2:.7,3:.5,4:.75,5:.65,6:.6,7:.5,8:.55,9:.4,10:.58}
    for k in quais:
        TRATA['ArmChair_01']=dict(ganho=1.0 if k==8 else .8,tinta={4:'3f8a5a',5:'8a3a28',8:'b0442e'}.get(k,'8a5a3a'))
        nova(); grupo('sala'); mundo('5f78a8',.05); CENAS[k]()
        for o in bpy.data.objects:   # lampada de apoio nao aparece nem no reflexo
            if o.type=='LIGHT':
                o.visible_camera=False
                if o.data.type!='AREA': o.visible_glossy=False
        motor(round(alt*.75),alt,am,.02 if am>100 else .05,exp=EXP[k]); bpy.context.scene.render.filepath=f'{sai}{k}.png'; bpy.ops.render.render(write_still=True); brilho(f'{sai}{k}.png'); print('FEITA',k,flush=True)
