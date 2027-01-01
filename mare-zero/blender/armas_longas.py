"""Armas longas. Medidas em mm; origem = vao da mao direita no punho; y = frente. Pecas comuns viram funcoes para a familia ter a mesma cara."""
from armas_base import *
from armas_base import _ob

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

def alca(A, y, zr, zm, ri=7.4, re=9.0, mat='aco'):
    """alca de mira traseira em V: anel grande e fino seguro por dois bracos abertos. Embaixo do anel nao ha haste: a metade de baixo do alvo fica livre. zr = topo do trilho; zm = linha de mira"""
    ri, re = 7.4, 9.0
    b = prisma('abase', 'y', [(-11.5, zr - 3), (11.5, zr - 3), (12.5, zr), (13.4, zr + 4), (10.6, zr + 6.4), (6.5, zr + 3.2), (-6.5, zr + 3.2), (-10.6, zr + 6.4), (-13.4, zr + 4), (-12.5, zr)], y - 10, y + 10); A.poe(b, mat, 'corpo', .5)
    for q in (-1, 1): # bracos: sobem abertos e abracam o anel pelos lados
        P = [(q * 10.2, zr + 4), (q * 13.2, zr + 4), (q * 13., zm - 9), (q * 11.4, zm - 1.5), (q * 10.2, zm + 2.2), (q * 8.5, zm + 2.2), (q * 8.5, zm - 2.4), (q * 10.2, zm - 9.5)]; o = prisma('ao', 'y', P if q > 0 else P[::-1], y - 3.4, y + 3.4); A.poe(o, mat, 'corpo', .5, imp=1.2)
        A.poe(prisma('aop', 'x', [(y - 9, zr + 5), (y + 9, zr + 5), (y + 3.4, zr + 17, 4), (y - 3.4, zr + 17, 4)], *sorted((q * 10.8, q * 12.7)), 3), mat, 'corpo', .4, imp=.8)
    an = torno('anel', [(y - 1.9, ri + .5), (y - 1.9, re - .5), (y - 1.3, re), (y + 1.3, re), (y + 1.9, re - .5), (y + 1.9, ri + .5), (y + 1., ri), (y - 1., ri), (y - 1.9, ri + .5)], 'y', (0, zm), 36)
    b = bmesh.new(); b.from_mesh(an.data); bmesh.ops.delete(b, geom=[f for f in b.faces if len(f.verts) > 8], context='FACES'); b.to_mesh(an.data); b.free(); A.poe(an, mat, 'corpo', 0, imp=1.5)
    A.poe(torno('abot', [(12.6, 4.6), (16.4, 4.6), (17, 4)], 'x', (y, zr + 9), 14), mat, 'corpo', 0, imp=.7)

def massa(A, y, zr, zm, abre=10.5, mat='aco', cor='amar', larg=1.35):
    b = prisma('mbase', 'y', [(-11, zr - 3), (11, zr - 3), (12, zr), (10, zr + 4), (5, zr + 6), (-5, zr + 6), (-10, zr + 4), (-12, zr)], y - 10, y + 10); A.poe(b, mat, 'corpo', .5, imp=.8)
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

def corpo_oct(nome, secs, cs=9, ci=9):
    """tronco de 8 lados com secoes (y, meia largura, z0, z1)"""
    return loft(nome, [[(x, y, z) for x, z in oct_(w, z0, z1, cs, ci)] for y, w, z0, z1 in secs])

