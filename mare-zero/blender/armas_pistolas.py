"""Pistolas: Cais-9, Lume-12, Orla-5. Medidas em mm. Origem = vao da mao direita."""
from armas_base import *

def _cabo(A, yt, dt, zt, zb, incl, larg, mat='poli', prof=25.5, imp=1.1, n=24, barriga=1.2):
    """empunhadura em aneis: centro anda para tras conforme desce (incl = tangente)"""
    an = []; K = 9
    for k in range(K):
        t = k / (K - 1); z = zt + (zb - zt) * t; yc = yt + (z - zt) * incl; w = larg * (1 + .035 * math.sin(t * math.pi)) - (1.2 if k == 0 else 0); h = prof + barriga * math.sin(t * math.pi * 1.1) - .6 * t
        an.append([(x, y, z + (y - yc) * -incl * .55) for x, y in sup(0, yc, w, h, 3.1, n, .5)])
    o = loft('cabo', an); A.poe(o, mat, 'corpo', .5, 40, imp=imp); return o

def cais9():
    A = Arma('cais9'); zc = 25; YF = 158; YR = -23
    # ---- ferrolho (slide) ----
    sl = prisma('slide', 'y', [(-12.6, 14.2), (12.6, 14.2), (12.6, 30.5, 1), (9.6, 37.2, 1), (5, 38.6), (-5, 38.6), (-9.6, 37.2, 1), (-12.6, 30.5, 1)], YR, YF, 2)
    corta(sl, prisma('oco', 'y', [(-8.6, 10), (8.6, 10), (8.6, 30), (5, 33.6), (-5, 33.6), (-8.6, 30)], YR + 9, YF - 3))
    corta(sl, tubo('furo', YF - 10, YF + 5, 7.9, c=(0, zc), n=24)); corta(sl, tubo('furo2', YF - 10, YF + 5, 4.2, c=(0, 17.2), n=16))
    # nariz mais estreito
    for q in (-1, 1): corta(sl, prisma('nz', 'z', [(q * 11.3, YF - 26), (q * 20, YF - 26), (q * 20, YF + 5), (q * 11.3, YF + 5)], 9, 24.5) if 0 else caixa('nz', *sorted((q * 11.4, q * 20)), YF - 27, YF + 5, 9, 23.6))
    corta(sl, prisma('rampa', 'x', [(YF - 6, 45), (YF + 6, 45), (YF + 6, 30)], -20, 20))
    # janela de ejecao (lado direito e topo)
    corta(sl, prisma('jan', 'y', [(-3.6, 45), (-3.6, 30.8), (4, 26.6), (20, 26.6), (20, 45)], 64, 98))
    # ranhuras de manejo atras e na frente
    rs = []
    for i in range(7):
        for q in (-1, 1): rs.append(gira(caixa('r', *sorted((q * 11.55, q * 20)), -16.5 + i * 4.1, -14.4 + i * 4.1, 15.5, 33.5), 'x', -12, (0, -4, 24)))
    for i in range(5):
        for q in (-1, 1): rs.append(gira(caixa('r', *sorted((q * 11.55, q * 20)), 109 + i * 4.1, 111.1 + i * 4.1, 25.5, 33.5), 'x', -12, (0, 117, 24)))
    corta(sl, junta(rs))
    corta(sl, caixa('fendacao', -4.2, 4.2, YR - 3, YR + 11, 20, 45) if 0 else caixa('fendacao', -4.4, 4.4, YR - 3, YR + 7, 13, 31))
    A.poe(sl, 'espA', 'ferrolho', .55, 30, imp=1.25)
    # sulcos longos no topo (nervura) e extrator
    A.poe(caixa('extr', 11.9, 13.1, 45, 63.5, 27.2, 30.4), 'aco', 'ferrolho', .35)
    A.poe(prisma('nerv', 'y', [(-3.4, 38.3), (3.4, 38.3), (2.8, 39.2), (-2.8, 39.2)], 8, YF - 22), 'espA', 'ferrolho', 0, imp=.7)
    # miras: alca com dois pontos, massa com um
    al = prisma('alca', 'x', [(-19, 38), (-6, 38), (-7.4, 41, .5), (-13, 45.2, .6), (-19, 45.2, .5)], -11, 11, 2); corta(al, caixa('vis', -1.95, 1.95, -30, 5, 41.3, 50)); A.poe(al, 'aco', 'ferrolho', .4, imp=1.4)
    for q in (-1, 1): A.poe(torno('pt', [(-19.25, 1.25), (-18.9, 1.25)], 'y', (q * 5.2, 42.7), 12), 'branco', 'ferrolho', 0, imp=1.2)
    ms = prisma('massa', 'x', [(YF - 21, 37), (YF - 9, 37), (YF - 10.5, 42), (YF - 13, 45.2), (YF - 17, 45.2)], -1.75, 1.75, 2); A.poe(ms, 'aco', 'ferrolho', .3, imp=1.2)
    A.poe(torno('ptm', [(YF - 19.2, 1.2), (YF - 18.2, 1.2)], 'y', (0, 43), 12), 'amar', 'ferrolho', 0, imp=1.2)
    # ---- cano, camara e guia da mola ----
    c = torno('cano', [(30, 7.4), (YF + .6, 7.4), (YF + 1.6, 6.6), (YF + 1.6, 5.2), (YF - .4, 4.5), (YF - 14, 4.45)], 'y', (0, zc), 24); pinta(c, 'furo', lambda p, n: math.hypot(p.x, p.z - zc) < 4.8 and p.y < YF - 1); A.poe(c, 'niq', 'corpo', 0)
    ca = prisma('camara', 'y', [(-8, 17), (8, 17), (8, 29.4), (5.2, 32.6), (-5.2, 32.6), (-8, 29.4)], 62.8, 97.2); A.poe(ca, 'niq', 'corpo', .5, imp=1.1)
    A.poe(torno('guia', [(100, 3.6), (YF - .6, 3.6), (YF - .1, 3.1), (YF - .1, 1.6), (YF - 2, 1.5)], 'y', (0, 17.2), 14), 'aco', 'corpo', 0, imp=.6)
    # ---- armacao de polimero ----
    fr = prisma('trilhobaixo', 'y', [(-12.4, 3.4, 1.5), (12.4, 3.4, 1.5), (12.4, 13.6), (-12.4, 13.6)], -22, YF - 17, 3)
    for y in (YF - 32, YF - 45): corta(fr, caixa('enc', -20, 20, y, y + 5.4, 0, 6))
    for q in (-1, 1): corta(fr, caixa('calha', *sorted((q * 10.6, q * 20)), YF - 56, YF, 6.4, 9.2))
    A.poe(fr, 'poli', 'corpo', .5, imp=.9)
    # corpo do meio com guarda-mato
    g = prisma('guarda', 'x', [(-3, 6), (-2, -14, 6), (44, -21, 5), (52, -31.5, 9), (92, -31.5, 12), (103, -8, 8), (106, 6)], -6.4, 6.4, 6); corta(g, prisma('vao', 'x', [(52.5, 3, 4), (52.5, -12, 5), (57, -27.2, 7), (88.5, -27.2, 9), (97, -8, 6), (98.5, 3, 3)], -20, 20, 6)); A.poe(g, 'poli', 'corpo', .9, 40, 2)
    me = prisma('meio', 'x', [(-18, 13.6), (-20.5, 10, 2), (-18, 6.4, 2), (-6, 5.4, 5), (1, -4, 6), (2, -20), (46, -20, 6), (50, -6, 6), (56, 3.5, 4), (112, 3.5), (118, 13.6)], -13.6, 13.6, 5); A.poe(me, 'poli', 'corpo', 1.5, 40, 2, imp=1.2)
    _cabo(A, 24.4, 0, 2, -88, .31, 13.9, prof=23)
    # talas laterais com textura
    for q in (-1, 1):
        t = prisma('tala', 'x', [(5, -6, 5), (43, -9, 6), (37, -36, 12), (23.5, -80, 5), (-14.5, -74, 5), (-4, -36, 14)], 0, 1.6, 5)
        for v in t.data.vertices: v.co.x = q * (v.co.x + (13.65 - abs((v.co.z / MM + 42)) * .009) * MM)
        if q < 0: t.data.flip_normals()
        A.poe(t, 'borr', 'corpo', .6, 40, 1, imp=1.3)
    # estrias na frente do cabo
    # ---- comandos ----
    gt = loft('gat', [[(x, y + 71 + dy, z) for x, y in sup(0, 0, w, h, 3, 12, .5)] for z, dy, w, h in ((7, 1.5, 3.4, 4.2), (0, 0, 3.5, 4), (-7, -2.2, 3.5, 3.6), (-14, -2.2, 3.5, 3.1), (-20, .6, 3.4, 2.4), (-22.5, 2.4, 2.6, 1.6))]); A.poe(gt, 'aco', 'gatilho', .3, 40, imp=1.2); A.pivo('gatilho', 0, 72, 6)
    A.poe(prisma('trava', 'x', [(75.6, 0, 1), (73.7, -7, 4), (73.3, -13, 3), (74.2, -17.6, 1), (71.6, -17.6), (70.6, -8), (73, 0)], -1.1, 1.1, 2), 'poli', 'gatilho', .2, imp=.8)
    for q in (-1, 1): A.poe(prisma('ret', 'x', [(36, 12.6), (37, 8.8, 1), (62, 8.2, 2), (66, 10.4, 1), (64, 12.6)], *sorted((q * 13.2, q * 14.9)), 2), 'aco', 'corpo', .45, imp=1.1)
    for q in (-1, 1): A.poe(prisma('seg', 'x', [(-9, 14.6, 1), (-9.5, 10, 1.5), (6, 9.2, 1.5), (15, 11.4, 1), (14, 14.6, 1)], *sorted((q * 13.3, q * 15.4)), 2), 'aco', 'seletor', .5, imp=1.2)
    A.pivo('seletor', 0, -4, 12)
    b = torno('botao', [(13, 4.6), (15.7, 4.6), (16.3, 3.9)], 'x', (47.5, -10.5), 18)
    for v in b.data.vertices: v.co.x *= -1
    b.data.flip_normals(); A.poe(b, 'aco', 'corpo', 0, imp=.8)
    for q in (-1, 1): A.poe(prisma('desm', 'x', [(88, 8, 1), (100, 8, 1), (100, 11.6, 1), (88, 11.6, 1)], *sorted((q * 12.8, q * 14.6)), 2), 'aco', 'corpo', .4, imp=.8)
    for q in (-1, 1): pinoredondo(A, q * 13.6, 72, 7.6, 1.7, q); pinoredondo(A, q * 13.6, 30, -1.8, 1.7, q)
    # cao exposto
    h = prisma('cao', 'x', [(-19, 14), (-13, 14), (-14.5, 24, 2), (-19.5, 31.4, 2), (-27.6, 33.4, 1.6), (-29, 30.4, 1.4), (-24, 26.4, 2), (-22.6, 20, 3)], -3.2, 3.2, 3); A.poe(h, 'aco', 'cao', .5, imp=1.3); A.pivo('cao', 0, -15, 14)
    # ---- carregador ----
    inc = .31
    pm = loft('pente', [[(x, y, z + (y - (24 + (z - 2) * inc)) * -inc * .55) for x, y in sup(0, 24 + (z - 2) * inc, 10.6, 19.4, 5, 16, .5)] for z in (0, -30, -60, -90)]); A.poe(pm, 'aco', 'pente', .3, 40, imp=.8)
    bs = loft('base', [[(x, y, z + (y - yc) * -inc * .55) for x, y in sup(0, yc, w, h, 4, 20, .5)] for z, yc, w, h in ((-88.2, -2.2, 14.2, 25.4), (-90, -2.7, 14.6, 25.9), (-97.6, -5, 14.4, 25.9), (-99, -5.4, 13.4, 24.9))]); A.poe(bs, 'poli', 'pente', .4, 40, imp=.8)
    la = loft('labio', [[(x, y, z - (y - 27) * inc * .55) for x, y in sup(0, 26, w, h, 5, 16, .5)] for z, w, h in ((-1, 10.6, 19.4), (6, 10.4, 18.6), (9, 7, 17))]); A.poe(la, 'aco', 'pente', .3, 40, imp=.6)
    ba = torno('bala', [(14, 4.8), (15, 4.95), (33, 4.9), (33.5, 4.5), (39, 3.6), (43.4, 1.4)], 'y', (0, 13.4), 14); pinta(ba, 'cobre', lambda p, n: p.y > 33.4); A.poe(ba, 'lat', 'pente', 0, imp=.4)
    A.pivo('pente', 0, 26, 0); A.pivo('ferrolho', 0, 0, zc)
    # ---- pinos ----
    A.pino('boca', 0, YF + 2, zc); A.pino('janela', 10, 82, 31); A.pino('mira', 0, -13, 44.6); A.pino('massa', 0, YF - 16, 44.6); A.pino('md', 0, 0, 0); A.pino('me', 0, 26, -34)
    A.curso = 38
    # textos e gravacoes por lado: (texto, y, z, altura mm, tinta 0..1)
    A.dec = {'E': [('CAIS-9', 96, 29.4, 5.2, 0), ('9 mm', 96, 19.4, 3, 0)], 'D': [('MARE ZERO  TERMINAL BRUMA', 22, 19.4, 2.8, 0), ('BR 0417', 118, 8.6, 2.2, .0)]}
    return A

