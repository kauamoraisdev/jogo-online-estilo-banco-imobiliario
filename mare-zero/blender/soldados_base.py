"""Soldados: leitura do material (Rocketbox, MIT), esqueleto reduzido, malha unica por operador, niveis de detalhe e atlas. Dono: mz-arte-corpo.
   Usado por soldados.py. Coordenadas aqui = Blender (Z cima, frente = -Y, esquerda do corpo = +X); so na saida vira o eixo do jogo (Y cima, frente = -Z)."""
import bpy, os, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
RB = '/home/user/_material/rocket/Assets/Avatars/'
TMP = os.environ.get('SAISOLD', '/tmp/claude-0/s/402155607738/scratchpad/mz-arte-corpo/op')
# ===== esqueleto do jogo: nome, pai, osso do Rocketbox (None = criado aqui) =====
OSSOS = [('bacia', None, 'Pelvis'), ('esp0', 'bacia', 'Spine'), ('esp1', 'esp0', 'Spine1'), ('esp2', 'esp1', 'Spine2'), ('pesc', 'esp2', 'Neck'), ('cab', 'pesc', 'Head')]
for _l, _s in (('L', 'E'), ('R', 'D')):
    OSSOS += [('clav' + _s, 'esp2', _l + ' Clavicle'), ('bra' + _s, 'clav' + _s, _l + ' UpperArm'), ('ante' + _s, 'bra' + _s, _l + ' Forearm'), ('torc' + _s, 'ante' + _s, None), ('mao' + _s, 'ante' + _s, _l + ' Hand'),
              ('pol0' + _s, 'mao' + _s, _l + ' Finger0'), ('pol1' + _s, 'pol0' + _s, _l + ' Finger01'), ('ind0' + _s, 'mao' + _s, _l + ' Finger1'), ('ind1' + _s, 'ind0' + _s, _l + ' Finger11'), ('ded0' + _s, 'mao' + _s, _l + ' Finger3'), ('ded1' + _s, 'ded0' + _s, _l + ' Finger31'),
              ('coxa' + _s, 'bacia', _l + ' Thigh'), ('perna' + _s, 'coxa' + _s, _l + ' Calf'), ('pe' + _s, 'perna' + _s, _l + ' Foot'), ('dedo' + _s, 'pe' + _s, _l + ' Toe0')]
OSSOS += [('mochila', 'esp2', None)]
NOMES = [o[0] for o in OSSOS]; IDX = {n: i for i, n in enumerate(NOMES)}
# para onde vai o peso de cada osso do Rocketbox
VAI = {o[2]: o[0] for o in OSSOS if o[2]}
for _l, _s in (('L', 'E'), ('R', 'D')):
    VAI.update({_l + ' Finger02': 'pol1' + _s, _l + ' Finger12': 'ind1' + _s})
    for d in '24': VAI.update({_l + f' Finger{d}': 'ded0' + _s, _l + f' Finger{d}1': 'ded1' + _s, _l + f' Finger{d}2': 'ded1' + _s})
    VAI[_l + ' Finger32'] = 'ded1' + _s
def destino(g): g = g.replace('Bip01 ', ''); return VAI.get(g, 'cab') # tudo que sobra e osso do rosto
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def acha(nome):
    for d in ('Professions/', 'Adults/'):
        if os.path.isdir(RB + d + nome): return RB + d + nome + '/'
    raise FileNotFoundError(nome)
def importa(nome):
    antes = set(bpy.context.scene.objects); bpy.ops.import_scene.fbx(filepath=acha(nome) + f'Export/{nome}.fbx'); n = [o for o in bpy.context.scene.objects if o not in antes]
    a = next(o for o in n if o.type == 'ARMATURE'); m = next(o for o in n if o.type == 'MESH'); return m, a, n
def descanso(a): return {b.name.replace('Bip01 ', ''): np.array(a.matrix_world @ b.matrix_local) for b in a.data.bones}
def le(nome, tira=(), so=None):
    """FBX -> dicionario de numpy: P (vertices), T (tri), N (normal por canto), U (uv por canto), M (material por tri: nome curto), W (vertices x ossos do jogo), R (matrizes de repouso)"""
    m, a, novos = importa(nome); R = descanso(a); me = m.data; me.calc_loop_triangles(); W0 = np.array(m.matrix_world); n = len(me.vertices)
    P = np.empty(n * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ W0[:3, :3].T + W0[:3, 3]
    nt = len(me.loop_triangles); T = np.empty(nt * 3, int); L = np.empty(nt * 3, int); me.loop_triangles.foreach_get('vertices', T); me.loop_triangles.foreach_get('loops', L); T = T.reshape(-1, 3)
    cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); rot = W0[:3, :3] / np.linalg.norm(W0[:3, :3], axis=0); N = (cn.reshape(-1, 3) @ rot.T)[L].reshape(-1, 3, 3)
    uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); U = uv.reshape(-1, 2)[L].reshape(-1, 3, 2)
    mi = np.empty(nt, int); me.loop_triangles.foreach_get('material_index', mi); curto = [x.name.split('.')[0].split('_', 1)[1] for x in me.materials]; M = np.array(curto)[mi]
    W = np.zeros((n, len(NOMES))); gs = [IDX[destino(g.name)] for g in m.vertex_groups]
    for v in me.vertices:
        for g in v.groups: W[v.index, gs[g.group]] += g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    fica = np.array([(x not in tira) and (so is None or x in so) for x in M]); d = dict(P=P, T=T[fica], N=N[fica], U=U[fica], M=np.array([nome + ':' + x for x in M[fica]]), W=W, R=R)
    for o in novos: bpy.data.objects.remove(o)
    return compacta(d)