def serra4():
    """Fuzil da casa. Tracos proprios: linha de cima unica ate a sola, coronha em arco de serra (viga + tirante diagonal aberto), guarda-mao barrigudo que afina para a frente com rasgos longos inclinados e bico em bisel, carregador reto em cunha com base diagonal"""
    A = Arma('serra4'); zc = 42; ZR = 58
    # ---- caixa unica: comeca reta na frente e desce em rampa atras ----
    up = prisma('sup', 'y', oct_(17.2, 26, 59.5, 8, 5, 8), -70, 160); corta(up, prisma('jan', 'y', [(9, 33), (40, 33), (40, 51.5), (12, 51.5)], 70, 124)); corta(up, prisma('fenda', 'x', [(92, 48.6, 2.6), (170, 48.6), (170, 54.4), (92, 54.4, 2.6)], -40, -9, 3)); corta(up, prisma('rib', 'x', [(-90, 20), (-90, 38), (-56, 24)], -40, 40))
    for q in (-1, 1): corta(up, prisma('reb', 'x', [(-46, 37, 2), (52, 37, 2), (60, 46.5, 2), (-36, 46.5, 2)], *sorted((q * 16.2, q * 40)), 3))
    A.poe(up, 'espA', 'corpo', .7, 30, imp=1.15)
    # ferrolho visto pela janela
    bo = torno('bolt', [(66, 12.8), (124, 12.8), (126, 11)], 'y', (0, zc), 20); corta(bo, caixa('bc', 5, 30, 98, 118, zc - 5, zc + 30)); A.poe(bo, 'niq', 'ferrolho', .4, 30, imp=.9); A.pivo('ferrolho', 0, 100, zc)
    ta = prisma('tampa', 'x', [(72, 0, 1), (122, 0, 1), (122, 17, 2), (72, 17, 2)], 0, 1.5, 2); gira(ta, 'y', 162); move(ta, 17.6, 0, 33.5); A.poe(ta, 'aco', 'tampa', .3, imp=.8); A.pivo('tampa', 17.6, 97, 33.5); A.poe(tubo('tpino', 70, 124, 1.5, c=(17.8, 33), n=8), 'aco', 'corpo', 0, imp=.5)
    # ---- caixa inferior: barriga em rampa ate a boca do carregador ----
    lo = prisma('inf', 'x', [(-58, 27), (-50, 10, 8), (-34, 3, 8), (0, 1, 6), (88, 0, 3), (93, -14, 5), (158, -26, 5), (160, 8, 4), (160, 27)], -13.2, 13.2, 5); A.poe(lo, 'alum', 'corpo', 1.3, 36, 2, imp=1.15)
    mw = prisma('boca', 'x', [(90, 19, 4), (90.5, -14, 4), (158.5, -29, 4), (160, 19, 4)], -16.4, 16.4, 4); corta(mw, prisma('bo2', 'z', [(-11.9, 97, 2), (11.9, 97, 2), (11.9, 152, 2), (-11.9, 152, 2)], -60, 10, 3))
    for q in (-1, 1): corta(mw, prisma('est', 'x', [(100, -8, 2.5), (150, -19, 2.5), (150, 8, 5), (112, 8, 5)], *sorted((q * 15.3, q * 30)), 3)) # um rebaixo grande em trapezio
    A.poe(mw, 'espA', 'corpo', 1., 34, 1, imp=1.15)
    # ---- comandos ----
    seletor(A, 13.4, 14, 16); guardamato(A, 38, 88, 2, 24, 5.8, 'alum'); gatilho(A, 59, 3)
    A.poe(prisma('retem', 'x', [(80, 9, 2), (88, 8, 2), (90, 24, 3), (82, 26, 3)], -18.4, -13.2, 3), 'aco', 'corpo', .6, imp=1.1); A.poe(torno('bpente', [(13, 5.4), (16.6, 5.4), (17.4, 4.6)], 'x', (79, 12), 18), 'aco', 'corpo', 0)
    for y, z in ((-44, 18), (152, 14)):
        for q in (-1, 1): pinoredondo(A, q * (13.2 if y < 0 else 16.2), y, z, 3.4, q, alto=.9)
    for y, z in ((40, 20), (64, 21)):
        for q in (-1, 1): pinoredondo(A, q * 13.2, y, z, 2, q)
    al = torno('alav', [(-15, 4.4), (-19, 4.4), (-20, 6.4), (-34, 7), (-36, 6)], 'x', (163, 51.5), 16); A.poe(al, 'aco', 'alavanca', .3, 40, imp=1.3); A.poe(prisma('alavb', 'x', [(150, 49.2, 1), (172, 49.2, 1), (172, 53.8, 1), (150, 53.8, 1)], -17.4, -14, 2), 'aco', 'alavanca', .3); A.pivo('alavanca', 0, 163, 51.5)
    # ---- guarda-mao barrigudo: fundo atras, fino na frente, bico em bisel ----
    gm = corpo_oct('gm', [(160.5, 20.6, 4, 60), (200, 21, 6, 60), (300, 19.6, 18, 57.5), (420, 16.6, 27, 54)], 8, 10); corta(gm, corpo_oct('gmi', [(166, 17.8, 7, 57), (200, 18.2, 9, 57), (300, 16.8, 21, 54.5), (430, 13.8, 30, 51)], 7, 9)); corta(gm, prisma('bisel', 'x', [(424, 60), (396, 20), (440, 0), (460, 60)], -40, 40)); cs = [] # bico: em cima vai mais longe que embaixo
    for i in range(3): a0 = 186 + i * 72; zz = 24 + i * 5.4; cs.append(prisma('j', 'x', [(a0, zz, 3), (a0 + 46, zz + 3.4, 3), (a0 + 60, zz + 15.5 - i * 1.6, 3), (a0 + 13, zz + 14 - i * 1.6, 3)], -60, 60, 3))
    for i in range(3): cs.append(prisma('j2', 'z', [(-5, 190 + i * 66, 4), (5, 190 + i * 66, 4), (5, 236 + i * 66, 4), (-5, 236 + i * 66, 4)], -20, 34, 3))
    for i in range(4): cs.append(prisma('j3', 'z', [(-4.4, 196 + i * 34, 3), (4.4, 202 + i * 34, 3), (4.4, 222 + i * 34, 3), (-4.4, 216 + i * 34, 3)], 48, 80, 3))
    corta(gm, junta(cs)); A.poe(gm, 'alum', 'corpo', .6, 30, imp=1.)
    A.poe(corpo_oct('anelgm', [(157, 21.4, 2.6, 60.8), (169, 21.8, 3.4, 60.8)], 8.4, 10.4), 'espA', 'corpo', .8, imp=.9)
    zt = trilho(A, -62, 152, ZR, 'alum', imp=.95); zf = trilho(A, 344, 396, 53.4, 'alum', imp=.7, perto=0)
    A.poe(torno('cano', [(160, 11), (300, 10), (302, 8.6), (470, 8.2), (471, 7.4), (482, 7.4)], 'y', (0, zc), 20), 'aco', 'corpo', 0, imp=.6); A.poe(prisma('bloco', 'y', [(-9.6, 34), (9.6, 34), (9.6, 46), (5, 51), (-5, 51), (-9.6, 46)], 404, 436), 'aco', 'corpo', .8, imp=.6)
    freio(A, 480, zc, 11.2, 48)
    # ---- punho e coronha em arco de serra ----
    punho(A, -4, 4, 98, .44)
    vg = corpo_oct('viga', [(-64, 15.6, 30, 59.5), (-120, 13.4, 34, 59), (-236, 13.4, 34, 59), (-262, 14.6, 28, 60)], 7, 5); corta(vg, prisma('vf', 'x', [(-232, 41.5, 3), (-150, 41.5, 3), (-138, 51, 3), (-220, 51, 3)], -40, 40, 3)); A.poe(vg, 'espA', 'corpo', .9, 32, 1, imp=.9)
    A.poe(prisma('rosto', 'y', [(-10, 57), (10, 57), (12.6, 61), (8, 66.5), (-8, 66.5), (-12.6, 61)], -238, -138), 'borr', 'corpo', 1.4, 36, 2, imp=.7)
    ti = prisma('tir', 'x', [(-50, 8), (-56, 28), (-88, 28), (-254, -40), (-254, -63)], -6.6, 6.6, 3); A.poe(ti, 'espA', 'corpo', 1.2, 30, 1, imp=.7)
    A.poe(prisma('talao', 'x', [(-246, 60, 5), (-250, 20, 14), (-246, -36, 14), (-250, -62, 6), (-282, -66, 6), (-284, 60, 6)], -14.4, 14.4, 5), 'poli', 'corpo', 2., 36, 2, imp=.7)
    A.poe(prisma('sola', 'x', [(-282, 62, 4), (-282, -67, 5), (-295, -64, 6), (-298, 58, 8)], -14.8, 14.8, 4), 'borr', 'corpo', 1.6, 36, 2, imp=.5)
    for q in (-1, 1): parafuso(A, q * 14.4, -266, 40, 3.2, q); parafuso(A, q * 14.4, -266, -44, 3.2, q)
    # ---- carregador reto em cunha: abre para baixo, base diagonal ----
    K = 8; an = []
    for k in range(K): t = k / (K - 1); z = -t * 150; y0 = 98.5 + 9 * t; y1 = 149.5 + 24 * t; an.append([(x, v, z + (v - y0) * -.10 * t) for x, v in sup(0, (y0 + y1) / 2, 11.2 + .3 * t, (y1 - y0) / 2, 7, 20, .5)])
    pc = loft('pcorpo', an); cs = []
    for q in (-1, 1): cs.append(prisma('pj', 'x', [(122, -50, 4), (129, -50, 4), (143, -134, 4), (134, -133, 4)], *sorted((q * 10.2, q * 30)), 3)); cs.append(prisma('pj', 'x', [(139, -52, 4), (146, -53, 4), (161, -136, 4), (152, -135, 4)], *sorted((q * 10.2, q * 30)), 3))
    corta(pc, *cs); A.poe(pc, 'espB', 'pente', .5, 42, imp=1.05)
    for i in range(3): # degraus de pega na frente e atras
        z = -66 - i * 26; t = -z / 150; A.poe(prisma('pd', 'x', [(149.5 + 24 * t - 3, z + 9), (149.5 + 24 * t + 2.2, z + 7, 1), (149.5 + 24 * (t + .1) + 2.2, z - 8, 1), (149.5 + 24 * (t + .1) - 3, z - 9)], -9.4, 9.4, 2), 'espB', 'pente', .5, imp=.7)
    A.poe(loft('pbase', [[(x, v, z + (v - 107) * -.10) for x, v in sup(0, yc, w, h, 6, 20, .5)] for z, yc, w, h in ((-147, 140.3, 12.6, 34.6), (-150, 140.6, 13.8, 35.8), (-159, 141.6, 13.8, 35.8), (-162, 142, 12.4, 34))]), 'borr', 'pente', .5, 40, imp=.8)
    A.poe(loft('plabio', [[(x, v + 124, zz) for x, v in sup(0, 0, ww, hh, 5, 16, .5)] for zz, ww, hh in ((-1, 10.9, 25.2), (5, 10.4, 24.5), (8, 6.9, 22.5))]), 'aco', 'pente', .3, imp=.5)
    b = torno('pbala', [(101.5, 4.7), (102.5, 4.8), (127, 4.75), (129.6, 3), (133, 2.9), (138, 1.8), (142, .5)], 'y', (1.5, 9.5), 14); pinta(b, 'cobre', lambda p, n: p.y > 131.5); A.poe(b, 'lat', 'pente', 0, imp=.4); A.pivo('pente', 0, 124, 0)
    ZM = zt + 35; alca(A, -34, zt, ZM); massa(A, 372, zf, ZM)
    A.pino('boca', 0, 530, zc); A.pino('janela', 18, 98, 43); A.pino('mira', 0, -34, ZM); A.pino('massa', 0, 372, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 250, 12); A.pino('alav', -28, 163, 51.5); A.pino('coronha', 0, -297, 6); A.curso = 62; A.extra = {'alav': .072}
    A.dec = {'E': [('SERRA-4', 26, 32.4, 6.4, 0), ('CAL 5,56   BR 0042', 10, 23.4, 4, 0), ('SEG', 30, 9, 3.4, 1), ('TIRO', 14, 26.5, 3.4, 1), ('RAJ', -8, 16, 3.4, 1)], 'D': [('TERMINAL BRUMA', 14, 32.4, 4.6, 0), ('LOTE 07', 126, -4, 5, 0)]}
    return A

# ===== pecas comuns do resto da familia =====
def comandos(A, sel=(14, 16), x=13.4, mat='alum'):
    """punho, guarda-mato, gatilho e seletor sempre no mesmo lugar: a mao direita serve em toda arma longa"""
    seletor(A, x, *sel); guardamato(A, 38, 88, 2, 24, 5.8, mat); gatilho(A, 59, 3); punho(A, -4, 4, 98, .44)

def alavE(A, y, z, x0=14, r=6.4, curso=.072, placa=True):
    """alavanca de manejo do lado esquerdo"""
    A.poe(torno('alav', [(-x0 - 1, r * .64), (-x0 - 5, r * .64), (-x0 - 6, r), (-x0 - 20, r * 1.08), (-x0 - 22, r * .9)], 'x', (y, z), 14), 'aco', 'alavanca', .3, 40, imp=1.2)
    if placa: A.poe(prisma('alavb', 'x', [(y - 13, z - 2.3, 1), (y + 9, z - 2.3, 1), (y + 9, z + 2.3, 1), (y - 13, z + 2.3, 1)], -x0 - 3.4, -x0 + 1, 2), 'aco', 'alavanca', .3)
    A.pivo('alavanca', 0, y, z); A.pino('alav', -x0 - 14, y, z); A.extra['alav'] = curso

