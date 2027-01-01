"""Cabelo e barba: guias que correm pela cabeca, fios entre guias, mechas, e mascara de couro cabeludo."""
from pessoas_pecas import *
from scipy.spatial import cKDTree
def centro(p):
    if not hasattr(p, '_cen'): z = p.olho['L'][0][2] + p.re * .4; c = p.cab[np.abs(p.cab[:, 2] - z) < .03]; p._cen = A([0, (c[:, 1].max() + c[:, 1].min()) / 2, z])
    return p._cen
def esf(p, P): d = np.asarray(P) - centro(p); return np.degrees(np.arctan2(d[..., 0], -d[..., 1])), np.degrees(np.arctan2(d[..., 2], np.hypot(d[..., 0], d[..., 1])))
LINHA = [(0, 50), (25, 48), (45, 40), (62, 22), (75, -2), (84, -12), (90, 8), (102, 10), (112, -6), (125, -26), (150, -36), (180, -38)]
def linha_de(l): a = A(sorted(l), float); return lambda az: np.interp(np.abs(az), a[:, 0], a[:, 1])
def couroc(p, linha, macio=7):
    """mascara (todos os vertices do MakeHuman) da area com cabelo"""
    az, el = esf(p, p.V); return suave(-macio, macio * .6, el - linha(az)) * (WCAB > .6)
def raizes(p, linha, n, folga=0.):
    r = p.rnd; u = r.uniform(-1, 1, n * 3); el = np.degrees(np.arcsin(u)); az = r.uniform(-180, 180, n * 3); ok = el > linha(az) + folga + r.normal(0, 1.5, n * 3); az, el = np.radians(az[ok][:n]), np.radians(el[ok][:n]); D = np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], 1); P, N, k = p.encosta(centro(p) + D * .5, -D); return P[k], N[k]
def penteado(p, linha, campo, comp, altura, guias=420, fios_=16000, n=22, moita=.25, rebelde=.06, cai=0., onda=None, filtro=None, bvx=None):
    """campo(P, az, el, t) -> direcao no mundo ; comp(az, el) -> metros ; altura(t, az, el) -> distancia da pele ; onda(s, P, az, el) -> deslocamento na normal ; cai = gravidade quando sai da cabeca"""
    bv = p.rosto_bvh(); B, N = raizes(p, linha, guias); az, el = esf(p, B); L = comp(az, el); G = np.zeros((len(B), n, 3)); P = B.copy(); G[:, 0] = P; V = N * .5; cz = centro(p); Nn = N.copy()
    for i in range(1, n):
        t = i / (n - 1); a_, e_ = esf(p, P); d = uni(campo(P, a_, e_, t)); d = d - Nn * (d * Nn).sum(1, keepdims=True); V = uni(.35 * V + .65 * uni(d) + A([0, 0, -1]) * cai * t); P = P + V * (L / (n - 1))[:, None]; h = altura(t, az, el)
        for j in range(len(P)):
            q, m, _, dist = bv.find_nearest(Vector(P[j])); q = A(tuple(q)); m = A(tuple(m)); v = P[j] - q; s = v @ m; hj = h[j] if np.ndim(h) else h
            if s < hj or (dist < hj * 1.8 and cai == 0): P[j] = q + uni(m * 1. + (uni(v) if s > 0 else 0)) * (hj if s < hj else .5 * (hj + dist))
            Nn[j] = m
        G[:, i] = P
    for _ in range(2): G[:, 1:-1] = .25 * G[:, :-2] + .5 * G[:, 1:-1] + .25 * G[:, 2:]
    R, RN = raizes(p, linha, fios_)
    d, j = cKDTree(B).query(R, k=4); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); D = np.einsum('nk,nkij->nij', w, G[j] - B[j][:, :, None]); t = np.linspace(0, 1, n)[None, :, None]; S = R[:, None] + D; alvo_ = G[j[:, 0]]; S = S * (1 - moita * t ** 1.5) + alvo_ * moita * t ** 1.5
    f = p.rnd.uniform(0, 6.28, (len(R), 3, 1)); tt = np.linspace(0, 1, n)[None]; a = rebelde * .05 * tt * p.rnd.uniform(.2, 1, (len(R), 1)) ** 2; S = S + np.stack([a * np.sin(f[:, 0] + tt * 7), a * np.sin(f[:, 1] + tt * 6), a * np.sin(f[:, 2] + tt * 8)], 2)
    if onda is not None: a_, e_ = esf(p, R); s = np.r_[0, 1].mean(); ss = tt * comp(a_, e_)[:, None]; fora = uni(S - (cz * A([1, 1, 0]) + S * A([0, 0, 1]) * .5 + cz * A([0, 0, .5]))); S = S + fora * onda(ss, a_, e_)[..., None]
    c = p.rnd.uniform(.8, 1, len(R))[:, None] * np.linspace(0, 1, n)[None] * (n - 1); i0 = np.minimum(c.astype(int), n - 2); w = (c - i0)[..., None]; k = np.arange(len(R))[:, None]; S = S[k, i0] * (1 - w) + S[k, i0 + 1] * w
    return S if filtro is None else S[filtro(S)]
