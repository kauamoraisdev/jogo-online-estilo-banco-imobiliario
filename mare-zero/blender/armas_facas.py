"""Facas e granadas. Faca: lamina para +y, fio para baixo (-z), origem no meio do cabo. Granada: em pe, origem no meio do corpo."""
from armas_base import *

def lamina(nome, secs, bisel=.35):
    """secs = (y, z costas, z do bisel, z fio, meia espessura). secao de 8 pontos"""
    an = []
    for y, zs, zg, ze, t in secs:
        c = min(t * .35, (zs - zg) * .3); e = min(.16, t); an.append([(t, y, zg), (e, y, ze), (-e, y, ze), (-t, y, zg), (-t, y, zs - c), (-t + c, y, zs), (t - c, y, zs), (t, y, zs - c)])
    return loft(nome, an)

def prisma_faca():
    A = Arma('prisma')
    S = [(48, 13.2, 1, -14.5, 2.4), (56, 13.6, 1, -14.5, 2.4), (60, 13.8, -1, -16, 2.4), (80, 14.2, -3, -17, 2.4), (105, 14.2, -4, -17.6, 2.35), (130, 13.4, -4.2, -17.2, 2.25), (150, 11.4, -4, -15, 2.1), (166, 8.4, -3.4, -11, 1.85), (178, 4.8, -2.6, -6.6, 1.5), (186, 1.2, -1.6, -3.2, 1.), (190, -1.4, -1.9, -2.4, .4)]
    la = lamina('lam', S)
    corta(la, prisma('gancho', 'x', [(70, 9.5, 2), (79, 9.5, 2.4), (82, 12.5, 1), (84, 20), (74, 20), (74.6, 12.6, .8), (70, 12.4, 1)], -9, 9, 4)) # corta-linha nas costas
    ds = [prisma('dt', 'x', [(112 + i * 6.2, 11.4), (115.3 + i * 6.2, 20), (108.6 + i * 6.2, 20)], -9, 9) for i in range(5)]; corta(la, junta(ds)); A.poe(la, 'lamina', 'corpo', .22, 24, imp=1.5)
    # placa de vidro marinho embutida nos dois lados, com aro de aco
    P = [(66, 8.4, 2), (67, -.6, 3), (100, -2.6, 20), (140, -2.8, 20), (163, -1.4, 3), (170, 2.4, 2), (158, 7, 6), (134, 9.6, 14), (108, 9.8, 4), (100, 7.4, 6), (88, 7.0, 4)]
    for q in (-1, 1):
        g = prisma('vid', 'x', P, *sorted((q * 2.1, q * 2.95)), 5); A.poe(g, 'espB', 'corpo', .45, 30, 2, imp=1.6)
        c = [(sum(p[0] for p in P) / len(P)), (sum(p[1] for p in P) / len(P))]; ext = prisma('aro', 'x', [(p[0] + (1.5 if p[0] > c[0] + 10 else -1.5 if p[0] < c[0] - 10 else 0), p[1] + (1.15 if p[1] > 3 else -1.15), p[2] + 1) for p in P], *sorted((q * 2.0, q * 2.62)), 5); corta(ext, prisma('aroi', 'x', P, -9, 9, 5)); A.poe(ext, 'aco', 'corpo', .2, 30, imp=1.2)
    # guarda
    g = prisma('guarda', 'z', [(-6.5, 44, 3), (6.5, 44, 3), (7.6, 50, 3), (4.4, 56, 3), (-4.4, 56, 3), (-7.6, 50, 3)], -24, 19, 4); A.poe(g, 'aco', 'corpo', 1.4, 34, 2, imp=1.1)
    A.poe(prisma('garra', 'x', [(46, -20, 2), (55, -21, 3), (60, -28, 3), (55, -30, 3), (45, -26, 4)], -5.2, 5.2, 4), 'aco', 'corpo', 1.4, 34, 2)
    # cabo: nucleo azul + gomos de borracha
    an = []; ys = [44, 40, 30, 14, -4, -22, -40, -54, -62]
    for y, w, h, z in zip(ys, (9.4, 10.4, 11.2, 11.8, 12, 11.7, 11.2, 11.4, 10.8), (14, 15, 15.6, 15.2, 16.2, 15.4, 14.8, 15.4, 14.6), (-1.6, -1.6, -1.6, -1.2, -1.8, -1.6, -1.6, -2.2, -2.4)): an.append([(x, y, v) for x, v in sup(0, z, w, h, 2.7, 24, .5)])
    A.poe(loft('cabo', an), 'poli', 'corpo', .6, 40, imp=1.1)
    for i in range(7): y = 30 - i * 12.2; w, h = 12.5 + .4 * math.sin(i), 16.4 + .5 * math.sin(i * 1.7); A.poe(loft('gomo', [[(x, y + d, v) for x, v in sup(0, -1.7, w + e, h + e, 2.7, 24, .5)] for d, e in ((-4.3, -1.6), (-3.2, .15), (0, .5), (3.2, .15), (4.3, -1.6))]), 'borr', 'corpo', 0, imp=1.)
    po = loft('pomo', [[(x, y, v) for x, v in sup(0, -2.4, w, h, 2.8, 24, .5)] for y, w, h in ((-61, 11, 14.8), (-64, 12, 15.8), (-74, 11.4, 15.2), (-80, 8.6, 12.4))]); corta(po, tubo('argf', -30, 30, 4.2, 'x', (-72, -2.4), 18)); A.poe(po, 'aco', 'corpo', .8, 34, 2, imp=.9)
    for y in (22, -30):
        for q in (-1, 1): parafuso(A, q * 11.6, y + 1.5, -1.6, 3, q, 'aco', tipo='allen', alto=1.6)
    A.pino('md', 0, 0, 0); A.pino('boca', 0, 188, 0); A.pino('mira', 0, 0, 40); A.pino('janela', 0, 0, 0); A.pino('me', 0, 0, 0)
    A.dec = {'E': [('PRISMA', 120, 11.6, 0.1, 0)] + [('#', [(74 + i * 10, -4.8), (74 + i * 10, -4.8 - (3.4 if i % 5 == 0 else 2))], .55, -1, .9) for i in range(9)] + [(str(i * 5), 74 + i * 50, -11, 3.6, .9) for i in range(2)], 'D': [('#', [(74 + i * 10, -4.8), (74 + i * 10, -4.8 - (3.4 if i % 5 == 0 else 2))], .55, -1, .9) for i in range(9)]}
    return A