def janela(A, corpo, y0, y1, zc, x, alt=18, tampa=True, cor='niq', r=12.4):
    """janela de ejecao a direita com ferrolho visivel; corpo = objeto a furar"""
    corta(corpo, prisma('jan', 'x', [(y0, zc - alt * .5, 2), (y1, zc - alt * .5, 2), (y1, zc + alt * .5, 2), (y0, zc + alt * .5, 2)], x - 9, x + 30, 2))
    b = torno('bolt', [(y0 - 6, r), (y1 + 2, r), (y1 + 4, r - 2)], 'y', (0, zc), 18); corta(b, caixa('bc', 5, 30, y1 - 24, y1 - 5, zc - 5, zc + 30)); A.poe(b, cor, 'ferrolho', .4, 30, imp=.8); A.pivo('ferrolho', 0, y1 - 24, zc)
    if tampa:
        L = y1 - y0 - 3; t = prisma('jt', 'x', [(y0 + 1, 0, 1), (y0 + 1 + L, 0, 1), (y0 + 1 + L, alt - 2, 2), (y0 + 1, alt - 2, 2)], 0, 1.4, 2); gira(t, 'y', 164); move(t, x + .5, 0, zc - alt * .5 - .6); A.poe(t, 'aco', 'corpo', .3, imp=.7)
        A.poe(tubo('jp', y0 - 1, y1 + 1, 1.4, c=(x + .6, zc - alt * .5 - 1), n=8), 'aco', 'corpo', 0, imp=.4)
    A.pino('janela', x + 1, (y0 + y1) / 2, zc)

def canoc(A, y0, y1, z, r0=10, r1=8.2, mat='aco'):
    A.poe(torno('cano', [(y0, r0 + 1), (y0 + (y1 - y0) * .4, r0), (y0 + (y1 - y0) * .4 + 2, r1 + .4), (y1 - 10, r1), (y1 - 9, r1 - .8), (y1, r1 - .8)], 'y', (0, z), 18), mat, 'corpo', 0, imp=.55)

def boca_poco(A, y0, y1, z0, z1, w=16, mat='espA', funda=14):
    """alojamento do carregador"""
    m = prisma('boca', 'x', [(y0 - 6, z1, 4), (y0 - 6, z0 + 3, 3), (y0 - 3, z0, 3), (y1 + 4, z0, 3), (y1 + 6, z1, 4)], -w, w, 4); corta(m, prisma('bo2', 'z', [(-11.8, y0 - 1, 2), (11.8, y0 - 1, 2), (11.8, y1 + 1, 2), (-11.8, y1 + 1, 2)], z0 - 10, z1 - 6, 3))
    n = max(2, int((y1 - y0) / 13))
    for i in range(n):
        for q in (-1, 1): corta(m, prisma('est', 'x', [(y0 + 5 + i * 11, z0 + 9, 1.5), (y0 + 9 + i * 11, z0 + 9, 1.5), (y0 + 10.5 + i * 11, z1 - 9, 1.5), (y0 + 6.5 + i * 11, z1 - 9, 1.5)], *sorted((q * (w - 1), q * 30)), 3))
    A.poe(m, mat, 'corpo', .9, 34, 1, imp=1.1)

def vaza(o):
    """tira as tampas redondas de um torno: por dentro da luneta tem de passar luz"""
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if len(f.verts) > 8], context='FACES'); b.to_mesh(o.data); b.free(); return o
def luneta(A, y0, y1, z, zr, r=15, ro=23, rl=20, mat='alum', torres=True, anel=(.3, .72)):
    """mira optica: y0 = lente do olho, y1 = objetiva; z = eixo; zr = topo do trilho. Vidro 'lente': some quando o olho esta no eixo (skins.js)"""
    L = y1 - y0; e = [(y0, rl - 2.4), (y0, rl), (y0 + 3, rl + 1), (y0 + L * .13, rl + 1), (y0 + L * .16, rl - 1), (y0 + L * .24, r), (y0 + L * .74, r), (y0 + L * .84, ro), (y1 - 3, ro), (y1, ro - .8), (y1, ro - 3)]
    i = [(y1 - 9, ro - 3.4), (y0 + L * .82, ro - 4.4), (y0 + L * .74, r - 1.6), (y0 + L * .26, r - 1.6), (y0 + 8, rl - 3.6), (y0, rl - 2.4)]
    o = torno('lun', e + i, 'y', (0, z), 24); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if len(f.verts) > 8], context='FACES'); b.to_mesh(o.data); b.free(); A.poe(o, mat, 'corpo', 0, imp=1.1)
    for y, q in ((y0 + 7, rl - 3.4), (y1 - 8, ro - 3.2)):
        d = _ob('vidro', [(q * math.cos(k * math.pi / 12), y, z + q * math.sin(k * math.pi / 12)) for k in range(24)], [list(range(24))]); A.poe(d, 'lente', 'corpo', 0, imp=.3)
    A.poe(vaza(torno('laj', [(y0 + L * .07, rl + .6), (y0 + L * .075, rl + 1.8), (y0 + L * .125, rl + 1.8), (y0 + L * .13, rl + .6)], 'y', (0, z), 22)), 'borr', 'corpo', 0, imp=.8)
    if torres:
        yt = y0 + L * .5; A.poe(vaza(torno('tq', [(yt - 15, r + .4), (yt - 13, r + 3), (yt + 13, r + 3), (yt + 15, r + .4)], 'y', (0, z), 20)), mat, 'corpo', 0, imp=.8)
        A.poe(torno('t1', [(z + r, 10.5), (z + r + 8, 10.5), (z + r + 8.6, 11.6), (z + r + 18, 11.6), (z + r + 19, 10.6)], 'z', (0, yt), 18), 'aco', 'corpo', 0, imp=1.)
        A.poe(torno('t2', [(r, 9), (r + 7, 9), (r + 7.6, 10), (r + 15, 10), (r + 16, 9)], 'x', (yt, z), 16), 'aco', 'corpo', 0, imp=.7)
        g = torno('t3', [(r, 9), (r + 6, 9), (r + 6.6, 11), (r + 12, 11), (r + 13, 10)], 'x', (yt, z), 16); espe = [v for v in g.data.vertices]
        for v in espe: v.co.x *= -1
        g.data.flip_normals(); A.poe(g, 'aco', 'corpo', 0, imp=.8)
    for f in anel: # aneis de fixacao
        ya = y0 + L * f; h = prisma('an', 'y', [(-10.5, zr - 3.4), (10.5, zr - 3.4), (12, zr), (11, zr + 4), (r + 3, z - r * .4), (r + 3.2, z + r * .7), (r * .55, z + r + 3.2), (-r * .55, z + r + 3.2), (-r - 3.2, z + r * .7), (-r - 3, z - r * .4), (-11, zr + 4), (-12, zr)], ya - 8, ya + 8); corta(h, tubo('anv', ya - 20, ya + 20, r - .3, c=(0, z), n=16)); A.poe(h, mat, 'corpo', .7, 30, imp=.9)
        for q in (-1, 1): parafuso(A, q * (r + 3.1), ya, z + 1, 2.4, q)

def coronha_tubo(A, y, z, comp=150, r=14.4):
    A.poe(torno('tubo', [(y + 2, r + 2.6), (y - 4, r + 2.6), (y - 5, r), (y - comp, r), (y - comp - 2, r - 1.6)], 'y', (0, z), 18), 'alum', 'corpo', 0, imp=.55)
def sola(A, y, z0, z1, w=14.6):
    A.poe(prisma('sola', 'x', [(y + 2, z1, 4), (y + 2, z0, 5), (y - 11, z0 + 3, 6), (y - 13, z1 - 4, 8)], -w, w, 4), 'borr', 'corpo', 1.6, 36, 2, imp=.5); A.pino('coronha', 0, y - 13, (z0 + z1) / 2 + 4)

