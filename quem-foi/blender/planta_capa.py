# Capa: o casarao por fora, noite de chuva.  uso: python3 planta_capa.py saida.png [altura 2532] [amostras] [faixa f0,f1]
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from planta_lib import *; from planta_pecas import *
import planta_lib as PL
R=random.Random(12)
# x = esquerda/direita, l = distancia (0 = fachada, cresce para a camera), z = altura (metros)
def mats():
    g={}
    g['par']=tex('par','white_sandstone_bricks',3.0,ganho=.62,sat=.35,tinta='b9c6d8',relevo=.5,rug=.75); g['can']=liso('cant','8f97a0',.6,varia=.15); g['tel']=tex('tel','roof_slates_03',2.4,ganho=.42,tinta='9fb2cc',rug=.28,relevo=.6); g['mad']=liso('mad_e','1b2a30',.45); g['fer']=ferro()
    return g
def telhado4(x0,l0,x1,l1,z,h,m,rec=.45,b=.35):
    """mansarda de quatro aguas"""
    bm=bmesh.new(); A=[bm.verts.new(v) for v in((x0-b,-(l1+b),z),(x1+b,-(l1+b),z),(x1+b,-(l0-b),z),(x0-b,-(l0-b),z))]; B=[bm.verts.new(v) for v in((x0+rec*h,-(l1-rec*h),z+h),(x1-rec*h,-(l1-rec*h),z+h),(x1-rec*h,-(l0+rec*h),z+h),(x0+rec*h,-(l0+rec*h),z+h))]
    for i in range(4): bm.faces.new((A[i],A[(i+1)%4],B[(i+1)%4],B[i]))
    bm.faces.new(B); PL._bm('telhado',bm,m)
def frontao(x0,x1,l0,l1,z,h,mt,mp):
    """duas aguas com cumeeira no eixo da profundidade"""
    c=(x0+x1)/2; b=.35; bm=bmesh.new(); f=[bm.verts.new(v) for v in((x0,-l1,z),(x1,-l1,z),(c,-l1,z+h))]; bm.faces.new(f); PL._bm('front',bm,mp)
    for s,x in((-1,x0),(1,x1)):
        bm=bmesh.new(); k=h/((x1-x0)/2); v=[bm.verts.new(p) for p in((x+s*b,-(l1+b),z-b*k),(c,-(l1+b),z+.02),(c,-l0,z+.02),(x+s*b,-l0,z-b*k))]; v[1].co.z=v[2].co.z=z+h+.02; bm.faces.new(v); o=PL._bm('agua',bm,mt); m=o.modifiers.new('e','SOLIDIFY'); m.thickness=.12
        tubo([(x+s*b,-(l1+b),z-b*k),(c,-(l1+b),z+h+.02)],.09,liso('tabeira','c9ccc8',.5),res=2)
