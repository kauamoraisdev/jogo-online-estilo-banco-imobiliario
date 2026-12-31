"""Biblioteca de geometria do Terminal Bruma (so numpy, sem Blender). Coordenadas do JOGO: metros, Y para cima.
Cada face cai num balde (material, regiao). Classes de material:
  LM  = usa lightmap (UV2): paredes, pisos, conteineres.   VL = luz assada por vertice: trilhos, trelicas, canos, objetos.   DEC = decalque sobre LM.
Atributos: pos, normal, uv (METROS / 1, ou 0..1 nos atlas), uv2, tinta RGBA (cor + desgaste)."""
import math, random, struct, json
from contextlib import contextmanager
import numpy as np

class Balde:
    __slots__ = ('p', 'n', 'uv', 'uv2', 't', 'l', 'f', 'nv')
    def __init__(s): s.p = []; s.n = []; s.uv = []; s.uv2 = []; s.t = []; s.l = []; s.f = []; s.nv = 0
    def poe(s, p, n, uv, t, f, uv2=None):
        k = len(p); s.p.append(np.asarray(p, float)); s.n.append(np.asarray(n, float)); s.uv.append(np.asarray(uv, float)); s.t.append(np.asarray(t, float)); s.uv2.append(np.zeros((k, 2)) if uv2 is None else np.asarray(uv2, float))
        s.f.append(np.asarray(f, int) + s.nv); s.nv += k; return s.nv - k
    def junta(s):
        for a in ('p', 'n', 'uv', 'uv2', 't', 'f'):
            l = getattr(s, a); setattr(s, a, [np.concatenate(l)] if l else [])
        return s

class Ilha:
    __slots__ = ('o', 'u', 'v', 'n', 'a', 'b', 'dens', 'ref', 'mapa', 'px', 'fixa')
    def __init__(s, o, u, v, n, dens): s.o = o; s.u = u; s.v = v; s.n = n; s.a = np.array([1e9, 1e9]); s.b = -s.a; s.dens = dens; s.ref = []; s.mapa = 0; s.px = (0, 0); s.fixa = None
    def proj(s, p): d = np.asarray(p, float) - s.o; return np.stack([d @ s.u, d @ s.v], -1)