def vetor6():
    """fuzil pesado: caixa estampada, tampa abaulada, tubo de gas por cima, carregador bem curvo"""
    A = Arma('vetor6'); zc = 36
    cx = prisma('caixa', 'x', [(-64, 44), (-64, 14, 8), (-46, 5, 8), (0, 1, 6), (92, 0), (92, -9, 3), (152, -9, 3), (152, 6, 3), (178, 8, 3), (178, 44)], -15.4, 15.4, 5)
    for q in (-1, 1): # estampas laterais
        corta(cx, prisma('e1', 'x', [(100, 12, 3), (150, 12, 3), (150, 20, 3), (100, 20, 3)], *sorted((q * 14.3, q * 40)), 3)); corta(cx, prisma('e2', 'x', [(-40, 24, 3), (56, 24, 3), (62, 33, 3), (-40, 33, 3)], *sorted((q * 14.5, q * 40)), 3))
    janela(A, cx, 72, 128, 37, 15.4, 14, False, r=11.6); A.poe(cx, 'espA', 'corpo', .8, 32, imp=1.15)
    # tampa de cima com nervuras
    ar = [(-14.6, 43.6), (-14.6, 49), (-12.4, 55.4), (-7, 59.6), (7, 59.6), (12.4, 55.4), (14.6, 49), (14.6, 43.6)]; A.poe(prisma('tampac', 'y', ar, -62, 172), 'alum', 'corpo', .5, 50, imp=1.1)
    for i in range(6): y = 84 + i * 14; A.poe(prisma('nv', 'y', [(a * 1.075, 43.8 + (b - 43.8) * 1.075) for a, b in ar], y, y + 5), 'alum', 'corpo', .8, 50, imp=.7)
    A.poe(prisma('botaot', 'y', [(-5, 44, 2), (5, 44, 2), (5, 54, 3), (-5, 54, 3)], -67, -60, 3), 'aco', 'corpo', .5)
    zt = trilho(A, -40, 76, 58.4, 'alum', imp=1.)
    comandos(A, (16, 14), 15.5, 'aco'); A.poe(prisma('ret', 'x', [(91, -2), (97, -2), (97, -22, 3), (92, -30, 3), (89, -22, 2)], -5, 5, 3), 'aco', 'corpo', .7)
    for y, z in ((-52, 20), (32, 12), (66, 12), (164, 14)):
        for q in (-1, 1): pinoredondo(A, q * 15.4, y, z, 2.6, q, alto=.8)
    # guarda-mao fechado com nervuras + tubo de gas ventilado
    gm = prisma('gm', 'y', oct_(21, 10, 47, 6, 10), 178, 352); cs = []
    for i in range(6):
        for q in (-1, 1): cs.append(prisma('g', 'x', [(196 + i * 24, 18, 3), (206 + i * 24, 18, 3), (212 + i * 24, 38, 3), (202 + i * 24, 38, 3)], *sorted((q * 19, q * 40)), 3))
    corta(gm, junta(cs)); A.poe(gm, 'espB', 'corpo', 1.6, 34, 2, imp=1.); A.poe(prisma('gmf', 'y', oct_(22, 9, 48.5, 6, 10), 346, 358), 'aco', 'corpo', .8, imp=.7); A.poe(prisma('gmt', 'y', oct_(22, 9, 48.5, 6, 10), 176, 184), 'aco', 'corpo', .8, imp=.7)
    gs = prisma('gsup', 'y', [(-13, 46), (13, 46), (13, 54, 4), (8, 63, 5), (-8, 63, 5), (-13, 54, 4)], 182, 330, 3); cs = [prisma('v', 'x', [(200 + i * 24, 52, 2), (214 + i * 24, 52, 2), (214 + i * 24, 57, 2), (200 + i * 24, 57, 2)], -40, 40, 2) for i in range(5)]; corta(gs, junta(cs)); A.poe(gs, 'espB', 'corpo', 1., 34, imp=1.)
    A.poe(torno('tubog', [(180, 9), (366, 9), (368, 8)], 'y', (0, 54), 14), 'aco', 'corpo', 0, imp=.5); canoc(A, 178, 482, zc, 10.4, 8.6)
    A.poe(prisma('bloco', 'y', [(-10, 25), (10, 25), (10, 46), (8, 64), (-8, 64), (-10, 46)], 362, 398), 'aco', 'corpo', .8, imp=.7); ZM = zt + 33
    alca(A, -20, zt, ZM, 5.8, 7.8); massa(A, 382, 66, ZM, 11); freio(A, 478, zc, 12.6, 58, jan=4)
    alavE(A, 214, 55, 11, 6.2, .066)
    # coronha inteirica
    co = prisma('cor', 'x', [(-60, 47, 6), (-62, 8, 10), (-120, 6, 20), (-206, -48, 16), (-290, -72, 8), (-294, 50, 8), (-150, 52, 30)], -15.5, 15.5, 6); corta(co, prisma('cv', 'x', [(-150, 4, 9), (-262, -48, 9), (-262, -6, 9), (-176, 14, 9)], -40, 40, 5)); A.poe(co, 'espB', 'corpo', 2.4, 36, 2, imp=.7); sola(A, -292, -71, 50)
    pente(A, 97, 148, -3, 196, 44, 11.6, 'aco', 8); A.pino('boca', 0, 540, zc); A.pino('mira', 0, -20, ZM); A.pino('massa', 0, 382, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 262, 10); A.curso = 60
    A.dec = {'E': [('VETOR-6', -36, 26.2, 5.4, 0), ('CAL 7,62   BR 0681', 104, 14, 3.6, 0), ('SEG', 32, 7, 3.4, 1), ('TIRO', 16, 24.6, 3.2, 1)], 'D': [('TERMINAL BRUMA', -36, 26.4, 4.6, 0), ('LOTE 11', 104, 14.4, 3.4, 0)]}
    return A

def farol8():
    """fuzil de vigia: guarda-mao redondo longo, mira optica curta com reticulo aceso"""
    A = Arma('farol8'); zc = 42; ZR = 60
    up = prisma('sup', 'y', oct_(16.6, 26, 61.5, 11, 5, 9), -46, 160); corta(up, prisma('rib', 'x', [(-62, 24), (-62, 70), (-36, 70), (-48, 24)], -40, 40)); corta(up, prisma('fenda', 'x', [(88, 47, 2.4), (170, 47), (170, 52.6), (88, 52.6, 2.4)], -40, -8, 3))
    janela(A, up, 66, 122, 42, 16.6, 17)
    for q in (-1, 1): corta(up, prisma('reb', 'x', [(-30, 34, 2), (50, 34, 2), (44, 41, 2), (-30, 41, 2)], *sorted((q * 15.6, q * 40)), 3))
    A.poe(up, 'espB', 'corpo', .7, 30, imp=1.15)
    lo = prisma('inf', 'x', [(-48, 27), (-48, 10, 8), (-34, 2, 8), (0, 1, 6), (90, 0), (92, -8, 3), (150, -8, 3), (154, 12, 4), (160, 20), (160, 27)], -13.2, 13.2, 5); A.poe(lo, 'alum', 'corpo', 1.3, 36, 2, imp=1.1); boca_poco(A, 97, 147, -33, 18, 15.8, 'alum')
    comandos(A); A.poe(torno('bpente', [(13, 5.4), (16.6, 5.4), (17.4, 4.6)], 'x', (80, 12), 16), 'aco', 'corpo', 0)
    for y, z in ((-36, 17), (152, 20), (40, 18), (66, 18)):
        for q in (-1, 1): pinoredondo(A, q * (13.2 if y < 90 else 15.6), y, z, 2.8, q, alto=.9)
    alavE(A, 156, 49.8, 13.6)
    # guarda-mao redondo com furos longos
    g = tubo('gm', 160.5, 438, 21.4, c=(0, zc), n=24); corta(g, tubo('gi', 150, 452, 18.6, c=(0, zc), n=16)); cs = []
    for i in range(6):
        for a in (0, 45, 135, 180, 225, 315): cs.append(gira(prisma('f', 'z', [(-3.6, 180 + i * 42, 3.4), (3.6, 180 + i * 42, 3.4), (3.6, 210 + i * 42, 3.4), (-3.6, 210 + i * 42, 3.4)], zc, zc + 40, 1), 'y', a + 90, (0, 0, zc)))
    corta(g, junta(cs)); A.poe(g, 'alum', 'corpo', 0, 40, imp=1.); A.poe(torno('gma', [(159, 21), (160, 23), (172, 23), (173, 21.6)], 'y', (0, zc), 24), 'espB', 'corpo', 0, imp=.8); A.poe(torno('gmb', [(434, 21.6), (435, 22.6), (442, 22.6), (443, 20), (443, 17)], 'y', (0, zc), 24), 'aco', 'corpo', 0, imp=.6)
    zt = trilho(A, -38, 160, ZR, 'alum', imp=1.); trilho(A, 392, 432, ZR + .4, 'alum', imp=.5)
    canoc(A, 160, 530, zc, 10.4, 8.4); freio(A, 526, zc, 11.6, 52)
    ZM = zt + 27; L0 = -34; luneta(A, L0, 52, ZM, zt, 17.4, 21.6, 20, 'alum', True, (.31, .72))
    # coronha vazada com apoio de rosto
    coronha_tubo(A, -46, 40, 170); co = prisma('cor', 'x', [(-116, 55, 4), (-112, 24, 6), (-160, 18, 16), (-262, -58, 10), (-288, -60, 6), (-288, 60, 6), (-260, 62, 10)], -14, 14, 5); corta(co, prisma('cv', 'x', [(-186, 14, 8), (-254, -40, 8), (-268, -40, 8), (-268, 20, 8)], -40, 40, 5)); A.poe(co, 'poli', 'corpo', 1.8, 36, 2, imp=.7); A.poe(prisma('rosto', 'y', [(-13, 58), (13, 58), (12, 68, 5), (-12, 68, 5)], -252, -138, 4), 'borr', 'corpo', 1.6, 36, 2, imp=.6); sola(A, -287, -58, 60)
    pente(A, 98, 146, 0, 148, 9, 11.2, 'espB', 6); A.pino('boca', 0, 580, zc); A.pino('mira', 0, L0, ZM); A.pino('massa', 0, 52, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 268, 21); A.curso = 60
    A.dec = {'E': [('FAROL-8', -26, 35.4, 5, 0), ('CAL 6,8   BR 0835', 10, 12, 3.8, 0), ('SEG', 31, 9, 3.4, 1), ('TIRO', 14, 23.4, 3.2, 1)], 'D': [('TERMINAL BRUMA', -26, 35.6, 4.4, 0), ('LOTE 03', 110, 2, 4, 0)]}
    return A

