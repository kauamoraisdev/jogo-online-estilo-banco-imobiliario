"""Armas longas. Medidas em mm; origem = vao da mao direita no punho; y = frente. Pecas comuns viram funcoes para a familia ter a mesma cara."""
from armas_base import *

def oct_(w, z0, z1, cs=7, ci=7, cw=None):
    """secao de 8 lados (x,z): meia largura w, de z0 a z1, chanfro em cima cs e embaixo ci"""
    cw = cw or cs; return [(-w + ci, z0), (w - ci, z0), (w, z0 + ci), (w, z1 - cs), (w - cw, z1), (-w + cw, z1), (-w, z1 - cs), (-w, z0 + ci)]

def punho(A, y0, z0, comp, incl=.42, w=13.5, h=20.5, mat='poli', dedos=True, imp=1.1, n=24, tam=True):
    """punho de pistola: y0 = costas do punho no topo"""
    an = []; K = 11
    for k in range(K):
        t = k / (K - 1); z = z0 - comp * t; hh = h * (1 + .06 * math.sin(t * 3.0)) + (1.1 * math.cos(t * 3 * 2 * math.pi) if dedos and .1 < t < .95 else 0) * .5; yc = y0 + h - comp * t * incl; ww = w * (1 + .07 * math.sin(t * math.pi)) - (1 if k == 0 else 0); e = 2.7 + .8 * t
        an.append([(x, y, z + (y - yc) * -incl * .5) for x, y in sup(0, yc, ww, hh, e, n, .5)])
    A.poe(loft('punho', an), mat, 'corpo', .6, 40, imp=imp)
    if tam: # tampa de baixo
        t = 1; z = z0 - comp; yc = y0 + h - comp * incl; A.poe(loft('ptampa', [[(x, y, zz + (y - yc) * -incl * .5) for x, y in sup(0, yc + dy, w * f, h * f, 3.5, n, .5)] for zz, f, dy in ((z + .5, 1.03, 0), (z - 4.5, 1.05, -1.6), (z - 6, .98, -2.2))]), 'borr', 'corpo', .4, 40, imp=.6)
    for q in (-1, 1): # talas asperas
        o = prisma('ptala', 'x', [(y0 + 5 - 12 * incl, z0 - 12, 6), (y0 + h * 2 - 8 - 12 * incl, z0 - 14, 7), (y0 + h * 2 - 7 - comp * .52 * incl, z0 - comp * .52, 14), (y0 + h * 2 - 8 - comp * .86 * incl, z0 - comp * .86, 7), (y0 + 5 - comp * .86 * incl, z0 - comp * .84, 7), (y0 + 6 - comp * .5 * incl, z0 - comp * .5, 12)], 0, 1.3, 5)
        for v in o.data.vertices: t = min(1, max(0, (z0 - v.co.z / MM) / comp)); v.co.x = q * (v.co.x + (w * (1 + .07 * math.sin(t * math.pi)) - .55) * MM)
        if q < 0: o.data.flip_normals()
        A.poe(o, 'borr', 'corpo', .5, 40, imp=1.2)

def guardamato(A, y0, y1, z0, fundo, w=5.6, mat='alum', esp=3.4, imp=1.):
    """aro do gatilho: por dentro vai de y0 a y1; z0 = fundo da caixa; fundo = profundidade"""
    g = prisma('gmato', 'x', [(y0 - esp, z0 + 1), (y0 - esp + 1, z0 - fundo * .7, 6), (y0 + 5, z0 - fundo - esp, 9), (y1 - 12, z0 - fundo - esp, 12), (y1 + esp, z0 - fundo * .45, 10), (y1 + esp + 2, z0 + 1)], -w, w, 6)
    corta(g, prisma('v', 'x', [(y0, z0 + 3), (y0, z0 - fundo * .6, 5), (y0 + 6, z0 - fundo, 7), (y1 - 13, z0 - fundo, 10), (y1, z0 - fundo * .42, 8), (y1, z0 + 3)], -20, 20, 6)); A.poe(g, mat, 'corpo', .8, 40, 1, imp=imp)