def norm(v): v = np.asarray(v, float); l = np.linalg.norm(v); return v / l if l > 1e-12 else v
BR = (1, 1, 1)
class Cena:
    def __init__(s, classe):
        s.classe = classe; s.baldes = {}; s.ilhas = {}; s.col = {}; s.M = [(np.eye(3), np.zeros(3))]; s.reg_fixa = None; s.obj = 0; s.rnd = random.Random(7); s.props = []; s.decs = []; s.regiao = lambda x, z: 'patio'; s.caixas = []
    # --- transformacao
    @contextmanager
    def em(s, x=0, y=0, z=0, giro=0, R=None):
        c, k = math.cos(giro), math.sin(giro); r = np.array([[c, 0, k], [0, 1, 0], [-k, 0, c]]) if R is None else R; R0, t0 = s.M[-1]; s.M.append((R0 @ r, R0 @ np.array([x, y, z], float) + t0)); s.obj += 1
        try: yield s
        finally: s.M.pop(); s.obj += 1
    @contextmanager
    def reg(s, nome):
        a = s.reg_fixa; s.reg_fixa = nome
        try: yield s
        finally: s.reg_fixa = a
    def mundo(s, p): R, t = s.M[-1]; return np.asarray(p, float) @ R.T + t
    def b(s, mat, p): r = s.reg_fixa or s.regiao(float(np.mean(p[:, 0])), float(np.mean(p[:, 2]))); k = (mat, r); return s.baldes.setdefault(k, Balde())
    # --- face plana (3+ pontos convexos, sentido anti-horario visto de fora)
    def face(s, mat, pts, tinta=BR, w=0, uv=None, dens=None, desl=(0, 0), giraUV=False, ilhaDe=None, ns=None, ws=None):
        L = np.asarray(pts, float); nl = norm(np.cross(L[1] - L[0], L[2] - L[0])); 
        if not np.any(nl): nl = norm(np.cross(L[2] - L[0], L[-1] - L[0]))
        P = s.mundo(L); R = s.M[-1][0]; n = R @ nl; k = len(L)
        ref = nl if ilhaDe is None else np.asarray(ilhaDe, float); ax = int(np.argmax(np.abs(ref)))
        if uv is None:
            uv = {0: np.stack([-np.sign(ref[0]) * L[:, 2], L[:, 1]], -1), 1: np.stack([L[:, 0], -L[:, 2]], -1), 2: np.stack([np.sign(ref[2]) * L[:, 0], L[:, 1]], -1)}[ax]
            if giraUV: uv = uv[:, ::-1] * [1, -1]
            uv = uv + np.asarray(desl)
        N = np.tile(n, (k, 1)) if ns is None else np.asarray(ns, float) @ R.T
        t = np.empty((k, 4)); t[:, :3] = tinta; t[:, 3] = w if ws is None else ws
        B = s.b(mat, P); i0 = B.poe(P, N, uv, t, [(0, i, i + 1) for i in range(1, k - 1)])
        if s.classe.get(mat) == 'LM':
            wn = R @ ref; d0 = round(float(P[0] @ wn), 2); ch = (s.obj, tuple(np.round(wn, 2)), d0 if ilhaDe is None else 'x')
            if ilhaDe is not None: # bisel: entra na ilha do vizinho (mesmo objeto, mesma normal)
                for q in s.ilhas:
                    if q[0] == s.obj and q[1] == ch[1]: ch = q; break
            I = s.ilhas.get(ch)
            if I is None:
                up = np.array([0, 1, 0.]) if abs(wn[1]) < .8 else norm(R @ np.array([0, 0, -1.])); u = norm(np.cross(up, wn)); v = norm(np.cross(wn, u)); I = s.ilhas[ch] = Ilha(P[0], u, v, wn, dens or 20)
            q = I.proj(P); I.a = np.minimum(I.a, q.min(0)); I.b = np.maximum(I.b, q.max(0)); I.ref.append((B, i0, k))
        return i0
    # --- caixa com ou sem bisel. faces: x X y Y z Z (minuscula = lado negativo)
    def caixa(s, mat, x0, y0, z0, x1, y1, z1, bis=0, faces='xXyYzZ', col=None, tinta=BR, w=0, wq=.8, dens=None, giraUV=False, mats={}, desl=None):
        s.obj += 1; c = [(x0, x1), (y0, y1), (z0, z1)]; d = desl if desl is not None else (s.rnd.uniform(0, 7), s.rnd.uniform(0, 7)); b = min(bis, *(abs(q - p) * .49 for p, q in c)) if bis else 0
        for f in faces:
            ax = 'xyz'.index(f.lower()); sg = 1 if f.isupper() else -1; u, v = (ax + 1) % 3, (ax + 2) % 3; val = c[ax][sg > 0]; pts = []
            for a, e in ((0, 0), (1, 0), (1, 1), (0, 1)):
                q = [0, 0, 0]; q[ax] = val; q[u] = c[u][a] + (b if a == 0 else -b); q[v] = c[v][e] + (b if e == 0 else -b); pts.append(q)
            if sg < 0: pts.reverse()
            s.face(mats.get(f, mat), pts, tinta, w, dens=dens, desl=d, giraUV=giraUV)
        if b:
            area = {a: abs(c[(a + 1) % 3][1] - c[(a + 1) % 3][0]) * abs(c[(a + 2) % 3][1] - c[(a + 2) % 3][0]) for a in range(3)}
            for ax in range(3):
                u, v = (ax + 1) % 3, (ax + 2) % 3
                for su in (-1, 1):
                    for sv in (-1, 1):
                        fu, fv = ('xyz'[u].upper() if su > 0 else 'xyz'[u]), ('xyz'[v].upper() if sv > 0 else 'xyz'[v])
                        if fu not in faces and fv not in faces: continue
                        pts = []
                        for t, (ou, ov) in ((0, (0, b)), (1, (0, b)), (1, (b, 0)), (0, (b, 0))):
                            q = [0, 0, 0]; q[ax] = c[ax][t] + (b if t == 0 else -b); q[u] = c[u][su > 0] - su * ou; q[v] = c[v][sv > 0] - sv * ov; pts.append(q)
                        if su * sv < 0: pts.reverse()
                        n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])); esperado = [0, 0, 0]; esperado[u] = su; esperado[v] = sv
                        if n @ esperado < 0: pts.reverse()
                        dono = [0, 0, 0]; m = u if (area[u] >= area[v] and fu in faces) or fv not in faces else v; dono[m] = su if m == u else sv
                        s.face(mats.get(fu if m == u else fv, mat), pts, tinta, wq, dens=dens, desl=d, giraUV=giraUV, ilhaDe=dono)
        if col: s.colcaixa(col, x0, y0, z0, x1, y1, z1)
    # --- colisao: caixa (com a transformacao atual) ou prisma livre
    def colcaixa(s, mat, x0, y0, z0, x1, y1, z1):
        v = np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], float); f = [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)]; s.colmalha(mat, v, f)
    def colmalha(s, mat, v, f): s.col.setdefault(mat, []).append((s.mundo(v), np.asarray(f, int)))
    def colcil(s, mat, x, y0, z, r, h, lados=8):
        a = [2 * math.pi * (i + .5) / lados for i in range(lados)]; v = [[x + r * math.cos(t), y0, z + r * math.sin(t)] for t in a] + [[x + r * math.cos(t), y0 + h, z + r * math.sin(t)] for t in a] + [[x, y0, z], [x, y0 + h, z]]; f = []; n = lados
        for i in range(n): j = (i + 1) % n; f += [(i, i + n, j + n), (i, j + n, j), (2 * n, i, j), (2 * n + 1, j + n, i + n)]
        s.colmalha(mat, v, f)
    def rampa(s, mat, x0, y0, z0, x1, y1, z1, larg, esp=.25):
        """laje inclinada de (x0,y0,z0) a (x1,y1,z1), so colisao"""
        d = norm([x1 - x0, 0, z1 - z0]); l = np.array([-d[2], 0, d[0]]) * larg / 2; a, b = np.array([x0, y0, z0], float), np.array([x1, y1, z1], float); e = np.array([0, esp, 0]); v = [a - l - e, a + l - e, a - l, a + l, b - l - e, b + l - e, b - l, b + l]
        s.colmalha(mat, v, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
    # --- parede reta com vaos. eixo 'x' (corre em x, z=c) ou 'z'. vaos: (a0,a1,y0,y1). matA = lado negativo do eixo normal, matB = positivo
    def parede(s, eixo, c, a0, a1, y0, y1, esp, vaos=(), matA='reboco', matB=None, matR=None, tA=BR, tB=None, tR=None, col='concreto', dens=None, topo=True, base=False, pontas=True, faixa=None):
        """faixa=(altura, matA, tA, matB, tB): material diferente ate essa altura (barrado)"""
        s.obj += 1; matB = matB or matA; matR = matR or matA; tB = tA if tB is None else tB; tR = tA if tR is None else tR; h = esp / 2
        As = sorted({a0, a1, *[v for k in vaos for v in k[:2] if a0 < v < a1]}); Ys = sorted({y0, y1, *[v for k in vaos for v in k[2:4] if y0 < v < y1], *([faixa[0]] if faixa and y0 < faixa[0] < y1 else [])})
        P = (lambda a, y, t: (a, y, c + t)) if eixo == 'x' else (lambda a, y, t: (c + t, y, a)); dA, dB = (s.rnd.uniform(0, 7), 0), (s.rnd.uniform(0, 7), 0)
        furo = lambda a, y: any(k[0] - 1e-6 < a < k[1] + 1e-6 and k[2] - 1e-6 < y < k[3] + 1e-6 for k in vaos)
        def f(mat, pts, t, d, fora): 
            n = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0])); s.face(mat, pts if n @ np.asarray(fora) > 0 else pts[::-1], t, dens=dens, desl=d)
        nB = np.array(P(0, 0, 1)) - np.array(P(0, 0, 0)); nA = -nB; al = np.array(P(1, 0, 0)) - np.array(P(0, 0, 0))
        cheio = {}
        for i in range(len(As) - 1):
            for j in range(len(Ys) - 1): cheio[i, j] = not furo((As[i] + As[i + 1]) / 2, (Ys[j] + Ys[j + 1]) / 2)
        for (i, j), ok in cheio.items():
            a, b, p, q = As[i], As[i + 1], Ys[j], Ys[j + 1]
            if not ok: continue
            bar = faixa and q <= faixa[0] + 1e-6
            f(faixa[1] if bar else matA, [P(a, p, -h), P(b, p, -h), P(b, q, -h), P(a, q, -h)], faixa[2] if bar else tA, dA, nA); f(faixa[3] if bar else matB, [P(a, p, h), P(b, p, h), P(b, q, h), P(a, q, h)], faixa[4] if bar else tB, dB, nB)
            if not cheio.get((i, j + 1), j == len(Ys) - 2 and not topo): f(matR, [P(a, q, -h), P(b, q, -h), P(b, q, h), P(a, q, h)], tR, dA, (0, 1, 0))
            if not cheio.get((i, j - 1), j == 0 and not base): f(matR, [P(a, p, -h), P(b, p, -h), P(b, p, h), P(a, p, h)], tR, dA, (0, -1, 0))
            if not cheio.get((i + 1, j), i == len(As) - 2 and not pontas): f(matR, [P(b, p, -h), P(b, p, h), P(b, q, h), P(b, q, -h)], tR, dA, al)
            if not cheio.get((i - 1, j), i == 0 and not pontas): f(matR, [P(a, p, -h), P(a, p, h), P(a, q, h), P(a, q, -h)], tR, dA, -al)
        if col: # une celulas na vertical e depois na horizontal
            usado = set(); nA_, nY = len(As) - 1, len(Ys) - 1
            for j in range(nY):
                for i in range(nA_):
                    if not cheio[i, j] or (i, j) in usado: continue
                    j2 = j
                    while j2 + 1 < nY and cheio[i, j2 + 1] and (i, j2 + 1) not in usado: j2 += 1
                    i2 = i
                    while i2 + 1 < nA_ and all(cheio[i2 + 1, k] and (i2 + 1, k) not in usado for k in range(j, j2 + 1)): i2 += 1
                    for u in range(i, i2 + 1):
                        for k in range(j, j2 + 1): usado.add((u, k))
                    A, B2 = P(As[i], Ys[j], -h), P(As[i2 + 1], Ys[j2 + 1], h); s.colcaixa(col, min(A[0], B2[0]), A[1], min(A[2], B2[2]), max(A[0], B2[0]), B2[1], max(A[2], B2[2]))
    # --- cilindro/cone entre dois pontos (normais suaves)
    def cil(s, mat, p0, p1, r0, r1=None, seg=10, tampas=(True, True), tinta=BR, w=0, uvc=None, anel=1, fase=0):
        r1 = r0 if r1 is None else r1; p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0; L = np.linalg.norm(d); d = d / L; a = norm(np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0])); b = np.cross(d, a); R = s.M[-1][0]
        P, N, U, F = [], [], [], []; per = uvc or 2 * math.pi * max(r0, r1); inc = (r0 - r1) / L
        for k in range(anel + 1):
            q = k / anel
            for i in range(seg + 1): t = 2 * math.pi * i / seg + fase; e = a * math.cos(t) + b * math.sin(t); P.append(p0 + d * L * q + e * (r0 + (r1 - r0) * q)); N.append(norm(e + d * inc)); U.append((per * i / seg, L * q))
        m = seg + 1
        for k in range(anel):
            for i in range(seg): v = k * m + i; F += [(v, v + 1, v + m + 1), (v, v + m + 1, v + m)]
        for lado, on in enumerate(tampas):
            r = (r0, r1)[lado]
            if not on or r < 1e-4: continue
            o = len(P); c = (p0, p1)[lado]; n = d if lado else -d
            for i in range(seg): t = 2 * math.pi * i / seg + fase; e = a * math.cos(t) + b * math.sin(t); P.append(c + e * r); N.append(n); U.append((r * math.cos(t), r * math.sin(t)))
            F += [(o, o + i, o + i + 1) if lado else (o, o + i + 1, o + i) for i in range(1, seg - 1)]
        P = s.mundo(P); N = np.asarray(N) @ R.T; T = np.empty((len(P), 4)); T[:, :3] = tinta; T[:, 3] = w; s.b(mat, P).poe(P, N, np.asarray(U) + s.rnd.uniform(0, 3), T, F)
    def tubo(s, mat, pts, r, seg=8, tinta=BR, juntas=False, w=0):
        for i in range(len(pts) - 1):
            s.cil(mat, pts[i], pts[i + 1], r, seg=seg, tampas=(i == 0, i == len(pts) - 2), tinta=tinta, w=w)
            if juntas is None: continue
            if i and not juntas: s.esfera(mat, pts[i], r * 1.02, max(6, seg), 3, tinta)
            if juntas and i < len(pts) - 1 and i: s.esfera(mat, pts[i], r * 1.18, max(6, seg), 4, tinta)
    def esfera(s, mat, c, r, seg=8, an=5, tinta=BR, esc=(1, 1, 1), de=0, ate=1):
        P, N, U, F = [], [], [], []
        for j in range(an + 1):
            f = math.pi * (de + (ate - de) * j / an)
            for i in range(seg + 1): t = 2 * math.pi * i / seg; n = np.array([math.sin(f) * math.cos(t), math.cos(f), math.sin(f) * math.sin(t)]); P.append(np.asarray(c) + n * r * np.asarray(esc)); N.append(norm(n / np.asarray(esc))); U.append((t * r, f * r))
        m = seg + 1
        for j in range(an):
            for i in range(seg): v = j * m + i; F += [(v, v + 1, v + m + 1), (v, v + m + 1, v + m)]
        P = s.mundo(P); T = np.ones((len(P), 4)); T[:, :3] = tinta; T[:, 3] = 0; s.b(mat, P).poe(P, np.asarray(N) @ s.M[-1][0].T, U, T, F)
    # --- barra entre dois pontos com secao poligonal (perfil no plano local), quinas vivas. up = lado "de cima" do perfil
    PERF = {'I': lambda h, b, t: [(-b / 2, -h / 2), (b / 2, -h / 2), (b / 2, -h / 2 + t), (t / 2, -h / 2 + t), (t / 2, h / 2 - t), (b / 2, h / 2 - t), (b / 2, h / 2), (-b / 2, h / 2), (-b / 2, h / 2 - t), (-t / 2, h / 2 - t), (-t / 2, -h / 2 + t), (-b / 2, -h / 2 + t)],
            'L': lambda h, b, t: [(0, 0), (b, 0), (b, t), (t, t), (t, h), (0, h)], 'Q': lambda h, b, t: [(-b / 2, -h / 2), (b / 2, -h / 2), (b / 2, h / 2), (-b / 2, h / 2)],
            'U': lambda h, b, t: [(0, -h / 2), (b, -h / 2), (b, -h / 2 + t), (t, -h / 2 + t), (t, h / 2 - t), (b, h / 2 - t), (b, h / 2), (0, h / 2)]}
    def barra(s, mat, p0, p1, h, b=None, t=.015, tipo='Q', up=(0, 1, 0), tinta=BR, w=0, passo=0, tampas=True, col=None):
        p0, p1 = np.asarray(p0, float), np.asarray(p1, float); b = b or h; d = p1 - p0; L = np.linalg.norm(d); d = d / L; up = np.asarray(up, float)
        if abs(d @ up) > .98: up = np.array([0, 0, 1.]) if abs(d[2]) < .9 else np.array([1., 0, 0])
        x = norm(np.cross(up, d)); y = np.cross(d, x); S = s.PERF[tipo](h, b, t); n = len(S); k = max(1, int(round(L / passo))) if passo else 1; R = s.M[-1][0]; P, N, U, F = [], [], [], []; ac = s.rnd.uniform(0, 5)
        for i in range(n):
            a, c = S[i], S[(i + 1) % n]; e = (c[0] - a[0], c[1] - a[1]); le = math.hypot(*e); nn = x * (e[1] / le) - y * (e[0] / le); o = len(P)
            for q in range(k + 1):
                z = p0 + d * L * q / k
                for g, u in ((a, 0), (c, le)): P.append(z + x * g[0] + y * g[1]); N.append(nn); U.append((L * q / k, ac + u))
            for q in range(k): v = o + q * 2; F += [(v, v + 1, v + 3), (v, v + 3, v + 2)]
            ac += le
        if tampas and tipo == 'Q':
            for z, sg in ((p0, -1), (p1, 1)):
                o = len(P)
                for g in S: P.append(z + x * g[0] + y * g[1]); N.append(d * sg); U.append(g)
                F += [(o, o + 1, o + 2), (o, o + 2, o + 3)] if sg > 0 else [(o, o + 2, o + 1), (o, o + 3, o + 2)]
        # confere sentido
        P = np.asarray(P); N = np.asarray(N); F = np.asarray(F); q = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); m = np.einsum('ij,ij->i', q, N[F[:, 0]]) < 0; F[m] = F[m][:, ::-1]
        P = s.mundo(P); T = np.empty((len(P), 4)); T[:, :3] = tinta; T[:, 3] = w; s.b(mat, P).poe(P, N @ R.T, U, T, F)
        if col: a, c = np.minimum(p0, p1) - [b / 2, 0, b / 2], np.maximum(p0, p1) + [b / 2, 0, b / 2]; s.colcaixa(col, *a, *c)
    # --- objeto pronto (biblioteca de props) e decalque: resolvidos em mapa.py
    def prop(s, nome, x, y, z, giro=0, esc=1, col=None, tinta=BR, R=None):
        """col=(mat, lx, ly, lz) caixa de colisao centrada na base"""
        R0, t0 = s.M[-1]; c, k = math.cos(giro), math.sin(giro); r = np.array([[c, 0, k], [0, 1, 0], [-k, 0, c]]); r = r if R is None else r @ R; w = R0 @ np.array([x, y, z], float) + t0; s.props.append((nome, R0 @ r * esc, w, tinta, s.reg_fixa or s.regiao(w[0], w[2])))
        if col:
            with s.em(x, y, z, giro): s.colcaixa(col[0], -col[1] / 2, 0, -col[3] / 2, col[1] / 2, col[2], col[3] / 2)
    def dec(s, nome, p, n, larg, alt, giro=0, cor=BR, a=1, up=(0, 1, 0)):
        """decalque retangular colado numa superficie LM. p = centro, n = normal (locais)"""
        R, t = s.M[-1]; s.decs.append((nome, s.mundo([p])[0], norm(R @ np.asarray(n, float)), norm(R @ np.asarray(up, float)), larg, alt, giro, cor, a))

