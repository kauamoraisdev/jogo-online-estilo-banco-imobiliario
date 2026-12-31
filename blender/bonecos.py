"""Bonequinhos do jogo. Uso: python3 bonecos.py <saida> <px> <amostras> [quais,separados] [angulos]"""
import bpy, sys, math, os
from mathutils import Vector
OUT, PX, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
Q = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(8)
NA = int(sys.argv[5]) if len(sys.argv) > 5 else 8
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; os.makedirs(OUT, exist_ok=True)
def mat(n, h, rough=.32, metal=0, em=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = [((int(h[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (1, 3, 5)]+[1]
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = .5 if not metal else 0; b.inputs['Coat Roughness'].default_value = .12
    if em: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = em
    return m
PELE, PRETO, BRANCO, OURO = mat('pele', '#f2b98a', .45), mat('preto', '#1a1326', .2), mat('branco', '#f7f3ea'), mat('ouro', '#ffc233', .22, 1)
PELE2, MARROM, CINZA, VIDRO = mat('pele2', '#8a5432', .45), mat('marrom', '#6b3f22', .55), mat('cinza', '#b9c3cf', .3, .7), mat('vidro', '#173a66', .05)
partes = []
def fim(o, m, liso=True, chanfro=0):
    o.data.materials.append(m); partes.append(o)
    if chanfro: b = o.modifiers.new('b', 'BEVEL'); b.width = chanfro; b.segments = 4; b.angle_limit = .6
    if liso:
        for p in o.data.polygons: p.use_smooth = True
    return o
def bola(p, r, m, e=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=p, rotation=rot); o = bpy.context.object; o.scale = e; return fim(o, m)
def torno(perfil, m, p=(0, 0, 0), rot=(0, 0, 0)):          # gira um perfil (raio, altura) em volta do eixo
    n = 56; v = [(r*math.cos(2*math.pi*k/n), r*math.sin(2*math.pi*k/n), z) for r, z in perfil for k in range(n)]
    f = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(perfil)-1) for k in range(n)]
    f += [tuple(reversed(range(n))), tuple(range((len(perfil)-1)*n, len(perfil)*n))]
    d = bpy.data.meshes.new('t'); d.from_pydata(v, [], f); d.update(); o = bpy.data.objects.new('t', d); S.collection.objects.link(o); o.location = p; o.rotation_euler = rot; return fim(o, m, True, .025)
def caixa(p, e, m, ch=.04, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = e; bpy.ops.object.transform_apply(location=False, rotation=False); return fim(o, m, True, ch)
def anel(p, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=56, minor_segments=16, location=p, rotation=rot); return fim(bpy.context.object, m)
def membro(a, b, r, m):
    a, b = Vector(a), Vector(b); d = b-a; bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=32, location=(a+b)/2, rotation=d.to_track_quat('Z', 'Y').to_euler()); fim(bpy.context.object, m); bola(a, r, m); bola(b, r, m)
def corpo(roupa, pele, calca, rosto=True):                 # frente = -Y
    for s in (-1, 1):
        membro((s*.2, 0, .5), (s*.21, 0, .2), .15, calca); bola((s*.22, -.07, .12), .18, PRETO, (1, 1.35, .68))
    torno([(.02, .42), (.3, .43), (.4, .55), (.4, .75), (.33, 1.0), (.24, 1.13), (.02, 1.15)], roupa)
    membro((-.33, 0, .98), (-.55, -.1, .68), .105, roupa); bola((-.58, -.13, .6), .125, pele)
    membro((.33, 0, .98), (.62, -.12, 1.2), .105, roupa); bola((.68, -.15, 1.29), .125, pele)
    bola((0, 0, 1.62), .56, pele, (1, .95, .93))
    if rosto:
        for s in (-1, 1):
            bola((s*.2, -.485, 1.62), .085, PRETO, (.85, .5, 1.2)); bola((s*.2-.025, -.532, 1.665), .026, BRANCO)
            bola((s*.36, -.40, 1.47), .075, mat('b', '#ef7d6c', .6), (1, .35, .6), (0, 0, s*.7)); bola((s*.555, 0, 1.6), .1, pele, (.5, 1, 1.1))
        import random
        c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .022; c.bevel_resolution = 4; sp = c.splines.new('BEZIER'); sp.bezier_points.add(2)
        for q, p in zip(sp.bezier_points, ((-.13, -.525, 1.47), (0, -.545, 1.405), (.13, -.525, 1.47))): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
        o = bpy.data.objects.new('s', c); S.collection.objects.link(o); c.materials.append(PRETO); partes.append(o)
def pirata():
    v = mat('v', '#d8262e'); corpo(v, PELE, PRETO); torno([(.41, .62), (.42, .64), (.42, .72), (.41, .74)], MARROM); caixa((0, -.42, .68), (.16, .06, .14), OURO)
    torno([(.3, 1.86), (.78, 1.84), (.82, 1.88), (.56, 1.95), (.5, 2.1), (.38, 2.25), (.02, 2.3)], PRETO); anel((0, 0, 1.96), .545, .035, OURO)
    bola((0, -.55, 2.09), .1, BRANCO, (1, .5, 1)); bola((.2, -.52, 1.63), .13, PRETO, (1, .35, 1)); anel((0, -.02, 1.72), .55, .018, PRETO, (.1, .32, 0))
def astronauta():
    corpo(BRANCO, BRANCO, BRANCO, False); a = mat('a', '#ff7a1a'); bola((0, 0, 1.62), .64, BRANCO); bola((0, -.2, 1.62), .5, VIDRO, (1.05, 1, .82)); anel((0, -.36, 1.62), .49, .05, a, (math.pi/2, 0, 0)).scale = (1.05, .84, 1)
    caixa((0, -.37, .86), (.34, .12, .22), CINZA); [bola((x, -.44, .88), .04, mat('l', c, .3, 0, .6)) for x, c in ((-.09, '#ff3b3b'), (0, '#ffd23c'), (.09, '#35d07f'))]
    caixa((0, .42, .9), (.52, .26, .6), CINZA, .09); [bola((s*.66, 0, 1.62), .13, a, (.5, 1, 1)) for s in (-1, 1)]; [anel((s*.21, 0, .3), .155, .035, a) for s in (-1, 1)]
def rei():
    r = mat('r', '#7a2bd0'); corpo(r, PELE2, r); torno([(.3, 1.0), (.4, 1.03), (.42, 1.1), (.33, 1.17), (.2, 1.16)], BRANCO)
    torno([(.42, 1.98), (.45, 2.0), (.47, 2.16), (.43, 2.16), (.41, 2.0)], OURO)
    for k in range(7):
        a = 2*math.pi*k/7-math.pi/2; p = (.45*math.cos(a), .45*math.sin(a)); torno([(.11, 0), (.085, .1), (.01, .28)], OURO, (*p, 2.13)); bola((*p, 2.42), .045, OURO); bola((p[0]*1.06, p[1]*1.06, 2.08), .042, mat('j', ('#ff2e4d', '#2ee6a6')[k % 2], .05))
    torno([(.38, .5), (.46, .42), (.46, .36), (.38, .34)], BRANCO); bola((0, -.4, .95), .08, OURO)
def ninja():
    n = mat('n', '#23283b', .5); f = mat('f', '#ff3355'); corpo(n, PELE, n); bola((0, .02, 1.62), .585, n, (1, .95, .93)); bola((0, -.21, 1.66), .42, PELE, (1.05, .93, .42))
    for s in (-1, 1): bola((s*.18, -.6, 1.66), .075, PRETO, (.85, .4, 1.15)); bola((s*.18-.02, -.632, 1.7), .024, BRANCO)
    anel((0, 0, 1.86), .535, .06, f); torno([(.405, .62), (.42, .64), (.42, .73), (.4, .75)], f); [caixa((s*.1+.1, .68, 1.78-.05*s), (.1, .34, .03), f, .01, (-.5, 0, s*.35)) for s in (-1, 1)]
    membro((-.4, .42, .75), (.35, .42, 1.5), .035, CINZA); membro((.35, .42, 1.5), (.52, .42, 1.67), .05, PRETO); caixa((0, -.585, 1.88), (.24, .04, .12), CINZA, .02)
def cozinheiro():
    corpo(BRANCO, PELE, mat('c', '#2b3a55')); l = mat('l', '#1f9d4d'); torno([(.24, 1.08), (.34, 1.1), (.34, 1.17), (.22, 1.2)], l)
    torno([(.42, 1.95), (.44, 1.97), (.43, 2.2), (.4, 2.22)], BRANCO); [bola((.25*math.cos(k*1.257), .25*math.sin(k*1.257), 2.36), .27, BRANCO) for k in range(5)]; bola((0, 0, 2.46), .27, BRANCO)
    [bola((s*.1, -.4+.03*k, .7+.13*k), .032, l) for s in (-1, 1) for k in range(3)]; [bola((s*.1, -.545, 1.52), .1, MARROM, (1.2, .45, .5), (0, s*.35, 0)) for s in (-1, 1)]
    membro((.68, -.22, 1.2), (.76, -.26, 1.62), .03, MARROM); bola((.79, -.27, 1.74), .13, CINZA, (1, .35, 1.2))
def vaqueira():
    v = mat('v', '#1f7ae0'); corpo(v, PELE, MARROM); c = mat('c', '#c4793a', .6); torno([(.3, 1.9), (.86, 1.9), (.95, 1.97), (.93, 1.99), (.5, 1.95), (.47, 2.12), (.4, 2.32), (.02, 2.28)], c); anel((0, 0, 1.99), .49, .04, PRETO)
    l = mat('l', '#ff3355'); torno([(.24, 1.04), (.35, 1.06), (.33, 1.16), (.22, 1.18)], l); torno([(.01, -.22), (.16, 0), (.01, .02)], l, (0, -.36, 1.05), (.3, 0, 0))
    h = mat('h', '#e39a34', .5); [bola((s*.56, .1, 1.45-.15*k), .14-.02*k, h) for s in (-1, 1) for k in range(4)]; bola((0, .1, 1.7), .565, h, (1.02, .96, .93)); caixa((0, -.42, .62), (.17, .05, .13), OURO)
def mago():
    a = mat('a', '#1540b8'); corpo(a, PELE, a); torno([(.02, .1), (.5, .1), (.46, .3), (.36, .7), (.3, .95)], a); torno([(.3, 1.9), (.8, 1.86), (.84, 1.9), (.5, 1.98), (.4, 2.2), (.22, 2.6), (.03, 2.95)], a); anel((0, 0, 1.99), .5, .045, OURO)
    [bola((x, y, z), r, OURO) for x, y, z, r in ((-.16, -.4, 2.18, .05), (.13, -.31, 2.4, .045), (.0, -.44, .55, .05), (-.24, -.33, .75, .04), (.26, -.38, .4, .045))]
    b = mat('barba', '#e8edf5', .6); bola((0, -.42, 1.36), .23, b, (1.35, .55, .8)); bola((0, -.44, 1.14), .17, b, (1.1, .55, 1.3)); [bola((s*.12, -.56, 1.47), .1, b, (1.3, .45, .5), (0, s*.3, 0)) for s in (-1, 1)]
    membro((.7, -.24, .2), (.7, -.2, 1.75), .035, MARROM); bola((.7, -.2, 1.88), .13, mat('g', '#4df0ff', .1, 0, 1.6))
def robo():
    v = mat('v', '#12b5a5', .28, .3); corpo(v, CINZA, CINZA, False); partes.pop().hide_render = True; caixa((0, 0, 1.62), (1.08, .92, .86), v, .16); caixa((0, -.44, 1.62), (.84, .12, .56), PRETO, .1); e = mat('e', '#7dfff0', .3, 0, 3)
    [bola((s*.2, -.505, 1.67), .1, e, (1, .3, 1)) for s in (-1, 1)]; [bola((x, -.505, 1.45), .025, e, (1.4, .4, 1)) for x in (-.12, -.06, 0, .06, .12)]
    membro((0, 0, 2.03), (0, 0, 2.26), .03, CINZA); bola((0, 0, 2.34), .1, mat('an', '#ff3355', .2, 0, 1.2)); [bola((s*.57, 0, 1.62), .16, CINZA, (.45, 1, 1)) for s in (-1, 1)]; caixa((0, -.38, .84), (.3, .1, .26), PRETO, .04); [caixa((-.08+.08*k, -.44, .79+.03*k), (.045, .03, .06+.06*k), e, .005) for k in range(3)]
FAZ = [pirata, astronauta, rei, ninja, cozinheiro, vaqueira, mago, robo]
R = S.render; R.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = SPP; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.max_bounces = 5
R.film_transparent = True; R.resolution_x = PX; R.resolution_y = int(PX*1.4); R.image_settings.color_mode = 'RGBA'; R.use_persistent_data = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .45
def luz(p, w, t, c):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = w; d.size = t; d.color = c; o = bpy.data.objects.new('l', d); S.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, 1.3))-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
luz((-3, -4, 5), 420, 2.5, (1, .95, .88)); luz((4, -2, 2.5), 130, 3, (.8, .9, 1)); luz((2, 4, 4), 420, 2, (1, .8, .95))
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); S.collection.objects.link(cam); S.camera = cam; cd.type = 'ORTHO'; cd.ortho_scale = 3.05; cam.location = (0, -8, 3.6); cam.rotation_euler = (Vector((0, 0, 1.42))-cam.location).to_track_quat('-Z', 'Y').to_euler()
for i in Q:
    partes.clear(); FAZ[i](); g = bpy.data.objects.new('giro', None); S.collection.objects.link(g)
    for o in partes: o.parent = g
    for a in range(NA):
        g.rotation_euler.z = math.radians(-18+360*a/NA); R.filepath = f'{OUT}/{i}{a}.png'; bpy.ops.render.render(write_still=True)
    for o in list(g.children)+[g]: bpy.data.objects.remove(o)