def faca():
    """faca de servico: lamina fosca com ponta reforcada, cabo de borracha"""
    A = Arma('faca')
    la = lamina('lam', [(44, 11.6, 1, -11.5, 2.5), (54, 11.8, 1, -11.8, 2.5), (57, 11.9, -2.4, -13.6, 2.5), (90, 12.2, -3, -14.2, 2.5), (125, 12.2, -3, -14.2, 2.45), (146, 12, -3.2, -13.2, 2.4), (160, 8.4, -2.6, -10.2, 2.1), (172, 4.4, -2, -6, 1.6), (180, 1, -1.4, -2.8, .9), (184, -.8, -1.3, -1.8, .35)])
    fu = [prisma('goteira', 'x', [(62, 4.4, 2), (134, 4.4, 2), (138, 7.6, 1.5), (62, 7.6, 1.5)], *sorted((q * 1.7, q * 9)), 3) for q in (-1, 1)]; corta(la, *fu); ds = [prisma('dt', 'x', [(62 + i * 5.4, 9.6), (65 + i * 5.4, 20), (59 + i * 5.4, 20)], -9, 9) for i in range(6)]; corta(la, junta(ds)); pinta(la, 'lamina', lambda p, n: p.z < -3 and p.y > 57); A.poe(la, 'espA', 'corpo', .22, 24, imp=1.5)
    A.poe(prisma('guarda', 'x', [(39, -21, 3), (45, -22, 3), (47, 0), (45, 17, 3), (39, 16, 3), (38, 0)], -8, 8, 4), 'aco', 'corpo', 1.6, 34, 2)
    an = []
    for i in range(15): t = i / 14; y = 39 - t * 98; an.append([(x, y, v) for x, v in sup(0, -1.8 - .5 * math.sin(t * 6), 11.3 + .7 * math.sin(t * 3.14) + .35 * math.cos(t * 44), 15.4 + .8 * math.cos(t * 3.1 * 4), 2.9, 24, .5)])
    A.poe(loft('cabo', an), 'borr', 'corpo', .6, 40, imp=1.1); po = loft('pomo', [[(x, y, v) for x, v in sup(0, -2.2, w, h, 3, 24, .5)] for y, w, h in ((-58, 11.6, 16), (-61, 12.4, 17), (-69, 12, 16.6), (-72, 10.4, 15))]); corta(po, tubo('f', -30, 30, 3.2, 'x', (-65, -8), 16)); A.poe(po, 'poli', 'corpo', .8, 34, imp=.9)
    for q in (-1, 1): pinoredondo(A, q * 11.4, 28, -1.8, 2.6, q, alto=1); pinoredondo(A, q * 11.4, -44, -1.8, 2.6, q, alto=1)
    A.pino('md', 0, 0, 0); A.pino('boca', 0, 182, 0); A.pino('mira', 0, 0, 40); A.pino('janela', 0, 0, 0); A.pino('me', 0, 0, 0); A.dec = {'E': [('SERVICO  BR', 98, 1.2, 3.6, 0)], 'D': []}; return A