# ---------- ilhas de lightmap: empacota por linha do horizonte
def empacota(ilhas, tam=2048, mapas=2, margem=2, escala=1.0):
    L = [i for i in ilhas if i.b[0] > i.a[0]]; 
    def tenta(k):
        sky = [[(0, 0, tam)] for _ in range(mapas)]; pos = {}
        def med(I): d = I.dens * k; return max(2, math.ceil((I.b[0] - I.a[0]) * d)) + 2 * margem, max(2, math.ceil((I.b[1] - I.a[1]) * d)) + 2 * margem
        for I in sorted(L, key=lambda i: (i.fixa is None, -max(med(i)), -min(med(i)))):
            w, h = med(I); melhor = None
            for m in range(mapas) if I.fixa is None else [I.fixa]:
                for gira in ((0, 1) if I.fixa is None else (0,)):
                    a, b = (h, w) if gira else (w, h); S = sky[m]
                    for i in range(len(S)):
                        x = S[i][0]
                        if x + a > tam: break
                        y = 0; r = a; j = i
                        while r > 0: y = max(y, S[j][1]); r -= S[j][2] if j != i else S[j][2]; j += 1
                        if y + b > tam: continue
                        c = (m, y + b, x)
                        if melhor is None or c < melhor[0]: melhor = (c, m, x, y, gira, a, b)
            if melhor is None: return None
            _, m, x, y, gira, a, b = melhor; S = sky[m]; novo = []
            for sx, sy, sw in S:
                if sx + sw <= x or sx >= x + a: novo.append((sx, sy, sw)); continue
                if sx < x: novo.append((sx, sy, x - sx))
                if sx + sw > x + a: novo.append((x + a, sy, sx + sw - x - a))
            novo.append((x, y + b, a)); novo.sort(); j = []
            for q in novo:
                if j and j[-1][1] == q[1] and j[-1][0] + j[-1][2] == q[0]: j[-1] = (j[-1][0], q[1], j[-1][2] + q[2])
                else: j.append(q)
            sky[m] = j; pos[id(I)] = (m, x, y, gira)
        return pos
    k = escala; r = tenta(k)
    while r is None: k *= .96; r = tenta(k)
    for I in L: I.mapa, x, y, g = r[id(I)]; I.px = (x + margem, y + margem, g); I.dens *= k
    print(f'lightmap: {len(L)} ilhas, escala {k:.3f}'); return k
