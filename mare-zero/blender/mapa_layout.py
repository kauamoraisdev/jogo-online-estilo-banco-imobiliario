"""Terminal Bruma: o que existe no mapa e onde. So geometria e colisao (sem Blender); usado por mapa.py.
Planta (x = leste, z = sul, mar ao norte): spawn ataque a oeste (-33..-23, 3..20), spawn defesa a leste (26..33, -5..15),
PATIO A ao norte (-12..22, -24..-4.5), GALERIA no meio (-14..20, -4.5..1, piso de metal), OFICINA B ao sul (-10..20, 1..20), beco sul (20..24), estande de treino anexo (z 26..34)."""
import math, random
import numpy as np
from mapa_base import Cena, BR, norm
pi = math.pi
CLASSE = {'piso': 'LM', 'piso_of': 'LM', 'concreto': 'LM', 'reboco': 'LM', 'telha': 'LM', 'cont': 'LM', 'chapa': 'LM', 'xadrez': 'LM', 'madeira': 'LM', 'persiana': 'LM', 'areia': 'LM', 'translucida': 'LM',
          'aco': 'VL', 'galv': 'VL', 'grade': 'VL', 'cabo': 'VL', 'lona': 'VL', 'vidro': 'VL', 'props': 'VL', 'luz': 'VL', 'fundo': 'VL', 'agua': 'VL'}
# tintas (sRGB 0..1)
PET = (.10, .30, .36); GRAF = (.24, .26, .28); BRAN = (.86, .86, .82); AMA = (.90, .64, .10); GALV = (.72, .74, .75); OXI = (.42, .22, .13); VERM = (.55, .13, .09); AZUL = (.16, .30, .46); CINZ = (.55, .57, .57)
SOL = norm([.41, .40, -.80])
OBJ_A, OBJ_B = (6, 0, -13), (5, 0, 9.5)
SPAWN0 = [(-31, 9), (-29.2, 7.2), (-26.5, 11.5), (-31, 13), (-28.7, 11), (-25.5, 15), (-31, 17), (-28.2, 15.6)]
SPAWN1 = [(31.5, 9.5), (29.6, 8.2), (31.5, 5), (28.4, 11.5), (31.6, 12.6), (29.3, 1.5), (31.6, -1), (28.2, -2)]
def regiao(x, z):
    if z > 25: return 'treino'
    if abs(x) > 40 or z < -29: return 'fundo'
    if -14.2 < x < 20.2 and -4.8 < z < .8: return 'galeria'
    if -10.3 < x < 20.3 and .8 <= z < 20.3: return 'oficina'
    if x < -13.9 or (x < -10.3 and z > -4): return 'oeste'
    if x > 22.2 or (x > 20.2 and z > -4): return 'leste'
    return 'sul' if z >= 20.3 else 'patio'

def conteiner(s, x, z, giro=0, andar=0, comp=6.06, cor=PET, nome=0, col=True, porta=1):
    """porta = lado com as portas (+1 em +x local); nome = qual pintura de empresa"""
    L, H, A = comp / 2, 2.59, 1.22
    with s.em(x, andar * H, z, giro):
        q = .1 # laterais recuadas 4 cm dentro da moldura
        s.caixa('cont', -L + q, .16, -A + .04, L - q, H - .12, A - .04, faces='zZ', tinta=cor, desl=(0, 0)); s.caixa('cont', -L + .05, .16, -A + q, L - .05, H - .12, A - q, faces='xX', tinta=cor, desl=(0, 0)); s.caixa('chapa', -L + .02, .1, -A + .02, L - .02, H - .03, A - .02, faces='yY', tinta=cor, dens=8)
        for sx in (-1, 1):
            for sz in (-1, 1): s.caixa('chapa', sx * L - (.16 if sx > 0 else 0), 0, sz * A - (.16 if sz > 0 else 0), sx * L + (0 if sx > 0 else .16), H, sz * A + (0 if sz > 0 else .16), bis=.012, tinta=cor, w=.25, wq=1, dens=16)
        for sz in (-1, 1):
            for y0, y1 in ((.02, .17), (H - .13, H - .01)): s.caixa('chapa', -L + .16, y0, sz * A - (.08 if sz > 0 else .015), L - .16, y1, sz * A + (.015 if sz > 0 else .08) - .02 * sz, faces='yYzZ', tinta=cor, w=.2, dens=16)
        for sx in (-1, 1):
            for y0, y1 in ((.02, .17), (H - .13, H - .01)): s.caixa('chapa', sx * L - (.08 if sx > 0 else 0), y0, -A + .16, sx * L + (0 if sx > 0 else .08), y1, A - .16, faces='yYxX', tinta=cor, w=.2, dens=16)
        # portas: barras de trava e dobradicas
        for k in (-.95, -.32, .32, .95):
            X = porta * (L + .02); s.cil('galv', (X, .2, k), (X, H - .16, k), .022, seg=6, tinta=(.62, .63, .63), anel=2)
            for y in (.45, 1.25, 2.1): s.caixa('aco', X - .03, y, k - .05, X + .03, y + .07, k + .05, tinta=cor)
        for k in (-.63, .63): s.barra('galv', (porta * (L + .045), 1.12, k - .22), (porta * (L + .045), 1.12, k + .22), .035, .02, tinta=(.62, .63, .63))
        if col: s.colcaixa('metal', -L, 0, -A, L, H, A)
        s.conts = getattr(s, 'conts', []); s.conts.append((s.mundo([[0, 0, 0]])[0], s.M[-1][0], comp, cor, nome, porta))
