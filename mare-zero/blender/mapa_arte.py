"""Pecas compostas e enfeites do Terminal Bruma (paletes, caixotes, carretel, cacamba, canos, cabos, luminarias, janelas, placas, fundo).
Convencao: s = Cena. Materiais VL: aco (tinta), galv, cabo (fosco escuro), lona, madeirav, props, vidro, luz."""
import math, random
import numpy as np
from mapa_base import BR, norm
pi = math.pi
MAD = (.98, .95, .90)
R = random.Random(11)
def caixav(s, mat, *c, tinta=BR, faces='xXyYzZ', sub=0, w=0):
    """caixa VL com faces subdivididas (luz por vertice precisa de vertices)"""
    x0, y0, z0, x1, y1, z1 = c; dx, dy = R.uniform(0, 5), R.uniform(0, 5)
    for f in faces:
        ax = 'xyz'.index(f.lower()); sg = f.isupper(); u, v = (ax + 1) % 3, (ax + 2) % 3; lo, hi = c[:3], c[3:]; nu = max(1, round((hi[u] - lo[u]) / sub)) if sub else 1; nv = max(1, round((hi[v] - lo[v]) / sub)) if sub else 1
        for i in range(nu):
            for j in range(nv):
                pts = []
                for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)): q = [0, 0, 0]; q[ax] = hi[ax] if sg else lo[ax]; q[u] = lo[u] + (hi[u] - lo[u]) * (i + a) / nu; q[v] = lo[v] + (hi[v] - lo[v]) * (j + b) / nv; pts.append(q)
                s.face(mat, pts if sg else pts[::-1], tinta, w, desl=(dx, dy))
def palete(s, x, y, z, giro=0, t=None):
    t = t or tuple(c * R.uniform(.75, 1.1) for c in MAD)
    with s.em(x, y, z, giro):
        for d in (-.54, 0, .54): caixav(s, 'madeirav', -.5, .02, d - .045, .5, .11, d + .045, tinta=t, faces='xXzZ')
        for i in range(7): a = -.5 + i * .148; caixav(s, 'madeirav', a, .11, -.6, a + .112, .135, .6, tinta=tuple(c * R.uniform(.85, 1.12) for c in t), faces='xXYzZ')
        for d in (-.5, -.06, .38): caixav(s, 'madeirav', d, 0, -.6, d + .12, .02, .6, tinta=t, faces='xXzZ')
def pilha(s, x, z, n, giro=0, y=0):
    for i in range(n): palete(s, x + R.uniform(-.03, .03), y + i * .137, z + R.uniform(-.03, .03), giro + R.uniform(-.05, .05))
    with s.em(x, y, z, giro): s.colcaixa('madeira', -.52, 0, -.62, .52, n * .137, .62)
def caixote(s, x, z, giro=0, y=0, l=1.3, h=1.1, p=1.1, t=None, col=True, dens=30):
    """caixote de transporte com sarrafos"""
    t = t or tuple(c * R.uniform(.8, 1.15) for c in MAD); L, P = l / 2, p / 2
    with s.em(x, y, z, giro):
        s.caixa('madeira', -L + .025, .1, -P + .025, L - .025, h - .02, P - .025, faces='xXYzZ', tinta=t, dens=dens)
        for d in (-P + .1, P - .1): caixav(s, 'madeirav', -L + .05, 0, d - .05, L - .05, .1, d + .05, tinta=t, faces='xXzZ')
        for sx in (-1, 1):
            for a, b in ((-P, -P + .09), (P - .09, P)): caixav(s, 'madeirav', *sorted((sx * L, sx * (L - .025)))[:1], .1, a, sorted((sx * L, sx * (L - .025)))[1], h, b, tinta=t, sub=.6)
            for a, b in ((.1, .19), (h - .09, h)): c, d = sorted((sx * L, sx * (L - .024))); caixav(s, 'madeirav', c, a, -P + .09, d, b, P - .09, tinta=t, sub=.6)
        for sz in (-1, 1):
            for a, b in ((-L, -L + .09), (-.045, .045), (L - .09, L)): c, d = sorted((sz * P, sz * (P - .025))); caixav(s, 'madeirav', a, .1, c, b, h, d, tinta=t, sub=.6)
            for a, b in ((.1, .19), (h - .09, h)): c, d = sorted((sz * P, sz * (P - .024))); caixav(s, 'madeirav', -L + .09, a, c, L - .09, b, d, tinta=t, sub=.6)
        if col: s.colcaixa('madeira', -L, 0, -P, L, h, P)