def podio():
    """canivete borboleta. talaA = lamina (gira em p1), talaB = segunda tala (gira em p2, presa na lamina). corpo = tala que fica na mao"""
    A = Arma('podio'); YP = 60; Z1, Z2 = 7.2, -7.2
    la = lamina('lam', [(52, 5, 1, -5, 2.1), (56, 10, 1, -10, 2.1), (66, 10.6, 1, -10.4, 2.1), (72, 10.8, -.6, -11.4, 2.1), (100, 11.4, -1.4, -12.4, 2.05), (130, 10.4, -1.6, -12.2, 2.), (148, 7.4, -1.6, -10.2, 1.8), (160, 3.6, -1.4, -6.6, 1.4), (168, -.2, -1.8, -3.4, .8), (171, -2, -2.4, -2.8, .3)])
    fs = [prisma('vz', 'x', [(82 + i * 13, 1.6, 2), (90 + i * 13, 1.6, 2), (93 + i * 13, 6.6, 2), (85 + i * 13, 6.6, 2)], -9, 9, 4) for i in range(4)]; corta(la, junta(fs)); A.poe(la, 'lamina', 'talaA', .22, 24, imp=1.6)
    for z in (-10.5,): A.poe(tubo('kick', -3.4, 3.4, 1.6, 'x', (58, z), 12), 'aco', 'talaA', 0, imp=.6)
    def tala(zc, peca):
        s = 1 if zc > 0 else -1; P = [(YP + 7, zc - 6.4, 5), (YP + 7, zc + 6.4, 5), (40, zc + 6.6, 20), (10, zc + 6.1 + .5 * s, 30), (-30, zc + 6.5, 30), (-62, zc + 6.2, 5), (-66, zc, 4), (-62, zc - 6.2, 5), (-30, zc - 6.5, 30), (10, zc - 6.1 + .5 * s, 30), (40, zc - 6.6, 20)]
        for q in (-1, 1): # duas placas de titanio com janela de carbono
            o = prisma('placa', 'x', P, *sorted((q * 2.6, q * 5.6)), 5); jan = [(44, zc - 3.6, 2), (46, zc + 3.6, 2), (-48, zc + 3.6, 2), (-52, zc - 3.6, 2)]; corta(o, prisma('jj', 'x', jan, *sorted((q * 4.7, q * 9)), 4)); A.poe(o, 'aco', peca, .7, 30, 2, imp=1.2); A.poe(prisma('carb', 'x', [(p[0], p[1], p[2]) for p in jan], *sorted((q * 4.2, q * 5.25)), 4), 'espA', peca, .35, 30, imp=1.3)
            # pesponto vermelho dos dois lados do carbono
            for zz in (zc + 2.5, zc - 2.5):
                l = [torno('pt', [(y, .2), (y + .5, .5), (y + 4.1, .5), (y + 4.6, .2)], 'y', (q * 5.35, zz), 6) for y in [-46 + i * 6.4 for i in range(14)]]; A.poe(junta(l), 'cartucho', peca, 0, imp=.6)
            parafuso(A, q * 5.6, YP, zc, 3.6, q, 'niq', peca, 'torx', 1.3); parafuso(A, q * 5.6, -57, zc, 2.2, q, 'niq', peca, 'torx', .9)
        A.poe(prisma('esp', 'x', [(-34, zc - s * 1 - 4.4, 2), (-34, zc - s * 1 + 4.4, 2), (-61, zc + 4.6, 3), (-61, zc - 4.6, 3)], -2.7, 2.7, 3), 'espA', peca, .3, imp=.7)
    tala(Z1, 'corpo'); tala(Z2, 'talaB'); A.poe(prisma('trinco', 'x', [(-60, Z2 - 5, 1), (-67, Z2 - 4, 2), (-69, Z1 + 4, 2), (-65.6, Z1 + 5, 1), (-65, Z2 + 2, 2), (-60, Z2 + 1, 1)], -2.2, 2.2, 3), 'niq', 'talaB', .5, imp=.7)
    A.pivo('talaA', 0, YP, Z1); A.pivo('talaB', 0, YP, Z2); A.pino('md', 0, 0, 0); A.pino('boca', 0, 168, 0); A.pino('mira', 0, 0, 40); A.pino('janela', 0, 0, 0); A.pino('me', 0, 0, 0); A.dec = {'E': [('07', 74, 4, 5, .9)], 'D': [('PODIO', 82, -3.2, 4, 0)]}; return A

