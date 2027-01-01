"""Pecas que varios personagens usam: gola, lenco, sapato, calca, cinto, objetos de mao, e o fecho (simulacao + pose)."""
from pessoas_roupa import *
def pesos_de(p, P, alisa_=0, so=None):
    """peso do vertice do corpo mais perto"""
    from scipy.spatial import cKDTree
    i = np.nonzero(CORPO if so is None else so)[0]; d, j = cKDTree(p.V[i]).query(P, k=6); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); return np.einsum('nk,nkb->nb', w, PESO[i[j]])
def solta(p, nome, P, F, m, prende=None, sub=0, grossura=0, lado=-1):
    o = malha(nome, P, F, m, sub, grossura, True, lado); return p.junta(o, P, pesos_de(p, P) if prende is None else prende)
def anel_pescoco(p, z0, z1, folga, n=48, inclina=0., frente=0., sobre=None, forma=1.):
    """aneis em volta do pescoco (e por cima da roupa 'sobre'): raios ate o eixo; inclina = quanto a frente desce"""
    a, b = p.J['neck01'][0], p.J['head'][0]; R = []; bvs = [p.rosto_bvh()] + ([sobre.bv()] if sobre else [])
    for z, fo in zip(np.linspace(z0, z1, len(folga)), folga):
        c = a + (b - a) * ((z - a[2]) / (b[2] - a[2])); c = A([0, c[1], z]); th = np.linspace(0, 2 * math.pi, n, endpoint=False); D = np.stack([np.sin(th), -np.cos(th), 0 * th], 1); O = c + D * .4; O[:, 2] -= inclina * (np.cos(th) * .5 + .5) ** forma; rr = []
        for o, d in zip(O, D):
            m = np.nan
            for bv in bvs:
                h = bv.ray_cast(Vector(o), Vector(-d), .4)
                if h[0] is not None: x = np.linalg.norm(A(tuple(h[0]))[:2] - c[:2]); m = x if np.isnan(m) else (max(m, x) if x < .17 else m)
            rr.append(m)
        rr = A(rr); ok = ~np.isnan(rr) & (rr < .2); rr = np.interp(th, th[ok], rr[ok], period=2 * math.pi) if ok.any() else np.full(n, .07)
        f = np.fft.rfft(rr); f[6:] = 0; rr = np.fft.irfft(f, n); R.append(np.stack([c[0] + D[:, 0] * (rr + fo), c[1] + D[:, 1] * (rr + fo + frente * np.cos(th)), O[:, 2]], 1))
    return A(R)
def na_frente(r, x, z, longe=.02):
    """ponto na frente da roupa em repouso, afastado 'longe' metros"""
    P, N = na_roupa(r, [(x, z)], 1, longe); return P[0]
def grade(Q, fecha=True):
    """(m, n, 3) -> P, F ; fecha = a linha da a volta"""
    m, n = Q.shape[:2]; k = n if fecha else n - 1; return Q.reshape(-1, 3), [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(k)]
def abre_gola(Q, vao):
    """tira a frente de um anel (vao em radianos de cada lado) e devolve grade aberta"""
    n = Q.shape[1]; th = np.linspace(0, 2 * math.pi, n + 1); Q = np.concatenate([Q, Q[:, :1]], 1); t = np.linspace(vao, 2 * math.pi - vao, n); return np.stack([[np.interp(t, th, q[:, j]) for j in range(3)] for q in Q]).transpose(0, 2, 1)
def calca(p, m, folga=.016, cintura=None, barra=.07, sub=1, extra=None, nome='calca'):
    V = p.V; q = p.J['upperleg01.L'][0][2]; f = ET & (V[:, 2] < (cintura or q + .12)) & (V[:, 2] > barra) & (WBRACO['L'] + WBRACO['R'] < .3); fo = np.full(NV, folga); fo += .010 * suave(q - .1, barra, V[:, 2]); r = molde(p, nome, f, fo if extra is None else fo + extra, lisa=8).divide(1); r.veste(m, sub, .004); return r