def gatilho(A, y, z, alt=25, w=3.6, mat='aco', reto=False):
    """gatilho curvo: face da frente em y no meio; pivo em (y+4, z)"""
    s = [(6, 3, 3.4), (0, .6, 3.2), (-7, -1.6, 2.9), (-14, -1.6, 2.6), (-20, .8, 2.2), (-alt + 1, 3.2, 1.7)] if not reto else [(6, 1, 3.2), (0, 0, 3), (-9, -.4, 2.8), (-17, -.4, 2.6), (-alt + 2, 0, 2.2)]
    A.poe(loft('gat', [[(x, yy + y + 2 + dy, z + zz) for x, yy in sup(0, 0, w, h, 3, 12, .5)] for zz, dy, h in s]), mat, 'gatilho', .3, 40, imp=1.1); A.pivo('gatilho', 0, y + 4, z + 3)

def pente(A, y0, y1, zt, comp, curva=0., w=11, mat='poli', nerv=6, tubo=None, vai=1, zboca=None, bala=True):
    """carregador de caixa. y0..y1 = profundidade no topo; zt = topo (dentro da arma); curva = giro total em graus para a frente; nerv = nervuras"""
    h = (y1 - y0) / 2; yc = (y0 + y1) / 2; K = 14; an = []; ax = []; y, z, t = yc, zt, 0.; ds = comp / (K - 1)
    for k in range(K):
        ax.append((y, z, t)); c, s = math.cos(t), math.sin(t); an.append([(x, y + v * c, z + v * s) for x, v in sup(0, 0, w, h, 6, 20, .5)]); f = min(1, max(0, (k - 2) / (K - 3))); t = math.radians(curva) * f; y += math.sin(t) * ds; z -= math.cos(t) * ds
    A.poe(loft('pcorpo', an), mat, 'pente', .5, 42, imp=1.05)
    # nervuras em volta, so na parte que aparece
    zb = zboca if zboca is not None else zt - 40
    for i in range(nerv):
        q = .36 + (i + .5) / nerv * .56; k = q * (K - 1); j = int(k); f = k - j; Y, Z, T = (ax[j][m] * (1 - f) + ax[min(K - 1, j + 1)][m] * f for m in range(3)); c, s = math.cos(T), math.sin(T)
        A.poe(loft('pn', [[(x, Y + v * c - s * -d, Z + v * s - c * d) for x, v in sup(0, 0, w * 1 + e, h + e, 6, 16, .5)] for d, e in ((-2.4, -.2), (-1.5, .95), (1.5, .95), (2.4, -.2))], False), mat, 'pente', 0, imp=.7)
    Y, Z, T = ax[-1]; c, s = math.cos(T), math.sin(T); A.poe(loft('pbase', [[(x, Y + v * c + s * d, Z + v * s - c * d) for x, v in sup(0, 0, w + e, h + e, 5, 20, .5)] for d, e in ((-3, 1.6), (0, 2.6), (7, 2.6), (9, 1.2))]), mat if mat != 'aco' else 'poli', 'pente', .5, 40, imp=.8)
    A.poe(loft('plabio', [[(x, v + yc, zz) for x, v in sup(0, 0, ww, hh, 5, 16, .5)] for zz, ww, hh in ((zt - 1, w - .3, h - .3), (zt + 5, w - .8, h - 1), (zt + 8, w * .62, h - 3))]), 'aco', 'pente', .3, imp=.5)
    if bala:
        L = h * 1.7; b = torno('pbala', [(yc - h + 3, 4.7), (yc - h + 4, 4.8), (yc - h + L * .66, 4.75), (yc - h + L * .72, 3), (yc - h + L * .8, 2.9), (yc - h + L * .92, 1.8), (yc - h + L, .5)], 'y', (1.5, zt + 9.5), 14); pinta(b, 'cobre', lambda p, n: p.y > yc - h + L * .77); A.poe(b, 'lat', 'pente', 0, imp=.4)
    A.pivo('pente', 0, yc, zt)