LUZ={}
def jan(x,l,z,w,h,acesa=1,arco=False,vulto=None,tom=0,nx=2,nz=4,mold=True):
    """janela da fachada; acesa = forca da luz"""
    C=liso('mold_j','aeb3b2',.55); K=liso('caix_j','20292c',.4); cor=('ffb356','ffc473','ff9c40','ffd28c')[tom%4]
    ch=f'luzj{tom%4}_{acesa}'
    if acesa:
        if ch not in PL._mats:
            m=bpy.data.materials.new(ch); m.use_nodes=True; t=m.node_tree; L=t.links.new; t.nodes.clear(); o=PL._no(t,'ShaderNodeOutputMaterial'); e=PL._no(t,'ShaderNodeEmission'); L(e.outputs[0],o.inputs[0]); g=PL._no(t,'ShaderNodeTexCoord'); s=PL._no(t,'ShaderNodeSeparateXYZ'); L(g.outputs['UV'],s.inputs[0]); r=PL._no(t,'ShaderNodeValToRGB'); L(s.outputs[1],r.inputs[0]); q=r.color_ramp.elements; c=H(cor); q[0].position=0; q[0].color=(c[0]*.35,c[1]*.25,c[2]*.18,1); q[1].position=.75; q[1].color=c; L(r.outputs[0],e.inputs[0]); e.inputs[1].default_value=5.5*acesa; PL._mats[ch]=m
        quadro(x,-(l-.30),z+h/2,w,h,PL._mats[ch])
        cm=liso('cortina_e%d'%(tom%3),('7a2b1e','8a5a2a','4a3a5a')[tom%3],.9); 
        for s in(-1,1): a=sorted((x+s*w/2,x+s*w*.24)); cortina(a[0],a[1],-(l-.24),z,z+h,cm,.03,3)
        caixa(x-w/2,l-.27,x+w/2,l-.22,z+h*.86,z+h,cm,.01)
    else: quadro(x,-(l-.12),z+h/2,w,h,liso('vid_esc','0b1622',.05,coat=1))
    if vulto:
        V=liso('vulto','050607',1); y=l-.20; b=z; e=vulto
        caixa(x-.20*e,y-.01,x+.20*e,y,b,b+.95*e,V,.06); o=bola(x,y,b+1.22*e,.13*e,V); o.scale=(1,.1,1.15); o=bola(x,y,b+.98*e,.22*e,V); o.scale=(1,.06,.45); caixa(x-.24*e,y-.01,x+.24*e,y,b+1.29*e,b+1.33*e,V,.01); caixa(x-.13*e,y-.01,x+.13*e,y,b+1.32*e,b+1.46*e,V,.02)
    caixa(x-w/2,l-.10,x+w/2,l-.09,z,z+h,liso('vid_f','cfe0ff',.02,alfa=.10,coat=1),0)
    for i in range(nx+1): q=x-w/2+w*i/nx; caixa(q-.025,l-.13,q+.025,l-.04,z,z+h,K,.004)
    for i in range(nz+1): q=z+h*i/nz; caixa(x-w/2,l-.13,x+w/2,l-.05,q-.02,q+.02,K,.004)
    if mold:
        for s in(-1,1): caixa(x+s*(w/2+.09)-.09,l-.05,x+s*(w/2+.09)+.09,l+.10,z-.1,z+h+.1,C,.015)
        caixa(x-w/2-.24,l-.05,x+w/2+.24,l+.16,z+h+.05,z+h+.20,C,.02); caixa(x-w/2-.16,l-.05,x+w/2+.16,l+.12,z+h+.18,z+h+.36,C,.02); caixa(x-w/2-.22,l-.05,x+w/2+.22,l+.20,z-.16,z-.04,C,.02)
    if acesa>.5: ponto(x,l+.55,z+h*.45,26*acesa*w*h,cor,.3).visible_camera=False