def carretel(s, x, z, giro=0, r=.75, larg=.95, cabo=(.05, .05, .055)):
    with s.em(x, r, z, giro):
        for d in (-1, 1):
            a, b = d * larg / 2, d * (larg / 2 - .07); s.cil('madeirav', (0, 0, min(a, b)), (0, 0, max(a, b)), r, seg=22, tinta=tuple(c * .95 for c in MAD)); s.cil('galv', (0, 0, a), (0, 0, a + d * .02), .12, seg=10, tinta=(.4, .36, .32))
            for k in range(4): q = k * pi / 2 + .4; s.cil('galv', (math.cos(q) * .33, math.sin(q) * .33, a), (math.cos(q) * .33, math.sin(q) * .33, a + d * .02), .03, seg=6, tinta=(.35, .3, .27))
        n = 9
        for i in range(n): c = -larg / 2 + .07 + (larg - .14) * (i + .5) / n; e = (larg - .14) / n / 2; s.cil('cabo', (0, 0, c - e), (0, 0, c), r * .66, r * .72, seg=18, tinta=cabo, tampas=(False, False)); s.cil('cabo', (0, 0, c), (0, 0, c + e), r * .72, r * .66, seg=18, tinta=cabo, tampas=(False, False))
        s.colcaixa('madeira', -r * .8, -r, -larg / 2, r * .8, r * .95, larg / 2); s.colcaixa('madeira', -r, -r * .75, -larg / 2, r, r * .6, larg / 2)
def cacamba(s, x, z, giro=0, cor=(.14, .34, .38), cheia=True):
    """cacamba de entulho"""
    with s.em(x, 0, z, giro):
        L, l2, H, P = 1.6, 1.15, 1.35, .8; A = [(-l2, .12), (l2, .12), (L, .75), (L, H), (-L, H), (-L, .75)]
        for sz in (-1, 1): pts = [(a, b, sz * P) for a, b in A]; s.face('aco', pts if sz > 0 else pts[::-1], cor); pts = [(a * .97, b, sz * (P - .05)) for a, b in A]; s.face('aco', pts[::-1] if sz > 0 else pts, tuple(c * .6 for c in cor))
        for i, ((a, b), (c, d)) in enumerate(zip(A, A[1:] + A[:1])):
            if i == 3: continue
            s.face('aco', [(a, b, P), (a, b, -P), (c, d, -P), (c, d, P)], cor)
            if i in (2, 4): s.face('aco', [(c * .97, d, P), (c * .97, d, -P), (a * .97, b, -P), (a * .97, b, P)], tuple(q * .6 for q in cor))
        for sz in (-1, 1):
            for q in (-1.0, -.35, .35, 1.0): s.barra('aco', (q, .16, sz * (P + .03)), (q, H - .05, sz * (P + .03)), .07, .07, tinta=cor, passo=.6)
            s.barra('aco', (-L - .03, H, sz * P), (L + .03, H, sz * P), .09, .09, tinta=cor, passo=.8); s.cil('aco', (-L + .1, .9, sz * P), (-L + .1, .9, sz * (P + .16)), .05, seg=8, tinta=cor); s.cil('aco', (L - .1, .9, sz * P), (L - .1, .9, sz * (P + .16)), .05, seg=8, tinta=cor)
        for sx in (-1, 1): s.barra('aco', (sx * L, H, -P), (sx * L, H, P), .09, .09, tinta=cor, passo=.8)
        if cheia: # entulho
            n = 6; r2 = random.Random(int(x * 7)); h = [[H - .25 + r2.uniform(-.12, .16) + (.18 if 0 < i < n and 0 < j < n else 0) for j in range(n + 1)] for i in range(n + 1)]; f = lambda i, j: (-L * .96 + 2 * L * .96 * i / n, h[i][j], -P + .05 + (2 * P - .1) * j / n)
            for i in range(n):
                for j in range(n): c = r2.uniform(.28, .5); s.face('cabo', [f(i, j), f(i, j + 1), f(i + 1, j + 1)], (c, c * .95, c * .88)); s.face('cabo', [f(i, j), f(i + 1, j + 1), f(i + 1, j)], (c * .9, c * .86, c * .8))
        s.colcaixa('metal', -L, .1, -P, L, H, P)