def _comum(A, zc, YF, larg=13.9, prof=23, inc=.31, tala='borr', mat='poli', bz=-88, gm=(52.5, 98.5)):
    """empunhadura, comandos, gatilho, cao e carregador iguais nas pistolas da familia (a mesma pega serve em todas)"""
    _cabo(A, 24.4, 0, 2, bz, inc, larg, mat, prof=prof)
    for q in (-1, 1):
        t = prisma('tala', 'x', [(5, -6, 5), (43, -9, 6), (37, -36, 12), (23.5, -80, 5), (-14.5, -74, 5), (-4, -36, 14)], 0, 1.7, 5)
        for v in t.data.vertices: v.co.x = q * (v.co.x + (larg - .25 - abs((v.co.z / MM + 42)) * .009) * MM)
        if q < 0: t.data.flip_normals()
        A.poe(t, tala, 'corpo', .6, 40, 1, imp=1.3)
    gt = loft('gat', [[(x, y + 71 + dy, z) for x, y in sup(0, 0, w, h, 3, 12, .5)] for z, dy, w, h in ((7, 1.5, 3.4, 4.2), (0, 0, 3.5, 4), (-7, -2.2, 3.5, 3.6), (-14, -2.2, 3.5, 3.1), (-20, .6, 3.4, 2.4), (-22.5, 2.4, 2.6, 1.6))]); A.poe(gt, 'aco', 'gatilho', .3, 40, imp=1.2); A.pivo('gatilho', 0, 72, 6)
    for q in (-1, 1): A.poe(prisma('ret', 'x', [(36, 12.6), (37, 8.8, 1), (62, 8.2, 2), (66, 10.4, 1), (64, 12.6)], *sorted((q * (larg - .8), q * (larg + 1)))), 'aco', 'corpo', .45, imp=1.1); pinoredondo(A, q * (larg - .3), 72, 7.6, 1.7, q); pinoredondo(A, q * (larg - .3), 30, -1.8, 1.7, q)
    b = torno('botao', [(13, 4.6), (15.7, 4.6), (16.3, 3.9)], 'x', (47.5, -10.5), 16)
    for v in b.data.vertices: v.co.x *= -1
    b.data.flip_normals(); A.poe(b, 'aco', 'corpo', 0, imp=.8); L = larg - 3.3
    pm = loft('pente', [[(x, y, z + (y - (24 + (z - 2) * inc)) * -inc * .55) for x, y in sup(0, 24 + (z - 2) * inc, L, 19.4, 5, 16, .5)] for z in (0, -30, -60, bz - 2)]); A.poe(pm, 'aco', 'pente', .3, 40, imp=.8)
    ba = torno('bala', [(14, 4.8), (15, 4.95), (33, 4.9), (33.5, 4.5), (39, 3.6), (43.4, 1.4)], 'y', (0, 13.4), 12); pinta(ba, 'cobre', lambda p, n: p.y > 33.4); A.poe(ba, 'lat', 'pente', 0, imp=.4)
    la = loft('labio', [[(x, y, z - (y - 27) * inc * .55) for x, y in sup(0, 26, w, h, 5, 14, .5)] for z, w, h in ((-1, L, 19.4), (6, L - .2, 18.6), (9, 7, 17))]); A.poe(la, 'aco', 'pente', .3, 40, imp=.6)
    bs = loft('base', [[(x, y, z + (y - yc) * -inc * .55) for x, y in sup(0, yc, w, h, 4, 20, .5)] for z, yc, w, h in ((bz - .2, -2.2, larg + .3, prof + 2.4), (bz - 2, -2.7, larg + .7, prof + 2.9), (bz - 9.6, -5, larg + .5, prof + 2.9), (bz - 11, -5.4, larg - .5, prof + 1.9))]); A.poe(bs, 'poli', 'pente', .4, 40, imp=.8)
    A.pivo('pente', 0, 26, 0); A.pivo('ferrolho', 0, 0, zc)