def giro():
    """submetralhadora curta: caixa lisa, cano curto, pente comprido a frente, coronha de arame"""
    A = Arma('giro'); zc = 38
    cx = prisma('sup', 'y', oct_(15.4, 22, 55, 8, 4, 7), -44, 176); janela(A, cx, 74, 116, 40, 15.4, 14, False, r=10.4); corta(cx, prisma('fenda', 'x', [(96, 44, 2.2), (166, 44, 2.2), (166, 49, 2.2), (96, 49, 2.2)], -40, -8, 3))
    for q in (-1, 1): corta(cx, prisma('reb', 'x', [(-30, 27, 2), (60, 27, 2), (56, 34, 2), (-30, 34, 2)], *sorted((q * 14.4, q * 40)), 3))
    A.poe(cx, 'espA', 'corpo', .8, 30, imp=1.2)
    lo = prisma('inf', 'x', [(-42, 23), (-42, 10, 6), (-30, 2, 8), (0, 1, 6), (90, 0), (92, -30, 3), (136, -34, 3), (138, 4, 5), (176, 12, 4), (176, 23)], -12.8, 12.8, 5); corta(lo, prisma('bo', 'z', [(-9.8, 98.5, 2), (9.8, 98.5, 2), (9.8, 131, 2), (-9.8, 131, 2)], -60, -4, 3)); A.poe(lo, 'poli', 'corpo', 1.4, 36, 2, imp=1.2)
    for i in range(3):
        for q in (-1, 1): A.poe(prisma('ner', 'x', [(102 + i * 10, -26, 1.4), (106 + i * 10, -26, 1.4), (107 + i * 10, -4, 1.4), (103 + i * 10, -4, 1.4)], *sorted((q * 12, q * 13.7)), 2), 'poli', 'corpo', .3, imp=.8)
    comandos(A, (14, 14), 13, 'poli'); A.poe(torno('bpente', [(12.6, 4.8), (15.6, 4.8), (16.4, 4)], 'x', (84, 8), 14), 'aco', 'corpo', 0)
    for y, z in ((-34, 15), (44, 14), (152, 15)):
        for q in (-1, 1): pinoredondo(A, q * 12.8, y, z, 2.6, q, alto=.8)
    alavE(A, 156, 46.5, 12.4, 6)
    # frente curta com batente de mao
    g = prisma('gm', 'x', [(176, 52, 3), (176, 10, 5), (188, 6, 8), (236, 6, 6), (246, -16, 5), (254, -16, 4), (256, 14, 5), (256, 52, 5)], -17, 17, 5); cs = [prisma('j', 'x', [(190 + i * 20, 34, 2.4), (202 + i * 20, 34, 2.4), (206 + i * 20, 43, 2.4), (194 + i * 20, 43, 2.4)], -40, 40, 3) for i in range(3)]; corta(g, junta(cs)); A.poe(g, 'poli', 'corpo', 1.8, 36, 2, imp=1.1)
    for i in range(5):
        for q in (-1, 1): A.poe(prisma('rg', 'x', [(190 + i * 9, 12, 1.4), (194 + i * 9, 12, 1.4), (194 + i * 9, 27, 1.4), (190 + i * 9, 27, 1.4)], *sorted((q * 16.2, q * 18)), 2), 'borr', 'corpo', .35, imp=.8)
    zt = trilho(A, -36, 250, 53.6, 'alum', imp=1.); canoc(A, 176, 290, zc, 9.6, 7.6)
    fr = torno('freio', [(284, 7.8), (285, 9.8), (314, 9.8), (315, 8.8), (315, 5.4), (306, 4.6)], 'y', (0, zc), 18); corta(fr, junta([caixa('f', -40, 40, 291 + i * 8, 295 + i * 8, zc - 2, zc + 2.6) for i in range(2)])); A.poe(fr, 'aco', 'corpo', .3, 30, imp=.8); A.poe(torno('alma', [(306, 4.6), (306.4, .1)], 'y', (0, zc), 12), 'furo', 'corpo', 0, imp=.2)
    ZM = zt + 27; alca(A, -20, zt, ZM, 5.6, 7.4); massa(A, 236, zt, ZM, 10.2)
    # coronha de arame
    A.poe(prisma('cbase', 'y', [(-14, 12, 4), (14, 12, 4), (14, 48, 4), (-14, 48, 4)], -54, -42, 3), 'aco', 'corpo', 1, imp=.8)
    for q in (-1, 1):
        for z in (19, 42): A.poe(tubo('ar', -214, -50, 3.4, c=(q * 10, z), n=10), 'aco', 'corpo', 0, imp=.5)
    A.poe(prisma('cplaca', 'x', [(-206, 56, 5), (-206, -36, 8), (-218, -40, 5), (-222, 52, 7)], -13, 13, 4), 'poli', 'corpo', 1.4, 36, 2, imp=.6); A.poe(prisma('cap', 'y', [(-9, 40), (9, 40), (9, 53, 4), (-9, 53, 4)], -190, -90, 3), 'borr', 'corpo', 1.2, imp=.6); A.pino('coronha', 0, -222, 8)
    pente(A, 99.5, 130, -2, 192, 16, 9.2, 'aco', 7); A.pino('boca', 0, 317, zc); A.pino('mira', 0, -20, ZM); A.pino('massa', 0, 236, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 212, 6); A.curso = 44
    A.dec = {'E': [('GIRO', -28, 28.2, 5, 0), ('9 mm   BR 0392', 140, 14, 3.4, 0), ('SEG', 32, 7, 3.4, 1), ('RAJ', -8, 14, 3.2, 1)], 'D': [('TERMINAL BRUMA', -28, 28.4, 4.2, 0), ('LOTE 05', 146, 14, 3.4, 0)]}
    return A

def riacho():
    """submetralhadora silenciosa: tubo grosso integrado, linhas baixas"""
    A = Arma('riacho'); zc = 38
    cx = prisma('sup', 'y', oct_(16, 20, 55, 12, 5, 9), -46, 150); janela(A, cx, 70, 112, 40, 16, 14, True, r=10.4); corta(cx, prisma('fenda', 'x', [(86, 43, 2.2), (144, 43, 2.2), (144, 48, 2.2), (86, 48, 2.2)], -40, -8, 3)); A.poe(cx, 'alum', 'corpo', .8, 30, imp=1.2)
    lo = prisma('inf', 'x', [(-44, 21), (-44, 8, 8), (-30, 1, 8), (0, 1, 6), (92, 0), (94, -22, 4), (136, -26, 4), (140, 2, 6), (152, 10, 4), (152, 21)], -13, 13, 5); corta(lo, prisma('bo', 'z', [(-9.8, 98.5, 2), (9.8, 98.5, 2), (9.8, 131, 2), (-9.8, 131, 2)], -60, -4, 3)); A.poe(lo, 'espB', 'corpo', 1.6, 36, 2, imp=1.2)
    comandos(A, (14, 13), 13.2, 'poli'); A.poe(torno('bpente', [(12.8, 4.8), (15.8, 4.8), (16.6, 4)], 'x', (84, 8), 14), 'aco', 'corpo', 0)
    for y, z in ((-34, 14), (44, 13), (144, 14)):
        for q in (-1, 1): pinoredondo(A, q * 13, y, z, 2.6, q, alto=.8)
    alavE(A, 138, 45.5, 12.8, 6)
    # tubo silenciador com capa de apoio
    A.poe(torno('sil', [(150, 17), (151, 19.6), (398, 19.6), (402, 18), (402, 7), (394, 5.2)], 'y', (0, zc), 28), 'espA', 'corpo', 0, imp=1.); A.poe(torno('alma', [(394, 5.2), (394.4, .1)], 'y', (0, zc), 14), 'furo', 'corpo', 0, imp=.2)
    for y in (292, 304, 316, 384): A.poe(torno('fr', [(y, 19.4), (y + .8, 20.7), (y + 4.2, 20.7), (y + 5, 19.4)], 'y', (0, zc), 28), 'aco', 'corpo', 0, imp=.7)
    g = prisma('capa', 'y', [(-23, 26, 8), (-13, 11, 7), (13, 11, 7), (23, 26, 8), (23, 44, 5), (-23, 44, 5)], 158, 284, 4); corta(g, tubo('cv', 150, 300, 19.7, c=(0, zc), n=24)); A.poe(g, 'espB', 'corpo', 1.4, 36, 2, imp=1.1)
    for i in range(7):
        for q in (-1, 1): A.poe(prisma('rg', 'x', [(170 + i * 14, 27, 2), (177 + i * 14, 27, 2), (177 + i * 14, 41, 2), (170 + i * 14, 41, 2)], *sorted((q * 22, q * 24)), 2), 'borr', 'corpo', .4, imp=.7)
    zt = trilho(A, -36, 146, 53.6, 'alum', imp=1.); ZM = zt + 24; alca(A, -20, zt, ZM, 5.6, 7.4); A.poe(prisma('mb', 'y', [(-10, 55), (10, 55), (10, 60), (5, 66), (-5, 66), (-10, 60)], 356, 378), 'aco', 'corpo', .6); massa(A, 367, 62, ZM, 9.8)
    # coronha retratil
    for q in (-1, 1): A.poe(prisma('var', 'y', [(q * 14 - 3, 22, 1.5), (q * 14 + 3, 22, 1.5), (q * 14 + 3, 34, 1.5), (q * 14 - 3, 34, 1.5)], -206, 30, 2), 'aco', 'corpo', .3, imp=.5)
    A.poe(prisma('cbloco', 'y', oct_(17.5, 12, 50, 9, 7), -62, -44), 'poli', 'corpo', 1.2, imp=.8); A.poe(prisma('cplaca', 'x', [(-198, 52, 6), (-198, -34, 8), (-212, -38, 6), (-216, 48, 8)], -17.5, 17.5, 4), 'poli', 'corpo', 1.6, 36, 2, imp=.6); A.pino('coronha', 0, -216, 8)
    pente(A, 99.5, 130, -2, 158, 0, 9.2, 'poli', 6); A.pino('boca', 0, 404, zc); A.pino('mira', 0, -20, ZM); A.pino('massa', 0, 367, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 222, 11); A.curso = 42
    A.dec = {'E': [('RIACHO', -28, 30, 5, 0), ('10 mm   BR 0274', -28, 10, 3.4, 0), ('SEG', 32, 6, 3.4, 1)], 'D': [('TERMINAL BRUMA', -28, 30, 4.2, 0), ('LOTE 09', 104, 6, 3.4, 0)]}
    return A