def lona(s, x, z, giro, l, h, p, cor=(.12, .24, .40), amarra=True):
    """carga coberta com lona azul amarrada"""
    n, m = 14, 12; r2 = random.Random(int(x * 13 + z)); 
    def alt(u, v): # superelipse arredondada
        d = max(abs(u), abs(v)); return h * (1 - max(0, (d - .82) / .18) ** 1.6 * .35) + .03 * math.sin(u * 9 + v * 4) + .025 * math.sin(v * 13)
    P = np.zeros((n + 1, m + 1, 3)); 
    for i in range(n + 1):
        for j in range(m + 1):
            u, v = 2 * i / n - 1, 2 * j / m - 1; U, W = max(-1, min(1, u * 1.35)), max(-1, min(1, v * 1.35)); q = max(abs(u), abs(v)) * 1.35
            y = alt(U, W) if q <= 1 else alt(U, W) * (1 - (q - 1) / .35) + .02; dob = .07 * math.sin((U * l if abs(v) >= abs(u) else W * p) * 7.0) * max(0, q - 1) / .35; e = 1 + (.10 * max(0, q - 1) / .35); P[i, j] = (U * l / 2 * e + (dob if abs(u) > abs(v) else 0), max(.015, y), W * p / 2 * e + (dob if abs(v) >= abs(u) else 0))
    N = np.zeros_like(P); gu = np.gradient(P, axis=0); gv = np.gradient(P, axis=1); N = np.cross(gv, gu); N /= np.linalg.norm(N, axis=-1, keepdims=True).clip(1e-6)
    with s.em(x, 0, z, giro):
        for i in range(n):
            for j in range(m):
                k = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; s.face('lona', [P[a] for a in k], cor, ns=[N[a] for a in k], uv=[(P[a][0] + P[a][1] * .3, P[a][2] + P[a][1] * .7) for a in k])
        if amarra:
            for q in (-l * .27, l * .27): s.tubo('cabo', [(q, .03, -p / 2 * 1.1), (q, h * .72, -p / 2 * 1.0), (q, h * 1.02, -p * .38), (q, h * 1.02, p * .38), (q, h * .72, p / 2 * 1.0), (q, .03, p / 2 * 1.1)], .014, 5, tinta=(.75, .7, .55))
        s.colcaixa('tecido', -l / 2, 0, -p / 2, l / 2, h, p / 2)
def tambores(s, x, z, giro=0, n=2, y=0, cores=None, deitado=False):
    cores = cores or [(.16, .32, .50), (.85, .62, .12), (.20, .38, .36), (.78, .78, .74), (.50, .13, .10)]; pos = [(-.36, 0), (.33, .03), (-.02, .62), (.68, .60), (-.70, .58)][:n]
    with s.em(x, y, z, giro):
        for i, (a, b) in enumerate(pos): s.prop('tambor', a, 0, b, R.uniform(0, 6), tinta=cores[R.randrange(len(cores))]); s.colcil('metal', a, 0, b, .32, .93, 8)
        if deitado: s.prop('tambor', 1.35, .32, .2, R.uniform(0, 3), tinta=cores[0], R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])); s.colcaixa('metal', 1.05, 0, -.75, 1.65, .62, .3)
def barreira(s, x, z, giro, n=1, tipo=1):
    with s.em(x, 0, z, giro):
        d, h, p = (1.57, 1.1, .44) if tipo == 1 else (1.54, .83, .6)
        for i in range(n): a = (i - (n - 1) / 2) * (d + .03); s.prop(f'barreira{tipo}', a, 0, R.uniform(-.03, .03), R.choice((0, pi)) + R.uniform(-.03, .03)); 
        s.colcaixa('concreto', -n * d / 2, 0, -p / 2, n * d / 2, h, p / 2)
def fardo_canos(s, x, z, giro, comp=5, n=4, r=.14, cor=(.45, .47, .46), y=0):
    """feixe de tubos sobre calcos"""
    with s.em(x, y, z, giro):
        for d in (-comp * .32, comp * .32): caixav(s, 'madeirav', d - .06, 0, -n * r - .12, d + .06, .1, n * r + .12, tinta=MAD)
        k = 0
        for lin in range(3):
            for i in range(n - lin): c = (i - (n - lin - 1) / 2) * 2 * r; yy = .1 + r + lin * r * 1.74; e = R.uniform(-.1, .1); t = tuple(q * R.uniform(.8, 1.1) for q in cor); s.cil('galv', (-comp / 2 + e, yy, c), (comp / 2 + e, yy, c), r, seg=10, tinta=t, tampas=(False, False), anel=3); [s.cil('cabo', (sx * comp / 2 + e, yy, c), (sx * comp / 2 + e + sx * .002, yy, c), r * .98, seg=10, tinta=(.03, .03, .03)) for sx in (-1, 1)]
        s.colcaixa('metal', -comp / 2, 0, -n * r, comp / 2, .1 + 2 * r + 2 * r * 1.74, n * r)