def _cao(A, dz=0):
    h = prisma('cao', 'x', [(-19, 14 + dz), (-13, 14 + dz), (-14.5, 24 + dz, 2), (-19.5, 31.4 + dz, 2), (-27.6, 33.4 + dz, 1.6), (-29, 30.4 + dz, 1.4), (-24, 26.4 + dz, 2), (-22.6, 20 + dz, 3)], -3.2, 3.2, 3); A.poe(h, 'aco', 'cao', .5, imp=1.3); A.pivo('cao', 0, -15, 14 + dz)

def lume12():
    """pistola pesada: ferrolho alto de quinas retas, compensador na boca, talas claras"""
    A = Arma('lume12'); zc = 27; YF = 172; YR = -24
    sl = prisma('slide', 'y', [(-14, 14.2), (14, 14.2), (14, 36), (10.4, 42.6), (-10.4, 42.6), (-14, 36)], YR, YF)
    corta(sl, prisma('oco', 'y', [(-9.4, 10), (9.4, 10), (9.4, 32), (5, 37), (-5, 37), (-9.4, 32)], YR + 9, YF - 3)); corta(sl, tubo('furo', YF - 10, YF + 5, 9, c=(0, zc), n=22)); corta(sl, prisma('jan', 'y', [(-4, 50), (-4, 33), (5, 28), (24, 28), (24, 50)], 66, 104))
    rs = []
    for i in range(6):
        for q in (-1, 1): rs.append(gira(caixa('r', *sorted((q * 12.8, q * 24)), -17 + i * 5, -14.4 + i * 5, 16, 37), 'x', -16, (0, -4, 26)))
    for i in range(3): # janelas alongadas na frente
        for q in (-1, 1): rs.append(prisma('jl', 'x', [(116 + i * 15, 33.5, 1), (124 + i * 15, 33.5, 1), (127 + i * 15, 39.4, 1), (119 + i * 15, 39.4, 1)], *sorted((q * 9, q * 24)), 1))
    corta(sl, junta(rs)); corta(sl, caixa('fc', -4.4, 4.4, YR - 3, YR + 7, 13, 34)); A.poe(sl, 'espA', 'ferrolho', .6, 30, imp=1.2)
    A.poe(caixa('extr', 13.3, 14.5, 46, 65, 29, 32.4), 'aco', 'ferrolho', .35)
    al = prisma('alca', 'x', [(-20, 42), (-5, 42), (-6.6, 46, .5), (-13, 50.4, .6), (-20, 50.4, .5)], -12, 12, 2); corta(al, caixa('vis', -1.95, 1.95, -30, 5, 46.4, 60)); A.poe(al, 'aco', 'ferrolho', .4, imp=1.4)
    for q in (-1, 1): A.poe(torno('pt', [(-20.25, 1.3), (-19.9, 1.3)], 'y', (q * 5.6, 47.8), 12), 'branco', 'ferrolho', 0, imp=1.2)
    A.poe(prisma('massa', 'x', [(YF - 22, 41), (YF - 9, 41), (YF - 10.5, 47), (YF - 13, 50.4), (YF - 18, 50.4)], -1.75, 1.75, 2), 'aco', 'ferrolho', .3, imp=1.2); A.poe(torno('ptm', [(YF - 20.2, 1.2), (YF - 19, 1.2)], 'y', (0, 48.2), 12), 'amar', 'ferrolho', 0, imp=1.2)
    # cano grosso e compensador com saidas em cima
    A.poe(torno('cano', [(30, 8.6), (YF + 2, 8.6)], 'y', (0, zc), 20), 'niq', 'corpo', 0, imp=.6); cp = prisma('comp', 'y', [(-13.4, 12, 3), (13.4, 12, 3), (13.4, 36), (10, 42), (-10, 42), (-13.4, 36)], YF + 1.6, YF + 31, 3); corta(cp, tubo('cf', YF + 10, YF + 40, 6.4, c=(0, zc), n=18)); corta(cp, junta([caixa('s', -8, 8, YF + 7 + i * 8, YF + 11.6 + i * 8, zc + 2, 60) for i in range(3)])); A.poe(cp, 'aco', 'corpo', .8, 32, imp=1.1); A.poe(torno('alma', [(YF + 10, 6.6), (YF + 10.3, .1)], 'y', (0, zc), 14), 'furo', 'corpo', 0, imp=.2)
    A.poe(prisma('camara', 'y', [(-9, 17), (9, 17), (9, 32), (5.4, 36.4), (-5.4, 36.4), (-9, 32)], 64.8, 103.2), 'niq', 'corpo', .5, imp=1.1)
    fr = prisma('fr', 'y', [(-13.6, 2, 2), (13.6, 2, 2), (13.6, 13.6), (-13.6, 13.6)], -22, YF + 1, 3)
    for i in range(3): corta(fr, caixa('enc', -24, 24, 118 + i * 16, 123.4 + i * 16, -4, 5))
    for q in (-1, 1): corta(fr, caixa('calha', *sorted((q * 11.6, q * 24)), 112, YF + 8, 6, 9))
    A.poe(fr, 'alum', 'corpo', .6, imp=.9); g = prisma('guarda', 'x', [(-3, 6), (-2, -14, 6), (44, -21, 5), (50, -33, 5), (97, -33, 6), (108, -10, 6), (110, 6)], -6.8, 6.8, 5); corta(g, prisma('vao', 'x', [(52.5, 3, 4), (52.5, -12, 5), (56, -28.4, 5), (93, -28.4, 6), (101, -8, 6), (102, 3, 3)], -20, 20, 5)); A.poe(g, 'alum', 'corpo', .9, 40, 2)
    A.poe(prisma('meio', 'x', [(-18, 13.6), (-21, 10, 2), (-18, 6.4, 2), (-6, 5.4, 5), (1, -4, 6), (2, -20), (46, -20, 6), (50, -6, 6), (56, 2.5, 4), (112, 2.5), (118, 13.6)], -14.4, 14.4, 5), 'alum', 'corpo', 1.4, 40, 2, imp=1.2)
    _comum(A, zc, YF, 14.4, 23.4, tala='espB', mat='alum'); _cao(A, 2)
    for q in (-1, 1): A.poe(prisma('seg', 'x', [(-9, 15, 1), (-9.5, 10, 1.5), (8, 9.2, 1.5), (18, 12, 1), (16, 15, 1)], *sorted((q * 14.2, q * 16.6)), 2), 'aco', 'seletor', .5, imp=1.1)
    A.pivo('seletor', 0, -4, 12); A.pino('boca', 0, YF + 32, zc); A.pino('janela', 12, 85, 34); A.pino('mira', 0, -14, 49.8); A.pino('massa', 0, YF - 17, 49.8); A.pino('md', 0, 0, 0); A.pino('me', 0, 26, -34); A.curso = 42
    A.dec = {'E': [('LUME-12', 24, 30.6, 6, 0), ('CAL .50', 24, 20.4, 3.6, 0)], 'D': [('TERMINAL BRUMA', 10, 20.4, 3.4, 0), ('BR 0933', 122, 10.4, 2.4, 0)]}
    return A