def uv2_de(I, P, tam):
    q = (I.proj(P) - I.a) * I.dens; x, y, g = I.px
    if g: q = q[:, ::-1]
    return (q + [x, y]) / tam

# ---------- escrita de GLB (ja quantizado; mapa_glb.mjs so comprime)
CT = {np.dtype('float32'): 5126, np.dtype('int16'): 5122, np.dtype('uint16'): 5123, np.dtype('int8'): 5120, np.dtype('uint8'): 5121, np.dtype('uint32'): 5125}
def glb(caminho, malhas):
    """malhas: [{nome, material, tr:(3), esc:float, attrs:{NOME:(array, normalizado)}, idx}]"""
    J = {'asset': {'version': '2.0', 'generator': 'mare-zero'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': [{}]}; buf = bytearray(); mats = {}
    def acc(a, nrm, alvo, mm=False):
        a = np.ascontiguousarray(a); tipo = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[a.shape[1] if a.ndim > 1 else 1]
        if a.ndim > 1 and (a.shape[1] * a.itemsize) % 4: # alinhar em 4
            pad = np.zeros((len(a), (4 - (a.shape[1] * a.itemsize) % 4) // a.itemsize), a.dtype); cheio = np.ascontiguousarray(np.concatenate([a, pad], 1))
        else: cheio = a
        while len(buf) % 4: buf.append(0)
        bv = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': cheio.nbytes, 'target': alvo}
        if alvo == 34962: bv['byteStride'] = cheio.shape[1] * cheio.itemsize
        J['bufferViews'].append(bv); buf.extend(cheio.tobytes()); A = {'bufferView': len(J['bufferViews']) - 1, 'componentType': CT[a.dtype], 'count': len(a), 'type': tipo}
        if nrm: A['normalized'] = True
        if mm: A['min'] = a.min(0).tolist(); A['max'] = a.max(0).tolist()
        J['accessors'].append(A); return len(J['accessors']) - 1
    for m in malhas:
        if m['material'] not in mats: mats[m['material']] = len(J['materials']); J['materials'].append({'name': m['material'], 'pbrMetallicRoughness': {'metallicFactor': 0}})
        at = {k: acc(a, n, 34962, k == 'POSITION') for k, (a, n) in m['attrs'].items()}; idx = m['idx']; ix = acc(idx.astype('uint16' if idx.max() < 65535 else 'uint32').ravel(), False, 34963)
        J['meshes'].append({'name': m['nome'], 'primitives': [{'attributes': at, 'indices': ix, 'material': mats[m['material']]}]}); nd = {'name': m['nome'], 'mesh': len(J['meshes']) - 1}
        if m.get('esc'): nd['scale'] = [m['esc']] * 3
        if m.get('tr') is not None: nd['translation'] = list(map(float, m['tr']))
        J['nodes'].append(nd); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    while len(buf) % 4: buf.append(0)
    J['buffers'][0]['byteLength'] = len(buf); js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    with open(caminho, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
def solda(attrs, idx):
    """junta vertices identicos"""
    M = np.concatenate([np.ascontiguousarray(a).view(np.uint8).reshape(len(a), -1) for a, _ in attrs.values()], 1); v = np.ascontiguousarray(M).view(np.dtype((np.void, M.shape[1]))).ravel(); _, i, inv = np.unique(v, return_index=True, return_inverse=True); inv = inv.ravel()
    return {k: (a[i], n) for k, (a, n) in attrs.items()}, inv[idx]