def duna():
    """escopeta de bomba: tubo sob o cano, telha estriada, cartuchos de reserva na lateral"""
    A = Arma('duna'); zc = 44; zt_ = 16
    cx = prisma('caixa', 'x', [(-56, 58, 8), (-56, 12, 8), (-40, 3, 8), (0, 1, 6), (90, 0, 3), (176, 2, 5), (176, 60, 4), (-20, 62, 8)], -16.4, 16.4, 5); janela(A, cx, 84, 146, 44, 16.4, 21, False, r=12.6)
    corta(cx, prisma('carga', 'z', [(-11.6, 96, 8), (11.6, 96, 8), (11.6, 172, 4), (-11.6, 172, 4)], -8, 26, 4))
    for q in (-1, 1): corta(cx, prisma('reb', 'x', [(-34, 28, 2), (66, 28, 2), (60, 37, 2), (-34, 37, 2)], *sorted((q * 15.4, q * 40)), 3))
    A.poe(cx, 'espA', 'corpo', 1.3, 32, 2, imp=1.2); A.poe(prisma('elev', 'z', [(-10.6, 100, 4), (10.6, 100, 4), (10.6, 170, 3), (-10.6, 170, 3)], 6.5, 9.5, 3), 'aco', 'corpo', .5, imp=.7)
    comandos(A, (20, 40), 16.4, 'aco'); 
    for y, z in ((-42, 20), (34, 12), (70, 12)):
        for q in (-1, 1): pinoredondo(A, q * 16.4, y, z, 3, q, alto=.8)
    canoc(A, 176, 520, zc, 12.6, 11.2); A.poe(torno('fcano', [(518, 10.4), (519, 12.2), (536, 12.2), (537, 11), (537, 9.4), (524, 9)], 'y', (0, zc), 20), 'aco', 'corpo', 0, imp=.7); A.poe(torno('alma', [(524, 9), (524.4, .1)], 'y', (0, zc), 14), 'furo', 'corpo', 0, imp=.2)
    A.poe(torno('tubo', [(172, 13), (470, 13), (471, 14.4), (490, 14.4), (493, 11), (493, 0.5)], 'y', (0, zt_), 20), 'aco', 'corpo', 0, imp=.8)
    A.poe(prisma('bracad', 'y', [(-9, 30), (9, 30), (15, 16, 6), (15, 8, 6), (-15, 8, 6), (-15, 16, 6)], 448, 462, 3), 'aco', 'corpo', .8); A.poe(prisma('bracad2', 'y', [(-13.5, 56, 8), (13.5, 56, 8), (13.5, 32), (-13.5, 32)], 448, 462, 4), 'aco', 'corpo', .8)
    # telha (bomba)
    an = [(y, 19.5 + r) for y, r in ((214, -3), (218, 0), *[(224 + i * 8 + k, d) for i in range(13) for k, d in ((0, 0), (1.4, -1.8), (4.4, -1.8), (5.8, 0))], (332, 0), (336, -3))]; te = loft('telha', [[(x, y, z) for x, z in sup(0, zt_ + 2, r + 1.5, r, 2.7, 22, .5)] for y, r in an]); corta(te, tubo('tv', 200, 350, 13.4, c=(0, zt_), n=18)); A.poe(te, 'espB', 'bomba', 0, imp=1.2)
    for q in (-1, 1): A.poe(caixa('barra', *sorted((q * 9, q * 12)), 150, 222, zt_ + 9, zt_ + 14), 'aco', 'bomba', .3, imp=.4)
    A.pivo('bomba', 0, 275, zt_); A.pino('bomba', 0, 275, zt_ - 18)
    # miras: alca fechada, massa com ponto
    zt = trilho(A, -40, 84, 60.6, 'alum', imp=1.); ZM = zt + 21; alca(A, -20, zt, ZM, 5.8, 7.6); A.poe(prisma('mb', 'y', [(-7, 53), (7, 53), (7, 58), (4, 66), (-4, 66), (-7, 58)], 494, 516), 'aco', 'corpo', .5); massa(A, 505, 62, ZM, 9.6)
    # cartuchos na lateral
    A.poe(prisma('porta', 'x', [(92, 14, 2), (164, 14, 2), (164, 27, 2), (92, 27, 2)], -19.4, -16, 2), 'borr', 'corpo', .5)
    for i in range(4): y = 101 + i * 18; c = torno('ct', [(-2, 9.6), (0, 10.2), (2, 10), (14, 10), (14, 9.7), (54, 9.7), (57, 7)], 'z', (-27.6, y), 14); pinta(c, 'lat', lambda p, n: p.z < 14); A.poe(c, 'cartucho', 'corpo', 0, imp=.7)
    # cartucho que entra (mao esquerda)
    if BAIXA[0]: c = None
    else: c = torno('bala', [(104, 10), (106, 10.6), (108, 10.2), (121, 10.2), (121, 9.9), (162, 9.9), (165, 7.4)], 'y', (0, 1), 16); c and (pinta(c, 'lat', lambda p, n: p.y < 121), A.poe(c, 'cartucho', 'bala', 0, imp=.8)); A.pivo('bala', 0, 134, 1); A.pino('cart', 0, 134, 1)
    co = prisma('cor', 'x', [(-52, 57, 8), (-54, 10, 10), (-110, 8, 24), (-210, -50, 16), (-282, -68, 8), (-286, 50, 8), (-150, 56, 30)], -16.4, 16.4, 6); A.poe(co, 'espB', 'corpo', 2.8, 36, 2, imp=.7); sola(A, -284, -67, 50, 15.4)
    A.pino('boca', 0, 539, zc); A.pino('mira', 0, -20, ZM); A.pino('massa', 0, 505, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 275, -4); A.curso = 78
    A.dec = {'E': [('DUNA', -30, 30.4, 5.6, 0), ('CAL 12   BR 0118', -30, 14, 3.8, 0)], 'D': [('TERMINAL BRUMA', -30, 30.6, 4.6, 0), ('LOTE 02', 20, 14, 3.6, 0)]}
    return A

