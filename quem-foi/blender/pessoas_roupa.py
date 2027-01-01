"""Roupa: molde tirado da malha 'tights'/'skirt' do MakeHuman, caimento por simulacao de tecido, pecas costuradas por cima (lapela, botao, bolso, costura)."""
from pessoas_corpo import *
TIGHTS = GRU['helper-tights']; SAIA = GRU['helper-skirt']; ET = np.zeros(NV, bool); ET[GRUV['helper-tights']] = True; ES = np.zeros(NV, bool); ES[GRUV['helper-skirt']] = True
WBRACO = {l: PESO[:, filhos('upperarm01.' + l)].sum(1) for l in 'LR'}; WPERNA = {l: PESO[:, filhos('upperleg01.' + l)].sum(1) for l in 'LR'}
def pelo_braco(p, l, V=None):
    """0 no ombro, 1 no cotovelo, 2 no pulso, por vertice"""
    V = p.V if V is None else V; a, b, c = (p.J[x + l][0] for x in ('upperarm01.', 'lowerarm01.', 'wrist.')); u = (V - a) @ (b - a) / ((b - a) @ (b - a)); v = (V - b) @ (c - b) / ((c - b) @ (c - b)); return np.where(v > 0, 1 + v, np.minimum(u, 1))
class Roupa:
    """P, F, W em repouso; depois de pronta vira Peca. 'sub' = divisoes ja aplicadas"""
    def __init__(s, p, nome, P, F, W): s.p = p; s.nome = nome; s.P = P; s.F = F; s.W = W; s._bv = None
    def divide(s, n=1):
        """subdivide de verdade (Catmull-Clark) levando os pesos junto"""
        if not n: return s
        o = malha('tmp', s.P, s.F, None, n); ng = np.nonzero(s.W.sum(0) > 1e-6)[0]; cols = [s.W[:, i] for i in ng]; nomes = [f'w{i}' for i in range(len(ng))]
        for a, c in zip(nomes, cols): atributo(o, a, c)
        g = bpy.context.evaluated_depsgraph_get(); g.update(); d = o.evaluated_get(g).to_mesh(); m = len(d.vertices); P = np.empty(m * 3); d.vertices.foreach_get('co', P); F = [list(f.vertices) for f in d.polygons]; W = np.zeros((m, s.W.shape[1]), np.float32)
        for a, i in zip(nomes, ng): x = np.empty(m, np.float32); d.attributes[a].data.foreach_get('value', x); W[:, i] = x
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9); bpy.data.objects.remove(o); s.P, s.F, s.W = P.reshape(-1, 3), F, W; s._bv = None; return s
    def bv(s):
        if s._bv is None: s._bv = arvore(s.P, s.F)
        return s._bv
    def borda(s):
        """vertices da beirada"""
        E = {}
        for f in s.F:
            for i in range(len(f)): e = tuple(sorted((f[i], f[(i + 1) % len(f)]))); E[e] = E.get(e, 0) + 1
        b = np.zeros(len(s.P), bool)
        for (i, j), c in E.items():
            if c == 1: b[i] = b[j] = True
        return b
    def veste(s, m, sub=1, grossura=.004, lado=1): s.ob = malha(s.nome, s.P, s.F, m, sub, grossura, True, lado); s.peca = s.p.junta(s.ob, s.P, s.W); return s
def molde(p, nome, fica, folga=.012, fonte='tights', lisa=6, V=None, aperta=None):
    """fica = mascara de vertices (todos os do MakeHuman); folga = metros ou vetor por vertice"""
    V = p.V if V is None else V; F = TIGHTS if fonte == 'tights' else SAIA if fonte == 'saia' else GRU['body']; P, F, u = recorta(V, F, fica); P = alisa(P, F, lisa, .5); P = P + normais(P, F) * (np.broadcast_to(folga, NV)[u])[:, None]; return Roupa(p, nome, P, F, PESO[u])
def entre_poses(pose, t):
    """pose parcial (0 repouso .. 1 pose)"""
    q = Pose(pose.J); q.desl = pose.desl * t
    for b, R in pose.R.items(): a = Matrix(R.tolist()).to_quaternion(); q.R[b] = A(Matrix.Identity(3).to_quaternion().slerp(a, t).to_matrix())
    return q