def tanque(s, x, z, r=1.3, h=3.6, cor=(.82, .83, .80), faixa=(.10, .30, .36)):
    with s.em(x, 0, z):
        s.caixa('concreto', -r - .25, 0, -r - .25, r + .25, .22, r + .25, bis=.03, col='concreto', dens=14); s.cil('aco', (0, .22, 0), (0, .9, 0), r, seg=26, tinta=faixa, tampas=(False, False), anel=2, uvc=8); s.cil('aco', (0, .9, 0), (0, h, 0), r, seg=26, tinta=cor, tampas=(False, False), anel=5, uvc=8); s.cil('aco', (0, h, 0), (0, h + .35, 0), r, .15, seg=26, tinta=cor)
        for y in (.9, 1.95, h): s.cil('aco', (0, y - .03, 0), (0, y + .03, 0), r + .03, seg=26, tinta=cor, tampas=(True, True))
        s.colcil('metal', 0, .2, 0, r, h, 12); escada_m(s, r + .05, 0, 0, h, 'x')
        for a in np.linspace(0, 2 * pi, 9)[:-1]: q = (math.cos(a) * (r - .1), h + .1, math.sin(a) * (r - .1)); s.cil('aco', q, (q[0], h + 1.05, q[2]), .02, seg=5, tinta=(.90, .64, .10))
        for y in (h + .55, h + 1.05): s.tubo('aco', [(math.cos(a) * (r - .1), y, math.sin(a) * (r - .1)) for a in np.linspace(0, 2 * pi, 17)], .018, 5, tinta=(.90, .64, .10))
def escada_m(s, x, z, y0, y1, eixo='x', cor=(.90, .64, .10)):
    """escada de marinheiro encostada (so enfeite)"""
    f = (lambda a, y, b: (x + b, y, z + a)) if eixo == 'x' else (lambda a, y, b: (x + a, y, z + b))
    for a in (-.2, .2): s.cil('aco', f(a, y0 + .3, .12), f(a, y1 + .4, .12), .02, seg=6, tinta=cor, anel=4)
    for y in np.arange(y0 + .45, y1 + .3, .3): s.cil('aco', f(-.2, y, .12), f(.2, y, .12), .012, seg=5, tinta=cor, tampas=(False, False))
def cano(s, pts, r=.05, cor=(.5, .52, .52), abr=1.6, mat='galv', seg=8):
    s.tubo(mat, pts, r, seg, tinta=cor, juntas=True)
def catenaria(s, a, b, queda=.6, r=.018, n=8, cor=(.03, .03, .035)):
    a, b = np.asarray(a, float), np.asarray(b, float); P = [a + (b - a) * t + [0, -4 * queda * t * (1 - t), 0] for t in np.linspace(0, 1, n + 1)]; s.tubo('cabo', P, r, 4, tinta=cor)
def poste(s, x, z, h=8.5, giro=0, luz=True, col=True):
    with s.em(x, 0, z, giro):
        s.cil('concretov', (0, 0, 0), (0, h, 0), .17, .1, seg=10, anel=8, tinta=(.75, .74, .71)); s.barra('madeirav', (-.75, h - .45, 0), (.75, h - .45, 0), .1, .09, tinta=(.5, .44, .38))
        for q in (-.65, -.25, .25, .65): s.cil('cabo', (q, h - .4, 0), (q, h - .24, 0), .035, .02, seg=6, tinta=(.4, .24, .16))
        if luz: s.tubo('galv', [(0, h - 1.4, 0), (.3, h - 1.0, 0), (1.2, h - .85, 0)], .03, 6, tinta=(.6, .62, .62)); caixav(s, 'galv', 1.1, h - .92, -.09, 1.6, h - .8, .09, tinta=(.55, .57, .57)); caixav(s, 'luz', 1.15, h - .93, -.07, 1.55, h - .92, .07, faces='y', tinta=(.5, .5, .48))
        if col: s.colcil('concreto', 0, 0, 0, .17, h, 8)