def casa():
    M=mats(); P,C,T=M['par'],M['can'],M['tel']; MB=liso('mold_j','aeb3b2',.55)
    caixa(-8.6,-7,8.6,0,0,7.4,P,0); 
    for z,e in((.0,.9),(3.55,.16),(7.15,.28)): caixa(-8.75,-7.1,8.75,.12 if e<.5 else .16,z,z+e,C,.03)
    telhado4(-8.6,-7,8.6,0,7.4,3.0,T,.42)
    # corpo central avancado com frontao
    caixa(-2.35,-5,2.35,1.3,0,8.1,P,0); 
    for z,e in((.0,.9),(3.55,.16),(7.9,.25)): caixa(-2.50,-5,2.50,1.44,z,z+e,C,.03)
    frontao(-2.35,2.35,-5,1.3,8.1,3.0,T,P)
    for s in(-1,1):
        for k in range(17): z=.95+k*.44; caixa(s*2.35-.17,1.1,s*2.35+.17,1.36,z,z+.38,C,.02) if k%1==0 else None
        for k in range(15): z=.95+k*.44; caixa(s*8.6-.2,-.2,s*8.6+.2,.07,z,z+.38,C,.02)
    cil(0,1.22,9.0,9.0,.52,MB,n=40,eixo='y',comp=.30); cil(0,1.30,9.0,9.0,.42,liso('luz_oculo','ffb95e',1,emite=5),n=40,eixo='y',comp=.20).location.z=9.0
    for a in(0,math.pi/2): o=caixa(-.42,-.03,.42,.03,-.02,.02,M['mad'],0); o.location=(0,-1.42,9.0); o.rotation_euler=(0,a,0)
    # torre
    tx=-5.6; r=1.75; cil(tx,.35,0,11.2,r,P,n=8).rotation_euler[2]=math.pi/8
    for z,e,q in((0,.9,.12),(3.55,.18,.10),(7.3,.22,.14),(11.0,.35,.24)): cil(tx,.35,z,z+e,r+q,C,n=8).rotation_euler[2]=math.pi/8
    o=cil(tx,.35,11.35,15.6,r+.42,T,r2=.05,n=8); o.rotation_euler[2]=math.pi/8; tubo([(tx,-.35,15.5),(tx,-.35,17.0)],.035,M['fer']); bola(tx,.35,15.75,.13,latao_v()); 
    o=caixa(tx-.42,.33,tx+.42,.37,16.35,16.40,M['fer'],0); caixa(tx+.1,.34,tx+.42,.36,16.40,16.60,M['fer'],0)
    lf=.35+r*math.cos(math.pi/8); 
    for z,h,a,t in((1.25,1.9,1,1),(4.5,2.0,1,0),(8.35,1.9,1,3)): jan(tx,lf,z,.92,h,a,tom=t,vulto=1.25 if z==4.5 else None)
    for s in(-1,1):
        for z,h,a in((4.5,2.0,.8),(8.35,1.9,.8)):
            ang=s*math.pi/4; d=r*math.cos(math.pi/8)+.02; q=quadro(tx+math.sin(ang)*d,-(.35+math.cos(ang)*d),z+h/2,.72,h,liso('luz_lat','ffb356',1,emite=2.6)); q.rotation_euler[2]=ang
            for k in range(5): q=caixa(-.38,-.03,.38,.03,-.02,.02,M['mad'],0); q.location=(tx+math.sin(ang)*(d+.03),-(.35+math.cos(ang)*(d+.03)),z+h*k/4); q.rotation_euler[2]=ang
            for k in(-1,0,1): q=caixa(-.025,-.03,.025,.03,-h/2,h/2,M['mad'],0); q.location=(tx+math.sin(ang)*(d+.03)+math.cos(ang)*.36*k,-(.35+math.cos(ang)*(d+.03))+math.sin(ang)*.36*k,z+h/2); q.rotation_euler[2]=ang
    # janelas
    for x,z,a,t in((3.55,1.3,1,0),(5.35,1.3,0,0),(7.15,1.3,1,2),(3.55,4.45,1,3),(5.35,4.45,1,1),(7.15,4.45,0,0),(-7.95,1.3,0,0),(-7.95,4.45,1,2),(-3.15,1.3,1,2),(-3.15,4.45,0,0)): jan(x,0,z,1.0,2.05,a,tom=t)
    for x,a,t in((-1.35,1,1),(0,1,0),(1.35,1,3)): jan(x,1.3,4.45,.92,2.5,a,tom=t,nz=5)
    # aguas-furtadas
    for x,a in((4.4,1),(6.6,0)):
        caixa(x-.62,-1.6,x+.62,-.55,7.6,9.25,P,0); frontao(x-.62,x+.62,-3,-.55,9.25,.75,T,P); jan(x,-.55,7.95,.72,1.15,a,tom=2,nz=3,mold=False)
    # chamines
    for x,l,z in((2.9,-3.6,12.6),(7.4,-3.8,12.0),(-7.6,-4,12.2)): caixa(x-.45,l-.45,x+.45,l+.45,7,z,tex('tij_ch','church_bricks_03',2,ganho=.45,tinta='a9b6c8'),.02); caixa(x-.55,l-.55,x+.55,l+.55,z-.25,z,C,.03); [cil(x+q,l,z,z+.45,.13,liso('barro_c','5a3a30',.8),n=14) for q in(-.2,.2)]
    # portico
    for i in range(5): caixa(-2.0-.28*i,1.3,2.0+.28*i,3.45+.36*i,.72-.18*i-.18,.90-.18*i,tex('deg','stone_tile_wall',2,ganho=.6,tinta='b9c6d8',rug=.15),.02)
    for x in(-1.72,-.98,.98,1.72): torno(x,3.05,.90,[(0,0),(.22,0),(.22,.10),(.17,.16),(.155,.3),(.135,2.35),(.16,2.42),(.21,2.5),(.21,2.6),(0,2.6)],MB,28)
    caixa(-2.05,1.3,2.05,3.35,3.50,3.72,MB,.03); caixa(-2.2,1.3,2.2,3.5,3.72,3.90,MB,.03); 
    for i in range(15): torno(-1.96+i*.28,3.32,3.90,[(.05,0),(.05,.04),(.03,.08),(.06,.25),(.03,.42),(.05,.48),(0,.48)],MB,12)
    caixa(-2.1,3.22,2.1,3.42,4.38,4.48,MB,.02)
    # porta dupla com bandeira acesa
    D=tex('porta_e','wooden_panels',1.5,ganho=1.0,tinta='ffb0a0',rug=.3,coat=.4)
    for s in(-1,1): a=sorted((s*.02,s*.68)); caixa(a[0],1.25,a[1],1.38,.90,3.0,D,.015); bola(s*.09,1.43,1.95,.05,latao()); a=sorted((s*.70,s*.90)); caixa(a[0],1.28,a[1],1.46,.90,3.45,MB,.02)
    quadro(0,-1.40,3.20,1.3,.36,liso('bandeira','ffc46a',1,emite=7)); caixa(-.92,1.28,.92,1.5,3.38,3.5,MB,.02); [caixa(q-.015,1.38,q+.015,1.44,3.02,3.38,M['mad'],0) for q in(-.4,0,.4)]
    torno(0,2.35,2.80,[(0,0),(.11,.02),(.14,.30),(.09,.40),(.02,.46),(.015,.72)],liso('lampiao_p','ffcf80',.4,emite=12),16); ponto(0,2.45,2.6,150,'ffbd6a',.15)
    for s in(-1,1):
        torno(s*1.25,1.42,2.1,[(0,0),(.05,.02),(.10,.24),(.05,.32),(0,.36)],liso('arand','ffcf80',.4,emite=10),12); ponto(s*1.25,1.75,2.3,18,'ffbd6a',.08)
        caixa(s*2.55-.28,3.4,s*2.55+.28,3.96,0,.62,C,.03); torno(s*2.55,3.68,.62,[(.10,0),(.12,.05),(.08,.12),(.26,.34),(.34,.50),(.30,.52),(0,.45)],C,28); poe('shrub_02',s*2.55,3.68,1.05,partes=[3],alt=.75,rot=40*s)