def guardamao(A, y0, y1, w, z0, z1, mat='alum', par=2.4, jan=(5, 34, 9, 7), ch=8, baixo=True, imp=1.):
    """guarda-mao vazado de 8 lados. jan = (quantas, comprimento, altura, intervalo)"""
    o = prisma('gm', 'y', oct_(w, z0, z1, ch, ch), y0, y1); corta(o, prisma('gmi', 'y', oct_(w - par, z0 + par, z1 - par, ch - 1, ch - 1), y0 + 4, y1 + 9)); n, c, a, g = jan; t = n * c + (n - 1) * g; s = y0 + (y1 - y0 - t) / 2; zc = (z0 + z1) / 2; cs = []
    for i in range(n):
        a0 = s + i * (c + g); cs.append(prisma('j', 'x', [(a0, zc - a / 2, 3), (a0 + c - 5, zc - a / 2, 3), (a0 + c, zc + a / 2, 3), (a0 + 5, zc + a / 2, 3)], -60, 60, 2))
        if baixo: cs.append(prisma('j2', 'z', [(-a / 2, a0 + 2, 3), (a / 2, a0 + 2, 3), (a / 2, a0 + c - 2, 3), (-a / 2, a0 + c - 2, 3)], z0 - 20, zc, 1))
        for q in (-1, 1): cs.append(gira(prisma('j3', 'x', [(a0 + 4, -3.1, 3), (a0 + c - 6, -3.1, 3), (a0 + c - 2, 3.1, 3), (a0 + 8, 3.1, 3)], 0, 60, 2), 'y', -45 if q > 0 else -135)); move(cs[-1], q * (w - ch / 2 - 6), 0, z1 - ch / 2 - 6)
    corta(o, *cs[:1]) if len(cs) == 1 else corta(o, junta(cs)); A.poe(o, mat, 'corpo', .6, 30, imp=imp); return o

def freio(A, y, z, r=11, comp=46, mat='aco', jan=3, rb=5):
    """quebra-chamas com fendas"""
    o = torno('freio', [(y, r - 2), (y + 1.5, r), (y + comp - 2, r), (y + comp, r - 1.8), (y + comp, rb + .8), (y + comp - 5, rb), (y + comp - 14, rb - .4)], 'y', (0, z), 20); cs = []
    for i in range(jan): cs.append(caixa('f', -40, 40, y + 11 + i * 10, y + 16 + i * 10, z - 2.6, z + 40 if False else z + 3.4))
    for i in range(jan): cs.append(caixa('f', -2.8, 2.8, y + 11 + i * 10, y + 16 + i * 10, z + 1, z + 40))
    corta(o, junta(cs)); A.poe(o, mat, 'corpo', .4, 30, imp=.8); A.poe(torno('fp', [(y - 3, r - 2.6), (y - 2, r - 1.4), (y + .2, r - 1.4)], 'y', (0, z), 6), mat, 'corpo', .3, imp=.5); f = torno('alma', [(y + comp - 14, rb - .5), (y + comp - 13.6, 0.1)], 'y', (0, z), 14); A.poe(f, 'furo', 'corpo', 0, imp=.2)