def janela(s, eixo, c, a0, a1, y0, y1, nx=4, ny=2, cor=(.30, .33, .34), lado=1, quebra=0, semvidro=False):
    """caixilho de ferro com vidro sujo no vao; eixo como em Cena.parede"""
    P = (lambda a, y, t=0: (a, y, c + t)) if eixo == 'x' else (lambda a, y, t=0: (c + t, y, a))
    for i in range(nx + 1): a = a0 + (a1 - a0) * i / nx; e = .05 if i in (0, nx) else .028; s.barra('aco', P(a, y0), P(a, y1), e, .05, tinta=cor, tampas=False)
    for j in range(ny + 1): y = y0 + (y1 - y0) * j / ny; e = .05 if j in (0, ny) else .028; s.barra('aco', P(a0, y), P(a1, y), e, .05, tinta=cor, tampas=False, passo=1.2)
    if semvidro: return
    for i in range(nx):
        for j in range(ny):
            if R.random() < quebra: continue
            a, b, p, q = a0 + (a1 - a0) * i / nx, a0 + (a1 - a0) * (i + 1) / nx, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny; g = R.uniform(.7, 1.1)
            for sg in (-1, 1):
                pts = [P(a, p, .004 * sg), P(b, p, .004 * sg), P(b, q, .004 * sg), P(a, q, .004 * sg)]; n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])); fora = np.subtract(P(0, 0, sg), P(0, 0, 0)); s.face('vidro', pts if n @ fora > 0 else pts[::-1], (g, g, g))