def arco():
    """precisao de ferrolho: chassi, cano grosso, luneta grande"""
    A = Arma('arco'); zc = 46; ZR = 62
    ac = prisma('acao', 'y', [(-15.6, 30, 3), (15.6, 30, 3), (15.6, 52, 6), (8, 62.6, 4), (-8, 62.6, 4), (-15.6, 52, 6)], -52, 186, 3); corta(ac, tubo('fur', -80, 60, 11.6, c=(0, zc), n=20)); corta(ac, prisma('jan', 'x', [(72, 40, 3), (150, 40, 3), (150, 57, 3), (72, 57, 3)], 4, 40, 3)); A.poe(ac, 'espA', 'corpo', .7, 30, imp=1.1)
    # ferrolho com alavanca e bola
    b = torno('ferr', [(-92, 8), (-90, 10.6), (-62, 11), (-60, 10.4), (148, 10.4), (150, 9)], 'y', (0, zc), 20)
    for i in range(3): corta(b, gira(caixa('est', -1.2, 1.2, -50, 58, zc + 9.2, zc + 20), 'y', i * 120 + 40, (0, 0, zc)))
    A.poe(b, 'niq', 'ferrolho', .3, 30, imp=1.); A.poe(loft('hal', [[(8 + t * 44, 2 - t * 18 + r * math.cos(k * math.pi / 5), zc - 2 - t * 20 + r * math.sin(k * math.pi / 5)) for k in range(10)] for t, r in ((0, 5.4), (.25, 4.6), (.6, 4), (1, 3.8))]), 'aco', 'ferrolho', 0, imp=1.)
    A.poe(torno('bola', [(48, 3.6), (50, 7), (54, 9.4), (60, 9.8), (65, 8), (67.5, 4), (68, .5)], 'x', (-16, zc - 23), 16), 'poli', 'ferrolho', 0, imp=1.1); A.pivo('ferrolho', 0, 0, zc); A.pino('fer', 56, -16, zc - 23)
    # chassi
    ch = prisma('chas', 'x', [(-58, 40), (-58, 12, 8), (-40, 3, 8), (0, 1, 6), (90, 0), (92, -22, 3), (158, -26, 3), (162, 4, 6), (196, 8, 8), (392, 14, 8), (398, 40, 5)], -17, 17, 5); corta(ch, prisma('bo', 'z', [(-12.4, 98, 2), (12.4, 98, 2), (12.4, 152, 2), (-12.4, 152, 2)], -60, 4, 3)); cs = []
    for i in range(5): cs.append(prisma('j', 'x', [(212 + i * 34, 20, 4), (232 + i * 34, 20, 4), (238 + i * 34, 31, 4), (218 + i * 34, 31, 4)], -40, 40, 3))
    for q in (-1, 1): corta(ch, prisma('alivio', 'y', [(q * 13.2, -12), (q * 13.2, 8, 3), (q * 17.4, 14), (q * 40, 14), (q * 40, -12)][::q], -70, 70, 4)) # o chassi afina em volta do punho: a mao fecha e o dedo alcanca o gatilho
    corta(ch, junta(cs)); A.poe(ch, 'espB', 'corpo', 1.8, 34, 2, imp=1.2); comandos(A, (18, 22), 17, 'alum')
    for y, z in ((-44, 22), (44, 14), (178, 20)):
        for q in (-1, 1): parafuso(A, q * 17, y, z, 3.6, q)
    canoc(A, 186, 700, zc, 14, 11.6); freio(A, 694, zc, 15.4, 62, jan=4, rb=6)
    zt = trilho(A, -48, 190, ZR, 'alum', imp=1.); ZM = zt + 33; luneta(A, -62, 250, ZM, zt, 17, 29, 22, 'alum')
    # coronha de precisao
    co = prisma('cor', 'x', [(-56, 42, 5), (-56, 8, 8), (-110, 4, 16), (-150, -6, 10), (-250, -60, 10), (-292, -64, 6), (-292, 44, 6), (-60, 44)], -14, 14, 5); corta(co, prisma('cv', 'x', [(-168, 2, 9), (-252, -42, 9), (-262, -40, 9), (-262, 10, 9), (-180, 14, 9)], -40, 40, 5)); A.poe(co, 'espB', 'corpo', 2, 36, 2, imp=.7)
    A.poe(prisma('rosto', 'y', [(-14, 52), (14, 52), (13, 70, 7), (-13, 70, 7)], -250, -112, 4), 'borr', 'corpo', 2, 36, 2, imp=.6)
    for y in (-150, -214): A.poe(tubo('haste', 40, 56, 4, 'z', (0, y), 12), 'aco', 'corpo', 0, imp=.4)
    sola(A, -294, -66, 50); pente(A, 100, 150, 2, 64, 0, 11.6, 'aco', 2)
    for q in (-1, 1): A.poe(tubo('bip', 250, 392, 4.4, c=(q * 13, 9), n=12), 'aco', 'corpo', 0, imp=.4)
    A.poe(prisma('bipb', 'y', [(-19, 3, 3), (19, 3, 3), (19, 16, 3), (-19, 16, 3)], 378, 396, 3), 'aco', 'corpo', .8, imp=.6)
    A.pino('janela', 17, 112, 49); A.pino('boca', 0, 758, zc); A.pino('mira', 0, -62, ZM); A.pino('massa', 0, 250, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 262, 9); A.curso = 88
    A.dec = {'E': [('PRECISÃO ARCO', -40, 28, 5.4, 0), ('CAL .338   BR 0056', 104, -10, 3.8, 0)], 'D': [('TERMINAL BRUMA', -36, 28, 4.6, 0), ('LOTE 01', 110, -10, 3.8, 0)]}
    return A

def vigia():
    """precisao semiautomatica: fuzil comprido, guarda-mao esguio, luneta media"""
    A = Arma('vigia'); zc = 42; ZR = 60
    up = prisma('sup', 'y', oct_(17.6, 26, 61.5, 8, 5, 6), -46, 176); corta(up, prisma('fenda', 'x', [(96, 48, 2.6), (184, 48), (184, 53.8), (96, 53.8, 2.6)], -40, -9, 3)); janela(A, up, 74, 138, 42, 17.6, 18)
    for q in (-1, 1): corta(up, prisma('reb', 'x', [(-26, 36, 2), (60, 36, 2), (54, 45, 2), (-26, 45, 2)], *sorted((q * 16.4, q * 40)), 3))
    A.poe(up, 'alum', 'corpo', .7, 30, imp=1.15)
    lo = prisma('inf', 'x', [(-48, 27), (-48, 11, 7), (-34, 2, 8), (0, 1, 6), (90, 0), (92, -12, 3), (164, -12, 3), (168, 12, 4), (176, 20), (176, 27)], -13.6, 13.6, 5); A.poe(lo, 'espA', 'corpo', 1.3, 36, 2, imp=1.1); boca_poco(A, 98, 160, -36, 18, 16.6, 'espA'); comandos(A); A.poe(torno('bpente', [(13, 5.4), (17, 5.4), (17.8, 4.6)], 'x', (80, 12), 16), 'aco', 'corpo', 0)
    for y, z in ((-36, 17), (168, 20), (40, 18), (66, 18)):
        for q in (-1, 1): pinoredondo(A, q * (13.6 if y < 90 else 16.4), y, z, 2.8, q, alto=.9)
    alavE(A, 170, 50.9, 14.4); guardamao(A, 176.6, 470, 18.4, 22, 62.5, 'alum', 2.6, (5, 46, 8.5, 11), 10, False)
    A.poe(prisma('anel1', 'y', oct_(19.6, 21, 62.5, 10, 10), 176, 188), 'espA', 'corpo', .8); A.poe(prisma('anel2', 'y', oct_(19.2, 21.4, 62.5, 10, 10), 462, 472), 'aco', 'corpo', .8, imp=.7)
    zt = trilho(A, -40, 214, ZR, 'alum', imp=1.); trilho(A, 420, 466, ZR, 'alum', imp=.5); canoc(A, 176, 626, zc, 11.6, 9.4); freio(A, 620, zc, 12.8, 56, jan=4)
    ZM = zt + 30; luneta(A, -56, 196, ZM, zt, 15, 25, 20, 'alum')
    coronha_tubo(A, -46, 40, 150); co = prisma('cor', 'x', [(-96, 58, 5), (-94, 18, 8), (-150, 10, 14), (-232, -50, 12), (-290, -60, 6), (-290, 58, 6)], -15, 15, 5); corta(co, prisma('cv', 'x', [(-164, 6, 8), (-236, -34, 8), (-262, -40, 8), (-262, 6, 8)], -40, 40, 5)); A.poe(co, 'espB', 'corpo', 2, 36, 2, imp=.7); A.poe(prisma('rosto', 'y', [(-14, 57), (14, 57), (13, 71, 7), (-13, 71, 7)], -250, -118, 4), 'borr', 'corpo', 1.8, 36, 2, imp=.6); sola(A, -289, -60, 58)
    A.poe(prisma('apoio', 'x', [(330, 24), (336, 2, 5), (352, -4, 5), (368, 10, 10), (382, 24)], -8.5, 8.5, 5), 'poli', 'corpo', 1.6, 36, 2, imp=.8)
    pente(A, 99, 158, 0, 112, 0, 12, 'aco', 4); A.pino('boca', 0, 678, zc); A.pino('mira', 0, -56, ZM); A.pino('massa', 0, 196, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 276, 22); A.curso = 66
    A.dec = {'E': [('PRECISÃO VIGIA', -22, 38.2, 5, 0), ('CAL 7,62   BR 0560', 6, 12, 3.8, 0), ('SEG', 31, 9, 3.4, 1), ('TIRO', 14, 23.4, 3.2, 1)], 'D': [('TERMINAL BRUMA', -22, 38.4, 4.6, 0), ('LOTE 04', 116, 0, 4, 0)]}
    return A

