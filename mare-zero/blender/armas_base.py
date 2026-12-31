"""MARE ZERO: caixa de ferramentas para modelar armas em bpy (superficie dura, medidas em milimetros).
Eixos no Blender: +Y = frente (cano), +Z = cima, +X = direita. Origem = pino da mao direita (vao entre polegar e indicador).
No three.js (glTF): cano = -Z, cima = +Y, direita = +X. Dono: mz-arte-armas."""
import bpy, bmesh, math
from mathutils import Vector, Matrix
MM = .001
BAIXA = [False] # True = versao de terceira pessoa: sem chanfro, menos lados, sem miudeza
# indice do material (tabela de cor/metal/aspereza fica em src/skins.js)
MAT = ['aco', 'alum', 'poli', 'borr', 'niq', 'lat', 'branco', 'amar', 'lente', 'espA', 'espB', 'cartucho', 'cobre', 'furo', 'tecido', 'lamina']
MI = {k: i for i, k in enumerate(MAT)}
# peca movel (indice = uPeca no shader); 0 = corpo
PECA = ['corpo', 'ferrolho', 'pente', 'gatilho', 'cao', 'alavanca', 'seletor', 'bomba', 'tampa', 'bala', 'pino', 'argola', 'talaA', 'talaB']
PI = {k: i for i, k in enumerate(PECA)}

def limpa():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def _ob(nome, vs, fs, k=MM):
    m = bpy.data.meshes.new(nome); m.from_pydata([Vector(v) * k for v in vs], [], fs); m.update()
    o = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(o)
    b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free(); return o

def arred(pts, n=4):
    """poligono 2D: cada ponto (a, b) ou (a, b, raio) -> quina arredondada com n segmentos"""
    out = []; N = len(pts)
    for i, p in enumerate(pts):
        r = p[2] if len(p) > 2 else 0; P = Vector(p[:2])
        if not r: out.append(tuple(P)); continue
        A = Vector(pts[i - 1][:2]) - P; B = Vector(pts[(i + 1) % N][:2]) - P; la, lb = A.length, B.length; A.normalize(); B.normalize()
        c = max(-1, min(1, A.dot(B))); an = math.acos(c); t = min(r / max(1e-6, math.tan(an / 2)), la * .49, lb * .49); r2 = t * math.tan(an / 2)
        bis = (A + B)
        if bis.length < 1e-5: out.append(tuple(P)); continue
        C = P + bis.normalized() * (r2 / math.sin(an / 2)); a0 = P + A * t - C; a1 = P + B * t - C; ang = a0.angle_signed(a1)
        for k in range(n + 1):
            q = Matrix.Rotation(-ang * k / n, 2) @ a0; out.append(tuple(C + q))
    return out

def prisma(nome, eixo, pts, a, b, n=4):
    """extruda o poligono: eixo 'x' pts=(y,z); 'y' pts=(x,z); 'z' pts=(x,y)"""
    P = arred(pts, n); N = len(P)
    f = {'x': lambda p, t: (t, p[0], p[1]), 'y': lambda p, t: (p[0], t, p[1]), 'z': lambda p, t: (p[0], p[1], t)}[eixo]
    vs = [f(p, a) for p in P] + [f(p, b) for p in P]; fs = [list(range(N)), list(range(N, 2 * N))[::-1]] + [[i, (i + 1) % N, N + (i + 1) % N, N + i] for i in range(N)]
    return _ob(nome, vs, fs)

