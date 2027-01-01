# Ferramentas de modelagem do casarao (Blender 5.3, Cycles). Mundo: x = coluna, y = -linha, z = altura, 1 = uma casa.
import bpy, bmesh, math, os, json, glob, random
from mathutils import Vector, Matrix, Euler
MAT=os.environ.get('MATERIAL','/home/user/_material')
TR=os.environ.get('TRAB','/tmp/claude-0/s/402155607738/scratchpad/quemfoi/planta'); TX=TR+'/tx'
INFO=json.load(open(TR+'/acervo.json'))
cena=None; COL=None
def nova():
    global cena,COL
    bpy.ops.wm.read_factory_settings(use_empty=True); cena=bpy.context.scene; COL=cena.collection
    _mats.clear(); _ins.clear(); return cena
def grupo(nome):
    global COL
    COL=bpy.data.collections.new(nome); bpy.context.scene.collection.children.link(COL); return COL
def H(s,a=1):
    s=s.lstrip('#'); f=lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(f(int(s[i:i+2],16)/255) for i in(0,2,4))+(a,)
# ---------------- materiais ----------------
_mats={}
def _no(t,tipo,**k):
    n=t.nodes.new(tipo)
    for a,b in k.items():
        if a in n.inputs: n.inputs[a].default_value=b
        else: setattr(n,a,b)
    return n
def liso(nome,cor,rug=.5,metal=0,brilho=0,emite=0,transp=0,ior=1.45,alfa=1,coat=0,sheen=0,sss=0,varia=0):
    if nome in _mats: return _mats[nome]
    m=bpy.data.materials.new(nome); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; c=H(cor) if isinstance(cor,str) else cor
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal; b.inputs['IOR'].default_value=ior
    b.inputs['Transmission Weight'].default_value=transp; b.inputs['Coat Weight'].default_value=coat; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Alpha'].default_value=alfa
    b.inputs['Subsurface Weight'].default_value=sss
    if emite: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emite
    if varia:
        t=m.node_tree; n=_no(t,'ShaderNodeTexNoise',Scale=9.,Detail=4.); g=_no(t,'ShaderNodeTexCoord'); t.links.new(g.outputs['Object'],n.inputs['Vector'])
        h=_no(t,'ShaderNodeHueSaturation'); h.inputs['Color'].default_value=c; mr=_no(t,'ShaderNodeMapRange'); mr.inputs[3].default_value=1-varia; mr.inputs[4].default_value=1+varia
        t.links.new(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0],mr.inputs[0]); t.links.new(mr.outputs[0],h.inputs['Value']); t.links.new(h.outputs[0],b.inputs['Base Color'])
    _mats[nome]=m; return m
def acha(nome,tipo='diff'):
    for p in(f'{MAT}/polyhaven-textures-*/{nome}/2k/*_{tipo}_*',f'{MAT}/polyhaven-textures-*/{nome}/2k/*_col*' if tipo=='diff' else '-',f'{MAT}/polyhaven-textures-*/{nome}/2k/*_albedo*' if tipo=='diff' else '-'):
        f=sorted(glob.glob(p))
        if f: return f[0]
def img(f,cor=True):
    i=bpy.data.images.load(f,check_existing=True)
    if not cor: i.colorspace_settings.name='Non-Color'
    return i