def alca(A, y, zr, zm, ri=5.2, re=7.4, mat='aco'):
    """alca de mira traseira: anel. zr = topo do trilho; zm = altura da linha de mira"""
    b = prisma('abase', 'y', [(-11.5, zr - 3), (11.5, zr - 3), (12.5, zr), (11.5, zr + 4), (7, zr + 6.5), (-7, zr + 6.5), (-11.5, zr + 4), (-12.5, zr)], y - 12, y + 12); A.poe(b, mat, 'corpo', .5)
    for q in (-1, 1): # orelhas
        A.poe(prisma('ao', 'x', [(y - 6, zr + 4), (y + 8, zr + 4), (y + 4, zm - 6, 3), (y + 2.5, zm + 3, 2), (y - 3, zm + 3, 2), (y - 5, zm - 8, 3)], *sorted((q * 9.2, q * 11.6)), 3), mat, 'corpo', .5, imp=1.1)
    an = torno('anel', [(y - 2.2, ri + .7), (y - 2.2, re - .5), (y - 1.6, re), (y + 1.6, re), (y + 2.2, re - .5), (y + 2.2, ri + .7), (y + 1.2, ri), (y - 1.2, ri), (y - 2.2, ri + .7)], 'y', (0, zm), 32); 
    b = bmesh.new(); b.from_mesh(an.data); bmesh.ops.delete(b, geom=[f for f in b.faces if len(f.verts) > 8], context='FACES'); b.to_mesh(an.data); b.free(); A.poe(an, mat, 'corpo', 0, imp=1.5)
    A.poe(prisma('ahaste', 'y', [(-5.5, zr + 6), (5.5, zr + 6), (3.6, zm - re + 1.2), (-3.6, zm - re + 1.2)], y - 1.9, y + 1.9), mat, 'corpo', .4)
    A.poe(torno('abot', [(11.4, 5), (15.4, 5), (16, 4.4)], 'x', (y, zr + 9), 14), mat, 'corpo', 0, imp=.7)

def massa(A, y, zr, zm, abre=10.5, mat='aco', cor='amar', larg=1.35):
    b = prisma('mbase', 'y', [(-11, zr - 3), (11, zr - 3), (12, zr), (10, zr + 5), (5, zr + 8), (-5, zr + 8), (-10, zr + 5), (-12, zr)], y - 10, y + 10); A.poe(b, mat, 'corpo', .5, imp=.8)
    for q in (-1, 1): # asas curvas de protecao
        P = [(q * 5, zr + 5), (q * 10, zr + 7), (q * abre, zm - 7), (q * (abre + .3), zm + 1), (q * (abre - 2.6), zm + 7.5), (q * (abre - 4.2), zm + 7), (q * (abre - 1.7), zm + .6), (q * (abre - 2), zm - 6.4), (q * 6.6, zr + 11)]; o = prisma('masa', 'y', P if q > 0 else P[::-1], y - 6, y + 5); A.poe(o, mat, 'corpo', .4, imp=1.1)
    A.poe(prisma('mposte', 'x', [(y - 3, zr + 6), (y + 3, zr + 6), (y + 1.6, zm - 4), (y + 1.3, zm), (y - 1.3, zm), (y - 1.6, zm - 4)], -larg, larg), mat, 'corpo', .15, imp=1.4)
    A.poe(prisma('mcor', 'x', [(y - 1.75, zm - 3.4), (y - 1.4, zm - 3.4), (y - 1.32, zm - .5), (y - 1.5, zm - .5)], -larg * .62, larg * .62), cor, 'corpo', 0, imp=1.4)

def seletor(A, x, y, z, lados=(-1, 1)):
    for q in lados:
        o = torno('sel', [(0, 6), (2.4, 6), (3, 5.2)], 'x', (y, z), 18); p = prisma('selb', 'x', [(y - 3, z - 4.5), (y + 3, z - 4.5), (y + 19, z - 2.6, 2), (y + 20, z + 2, 2), (y + 3, z + 4.6)], 1.2, 4.4, 3)
        for k in (o, p):
            for v in k.data.vertices: v.co.x = q * (v.co.x + x * MM)
            if q < 0: k.data.flip_normals()
            A.poe(k, 'aco', 'seletor', .4 if k is p else 0, imp=1.2)
    A.pivo('seletor', 0, y, z)