def conteiner_vazado(s, x, z, giro=0, cor=AMA):
    """portas abertas dos dois lados: da para atravessar"""
    L, H, A = 3.03, 2.59, 1.22
    with s.em(x, 0, z, giro):
        for sz in (-1, 1):
            a, b = sorted((sz * (A - .05), sz * (A - .09))); s.caixa('cont', -L + .1, .16, a, L - .1, H - .12, b, faces='zZ', tinta=cor, desl=(0, 0)); s.colcaixa('metal', -L, 0, min(sz * A, sz * (A - .1)), L, H, max(sz * A, sz * (A - .1)))
            for y0, y1 in ((.0, .17), (H - .13, H - .01)): a, b = sorted((sz * A, sz * (A - .09))); s.caixa('chapa', -L + .16, y0, a, L - .16, y1, b, faces='yYzZ', tinta=cor, w=.2, dens=16)
            for sx in (-1, 1):
                a, b = sorted((sz * A, sz * (A - .15))); c, d = sorted((sx * L, sx * (L - .16))); s.caixa('chapa', c, 0, a, d, H, b, bis=.012, tinta=cor, w=.25, wq=1, dens=16)
                # folha da porta aberta, encostada por fora
                a, b = sorted((sz * (A + .04), sz * (A + .1))); c, d = sorted((sx * (L - .05), sx * (L - 1.2))); s.caixa('chapa', c, .16, a, d, H - .12, b, tinta=cor, w=.1, dens=16)
                for k in (.35, .85): s.cil('galv', (sx * (L - k), .2, sz * (A + .125)), (sx * (L - k), H - .16, sz * (A + .125)), .022, seg=6, tinta=(.62, .63, .63), anel=2)
        s.caixa('madeira', -L, .02, -A + .1, L, .12, A - .1, faces='yYxX', tinta=(.62, .52, .42), dens=20); s.colcaixa('madeira', -L, -.1, -A, L, .1, A)
        for sx in (-1, 1): a = sx * L; b = sx * (L + .55); s.colmalha('metal', [(a, -.1, -1.1), (a, -.1, 1.1), (b, -.1, -1.1), (b, -.1, 1.1), (a, .1, -1.1), (a, .1, 1.1), (b, 0, -1.1), (b, 0, 1.1)], [(4, 5, 7), (4, 7, 6), (0, 2, 3), (0, 3, 1), (0, 4, 6), (0, 6, 2), (1, 3, 7), (1, 7, 5), (2, 6, 7), (2, 7, 3), (0, 1, 5), (0, 5, 4)]); s.face('xadrez', [(a, .1, 1.1), (b, .01, 1.1), (b, .01, -1.1), (a, .1, -1.1)][::sx], tinta=CINZ, w=.4)
        s.caixa('cont', -L + .02, H - .09, -A + .02, L - .02, H - .03, A - .02, faces='yY', tinta=cor, dens=8); s.colcaixa('metal', -L, H - .1, -A, L, H, A)

def trelica(s, p0, p1, lado, mont=.09, diag=.05, passo=1.2, tinta=AMA, mat='aco', up=(0, 1, 0), lz=None):
    """torre/viga trelicada de secao retangular entre dois pontos"""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0; L = np.linalg.norm(d); d /= L; up = np.asarray(up, float)
    if abs(d @ up) > .95: up = np.array([0, 0, 1.])
    x = norm(np.cross(up, d)); y = np.cross(d, x); lz = lz or lado; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; n = max(1, round(L / passo)); C = [x * a * lado / 2 + y * b * lz / 2 for a, b in c]
    for k in C: s.barra(mat, p0 + k, p1 + k, mont, up=up, tinta=tinta, passo=1.6)
    for i in range(n + 1):
        for j in range(4):
            a = p0 + d * L * i / n
            if i % 2 == 0 or i == n: s.barra(mat, a + C[j], a + C[(j + 1) % 4], diag, tinta=tinta, tampas=False)
            if i < n: b = p0 + d * L * (i + 1) / n; s.barra(mat, a + C[j if (i + j) % 2 else (j + 1) % 4], b + C[(j + 1) % 4 if (i + j) % 2 else j], diag, tinta=tinta, tampas=False)
def guarda_corpo(s, p0, p1, tinta=AMA, col=True, rodape=True):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); L = np.linalg.norm(p1 - p0); n = max(1, round(L / 1.4))
    for i in range(n + 1): q = p0 + (p1 - p0) * i / n; s.cil('aco', q, q + [0, 1.1, 0], .024, seg=6, tinta=tinta, tampas=(False, True))
    for h, r in ((1.1, .026), (.56, .02)): s.cil('aco', p0 + [0, h, 0], p1 + [0, h, 0], r, seg=6, tinta=tinta, anel=max(1, round(L / 1.2)))
    if rodape: s.barra('aco', p0 + [0, .06, 0], p1 + [0, .06, 0], .1, .012, tinta=tinta, passo=1.4)
    if col:
        d = (p1 - p0) / L; l = np.array([-d[2], 0, d[0]]) * .035
        for h, e in ((1.07, .06), (.53, .06), (0, .12)):
            v = [p0 + l * a + [0, h + b * e, 0] for a in (-1, 1) for b in (0, 1)] + [p1 + l * a + [0, h + b * e, 0] for a in (-1, 1) for b in (0, 1)]; s.colmalha('metal', v, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
def alambrado(s, p0, p1, y0, y1, passo=3.0, tinta=GALV):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); L = np.linalg.norm(p1 - p0); n = max(1, round(L / passo)); d = (p1 - p0) / L
    for i in range(n + 1): q = p0 + d * L * i / n; s.cil('galv', q + [0, y0 - .3, 0], q + [0, y1 + .05, 0], .032, seg=6, tinta=tinta, tampas=(False, True), anel=3)
    for i in range(n):
        a, b = p0 + d * L * i / n, p0 + d * L * (i + 1) / n; ua, ub = L * i / n, L * (i + 1) / n
        for sg in (0, 1): P = [a + [0, y0, 0], b + [0, y0, 0], b + [0, y1, 0], a + [0, y1, 0]]; U = [(ua, y0), (ub, y0), (ub, y1), (ua, y1)]; s.face('grade', P if sg else P[::-1], tinta, uv=U if sg else U[::-1])
    for h in (y0 + .02, y1): s.cil('galv', p0 + [0, h, 0], p1 + [0, h, 0], .02, seg=5, tinta=tinta, tampas=(False, False), anel=n * 2)