def compacta(d):
    u, inv = np.unique(d['T'], return_inverse=True); d['P'] = d['P'][u]; d['W'] = d['W'][u]; d['T'] = inv.reshape(-1, 3); return d
def filtra(d, f): d['T'] = d['T'][f]; d['N'] = d['N'][f]; d['U'] = d['U'][f]; d['M'] = d['M'][f]; return compacta(d)
def junta(l):
    o = 0; T = []
    for d in l: T.append(d['T'] + o); o += len(d['P'])
    return dict(P=np.vstack([d['P'] for d in l]), T=np.vstack(T), N=np.vstack([d['N'] for d in l]), U=np.vstack([d['U'] for d in l]), M=np.concatenate([d['M'] for d in l]), W=np.vstack([d['W'] for d in l]), R=l[0]['R'])
def veste(d, R):
    """leva a malha (feita para o esqueleto d.R) para o esqueleto R: cada osso vira o osso correspondente, com o comprimento novo. Usado para as mulheres terem a mesma altura e as mesmas medidas de acerto"""
    fil = {'Pelvis': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head'}
    for l in 'LR': fil.update({f'{l} Clavicle': f'{l} UpperArm', f'{l} UpperArm': f'{l} Forearm', f'{l} Forearm': f'{l} Hand', f'{l} Thigh': f'{l} Calf', f'{l} Calf': f'{l} Foot', f'{l} Foot': f'{l} Toe0'})
    A = np.zeros((len(NOMES), 4, 4)); A[:] = np.eye(4)
    for i, (n, p, rb) in enumerate(OSSOS):
        if not rb: continue
        a, b = d['R'][rb], R[rb]; esc = np.eye(4); f = fil.get(rb)
        if f: k = np.linalg.norm(R[f][:3, 3] - b[:3, 3]) / np.linalg.norm(d['R'][f][:3, 3] - a[:3, 3]); esc[0, 0] = k
        u = lambda m: np.block([[m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0), m[:3, 3:]], [np.zeros((1, 3)), np.ones((1, 1))]]); A[i] = u(b) @ esc @ np.linalg.inv(u(a))
    MM = np.einsum('vb,bij->vij', d['W'], A); d['P'] = np.einsum('vij,vj->vi', MM[:, :3, :3], d['P']) + MM[:, :3, 3]; N = np.einsum('tcij,tcj->tci', MM[d['T']][..., :3, :3], d['N']); d['N'] = N / np.linalg.norm(N, axis=-1, keepdims=True); d['R'] = R; return d
def torce(d):
    """osso extra no antebraco: metade de baixo gira com o punho (sem isso a manga vira papel de bala)"""
    P, W, R = d['P'], d['W'], d['R']
    for l, s in (('L', 'E'), ('R', 'D')):
        a, b = R[l + ' Forearm'][:3, 3], R[l + ' Hand'][:3, 3]; x = b - a; t = np.clip(((P - a) @ x) / (x @ x), 0, 1); k = np.clip((t - .15) / .8, 0, 1); w = W[:, IDX['ante' + s]].copy(); W[:, IDX['torc' + s]] = w * k; W[:, IDX['ante' + s]] = w * (1 - k)
    return d
def repouso(R):
    """posicao de repouso de cada osso do jogo"""
    q = np.zeros((len(NOMES), 3))
    for i, (n, p, rb) in enumerate(OSSOS):
        if rb: q[i] = R[rb][:3, 3]
    for l, s in (('L', 'E'), ('R', 'D')): q[IDX['torc' + s]] = (R[l + ' Forearm'][:3, 3] + R[l + ' Hand'][:3, 3]) / 2
    q[IDX['mochila']] = R['Spine2'][:3, 3] + np.array([0, .12, .02]); return q
def escondidas(d, raios=110, longe=2.5):
    """triangulos que ninguem ve de fora (forro, boca, corpo debaixo do colete)"""
    P, T = d['P'], d['T']; bv = BVHTree.FromPolygons([tuple(p) for p in P], [tuple(t) for t in T]); c = P[T].mean(1); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    g = np.pi * (3 - 5 ** .5); k = np.arange(raios) + .5; z = 1 - k / raios; D = np.stack([np.cos(g * k) * np.sqrt(1 - z * z), np.sin(g * k) * np.sqrt(1 - z * z), z], 1); v = np.zeros(len(T), int)
    for i in range(len(T)):
        w = n[i]; a = np.array([0, 0, 1.]) if abs(w[2]) < .9 else np.array([1., 0, 0]); u = np.cross(a, w); u /= np.linalg.norm(u); q = np.cross(w, u); o = c[i] + w * 8e-4
        for r in D:
            if r[2] < .05: continue
            if bv.ray_cast(o, u * r[0] + q * r[1] + w * r[2], longe)[0] is None: v[i] += 1
    # quem encosta em triangulo visivel tambem fica (sem dentes de serra na borda)
    _, q = np.unique(np.round(P, 5), axis=0, return_inverse=True); q = q.reshape(-1)[T]; bom = np.zeros(q.max() + 1, bool); bom[q[v >= 2].reshape(-1)] = True; v[bom[q].any(1)] += 2
    return v
