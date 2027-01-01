"""Base dos personagens: corpo MakeHuman (CC0) deformado, esqueleto com pose em numpy, roupa, fios de cabelo e materiais.
   Coordenadas em metros: Z para cima, frente = -Y, esquerda do corpo = +X. Usado por pessoas.py."""
import bpy, json, os, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
SAI = os.environ.get('SAIPES', '/tmp/claude-0/s/402155607738/scratchpad/quemfoi/pessoas/')
MH = os.environ.get('MHDADOS', SAI + 'mh/mh/makehuman/data/')
COR = ['#2f6fde', '#2aa35a', '#ee7d1c', '#8a4bd6', '#17b5b8', '#d7322f', '#f2c21b', '#f0609e']
A = np.array
def lin(h, g=1.): return tuple(g * (((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92) for i in (1, 3, 5))
def suave(a, b, x): t = np.clip((x - a) / (b - a + 1e-12), 0, 1); return t * t * (3 - 2 * t)
def uni(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def dados(k): return np.random.default_rng(1000 + k)
# ===== leitura do MakeHuman =====
def _obj():
    f = SAI + 'base.npz'
    if os.path.exists(f): z = np.load(f, allow_pickle=True); return z['V'], z['G'].item()
    V, G, g = [], {}, None
    for l in open(MH + '3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l.split()[1]
        elif l.startswith('f '): G.setdefault(g, []).append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
    V = A(V); V = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1) * .1; np.savez(f, V=V, G=A(G, dtype=object)); return V, G
V0, GRU = _obj(); NV = len(V0); _ck = {}
def alvo(n):
    """deslocamento denso de um alvo do MakeHuman, em metros"""
    if n not in _ck:
        D = np.zeros((NV, 3)); f = MH + 'targets/' + n + '.target'
        for l in open(f):
            if l[0] == '#' or not l.strip(): continue
            i, x, y, z = l.split(); D[int(i)] = (float(x) * .1, -float(z) * .1, float(y) * .1)
        _ck[n] = D
    return _ck[n]
def quanto(*ns):
    """forca (0..1) com que cada vertice mexe nesses alvos: serve de mascara de labio, bochecha, nariz..."""
    m = sum(np.linalg.norm(alvo(n), axis=1) for n in ns); return m / m.max()
def lados(n): return [n.replace('*', 'l'), n.replace('*', 'r')] if '*' in n else ([n.replace('@', 'left'), n.replace('@', 'right')] if '@' in n else [n])
def molda(sexo=.5, idade=.5, musc=.5, peso=.5, alt=.5, prop=.5, raca=None, det=()):
    """sexo 0 mulher..1 homem; idade .5 jovem..1 velho; det = {alvo: peso}, '*' = l e r, '@' = left e right"""
    V = V0.copy(); raca = raca or {'caucasian': 1}; gs = (('female', 1 - sexo), ('male', sexo)); ids = (('young', 1 - 2 * (idade - .5)), ('old', 2 * (idade - .5)))
    tri = lambda x, a, b, c: [(a, max(0, 1 - 2 * x)), (b, 1 - abs(2 * x - 1)), (c, max(0, 2 * x - 1))]
    ms = tri(musc, 'minmuscle', 'averagemuscle', 'maxmuscle'); ps = tri(peso, 'minweight', 'averageweight', 'maxweight'); hs = tri(alt, 'minheight', '', 'maxheight'); qs = tri(prop, 'uncommonproportions', '', 'idealproportions')
    for g, a in gs:
        for i, b in ids:
            for r, c in raca.items():
                if a * b * c > 1e-3: V += a * b * c * alvo(f'macrodetails/{r}-{g}-{i}')
            for m, c in ms:
                for p, d in ps:
                    k = a * b * c * d
                    if k < 1e-3: continue
                    V += k * alvo(f'macrodetails/universal-{g}-{i}-{m}-{p}')
                    for pasta, lst in (('height', hs), ('proportions', qs)):
                        for n, e in lst:
                            f = f'macrodetails/{pasta}/{g}-{i}-{m}-{p}-{n}'
                            if n and k * e > 1e-3 and os.path.exists(MH + 'targets/' + f + '.target'): V += k * e * alvo(f)
    for n, w in dict(det).items():
        for x in lados(n): V += w * alvo(x)
    return V
# ===== esqueleto =====
_s = json.load(open(MH + 'rigs/default.mhskel')); OS = list(_s['bones']); IO = {}
def _ordem():
    feito = []
    def vai(b):
        if b in feito: return
        p = _s['bones'][b]['parent']
        if p: vai(p)
        feito.append(b)
    for b in OS: vai(b)
    return feito
OS = _ordem(); IO = {b: i for i, b in enumerate(OS)}; PAI = [IO[_s['bones'][b]['parent']] if _s['bones'][b]['parent'] else -1 for b in OS]
def _pesos():
    f = SAI + 'pesos.npy'
    if os.path.exists(f): return np.load(f)
    W = np.zeros((NV, len(OS)), np.float32)
    for b, l in json.load(open(MH + 'rigs/default_weights.mhw'))['weights'].items():
        for i, w in l: W[int(i), IO[b]] = w
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9); np.save(f, W); return W
PESO = _pesos()
def juntas(V): J = _s['joints']; return {b: (V[J[_s['bones'][b]['head']]].mean(0), V[J[_s['bones'][b]['tail']]].mean(0)) for b in OS}
def rot(eixo, ang): return A(Matrix.Rotation(ang, 3, Vector(eixo)))
def entre(a, b): return A(Vector(a).rotation_difference(Vector(b)).to_matrix())
class Pose:
    """rotacoes guardadas em eixos do mundo na posicao de repouso; G[b] = matriz 4x4 que leva o ponto de repouso ao lugar"""
    def __init__(s, J): s.J = J; s.R = {}; s.desl = np.zeros(3); s.G = None
    def gira(s, b, eixo, graus): s.R[b] = rot(eixo, math.radians(graus)) @ s.R.get(b, np.eye(3)); s.G = None; return s
    def faz(s):
        G = np.zeros((len(OS), 4, 4))
        for i, b in enumerate(OS):
            M = np.eye(4); h = s.J[b][0]
            if b in s.R: M[:3, :3] = s.R[b]; M[:3, 3] = h - s.R[b] @ h
            if PAI[i] < 0: M[:3, 3] += s.desl; G[i] = M
            else: G[i] = G[PAI[i]] @ M
        s.G = G; return G
    def ponto(s, b, p): G = s.G if s.G is not None else s.faz(); return G[IO[b]][:3, :3] @ np.asarray(p, float) + G[IO[b]][:3, 3]
    def qpai(s, b): G = s.G if s.G is not None else s.faz(); i = PAI[IO[b]]; return G[i][:3, :3] if i >= 0 else np.eye(3)
    def mundo(s, b, M): q = s.qpai(b); s.R[b] = q.T @ M @ q; s.G = None     # M = giro extra no mundo, depois do pai
    def mira(s, b, ponta, d, giro=0):
        """faz o osso b apontar (da cabeca dele ate o ponto de repouso 'ponta') na direcao d do mundo"""
        v = s.qpai(b) @ (np.asarray(ponta) - s.J[b][0]); d = uni(d); s.mundo(b, rot(d, math.radians(giro)) @ entre(uni(v), d))
    def membro(s, a, b, fim, alvo_, polo):
        """duas juntas (a, b) levam o ponto 'fim' ate alvo_ ; polo = lado para onde o meio dobra"""
        pa, pb = s.J[a][0], s.J[b][0]; o = s.ponto(a, pa); L1, L2 = np.linalg.norm(pb - pa), np.linalg.norm(fim - pb); t = np.asarray(alvo_, float) - o; D = min(np.linalg.norm(t), (L1 + L2) * .999); t = uni(t)
        c = np.clip((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1); p = np.asarray(polo, float); p = uni(p - t * (p @ t)); m = t * c + p * math.sqrt(max(0, 1 - c * c))
        s.mira(a, pb, m); s.faz(); s.mira(b, fim, o + t * D - s.ponto(b, pb)); s.faz()
    def braco(s, l, punho, cotovelo, mao=None, palma=None, giro=0):
        """punho = lugar do pulso; cotovelo = direcao do cotovelo; mao = para onde os dedos apontam; palma = para onde a palma olha"""
        s.membro('upperarm01.' + l, 'lowerarm01.' + l, s.J['wrist.' + l][0], punho, cotovelo)
        if mao is not None:
            b = 'wrist.' + l; d0, n0 = s.eixos(l); q = s.qpai(b); d0, n0 = q @ d0, q @ n0; d1 = uni(mao); n1 = np.asarray(palma, float); n1 = uni(n1 - d1 * (n1 @ d1)); F0 = np.stack([d0, n0, np.cross(d0, n0)], 1); F1 = np.stack([d1, n1, np.cross(d1, n1)], 1); M = F1 @ F0.T
            # metade da torcao vai para o antebraco
            ax = uni(s.ponto('lowerarm01.' + l, s.J['wrist.' + l][0]) - s.ponto('lowerarm01.' + l, s.J['lowerarm01.' + l][0])); v = Matrix(M.tolist()).to_quaternion(); tw = 2 * math.atan2(A(v.axis) @ ax * math.sin(v.angle / 2), math.cos(v.angle / 2)); tw = (tw + math.pi) % (2 * math.pi) - math.pi
            s.mundo('lowerarm02.' + l, rot(ax, tw * .5)); s.faz(); q = s.qpai(b); d0, n0 = (q @ x for x in s.eixos(l)); F0 = np.stack([d0, n0, np.cross(d0, n0)], 1); s.mundo(b, F1 @ F0.T); s.faz()
    def eixos(s, l):
        """direcao dos dedos e normal da palma no repouso"""
        J = s.J; w = J['wrist.' + l][0]; i, m = J['finger2-1.' + l][0], J['finger5-1.' + l][0]; d = uni((i + m) / 2 - w); n = np.cross(i - w, m - w) * (1 if l == 'R' else -1); return d, uni(n - d * (n @ d))
    def dedos(s, l, dobra, polegar=(10, 10, 10), abre=0):
        """dobra = graus por dedo (indicador..minimo) ou lista de 3 graus por dedo"""
        d, n = s.eixos(l)
        for k in range(4):
            g = dobra[k] if hasattr(dobra, '__len__') else dobra; g = g if hasattr(g, '__len__') else (g, g * 1.05, g * .8)
            for j in range(3):
                b = f'finger{k + 2}-{j + 1}.{l}'; f = uni(s.J[b][1] - s.J[b][0]); ax = uni(np.cross(f, n)); s.R[b] = rot(ax, math.radians(g[j]))
                if j == 0: s.R[b] = rot(n, math.radians(abre * (k - 1.5) * (-1 if l == 'L' else 1))) @ s.R[b]
        p = s.J[f'finger1-1.{l}']; q = s.J[f'finger5-1.{l}'][0]; f = uni(p[1] - p[0]); ax = uni(np.cross(f, n)); ax2 = uni(np.cross(f, q - p[0]))
        s.R[f'finger1-1.{l}'] = rot(ax2, math.radians(polegar[0]))
        for j in (1, 2): s.R[f'finger1-{j + 1}.{l}'] = rot(ax2, math.radians(polegar[j]))
        s.G = None
def mistura(G, W): return np.einsum('nb,bij->nij', W, G.reshape(len(OS), 4, 4)) if len(W) < 20000 else (W @ G.reshape(len(OS), 16)).reshape(-1, 4, 4)
def leva(P, W, G): M = (W @ G.reshape(len(OS), 16)).reshape(-1, 4, 4); return np.einsum('nij,nj->ni', M[:, :3, :3], P) + M[:, :3, 3]
# ===== materiais =====
def mat(n, cor='#888888', rug=.5, metal=0, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*(lin(cor) if isinstance(cor, str) else cor), 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    for a, v in k.items():
        i = b.inputs[a.replace('_', ' ')]
        i.default_value = (*(lin(v) if isinstance(v, str) else v), 1) if isinstance(v, str) or (hasattr(v, '__len__') and len(v) == 3 and i.type == 'RGBA') else v
    return m
class No:
    """atalho para montar nos de material"""
    def __init__(s, m): s.m = m; s.t = m.node_tree; s.b = s.t.nodes.get('Principled BSDF')
    def n(s, tipo, ent=None, **k):
        x = s.t.nodes.new('ShaderNode' + tipo)
        for a, v in k.items(): setattr(x, a, v)
        for a, v in (ent or {}).items():
            i = x.inputs[a]
            if hasattr(v, 'is_output') or isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
            else: i.default_value = (*v, 1) if i.type == 'RGBA' and len(v) == 3 else v
        return x
    def liga(s, a, b): s.t.links.new(a, s.b.inputs[b] if isinstance(b, str) else b)
    def attr(s, n): return s.n('Attribute', attribute_name=n)
    def conta(s, op, a, b=0., c=0.): return s.n('Math', {0: a, 1: b, 2: c}, operation=op).outputs[0]
    def mix(s, f, a, b, tipo='MIX'): x = s.n('Mix', data_type='RGBA', blend_type=tipo); [s.t.links.new(v, x.inputs[i]) if isinstance(v, bpy.types.NodeSocket) else setattr(x.inputs[i], 'default_value', (*v, 1) if i > 1 else v) for i, v in ((0, f), (6, a), (7, b))]; return x.outputs[2]
    def rampa(s, f, pts, tipo='LINEAR'):
        r = s.n('ValToRGB', {0: f}); e = r.color_ramp; e.interpolation = tipo
        while len(e.elements) < len(pts): e.elements.new(.5)
        for x, (p, c) in zip(e.elements, pts): x.position = p; x.color = (*(lin(c) if isinstance(c, str) else c), 1) if not isinstance(c, (int, float)) else (c, c, c, 1)
        return r.outputs[0]
    def ruido(s, esc, det=4, v=None, rug=.5, dist=0.): return s.n('TexNoise', {'Vector': v or s.attr('repouso').outputs['Vector'], 'Scale': esc, 'Detail': det, 'Roughness': rug, 'Distortion': dist}).outputs[0]
    def relevo(s, h, forca=.3, dist=.002, antes=None):
        x = s.n('Bump', {'Height': h, 'Strength': forca, 'Distance': dist})
        if antes: s.t.links.new(antes, x.inputs['Normal'])
        return x.outputs[0]
def fio(n, cor, rug=.3, brilho=.25, var=.35, mel=None):
    """cabelo: Principled Hair por cor, com variacao fio a fio"""
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; a = No(m)
    i = a.n('HairInfo'); c = lin(cor) if isinstance(cor, str) else cor; c2 = tuple(min(1, x * (1 + var) + .02 * var) for x in c); c1 = tuple(x * (1 - var) for x in c)
    t.links.new(a.rampa(i.outputs['Random'], ((0, c1), (.5, c), (1, c2))), h.inputs['Color']); h.inputs['Roughness'].default_value = rug; h.inputs['Radial Roughness'].default_value = .45; h.inputs['Random Roughness'].default_value = .2; h.inputs['Coat'].default_value = brilho if 'Coat' in h.inputs else 0
    t.links.new(h.outputs[0], o.inputs[0]); return m
# ===== pecas presas ao esqueleto =====
class Peca:
    """malha ou fios com repouso P e peso W (n x ossos) ou um osso so"""
    def __init__(s, ob, P, prende, fios=False): s.ob = ob; s.P = np.asarray(P, float); s.fios = fios; s.W = prende; s.extra = None
    def posa(s, G):
        if s.extra is not None: return s.poe(s.extra)          # ja veio da simulacao
        if isinstance(s.W, str): M = G[IO[s.W]]; Q = s.P @ M[:3, :3].T + M[:3, 3]
        else: Q = leva(s.P, s.W, G)
        s.poe(Q)
    def poe(s, Q):
        s.Q = Q; d = s.ob.data
        if s.fios: d.position_data.foreach_set('vector', Q.astype(np.float32).ravel()); d.update_tag()
        else: d.vertices.foreach_set('co', Q.astype(np.float32).ravel()); d.update()
def malha(nome, P, F, m=None, sub=0, grossura=0, liso=True, lado=-1):
    d = bpy.data.meshes.new(nome); d.from_pydata(np.asarray(P).tolist(), [], [list(map(int, f)) for f in F]); d.update(); o = bpy.data.objects.new(nome, d); bpy.context.scene.collection.objects.link(o)
    if liso: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    if m: d.materials.append(m)
    a = d.attributes.new('repouso', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.asarray(P, np.float32).ravel())
    if grossura: x = o.modifiers.new('grossura', 'SOLIDIFY'); x.thickness = grossura; x.offset = lado; x.use_even_offset = False; x.use_quality_normals = True
    if sub: x = o.modifiers.new('sub', 'SUBSURF'); x.levels = x.render_levels = sub
    return o
def atributo(o, n, v):
    v = np.asarray(v, np.float32)
    if v.ndim == 1: a = o.data.attributes.new(n, 'FLOAT', 'POINT'); a.data.foreach_set('value', v)
    elif v.shape[1] == 3: a = o.data.attributes.new(n, 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', v.ravel())
    else: a = o.data.attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', v.ravel())
def recorta(V, F, fica):
    """faces cujos vertices estao todos em 'fica' -> P, F novas, indices originais"""
    F = [f for f in F if all(fica[i] for i in f)]; u = np.unique(np.concatenate(F)); r = np.full(len(V), -1); r[u] = np.arange(len(u)); return V[u], [[r[i] for i in f] for f in F], u
def normais(P, F):
    N = np.zeros_like(P)
    for f in F:
        a, b, c = P[f[0]], P[f[1]], P[f[2]]; n = np.cross(b - a, c - a)
        if len(f) > 3: n = np.cross(P[f[2]] - P[f[0]], P[f[3]] - P[f[1]])
        for i in f: N[i] += n
    return uni(N)
def alisa(P, F, n=5, k=.5, fixo=None):
    """alisamento laplaciano"""
    E = np.unique(np.sort(np.concatenate([[(f[i], f[(i + 1) % len(f)]) for i in range(len(f))] for f in F]), 1), axis=0); P = P.copy(); c = np.zeros(len(P)); np.add.at(c, E.ravel(), 1)
    for _ in range(n):
        S = np.zeros_like(P); np.add.at(S, E[:, 0], P[E[:, 1]]); np.add.at(S, E[:, 1], P[E[:, 0]]); Q = P + k * (S / np.maximum(c, 1)[:, None] - P)
        if fixo is not None: Q[fixo] = P[fixo]
        P = Q
    return P
def arvore(P, F): return BVHTree.FromPolygons([tuple(p) for p in P], [tuple(int(i) for i in f) for f in F])
def avalia(o):
    """malha com modificadores -> P, F"""
    g = bpy.context.evaluated_depsgraph_get(); g.update(); e = o.evaluated_get(g); d = e.to_mesh(); P = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', P); F = [list(p.vertices) for p in d.polygons]; e.to_mesh_clear(); return P.reshape(-1, 3), F
# ===== formas =====
def torno(perfil, n=48, fecha=True):
    """gira (raio, z) em volta de Z"""
    P = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in perfil for k in range(n)]; F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(perfil) - 1) for k in range(n)]
    if fecha: F += [tuple(reversed(range(n))), tuple(range((len(perfil) - 1) * n, len(perfil) * n))]
    return A(P), F
def curva(pts, n=40, fecha=False):
    """Catmull-Rom com passo igual"""
    p = A(pts, float); m = len(p); q = np.vstack([p[-1], p, p[0], p[1]]) if fecha else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); S = []
    for i in range(m if fecha else m - 1):
        a, b, c, d = q[i:i + 4]; t = np.linspace(0, 1, 24, endpoint=False)[:, None]; S.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    S = np.vstack(S + [p[:1] if fecha else p[-1:]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]; x = np.linspace(0, l[-1], n + (1 if fecha else 0)); R = np.stack([np.interp(x, l, S[:, j]) for j in range(p.shape[1])], 1); return R[:-1] if fecha else R
def quadros(C, cima=(0, 0, 1), fecha=False):
    """tangente, normal e binormal sem torcer; cima = para onde a normal comeca"""
    T = uni(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fecha else uni(np.gradient(C, axis=0)); N = np.zeros_like(C); n = A(cima, float); n = uni(n - T[0] * (n @ T[0]))
    for i in range(len(C)): n = uni(n - T[i] * (n @ T[i])); N[i] = n
    return T, N, np.cross(T, N)
def tubo(C, r, n=12, fecha=False, perfil=None, cima=(0, 0, 1), N=None):
    """varre um circulo (ou perfil 2D em unidades de r) pela curva C; r = numero ou lista"""
    C = A(C, float); m = len(C); r = np.broadcast_to(r, m) if np.ndim(r) < 2 else r; T, N_, B = quadros(C, cima, fecha)
    if N is not None: N_ = uni(N - T * (N * T).sum(1, keepdims=True)); B = np.cross(T, N_)
    q = A(perfil, float) if perfil is not None else A([(math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)) for k in range(n)]); n = len(q)
    P = (C[:, None] + np.reshape(r, (m, 1, -1))[..., :1] * q[None, :, :1] * B[:, None] + np.reshape(r, (m, 1, -1))[..., -1:] * q[None, :, 1:] * N_[:, None]).reshape(-1, 3)
    F = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k) for i in range(m if fecha else m - 1) for k in range(n)]
    if not fecha: F += [tuple(reversed(range(n))), tuple(range((m - 1) * n, m * n))]
    return P, F