def simula(p, roupas, pose, passos=26, assenta=22, prende=None, dobra=.6, tensao=16, cresce=.0, atrito=12, dist=.004, massa=.35, grav=1., extra=(), qual=7, auto=False, corpo=None):
    """veste as roupas em repouso e leva o corpo ate a pose com simulacao de tecido. prende[i] = peso de fixacao por vertice. Devolve a lista de posicoes finais"""
    S = bpy.context.scene; S.frame_set(1); S.gravity = (0, 0, -9.8 * grav); N = 8; V = p.V; cor = corpo if corpo is not None else CORPO; P0, F0, u = recorta(V, GRU['body'], cor); ob = malha('colide', P0, F0, None, 0); ob.shape_key_add(name='0', from_mix=False); k = ob.data.shape_keys
    for i in range(1, N + 1): G = entre_poses(pose, i / N).faz(); b = ob.shape_key_add(name=str(i), from_mix=False); b.data.foreach_set('co', leva(P0, PESO[u], G).astype(np.float32).ravel())
    k.use_relative = False; q = [b.frame for b in k.key_blocks]; k.eval_time = q[0]; k.keyframe_insert('eval_time', frame=2); k.eval_time = q[-1]; k.keyframe_insert('eval_time', frame=2 + passos)
    try:
        for c in k.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
            for h in c.keyframe_points: h.interpolation = 'LINEAR'
    except Exception as e: print('sem linear', e)
    def colisor(o): o.modifiers.new('c', 'COLLISION'); c = o.collision; c.thickness_outer = dist; c.thickness_inner = .01; c.cloth_friction = atrito; c.use_culling = True
    colisor(ob); obs = [ob]; res = []; G1 = pose.faz()
    for e in extra:                                       # outras pecas que empurram o tecido (P, F, W)
        o = malha('colide2', e.P, e.F); o.shape_key_add(name='0', from_mix=False)
        for i in range(1, N + 1): b = o.shape_key_add(name=str(i), from_mix=False); b.data.foreach_set('co', leva(e.P, e.W, entre_poses(pose, i / N).faz()).astype(np.float32).ravel())
        o.data.shape_keys.use_relative = False; o.data.shape_keys.animation_data_create(); o.data.shape_keys.animation_data.action = k.animation_data.action
        try: o.data.shape_keys.animation_data.action_slot = k.animation_data.action_slot
        except Exception: pass
        colisor(o); obs.append(o)
    for j, r in enumerate(roupas):
        o = malha('pano', r.P, r.F); obs.append(o); w = None if prende is None else prende[j]
        if w is not None:                                 # fixos seguem o esqueleto: chave de forma animada + grupo de fixacao
            g = o.vertex_groups.new(name='fixo'); [g.add([int(i)], float(w[i]), 'REPLACE') for i in np.nonzero(w > .01)[0]]; o.shape_key_add(name='0', from_mix=False)
            for i in range(1, N + 1): b = o.shape_key_add(name=str(i), from_mix=False); b.data.foreach_set('co', leva(r.P, r.W, entre_poses(pose, i / N).faz()).astype(np.float32).ravel())
            o.data.shape_keys.use_relative = False; o.data.shape_keys.animation_data_create(); o.data.shape_keys.animation_data.action = k.animation_data.action
            try: o.data.shape_keys.animation_data.action_slot = k.animation_data.action_slot
            except Exception: pass
        m = o.modifiers.new('t', 'CLOTH'); c = m.settings; c.quality = qual; c.mass = massa; c.tension_stiffness = c.compression_stiffness = tensao; c.shear_stiffness = tensao * .4; c.bending_stiffness = dobra; c.tension_damping = c.compression_damping = 8; c.shear_damping = 6; c.bending_damping = .6; c.air_damping = 1.5; c.shrink_min = -cresce; c.use_dynamic_mesh = False
        if w is not None: c.vertex_group_mass = 'fixo'; c.pin_stiffness = 1
        m.collision_settings.distance_min = dist; m.collision_settings.collision_quality = 4; m.collision_settings.use_self_collision = auto; m.collision_settings.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = 2 + passos + assenta; res.append(o)
    S.frame_start = 1; S.frame_end = 2 + passos + assenta
    for f in range(1, S.frame_end + 1): S.frame_set(f)
    g = bpy.context.evaluated_depsgraph_get(); fim = []
    for o in res: d = o.evaluated_get(g).data; P = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', P); fim.append(P.reshape(-1, 3))
    for o in obs: bpy.data.objects.remove(o)
    S.frame_set(1); return fim