def caixa(nome, x0, x1, y0, y1, z0, z1):
    return prisma(nome, 'y', [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y0, y1)

def loft(nome, aneis, tampa=True):
    N = len(aneis[0]); vs = [p for a in aneis for p in a]; fs = [[k * N + i, k * N + (i + 1) % N, (k + 1) * N + (i + 1) % N, (k + 1) * N + i] for k in range(len(aneis) - 1) for i in range(N)]
    if tampa: fs += [list(range(N))[::-1], list(range((len(aneis) - 1) * N, len(aneis) * N))]
    return _ob(nome, vs, fs)

def sup(cx, cy, w, h, e=2.4, n=20, fase=0):
    """superelipse centrada (meias medidas w, h). e=2 elipse, 4+ quase retangulo"""
    o = []
    for i in range(n):
        t = 2 * math.pi * (i + fase) / n; c, s = math.cos(t), math.sin(t); o.append((cx + w * math.copysign(abs(c) ** (2 / e), c), cy + h * math.copysign(abs(s) ** (2 / e), s)))
    return o

def torno(nome, pts, eixo='y', c=(0, 0), n=24, fase=0):
    if BAIXA[0] and n > 8: n = max(8, n // 3)
    """revolucao: pts=(ao longo do eixo, raio). c = centro nas outras duas coordenadas"""
    an = []
    for t, r in pts:
        a = []
        for i in range(n):
            q = 2 * math.pi * (i + fase) / n; u, v = c[0] + r * math.cos(q), c[1] + r * math.sin(q); a.append({'y': (u, t, v), 'x': (t, u, v), 'z': (u, v, t)}[eixo])
        an.append(a)
    return loft(nome, an)

def tubo(nome, a, b, r, eixo='y', c=(0, 0), n=24, ch=0, fase=0):
    p = [(a, r), (b, r)] if not ch else [(a, r - ch), (a + ch, r), (b - ch, r), (b, r - ch)]
    return torno(nome, p, eixo, c, n, fase)

def move(o, x=0, y=0, z=0):
    for v in o.data.vertices: v.co += Vector((x, y, z)) * MM
    return o
def gira(o, eixo, graus, c=(0, 0, 0)):
    C = Vector(c) * MM; R = Matrix.Rotation(math.radians(graus), 3, eixo.upper())
    for v in o.data.vertices: v.co = R @ (v.co - C) + C
    return o
def espelha(o, eixo=0):
    d = o.copy(); d.data = o.data.copy(); bpy.context.scene.collection.objects.link(d)
    for v in d.data.vertices: v.co[eixo] *= -1
    d.data.flip_normals(); return d

def _aplica(o):
    dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); v = o.data; o.modifiers.clear(); o.data = m
    if v.users == 0: bpy.data.meshes.remove(v)
    return o

def junta(l, nome=None):
    """so concatena as malhas (sem booleana)"""
    b = bmesh.new()
    for o in l:
        b.from_mesh(o.data)
    a = l[0]; m = bpy.data.meshes.new(nome or a.name); b.to_mesh(m); b.free(); a.data = m
    for o in l[1:]: bpy.data.objects.remove(o)
    if nome: a.name = nome
    return a

def corta(o, *cs, op='DIFFERENCE', solver='EXACT'):
    for c in cs:
        md = o.modifiers.new('b', 'BOOLEAN'); md.object = c; md.operation = op; md.solver = solver
        if solver == 'EXACT': md.use_self = True
        _aplica(o)
    for c in cs: bpy.data.objects.remove(c)
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-6); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=2e-6); bmesh.ops.dissolve_limit(b, angle_limit=.004, verts=b.verts, edges=b.edges); b.to_mesh(o.data); b.free(); return o
def une(o, *cs): return corta(o, *cs, op='UNION')

def quina(o, ch=.6, ang=34, seg=1, filtro=None):
    """chanfro so nas quinas vivas. filtro(meio da aresta em mm) -> bool"""
    b = bmesh.new(); b.from_mesh(o.data); lim = math.radians(ang); es = []
    for e in b.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim and (not filtro or filtro((e.verts[0].co + e.verts[1].co) / 2 / MM)): es.append(e)
    bmesh.ops.bevel(b, geom=es, offset=ch * MM, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True, loop_slide=True)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=3e-6); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=3e-6); b.to_mesh(o.data); b.free(); return o