def para_blender(d, nome='op'):
    """numpy -> objeto (materiais por nome, uv 'fonte', grupos = ossos do jogo, normais guardadas)"""
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(p) for p in d['P']], [], [tuple(t) for t in d['T']]); me.update(); uv = me.uv_layers.new(name='fonte'); uv.data.foreach_set('uv', d['U'].reshape(-1)); ms = list(dict.fromkeys(d['M']))
    for m in ms: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
    me.polygons.foreach_set('material_index', np.array([ms.index(x) for x in d['M']])); me.polygons.foreach_set('use_smooth', np.ones(len(d['T']), bool)); me.normals_split_custom_set([tuple(x) for x in d['N'].reshape(-1, 3)])
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    for i, n in enumerate(NOMES):
        g = o.vertex_groups.new(name=n); w = d['W'][:, i]
        for v in np.nonzero(w > 1e-4)[0]: g.add([int(v)], float(w[v]), 'REPLACE')
    return o
def de_blender(o):
    me = o.data; me.calc_loop_triangles(); n = len(me.vertices); P = np.empty(n * 3); me.vertices.foreach_get('co', P); nt = len(me.loop_triangles); T = np.empty(nt * 3, int); L = np.empty(nt * 3, int); me.loop_triangles.foreach_get('vertices', T); me.loop_triangles.foreach_get('loops', L)
    cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); mi = np.empty(nt, int); me.loop_triangles.foreach_get('material_index', mi); W = np.zeros((n, len(NOMES)))
    for v in me.vertices:
        for g in v.groups: W[v.index, IDX[o.vertex_groups[g.group].name]] += g.weight
    d = dict(P=P.reshape(-1, 3), T=T.reshape(-1, 3), N=cn.reshape(-1, 3)[L].reshape(-1, 3, 3), M=np.array([m.name for m in me.materials])[mi], W=W / np.maximum(W.sum(1, keepdims=True), 1e-9))
    for q in me.uv_layers: uv = np.empty(len(me.loops) * 2); q.data.foreach_get('uv', uv); d['U' if q.name == 'fonte' else 'A'] = uv.reshape(-1, 2)[L].reshape(-1, 3, 2)
    return d
def ativa(o):
    for x in bpy.context.scene.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
def reduz(o, alvo, pesos=None, sim=False):
    """decima por colapso ate 'alvo' triangulos. pesos = {vertice: 0..1} quanto pode perder"""
    ativa(o); o.data.calc_loop_triangles(); n = len(o.data.loop_triangles)
    if n <= alvo: return o
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = alvo / n; m.use_collapse_triangulate = True
    if pesos is not None: g = o.vertex_groups.new(name='_red'); [g.add([i], float(p), 'REPLACE') for i, p in enumerate(pesos)]; m.vertex_group = '_red'; m.vertex_group_factor = 1.
    bpy.ops.object.modifier_apply(modifier='d')
    if pesos is not None: o.vertex_groups.remove(o.vertex_groups['_red'])
    return o
def normais_de(o, fonte):
    """copia as normais suaves da malha cheia (a reduzida parece ter mais volume)"""
    ativa(o); m = o.modifiers.new('n', 'DATA_TRANSFER'); m.object = fonte; m.use_loop_data = True; m.data_types_loops = {'CUSTOM_NORMAL'}; m.loop_mapping = 'POLYINTERP_NEAREST'; m.use_max_distance = True; m.max_distance = .03; bpy.ops.object.modifier_apply(modifier='n')
def atlas(o, dens, margem=.003):
    """segunda uv 'atlas': as ilhas originais, cada parte com a sua densidade, encaixadas de novo"""
    me = o.data; ativa(o); a = me.uv_layers.get('atlas') or me.uv_layers.new(name='atlas'); f = me.uv_layers['fonte']; uv = np.empty(len(me.loops) * 2); f.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    for p in me.polygons: k = dens(me.materials[p.material_index].name, p); uv[p.loop_start:p.loop_start + p.loop_total] *= k
    a.data.foreach_set('uv', uv.reshape(-1)); me.uv_layers.active = a; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='ANY', scale=True, margin_method='FRACTION', margin=margem, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); return o
def pedacos(d):
    """numero do pedaco solto (por posicao) de cada triangulo"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, q = np.unique(np.round(d['P'], 5), axis=0, return_inverse=True); q = q.reshape(-1); T = q[d['T']]; n = q.max() + 1; g = coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (n, n)); return connected_components(g, directed=False)[1][T[:, 0]]