def terreno():
    # gramado e caminho molhado
    G=tex('grama_e','grass_ground',4,tinta=(.16,.34,.40,1),ganho=.8,rug=.4,relevo=.8,mundo=True); PL.plano(-60,-30,60,32,0,G,'gr',esp=0)
    m=bpy.data.materials.new('molhado'); m.use_nodes=True; t=m.node_tree; L=t.links.new; b=t.nodes['Principled BSDF']; no=PL._no; g=no(t,'ShaderNodeNewGeometry'); mp=no(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/2.2,)*3; L(g.outputs['Position'],mp.inputs[0])
    d=no(t,'ShaderNodeTexImage'); d.image=img(acha('cobblestone_floor_08')); L(mp.outputs[0],d.inputs[0]); h=no(t,'ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=.35; h.inputs['Value'].default_value=.42; L(d.outputs[0],h.inputs['Color']); x=no(t,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=1; L(h.outputs[0],x.inputs[6]); x.inputs[7].default_value=H('a9bcd6'); 
    n=no(t,'ShaderNodeTexNoise',Scale=.55,Detail=5.); L(g.outputs['Position'],n.inputs['Vector']); r=no(t,'ShaderNodeValToRGB'); L(n.outputs[0],r.inputs[0]); q=r.color_ramp.elements; q[0].position=.47; q[0].color=(0,0,0,1); q[1].position=.56; q[1].color=(1,1,1,1)   # 1 = poca
    mr=no(t,'ShaderNodeMapRange'); mr.inputs[3].default_value=.24; mr.inputs[4].default_value=.015; L(r.outputs[0],mr.inputs[0]); L(mr.outputs[0],b.inputs['Roughness'])
    y=no(t,'ShaderNodeMix',data_type='RGBA'); L(r.outputs[0],y.inputs[0]); L(x.outputs[2],y.inputs[6]); y.inputs[7].default_value=(.006,.010,.016,1); L(y.outputs[2],b.inputs['Base Color'])
    bp=no(t,'ShaderNodeBump'); bp.inputs['Distance'].default_value=.05; L(d.outputs[0],bp.inputs['Height']); mr2=no(t,'ShaderNodeMapRange'); mr2.inputs[3].default_value=.9; mr2.inputs[4].default_value=.0; L(r.outputs[0],mr2.inputs[0]); L(mr2.outputs[0],bp.inputs['Strength'])
    v=no(t,'ShaderNodeTexVoronoi',Scale=5.); L(g.outputs['Position'],v.inputs['Vector']); w=no(t,'ShaderNodeMath',operation='SINE'); ml=no(t,'ShaderNodeMath',operation='MULTIPLY'); ml.inputs[1].default_value=60; L(v.outputs['Distance'],ml.inputs[0]); L(ml.outputs[0],w.inputs[0]); b2=no(t,'ShaderNodeBump'); b2.inputs['Strength'].default_value=.05; b2.inputs['Distance'].default_value=.01; L(w.outputs[0],b2.inputs['Height']); L(bp.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.06
    def borda(l): return 1.35+.10*math.sin(l*.9)+max(0,(7-l))*.16
    bm=bmesh.new(); N=60; A=[]
    for i in range(N+1): l=3.2+i*(28-3.2)/N; A.append([bm.verts.new((s*borda(l),-l,.03)) for s in(-1,1)])
    for a,c in zip(A,A[1:]): bm.faces.new((a[0],a[1],c[1],c[0]))
    PL._bm('caminho',bm,m); E=liso('guia','59636e',.5,varia=.2)
    for i in range(N*1):
        l=3.4+i*.41
        for s in(-1,1): o=caixa(-.10,-.18,.10,.18,0,.12,E,.03); o.location=(s*(borda(l)+.10),-l,.06); o.rotation_euler[2]=R.uniform(-.08,.08)
    # sebes, canteiros e arvores
    for s in(-1,1):
        l=4.6
        while l<21: 
            k=borda(l)+.75+R.uniform(0,.35); poe('shrub_02',s*k,l,0,partes=[R.randrange(4)],alt=R.uniform(.55,1.05),rot=R.uniform(0,360)); 
            if R.random()<.6: poe('fern_02',s*(borda(l)+.42),l+.3,0,partes=[1],alt=.42,rot=R.uniform(0,360))
            if R.random()<.8: poe('shrub_02',s*(k+1.3+R.random()),l,0,partes=[R.randrange(4)],alt=R.uniform(.9,1.7),rot=R.uniform(0,360))
            l+=.62
        for x in range(9): poe('shrub_02',s*(3.1+x*.72),1.0+R.random()*.6,0,partes=[R.randrange(4)],alt=R.uniform(.7,1.15),rot=R.uniform(0,360))
    for x,l,h,r in((-6.6,9.5,8.6,40),(6.9,8.0,9.4,160),(-11.5,-3,12,200),(11.5,-4,12.5,20),(5.9,15.5,7.4,290)): poe('island_tree_01',x,l,-.1,alt=h,rot=r)
    # portao aberto com pilares e lampioes
    P=tex('par','white_sandstone_bricks',3.0); C=liso('cant','8f97a0',.6); lg=14.2
    for s in(-1,1):
        x=s*2.35; caixa(x-.38,lg-.38,x+.38,lg+.38,0,2.55,P,.02); caixa(x-.47,lg-.47,x+.47,lg+.47,0,.35,C,.03); caixa(x-.48,lg-.48,x+.48,lg+.48,2.55,2.75,C,.03); caixa(x-.34,lg-.34,x+.34,lg+.34,2.75,2.88,C,.03)
        torno(x,lg,2.88,[(0,0),(.14,0),(.05,.06),(.05,.14),(.17,.18),(.22,.62),(.26,.64),(.16,.80),(.04,.88),(.03,.98),(0,1.0)],ferro(),6); torno(x,lg,3.08,[(0,0),(.155,.0),(.20,.42),(0,.42)],liso('vid_lamp','ffcf86',.3,emite=14),6); ponto(x,lg+.35,3.35,60,'ffbf70',.12); ponto(x-s*.5,lg,3.3,30,'ffbf70',.12)
        q=poe('large_iron_gate',x-s*.28,lg-.85,.02,rot=90,alt=2.5,partes=[0] if False else None,esc=(.42,1,1)) if False else None
        # folha de portao em ferro batido, aberta para dentro
        F=ferro(); g=lambda u,z:(x-s*.34,-(lg-.15-u*1.65),z)
        for z in(.18,1.0,2.05): tubo([g(0,z),g(1,z)],.022,F,res=2)
        for i in range(12): u=i/11; h=2.25+.45*math.sin(u*math.pi/2); tubo([g(u,.08),g(u,h)],.014,F,res=2); o=torno(g(u,0)[0],-g(u,0)[1],h,[(.03,0),(.02,.05),(0,.14)],F,8)
        pts=[g(u,2.15+.42*math.sin(u*math.pi/2)) for u in(0,.33,.66,1)]; tubo(pts,.024,F,res=2)
        for xx in range(1,8): # grade baixa para os lados
            for i in range(5): X=s*(2.75+(xx-1)*1.0+i*.2); tubo([(X,-lg,.5),(X,-lg,1.7)],.014,F,res=2); torno(X,lg,1.7,[(.03,0),(.02,.05),(0,.13)],F,6)
            caixa(min(s*(2.7+(xx-1)),s*(2.7+xx)),lg-.16,max(s*(2.7+(xx-1)),s*(2.7+xx)),lg+.16,0,.5,P,.01)
        tubo([(s*2.7,-lg,1.5),(s*9.7,-lg,1.5)],.02,F,res=2)
    for x,l,h in((-3.3,7.6,.0),(3.3,7.6,.0)):
        poe('street_lamp_01',x,l,0,alt=3.5,rot=90 if x<0 else -90) if False else None
def ceu():
    m=bpy.data.materials.new('ceu'); m.use_nodes=True; t=m.node_tree; L=t.links.new; t.nodes.clear(); no=PL._no; o=no(t,'ShaderNodeOutputMaterial'); e=no(t,'ShaderNodeEmission'); L(e.outputs[0],o.inputs[0]); g=no(t,'ShaderNodeTexCoord'); mp=no(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.030,.030,.060); L(g.outputs['Object'],mp.inputs[0]); n=no(t,'ShaderNodeTexNoise',Scale=1.,Detail=9.,Roughness=.58); L(mp.outputs[0],n.inputs['Vector']); r=no(t,'ShaderNodeValToRGB'); L(n.outputs[0],r.inputs[0]); q=r.color_ramp.elements; q[0].position=.36; q[0].color=H('070d18'); q[1].position=.70; q[1].color=H('3b5578'); k=q.new(.52); k.color=H('16243a')
    # clarao da lua atras das nuvens
    s=no(t,'ShaderNodeVectorMath',operation='DISTANCE'); s.inputs[1].default_value=(13,0,16); L(g.outputs['Object'],s.inputs[0]); mr=no(t,'ShaderNodeMapRange'); mr.inputs[1].default_value=3; mr.inputs[2].default_value=34; mr.inputs[3].default_value=3.2; mr.inputs[4].default_value=.75; mr.interpolation_type='SMOOTHERSTEP'; L(s.outputs['Value'],mr.inputs[0]); L(mr.outputs[0],e.inputs[1])
    L(r.outputs[0],e.inputs[0]); q=quadro(0,45,28,160,110,m); 
def monta():
    nova(); grupo('casa'); casa(); grupo('terra'); terreno(); ceu()
    mundo('2b4470',.16); area((16,22,30),(0,-2,4),5200,9,'9fc0ff'); area((-16,-20,16),(0,-4,3),1500,10,'6f92d8'); area((0,-24,9),(0,-9,0),170,7,'7fa0e0')
def camera():
    k=bpy.data.cameras.new('cam'); k.sensor_fit='VERTICAL'; k.sensor_height=36; k.lens=23.5; o=bpy.data.objects.new('cam',k); bpy.context.scene.collection.objects.link(o); o.location=(.12,-25.5,1.75); o.rotation_euler=(math.radians(91.2),0,0); k.shift_y=.145*1.0; bpy.context.scene.camera=o; k.clip_end=300
if __name__=='__main__':
    a=sys.argv; h=int(a[2]) if len(a)>2 else 844; am=int(a[3]) if len(a)>3 else 40
    TRATA.update({'shrub_02':dict(ganho=.55,tinta='7fb0c0'),'fern_02':dict(ganho=.55,tinta='8fc0c0'),'island_tree_01':dict(ganho=.45,tinta='7fa0b8')})
    monta(); camera(); motor(round(h*1170/2532),h,am,.02 if am>100 else .05,exp=.25); r=bpy.context.scene.render
    if len(a)>4: f0,f1=map(float,a[4].split(',')); r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x=0,1; r.border_min_y,r.border_max_y=f0,f1
    r.filepath=a[1]; bpy.ops.render.render(write_still=True)
    if os.environ.get('NEVOA'):
        # segunda passada: distancia em cinza, para a neblina da pos-producao
        m=bpy.data.materials.new('dist'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=PL._no(t,'ShaderNodeOutputMaterial'); e=PL._no(t,'ShaderNodeEmission'); c=PL._no(t,'ShaderNodeCameraData'); mr=PL._no(t,'ShaderNodeMapRange'); mr.inputs[1].default_value=4; mr.inputs[2].default_value=60; t.links.new(c.outputs['View Distance'],mr.inputs[0]); t.links.new(mr.outputs[0],e.inputs[0]); t.links.new(e.outputs[0],o.inputs[0]); bpy.context.view_layer.material_override=m; s=bpy.context.scene; s.cycles.samples=8; s.cycles.use_denoising=False; s.view_settings.view_transform='Raw'; s.view_settings.look='None'; s.view_settings.exposure=0; r.filepath=a[1].replace('.png','_dist.png'); bpy.ops.render.render(write_still=True)