class Gruda:
    """prende pontos a superficie de uma roupa: seguem qualquer deformacao dela"""
    def __init__(s, r, P, ilha=None):
        """ilha = numero da peca rigida de cada ponto (botao); None = cada ponto por si (tecido)"""
        s.r = r; P = np.asarray(P, float); F = r.F; bv = r.bv(); il = np.arange(len(P)) if ilha is None else np.asarray(ilha); s.T = np.zeros((len(P), 3), int); s.b = np.zeros((len(P), 3)); s.o = np.zeros((len(P), 3)); s.ilha = ilha is not None
        for k in np.unique(il):
            i = np.nonzero(il == k)[0]; c = P[i].mean(0); q, n, f, _ = bv.find_nearest(Vector(c)); q = A(tuple(q)); f = F[f]; best = None
            for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3])) if len(f) == 4 else (tuple(f),):
                a, b_, c_ = r.P[list(t)]; M = np.stack([b_ - a, c_ - a], 1); uv = np.linalg.lstsq(M, q - a, rcond=None)[0]; w = A([1 - uv.sum(), *uv]); e = -min(0, w.min())
                if best is None or e < best[0]: best = (e, t, w)
            s.T[i] = best[1]; s.b[i] = best[2]; fr = s.quadro(r.P, i[:1])[0]; s.o[i] = (P[i] - q) @ fr
    def quadro(s, X, i): a, b, c = (X[s.T[i, j]] for j in range(3)); u = uni(b - a); n = uni(np.cross(b - a, c - a)); return np.stack([u, np.cross(n, u), n], 2)
    def em(s, X):
        if not s.ilha:                                    # pano: segue a normal lisa, sem degrau entre faces
            N = normais(X, s.r.F); i = np.arange(len(s.T))
            if not hasattr(s, 'h'): n0 = normais(s.r.P, s.r.F); a = uni(np.einsum('ni,nij->nj', s.b, n0[s.T])); fr = s.quadro(s.r.P, i); d = np.einsum('ni,nji->nj', s.o, fr); s.h = (d * a).sum(1); s.tg = np.einsum('ni,nij->nj', d - a * s.h[:, None], fr)
            a = uni(np.einsum('ni,nij->nj', s.b, N[s.T])); return np.einsum('ni,nij->nj', s.b, X[s.T]) + a * s.h[:, None] + np.einsum('nij,nj->ni', s.quadro(X, i), s.tg)
        i = np.arange(len(s.T)); return np.einsum('ni,nij->nj', s.b, X[s.T]) + np.einsum('nij,nj->ni', s.quadro(X, i), s.o)
class Presa:
    """peca grudada em roupa: pose = segue a roupa"""
    def __init__(s, ob, r, P, ilha=None, fios=False): s.ob = ob; s.g = Gruda(r, P, ilha); s.r = r; s.pc = Peca(ob, P, 'head', fios)
    def posa(s, G): s.pc.poe(s.g.em(s.r.peca.Q))
def prega(r, ob, P, ilha=None, fios=False): x = Presa(ob, r, P, ilha, fios); r.p.pecas.append(x); return x
def na_roupa(r, xz, frente=1, sobe=.003):
    """pontos (x, z) projetados na frente (1) ou nas costas (-1) da roupa; devolve pontos e normais"""
    xz = A(xz, float); O = np.stack([xz[:, 0], np.full(len(xz), -1. * frente), xz[:, 1]], 1); P, N, ok = r.p.encosta(O, A([0, 1. * frente, 0]), r.bv())
    if not ok.all(): P[~ok, 1] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], P[ok, 1]) if ok.any() else 0
    return P + N * sobe, N
def retalho(r, esq, dir_, nu=14, nv=40, sobe=.004, frente=1, suav=3):
    """pano costurado por cima: grade entre duas linhas (x, z) vistas de frente"""
    a, b = curva(esq, nv), curva(dir_, nv); u = np.linspace(0, 1, nu); g = a[:, None] * (1 - u[None, :, None]) + b[:, None] * u[None, :, None]; P, N = na_roupa(r, g.reshape(-1, 2), frente, sobe); F = [(i * nu + j, i * nu + j + 1, (i + 1) * nu + j + 1, (i + 1) * nu + j) for i in range(nv - 1) for j in range(nu - 1)]
    Q = P.reshape(nv, nu, 3)
    for _ in range(suav): D = Q.copy(); D[1:-1, 1:-1, 1] = .25 * (Q[:-2, 1:-1, 1] + Q[2:, 1:-1, 1] + Q[1:-1, :-2, 1] + Q[1:-1, 2:, 1]); Q = np.where((D[..., 1:2] < Q[..., 1:2]) if frente > 0 else (D[..., 1:2] > Q[..., 1:2]), D, Q)
    if frente < 0: F = [f[::-1] for f in F]
    return Q.reshape(-1, 3), F
def costura(r, xz, m, raio=.0011, n=80, frente=1, sobe=.004, ponto=None):
    """linha de costura sobre a roupa; ponto = comprimento de cada ponto (tracejado)"""
    C, N = na_roupa(r, curva(xz, n), frente, sobe); return costura3(r, C, N, m, raio, ponto)