def chao(s):
    s.obj += 1; Y = 0
    def r(mat, x0, z0, x1, z1, t=BR, d=28): s.face(mat, [(x0, Y, z1), (x1, Y, z1), (x1, Y, z0), (x0, Y, z0)], t, dens=d)
    for q in ((-33, -24, -14, 24), (-14, -24, 20, -4.5), (20, -24, 33, 24), (-14, 1, -10, 24), (-10, 20, 20, 24)): r('piso', *q)
    r('piso_of', -10, 1, 20, 20); r('xadrez', -14, -4.5, 20, 1, CINZ); s.col_chao = [('concreto', -34, -24.5, 34, -4.5), ('concreto', -34, -4.5, -14, 25), ('concreto', 20, -4.5, 34, 25), ('concreto', -14, 1, 20, 25)]
    for m, a, b, c, d in s.col_chao: s.colcaixa(m, a, -.6, b, c, 0, d)
    s.colcaixa('metal', -14, -.6, -4.5, 20, 0, 1)
    with s.reg('patio'): # cais alem da cerca
        s.obj += 1; s.face('piso', [(-40, -.02, -24), (40, -.02, -24), (40, -.02, -28.4), (-40, -.02, -28.4)], dens=7); s.face('concreto', [(-40, -.02, -28.4), (40, -.02, -28.4), (40, -3, -28.4), (-40, -3, -28.4)][::-1], dens=4)
        s.caixa('chapa', -40, -.02, -28.45, 40, .16, -28.2, bis=.03, tinta=AMA, w=.5, wq=1, dens=7)

def limites(s):
    # norte: mureta + alambrado
    s.caixa('concreto', -33, 0, -23.95, 33, .85, -23.7, bis=.03, col='concreto', dens=18); alambrado(s, (-33, 0, -23.82), (33, 0, -23.82), .85, 3.1); s.colcaixa('metal', -33, .85, -23.86, 33, 6, -23.78)
    # oeste: armazem vizinho
    s.parede('z', -33.15, -24, 24, 0, 7.2, .3, vaos=[(8.5, 13.0, 0, 4.2)], matA='reboco', matB='reboco', tB=BRAN, tA=BRAN, faixa=(1.3, 'reboco', PET, 'reboco', PET), dens=16)
    with s.reg('oeste'): s.caixa('persiana', -33.2, 0, 8.5, -33.1, 4.2, 13.0, faces='X', tinta=(.42, .52, .55), dens=16)
    s.colcaixa('metal', -33.4, 0, 8.4, -33.08, 4.3, 13.1)
    # sul: armazem do estande
    s.parede('x', 24.15, -33, 33, 0, 6.2, .3, matA='reboco', matB='concreto', tA=(.80, .80, .76), faixa=(1.3, 'reboco', GRAF, 'concreto', BR), dens=14)
    # leste: galpao de telha com base de alvenaria
    s.parede('z', 33.15, -24, 24, 0, 1.6, .3, matA='reboco', tA=PET, dens=16); s.parede('z', 33.15, -24, 24, 1.6, 6.8, .2, matA='telha', tA=(.80, .83, .84), dens=12, topo=False)

def oeste(s):
    H = 3.2; W = dict(matA='concreto', dens=18)
    s.parede('z', -23, 3, 20, 0, H, .25, vaos=[(5.5, 8.5, 0, H)], **W); s.parede('x', 3, -33, -23.1, 0, H, .25, vaos=[(-28.5, -25.5, 0, H)], **W); s.parede('x', 20.15, -33, -23.1, 0, H, .25, vaos=[(-30.5, -27.5, 0, H)], **W)
    # guarita
    with s.em(-31.4, 0, 4.9): s.parede('x', 1.2, -1.5, 1.5, 0, 2.7, .15, vaos=[(-.9, .9, 1.0, 2.1)], matA='reboco', tA=BRAN, faixa=(1.0, 'reboco', PET, 'reboco', PET)); s.parede('z', 1.42, -1.7, 1.12, 0, 2.7, .15, vaos=[(-1.2, .5, 1.0, 2.1)], matA='reboco', tA=BRAN, faixa=(1.0, 'reboco', PET, 'reboco', PET)); s.caixa('concreto', -1.7, 2.7, -1.8, 1.75, 2.85, 1.55, bis=.02, tinta=BRAN, col='concreto'); s.colcaixa('vidro', -.9, 1, 1.15, .9, 2.1, 1.25); s.colcaixa('vidro', 1.37, 1, -1.2, 1.47, 2.1, .5)
    # patio de conteineres
    C = lambda *a, **k: conteiner(s, *a, **k)
    C(-28.0, -17.5, cor=GRAF, nome=1); C(-28.0, -17.5, andar=1, cor=PET, nome=2); C(-21.8, -17.4, .02, cor=BRAN, nome=0, porta=-1)
    C(-14.0, -16.1, pi / 2, cor=PET, nome=2); C(-14.0, -16.1, pi / 2, andar=1, cor=AMA, nome=1)
    C(-27.0, -10.2, -.03, cor=OXI, nome=1, porta=-1); C(-20.3, -9.6, .05, cor=PET, nome=0); C(-20.3, -9.6, .05, andar=1, cor=GRAF, nome=2)
    C(-31.7, -4.2, pi / 2, cor=BRAN, nome=2); C(-31.7, -4.2, pi / 2, andar=1, cor=AZUL, nome=0)
    C(-17.6, 11.8, pi / 2 + .04, cor=AMA, nome=0)
    # casa de bombas (nao entra)
    with s.reg('patio'):
        s.parede('x', -8.6, -14, -9.4, 0, 3.6, .2, matA='reboco', tA=BRAN, faixa=(1.2, 'reboco', PET, 'reboco', PET), vaos=[(-12.6, -11.5, 0, 2.1)]); s.parede('z', -9.5, -8.5, -4.6, 0, 3.6, .2, matA='reboco', tA=BRAN, faixa=(1.2, 'reboco', PET, 'reboco', PET)); s.parede('z', -14, -8.7, -4.6, 0, 3.6, .2, matA='reboco', tA=BRAN, faixa=(1.2, 'reboco', PET, 'reboco', PET)); s.caixa('concreto', -14.3, 3.6, -8.95, -9.15, 3.78, -4.5, bis=.02, col='concreto'); s.caixa('chapa', -12.6, 0, -8.6, -11.5, 2.1, -8.54, faces='z', tinta=GRAF, col='metal')