def porta_aberta(s, eixo, c, dob, sent, larg, lado, cor=(.10, .30, .36), h=2.1, ang=1.45):
    """folha de porta de aco aberta: gira em torno de 'dob' (posicao na parede), abrindo para 'lado'"""
    ca, sa = math.cos(ang), math.sin(ang); P = (lambda u, y, w: (dob + sent * (u * ca) + 0 * w, y, c + lado * (u * sa) + w)) if eixo == 'x' else (lambda u, y, w: (c + lado * (u * sa) + w, y, dob + sent * (u * ca)))
    A = [P(0, .02, 0), P(larg, .02, 0), P(larg, h, 0), P(0, h, 0)]; n = norm(np.cross(np.subtract(A[1], A[0]), np.subtract(A[3], A[0]))); B = [np.add(q, n * .045) for q in A]; k = 3
    for i in range(k): # subdivide na altura
        f = lambda Q, t: np.add(Q[0], np.subtract(Q[3], Q[0]) * t), lambda Q, t: np.add(Q[1], np.subtract(Q[2], Q[1]) * t); a, b = i / k, (i + 1) / k; s.face('aco', [f[0](B, a), f[1](B, a), f[1](B, b), f[0](B, b)], cor); s.face('aco', [f[0](A, a), f[0](A, b), f[1](A, b), f[1](A, a)], cor)
    s.face('aco', [A[1], B[1], B[2], A[2]][::-1], cor); s.face('aco', [A[3], A[2], B[2], B[3]][::-1], cor); m = np.add(P(larg - .09, 1.02, 0), n * .09); s.cil('galv', m - n * .13, m, .012, seg=5); s.cil('galv', m, np.add(m, np.subtract(P(larg - .2, 1.02, 0), P(larg - .09, 1.02, 0))), .012, seg=5)
    lo = np.minimum.reduce([*A, *B]); hi = np.maximum.reduce([*A, *B]); s.colmalha('metal', [A[0], B[0], A[3], B[3], A[1], B[1], A[2], B[2]], [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
def extintor(s, x, y, z, n=(0, 0, 1)):
    n = np.asarray(n, float); c = np.array([x, y, z]) + n * .1; s.cil('aco', c, c + [0, .42, 0], .075, seg=12, tinta=(.62, .07, .05), anel=2); s.esfera('aco', c + [0, .42, 0], .075, 10, 3, (.62, .07, .05), ate=.5); s.cil('cabo', c + [0, .48, 0], c + [0, .55, 0], .02, seg=6, tinta=(.05, .05, .05)); s.barra('cabo', c + [0, .55, 0] - n * .02, c + [0, .57, 0] + n * .08, .02, tinta=(.05, .05, .05)); s.tubo('cabo', [c + [0, .5, 0], c + [.09, .45, 0], c + [.1, .2, 0]], .012, 5, tinta=(.05, .05, .05))
def tubo_luz(s, p, eixo='x', comp=1.25, forca=1.0, corpo=True):
    x, y, z = p; dx, dz = (comp / 2, .06) if eixo == 'x' else (.06, comp / 2); 
    if corpo: caixav(s, 'galv', x - dx - .03, y + .03, z - dz - .03, x + dx + .03, y + .09, z + dz + .03, tinta=(.75, .76, .75))
    a, b = ((x - dx, y, z), (x + dx, y, z)) if eixo == 'x' else ((x, y, z - dz), (x, y, z + dz)); s.cil('luz', a, b, .024, seg=6, tinta=(forca,) * 3)
def plaquinha(s, nome, p, n, larg, alt, pe=None):
    """placa de chapa (caixa fina) com decalque na frente"""
    n = norm(n); u = norm(np.cross([0, 1, 0], n)); p = np.asarray(p, float); q = p - n * .006; A = [q - u * larg / 2 - [0, alt / 2, 0], q + u * larg / 2 - [0, alt / 2, 0], q + u * larg / 2 + [0, alt / 2, 0], q - u * larg / 2 + [0, alt / 2, 0]]; B = [a - n * .02 for a in A]
    for i in range(4): j = (i + 1) % 4; s.face('galv', [B[i], B[j], A[j], A[i]], (.5, .5, .5))
    s.face('galv', B[::-1], (.5, .5, .5)); s.obj += 1; s.face('chapa', A, (.8, .8, .78), dens=26); s.dec(nome, p - n * .006, n, larg, alt)
    if pe: s.cil('galv', p - n * .04 - [0, p[1], 0], p - n * .04 + [0, alt / 2, 0], .025, seg=6, anel=2)

# ---------------------------------------------------------------- pecas de cobertura do layout
def gerador_g(s, x, z, giro=0, cor=(.90, .64, .10)):
    """grupo gerador silenciado sobre patins"""
    with s.em(x, 0, z, giro):
        for d in (-.42, .42): s.barra('aco', (-1.15, .09, d), (1.15, .09, d), .18, .1, .012, 'I', tinta=(.24, .26, .28), passo=.8)
        s.caixa('chapa', -1.1, .18, -.52, 1.1, 1.32, .52, bis=.035, tinta=cor, w=.05, wq=.8, dens=34); s.colcaixa('metal', -1.12, 0, -.54, 1.12, 1.35, .54)
        for sz in (-1, 1): # venezianas e portas
            for i in range(9): s.barra('aco', (-.95, .42 + i * .075, sz * .53), (-.35, .42 + i * .075, sz * .53), .05, .014, up=(0, 1, sz * .8), tinta=(.18, .19, .20))
            for a in (-.25, .4, 1.02): caixav(s, 'cabo', a - .004, .28, sz * .52 - .004, a + .004, 1.24, sz * .52 + .004, tinta=(.05, .05, .05), faces='xXzZ')
            for a in (.3, .95): caixav(s, 'cabo', a - .03, .72, sz * .53 - .015, a + .03, .86, sz * .53 + .015, tinta=(.06, .06, .06))
        s.cil('galv', (-.8, 1.32, .1), (-.8, 1.62, .1), .05, seg=8, tinta=(.4, .33, .28)); s.cil('galv', (-.8, 1.62, .1), (-.72, 1.7, .1), .05, seg=8, tinta=(.4, .33, .28)); s.tubo('cabo', [(1.1, .5, .2), (1.35, .1, .3), (1.9, .02, .9), (3.0, .02, 1.1), (4.2, .02, .4)], .022, 5, tinta=(.03, .03, .03))
        s.dec('p_tensao', (.68, .98, .52), (0, 0, 1), .34, .17); s.dec('ferrugem3', (.3, .3, .52), (0, 0, 1), 1.0, .22); s.dec('ferrugem3', (-.2, .3, -.52), (0, 0, -1), 1.2, .22)
def armario(s, x, z, giro=0):
    """quadro geral de forca (3 portas)"""
    with s.em(x, 0, z, giro):
        s.caixa('concreto', -1.22, 0, -.44, 1.22, .1, .44, bis=.015, dens=20); s.caixa('chapa', -1.18, .1, -.4, 1.18, 1.95, .4, bis=.015, tinta=(.60, .63, .62), w=.03, wq=.7, dens=30); s.colcaixa('metal', -1.2, 0, -.42, 1.2, 1.95, .42)
        for sz in (-1, 1):
            for i in range(4): a = -1.18 + i * 2.36 / 3; caixav(s, 'cabo', a - .004, .16, sz * .4 - .003, a + .004, 1.9, sz * .4 + .003, tinta=(.04, .04, .04), faces='xXzZ')
            for i in range(3):
                c = -1.18 + (i + .5) * 2.36 / 3; caixav(s, 'cabo', c + .27, 1.0, sz * .4 - .02, c + .30, 1.16, sz * .4 + .02, tinta=(.07, .07, .07)); s.dec('p_tensao' if i != 1 else 'p_painel', (c, 1.55, sz * .4), (0, 0, sz), .36, .18)
                for k in range(6): s.barra('aco', (c - .25, .3 + k * .05, sz * .405), (c + .25, .3 + k * .05, sz * .405), .03, .01, up=(0, 1, sz * .8), tinta=(.3, .32, .32), tampas=False)
            s.dec('rodape1', (0, .22, sz * .4), (0, 0, sz), 2.3, .25)
        for a in (-.8, -.5, .4, .7): s.cil('galv', (a, 1.95, 0), (a, 3.42, 0), .035, seg=7, tinta=(.62, .64, .64), anel=2)
def bancada(s, x, z, giro=0):
    with s.em(x, 0, z, giro):
        s.caixa('madeira', -1.2, .84, -.4, 1.2, .92, .4, bis=.008, tinta=(.55, .45, .36), dens=30); s.colcaixa('madeira', -1.2, 0, -.4, 1.2, .92, .4)
        for a in (-1.1, 1.1):
            for b in (-.33, .33): s.barra('aco', (a, 0, b), (a, .84, b), .06, tinta=(.10, .30, .36), passo=.45)
            s.barra('aco', (a, .2, -.33), (a, .2, .33), .05, tinta=(.10, .30, .36))
        caixav(s, 'madeirav', -1.1, .2, -.33, 1.1, .23, .33, tinta=(.5, .42, .34), sub=.6); s.prop('furadeira', -.85, .92, 0, 0); s.prop('gaveteiro', .55, .77, -.08, 0); s.prop('galao', -.4, .23, .05, .3); s.prop('papelao', .5, .23, 0, .2, .8); s.prop('galao', -.1, .23, -.05, 1.3)
        caixav(s, 'madeirav', -1.2, 1.35, -.42, 1.2, 2.1, -.39, tinta=(.45, .36, .28), sub=.4)
        for i in range(9): a = -1.05 + i * .26; h = .18 + (i * 7 % 5) * .05; s.barra('galv', (a, 1.98, -.375), (a, 1.98 - h, -.375), .022, .01, tinta=(.35, .36, .37)); caixav(s, 'cabo', a - .02, 1.98 - h - .1, -.385, a + .02, 1.98 - h, -.36, tinta=[(.6, .1, .06), (.05, .05, .06), (.75, .5, .06)][i % 3])
def estante(s, x, z, giro=0):
    with s.em(x, 0, z, giro):
        for a in (-.5, .5): s.prop('estante_m', a, 0, 0, 0)
        s.colcaixa('metal', -1, 0, -.3, 1, 2, .3)
        for a, h, n in ((-.7, .62, 'papelao'), (-.25, .62, 'engradado'), (.35, .62, 'caixa_pl'), (.7, 1.2, 'papelao'), (-.6, 1.2, 'galao'), (-.2, 1.2, 'galao'), (.25, 1.98, 'papelao')): s.prop(n, a, h, 0, R.uniform(-.15, .15), .72)
def boia(s, x, z, giro=0):
    with s.em(x, 0, z, giro):
        for d in (-.5, .5): s.caixa('madeira', -.9, 0, d - .1, .9, .2, d + .1, bis=.01, tinta=(.5, .42, .34), dens=18)
        s.prop('boia', 0, .15, 0, 0, 1.3); s.colcil('metal', 0, 0, 0, .8, 1.3, 8); s.colcil('metal', 0, 1.3, 0, .35, 2.2, 6)
def ar_cond(s, x, y, z, giro=0, esc=1):
    """condensadora de ar-condicionado na parede (costas em z = 0 local, frente +z)"""
    with s.em(x, y, z, giro):
        c = (.80, .80, .76); W, H, D = .42 * esc, .60 * esc, .34 * esc; caixav(s, 'aco', -W, 0, .06, W, H, .06 + D, tinta=c, sub=.4); caixav(s, 'aco', -W - .01, H, .05, W + .01, H + .02, .07 + D, tinta=c); f = .065 + D; o = (-.10 * esc, H * .5, f); r = .235 * esc
        s.cil('cabo', (o[0], o[1], f - .003), (o[0], o[1], f), r, seg=20, tinta=(.045, .045, .05)); s.cil('galv', (o[0], o[1], f), (o[0], o[1], f + .02), .05 * esc, seg=10, tinta=(.35, .36, .36))
        for q in (.35, .65, .98): s.tubo('galv', [(o[0] + math.cos(a) * r * q, o[1] + math.sin(a) * r * q, f + .012) for a in np.linspace(0, 2 * pi, 15)], .005, 3, tinta=(.62, .63, .62))
        for k in range(8): a = k * pi / 4; s.barra('galv', (o[0], o[1], f + .012), (o[0] + math.cos(a) * r, o[1] + math.sin(a) * r, f + .012), .006, tinta=(.6, .6, .6), tampas=False)
        for k in range(3): a = k * 2 * pi / 3 + x; p = [(o[0] + math.cos(a + d) * r * q, o[1] + math.sin(a + d) * r * q, f + .003 + e) for d, q, e in ((-.1, .15, 0), (.35, .9, .004), (.85, .85, 0), (.35, .15, .004))]; s.face('cabo', p, (.17, .17, .18))
        for d in (-W * .75, W * .75): s.barra('aco', (d, -.02, 0), (d, -.02, .1 + D), .035, tinta=(.3, .31, .32)); s.barra('aco', (d, -.28, 0), (d, -.03, .05 + D), .025, tinta=(.3, .31, .32))
        s.tubo('cabo', [(W, H * .3, .15), (W + .09, H * .25, .1), (W + .1, -.3, .04), (W + .1, -1.1, .04)], .018, 5, tinta=(.75, .74, .70)); s.dec('ferrugem1', (-W * .75, -.55, .0), (0, 0, 1), .12, .5) if 0 else None
def ar_cond(s, x, y, z, giro=0, esc=1):
    """condensadora de ar-condicionado na parede (costas em z = 0 local, frente +z)"""
    with s.em(x, y, z, giro):
        c = (.80, .80, .76); W, H, D = .42 * esc, .60 * esc, .34 * esc; caixav(s, 'aco', -W, 0, .06, W, H, .06 + D, tinta=c, sub=.4); caixav(s, 'aco', -W - .01, H, .05, W + .01, H + .02, .07 + D, tinta=c); f = .065 + D; o = (-.10 * esc, H * .5, f); r = .235 * esc
        s.cil('cabo', (o[0], o[1], f - .003), (o[0], o[1], f), r, seg=20, tinta=(.045, .045, .05)); s.cil('galv', (o[0], o[1], f), (o[0], o[1], f + .02), .05 * esc, seg=10, tinta=(.35, .36, .36))
        for q in (.35, .65, .98): s.tubo('galv', [(o[0] + math.cos(a) * r * q, o[1] + math.sin(a) * r * q, f + .012) for a in np.linspace(0, 2 * pi, 13)], .005, 3, tinta=(.62, .63, .62), juntas=None)
        for k in range(8): a = k * pi / 4; s.barra('galv', (o[0], o[1], f + .012), (o[0] + math.cos(a) * r, o[1] + math.sin(a) * r, f + .012), .006, tinta=(.6, .6, .6), tampas=False)
        for d in (-W * .75, W * .75): s.barra('aco', (d, -.02, 0), (d, -.02, .1 + D), .035, tinta=(.3, .31, .32)); s.barra('aco', (d, -.28, 0), (d, -.03, .05 + D), .025, tinta=(.3, .31, .32))
        s.tubo('cabo', [(W, H * .3, .15), (W + .09, H * .25, .1), (W + .1, -.3, .04), (W + .1, -1.1, .04)], .018, 5, tinta=(.75, .74, .70))
def sacaria(s, x, z, giro=0, cam=4):
    """palete com sacos de cimento"""
    palete(s, x, 0, z, giro)
    with s.em(x, .135, z, giro):
        for k in range(cam):
            for i in range(3): s.prop('cimento', (-.33 + .33 * i if k % 2 else (-.24 if i < 2 else .27)) + R.uniform(-.02, .02), k * .15, (0 if k % 2 else (-.24 + .48 * (i % 2) if i < 2 else 0)) + R.uniform(-.03, .03), (0 if k % 2 or i == 2 else pi / 2) + R.uniform(-.06, .06), (.72, .95, .82) if 0 else .86)
        s.colcaixa('tecido', -.52, -.135, -.6, .52, cam * .15 + .02, .6)
def peca(s, nome, x, z, g=0):
    if nome == 'barreira': barreira(s, x, z, g, 1 + (R.random() < .0), 1 if int(abs(x) * 3 + abs(z)) % 3 else 2)
    elif nome == 'caixote':
        l = R.choice((1.2, 1.3, 1.4)); caixote(s, x, z, g, l=l, h=1.1, p=1.1)
        if R.random() < .45: s.prop(R.choice(('papelao', 'galao', 'caixa_pl')), x + R.uniform(-.25, .25), 1.1, z + R.uniform(-.2, .2), R.uniform(0, 6))
    elif nome == 'tambores': tambores(s, x, z, g, R.choice((3, 4, 5)))
    elif nome == 'cacamba': cacamba(s, x, z, g, cor=[(.12, .32, .36), (.62, .44, .08)][int(x) % 2])
    else: globals()[nome](s, x, z, g)