def sapatos(p, m, sola, alto=.085, folga=.008, salto=.0, bico=1.1, sub=2):
    """calcado a partir do pe liso do molde, com sola propria"""
    V = p.V
    for l in 'LR':
        x = V[:, 0] * (1 if l == 'L' else -1); f = ET & (x > 0) & (V[:, 2] < alto); P, F, u = recorta(V, TIGHTS, f); P = alisa(P, F, 10, .5); N = normais(P, F); P = P + N * folga; c = P.mean(0); y = (c[1] - P[:, 1]); k = y > 0; P[k, 1] = c[1] - y[k] * bico; P[:, 2] = np.maximum(P[:, 2], .006); o = malha('sapato', P, F, m, sub, .004, True, 1); p.junta(o, P, PESO[u])
        q = P[P[:, 2] < .05]; th = np.linspace(0, 2 * math.pi, 40, endpoint=False); cc = (q.max(0) + q.min(0)) / 2; R = []
        for t in th: d = A([math.sin(t), -math.cos(t)]); R.append(np.max((q[:, :2] - cc[:2]) @ d))
        ft = np.fft.rfft(R); ft[7:] = 0; R = np.fft.irfft(ft, 40); base = np.stack([cc[0] + np.sin(th) * R, cc[1] - np.cos(th) * R], 1); base = cc[:2] + (base - cc[:2]) * A([.86, .97]); Q = A([np.c_[cc[:2] + (base - cc[:2]) * e, np.full(40, z)] for e, z in ((.01, .0), (.96, .0), (1.02, .004), (1.03, .016), (.97, .02), (.01, .02))]); P2, F2 = grade(Q); p.junta(malha('sola', P2, F2, sola, 1), P2, pesos_de(p, P2, so=CORPO & (WPE[l] > .5)))
def na_mao(p, pose, l, P, F, m, pega, eixo, lado=None, sub=0, giro=0):
    """objeto na mao: pega = ponto em coordenadas da mao (ao longo dos dedos, para fora da palma, para o polegar); devolve Peca presa no pulso. P = objeto com o eixo Z ao longo de 'eixo' (coordenadas da mao)"""
    M = quadro_mao(p, l); z = M[:3, :3] @ uni(eixo); x = None if lado is None else M[:3, :3] @ uni(lado); Q = poe_em(P, M[:3, :3] @ A(pega) + M[:3, 3], z, x); return p.junta(malha('objeto', Q, F, m, sub), Q, 'wrist.' + l)
def quadro_mao(p, l):
    """matriz da mao em repouso: X = dedos, Y = sai da palma, Z = lado do polegar; origem no meio da palma"""
    q = Pose(p.J); d, n = q.eixos(l); w = p.J['wrist.' + l][0]; i, k = p.J['finger2-1.' + l][0], p.J['finger5-1.' + l][0]; z = uni((i - k) - d * ((i - k) @ d)); z = uni(z - n * (z @ n)); M = np.eye(4); M[:3, 0] = d; M[:3, 1] = n; M[:3, 2] = z; M[:3, 3] = w + ((i + k) / 2 - w) * .72; return M
def poe_mundo(p, q, l, P, F, m, sub=0, nome='objeto'):
    """objeto ja no lugar do mundo na pose q, preso na mao l: volta ao repouso da mao"""
    G = q.G if q.G is not None else q.faz(); M = np.linalg.inv(G[IO['wrist.' + l]]); R = np.asarray(P) @ M[:3, :3].T + M[:3, 3]; return p.junta(malha(nome, R, F, m, sub), R, 'wrist.' + l)
def palma(p, q, l, x=.0, y=.02, z=.0): M = quadro_mao(p, l); return q.ponto('wrist.' + l, M[:3, :3] @ A([x, y, z]) + M[:3, 3])
def retrato_pose(p, pose, sims, **k):
    """simula as roupas da lista [(roupa, pinos)] ate a pose e poe tudo no lugar"""
    fim = simula(p, [r for r, _ in sims], pose, prende=[w for _, w in sims], **k)
    for (r, _), Q in zip(sims, fim): r.peca.extra = Q
    return p.posa(pose)
def assenta_pose(p, pose, sims, **k):
    """caimento para andar: simula ate a pose parada e volta ao repouso (tira a pose), guardando as dobras"""
    fim = simula(p, [r for r, _ in sims], pose, prende=[w for _, w in sims], **k); G = pose.faz()
    for (r, _), Q in zip(sims, fim):
        M = (r.W @ G.reshape(len(OS), 16)).reshape(-1, 4, 4); P = np.einsum('nij,nj->ni', np.linalg.inv(M[:, :3, :3]), Q - M[:, :3, 3]); r.peca.P = P; r.peca.extra = None
def perto(P, pts, r):
    """1 perto dos pontos, 0 longe"""
    from scipy.spatial import cKDTree
    return 1 - suave(r * .3, r, cKDTree(pts).query(P)[0])
def punhos(p, m, a=1.62, b=1.90, folga=.016, sub=1, grossura=.005, nome='punho'):
    V = p.V; rs = []
    for l in 'LR':
        u = pelo_braco(p, l); r = molde(p, nome, (ET if b < 1.96 else CORPO) & (WBRACO[l] > .5) & (u > a) & (u < b), folga, 'tights' if b < 1.96 else 'corpo', 3); r.veste(m, sub + 1, grossura); rs.append(r)
    return rs