def mastro():
    """metralhadora de apoio: caixa alta, tampa de alimentacao, fita saindo do cofre, bipe dobrado"""
    A = Arma('mastro'); zc = 40; ZR = 66
    cx = prisma('caixa', 'x', [(-66, 62, 3), (-66, 12, 8), (-46, 2, 8), (0, 1, 6), (90, 0), (176, 0, 4), (182, 14, 5), (182, 62, 3)], -19, 19, 5)
    for q in (-1, 1): corta(cx, prisma('reb', 'x', [(-46, 22, 3), (160, 22, 3), (160, 34, 3), (-46, 34, 3)], *sorted((q * 17.8, q * 40)), 3))
    corta(cx, prisma('jan', 'x', [(80, 36, 2), (130, 36, 2), (130, 50, 2), (80, 50, 2)], 8, 40, 2)); A.poe(cx, 'espA', 'corpo', 1.1, 32, 2, imp=1.15); bo = torno('bolt', [(76, 12), (132, 12), (134, 10)], 'y', (0, 43), 16); A.poe(bo, 'niq', 'ferrolho', .3, imp=.7); A.pivo('ferrolho', 0, 104, 43)
    for y in range(6):
        for q in (-1, 1): pinoredondo(A, q * 19, -50 + y * 40, 12 if y > 1 else 16, 2.6, q, alto=.8)
    # tampa de alimentacao (abre com dobradica atras)
    tp = prisma('tampa', 'x', [(-8, 62.4), (-8, 72, 4), (4, 75.4, 4), (150, 75.4, 6), (172, 66, 4), (172, 62.4)], -20.4, 20.4, 4); A.poe(tp, 'alum', 'tampa', 1.2, 34, 2, imp=1.2); A.pivo('tampa', 0, -8, 64); A.poe(tubo('dob', -22, 22, 4.4, 'x', (-10, 65), 14), 'aco', 'corpo', 0); zt = trilho(A, -2, 148, 74.4, 'alum', imp=1., peca='tampa')
    for q in (-1, 1): A.poe(prisma('tr', 'x', [(150, 60, 2), (166, 60, 2), (166, 70, 2), (150, 68, 2)], *sorted((q * 20, q * 23.4)), 2), 'aco', 'tampa', .5)
    A.pino('tampa', 0, 150, 76)
    # bandeja e fita
    A.poe(prisma('band', 'y', [(-34, 56.4, 1), (20, 56.4, 1), (20, 60.6, 1), (-34, 60.6, 1)], 84, 150, 2), 'aco', 'corpo', .5)
    comandos(A, (16, 14), 19); alavE(A, 158, 44, 17.4, 6.6, .08)
    # cofre: caixa presa embaixo; a fita sobe pelo lado esquerdo
    k = prisma('cofre', 'y', [(-48, -96, 8), (26, -96, 8), (26, -8, 4), (-48, -8, 8)], 88, 170, 4); A.poe(k, 'espB', 'pente', 2.2, 34, 2, imp=1.1)
    for i in range(4): A.poe(prisma('nerv', 'x', [(97 + i * 19, -88, 2), (103 + i * 19, -88, 2), (103 + i * 19, -20, 2), (97 + i * 19, -20, 2)], -49.6, -47.4, 2), 'espB', 'pente', .5, imp=.8)
    A.poe(prisma('tampinha', 'y', [(-49.5, -14, 3), (27.5, -14, 3), (27.5, -5, 3), (-49.5, -5, 3)], 86.5, 171.5, 3), 'poli', 'pente', 1., imp=.8); A.poe(prisma('engate', 'y', [(-10, -8), (10, -8), (10, 6), (-10, 6)], 96, 160), 'aco', 'pente', .8, imp=.4)
    P = [(-36, -4, 78), (-38.5, 8, 84), (-39.5, 21, 92), (-38, 33.5, 105), (-34, 45, 122), (-27, 54, 142), (-16, 60.4, 165), (-3.5, 63.6, 176)]
    for x, z, a in P:
        g = math.radians(a); dx, dz = math.cos(g), math.sin(g); nx, nz = -dz, dx
        c = torno('fita', [(94, 5.4), (95.5, 5.7), (128, 5.5), (133, 3.6), (138, 3.5), (147, 1.6)], 'y', (x, z), 10); pinta(c, 'cobre', lambda p, n: p.y > 137.5); A.poe(c, 'lat', 'pente', 0, imp=.6); A.poe(torno('elo', [(106, 6.2), (107, 6.5), (118, 6.5), (119, 6.2)], 'y', (x, z), 10), 'aco', 'pente', 0, imp=.4)
    A.pivo('pente', -10, 128, -8); A.extra['eixo'] = [-.35, -.93, 0]
    # cano com camisa vazada, alca de transporte, bipe
    cam = tubo('camisa', 182, 400, 20, c=(0, zc), n=22); corta(cam, tubo('ci', 176, 410, 17, c=(0, zc), n=18)); cs = [gira(prisma('f', 'z', [(-4, 200 + i * 38, 3.6), (4, 200 + i * 38, 3.6), (4, 226 + i * 38, 3.6), (-4, 226 + i * 38, 3.6)], zc, zc + 40, 2), 'y', a, (0, 0, zc)) for i in range(5) for a in (45, 90, 270, 315)]; corta(cam, junta(cs)); A.poe(cam, 'alum', 'corpo', .4, 40, imp=1.)
    gm = prisma('gm', 'y', [(-24, 34, 6), (-20, 10, 8), (20, 10, 8), (24, 34, 6), (24, 42, 3), (-24, 42, 3)], 190, 346, 4); corta(gm, tubo('gv', 180, 360, 20.2, c=(0, zc), n=22)); A.poe(gm, 'poli', 'corpo', 1.4, 36, 2, imp=1.)
    canoc(A, 182, 560, zc, 12.4, 10.6); freio(A, 554, zc, 13.6, 56, jan=4, rb=5.4)
    A.poe(prisma('tomada', 'y', [(-12, 24), (12, 24), (12, 50), (8, 66), (-8, 66), (-12, 50)], 398, 432), 'aco', 'corpo', 1., imp=.7)
    A.poe(tubo('pega', 196, 300, 7.6, c=(22, 82), n=14, ch=2), 'borr', 'corpo', 0, imp=.8); A.poe(loft('pegah', [[(x + r * math.cos(k * math.pi / 4), y, z + r * math.sin(k * math.pi / 4)) for k in range(8)] for x, y, z, r in ((22, 194, 82, 4.4), (16, 186, 74, 4.4), (6, 184, 60, 4.4))]), 'aco', 'corpo', 0, imp=.5)
    for q in (-1, 1): A.poe(tubo('bip', 250, 424, 5, c=(q * 16, 8), n=12), 'aco', 'corpo', 0, imp=.4); A.poe(tubo('bipe', 236, 254, 7, c=(q * 16, 8), n=12, ch=1.5), 'borr', 'corpo', 0, imp=.4)
    ZM = zt + 26; b = prisma('albase', 'y', [(-11, 60), (11, 60), (11, 78), (-11, 78)], -40, -14); A.poe(b, 'espA', 'corpo', .8); alca(A, -27, 78, ZM, 5.8, 7.8); massa(A, 416, 64, ZM, 11)
    co = prisma('cor', 'x', [(-62, 58, 6), (-64, 10, 8), (-116, 6, 18), (-210, -46, 14), (-286, -66, 8), (-290, 54, 8), (-160, 60, 24)], -16.5, 16.5, 6); corta(co, prisma('cv', 'x', [(-150, 0, 9), (-256, -44, 9), (-256, -4, 9), (-172, 12, 9)], -40, 40, 5)); A.poe(co, 'poli', 'corpo', 2.4, 36, 2, imp=.7); sola(A, -288, -65, 54)
    A.pino('janela', 20, 105, 43); A.pino('boca', 0, 612, zc); A.pino('mira', 0, -27, ZM); A.pino('massa', 0, 416, ZM); A.pino('md', 0, 0, 0); A.pino('me', 0, 262, 10); A.curso = 60
    A.dec = {'E': [('MASTRO', -44, 25, 6.4, 0), ('CAL 7,62   BR 0703', 14, 26, 4, 0), ('SEG', 32, 7, 3.4, 1)], 'D': [('TERMINAL BRUMA', -44, 25.6, 5, 0), ('LOTE 06', 40, 25.6, 5, 0)]}
    return A