def guindaste(s):
    """portico trelicado sobre trilhos: 4 torres, vigas a 7 m, casa de maquinas e lanca para o mar"""
    X, Z = (-1.0, 9.6), (-21.2, -9.0); T = AMA
    for z in Z:
        for d in (-.045, .045): s.barra('aco', (-12.5, .015, z + d * 6), (22.1, .015, z + d * 6), .03, .05, tinta=(.35, .33, .32), passo=2)
    for x in X:
        for z in Z:
            s.caixa('chapa', x - 1.15, .32, z - .42, x + 1.15, .95, z + .42, bis=.03, tinta=T, w=.2, wq=1, dens=24)
            for q in (-.78, .78): s.cil('aco', (x + q, .3, z - .2), (x + q, .3, z + .2), .3, seg=12, tinta=GRAF); s.caixa('aco', x + q - .1, .3, z - .34, x + q + .1, .55, z + .34, tinta=GRAF)
            s.colcaixa('metal', x - 1.15, 0, z - .42, x + 1.15, .95, z + .42); trelica(s, (x, .95, z), (x, 7.0, z), .8, mont=.11, diag=.055, passo=.95, tinta=T); s.colcaixa('metal', x - .45, .95, z - .45, x + .45, 7, z + .45)
    for z in Z: trelica(s, (X[0], 7.5, z), (X[1], 7.5, z), .8, mont=.1, diag=.05, passo=1.05, tinta=T)
    for x in X: trelica(s, (x, 7.5, Z[0]), (x, 7.5, Z[1]), .8, mont=.1, diag=.05, passo=1.1, tinta=T)
    for x in X: s.barra('aco', (x, 1.2, Z[0] + .4), (x, 6.9, -15.1), .12, tinta=T, passo=1.5); s.barra('aco', (x, 1.2 + 5.7, -15.1), (x, 1.2, Z[1] - .4), .12, tinta=T, passo=1.5)
    # plataforma e casa de maquinas
    s.caixa('aco', X[0] - .6, 7.95, -17.4, X[1] + .6, 8.05, -12.2, tinta=GRAF); s.caixa('chapa', 1.6, 8.05, -16.8, 7.0, 10.9, -12.8, bis=.05, tinta=BRAN, dens=10); s.caixa('chapa', 1.2, 10.9, -17.1, 7.4, 11.05, -12.5, tinta=GRAF, dens=6)
    s.caixa('chapa', 7.05, 8.9, -18.6, 8.7, 10.9, -16.7, bis=.05, tinta=T, dens=10)
    trelica(s, (4.3, 10.2, -17.0), (4.3, 24.5, -40.0), 1.5, mont=.13, diag=.06, passo=1.9, tinta=T, lz=1.3); trelica(s, (4.3, 11, -14.6), (4.3, 17.5, -13.6), 1.4, mont=.12, diag=.06, passo=1.6, tinta=T)
    for dx in (-.6, .6): s.cil('cabo', (4.3 + dx, 17.4, -13.7), (4.3 + dx, 24.4, -39.8), .03, seg=4, anel=6, tampas=(False, False)); s.cil('cabo', (4.3 + dx, 17.4, -13.7), (4.3 + dx, 8.2, -12.6), .03, seg=4, anel=3, tampas=(False, False))
    s.cil('cabo', (4.3, 24.3, -39.9), (4.3, 6.5, -39.9), .03, seg=4, anel=4)

def patio(s):
    guindaste(s); conteiner_vazado(s, 17.0, -20.3, .0)
    # painel de transmissao (objetivo A): base de concreto, armario duplo, mastro com antenas
    x, _, z = OBJ_A
    with s.em(x, 0, z):
        s.caixa('concreto', -1.3, 0, -.8, 1.3, .16, .8, bis=.03, col='concreto'); s.caixa('chapa', -.95, .16, -.38, .95, 1.75, .38, bis=.02, tinta=PET, w=.05, wq=.7, dens=36); s.colcaixa('metal', -.95, .16, -.38, .95, 1.75, .38); s.caixa('chapa', -1.0, 1.75, -.45, 1.0, 1.82, .5, bis=.01, tinta=GRAF, dens=24)
        s.colcaixa('metal', .98, .16, -.22, 1.26, 4, .06); trelica(s, (1.12, .16, -.08), (1.12, 5.6, -.08), .24, mont=.03, diag=.016, passo=.42, tinta=GALV, mat='galv'); s.cil('galv', (1.12, 5.6, -.08), (1.12, 7.4, -.08), .03, seg=6, tinta=GALV)
    # coberturas
    for x, z, g in ((-7.6, -16.6, .3), (-6.0, -11.2, pi / 2 + .1), (13.6, -14.4, pi / 2 - .15), (1.8, -7.6, .05), (19.4, -10.4, .5), (-3.2, -18.0, -.4)): s.prop('barreira', x, 0, z, g, col=('concreto', 2.0, .82, .55))
    s.prop('caixote', 11.6, 0, -7.0, .1, col=('madeira', 1.3, 1.1, 1.1)); s.prop('caixote', 12.9, 0, -7.3, 1.4, col=('madeira', 1.3, 1.1, 1.1)); s.prop('gerador_g', 12.6, 0, -18.4, 0, col=('metal', 2.2, 1.35, 1.1)); s.prop('boia', -9.6, 0, -13.0, .3, col=('metal', 1.9, 2.2, 1.9)); s.prop('boia', 18.2, 0, -14.4, 2.1, col=('metal', 1.9, 2.2, 1.9)); s.prop('carretel', 2.6, 0, -19.4, .6, col=('madeira', 1.5, 1.5, 1.0))