def manga_justa(p, folga, no_punho=.006, de=.9, ate=1.7):
    """folga que diminui do cotovelo ao pulso"""
    u = np.where(WBRACO['L'] > .5, pelo_braco(p, 'L'), np.where(WBRACO['R'] > .5, pelo_braco(p, 'R'), 0)); return folga + (no_punho - folga) * suave(de, ate, u)
def anel_roupa(r, z, sobe=.004, n=72, inclina=0.):
    """volta completa na roupa na altura z (raios de fora para o eixo)"""
    if getattr(r, '_bt', None) is None or r._bt[1] is not r.P: br_ = r.W[:, filhos('upperarm01.L') + filhos('upperarm01.R')].sum(1) > .30; r._bt = (arvore(r.P, [f for f in r.F if not br_[f].any()]), r.P, ~br_)      # so o tronco, sem as mangas
    c = r.P[(np.abs(r.P[:, 2] - z) < .03) & r._bt[2]]; cx = A([0, (c[:, 1].max() + c[:, 1].min()) / 2]); th = np.linspace(0, 2 * math.pi, n, endpoint=False); D = np.stack([np.sin(th), -np.cos(th), 0 * th], 1); O = np.c_[np.tile(cx, (n, 1)), np.full(n, z) - inclina * np.cos(th)] + D * .8; P, N, ok = r.p.encosta(O, -D, r._bt[0]); R = np.linalg.norm(P[:, :2] - cx, axis=1); R = np.interp(th, th[ok], R[ok], period=2 * math.pi)
    f = np.fft.rfft(R); f[9:] = 0; R = np.fft.irfft(f, n) + sobe; return np.stack([cx[0] + D[:, 0] * R, cx[1] + D[:, 1] * R, O[:, 2]], 1), cx, R
def V_hull(p, z, c, th):
    """raio do corpo (pernas juntas) na altura z em cada direcao"""
    V = p.V[:13380]; q = V[(np.abs(V[:, 2] - z) < .035) & (WBRACO['L'][:13380] + WBRACO['R'][:13380] < .2)]
    if not len(q): return np.zeros(len(th))
    return np.maximum(0, np.max((q[:, :2] - c) @ np.stack([np.sin(th), -np.cos(th)]), 0))
def saia_peca(p, r, nome, z0, z1, m, ang=(-180, 180), abre=.06, sobe=.006, nu=72, nv=26, pregas=0, fundo=.0, curva_=1.2, onda=.01, sub=1, grossura=.004, mexe=.85, cai=.25):
    """saia ou avental que cai da cintura: raio nunca encolhe depressa de cima para baixo; pesos entre quadril e pernas"""
    fecha = ang[1] - ang[0] >= 360; th = np.radians(np.linspace(ang[0], ang[1], nu, endpoint=not fecha)); zs = z0 + (z1 - z0) * np.linspace(0, 1, nv); R0 = np.zeros(nu); L = []; q = p.J['upperleg01.L'][0][2]; cy0 = None; zb = r.P[:, 2].min() + .03
    for i, z in enumerate(zs):
        t = i / (nv - 1); C, cx, R = anel_roupa(r, max(z, zb), sobe); cy0 = cx if cy0 is None else cy0; v = C[:, :2] - cy0; an = np.arctan2(v[:, 0], -v[:, 1]); o_ = np.argsort(an); rr = np.interp(th, an[o_], np.linalg.norm(v, axis=1)[o_], period=2 * math.pi)
        f = V_hull(p, z, cy0, th) + .012 if z < q + .1 else 0; rr = np.maximum(rr if z > zb else 0, f); R0 = np.maximum(rr, R0 - cai * abs(z1 - z0) / nv) if i else rr; w = abre * t ** curva_ * (1 + .25 * np.cos(2 * th))
        pr = onda * t ** .7 * (np.sin(pregas * th + .6 * np.sin(3 * th)) if pregas else np.sin(5 * th + 1) * .6 + np.sin(9 * th + 2) * .4); R1 = R0 + w + pr; L.append(np.stack([cy0[0] + np.sin(th) * R1, cy0[1] - np.cos(th) * R1, np.full(nu, z) + fundo * t * np.cos(th)], 1))
    P, F = grade(A(L), fecha); W = np.zeros((len(P), len(OS)), np.float32); t = np.clip((q + .04 - P[:, 2]) / (q + .04 - z1 + 1e-6), 0, 1); e = suave(-.16, .16, P[:, 0]); mx = mexe * suave(0, .55, t); W[:, IO['upperleg01.L']] = mx * e; W[:, IO['upperleg01.R']] = mx * (1 - e); W[:, IO['root']] = 1 - mx; w2 = pesos_de(p, P); k = suave(q, q + .12, P[:, 2])[:, None]; W = W * (1 - k) + w2 * k
    R = Roupa(p, nome, P, F, W); R.veste(m, sub, grossura); return R