def serra4():
    A = Arma('serra4'); zc = 42; ZR = 60
    # ---- caixa superior ----
    up = prisma('sup', 'y', oct_(17.2, 27, 61.5, 9, 5, 7), -44, 158); corta(up, prisma('jan', 'y', [(9, 33), (40, 33), (40, 51.5), (12, 51.5)], 70, 124)); corta(up, prisma('fenda', 'x', [(92, 48.6, 2.6), (170, 48.6), (170, 54.4), (92, 54.4, 2.6)], -40, -9, 3)); corta(up, prisma('rib', 'x', [(-60, 24), (-60, 70), (-38, 70), (-46, 24)], -40, 40))
    for q in (-1, 1): corta(up, prisma('reb', 'x', [(-24, 39, 2), (58, 39, 2), (62, 46.5, 2), (-20, 46.5, 2)], *sorted((q * 16.2, q * 40)), 3))
    A.poe(up, 'espA', 'corpo', .7, 30, imp=1.15)
    # ferrolho visto pela janela
    bo = torno('bolt', [(66, 12.8), (124, 12.8), (126, 11)], 'y', (0, zc), 20); corta(bo, caixa('bc', 5, 30, 98, 118, zc - 5, zc + 30)); A.poe(bo, 'niq', 'ferrolho', .4, 30, imp=.9); A.pivo('ferrolho', 0, 100, zc)
    ta = prisma('tampa', 'x', [(72, 0, 1), (122, 0, 1), (122, 17, 2), (72, 17, 2)], 0, 1.5, 2); gira(ta, 'y', 162); move(ta, 17.6, 0, 33.5); A.poe(ta, 'aco', 'tampa', .3, imp=.8); A.pivo('tampa', 17.6, 97, 33.5); A.poe(tubo('tpino', 70, 124, 1.5, c=(17.8, 33), n=8), 'aco', 'corpo', 0, imp=.5)
    A.poe(prisma('defl', 'z', [(16, 48), (22.5, 60, 2), (22.5, 66, 2), (16, 68)], 37, 53, 3), 'espA', 'corpo', .8)
    # ---- caixa inferior ----
    lo = prisma('inf', 'x', [(-46, 27.5), (-46, 12, 6), (-34, 3, 8), (0, 1, 6), (90, 0), (93, -20, 3), (96, -35, 2), (152, -35, 3), (153, 14, 4), (158, 22), (158, 27.5)], -13.2, 13.2, 5); A.poe(lo, 'alum', 'corpo', 1.3, 36, 2, imp=1.15)
    mw = prisma('boca', 'x', [(91, 19, 4), (91.5, -18, 3), (94, -37.5, 3), (153.5, -37.5, 3), (155, 19, 4)], -16.2, 16.2, 4); corta(mw, prisma('bo2', 'z', [(-11.8, 97.5, 2), (11.8, 97.5, 2), (11.8, 150, 2), (-11.8, 150, 2)], -60, 10, 3))
    for i in range(4):
        for q in (-1, 1): corta(mw, prisma('est', 'x', [(103 + i * 11, -27, 1.6), (107 + i * 11, -27, 1.6), (109 + i * 11, 8, 1.6), (105 + i * 11, 8, 1.6)], *sorted((q * 15.2, q * 30)), 3))
    A.poe(mw, 'espA', 'corpo', 1., 34, 1, imp=1.15)
    # ---- comandos ----
    seletor(A, 13.4, 14, 16); guardamato(A, 38, 88, 2, 24, 5.8, 'alum'); gatilho(A, 59, 3)
    A.poe(prisma('retem', 'x', [(82, 9, 2), (90, 8, 2), (92, 24, 3), (84, 26, 3)], -20.2, -13.2, 3), 'aco', 'corpo', .6, imp=1.1); A.poe(torno('bpente', [(13, 5.4), (16.6, 5.4), (17.4, 4.6)], 'x', (80, 12), 18), 'aco', 'corpo', 0)
    for y, z in ((-34, 18), (150, 21)):
        for q in (-1, 1): pinoredondo(A, q * (13.2 if y < 0 else 15.8), y, z, 3.4, q, alto=.9)
    for y, z in ((40, 20), (64, 21)):
        for q in (-1, 1): pinoredondo(A, q * 13.2, y, z, 2, q)
    # alavanca de manejo do lado esquerdo
    al = torno('alav', [(-15, 4.4), (-19, 4.4), (-20, 6.4), (-34, 7), (-36, 6)], 'x', (163, 51.5), 16); A.poe(al, 'aco', 'alavanca', .3, 40, imp=1.3); A.poe(prisma('alavb', 'x', [(150, 49.2, 1), (172, 49.2, 1), (172, 53.8, 1), (150, 53.8, 1)], -17.4, -14, 2), 'aco', 'alavanca', .3); A.pivo('alavanca', 0, 163, 51.5)
    # ---- guarda-mao, trilho, cano ----
    guardamao(A, 158.6, 402, 20.5, 21, 62.5, 'alum', 2.6, (5, 36, 9.5, 8), 9)
    A.poe(prisma('anelgm', 'y', oct_(21.6, 20, 62.5, 9.5, 9.5), 158, 170), 'espA', 'corpo', .8); A.poe(prisma('anelgm2', 'y', oct_(21.2, 20.4, 62.5, 9.3, 9.3), 394, 403), 'aco', 'corpo', .8, imp=.8)
    zt = trilho(A, -36, 402, ZR, 'alum', imp=.95)
    A.poe(torno('cano', [(158, 11), (300, 10), (302, 8.6), (470, 8.2), (471, 7.4), (482, 7.4)], 'y', (0, zc), 20), 'aco', 'corpo', 0, imp=.6); A.poe(torno('gas', [(160, 4), (330, 4)], 'y', (0, 55), 10), 'aco', 'corpo', 0, imp=.3); A.poe(prisma('bloco', 'y', [(-10, 32), (10, 32), (10, 48), (6, 58), (-6, 58), (-10, 48)], 322, 346), 'aco', 'corpo', .7, imp=.4)
    freio(A, 480, zc, 11.2, 48)
    # apoio de mao inclinado
    A.poe(prisma('apoio', 'x', [(292, 22), (300, 3, 5), (314, -2, 5), (330, 10, 10), (346, 22)], -8.5, 8.5, 5), 'poli', 'corpo', 1.6, 36, 2)
    # ---- punho, tubo e coronha ----
    punho(A, -4, 4, 98, .44)
    A.poe(torno('tubo', [(-46, 17), (-52, 17), (-53, 14.6), (-206, 14.6), (-208, 13)], 'y', (0, 40), 20), 'alum', 'corpo', 0, imp=.6)
    co = prisma('cor', 'x', [(-108, 58, 4), (-106, 26, 6), (-150, 22, 14), (-222, -34, 14), (-272, -58, 8), (-284, -56, 6), (-284, 62, 6), (-240, 63, 20)], -15.5, 15.5, 5); corta(co, prisma('cv', 'x', [(-168, 18, 6), (-226, -22, 8), (-262, -36, 8), (-264, 14, 8)], -40, 40, 5)); A.poe(co, 'poli', 'corpo', 2, 36, 2, imp=.7)
    A.poe(prisma('sola', 'x', [(-283, 62, 4), (-283, -59, 5), (-296, -56, 6), (-298, 58, 8)], -14.6, 14.6, 4), 'borr', 'corpo', 1.6, 36, 2, imp=.5); A.poe(prisma('coral', 'x', [(-140, 24), (-136, 12, 3), (-158, 8, 3), (-172, 18)], -5, 5, 3), 'poli', 'corpo', .6, imp=.5)
    # ---- carregador e miras ----
    pente(A, 98.5, 149.5, 0, 172, 17, 11.2, 'espB', 7); ZM = zt + 35
    alca(A, -20, zt, ZM, 5.6, 7.6); massa(A, 384, zt, ZM)
    A.pino('boca', 0, 530, zc); A.pino('janela', 18, 98, 43); A.pino('mira', 0, -20, ZM); A.pino('massa', 0, 384, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 250, 21); A.pino('alav', -28, 163, 51.5); A.pino('coronha', 0, -297, 6); A.curso = 62; A.extra = {'alav': .072}
    A.dec = {'E': [('SERRA-4', 40, 33.4, 7, 0), ('CAL 5,56   BR 0042', 10, 23.4, 4, 0), ('SEG', 30, 9, 3.4, 1), ('TIRO', 14, 26.5, 3.4, 1), ('RAJ', -8, 16, 3.4, 1)], 'D': [('TERMINAL BRUMA', 20, 33.4, 5, 0), ('LOTE 07', 124, -12, 5, 0)]}
    return A