def tex(chave,nome,esc=1,tinta=None,ganho=1,sat=1,rug=None,relevo=.15,coat=0,rot=0,mundo=False,metal=0,gira=(0,0,0),mist=None,sheen=0):
    """material com textura CC0 projetada em caixa; esc = casas que a figura cobre"""
    if chave in _mats: return _mats[chave]
    m=bpy.data.materials.new(chave); m.use_nodes=True; t=m.node_tree; L=t.links.new; b=t.nodes['Principled BSDF']
    g=_no(t,'ShaderNodeNewGeometry') if mundo else _no(t,'ShaderNodeTexCoord'); mp=_no(t,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/esc,)*3; mp.inputs['Rotation'].default_value=(gira[0],gira[1],gira[2] or rot)
    L(g.outputs['Position' if mundo else 'Object'],mp.inputs['Vector'])
    def im(tp,cor):
        f=nome if (nome.startswith('/') and tp=='diff') else (None if nome.startswith('/') else acha(nome,tp))
        if not f: return None
        i=_no(t,'ShaderNodeTexImage'); i.image=img(f,cor); i.projection='BOX'; i.projection_blend=.15; L(mp.outputs[0],i.inputs['Vector']); return i
    d=im('diff',True); h=_no(t,'ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=ganho; L(d.outputs[0],h.inputs['Color']); s=h.outputs[0]
    if tinta:
        x=_no(t,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=1; L(s,x.inputs[6]); x.inputs[7].default_value=H(tinta) if isinstance(tinta,str) else tinta; s=x.outputs[2]
    if mist:
        x=_no(t,'ShaderNodeMix',data_type='RGBA'); x.inputs[0].default_value=mist[1]; L(s,x.inputs[6]); x.inputs[7].default_value=H(mist[0]); s=x.outputs[2]
    L(s,b.inputs['Base Color'])
    if rug is None:
        r=im('rough',False)
        if r: L(r.outputs[0],b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=rug
    if relevo:
        bp=_no(t,'ShaderNodeBump'); bp.inputs['Strength'].default_value=relevo; bp.inputs['Distance'].default_value=.02; L(d.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Roughness'].default_value=.12; b.inputs['Sheen Weight'].default_value=sheen
    _mats[chave]=m; return m
def figura(chave,f,rug=.8,ganho=1,sat=1,emite=0,alfa=False,sheen=0,coat=0,mist=None):
    """figura inteira no UV do objeto"""
    if chave in _mats: return _mats[chave]
    m=bpy.data.materials.new(chave); m.use_nodes=True; t=m.node_tree; L=t.links.new; b=t.nodes['Principled BSDF']; i=_no(t,'ShaderNodeTexImage'); i.image=img(f); i.extension='EXTEND'
    h=_no(t,'ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=ganho; L(i.outputs[0],h.inputs['Color']); s=h.outputs[0]
    if mist: x=_no(t,'ShaderNodeMix',data_type='RGBA'); x.inputs[0].default_value=mist[1]; L(s,x.inputs[6]); x.inputs[7].default_value=H(mist[0]); s=x.outputs[2]
    L(s,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Coat Weight'].default_value=coat
    if emite: L(h.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emite
    if alfa: L(i.outputs[1],b.inputs['Alpha'])
    bp=_no(t,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.25; bp.inputs['Distance'].default_value=.01; L(i.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
    _mats[chave]=m; return m
# paleta comum
def nogueira(): return tex('nogueira','dark_wood',1.6,ganho=1.15,rug=.35,coat=.35)
def mogno(): return tex('mogno','rosewood_veneer1',1.4,ganho=.9,rug=.28,coat=.5)
def carvalho(): return tex('carvalho','cherry_veneer',1.3,tinta='c98f55',rug=.4,coat=.2)
def latao(): return liso('latao','d8a548',.22,1)
def latao_v(): return liso('latao_v','a87a36',.38,1)
def cobre(): return liso('cobre','d07a4a',.25,1)
def ferro(): return liso('ferro','1b1d20',.45,.7)
def cromo(): return liso('cromo','dfe3e6',.08,1)
def vidro(): return liso('vidro','e8fbff',.02,transp=1,ior=1.1)
def creme(): return liso('creme','efe3c6',.55)
def branco(): return liso('branco','f3efe6',.35)
def preto(): return liso('preto','0d0e10',.12,coat=1)
# ---------------- formas ----------------
def obj(nome,me,mat=None,suave=False):
    o=bpy.data.objects.new(nome,me); COL.objects.link(o)
    if mat:
        for m in(mat if isinstance(mat,(list,tuple)) else [mat]): me.materials.append(m)
    if suave:
        for p in me.polygons: p.use_smooth=True
    return o
def _bm(nome,bm,mat,suave=False):
    me=bpy.data.meshes.new(nome); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return obj(nome,me,mat,suave)
def caixa(c0,l0,c1,l1,z0,z1,mat,ch=.012,nome='caixa',seg=2):
    """caixa pela pegada em casas"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); sx,sy,sz=c1-c0,l1-l0,z1-z0
    bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    ch=min(ch,min(sx,sy,sz)*.45)
    if ch>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=ch,segments=seg,profile=.6,affect='EDGES')
    o=_bm(nome,bm,mat,False); o.location=((c0+c1)/2,-(l0+l1)/2,(z0+z1)/2)
    for p in o.data.polygons: p.use_smooth=True
    _plano(o); return o
def _plano(o,ang=.6):
    try: o.data.set_sharp_from_angle(angle=ang)
    except Exception: pass
def cil(c,l,z0,z1,r,mat,r2=None,n=32,ch=.0,eixo='z',nome='cil',comp=None):
    bm=bmesh.new(); h=(z1-z0) if comp is None else comp
    bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if ch: 
        ed=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)]
        bmesh.ops.bevel(bm,geom=ed,offset=ch,segments=3,affect='EDGES')
    o=_bm(nome,bm,mat,True); o.location=(c,-l,(z0+z1)/2)
    if eixo=='x': o.rotation_euler=(0,math.pi/2,0)
    if eixo=='y': o.rotation_euler=(math.pi/2,0,0)
    _plano(o); return o
def torno(c,l,z,perfil,mat,n=48,nome='torno',s=1,ang=.7):
    """perfil [(raio,altura)...]"""
    bm=bmesh.new(); an=[]
    for r,h in perfil:
        an.append([bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),h)) for i in range(n)] if r>1e-5 else [bm.verts.new((0,0,h))])
    for a,b in zip(an,an[1:]):
        for i in range(n):
            j=(i+1)%n
            if len(a)==1 and len(b)==1: continue
            if len(a)==1: bm.faces.new((a[0],b[i],b[j]))
            elif len(b)==1: bm.faces.new((a[i],a[j],b[0]))
            else: bm.faces.new((a[i],a[j],b[j],b[i]))
    o=_bm(nome,bm,mat,True); o.location=(c,-l,z); o.scale=(s,s,s); _plano(o,ang); return o
def tubo(pts,r,mat,nome='tubo',fecha=False,res=6,tam=None):
    """tubo liso por pontos do mundo (x,y,z); tam = lista de raios relativos"""
    cu=bpy.data.curves.new(nome,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.resolution_u=8; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS' if len(pts)>3 else 'POLY'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=1 if tam is None else tam[i]
    if len(pts)>3: sp.order_u=4; sp.use_endpoint_u=not fecha
    sp.use_cyclic_u=fecha; cu.materials.append(mat); o=bpy.data.objects.new(nome,cu); COL.objects.link(o); return o
def prisma(pts,z0,z1,mat,ch=.01,nome='prisma'):
    """contorno em casas [(c,l)...] subido de z0 a z1"""
    bm=bmesh.new(); vs=[bm.verts.new((c,-l,z0)) for c,l in pts]; f=bm.faces.new(vs); r=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,0,z1-z0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
    if ch:
        ed=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6]; bmesh.ops.bevel(bm,geom=ed,offset=ch,segments=2,affect='EDGES')
    o=_bm(nome,bm,mat,True); _plano(o,.5); return o
def plano(c0,l0,c1,l1,z,mat,nome='plano',esp=.012):
    """folha fina com UV inteiro (tapete, quadro deitado)"""
    bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap'); P=[(c0,l1,0,0),(c1,l1,1,0),(c1,l0,1,1),(c0,l0,0,1)]
    vs=[bm.verts.new((a,-b,z)) for a,b,_,_ in P]; f=bm.faces.new(vs)
    for lp,p in zip(f.loops,P): lp[uv].uv=(p[2],p[3])
    if esp:
        bx=[bm.verts.new((a,-b,z-esp)) for a,b,_,_ in P]
        for i in range(4):
            j=(i+1)%4; g=bm.faces.new((vs[i],bx[i],bx[j],vs[j]))
            for lp,p in zip(g.loops,(P[i],P[i],P[j],P[j])): lp[uv].uv=(p[2]*.98+.01,p[3]*.98+.01)
    return _bm(nome,bm,mat)
def disco(c,l,r,z,mat,esp=.012,n=96):
    bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap'); vs=[bm.verts.new((c+r*math.cos(2*math.pi*i/n),-l+r*math.sin(2*math.pi*i/n),z)) for i in range(n)]; f=bm.faces.new(vs)
    for i,lp in enumerate(f.loops): lp[uv].uv=(.5+.5*math.cos(2*math.pi*i/n),.5+.5*math.sin(2*math.pi*i/n))
    bx=[bm.verts.new((v.co.x,v.co.y,z-esp)) for v in vs]
    for i in range(n): bm.faces.new((vs[i],bx[i],bx[(i+1)%n],vs[(i+1)%n]))
    return _bm('disco',bm,mat)
def quadro(cx,y,zc,w,h,mat,prof=0,rotz=0,nome='folha'):
    """folha em pe virada para o sul, com UV"""
    bm=bmesh.new(); uv=bm.loops.layers.uv.new('UVMap'); P=[(-w/2,-h/2,0,0),(w/2,-h/2,1,0),(w/2,h/2,1,1),(-w/2,h/2,0,1)]; vs=[bm.verts.new((a,0,b)) for a,b,_,_ in P]; f=bm.faces.new(vs)
    for lp,p in zip(f.loops,P): lp[uv].uv=(p[2],p[3])
    o=_bm(nome,bm,mat); o.location=(cx,y,zc); o.rotation_euler=(0,0,rotz); return o
def almofada(c,l,z,w,p,h,mat,rot=0,nome='almofada',mole=1.0,tomba=0):
    """bloco estofado: cubo arredondado"""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=5,use_grid_fill=True)
    e=.18+.22*mole
    for v in bm.verts:
        x,y,k=[2*a for a in v.co]; n=6-3.2*mole; q=(abs(x)**n+abs(y)**n+abs(k)**n)**(1/n); m=max(abs(x),abs(y),abs(k)); v.co=Vector((x,y,k))*(m/q if q else 1)*.5; v.co.z*=1+.12*(1-min(1,abs(2*v.co.x)))*(1-min(1,abs(2*v.co.y)))*mole
    bmesh.ops.scale(bm,vec=(w,p,h),verts=bm.verts); o=_bm(nome,bm,mat,True); o.location=(c,-l,z+h/2); o.rotation_euler=(tomba,0,math.radians(rot)); md=o.modifiers.new('s','SUBSURF'); md.levels=1; md.render_levels=1; return o
# ---------------- acervo CC0 ----------------
_ins={}
def _origem(nome,partes):
    k=(nome,tuple(partes) if partes else None)
    if k in _ins: return _ins[k]
    fn='A_'+nome
    if fn not in bpy.data.collections:
        with bpy.data.libraries.load(TR+'/acervo.blend',link=False) as(a,b): b.collections=[fn]
        col=bpy.data.collections.get(fn)
        for o in col.objects:
            for s in o.material_slots:
                if s.material: _trata(nome,s.material); _acende(s.material)
    src=bpy.data.collections[fn]; lst=INFO[nome]; ids=partes if partes is not None else range(len(lst)); nm=[lst[i] for i in ids]
    mn=Vector([min(x[1][i] for x in nm) for i in range(3)]); mx=Vector([max(x[2][i] for x in nm) for i in range(3)])
    c=bpy.data.collections.new('I_'+nome+('' if partes is None else '_'+'_'.join(map(str,partes))))
    for x in nm:
        o=src.objects.get(x[0]) or next((q for q in src.objects if q.name.split('.')[0]==x[0].split('.')[0]),None)
        if o: c.objects.link(o)
    c.instance_offset=(mn+mx)/2; _ins[k]=(c,mx-mn); return _ins[k]
TRATA={}
ACESO={'flame':('ffb347',12),'Chandelier_02_bulb':('ffdc9c',7),'Chandelier_03_glass':('ffc27a',2.2),'hanging_industrial_lamp_glass':('ffdca0',5),'wooden_lantern_01_glass':('ff9c40',1.1)}
def _acende(m):
    """chama de vela e vidro de lampada vem apagados do acervo"""
    for k,(c,f) in ACESO.items():
        if k in m.name and m.use_nodes:
            for b in m.node_tree.nodes:
                if b.type=='BSDF_PRINCIPLED':
                    for q in list(b.inputs['Emission Color'].links): m.node_tree.links.remove(q)
                    b.inputs['Emission Color'].default_value=H(c); b.inputs['Emission Strength'].default_value=f
def _trata(nome,m):
    """ajustes finos de cor por peca"""
    if nome not in TRATA or not m.use_nodes: return
    t=m.node_tree; b=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b: return
    a=TRATA[nome]; s=b.inputs['Base Color']
    if s.is_linked and ('ganho' in a or 'tinta' in a or 'sat' in a):
        f=s.links[0].from_socket; h=_no(t,'ShaderNodeHueSaturation'); h.inputs['Value'].default_value=a.get('ganho',1); h.inputs['Saturation'].default_value=a.get('sat',1); t.links.new(f,h.inputs['Color']); o=h.outputs[0]
        if 'tinta' in a: x=_no(t,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=a.get('forca',1); t.links.new(o,x.inputs[6]); x.inputs[7].default_value=H(a['tinta']); o=x.outputs[2]
        t.links.new(o,s)
def poe(nome,c,l,z=0,rot=0,s=1,partes=None,tomba=(0,0),larg=None,alt=None,esc=None):
    """coloca uma peca do acervo com a base em (c,l,z). rot em graus, 0 = de frente para o sul. larg/alt = ajusta pela largura/altura"""
    col,d=_origem(nome,partes)
    if larg: s=larg/d.x
    if alt: s=alt/d.z
    e=Vector(esc) if esc else Vector((1,1,1)); e=e*s
    R=Euler((math.radians(tomba[0]),math.radians(tomba[1]),0)).to_matrix(); R=Matrix.Rotation(math.radians(rot),3,'Z')@R
    zs=[(R@Vector((d.x*e.x*a/2,d.y*e.y*b/2,d.z*e.z*k/2))).z for a in(1,-1) for b in(1,-1) for k in(1,-1)]
    o=bpy.data.objects.new('p_'+nome,None); o.instance_type='COLLECTION'; o.instance_collection=col; o.empty_display_size=.1; COL.objects.link(o)
    o.matrix_world=Matrix.Translation((c,-l,z-min(zs)))@R.to_4x4()@Matrix.Diagonal((*e,1)); return o
# ---------------- luz e camera ----------------
def ponto(c,l,z,w,cor='ffb469',r=.08,nome='luz'):
    d=bpy.data.lights.new(nome,'POINT'); d.energy=w; d.color=H(cor)[:3]; d.shadow_soft_size=r; o=bpy.data.objects.new(nome,d); o.location=(c,-l,z); COL.objects.link(o)
    if r>=.15: o.visible_glossy=False
    return o
def foco(c,l,z,alvo,w,cor='ffd29a',ang=60,r=.1,mist=.6):
    d=bpy.data.lights.new('foco','SPOT'); d.energy=w; d.color=H(cor)[:3]; d.spot_size=math.radians(ang); d.spot_blend=mist; d.shadow_soft_size=r; o=bpy.data.objects.new('foco',d); o.location=(c,-l,z); o.rotation_euler=(Vector((alvo[0],-alvo[1],alvo[2]))-o.location).to_track_quat('-Z','Y').to_euler(); COL.objects.link(o); return o
def area(pos,alvo,w,tam,cor='ffffff',tam2=None):
    d=bpy.data.lights.new('area','AREA'); d.energy=w; d.color=H(cor)[:3]; d.size=tam
    if tam2: d.shape='RECTANGLE'; d.size_y=tam2
    o=bpy.data.objects.new('area',d); o.location=pos; o.rotation_euler=(Vector(alvo)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); COL.objects.link(o); return o
def mundo(cor,f):
    w=bpy.data.worlds.new('mundo'); bpy.context.scene.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=H(cor); b.inputs[1].default_value=f
def motor(w,h,am,limiar=.02,exp=0,look='AgX - Medium High Contrast',quica=6):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; c=s.cycles; c.device='CPU'; c.samples=am; c.use_adaptive_sampling=True; c.adaptive_threshold=limiar; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=quica; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=6; c.transparent_max_bounces=16; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6; c.use_light_tree=True
    s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('FIOS','4')); s.view_settings.view_transform='AgX'; s.view_settings.exposure=exp
    try: s.view_settings.look=look
    except Exception as e: print('look',e)
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'; s.render.use_persistent_data=False