def galeria(s):
    Z0, Z1, X0, X1, H = -4.5, 1, -14, 20, 3.5; portas = [(-4.6, -2.4, 0, 2.35), (13.9, 16.1, 0, 2.35)]; v = list(portas); xs = []
    # norte: pilares a cada 3,4 m; entre eles mureta e grade (vazado) ou parede cheia
    x = X0 + .4
    while x < X1 - 3: xs.append(x); x += 3.32
    for a in xs:
        b = a + 2.9
        if any(a < p[1] + .2 and b > p[0] - .2 for p in portas): continue
        v.append((a, b, 1.05, 2.75))
    s.vaos_gal = v; s.parede('x', Z0, X0, X1, 0, H, .25, vaos=v, matA='reboco', tA=BRAN, tB=(.78, .80, .78), faixa=(1.05, 'reboco', PET, 'reboco', PET), dens=22)
    for a, b, y0, y1 in v[2:]: # grade de barras
        n = 12
        for i in range(1, n): q = a + (b - a) * i / n; s.cil('aco', (q, y0, Z0), (q, y1, Z0), .013, seg=5, tinta=PET, tampas=(False, False), anel=2)
        for h in (1.6, 2.2): s.barra('aco', (a, h, Z0), (b, h, Z0), .035, .012, tinta=PET, tampas=False)
        s.colcaixa('metal', a, y0, Z0 - .015, b, y1, Z0 + .015)
    for c in (X0, X1): s.parede('z', c, Z0, Z1, 0, H, .25, vaos=[(-3.4, -.4, 0, 2.6)], matA='reboco', tA=BRAN, tB=(.78, .80, .78), faixa=(1.05, 'reboco', PET, 'reboco', PET), dens=22)
    s.caixa('concreto', X0 - .35, H, Z0 - .45, X1 + .35, H + .2, Z1 - .13, bis=.03, col='concreto', dens=12)
    s.prop('armario', 3.2, 0, -1.75, 0, col=('metal', 2.4, 1.95, .85)); s.prop('caixote', -10.2, 0, .1, 0, col=('madeira', 1.3, 1.1, 1.1)); s.prop('tambores', 10.6, 0, -3.6, 0, col=('metal', 1.3, .9, .7))