def orla5():
    """pistola silenciosa: ferrolho baixo e liso, silenciador longo, miras altas"""
    A = Arma('orla5'); zc = 25; YF = 148; YR = -22
    sl = prisma('slide', 'y', [(-12.4, 14.2), (12.4, 14.2), (12.4, 27, 2), (8, 36.4, 3), (-8, 36.4, 3), (-12.4, 27, 2)], YR, YF, 3); corta(sl, prisma('oco', 'y', [(-8.4, 10), (8.4, 10), (8.4, 28), (5, 32), (-5, 32), (-8.4, 28)], YR + 9, YF - 3)); corta(sl, tubo('furo', YF - 10, YF + 5, 8, c=(0, zc), n=22)); corta(sl, prisma('jan', 'y', [(-3.6, 45), (-3.6, 30), (4, 26), (20, 26), (20, 45)], 62, 96))
    rs = []
    for i in range(6):
        for q in (-1, 1): rs.append(prisma('r', 'x', [(-16 + i * 4.6, 16), (-13.8 + i * 4.6, 16), (-10.4 + i * 4.6, 29), (-12.6 + i * 4.6, 29)], *sorted((q * 11.4, q * 20)))); rs.append(prisma('r', 'x', [(104 + i * 4.6, 18), (106.2 + i * 4.6, 18), (109 + i * 4.6, 27), (106.8 + i * 4.6, 27)], *sorted((q * 11.6, q * 20))))
    corta(sl, junta(rs)); A.poe(sl, 'espB', 'ferrolho', .6, 30, imp=1.2); A.poe(caixa('extr', 11.8, 12.9, 43, 61, 22, 25), 'aco', 'ferrolho', .3); A.poe(prisma('placa', 'y', [(-9, 15), (9, 15), (9, 30, 4), (-9, 30, 4)], YR - 1.2, YR + 1), 'aco', 'ferrolho', .4)
    # base para mira refletora (tampada) e miras altas, por cima do silenciador
    A.poe(prisma('plq', 'z', [(-8, 2, 2), (8, 2, 2), (8, 36, 2), (-8, 36, 2)], 36, 37.4, 3), 'aco', 'ferrolho', .3, imp=.9)
    for y in (8, 30): A.poe(torno('pq', [(37.2, 2.2), (37.9, 2.2), (38, 1.6)], 'z', (0, y), 12), 'aco', 'ferrolho', 0, imp=.6)
    al = prisma('alca', 'x', [(-18, 35), (-4, 35), (-6, 44, 1), (-10, 49.4, .6), (-18, 49.4, .5)], -10, 10, 2); corta(al, caixa('vis', -1.95, 1.95, -30, 5, 45.4, 60)); A.poe(al, 'aco', 'ferrolho', .4, imp=1.4)
    for q in (-1, 1): A.poe(torno('pt', [(-18.25, 1.2), (-17.9, 1.2)], 'y', (q * 5, 46.6), 12), 'branco', 'ferrolho', 0, imp=1.2)
    A.poe(prisma('massa', 'x', [(YF - 20, 35), (YF - 7, 35), (YF - 9, 44), (YF - 11, 49.4), (YF - 16, 49.4)], -1.75, 1.75, 2), 'aco', 'ferrolho', .3, imp=1.2); A.poe(torno('ptm', [(YF - 17.9, 1.2), (YF - 17, 1.2)], 'y', (0, 47.2), 12), 'amar', 'ferrolho', 0, imp=1.2)
    A.poe(torno('cano', [(30, 7.4), (YF + 8, 7.4), (YF + 8.4, 9), (YF + 14, 9)], 'y', (0, zc), 20), 'niq', 'corpo', 0, imp=.6); A.poe(prisma('camara', 'y', [(-8, 17), (8, 17), (8, 28), (5, 31.4), (-5, 31.4), (-8, 28)], 60.8, 95.2), 'niq', 'corpo', .5, imp=1.1)
    A.poe(torno('sil', [(YF + 11, 11), (YF + 12, 15.4), (YF + 20, 15.4), (YF + 21, 14.4), (YF + 24, 14.4), (YF + 25, 15.6), (YF + 148, 15.6), (YF + 151, 14.2), (YF + 151, 5.4), (YF + 146, 4.6)], 'y', (0, zc), 26), 'aco', 'corpo', 0, imp=1.); A.poe(torno('alma', [(YF + 146, 4.6), (YF + 146.3, .1)], 'y', (0, zc), 14), 'furo', 'corpo', 0, imp=.2)
    for i in range(3): A.poe(torno('an', [(YF + 124 + i * 7, 15.4), (YF + 124.6 + i * 7, 16.3), (YF + 126.6 + i * 7, 16.3), (YF + 127.2 + i * 7, 15.4)], 'y', (0, zc), 26), 'aco', 'corpo', 0, imp=.6)
    fr = prisma('fr', 'y', [(-12.2, 3.4, 2), (12.2, 3.4, 2), (12.2, 13.6), (-12.2, 13.6)], -20, YF - 6, 3)
    for y in (YF - 24, YF - 38): corta(fr, caixa('enc', -20, 20, y, y + 5.4, 0, 6))
    A.poe(fr, 'poli', 'corpo', .6, imp=.9); g = prisma('guarda', 'x', [(-3, 6), (-2, -14, 6), (44, -21, 5), (54, -31.5, 11), (90, -31.5, 14), (103, -8, 8), (106, 6)], -6.2, 6.2, 6); corta(g, prisma('vao', 'x', [(52.5, 3, 4), (52.5, -12, 5), (58, -27.2, 9), (87, -27.2, 11), (97, -8, 6), (98.5, 3, 3)], -20, 20, 6)); A.poe(g, 'poli', 'corpo', .9, 40, 2)
    A.poe(prisma('meio', 'x', [(-17, 13.6), (-20, 10, 2), (-17, 6.4, 2), (-6, 5.4, 5), (1, -4, 6), (2, -20), (46, -20, 6), (50, -6, 6), (56, 3.5, 4), (108, 3.5), (114, 13.6)], -13.4, 13.4, 5), 'poli', 'corpo', 1.5, 40, 2, imp=1.2)
    _comum(A, zc, YF, 13.7, 23)
    for q in (-1, 1): A.poe(prisma('desm', 'x', [(82, 7.4, 1), (96, 7.4, 1), (96, 11.4, 1), (82, 11.4, 1)], *sorted((q * 12.8, q * 14.6)), 2), 'aco', 'corpo', .4, imp=.8)
    A.pino('boca', 0, YF + 152, zc); A.pino('janela', 10, 79, 30); A.pino('mira', 0, -11, 48.8); A.pino('massa', 0, YF - 14, 48.8); A.pino('md', 0, 0, 0); A.pino('me', 0, 26, -34); A.curso = 36
    A.dec = {'E': [('ORLA-5', 20, 22, 5, 0), ('10 mm', 20, 15.8, 2.8, 0)], 'D': [('TERMINAL BRUMA', 8, 17, 2.8, 0), ('BR 0512', 116, 7.4, 2.2, 0)]}
    return A