def esfera(c=(0, 0, 0), r=1, n=24, e=(1, 1, 1)):
    P, F = torno([(max(1e-4, math.sin(a)), -math.cos(a)) for a in np.linspace(0, math.pi, n // 2 + 1)], n); return P * r * A(e) + A(c), F
def soma(*pf):
    """junta varias malhas (P, F)"""
    Ps, Fs, o = [], [], 0
    for P, F in pf: Ps.append(P); Fs += [[i + o for i in f] for f in F]; o += len(P)
    return np.vstack(Ps), Fs
def gira(P, eixo, g, c=(0, 0, 0)): return (np.asarray(P) - A(c)) @ rot(eixo, math.radians(g)).T + A(c)
def poe_em(P, o, z, x=None):
    """leva o eixo Z da peca para a direcao z (e X para perto de x), com origem em o"""
    z = uni(z); x = A(x if x is not None else ((1, 0, 0) if abs(z[0]) < .9 else (0, 1, 0)), float); x = uni(x - z * (x @ z)); return np.asarray(P) @ np.stack([x, np.cross(z, x), z], 0) + A(o)
# ===== fios =====
def fios(nome, S, raio, m, ponta=.15):
    """S = (N, n, 3) ; raio em metros"""
    N, n, _ = S.shape; c = bpy.data.hair_curves.new(nome); c.add_curves([n] * N); c.position_data.foreach_set('vector', S.astype(np.float32).ravel()); t = np.linspace(0, 1, n); rr = np.broadcast_to(raio, N)[:, None] * (1 - (1 - ponta) * t ** 2.2)
    a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', rr.astype(np.float32).ravel()); o = bpy.data.objects.new(nome, c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def mecha(C, r, qtd, rnd, n=None, achata=1., cima=(0, 0, 1), solto=.12, onda=0, voltas=0, fase=0, pontas=.1, N=None):
    """fios dentro de uma mecha: C = linha central, r = raio ao longo (lista), achata = razao da altura, solto = fios rebeldes"""
    C = A(C, float); n = n or len(C); C = curva(C, n) if len(C) != n else C; t = np.linspace(0, 1, n); r = np.interp(t, np.linspace(0, 1, len(r)), r) if np.ndim(r) else np.full(n, r); T, N_, B = quadros(C, cima)
    if N is not None: N_ = uni(N - T * (N * T).sum(1, keepdims=True)); B = np.cross(T, N_)
    a = rnd.uniform(0, 2 * math.pi, qtd); q = np.sqrt(rnd.uniform(0, 1, qtd)); u, v = q * np.cos(a), q * np.sin(a); g = (fase + voltas * 2 * math.pi * t)[None]
    U = u[:, None] * np.cos(g) - v[:, None] * np.sin(g); V = u[:, None] * np.sin(g) + v[:, None] * np.cos(g); f = rnd.uniform(0, 6.28, (qtd, 4)); s = solto * (.3 + t[None]); U = U + s * np.sin(f[:, :1] + t * 5 + f[:, 1:2]); V = V + s * np.sin(f[:, 2:3] + t * 6 + f[:, 3:])
    comp = 1 - rnd.uniform(0, pontas, qtd)[:, None]; tt = t[None] * comp; ix = tt * (n - 1); i0 = np.minimum(ix.astype(int), n - 2); w = (ix - i0)[..., None]; L = lambda X: X[i0] * (1 - w) + X[i0 + 1] * w
    return L(C) + (U * r)[..., None] * L(B) + (V * r * achata)[..., None] * L(N_) + (onda * np.sin(t * 2 * math.pi * voltas + fase))[None, :, None] * L(N_)
# ===== render =====
def cena(w, h, spp, transp=False, exp=0., look='AgX - Medium High Contrast', quique=6):
    S = bpy.context.scene; R = S.render; R.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = spp; C.use_adaptive_sampling = True; C.adaptive_threshold = .02; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.max_bounces = quique; C.transparent_max_bounces = 12; C.sample_clamp_indirect = 4; C.caustics_reflective = C.caustics_refractive = False
    R.film_transparent = transp; R.resolution_x = w; R.resolution_y = h; R.resolution_percentage = 100; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA' if transp else 'RGB'; R.use_persistent_data = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = look; S.view_settings.exposure = exp; R.hair_type = 'STRIP' if hasattr(R, 'hair_type') else None; S.cycles_curves.shape = 'RIBBONS'; return S
def mundo(cor, f): W = bpy.data.worlds.new('w'); bpy.context.scene.world = W; W.use_nodes = True; b = W.node_tree.nodes['Background']; b.inputs[0].default_value = (*cor, 1); b.inputs[1].default_value = f; return W
def luz(p, alvo_, w, t, c, forma='DISK', ang=None):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = w; d.shape = forma if np.ndim(t) == 0 else 'RECTANGLE'; d.size = t if np.ndim(t) == 0 else t[0]; d.color = c
    if np.ndim(t): d.size_y = t[1]
    if ang: d.spread = math.radians(ang)
    o = bpy.data.objects.new('l', d); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(alvo_) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
def camera(p, alvo_, lente=85, orto=None, foco=None, f=2.8):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S = bpy.context.scene; S.collection.objects.link(o); S.camera = o; o.location = p; o.rotation_euler = (Vector(alvo_) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); c.clip_start = .01
    if orto: c.type = 'ORTHO'; c.ortho_scale = orto
    else: c.lens = lente
    if foco: c.dof.use_dof = True; c.dof.focus_distance = foco; c.dof.aperture_fstop = f
    return o
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def grava(f): S = bpy.context.scene; S.render.filepath = f; bpy.ops.render.render(write_still=True)