class Arma:
    def __init__(s, nome): s.nome = nome; s.l = []; s.piv = {}; s.pinos = {}; s.dec = None; s.extra = {}
    def poe(s, o, mat='alum', peca='corpo', ch=.5, ang=34, seg=1, imp=1., liso=None):
        """entrega um objeto pronto: chanfra, marca material e peca. imp = importancia (densidade de textura)"""
        if BAIXA[0]:
            d = o.dimensions / MM if o.dimensions.length else Vector((0, 0, 0))
            cs = [v.co for v in o.data.vertices]; d = [(max(c[i] for c in cs) - min(c[i] for c in cs)) / MM for i in range(3)]
            if imp <= .6 and max(d) < 14: bpy.data.objects.remove(o); return None
        elif ch: quina(o, ch, ang, seg)
        s.l.append((o, mat, peca, imp, liso)); o.name = s.nome + '_' + o.name; o['peca'] = peca
        for p in o.data.polygons: p.use_smooth = True
        a = o.data.attributes.get('mat') or o.data.attributes.new('mat', 'INT', 'FACE')
        for i in range(len(a.data)):
            if a.data[i].value == 0: a.data[i].value = MI[mat] + 1  # 0 = ainda sem material
        return o
    def par(s, o, *a, **k):
        """o objeto e o espelho dele no outro lado"""
        d = espelha(o); s.poe(o, *a, **k); s.poe(d, *a, **k)
    def pivo(s, peca, x, y, z): s.piv[peca] = (x * MM, y * MM, z * MM)
    def pino(s, nome, x, y, z): s.pinos[nome] = (x * MM, y * MM, z * MM)
    def tri(s): return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o, *_ in s.l)

def parafuso(A, x, y, z, r=2.4, lado=1, mat='aco', peca='corpo', tipo='allen', alto=.7):
    """cabeca de parafuso na lateral (normal = +-X)"""
    o = torno('paraf', [(0, r), (alto * .6, r), (alto, r * .82)], 'x', (y, z), 14)
    if tipo == 'allen': c = torno('c', [(alto * .1, r * .5), (alto + 1, r * .5)], 'x', (y, z), 6)
    elif tipo == 'torx': c = torno('c', [(alto * .1, r * .5), (alto + 1, r * .5)], 'x', (y, z), 6)
    else: c = caixa('c', alto * .2, alto + 1, y - r * 1.1, y + r * 1.1, z - r * .13, z + r * .13)
    corta(o, c)
    if lado < 0:
        for v in o.data.vertices: v.co.x *= -1
        o.data.flip_normals()
    move(o, x, 0, 0); return A.poe(o, mat, peca, 0, imp=.6)

def pinoredondo(A, x, y, z, r=1.6, lado=1, mat='aco', peca='corpo', alto=.35):
    o = torno('pin', [(-.5, r), (alto * .5, r), (alto, r * .75)], 'x', (y, z), 12)
    if lado < 0:
        for v in o.data.vertices: v.co.x *= -1
        o.data.flip_normals()
    move(o, x, 0, 0); return A.poe(o, mat, peca, 0, imp=.5)

def trilho(A, y0, y1, z, mat='alum', larg=10.6, imp=1., n=None, base=3.2, peca='corpo', perto=90):
    """trilho de encaixe: base continua + dentes. z = fundo do trilho; topo = z + base + 3"""
    w = larg; b = prisma('trilhob', 'y', [(-w * .72, z), (w * .72, z), (w * .72, z + base * .6), (w, z + base), (-w, z + base), (-w * .72, z + base * .6)], y0, y1); A.poe(b, mat, peca, 0, imp=imp * .7)
    p = 10.; n = n or int((y1 - y0 - 4) // p); s0 = y0 + ((y1 - y0) - n * p + (p - 5.3)) / 2; l = []
    for i in range(n):
        d = prisma('d', 'y', [(-w, z + base - .1), (w, z + base - .1), (w, z + base + .9), (w * .74, z + base + 2.9), (-w * .74, z + base + 2.9), (-w, z + base + .9)], s0 + i * p, s0 + i * p + 5.3); l.append(d)
    # chanfro so nos dentes perto do olho
    k = [d for i, d in enumerate(l) if s0 + i * p < perto]; f = [d for i, d in enumerate(l) if s0 + i * p >= perto]
    if k: A.poe(junta(k, 'trilhod'), mat, peca, .35, imp=imp)
    if f: A.poe(junta(f, 'trilhof'), mat, peca, 0, imp=imp * .8)
    return z + base + 2.9

def pinta(o, mat, filtro):
    """troca o material das faces escolhidas: filtro(centro mm, normal) -> bool. Chamar antes de poe()"""
    a = o.data.attributes.get('mat') or o.data.attributes.new('mat', 'INT', 'FACE')
    for p in o.data.polygons:
        if filtro(p.center / MM, p.normal): a.data[p.index].value = MI[mat] + 1
    return o