def oficina(s):
    X0, X1, Z0, Z1, E = -10, 20, 1, 20, 7.0; B = 1.4; TE = (.80, .83, .84)
    pn = [(-6.7, -4.5, 0, 2.35), (8.9, 11.1, 0, 2.35)]; jan = [(a, a + 4.4, 4.5, 6.4) for a in (-9.2, -3.6, 2.0, 7.6, 13.2)]
    s.parede('x', Z0, X0, X1, 0, E, .25, vaos=pn + jan, matA='reboco', tA=(.78, .80, .78), tB=(.80, .80, .76), faixa=(B, 'reboco', PET, 'reboco', PET), dens=20)
    s.parede('x', Z1, X0, X1, 0, 3.2, .25, vaos=[(3.0, 4.8, 0, 2.3)], matA='reboco', tA=(.80, .80, .76), tB=BRAN, faixa=(B, 'reboco', PET, 'reboco', PET), dens=18); s.parede('x', Z1, X0, X1, 3.2, E, .14, matA='telha', tA=TE, dens=12, topo=False)
    for c, vs in ((X0, [(6, 11, 0, 4.4)]), (X1, [(12.2, 17, 0, 4.4)])):
        s.parede('z', c, Z0, Z1, 0, 3.2 if 0 else B, .25, vaos=vs, matA='reboco', tA=PET, dens=20); s.parede('z', c, Z0, Z1, B, E, .14, vaos=vs, matA='telha', tA=TE, dens=14, topo=False)
        a, b = vs[0][:2]; zc = (Z0 + Z1) / 2
        for q in (a, b): s.barra('aco', (c, 0, q), (c, 4.4, q), .22, .3, tinta=AMA, passo=1, up=(1, 0, 0))
        s.barra('aco', (c, 4.4, a), (c, 4.4, b), .25, .3, tinta=AMA, passo=1); s.colcaixa('metal', c - .16, 0, a - .1, c + .16, 4.4, a + .02); s.colcaixa('metal', c - .16, 0, b - .02, c + .16, 4.4, b + .1)
        s.cil('persiana', (c, 4.75, a - .1), (c, 4.75, b + .1), .3, seg=10, tinta=(.42, .52, .55))
        for sg in (-1, 1): # empena
            t = c + sg * .07; P = [(t, E, Z0), (t, E, Z1), (t, 9.2, zc)]; s.face('telha', P if sg < 0 else P[::-1], TE, dens=10)
        s.colmalha('metal', [(c - .1, E, Z0), (c - .1, E, Z1), (c - .1, 9.2, zc), (c + .1, E, Z0), (c + .1, E, Z1), (c + .1, 9.2, zc)], [(0, 1, 2), (3, 5, 4), (0, 3, 4), (0, 4, 1), (1, 4, 5), (1, 5, 2), (2, 5, 3), (2, 3, 0)])
    # telhado de duas aguas com faixas translucidas
    zc = (Z0 + Z1) / 2; fx = [(-10.5, -6), (-6, -5), (-5, 1), (1, 2), (2, 8), (8, 9), (9, 15), (15, 16), (16, 20.5)]
    for lado in (-1, 1):
        ze = Z0 - .6 if lado < 0 else Z1 + .6; ye = E - .6 * (2.2 / 9.5); s.obj += 1
        for i, (a, b) in enumerate(fx):
            P = [(a, ye, ze), (b, ye, ze), (b, 9.2, zc), (a, 9.2, zc)]; P = P if lado < 0 else P[::-1]; Pt = [(x, y + .08, z) for x, y, z in P[::-1]]; m = 'translucida' if i % 2 else 'telha'; s.face(m, P, TE, dens=9, giraUV=False); s.face(m, Pt, TE, dens=4)
        with s.em(): s.colmalha('metal', [(X0 - .5, ye, ze), (X1 + .5, ye, ze), (X1 + .5, 9.2, zc), (X0 - .5, 9.2, zc), (X0 - .5, ye + .1, ze), (X1 + .5, ye + .1, ze), (X1 + .5, 9.3, zc), (X0 - .5, 9.3, zc)], [(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6), (0, 4, 5), (0, 5, 1), (1, 5, 6), (1, 6, 2), (2, 6, 7), (2, 7, 3), (3, 7, 4), (3, 4, 0)])
    # porticos metalicos: colunas I e tesouras
    for x in (-9.7, -4, 2, 8, 14, 19.7):
        for z in (Z0 + .32, Z1 - .32): s.barra('aco', (x, 0, z), (x, E, z), .3, .2, .02, 'I', up=(0, 0, 1), tinta=PET, passo=1.0); s.colcaixa('metal', x - .11, 0, z - .16, x + .11, E, z + .16)
        a = np.array([x, 6.75, Z0 + .3]); b = np.array([x, 6.75, Z1 - .3]); n = 8; s.barra('aco', a, b, .1, .1, tinta=PET, passo=1.2)
        for i in range(n + 1):
            z = a[2] + (b[2] - a[2]) * i / n; y = 6.95 + (9.05 - 6.95) * (1 - abs(z - zc) / (zc - a[2])); s.barra('aco', (x, 6.75, z), (x, y, z), .06, tinta=PET, tampas=False)
            if i < n: z2 = a[2] + (b[2] - a[2]) * (i + 1) / n; y2 = 6.95 + 2.1 * (1 - abs(z2 - zc) / (zc - a[2])); s.barra('aco', (x, y, z), (x, y2, z2), .1, .1, tinta=PET, tampas=False); s.barra('aco', *(((x, 6.75, z), (x, y2, z2)) if i < n / 2 else ((x, y, z), (x, 6.75, z2))), .05, tinta=PET, tampas=False)
    # ponte rolante amarela
    for z in (Z0 + .75, Z1 - .75): s.barra('aco', (X0 + .2, 5.9, z), (X1 - .2, 5.9, z), .35, .18, .02, 'I', tinta=GRAF, passo=1.5)
    for x in (7.2, 8.4): s.barra('aco', (x, 6.25, Z0 + .7), (x, 6.25, Z1 - .7), .5, .24, tinta=AMA, passo=1.2)
    s.caixa('aco', 7.1, 6.5, 8.7, 8.5, 7.0, 10.0, tinta=GRAF); s.cil('cabo', (7.8, 6.4, 9.3), (7.8, 4.2, 9.3), .02, seg=4); s.caixa('aco', 7.62, 3.7, 9.12, 7.98, 4.2, 9.48, tinta=AMA); s.tubo('aco', [(7.8, 3.7, 9.3), (7.8, 3.5, 9.3), (7.9, 3.4, 9.3), (7.86, 3.25, 9.3), (7.72, 3.24, 9.3), (7.66, 3.34, 9.3)], .035, 6, tinta=GRAF)
    # mezanino
    Y, a, b, z0 = 3.2, -8.0, 14.6, 15.2
    s.caixa('xadrez', a, Y - .04, z0, b, Y, Z1 - .13, faces='Y', tinta=CINZ, dens=22); s.caixa('chapa', a, Y - .22, z0, b, Y - .04, Z1 - .13, faces='xXyz', tinta=PET, dens=16); s.colcaixa('metal', a, Y - .22, z0, b, Y, Z1)
    for x in (-7.8, -2.2, 3.3, 8.8, 14.4): s.barra('aco', (x, 0, z0 + .15), (x, Y - .2, z0 + .15), .2, .2, .015, 'I', tinta=AMA, passo=.8); s.colcaixa('metal', x - .1, 0, z0 + .05, x + .1, Y - .2, z0 + .25)
    for x in np.arange(a + .5, b, 1.55): s.barra('aco', (x, Y - .3, z0 + .1), (x, Y - .3, Z1 - .2), .16, .09, tinta=PET, passo=1.2, tampas=False)
    guarda_corpo(s, (a + 1.55, Y, z0 + .05), (b - 1.55, Y, z0 + .05)); guarda_corpo(s, (a + .04, Y, z0), (a + .04, Y, Z1 - .2)); guarda_corpo(s, (b - .04, Y, z0), (b - .04, Y, Z1 - .2))
    for x in (a + .78, b - .78): # escadas
        zi, nst = 10.7, 16; run = z0 - zi; s.rampa('metal', x, 0, zi, x, Y, z0, 1.45, .2)
        for i in range(nst): z = zi + run * (i + .5) / nst; y = Y * (i + 1) / nst; s.caixa('xadrez', x - .68, y - .035, z - .15, x + .68, y, z + .15, faces='yYzZ', tinta=CINZ, dens=16)
        for sx in (-.72, .72):
            s.barra('aco', (x + sx, .02, zi), (x + sx, Y - .02, z0), .24, .05, tinta=AMA, passo=.8); p0, p1 = np.array([x + sx, .1, zi + .15]), np.array([x + sx, Y, z0])
            for i in range(5): q = p0 + (p1 - p0) * i / 4; s.cil('aco', q, q + [0, 1.05, 0], .022, seg=6, tinta=AMA)
            for h in (1.05, .55): s.cil('aco', p0 + [0, h, 0], p1 + [0, h, 0], .024, seg=6, tinta=AMA, anel=4)
            v = [p0 + [e, h, 0] for e in (-.03, .03) for h in (.0, 1.05)] + [p1 + [e, h, 0] for e in (-.03, .03) for h in (.0, 1.05)]; s.colmalha('metal', v, [(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
    # escritorio sob o mezanino (liga o beco a oficina)
    s.parede('x', 15.6, -2.1, 8.7, 0, 2.95, .12, vaos=[(-1.2, .3, 0, 2.15), (1.6, 4.2, 1.0, 2.1), (5.2, 7.8, 1.0, 2.1)], matA='reboco', tA=BRAN, dens=20, topo=True); s.parede('z', -2.1, 15.6, 19.9, 0, 2.95, .12, matA='reboco', tA=BRAN, dens=20); s.parede('z', 8.7, 15.6, 19.9, 0, 2.95, .12, vaos=[(17.0, 18.5, 0, 2.15)], matA='reboco', tA=BRAN, dens=20)
    s.colcaixa('vidro', 1.6, 1, 15.57, 4.2, 2.1, 15.63); s.colcaixa('vidro', 5.2, 1, 15.57, 7.8, 2.1, 15.63)
    # objetivo B
    x, _, z = OBJ_B
    with s.em(x, 0, z): s.caixa('concreto', -1.2, 0, -.7, 1.2, .14, .7, bis=.03, col='concreto'); s.caixa('chapa', -.9, .14, -.36, .9, 1.7, .36, bis=.02, tinta=AMA, w=.05, wq=.7, dens=36); s.colcaixa('metal', -.9, .14, -.36, .9, 1.7, .36)
    helice(s, -2.4, 6.6); motor(s, 13.6, 6.2)
    s.prop('caixote', -7.6, 0, 3.2, 0, col=('madeira', 1.3, 1.1, 1.1)); s.prop('bancada', 1.0, 0, 2.0, 0, col=('madeira', 2.4, .92, .8)); s.prop('estante', 17.6, 0, 9.4, pi / 2, col=('metal', 2.0, 2.0, .6)); s.prop('barreira', 11.6, 0, 11.6, .2, col=('concreto', 2.0, .82, .55)); s.prop('caixote', 1.4, 0, 12.6, .3, col=('madeira', 1.3, 1.1, 1.1)); s.prop('tambores', -5.0, 0, 12.4, 0, col=('metal', 1.3, .9, .7))

def helice(s, x, z):
    """helice de navio (bronze) deitada num berco de madeira"""
    with s.em(x, 0, z, .35):
        for d in (-.62, .62): s.caixa('madeira', -1.1, 0, d - .12, 1.1, .3, d + .12, bis=.01, tinta=(.52, .42, .32), dens=24)
        for d in (-.62, .62): s.caixa('madeira', d - .12, .3, -1.0, d + .12, .55, 1.0, bis=.01, tinta=(.52, .42, .32), dens=24)
        s.cil('aco', (0, .5, 0), (0, 1.35, 0), .42, .3, seg=14, tinta=(.62, .46, .22), anel=2)
        for k in range(4): # pas torcidas
            a0 = k * pi / 2 + .4; P, N, F = [], [], []; nr, nc = 7, 5
            for i in range(nr):
                r = .3 + 1.25 * i / (nr - 1); c = .55 * math.sin(pi * min(1, .28 + .72 * i / (nr - 1)) ** .8) + .12 * (1 - i / (nr - 1)); tw = .95 - .55 * i / (nr - 1); sk = .28 * (i / (nr - 1)) ** 2
                for j in range(nc): q = (j / (nc - 1) - .5) * 2 * c; ang = a0 + sk + q * math.cos(tw) / max(r, .3) * .8; P.append((r * math.cos(ang), .92 + q * math.sin(tw) * .55 + .035 * (1 - (2 * j / (nc - 1) - 1) ** 2), r * math.sin(ang)))
            P = np.array(P); Q = P - [0, .06, 0]
            for M, inv in ((P, 0), (Q, 1)):
                for i in range(nr - 1):
                    for j in range(nc - 1): v = i * nc + j; q = [M[v], M[v + 1], M[v + nc + 1], M[v + nc]]; s.face('aco', q[::-1] if not inv else q, (.62, .46, .22), uv=[(p[0], p[2]) for p in (q[::-1] if not inv else q)])
        s.colcaixa('madeira', -1.1, 0, -1.0, 1.1, .55, 1.0); s.colcil('metal', 0, .55, 0, 1.25, .8, 10)
def motor(s, x, z):
    """motor maritimo num berco de aco"""
    with s.em(x, 0, z, 0):
        for d in (-.5, .5): s.barra('aco', (-1.7, .15, d), (1.7, .15, d), .3, .14, .015, 'I', tinta=AMA, passo=.8)
        s.caixa('aco', -1.35, .3, -.45, 1.35, 1.05, .45, tinta=(.36, .46, .44)); s.caixa('aco', -1.25, 1.05, -.32, 1.25, 1.42, .32, tinta=(.36, .46, .44))
        for i in range(6): s.caixa('aco', -1.2 + i * .41, 1.42, -.25, -.87 + i * .41, 1.62, .25, tinta=(.5, .52, .5))
        s.cil('aco', (1.35, .72, 0), (1.6, .72, 0), .42, seg=16, tinta=GRAF); s.cil('aco', (-1.35, .8, 0), (-1.55, .8, 0), .3, seg=12, tinta=GRAF); s.tubo('galv', [(-1.2, 1.3, .42), (1.1, 1.3, .42), (1.3, 1.7, .42), (1.3, 2.1, .42)], .07, 8, tinta=(.45, .38, .32)); s.cil('aco', (-.5, .62, .45), (-.5, .62, .62), .12, seg=10, tinta=AMA)
        s.colcaixa('metal', -1.65, 0, -.52, 1.65, 1.62, .52)

def beco(s):
    s.prop('cacamba', -5.0, 0, 22.9, 0, col=('metal', 3.2, 1.35, 1.6)); s.prop('cacamba', 14.6, 0, 21.4, pi, col=('metal', 3.2, 1.35, 1.6)); s.prop('caixote', 7.4, 0, 23.2, 0, col=('madeira', 1.3, 1.1, 1.1)); s.prop('tambores', -14.0, 0, 21.4, 0, col=('metal', 1.3, .9, .7))
    s.prop('barreira', -21.2, 0, 22.3, pi / 2, col=('concreto', 2.0, .82, .55)); s.prop('barreira', 23.6, 0, 20.6, .3, col=('concreto', 2.0, .82, .55))

def leste(s):
    H = 3.2; W = dict(matA='concreto', dens=18)
    s.parede('z', 26, -5, 15, 0, H, .25, vaos=[(4, 7, 0, H)], **W); s.parede('x', -5, 26.1, 33, 0, H, .25, vaos=[(27.6, 30.6, 0, H)], **W); s.parede('x', 15, 26.1, 33, 0, H, .25, vaos=[(28.4, 31.4, 0, H)], **W)
    C = lambda *a, **k: conteiner(s, *a, **k)
    C(23.4, -13.4, pi / 2, cor=PET, nome=1); C(23.4, -13.4, pi / 2, andar=1, cor=BRAN, nome=0); C(29.9, -12.6, .0, cor=GRAF, nome=2, porta=-1)
    C(31.0, 20.6, pi / 2, cor=AZUL, nome=1)
    # predio administrativo no canto (nao entra)
    s.parede('x', -18.2, 27.6, 33, 0, 5.8, .25, vaos=[(29.0, 30.1, 0, 2.1), (30.9, 32.4, 1.1, 2.3), (28.2, 29.8, 3.7, 4.9), (30.9, 32.4, 3.7, 4.9)], matA='reboco', tB=BRAN, tA=BRAN, faixa=(1.1, 'reboco', PET, 'reboco', PET), dens=18); s.parede('z', 27.6, -23.7, -18.2, 0, 5.8, .25, vaos=[(-22.6, -21.0, 1.1, 2.3), (-22.6, -21.0, 3.7, 4.9)], matA='reboco', tA=BRAN, faixa=(1.1, 'reboco', PET, 'reboco', PET), dens=18); s.caixa('concreto', 27.2, 5.8, -23.9, 33.2, 6.05, -17.8, bis=.03, col='concreto', dens=8)
    s.colcaixa('vidro', 27.7, 0, -23.6, 33, 5.8, -18.3)
    s.prop('caixote', 24.6, 0, 1.6, 0, col=('madeira', 1.3, 1.1, 1.1)); s.prop('barreira', 22.0, 0, 9.6, pi / 2, col=('concreto', 2.0, .82, .55)); s.prop('barreira', 25.0, 0, -8.0, .2, col=('concreto', 2.0, .82, .55)); s.prop('barreira', 24.6, 0, -20.4, pi / 2, col=('concreto', 2.0, .82, .55)); s.prop('tambores', 32.0, 0, -8.2, 0, col=('metal', 1.3, .9, .7)); s.prop('caixote', 22.6, 0, 18.8, .2, col=('madeira', 1.3, 1.1, 1.1))

def oeste_coberturas(s):
    for x, z, g in ((-24.4, -13.4, .2), (-13.2, 3.4, .1), (-19.6, 3.6, pi / 2 - .2), (-26.6, -21.4, 1.3)): s.prop('barreira', x, 0, z, g, col=('concreto', 2.0, .82, .55))
    s.prop('caixote', -24.6, 0, -3.8, .4, col=('madeira', 1.3, 1.1, 1.1)); s.prop('caixote', -23.2, 0, -4.2, 1.2, col=('madeira', 1.3, 1.1, 1.1)); s.prop('tambores', -17.4, 0, -4.6, .3, col=('metal', 1.3, .9, .7)); s.prop('caixote', -12.4, 0, 14.6, .1, col=('madeira', 1.3, 1.1, 1.1)); s.prop('tambores', -21.6, 0, 16.8, 1.2, col=('metal', 1.3, .9, .7)); s.prop('boia', -22.6, 0, -21.6, 1.1, col=('metal', 1.9, 2.2, 1.9))

TREINO = dict(min=(-20, 0, 26), max=(17, 4.6, 34), jogador=(-15.4, 0, 30, -pi / 2), alvos=[(-5.4, 0, 28.2, 10), (-5.4, 0, 31.8, 10), (4.6, 0, 29.2, 20), (4.6, 0, 31.4, 20), (14.0, 0, 30.2, 30)])
def treino(s):
    with s.reg('treino'):
        X0, X1, Z0, Z1, H = -20, 17, 26, 34, 4.6; s.obj += 1; s.face('piso_of', [(X0, 0, Z1), (X1, 0, Z1), (X1, 0, Z0), (X0, 0, Z0)], dens=16); s.colcaixa('concreto', X0, -.6, Z0, X1, 0, Z1); W = dict(matA='reboco', tA=(.80, .80, .76), faixa=(1.4, 'reboco', PET, 'reboco', PET), dens=12)
        s.parede('x', Z0, X0, X1, 0, H, .25, vaos=[(a, a + 3, 2.9, 3.9) for a in (-17, -11, -5, 1, 7)], **W); s.parede('x', Z1, X0, X1, 0, H, .25, **W); s.parede('z', X0, Z0, Z1, 0, H, .25, **W); s.parede('z', X1, Z0, Z1, 0, H, .25, matA='concreto', dens=12); s.caixa('concreto', X0, H, Z0, X1, H + .2, Z1, faces='yY', col='concreto', dens=10)
        s.colmalha('areia', [(14.6, 0, Z0), (14.6, 0, Z1), (17, 0, Z0), (17, 0, Z1), (17, 1.9, Z0), (17, 1.9, Z1)], [(0, 1, 5), (0, 5, 4), (0, 2, 3), (0, 3, 1), (0, 4, 2), (1, 3, 5), (2, 4, 5), (2, 5, 3)]); s.face('areia', [(14.6, 0, Z1), (17, 1.9, Z1), (17, 1.9, Z0), (14.6, 0, Z0)], dens=12)
        for z in (28.4, 31.6): s.parede('z' if 0 else 'x', z, -16.4, -14.2, 0, 1.9, .12, matA='madeira', tA=(.7, .6, .5), col='madeira', dens=16)
        s.caixa('madeira', -14.2, .86, Z0 + .2, -13.8, .92, Z1 - .2, bis=.008, tinta=(.6, .5, .4), col='madeira', dens=16); s.colcaixa('madeira', -14.05, 0, Z0 + .2, -13.95, .86, Z1 - .2); s.caixa('madeira', -14.03, 0, Z0 + .2, -13.97, .86, Z1 - .2, faces='xX', tinta=(.6, .5, .4), dens=12)

def monta():
    s = Cena(CLASSE); s.regiao = regiao; s.conts = []
    chao(s); limites(s); oeste(s); oeste_coberturas(s); patio(s); galeria(s); oficina(s); beco(s); leste(s); treino(s)
    return s
