"""Pecas feitas aqui: lenco, mochila, rolo (malha e pintura por conta). Dono: mz-arte-corpo."""
import numpy as np
from soldados_base import NOMES, IDX
from soldados_tex import S, fbm, ruido
def malha(P, F, U, nome, W, R):
    """F = quads (grade) ou triangulos; U por vertice da grade"""
    P = np.array(P, float); T = []
    for f in F: T.append(f[:3]) if len(f) == 3 else T.extend([[f[0], f[1], f[2]], [f[0], f[2], f[3]]])
    T = np.array(T); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); vn = np.zeros_like(P); [np.add.at(vn, T[:, k], n) for k in range(3)]
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); s = np.zeros((inv.max() + 1, 3)); np.add.at(s, inv, vn); vn = s[inv]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); w = np.zeros((len(P), len(NOMES)))
    for b, q in W(P).items(): w[:, IDX[b]] = q
    return dict(P=P, T=T, N=vn[T], U=np.array(U, float)[T], M=np.array(['proc:' + nome] * len(T)), W=w, R=R)
def caixa(c, m, p, seg, nome, W, R, gira=0., cheia=lambda q: q):
    """caixa de cantos redondos: 6 faces em grade. uv: u = (face + s)/6, v = t"""
    P, F, U = [], [], []; ex = np.eye(3); fs = [(ex[0], ex[1], ex[2]), (-ex[0], -ex[1], ex[2]), (ex[1], -ex[0], ex[2]), (-ex[1], ex[0], ex[2]), (ex[2], ex[0], ex[1]), (-ex[2], ex[0], -ex[1])]
    for k, (n, a, b) in enumerate(fs):
        ns, nt = int(abs(a) @ seg), int(abs(b) @ seg); o = len(P)
        for j in range(nt + 1):
            for i in range(ns + 1): s, t = i / ns * 2 - 1, j / nt * 2 - 1; q = n + a * s + b * t; q = q / (np.abs(q) ** p).sum() ** (1 / p); P.append(cheia(q * np.array(m) / 2)); U.append(((k + .02 + .96 * (s + 1) / 2) / 6, (t + 1) / 2))
        for j in range(nt):
            for i in range(ns): z = o + j * (ns + 1) + i; F.append((z, z + 1, z + ns + 2, z + ns + 1))
    P = np.array(P); g = np.array([[np.cos(gira), -np.sin(gira), 0], [np.sin(gira), np.cos(gira), 0], [0, 0, 1]]); return malha(P @ g.T + c, F, U, nome, W, R)
def une(l):
    from soldados_base import junta; return junta(l)
soM = lambda P: {'mochila': np.ones(len(P))}
def lenco(R):
    """lenco enrolado no pescoco + ponta caida no peito"""
    P, F, U = [], [], []; n, m = 26, 7; rng = lambda a, b: np.sin(a * 3 + b * 1.7) * .5 + np.sin(a * 7.3 + b * 2.9 + 1) * .3 + np.sin(a * 13 - b * 4 + 2) * .2
    for i in range(n + 1):
        t = (i % n) / n * 2 * np.pi; cx, cy = np.sin(t), -np.cos(t); fr = (1 + np.cos(t)) / 2; z0 = 1.512 - .030 * fr ** 1.5
        for j in range(m + 1):
            a = (j / m) * 1.55 * np.pi - .55 * np.pi; esp = .040 + .010 * fr; alt = .050 + .012 * fr; r = .083 + esp * np.cos(a) * 1.05 + .0; g = .006 * rng(t, a * 2); rr = r + g; P.append((cx * (rr + .012), .008 + cy * (rr + .004) - .018 * fr, z0 + alt * np.sin(a) + .006 * rng(t + 2, a))); U.append((i / n, j / m))
    for i in range(n):
        for j in range(m): z = i * (m + 1) + j; F.append((z, z + m + 1, z + m + 2, z + 1))
    o = len(P); nx, ny = 10, 5
    for j in range(ny + 1):
        for i in range(nx + 1):
            s = i / nx * 2 - 1; q = j / ny; lar = .118 * (1 - q) ** .75 + .012; x = s * lar; y = -.128 - .040 * S(0, .5, np.array(q)) + .055 * (x / .12) ** 2 * (1 - q) - .006 * np.sin(s * 7 + q * 4); P.append((x + .014 * q, float(y), 1.480 - q * .145 + .018 * (x / .12) ** 2)); U.append((i / nx * .3, 1.02 + q * .5))
    for j in range(ny):
        for i in range(nx): z = o + j * (nx + 1) + i; F.append((z, z + nx + 1, z + nx + 2, z + 1))
    return malha(P, F, U, 'scarf', lambda P: (lambda k: {'pesc': k, 'esp2': 1 - k})(np.clip((P[:, 2] - 1.49) / .09, 0, 1) * .6), R)