def _espoleta(A, zt, r, cor='aco', lev=62):
    """cabeca, alavanca, pino e argola; zt = topo do corpo"""
    A.poe(torno('gola', [(zt - 1, r * .78), (zt + 3, r * .74), (zt + 5, r * .5), (zt + 11, r * .5)], 'z', (0, 0), 18), cor, 'corpo', .3, 30, imp=.7); A.poe(prisma('cab', 'x', [(-9, zt + 9, 1), (9, zt + 9, 1), (11, zt + 13, 1.5), (11, zt + 22, 2), (-2, zt + 24, 3), (-10, zt + 20, 3)], -6.4, 6.4, 3), cor, 'corpo', .7, 32, 2)
    P = [(-10, zt + 25.4), (12, zt + 25, 5), (17.5, zt + 18, 6), (r + 5.4, zt - 6, 12), (r + 3.6, zt - lev + 6, 4), (r + 6, zt - lev), (r + 4.6, zt - lev - .6), (r + 1.6, zt - lev + 6, 4), (r + 3.4, zt - 6, 12), (15.4, zt + 17.4, 5), (11, zt + 22.6, 4), (-10, zt + 23.4)]; A.poe(prisma('alav', 'x', P, -5.6, 5.6, 4), 'alum', 'alavanca', .4, 36); A.pivo('alavanca', 0, -9, zt + 24)
    A.poe(torno('pino', [(-9.5, .9), (-9, 1.2), (10.4, 1.2)], 'x', (3, zt + 16.6), 8), 'niq', 'argola', 0, imp=.6)
    an = []; N, R = 24, 11.5
    for i in range(N): a = 2 * math.pi * i / N; c = (-11.4 - .22 * R * (1 - math.cos(a)), 3 + R * math.sin(a), zt + 16.6 - R + R * math.cos(a)); an.append([(c[0] + 1.05 * math.cos(b), c[1] + 1.05 * math.sin(b) * math.sin(a), c[2] + 1.05 * math.sin(b) * math.cos(a)) for b in [2 * math.pi * k / 7 for k in range(7)]])
    o = loft('argola', an + [an[0]], False); A.poe(o, 'niq', 'argola', 0, imp=.8); A.pivo('argola', -11, 3, zt + 16.6)
    A.pino('md', 0, 0, 0); A.pino('argola', -14, 3, zt + 5); A.pino('boca', 0, 0, zt); A.pino('mira', 0, 0, zt); A.pino('janela', 0, 0, 0); A.pino('me', -14, 3, zt + 5)