def sorteia(p, mascara, n):
    """pontos na pele com chance proporcional a mascara (vetor nos vertices do MakeHuman)"""
    F = A([f for f in GRU['body'] if len(f) == 4]); w = mascara[F].mean(1); k = w > .02; F, w = F[k], w[k]; X = p.V[F]; ar = np.linalg.norm(np.cross(X[:, 2] - X[:, 0], X[:, 3] - X[:, 1]), axis=1); q = ar * w; i = p.rnd.choice(len(F), n, p=q / q.sum()); u, v = p.rnd.uniform(0, 1, (2, n, 1)); P = (X[i, 0] * (1 - u) + X[i, 1] * u) * (1 - v) + (X[i, 3] * (1 - u) + X[i, 2] * u) * v; bv = p.rosto_bvh(); Q, N = [], []
    for x in P: a, b, _, _ = bv.find_nearest(Vector(x)); Q.append(tuple(a)); N.append(tuple(b))
    return A(Q), A(N)
def pelos(p, mascara, n, campo, comp, np_=10, grava_=.5, tufos=60, junta_=.55, crespo=.0, ondas=3., espalha=.14):
    """barba, costeleta, bigode cheio: campo(P, N) -> direcao ; comp(P) -> metros ; fios se juntam em tufos"""
    B, N = sorteia(p, mascara, n); r = p.rnd; d = uni(campo(B, N) + r.normal(0, espalha, B.shape)); L = np.broadcast_to(comp(B), n) * r.uniform(.72, 1.05, n); t = np.linspace(0, 1, np_)[None, :, None]; S = B[:, None] + L[:, None, None] * (N[:, None] * .35 * np.minimum(t * 2.5, 1) * (1 - .5 * t) + d[:, None] * t + A([0, 0, -1]) * grava_ * t ** 2)
    k = r.choice(n, tufos, replace=False); _, j = cKDTree(B[k]).query(B); C = S[k][j]; f = r.uniform(0, 6.28, (tufos, 2))[j]; tt = np.linspace(0, 1, np_)[None]; C = C + crespo * np.stack([np.sin(f[:, :1] + tt * 6.28 * ondas) * tt ** .7, 0 * tt + 0 * f[:, :1], np.cos(f[:, 1:] + tt * 6.28 * ondas) * tt ** .7 * .4], 2); q = junta_ * t ** .8; return S * (1 - q) + C * q
def ponta_de(p, x, z): """ponto do rosto visto de frente"""; P, N, _ = p.encosta([[x, -1, z]], A([0, 1, 0])); return P[0], N[0]
def mechao(p, pts, r, qtd, **k): return mecha(A(pts), r, qtd, p.rnd, **k)