def mochila(R, rolo=True):
    C = np.array([0, .205, 1.255]); inc = lambda q: q * np.array([1 - .10 * q[2] / .2, 1, 1]) + np.array([0, .012 * np.sin((q[2] + .2) * 6), 0])
    l = [caixa(C, (.33, .125, .40), 5, np.array([6, 2, 6]), 'pack', soM, R, cheia=inc), caixa(C + [0, -.005, .195], (.315, .15, .10), 4, np.array([5, 3, 2]), 'pack', soM, R), caixa(C + [0, .068, -.075], (.23, .055, .20), 4.5, np.array([4, 1, 3]), 'pack', soM, R), caixa(C + [.178, 0, -.075], (.05, .095, .20), 4, np.array([1, 2, 3]), 'pack', soM, R), caixa(C + [-.178, 0, -.075], (.05, .095, .20), 4, np.array([1, 2, 3]), 'pack', soM, R)]
    if rolo:
        P, F, U = [], [], []; n, m = 12, 6; r = .062; c = C + [0, -.004, -.262]
        for i in range(m + 1):
            x = (i / m - .5) * .44; rr = r * (1 - .07 * np.cos(i * np.pi)) 
            for j in range(n + 1): a = (j % n) / n * 2 * np.pi; P.append((x, c[1] + rr * np.cos(a), c[2] + rr * np.sin(a) * .92)); U.append((i / m, j / n))
        for i in range(m):
            for j in range(n): z = i * (n + 1) + j; F.append((z, z + 1, z + n + 2, z + n + 1))
        for e in (0, m):
            o = len(P); x = (e / m - .5) * .44 * 1.03; P.append((x, c[1], c[2])); U.append((1.2 + .3 * (e > 0), .5))
            for j in range(n + 1): a = (j % n) / n * 2 * np.pi; rr = r * (1 - .07 * np.cos(e * np.pi)); P.append(((e / m - .5) * .44, c[1] + rr * np.cos(a), c[2] + rr * np.sin(a) * .92)); U.append((1.2 + .3 * (e > 0) + .12 * np.cos(a), .5 + .5 * np.sin(a)))
            for j in range(n): F.append((o, o + 1 + j, o + 2 + j) if e else (o, o + 2 + j, o + 1 + j))
        l.append(malha(P, F, U, 'roll', soM, R))
    return une(l)
PECAS = {'scarf': lenco, 'pack': mochila}
linha = lambda x, c, l, b=.0012: S(c - l - b, c - l, x) * (1 - S(c + l, c + l + b, x))
def pinta_lenco(cor, trama):
    def f(d, Px):
        P, u, v = d['P'], d['u'], d['v']; dob = sum(np.sin(v * k * 6.28 + 2.6 * ruido(P, 14, s) * 3 + s) * a for k, a, s in ((3, .5, 1), (5.3, .3, 2), (9, .2, 3))); xa = np.minimum(np.abs((u * 60) % 1 - .5), np.abs((v * 16) % 1 - .5)); xad = S(.12, .05, xa) if False else 1 - S(.05, .12, xa); c = cor * (1 - .32 * np.clip(-dob, 0, 1) + .12 * np.clip(dob, 0, 1))[:, None]; px = Px(d, c, np.full(len(u), .93)); px.poe(xad * .55, trama, .93); px.c *= np.clip(1 - .42 * np.clip(-dob, 0, 1), .3, 1)[:, None]; px.h = (dob * .0035).astype(np.float32); return px
    return f
def pinta_mochila(cor, cinta, detalhe):
    def f(d, Px):
        P, N = d['P'], d['N']; k = np.floor(np.clip(d['u'], 0, .9999) * 6).astype(int); s = (d['u'] * 6 - k) * 2 - 1; t = d['v'] * 2 - 1; amassa = fbm(P, 22, 3, 3) - .5; c = np.broadcast_to(cor, P.shape) * (.86 + .5 * (fbm(P, 9, 3, 8) - .2))[:, None] * (1 - .8 * np.clip(-amassa, 0, 1))[:, None]; px = Px(d, c, np.full(len(s), .84)); h = amassa * .012
        x, y, z = P[:, 0], P[:, 1], P[:, 2]; atr = N[:, 1] > .25; topo = N[:, 2] > .5
        cu = np.minimum(1 - np.abs(s), 1 - np.abs(t)); vies = 1 - S(.05, .085, cu); px.poe(vies * .8, cinta, .8); h = h + vies * .0018
        ci = np.maximum(linha(np.abs(x), .095, .0125), 0) * ((atr | topo | (N[:, 2] < -.5)) & (z > 1.02)); px.poe(ci, cinta * (.8 + .4 * ruido(P, 300, 1))[:, None], .72); h = h + ci * .0022
        fiv = ci * linha(z, 1.335, .016); px.poe(fiv, np.array([.012, .012, .013]), .4); h = h + fiv * .003
        for q in range(3): m = linha(z, 1.10 + q * .038, .0105) * (np.abs(x) < .10) * (y > .285); px.poe(m, cinta, .75); h = h + m * .0018
        et = linha(x, .0, .035) * linha(z, 1.247, .010) * atr; px.poe(et, detalhe, .8); px.h = h.astype(np.float32); return px
    return f
def pinta_rolo(cor, cinta):
    def f(d, Px):
        P, u, v = d['P'], d['u'], d['v']; tampa = u > 1.1; r = np.hypot(P[:, 1] - .201, P[:, 2] - .993); esp = np.sin(np.arctan2(P[:, 2] - .993, P[:, 1] - .201) + r * 420); am = fbm(P, 30, 3, 2) - .5; c = np.broadcast_to(cor, P.shape) * (1 - .9 * np.clip(-am, 0, 1))[:, None] * np.where(tampa, .62 + .38 * S(-.5, .4, esp), 1)[:, None]; px = Px(d, c, np.full(len(u), .9)); h = am * .01 + tampa * esp * .0015
        ci = linha(np.abs(P[:, 0]), .11, .0125) * ~tampa; px.poe(ci, cinta, .72); px.h = (h + ci * .002).astype(np.float32); return px
    return f