def costura3(r, C, N, m, raio=.0011, ponto=None):
    if not ponto: P, F = tubo(C, raio, 6, N=N)
    else:
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; k = max(2, int(L[-1] / ponto)); ps = []
        for i in range(k): x = np.linspace((i + .15) / k, (i + .78) / k, 4) * L[-1]; c = np.stack([np.interp(x, L, C[:, j]) for j in range(3)], 1); ps.append(tubo(c, [raio * .5, raio, raio, raio * .5], 5))
        P, F = soma(*ps)
    o = malha('costura', P, F, m); return prega(r, o, P)
def botao_malha(R=.011, h=.004, furos=True):
    P, F = torno([(.001, 0), (R * .96, 0), (R, h * .3), (R, h * .7), (R * .9, h), (R * .74, h * .98), (R * .66, h * .72), (.001, h * .68)], 28)
    if furos: P, F = soma((P, F), *[(torno([(.0001, 0), (R * .13, 0), (R * .13, h * .1), (.0001, h * .1)], 10)[0] + A([x * R * .25, y * R * .25, h * .70]), torno([(.0001, 0), (R * .13, 0), (R * .13, h * .1), (.0001, h * .1)], 10)[1]) for x in (-1, 1) for y in (-1, 1)])
    return P, F
def botoes(r, xz, m, R=.011, h=.0045, frente=1, sobe=.006, forma=None):
    P0, F0 = forma or botao_malha(R, h); B, N = na_roupa(r, xz, frente, sobe); ps = [(poe_em(P0, b, n, (1, 0, 0)), F0) for b, n in zip(B, N)]; P, F = soma(*ps); o = malha('botoes', P, F, m); return prega(r, o, P, np.repeat(np.arange(len(ps)), len(P0)))
# ===== tecidos =====
def tecido(n, cor, rug=.8, trama=900, forca=.18, brilho=.25, cor2=None, mancha=.12, rugas=.0, esc=18, **k):
    """pano com trama fina, leve variacao de cor e brilho de fibra"""
    m = mat(n, '#ffffff', rug, **k); a = No(m); rp = a.attr('repouso').outputs['Vector']; c = lin(cor) if isinstance(cor, str) else cor; e = tuple(x * (1 - mancha * 2) for x in c); l = tuple(min(1, x * (1 + mancha)) for x in c); col = a.mix(a.rampa(a.ruido(14, 5), ((.3, 0.), (.7, 1.))), e, l)
    a.cor = col; a.liga(col, 'Base Color'); a.b.inputs['Sheen Weight'].default_value = brilho; a.b.inputs['Sheen Roughness'].default_value = .4; a.b.inputs['Sheen Tint'].default_value = (*l, 1)
    w1 = a.n('TexWave', {'Vector': rp, 'Scale': trama / 6.28, 'Distortion': .6, 'Detail': 1}, bands_direction='Z').outputs[1]; w2 = a.n('TexWave', {'Vector': rp, 'Scale': trama / 6.28, 'Distortion': .6, 'Detail': 1}, bands_direction='X').outputs[1]; h = a.conta('MAXIMUM', w1, w2); nn = a.relevo(h, forca, .0007)
    if rugas: nn = a.relevo(a.ruido(esc, 3, dist=.8), rugas, .01, nn)
    a.liga(nn, 'Normal'); m['no'] = 1; return m, a
def cetim(n, cor, rug=.28, aniso=.6, rugas=.25): m, a = tecido(n, cor, rug, 1500, .05, .6, mancha=.05, rugas=rugas, esc=9); a.b.inputs['Anisotropic'].default_value = aniso; return m, a
def couro(n, cor, rug=.38, forca=.25):
    m = mat(n, '#ffffff', rug, Coat_Weight=.25, Coat_Roughness=.25); a = No(m); c = lin(cor); v = a.n('TexVoronoi', {'Vector': a.attr('repouso').outputs['Vector'], 'Scale': 420}, feature='DISTANCE_TO_EDGE').outputs[0]; r = a.ruido(22, 5); a.liga(a.mix(a.rampa(r, ((.35, 0.), (.7, 1.))), tuple(x * .7 for x in c), tuple(min(1, x * 1.25) for x in c)), 'Base Color'); a.liga(a.rampa(a.ruido(40, 4), ((.3, rug * .8), (.7, min(1, rug * 1.4)))), 'Roughness'); a.liga(a.relevo(a.conta('MINIMUM', a.conta('MULTIPLY', v, 6), 1), forca, .0008), 'Normal'); return m
def metal(n, cor, rug=.22, risco=.12): m = mat(n, cor, rug, 1); a = No(m); a.liga(a.rampa(a.ruido(60, 5), ((.3, rug * .7), (.7, rug * 1.6))), 'Roughness'); a.liga(a.relevo(a.ruido(35, 4), risco, .0008), 'Normal'); return m