def frag():
    A = Arma('frag'); c = torno('corpo', [(-34, 12), (-32, 17), (-24, 25), (-12, 29.6), (0, 30.6), (12, 29), (22, 24), (28, 18), (30, 15)], 'z', (0, 0), 32); cs = [torno('s', [(z - 1.1, 40), (z - .5, 26 - abs(z) * .12 + 1.4), (z + .5, 26 - abs(z) * .12 + 1.4), (z + 1.1, 40)], 'z', (0, 0), 32) for z in (-13, 0, 13)]
    for k in range(8): cs.append(gira(caixa('v', 27.4, 40, -.9, .9, -24, 21), 'z', k * 45 + 22.5))
    for s in cs[:3]:
        b = bmesh.new(); b.from_mesh(s.data); b.free()
    # sulcos: aneis largos subtraidos
    for z in (-13, 0, 13): R = 30.6 * math.sqrt(max(.1, 1 - (z / 36) ** 2)); a = torno('a', [(z - 1.2, 44), (z + 1.2, 44)], 'z', (0, 0), 32); corta(a, torno('a2', [(z - 3, R - 1.7), (z + 3, R - 1.7)], 'z', (0, 0), 32)); corta(c, a)
    for s in cs[:3]: bpy.data.objects.remove(s)
    corta(c, junta(cs[3:])); A.poe(c, 'espB', 'corpo', .7, 26, 1, imp=1.2); A.poe(torno('faixa', [(24.6, 21.5), (26, 21.2), (28.4, 18.6), (29.4, 17)], 'z', (0, 0), 28), 'amar', 'corpo', 0, imp=.6); _espoleta(A, 30, 17, lev=58); A.mats = {'espB': [.046, .058, .040, 0, .56, 1, 22, .8, .5]}; A.dec = {'E': [('FRAG', 0, 6.4, 5, .9)], 'D': [('MZ 03', 0, 6.4, 5, .9)]}; return A

def fumaca():
    A = Arma('fumaca'); c = torno('corpo', [(-58, 27), (-57, 29), (-54, 29), (-53, 27.6), (-20, 27.6), (-19, 28.6), (-16.5, 28.6), (-15.5, 27.6), (33, 27.6), (34, 28.6), (36.5, 28.6), (37.5, 27.6), (44, 27.4), (50, 22), (51, 18)], 'z', (0, 0), 32); fs = [gira(torno('f', [(18, 2.6), (40, 2.6)], 'x', (0, 47), 10), 'z', k * 45) for k in range(8)]; corta(c, junta(fs)); A.poe(c, 'espB', 'corpo', .3, 36, imp=1.1); A.poe(torno('faixa', [(6, 27.7), (6.2, 27.95), (15.8, 27.95), (16, 27.7)], 'z', (0, 0), 32), 'branco', 'corpo', 0, imp=.8); _espoleta(A, 50, 18, lev=74); A.mats = {'espB': [.085, .098, .098, .1, .5, 1, 22, .6, .6]}; A.dec = {'E': [('FUMACA', 0, 24, 6.5, .9), ('MZ 11', 0, -4, 5, .9)], 'D': [('FUMACA', 0, 24, 6.5, .9)]}; return A

def luz():
    A = Arma('luz'); ex = [(26 * math.cos(math.radians(60 * k + 30)), 26 * math.sin(math.radians(60 * k + 30)), 3) for k in range(6)]; c = prisma('corpo', 'z', ex, -46, 40, 3); corta(c, torno('oco', [(-50, 19.5), (44, 19.5)], 'z', (0, 0), 24)); fs = []
    for k in range(6):
        for z in (-32, -14.5, 3, 20.5): fs.append(gira(torno('f', [(10, 6.2), (40, 6.2)], 'x', (0, z), 14), 'z', 60 * k))
    corta(c, junta(fs)); A.poe(c, 'espA', 'corpo', .7, 30, imp=1.1); A.poe(torno('miolo', [(-45, 18.5), (39, 18.5)], 'z', (0, 0), 20), 'niq', 'corpo', 0, imp=.8)
    for z in (-46, 38): A.poe(prisma('tp', 'z', [(p[0] * 1.06, p[1] * 1.06, 3) for p in ex], z - 2, z + 4, 3), 'aco', 'corpo', 1., 30, 2, imp=.8)
    _espoleta(A, 42, 18, lev=70); A.dec = {'E': [], 'D': []}; return A
