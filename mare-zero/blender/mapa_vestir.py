"""Terminal Bruma: enfeites, decalques, janelas, luminarias, fiacao e o fundo (nada aqui muda as rotas; so objetos encostados ganham colisao)."""
import math
import numpy as np
from mapa_base import BR, norm
from mapa_arte import *
import mapa_layout as L
PET, GRAF, BRAN, AMA, GALV, OXI, VERM, AZUL, CINZ = L.PET, L.GRAF, L.BRAN, L.AMA, L.GALV, L.OXI, L.VERM, L.AZUL, L.CINZ
N, S, O, LE = (0, 0, -1), (0, 0, 1), (-1, 0, 0), (1, 0, 0); CH = (0, 1, 0)
def no_chao(s, nome, x, z, l, h, giro=0, a=1, cor=BR): s.dec(nome, (x, 0, z), CH, l, h, giro, cor, a, up=(0, 0, -1))
def caixa_quadro(s, x, y, z, n, l=.5, h=.7, p=.2, cor=(.62, .65, .64), nome=None):
    """quadro eletrico de parede: n = normal da parede (eixo)"""
    ang = math.atan2(n[0], n[2])
    with s.em(x, y, z, ang):
        caixav(s, 'aco', -l / 2, -h / 2, 0, l / 2, h / 2, p, tinta=cor, sub=.35); caixav(s, 'cabo', l / 2 - .07, -.06, p, l / 2 - .04, .06, p + .015, tinta=(.06, .06, .06)); caixav(s, 'aco', -l / 2 - .01, h / 2, -.0, l / 2 + .01, h / 2 + .015, p + .02, tinta=cor)
        if nome: plaquinha(s, nome, (0, .08, p + .012), (0, 0, 1), min(l * .7, .3), min(l * .35, .15))
def faixa_pintada(s, p0, p1, larg=.12, nome='faixa'):
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0; c = np.linalg.norm(d); n = max(1, round(c / 2.4)); g = math.atan2(-d[1], d[0])
    for i in range(n): q = p0 + d * (i + .5) / n; no_chao(s, nome, q[0], q[1], c / n + .02, larg, g)
def sujeira_parede(s, eixo, c, a0, a1, y1, lado, passo=3.1, forca=.8, semrodape=False, h=1.5):
    n = {('x', -1): N, ('x', 1): S, ('z', -1): O, ('z', 1): LE}[eixo, lado]; a = a0; k = 0
    while a < a1 - .6:
        l = R.uniform(2.2, 3.4); P = (lambda y: (a + l / 2, y, c)) if eixo == 'x' else (lambda y: (c, y, a + l / 2)); s.dec(R.choice(('escorre1', 'escorre2', 'limo', 'escorre1')), P(y1 - h / 2), n, l, h, 0, BR, forca * R.uniform(.6, 1))
        if not semrodape and k % 1 == 0: s.dec(R.choice(('rodape1', 'rodape2')), P(.3), n, l * 1.1, .62, 0, BR, forca)
        a += l * R.uniform(.9, passo / 2.2); k += 1

def marcas_conteiner(s):
    for i, (c, R0, comp, cor, nome, porta) in enumerate(s.conts):
        s.M.append((R0, c))
        claro = sum(cor) / 3 > .62; t = (.12, .2, .24) if claro else BR
        for sz in (-1, 1):
            s.dec(f'marca{nome}', (-.35 * sz, 1.55, sz * 1.18), (0, 0, sz), 3.5, .98, 0, t); s.dec(f'cod{nome}', (2.05 * sz, 2.05, sz * 1.18), (0, 0, sz), 1.0, .5, 0, t); s.dec('ferrugem3', (R.uniform(-1.6, 1.6), 1.97, sz * 1.18), (0, 0, sz), 2.6, 1.0, 0, BR, .8); s.dec('escorre2', (R.uniform(-1, 1), 1.9, sz * 1.18), (0, 0, sz), 4.2, 1.1, 0, BR, .55); s.dec('rodape1', (0, .42, sz * 1.18), (0, 0, sz), 5.6, .5, 0, BR, .8)
        for sx in (-1, 1): s.dec('escorre1', (sx * 2.98, 1.9, 0), (sx, 0, 0), 2.1, 1.1, 0, BR, .6); s.dec(f'cod{nome}', (sx * 2.98, 1.9, -.55 * sx), (sx, 0, 0), .95, .47, 0, t); s.dec('ferrugem3', (sx * 2.98, .8, .2), (sx, 0, 0), 1.9, .6, math.pi if 0 else 0, BR, .7)
        s.M.pop()

def chao_pintado(s):
    # patio: area do guindaste, faixas de pedestre, setas, letras
    for z in (-22.3, -7.9): faixa_pintada(s, (-12.4, z), (21.8, z), .14)
    for x, z in ((6, -10.3),): no_chao(s, 'A', x, z, 1.9, 2.15)
    for x in (4.2, 7.8): faixa_pintada(s, (x, -14.6), (x, -11.4), .1)
    for z in (-14.6, -11.4): faixa_pintada(s, (4.2, z), (7.8, z), .1)
    no_chao(s, 'carga', -5.4, -14.4, 3.4, 1.17, .05); no_chao(s, 'carga', 16.6, -8.0, 3.2, 1.1, math.pi / 2)
    for x, z, g in ((-3.5, -5.9, pi / 2), (15.0, -5.9, -pi / 2), (-16.8, -13, 0), (22.0, -4.4, pi), (-12.0, 9.6, pi / 2), (23.4, 5.0, pi)): no_chao(s, 'seta', x, z, .8, 2.4, g)
    for x, z in ((-3.5, -5.6), (15.0, -5.6), (-15.6, -2.0), (21.6, -2.0)): no_chao(s, 'zebra', x, z, 2.2, 1.1 if abs(x) < 15.2 else 2.8)
    for a, b in (((-15.6, 2.0), (-15.6, 19.5)), ((-22.5, -7.2), (-15.2, -7.2)), ((21.2, 1.2), (21.2, 19.6)), ((25.2, -4.4), (25.2, 3.8)), ((25.2, 7.2), (25.2, 14.6))): faixa_pintada(s, a, b, .12)
    no_chao(s, 'pedestre', -19.2, 9.4, 1.1, 1.5, pi / 2); no_chao(s, 'pedestre', 23.2, -1.6, 1.1, 1.5); no_chao(s, 'pare', -21.6, 7.0, 2.4, .96, pi / 2); no_chao(s, 'pare', 27.2, 5.5, 2.2, .9, -pi / 2)
    # oficina
    no_chao(s, 'B', 5.0, 12.2, 1.9, 2.15); [faixa_pintada(s, a, b, .1) for a, b in (((-9.4, 5.3), (4, 5.3)), ((6.4, 5.3), (11.2, 5.3)), ((-9.4, 11.6), (3, 11.6)), ((-9.6, 5.3), (-9.6, 1.6)), ((11.2, 8.4), (16.2, 8.4)), ((11.2, 3.8), (11.2, 8.4)), ((16.2, 3.8), (16.2, 8.4)))]
    for x, z in ((-9.2, 8.5), (19.2, 14.6)): no_chao(s, 'zebra', x, z, 1.2, 4.6)
    for x, z in ((-5.6, 1.9), (10, 1.9)): no_chao(s, 'zebra', x, z, 2.2, 1.0)
    # marcas de uso
    for x, z, l, g in ((-18.5, -12.8, 5, .1), (-17.8, -6.5, 6, .02), (2, -16.2, 7, .12), (-2, -6.4, 5, 0), (12, -11.6, 6, -.25), (21.4, -17.5, 5, 1.5), (-18.8, 6.4, 6, 1.45), (-17.8, 16.8, 5, 1.6), (22.4, 11.5, 6, 1.52), (-2, 21.3, 6, .03), (6.5, 21.2, 5, -.05), (-7.2, 8.4, 5, .04), (16.8, 14.6, 5, .02), (29.2, 6, 4, .1), (-29, 9.6, 4, .05)): no_chao(s, 'pneu', x, z, l, l * .29, g, .8)
    for x, z, t in ((9.0, -19.6, 1.8), (-20.8, -13.4, 1.6), (13.4, 4.4, 1.9), (12.2, 8.0, 1.1), (-1.0, 8.9, 1.3), (17.6, 17.6, 1.6), (-19, 13.6, 1.4), (24.6, 8.4, 1.5), (-10, 23, 1.4), (-6.8, 14.0, 1.0), (28.6, 3.4, 1.2), (12.4, -16.8, 1.5), (-29.8, 5.8, 1.0)): no_chao(s, 'oleo', x, z, t, t * .9, R.uniform(0, 6), .85)
    for x, z, t, g in ((-20.2, -14.6, 3.2, 0), (0.2, -11.2, 2.6, 1.57), (16.2, -11.2, 3.0, 0), (22.8, -7.4, 2.4, 0), (-17.6, 4.6, 3.0, 0), (22.6, 15.4, 2.8, 0), (2.8, 22.2, 2.6, 0), (-27.4, 18.2, 2.4, 0), (-8.9, -18.4, 2.8, 1.57)): no_chao(s, 'remendo', x, z, t, t * .8, g, .9)
    for x, z in ((-16.9, 1.4), (19.8, -18.2), (-22.6, -13.2), (24.0, 13.2), (-9.4, 21.9), (-30.4, 14.8)): no_chao(s, 'tampa', x, z, .75, .75, R.uniform(0, 6))
    for x, z, g in ((-3.2, -9.9, 0), (4.4, -21.9, 0), (14.8, -21.9, 0), (-12.7, 7.6, pi / 2), (-12.7, 18.2, pi / 2), (-18.6, -8.0, 0), (21.0, 6.0, pi / 2), (21.0, -12.0, pi / 2), (0.6, 20.7, 0), (10.6, 20.7, 0), (-7.4, 20.7, 0), (29.0, 14.0, 0)): no_chao(s, 'ralo', x, z, .84, .42, g)
    for x, z, l, g in ((-8, -20.2, 4, .4), (3.4, -6.2, 3.6, 2.4), (18.6, -6.8, 3.6, .9), (-19.8, .4, 4, 1.9), (-17.0, 9.0, 3.4, .2), (22.6, 2.6, 4, 1.3), (23.6, 17.6, 3.4, 2.2), (-27.4, -14, 4, .7), (28.8, -8.8, 3.6, .2), (13.4, 22.2, 3.6, 0), (-3.6, 21.2, 3, 3.0), (-28.4, 8.2, 3.4, 1.0), (30, 11, 3.4, 2.7), (-3.8, 9.9, 3.2, .5), (9.4, 13.6, 3.4, 2.5), (17.2, 3.4, 3, 1.2)): no_chao(s, f'racha{1 + int(l * 5) % 2}', x, z, l, l * .5, g, .9)

def limites_vestidos(s):
    # norte: placas na cerca, defensas de pneu e cabecos no cais
    for x in (-22, -3, 14, 27): plaquinha(s, 'p_mar', (x, 1.75, -23.74), S, .8, .4)
    for x in np.arange(-36, 37, 8.0): s.cil('aco', (x, 0, -27.2), (x, .5, -27.2), .2, .15, seg=12, tinta=GRAF); s.cil('aco', (x - .32, .42, -27.2), (x + .32, .42, -27.2), .09, seg=8, tinta=GRAF)
    for x in np.arange(-34, 36, 5.6): s.prop('pneu', x, -.35, -28.62, 0, 1.25)
    for x in (-19, 21): s.prop('boiasv', x, 1.7, -23.66, 0, .95)
    for x in np.arange(-32, 33, 6.0): s.dec('escorre1', (x + R.uniform(-1, 1), .55, -23.7), S, 3.4, .6, 0, BR, .8); s.dec('rodape2', (x + 2, .2, -23.7), S, 3.6, .4, 0, BR, .8)
    # oeste: armazem
    sujeira_parede(s, 'z', -33, -23.5, 8, 7.0, 1, h=2.4); sujeira_parede(s, 'z', -33, 13.4, 23.6, 7.0, 1, h=2.4); s.dec('terminal', (-33, 5.4, 10.8), LE, 7.6, 1.37, 0, (.12, .3, .36)); s.dec('portao3', (-33.1, 2.9, 10.75), LE, 2.6, 1.08)
    for z, y, t in ((-20, 3.2, 1.6), (-7.6, 2.6, 1.2), (1.6, 4.0, 1.8), (17.4, 2.4, 1.3)): s.dec(f'reboco{1 + int(t * 10) % 2}', (-33, y, z), LE, t * 1.2, t * 1.2)
    for z in (-14, -1.0, 16): cano(s, [(-32.9, 7.1, z), (-32.9, .5, z), (-32.75, .3, z)], .06, (.75, .76, .73)); [s.barra('galv', (-33, y, z), (-32.83, y, z), .03, .16, tinta=GALV) for y in (1.5, 3.6, 5.8)]
    for z in (8.2, 13.3): s.prop('arandela', -32.98, 4.7, z, pi / 2, 1.2)
    # sul: muro do estande
    sujeira_parede(s, 'x', 24, -32.6, 32.6, 6.1, -1, h=2.2, passo=3.6)
    for x, y, t in ((-26.4, 2.8, 1.5), (-11.2, 3.4, 1.7), (.6, 2.2, 1.2), (12.2, 3.0, 1.9), (22.6, 2.4, 1.3)): s.dec(f'reboco{1 + int(t * 10) % 2}', (x, y, 24), N, t * 1.25, t * 1.25)
    for x in (-18.6, 3.9, 19.2): cano(s, [(x, 6.1, 23.9), (x, .5, 23.9), (x, .3, 23.76)], .06, (.75, .76, .73))
    for x, h in ((-12.6, 2.0), (6.0, 2.6), (17.4, 2.3)): ar_cond(s, x, h, 24, pi, 1.15)
    for x in np.arange(-30, 31, 10.0): s.prop('arandela', x, 3.7, 23.98, pi, 1.2)
    # leste: galpao de telha
    for z in np.arange(-22, 23, 5.2): s.dec('ferrugem3', (33.05, 5.9, z + R.uniform(-1, 1)), O, 3.6, 1.6, 0, BR, .85); s.dec('escorre2', (33.05, 5.7, z + 2), O, 3.4, 2.0, 0, BR, .5)
    sujeira_parede(s, 'z', 33, -17, 23.6, 1.6, -1, h=.7)
    for z in (-10, 3.2, 17.4): cano(s, [(32.93, 6.7, z), (32.93, .4, z)], .06, (.72, .74, .74))
    s.dec('patioa', (33.05, 4.4, -11), O, 4.2, 1.23, 0, (.12, .28, .33))
    # postes com fiacao
    for x, z, g in ((-23.6, -23.0, -pi / 2), (22.6, -23.0, -pi / 2), (-24.0, 23.2, pi / 2), (25.6, 23.2, pi / 2), (-15.0, 19.6, pi)): poste(s, x, z, 9.0, g)
    T = lambda x, z, g, q: (x + math.cos(g) * q, 8.75, z - math.sin(g) * q)
    for q in (-.65, -.25, .25, .65):
        catenaria(s, T(-23.6, -23, -pi / 2, q), T(22.6, -23, -pi / 2, q), 1.5, n=14); catenaria(s, T(22.6, -23, -pi / 2, q), T(25.6, 23.2, pi / 2, -q), 1.5, n=14); catenaria(s, T(-23.6, -23, -pi / 2, q), (-14, 3.85, -6 + q), .8, n=9); catenaria(s, T(-24, 23.2, pi / 2, q), T(-15, 19.6, pi, q), .3, n=5)
    for q in (-.3, .3): catenaria(s, T(-15, 19.6, pi, q), (-10.15, 6.4, 18.6 + q), .3, n=6); catenaria(s, T(-24, 23.2, pi / 2, q), (-23, 3.2, 20 + q * .3), .4, n=6)

def patio_vestido(s):
    x, _, z = L.OBJ_A
    with s.em(x, 0, z):
        for sz in (-1, 1):
            for a in (-.32, .32): caixav(s, 'cabo', a - .004, .22, sz * .38 - .003, a + .004, 1.7, sz * .38 + .003, tinta=(.03, .03, .03), faces='xXzZ')
            s.dec('p_painel', (0, 1.42, sz * .38), (0, 0, sz), .5, .25); s.dec('p_tensao', (.63, 1.42, sz * .38), (0, 0, sz), .38, .19); s.dec('rodape1', (0, .3, sz * .38), (0, 0, sz), 1.85, .24, 0, BR, .8)
            for k in range(7): s.barra('aco', (-.85, .36 + k * .055, sz * .385), (-.42, .36 + k * .055, sz * .385), .035, .012, up=(0, 1, sz * .8), tinta=(.10, .14, .16))
        caixav(s, 'cabo', -.8, 1.2, .38, -.46, 1.5, .395, tinta=(.02, .03, .03)); caixav(s, 'luz', -.77, 1.24, .39, -.49, 1.46, .399, tinta=(.10, .42, .34), faces='Z')
        for i, c in enumerate(((.1, .7, .2), (.8, .5, .05), (.7, .06, .04))): s.cil('luz', (-.1 + i * .1, 1.68, .38), (-.1 + i * .1, 1.68, .395), .018, seg=8, tinta=tuple(q * .6 for q in c))
        s.tubo('cabo', [(-.95, .5, 0), (-1.2, .2, .1), (-1.6, .02, .5), (-3.2, .02, 1.4), (-5.0, .02, 3.0), (-5.4, .02, 6.2)], .03, 6, tinta=(.03, .03, .03)); s.tubo('cabo', [(-.95, .4, .1), (-1.25, .15, .2), (-1.8, .02, .4), (-3.4, .02, 1.1), (-5.3, .02, 2.9), (-5.6, .02, 6.2)], .022, 6, tinta=(.28, .06, .04))
        for y, r in ((6.4, .32), (5.0, .22)): s.esfera('aco', (1.12, y, .12), r, 14, 5, (.80, .80, .77), esc=(1, 1, .32), de=0, ate=1)
        for k in range(3): s.barra('galv', (1.12 + .02, 3.2 + k * .5, -.08), (1.12 + .55, 3.2 + k * .5, .15), .02, tinta=GALV)
    for x, z in ((-1.0, -21.2), (9.6, -21.2), (-1.0, -9.0), (9.6, -9.0)): # guindaste: zebra e placa
        for sz in (-1, 1): s.dec('p_carga', (x + .62, .66, z + sz * .42), (0, 0, sz), .5, .286); s.dec('ferrugem3', (x - .3, .72, z + sz * .42), (0, 0, sz), 1.3, .45, 0, BR, .8)
        escada_m(s, x + .42, z, .9, 7.4, 'x')
    lona(s, -5.8, -20.4, .12, 2.8, 1.35, 1.7); pilha(s, -10.9, -21.9, 7, .1); pilha(s, 8.3, -23.0, 5, -.2); sacaria(s, -8.4, -22.6, .05, 5); fardo_canos(s, 15.9, -23.0, .02, 6, 4); tanque(s, 20.8, -6.9 - .0, 1.05, 3.0); s.prop('torre_luz', -11.6, 0, -9.9, .5, 1.25); s.colcaixa('metal', -12.3, 0, -10.6, -10.9, 1.4, -9.3)
    for x, z, t in ((-12.9, -21.0, .2), (-12.6, -20.4, 1.0)): s.prop('pneu', x, .17, z, 0, 1.2, R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]))
    s.prop('pneu', -12.9, .49, -21.0, .7, 1.2, R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])); s.prop('carrinho_m', 10.4, 0, -6.2, 2.7); s.prop('gas', -8.9, 0, -5.4, 0); s.prop('gas', -8.9, 0, -6.0, 1); s.colcaixa('metal', -9.2, 0, -6.3, -8.6, .95, -5.1)
    # casa de bombas
    sujeira_parede(s, 'x', -8.7, -14, -9.4, 3.6, -1, h=1.6); sujeira_parede(s, 'z', -9.4, -8.6, -4.7, 3.6, 1, h=1.6); sujeira_parede(s, 'z', -14.1, -8.6, -4.7, 3.6, -1, h=1.6); s.dec('p_tensao', (-10.7, 1.75, -8.7), N, .6, .3); s.dec('reboco1', (-9.4, 2.4, -6.4), LE, 1.4, 1.4); s.dec('reboco2', (-14.1, 2.2, -7.2), O, 1.3, 1.3); caixa_quadro(s, -9.4, 1.5, -7.6, LE, .5, .75, .2)
    cano(s, [(-10.2, 3.1, -8.85), (-10.2, .9, -8.85), (-10.2, .9, -9.35), (-10.2, .05, -9.35)], .055, (.10, .30, .36)); cano(s, [(-13.4, 2.6, -8.85), (-13.4, .05, -8.85)], .04, (.55, .13, .09))
    # galeria pelo lado de fora
    Z = -4.625
    sujeira_parede(s, 'x', Z, -13.8, 19.8, 3.5, -1, h=.9, passo=2.4); s.dec('p_gal', (-3.5, 2.85, Z), N, 1.7, .43); s.dec('p_gal', (15.0, 2.85, Z), N, 1.7, .43); s.dec('p_ofi', (-6.0, 2.9, Z), N, 1.3, .38); s.dec('p_epi', (-1.9, 1.75, Z), N, .56, .35); s.dec('p_vel', (17.1, 1.8, Z), N, .4, .52)
    for x in (-13.4, 2.2, 12.2, 19.4): cano(s, [(x, 3.5, Z - .08), (x, .35, Z - .08), (x, .2, Z - .22)], .05, (.75, .76, .73))
    for x in (-8.2, 1.6, 8.4, 18.6): s.prop('arandela', x, 3.05, Z, pi, 1.1)
    for x in (-10.2, 6.6): ar_cond(s, x, 3.7, -3.4, pi, 1.2)
    extintor(s, -1.4, .75, Z, N)

def oeste_vestido(s):
    for x, z, l in ((-23.0, 0, 0),):
        for a, b in ((3.1, 5.4), (8.6, 20)): sujeira_parede(s, 'z', -22.875, a, b, 3.2, 1, h=1.5); sujeira_parede(s, 'z', -23.125, a, b, 3.2, -1, h=1.5)
    sujeira_parede(s, 'x', 2.875, -25.3, -23.1, 3.2, -1); sujeira_parede(s, 'x', 20.275, -27.4, -23.2, 3.2, 1); s.dec('p_ofi', (-22.875, 2.4, 10.3), LE, 1.5, .44); s.dec('portao3', (-22.875, 2.35, 13.06), LE, 2.2, .92); s.dec('p_vel', (-22.875, 1.9, 4.6), LE, .5, .65); s.dec('p_epi', (-23.125, 1.7, 10.3), O, .64, .4); s.dec('p_pat', (-27.0, 2.4, 2.875), N, 0.01, .01)
    for a, b in ((-33, -28.5), (-25.5, -23)): [s.barra('aco', (q, 3.2, 3), (q + (.12), 3.65, 3), .03, tinta=GALV) for q in np.arange(a + .3, b, 1.0)]
    # pilastras do muro (quebram a parede lisa)
    for z in np.arange(3.4, 20, 2.76):
        if not 5.2 < z < 8.8: s.caixa('concreto', -23.2, 0, z - .14, -22.8, 3.2, z + .14, bis=.02, dens=16)
    s.caixa('concreto', -23.22, 3.2, 8.5, -22.78, 3.32, 20.2, bis=.02, dens=12); s.caixa('concreto', -23.22, 3.2, 3, -22.78, 3.32, 5.5, bis=.02, dens=12)
    for z in (4.36, 6.75, 9.14): s.caixa('concreto', -20.7, 0, z - .14, -20.3, 3.2, z + .14, bis=.02, dens=16)
    s.caixa('concreto', -20.72, 3.2, 4.15, -20.28, 3.32, 9.35, bis=.02, dens=12); [sujeira_parede(s, 'z', -20.5 + .125 * q, 4.3, 9.2, 3.2, q, h=1.5) for q in (-1, 1)]; s.dec('p_pat', (-20.625, 2.3, 5.55), O, 1.5, .44); s.dec('p_ofi', (-20.625, 2.3, 7.95), O, 1.5, .44); s.dec('reboco1', (-20.375, 1.5, 7.9), LE, 1.3, 1.3)
    # nascimento do ataque: posto de vistoria
    s.prop('carro', -29.7, 0, 18.4, pi / 2 + .06); s.colcaixa('metal', -31.9, 0, 17.5, -27.5, 1.4, 19.3); s.prop('mesa', -24.1, 0, 17.6, pi / 2); s.colcaixa('metal', -24.6, 0, 16.6, -23.6, .8, 18.6); s.prop('cadeira', -25.0, 0, 18.2, 1.2); s.prop('papelao', -24.1, .79, 17.1, .4, .7); s.prop('galao', -24.2, .79, 18.1, .4, .8); pilha(s, -24.0, 12.4, 6, .1); s.prop('saco', -23.6, 0, 10.2, 0); s.prop('saco', -23.7, 0, 9.6, 2); s.prop('camera', -22.85, 2.95, 8.9, pi / 2); s.prop('quadro1', -32.7, 0, 7.2, pi / 2); s.colcaixa('metal', -33, 0, 6.9, -32.4, 1.12, 7.5); caixa_quadro(s, -32.99, 1.6, 14.4, LE, .6, .8, .22, nome='p_tensao'); extintor(s, -33.0, .75, 13.6, LE); s.dec('p_ext', (-33.0, 1.75, 13.6), LE, .3, .41)
    with s.em(-31.4, 0, 4.9): # guarita
        janela(s, 'x', 1.2, -.9, .9, 1.0, 2.1, 3, 1); janela(s, 'z', 1.42, -1.2, .5, 1.0, 2.1, 3, 1); s.caixa('madeira', -.95, .92, .75, 1.3, .96, 1.1, tinta=(.5, .4, .3), dens=16); s.prop('cadeira', .1, 0, .1, .3); tubo_luz(s, (0, 2.62, 0), 'x', 1.2, .5); s.dec('p_term', (.0, 2.42, 1.275), S, 1.2, .45)
    # patio de conteineres
    pilha(s, -30.6, -22.6, 8, .06); pilha(s, -24.6, -11.6, 4, .4); fardo_canos(s, -18.4, -22.9, 0, 5, 4, .16, (.62, .36, .26)); s.prop('saco', -31.9, 0, -7.55, 1); s.prop('bombona', -32.6, 0, -7.6, 1); s.prop('bombona', -32.55, 0, -8.2, 2); s.colcaixa('metal', -33, 0, -8.5, -31.6, .88, -7.3); carretel(s, -24.7, .9, .9, .62, .8); s.prop('hand' if 0 else 'carrinho_m', -19.0, 0, -7.6, 2.4); tanque(s, -31.4, .9 - .2, .85, 2.6, cor=(.70, .72, .70), faixa=OXI)
    # rua oeste
    sacaria(s, -18.0, 17.6, .1, 5); sacaria(s, -16.4, 17.9, -.05, 4)
    lona(s, -21.3, 13.9, pi / 2 + .05, 2.5, 1.25, 1.5, cor=(.34, .33, .22)); pilha(s, -11.0, 17.4, 9, .05); s.prop('quadro2', -10.4, 0, 13.0, -pi / 2); s.colcaixa('metal', -10.75, 0, 12.5, -10.15, 1.12, 13.5); s.prop('gas', -10.6, 0, 4.4, 0); s.prop('gas', -10.6, 0, 3.7, 1); s.colcaixa('metal', -10.95, 0, 3.4, -10.2, .95, 4.8)
    X = -10.125; sujeira_parede(s, 'z', X, 1.2, 5.8, 1.4, -1, h=.9); sujeira_parede(s, 'z', X, 11.4, 19.8, 1.4, -1, h=.9)
    for z in (2.6, 13.4, 16.4, 18.8): s.dec('ferrugem3', (-10.07, 5.8, z), O, 3.0, 2.0, 0, BR, .9); s.dec('escorre2', (-10.07, 5.8, z + .8), O, 3.0, 2.2, 0, BR, .5)
    s.dec('oficinab', (-10.07, 5.65, 8.5), O, 5.2, 1.22, 0, (.10, .27, .33)); s.prop('arandela', -10.1, 4.9, 5.0, -pi / 2, 1.2); s.prop('arandela', -10.1, 4.9, 12.0, -pi / 2, 1.2); s.dec('p_ofi', (X, .9, 3.4), O, .01, .01); cano(s, [(-10.2, 6.9, 1.4), (-10.2, .4, 1.4), (-10.36, .2, 1.4)], .06, (.72, .74, .74)); cano(s, [(-10.2, 6.9, 19.6), (-10.2, .4, 19.6)], .06, (.72, .74, .74))

def galeria_vestida(s):
    Zn, Zs = -4.375, .875
    for x in np.arange(-11.8, 20, 4.42): tubo_luz(s, (x, 3.36, -1.75), 'x', 1.25, 1.0 if int(x) % 3 else .12)
    s.barra('galv', (-13.9, 3.18, .55), (19.9, 3.18, .55), .07, .34, .008, 'U', up=(0, 0, 1), tinta=GALV, passo=2.2)
    for k, (dz, r, c) in enumerate(((.42, .02, (.03, .03, .03)), (.5, .026, (.04, .04, .05)), (.58, .02, (.32, .06, .04)), (.66, .018, (.03, .03, .03)))): s.tubo('cabo', [(x, 3.21 + .012 * math.sin(x * 1.7 + k), dz) for x in np.arange(-13.9, 20, 4.2)], r, 5, tinta=c)
    for y, r, c in ((3.22, .07, (.10, .30, .36)), (3.02, .05, (.55, .13, .09)), (2.88, .035, (.75, .76, .73))):
        cano(s, [(x, y, -4.16) for x in np.arange(-13.8, 20, 5.6)], r, c)
    for x in np.arange(-12.6, 20, 2.8): s.barra('galv', (x, 3.5, -4.16), (x, 2.82, -4.16), .025, tinta=GALV); s.barra('galv', (x, 3.5, .55), (x, 3.15, .55), .02, tinta=GALV)
    cano(s, [(7.4, 3.02, -4.16), (7.4, 1.2, -4.24), (7.4, .9, -4.24)], .045, (.55, .13, .09)); s.cil('aco', (7.4, 1.25, -4.24), (7.4, 1.25, -4.02), .02, seg=6, tinta=VERM); s.cil('aco', (7.4, 1.25, -4.03), (7.4, 1.25, -4.0), .1, seg=12, tinta=VERM)
    sujeira_parede(s, 'x', Zs, -13.8, 19.8, 3.4, -1, h=1.2, passo=2.5, forca=.6); sujeira_parede(s, 'x', Zn, -13.8, 19.8, 1.05, 1, h=.6, passo=2.5, forca=.6)
    for x, q in ((-12.4, .5), (-1.2, .6), (5.8, .5), (13.2, .6)): caixa_quadro(s, x, 1.5, Zs, N, q, .8, .18, nome='p_tensao'); s.cil('galv', (x, 1.9, Zs - .08), (x, 3.2, Zs - .08), .022, seg=6, tinta=GALV)
    for x in (-2.6, 12.0): extintor(s, x, .8, Zs, N); s.dec('p_ext', (x, 1.78, Zs), N, .3, .41)
    s.dec('p_ofi', (-3.6, 2.0, Zs), N, 1.2, .35); s.dec('p_ofi', (7.4, 2.0, Zs), N, 1.2, .35); s.dec('p_saida', (17.6, 2.2, Zs), N, .7, .26); s.dec('p_fumar', (3.0, 1.75, Zs), N, .45, .3); s.dec('papel', (1.4, 1.6, Zs), N, .22, .29, .03); s.dec('papel', (1.7, 1.55, Zs), N, .22, .29, -.05); s.dec('reboco2', (-9.6, 1.9, Zs), N, 1.5, 1.5); s.dec('reboco1', (16.2, 1.7, Zs), N, 1.3, 1.3); s.dec('racha1', (9.6, 2.7, Zs), N, 2.4, 1.2)
    s.prop('caixa_pl', 5.0, 0, .45, 0); s.prop('caixa_pl', 5.05, .53, .42, .1); s.colcaixa('madeira', 4.7, 0, .05, 5.35, 1.05, .87); s.prop('vassoura' if 0 else 'escada_m', 18.9, 0, .35, 0, .9); s.colcaixa('metal', 18.3, 0, .0, 19.5, 1.5, .8); s.prop('saco', -13.4, 0, .4, 0, .8)
    for a in (-1.2, 1.2): s.prop('p' if 0 else 'galao', 11.6 + a * .2, 0, .55, a)
    for c, sg in ((-14.125, O), (20.125, LE)): s.dec('p_gal', (c, 2.95, -1.9), sg, 1.9, .48); s.dec('escorre1', (c, 3.0, -1.9), sg, 4.4, 1.0, 0, BR, .6)
    # portas de aco abertas, encostadas
    porta_aberta(s, 'x', .85, -6.7, -1, 1.05, -1, ang=0.06); porta_aberta(s, 'x', .85, 11.1, 1, 1.05, -1, ang=.06); porta_aberta(s, 'x', -4.62, -2.4, 1, 1.05, -1, ang=.08); porta_aberta(s, 'x', -4.62, 13.9, -1, 1.05, -1, ang=.08)

def oficina_vestida(s):
    Zn, Zs = 1.125, 19.875; X0, X1 = -9.93, 19.93
    for a in (-9.2, -3.6, 2.0, 7.6, 13.2): janela(s, 'x', 1, a, a + 4.4, 4.5, 6.4, 6, 3, PET, quebra=.07)
    sujeira_parede(s, 'x', Zn, -9.8, 19.8, 4.4, 1, h=2.2, forca=.6); sujeira_parede(s, 'x', .875, -9.8, 19.8, 6.9, -1, h=.45, forca=.8, semrodape=True)
    for z in (3.4, 13.4, 17.6): s.dec('ferrugem3', (X0, 5.9, z), LE, 3.2, 1.8, 0, BR, .8)
    for z in (3, 7.4, 10.8, 18.6): s.dec('ferrugem3', (X1, 5.9, z), O, 3.2, 1.8, 0, BR, .8)
    s.dec('oficinab', (-1.0, 3.35, Zn), S, 4.4, 1.03, 0, (.12, .28, .33)); s.dec('p_epi', (12.0, 1.8, Zn), S, .64, .4); s.dec('p_gal', (-5.6, 2.75, Zn), S, 1.6, .4); s.dec('p_pat', (10.0, 2.75, Zn), S, 1.5, .44); s.dec('p_fumar', (-7.6, 1.9, Zn), S, .5, .33); s.dec('p_carga', (7.8, 1.9, Zn), S, .5, .286); s.dec('reboco1', (4.4, 2.6, Zn), S, 1.6, 1.6); s.dec('reboco2', (16.6, 2.4, Zn), S, 1.7, 1.7)
    for x in (7.2, 8.4): [s.dec('p_carga', (x, 6.25, 9), (sg, 0, 0), .01, .01) for sg in (-1, 1)]
    # calha de cabos, dutos e canos na parede norte
    cano(s, [(x, 4.1, 1.28) for x in np.arange(-9.6, 20, 5.8)], .09, (.60, .62, .61)); cano(s, [(x, 3.86, 1.24) for x in np.arange(-9.6, 20, 5.8)], .05, (.10, .30, .36)); cano(s, [(12.6, 3.86, 1.24), (12.6, 1.0, 1.24), (12.6, 1.0, 1.7), (12.6, .7, 2.0)], .05, (.10, .30, .36)); cano(s, [(3.2, 4.1, 1.28), (3.2, 1.9, 1.28)], .05, (.60, .62, .61))
    s.cil('galv', (-9.6, 5.9, 18.4), (19.6, 5.9, 18.4), .3, seg=14, tinta=GALV, anel=14)
    for x in (-6.4, -.8, 5, 10.8, 16.6): s.cil('galv', (x, 5.9, 18.4), (x, 5.35, 18.4), .2, .26, seg=12, tinta=GALV); s.barra('galv', (x + 1, 6.2, 18.4), (x + 1, 6.9, 18.4), .02, tinta=GALV)
    # luminarias
    for x in (-7, -1, 11, 17):
        for z in (6.6, 13.2): s.prop('lampada', x, 6.75, z, 0, 1.15); s.esfera('luz', (x, 5.22, z), .075, 8, 4, (.9, .82, .66))
    for x in (-4.6, 2.5, 7.6, 14.4): tubo_luz(s, (x, 3.5, 1.5), 'x', 1.25, 1.0); [s.barra('galv', (x + d, 3.55, 1.13), (x + d, 3.55, 1.5), .02, tinta=GALV) for d in (-.5, .5)]
    # posto do motor
    with s.em(13.6, 0, 6.2): s.prop('carrinho', -1.4, 0, 1.55, .2); s.colcaixa('metal', -2.0, 0, 1.2, -.8, .9, 1.9); s.prop('caixa_pl', 1.2, 0, 1.3, .3); s.tubo('cabo', [(1.6, .7, 0), (2.4, .05, .3), (3.4, .02, -.5), (4.6, .02, -2.8), (5.4, .02, -4.6)], .02, 5, tinta=(.5, .32, .05))
    s.prop('compressor', 18.7, 0, 2.6, .1, 1.1); s.colcaixa('metal', 18.35, 0, 1.6, 19.1, 1.3, 3.6); s.prop('solda', 18.9, 0, 5.2, -pi / 2); s.colcaixa('metal', 18.5, 0, 4.7, 19.4, 1.5, 5.7); s.prop('gas', 19.3, 0, 7.0, 0); s.prop('gas', 19.3, 0, 7.6, 1); s.colcaixa('metal', 19.0, 0, 6.7, 19.7, .95, 7.9); fardo_canos(s, -3.6, 1.75, 0, 3.2, 3, .08); s.prop('carrinho_m', 6.0, 0, 1.6, 0); s.prop('estante_m', 4.9, 0, 1.55, 0); s.colcaixa('metal', 4.4, 0, 1.2, 5.4, 2, 1.9); s.prop('papelao', 4.7, .62, 1.55, .1, .8); s.prop('engradado', 5.1, 1.2, 1.55, 0, .75)
    for x in (13.4, 14.2, 15.0): s.prop('bombona', x, 0, 1.65, x); 
    s.colcaixa('metal', 13.1, 0, 1.35, 15.3, .9, 1.95); quad = [caixa_quadro(s, x, 1.6, Zn, S, .6, .9, .22, nome='p_tensao') for x in (-8.9, 7.2, 16.6)]; extintor(s, 12.0, .75, Zn, S); extintor(s, -4.2, .75, Zn, S); s.dec('p_ext', (-4.2, 1.8, Zn), S, .3, .41)
    pilha(s, -8.9, 14.2, 5, .05); s.prop('caixa_m', -8.9, .69, 14.2, .1); s.prop('papelao', -7.0, 1.1, 3.2, .4); carretel(s, -.9, 12.4, .5, .6, .7); s.prop('pneu', 16.2, .19, 10.9, 0, 1.4, R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])); s.prop('pneu', 16.25, .56, 10.88, 1, 1.4, R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])); s.colcil('metal', 16.2, 0, 10.9, .65, .75, 8)
    # objetivo B: central de forca
    x, _, z = L.OBJ_B
    with s.em(x, 0, z):
        for sz in (-1, 1):
            for a in (-.3, .3): caixav(s, 'cabo', a - .004, .2, sz * .36 - .003, a + .004, 1.65, sz * .36 + .003, tinta=(.03, .03, .03), faces='xXzZ')
            s.dec('p_tensao', (0, 1.35, sz * .36), (0, 0, sz), .5, .25); s.dec('p_painel', (.6, 1.35, sz * .36), (0, 0, sz), .4, .2); s.dec('rodape1', (0, .3, sz * .36), (0, 0, sz), 1.7, .3)
            for k in range(8): s.barra('aco', (.38, .32 + k * .05, sz * .365), (.82, .32 + k * .05, sz * .365), .03, .012, up=(0, 1, sz * .8), tinta=(.2, .16, .05))
        for i, c in enumerate(((.1, .7, .2), (.1, .7, .2), (.8, .5, .05), (.7, .06, .04))): s.cil('luz', (-.75 + i * .09, 1.5, .36), (-.75 + i * .09, 1.5, .375), .018, seg=8, tinta=tuple(q * .6 for q in c)); s.cil('luz', (-.75 + i * .09, 1.5, -.36), (-.75 + i * .09, 1.5, -.375), .018, seg=8, tinta=tuple(q * .6 for q in c))
        for d, c in ((-.5, (.03, .03, .03)), (-.35, (.03, .03, .03)), (-.2, (.35, .06, .04))): s.tubo('cabo', [(d, 1.7, 0), (d, 2.3, .05), (d + .3, 3.4, -.1), (d + 1.2, 5.6, -.2)], .025, 5, tinta=c)
        s.tubo('cabo', [(.9, .4, 0), (1.3, .05, .2), (2.4, .02, -.4), (3.6, .02, .3), (6.4, .02, -.2), (8.2, .3, -2.6)], .03, 6, tinta=(.03, .03, .03))
    # escritorio
    janela(s, 'x', 15.6, 1.6, 4.2, 1.0, 2.1, 3, 1, GRAF); janela(s, 'x', 15.6, 5.2, 7.8, 1.0, 2.1, 3, 1, GRAF)
    for x in (.8, 6.4): tubo_luz(s, (x, 2.85, 17.8), 'x', 1.25, .8)
    s.prop('mesa', 6.6, 0, 16.35, 0); s.colcaixa('madeira', 5.6, 0, 15.9, 7.6, .79, 16.85); s.prop('cadeira', 6.4, 0, 17.4, .2); s.prop('estante_m', -1.7, 0, 18.9, pi / 2); s.prop('estante_m', -1.7, 0, 17.9, pi / 2); s.colcaixa('metal', -2.0, 0, 17.4, -1.4, 2, 19.4); s.prop('papelao', -1.7, .62, 18.9, 1.5, .75); s.prop('papelao', -1.7, 1.2, 17.9, 1.6, .75); s.prop('quadro_p', 1.5, 1.6, 19.86, pi, 1.2); s.dec('papel', (2.1, 1.65, 19.875), N, .24, .31, .04); s.dec('papel', (2.4, 1.6, 19.875), N, .24, .31, -.03); s.dec('p_epi', (5.6, 1.75, 19.875), N, .56, .35); s.dec('p_saida', (3.9, 2.6, 19.875), N, .7, .26); s.dec('p_saida', (.9, 2.55, 15.54), N, .6, .22); caixav(s, 'cabo', 6.1, .79, 16.2, 6.55, 1.12, 16.24, tinta=(.04, .04, .05)); caixav(s, 'cabo', 6.05, .79, 16.45, 6.6, .81, 16.62, tinta=(.07, .07, .07)); sujeira_parede(s, 'x', 19.875, -2, 8.6, 2.9, -1, h=1.2, forca=.5)
    # mezanino
    s.prop('caixa_m', -6.2, 3.2, 19.3, pi / 2); s.prop('caixa_m', -4.9, 3.2, 19.3, pi / 2); caixote(s, 1.2, 19.0, .05, 3.2, 1.2, 1.0, 1.0); caixote(s, 8.6, 18.9, -.1, 3.2, 1.3, 1.1, 1.0); s.prop('papelao', 2.6, 3.2, 19.2, .3); s.prop('bombona', 12.2, 3.2, 19.3, 0); s.colcaixa('madeira', -6.9, 3.2, 18.9, -4.2, 3.7, 19.8); s.prop('estante_m', 5.0, 3.2, 19.4, pi); s.colcaixa('metal', 4.5, 3.2, 19.0, 5.5, 5.2, 19.87); s.prop('engradado', 5.0, 3.82, 19.4, 0, .75); s.prop('papelao', 4.9, 4.4, 19.4, .1, .75)
    for x in (-4.6, .6, 5.8, 11.0): tubo_luz(s, (x, 6.05, 19.62), 'x', 1.25, 1.0); [s.barra('galv', (x + d, 6.1, 19.62), (x + d, 6.1, 19.95), .02, tinta=GALV) for d in (-.5, .5)] # luz do mezanino
    for x in (-5, 1, 7, 12.6): tubo_luz(s, (x, 2.86 if x < -2.1 or x > 8.7 else 2.86, 15.35), 'x', 1.25, .7)
    s.dec('p_carga', (3.3, 3.1, 15.2), N, .01, .01)

def sul_vestido(s):
    Z = 20.125; sujeira_parede(s, 'x', Z, -9.8, 19.8, 3.2, 1, h=1.5)
    for x, t in ((-7.8, 1.5), (7.6, 1.6), (17.6, 1.4)): s.dec(f'reboco{1 + int(t * 10) % 2}', (x, 1.9, Z), S, t * 1.2, t * 1.2)
    for x in (-6, 0, 11, 16): s.dec('ferrugem3', (x, 5.9, 20.07), S, 3.4, 1.8, 0, BR, .85); s.dec('escorre2', (x + 2, 5.7, 20.07), S, 3.4, 2.4, 0, BR, .5)
    for x in (-3.2, 12.4): cano(s, [(x, 6.9, 20.2), (x, .4, 20.2), (x, .2, 20.36)], .06, (.75, .76, .73))
    s.dec('p_ofi', (1.6, 2.3, Z), S, 1.3, .38); s.dec('p_epi', (5.6, 1.7, Z), S, .6, .375); s.prop('arandela', 3.9, 2.85, Z, 0, 1.1); ar_cond(s, 6.6, 2.4, 20.125, 0, 1.15); ar_cond(s, 9.0, 2.4, 20.125, 0, 1.15); ar_cond(s, -1.4, 2.4, 20.125, 0, 1.15); porta_aberta(s, 'x', 20.13, 4.8, 1, .88, 1, ang=.07); porta_aberta(s, 'x', 20.13, 3.0, -1, .88, 1, ang=.07)
    s.prop('quadro1', -.4, 0, 20.4, 0); s.colcaixa('metal', -.7, 0, 20.12, -.1, 1.12, 20.65); s.prop('saco', -6.9, 0, 22.4, 1); s.prop('saco', -7.2, 0, 23.1, 2.2, 1.1); s.prop('saco', -2.9, 0, 23.4, .4); pilha(s, 1.2, 23.3, 8, .08); pilha(s, 18.6, 23.2, 5, -.1); s.prop('cadeira', 5.9, 0, 20.9, 2.8); s.prop('papelao', 17.6, 0, 20.6, .3)
    pilha(s, -16.6, 23.2, 7, .1); s.prop('pneu', -18.4, .49, 23.6, .2, 1.25); s.prop('bombona', -10.4 - 1.6, 0, 23.5, 0); s.colcil('metal', -12.0, 0, 23.5, .26, .88, 8)

def leste_vestido(s):
    for a, b in ((-4.9, 3.9), (7.1, 14.9)): sujeira_parede(s, 'z', 25.875, a, b, 3.2, -1, h=1.5); sujeira_parede(s, 'z', 26.125, a, b, 3.2, 1, h=1.5)
    for z in np.arange(-4.6, 15, 2.76):
        if not 3.7 < z < 7.3: s.caixa('concreto', 25.8, 0, z - .14, 26.2, 3.2, z + .14, bis=.02, dens=16)
    s.caixa('concreto', 25.78, 3.2, -5.1, 26.22, 3.32, 4.0, bis=.02, dens=12); s.caixa('concreto', 25.78, 3.2, 7.0, 26.22, 3.32, 15.1, bis=.02, dens=12)
    s.dec('p_pat', (25.875, 2.3, -3.2), O, 1.5, .44); s.dec('p_ofi', (25.875, 2.3, 10.58), O, 1.5, .44); s.dec('p_pat', (26.125, 2.3, 2.2), LE, 1.5, .44); s.dec('p_ofi', (26.125, 2.3, 10.58), LE, 1.5, .44); s.dec('reboco1', (25.875, 1.7, 12.4), O, .01, .01)
    # nascimento da defesa
    s.prop('quadro2', 32.7, 0, 3.0, -pi / 2); s.colcaixa('metal', 32.4, 0, 2.5, 33, 1.12, 3.5); pilha(s, 31.9, -3.9, 7, .05); s.prop('mesa', 26.7, 0, 9.6, pi / 2); s.colcaixa('metal', 26.2, 0, 8.6, 27.2, .8, 10.6); s.prop('cadeira', 27.6, 0, 9.4, -1.2); s.prop('galao', 26.7, .79, 9.2, .4, .8); s.prop('papelao', 26.7, .79, 10.1, .1, .7); caixote(s, 27.0, 13.9, .1); s.prop('gerador', 32.4, 0, 14.0, -pi / 2, 1.1); s.colcaixa('metal', 32.0, 0, 13.5, 32.9, .65, 14.5); extintor(s, 33.0, .75, 7.4, O); s.dec('p_ext', (33.0, 1.3, 7.4), O, .01, .01); s.prop('camera', 25.85, 2.95, 7.3, -pi / 2); s.prop('saco', 26.7, 0, -4.2, 0); s.prop('hidrante' if 0 else 'galao', 26.6, 0, -3.5, 1)
    # rua leste
    X = 20.125; sujeira_parede(s, 'z', X, 1.2, 12, 1.4, 1, h=.9); sujeira_parede(s, 'z', X, 17.2, 19.8, 1.4, 1, h=.9); s.dec('oficinab', (20.07, 5.65, 14.6), LE, 5.2, 1.22, 0, (.10, .27, .33))
    for z in (2.6, 5.6, 9, 18.6): s.dec('ferrugem3', (20.07, 5.8, z), LE, 3.0, 2.0, 0, BR, .9); s.dec('escorre2', (20.07, 5.8, z + .8), LE, 3.0, 2.2, 0, BR, .5)
    cano(s, [(20.2, 6.9, 1.4), (20.2, .4, 1.4), (20.36, .2, 1.4)], .06, (.72, .74, .74)); cano(s, [(20.2, 6.9, 19.6), (20.2, .4, 19.6)], .06, (.72, .74, .74)); ar_cond(s, 20.08, 2.3, 7.4, pi / 2, 1.15); ar_cond(s, 20.08, 2.3, 9.2, pi / 2, 1.15); s.prop('quadro1', 20.45, 0, 10.6, pi / 2); s.colcaixa('metal', 20.1, 0, 10.3, 20.75, 1.12, 10.9); s.prop('arandela', 20.1, 4.9, 11.4, pi / 2, 1.2); s.prop('arandela', 20.1, 4.9, 17.8, pi / 2, 1.2)
    lona(s, 24.9, 11.2, pi / 2, 2.3, 1.2, 1.4); s.prop('bombona', 20.6, 0, 3.0, 0); s.prop('bombona', 20.6, 0, 3.6, 2); s.colcaixa('metal', 20.3, 0, 2.7, 20.9, .88, 3.9); pilha(s, 21.0, 18.7, 6, .1) if 0 else None
    # predio administrativo
    janela(s, 'x', -18.2, 30.9, 32.4, 1.1, 2.3, 3, 2, BRAN); janela(s, 'x', -18.2, 28.2, 29.8, 3.7, 4.9, 3, 2, BRAN); janela(s, 'x', -18.2, 30.9, 32.4, 3.7, 4.9, 3, 2, BRAN); janela(s, 'z', 27.6, -22.6, -21.0, 1.1, 2.3, 3, 2, BRAN); janela(s, 'z', 27.6, -22.6, -21.0, 3.7, 4.9, 3, 2, BRAN); s.caixa('chapa', 29.0, 0, -18.3, 30.1, 2.1, -18.24, faces='Z', tinta=PET, dens=20)
    sujeira_parede(s, 'x', -18.075, 27.7, 33, 5.8, 1, h=1.8); sujeira_parede(s, 'z', 27.475, -23.6, -18.2, 5.8, -1, h=1.8); s.dec('p_term', (28.35, 2.6, -18.075), S, .9, .34); s.dec('reboco2', (27.475, 2.6, -19.4), O, 1.5, 1.5); ar_cond(s, 27.475, 3.0, -20.0, -pi / 2, 1.15); s.prop('arandela', 29.55, 2.4, -18.07, 0, 1.0)
    sacaria(s, 26.6, -23.0, 0, 5); s.prop('saco', 24.9, 0, -23.1, 0); fardo_canos(s, 30.4, -16.2, .02, 3.4, 3, .15, (.62, .36, .26)); tanque(s, 31.6, -6.4, .0, 2.4) if 0 else None

def treino_vestido(s):
    for x in np.arange(-18, 16, 4.4):
        for z in (28.2, 31.8): tubo_luz(s, (x, 4.45, z), 'x', 1.25, 1.0)
    for a in (-17, -11, -5, 1, 7): janela(s, 'x', 26, a, a + 3, 2.9, 3.9, 4, 1, GRAF)
    for d in (10, 20, 30):
        x = -15.4 + d
        if x < 14.5: faixa_pintada(s, (x, 26.3), (x, 33.7), .1, 'faixab')
    sujeira_parede(s, 'x', 26.125, -19.8, 16.8, 4.6, 1, h=1.3, forca=.5); sujeira_parede(s, 'x', 33.875, -19.8, 16.8, 4.6, -1, h=1.3, forca=.5); s.dec('p_epi', (-18.6, 1.8, 26.125), S, .64, .4); s.dec('p_fumar', (-17.6, 1.8, 26.125), S, .5, .33); caixote(s, -18.9, 32.8, .05); s.prop('caixa_m', -18.2, 0, 27.2, 0); s.prop('cadeira', -17.6, 0, 32.9, .6); s.prop('estante_m', -19.5, 0, 30.4, pi / 2); s.colcaixa('metal', -19.87, 0, 29.9, -19.2, 2, 30.9); caixa_quadro(s, -19.87, 1.6, 28.8, LE, .6, .9, .2, nome='p_tensao')
    for z in (27.6, 30, 32.4): s.dec('oleo', (-15.2, 0, z), CH, 1.2, 1.0, z, BR, .3, up=(0, 0, -1))

def fundo(s):
    """silhuetas baratas longe do jogo: mar, morros, navio, guindastes, galpoes vizinhos"""
    with s.reg('fundo'):
        for i in range(8): # mar em tiras
            for j in range(5): z = [-28.4, -48, -85, -140, -210, -290]; x = np.linspace(-290, 290, 9); s.face('agua', [(x[i], -2.2, z[j]), (x[i + 1], -2.2, z[j]), (x[i + 1], -2.2, z[j + 1]), (x[i], -2.2, z[j + 1])], (.10, .17, .18), uv=[(0, 0)] * 4)
        # morros (serra do mar) em duas camadas
        for raio, h0, cor, sem in ((282, 40, (.27, .35, .36), 1), (235, 21, (.19, .27, .23), 5)):
            a = np.linspace(-.12, math.pi + .12, 60) if raio > 250 else np.linspace(.1, math.pi - .1, 60); alt = [h0 * (.35 + .65 * abs(math.sin(q * 2.3 + sem) * .6 + math.sin(q * 5.1 + sem * 2) * .3 + math.sin(q * 11.7 + sem) * .13)) * min(1, .15 + 2.2 * max(0, math.sin(q) + .12)) for q in a]
            for i in range(59): p = lambda k, y: (math.cos(a[k]) * raio, y, math.sin(a[k]) * raio); s.face('fundo', [p(i, -3), p(i + 1, -3), p(i + 1, alt[i + 1]), p(i, alt[i])][::-1], cor); q = lambda k: (math.cos(a[k]) * raio * 1.02, alt[k] * .6, math.sin(a[k]) * raio * 1.02)
        for x0, x1, z, h in ((-290, -120, -270, 16), (150, 292, -262, 22)): # pontas de terra no mar
            n = 14
            for i in range(n): f = lambda k: h * math.sin(pi * k / n) ** .7 * (.7 + .3 * math.sin(k * 2.1)); s.face('fundo', [(x0 + (x1 - x0) * i / n, -2.5, z), (x0 + (x1 - x0) * (i + 1) / n, -2.5, z), (x0 + (x1 - x0) * (i + 1) / n, f(i + 1), z), (x0 + (x1 - x0) * i / n, f(i), z)], (.22, .30, .29))
        cx = lambda x0, y0, z0, x1, y1, z1, c, f='xXYzZ': s.caixa('fundo', x0, y0, z0, x1, y1, z1, faces=f, tinta=c)
        def sts(x, z, c=(.30, .34, .37), lev=False): # guindaste de cais
            for dx in (-9, 9):
                for dz in (-8, 8): cx(x + dx - .7, 0, z + dz - .7, x + dx + .7, 34, z + dz + .7, c, 'xXzZ')
                cx(x + dx - .6, 11, z - 8, x + dx + .6, 12.4, z + 8, c); cx(x + dx - .6, 33, z - 8, x + dx + .6, 34.6, z + 8, c); s.barra('fundo', (x + dx, 12, z - 8), (x + dx, 33, z + 8), .8, tinta=c)
            for dz in (-8, 8): cx(x - 9, 33, z + dz - .7, x + 9, 34.6, z + dz + .7, c); cx(x - 9, 8, z + dz - .5, x + 9, 9.4, z + dz + .5, c)
            for dx in (-2.5, 2.5): (s.barra('fundo', (x + dx, 35, z + 22), (x + dx, 35, z - 8), 1.5, tinta=c), s.barra('fundo', (x + dx, 35, z - 8), ((x + dx, 35, z - 48) if not lev else (x + dx, 72, z - 24)), 1.4, tinta=c)); s.barra('fundo', (x + dx, 35, z - 8), (x, 52, z - 4), 1.0, tinta=c); s.barra('fundo', (x, 52, z - 4), (x + dx, 35, z + 20), .5, tinta=c); s.barra('fundo', (x, 52, z - 4), ((x + dx, 35.5, z - 40) if not lev else (x + dx, 70, z - 23)), .45, tinta=c)
            cx(x - 4, 35.6, z + 8, x + 4, 40, z + 18, (.72, .73, .70))
        sts(-92, -22); sts(-128, -26, lev=True); sts(98, -20, (.40, .36, .33), lev=True); sts(136, -26, (.40, .36, .33)); s.caixa('fundo', -220, -2.5, -34, -42, -.05, 40, faces='xXYzZ', tinta=(.42, .43, .42)); s.caixa('fundo', 42, -2.5, -34, 220, -.05, 40, faces='xXYzZ', tinta=(.42, .43, .42))
        # navio porta-conteineres ao largo
        with s.em(58, -2.2, -168, .12):
            L_, B_ = 92, 13; P = [(-L_, 2), (-L_ + 6, 0), (L_ - 12, 0), (L_, 13), (-L_, 11)]
            for sg in (-1, 1): pts = [(a, b, sg * B_ * (.2 if a == L_ else 1)) for a, b in P]; s.face('fundo', pts if sg > 0 else pts[::-1], (.13, .20, .27)); pts = [(a, b, sg * (B_ + .05) * 1) for a, b in ((-L_ + 1, 0), (L_ - 14, 0), (L_ - 11, 2.6), (-L_, 2.6))]; s.face('fundo', pts if sg > 0 else pts[::-1], (.36, .13, .09))
            s.face('fundo', [(-L_, 11, B_), (-L_, 11, -B_), (-L_ + 6, 0, -B_), (-L_ + 6, 0, B_)][::-1], (.13, .20, .27)); cs = [(.40, .16, .10), (.13, .28, .34), (.62, .62, .58), (.16, .25, .40), (.60, .42, .10), (.25, .27, .28)]
            for i in range(11): # pilhas: um conteiner por retangulo (so a face que se ve do porto), com fresta escura entre eles
                x = -L_ + 32 + i * 13.0; m = R.randrange(3, 7); cx(x, 11, -B_, x + 12.2, 11 + 2.6 * m, B_ - .3, (.10, .11, .12), 'xXYZ')
                for j in range(m):
                    for q in (0, 1):
                        if j < m - 1 or R.random() < .72: c = cs[R.randrange(6)]; k = R.uniform(.72, 1.05); a = x + q * 6.15; y = 11 + 2.6 * j; s.face('fundo', [(a, y + .12, B_), (a + 5.95, y + .12, B_), (a + 5.95, y + 2.5, B_), (a, y + 2.5, B_)], tuple(v * k for v in c))
            cx(-L_ + 10, 11, -B_, -L_ + 24, 36, B_, (.70, .71, .69)); cx(-L_ + 8, 32, -B_ - 2, -L_ + 25, 35, B_ + 2, (.74, .75, .73)); cx(-L_ + 3, 11, -4, -L_ + 9, 38, 4, (.12, .26, .32)); cx(-L_ + 15, 36, -2, -L_ + 16.2, 45, 2, (.6, .6, .58))
            for j in range(7): # janelas do castelo e da ponte
                for q in range(6): a = -L_ + 11 + q * 2.2; y = 12.6 + j * 2.7; s.face('fundo', [(a, y, B_ + .06), (a + 1.1, y, B_ + .06), (a + 1.1, y + 1.0, B_ + .06), (a, y + 1.0, B_ + .06)], (.10, .13, .15))
            s.face('fundo', [(-L_ + 8.6, 33, B_ + 2.06), (-L_ + 24.4, 33, B_ + 2.06), (-L_ + 24.4, 34.3, B_ + 2.06), (-L_ + 8.6, 34.3, B_ + 2.06)], (.09, .12, .14))
        # galpoes e silos vizinhos, atras dos muros
        G = [(-70, -34.6, -52, -20, 9, (.55, .57, .55)), (-74, -20, -36, 6, 9, (.46, .44, .40)), (-66, 12, -38, 40, 9.5, (.40, .47, .48)), (35, -22, 62, 6, 8.6, (.52, .54, .53)), (39, 12, 70, 44, 9.5, (.44, .42, .38)), (-24, 44, 8, 66, 9, (.50, .51, .49)), (16, 40, 46, 62, 10, (.42, .47, .49)), (-60, 52, -30, 80, 15, (.45, .45, .42))]
        for x0, z0, x1, z1, h, c in G:
            cx(x0, 0, z0, x1, h, z1, c, 'xXzZ'); zc = (z0 + z1) / 2; e = tuple(q * .8 for q in c)
            s.face('fundo', [(x0, h, z1), (x1, h, z1), (x1, h + 3, zc), (x0, h + 3, zc)], e); s.face('fundo', [(x0, h, z0), (x0, h + 3, zc), (x1, h + 3, zc), (x1, h, z0)], e); s.face('fundo', [(x0, h, z0), (x0, h, z1), (x0, h + 3, zc)], c); s.face('fundo', [(x1, h, z0), (x1, h + 3, zc), (x1, h, z1)], c)
            n = int((x1 - x0) / 6)
            for i in range(n): a = x0 + (i + .3) * (x1 - x0) / n; cx(a, h * .62, z0 - .05, a + 3, h * .8, z0 - .02, (.12, .15, .17), 'z'); cx(a, h * .62, z1 + .02, a + 3, h * .8, z1 + .05, (.12, .15, .17), 'Z')
        for x, z, r, h in ((52, -10, 6, 22), (66, -10, 6, 22), (52, 26, 5, 19), (-56, 46, 6, 20), (-46, -14, 4.5, 15)): s.cil('fundo', (x, 0, z), (x, h, z), r, seg=16, tinta=(.62, .63, .60)); s.cil('fundo', (x, h, z), (x, h + 2.4, z), r, .5, seg=16, tinta=(.55, .56, .54))
        for x, z, h in ((24, 78, 46), (-82, 60, 38)): s.cil('fundo', (x, 0, z), (x, h, z), 2.2, 1.4, seg=12, tinta=(.60, .48, .42), anel=4)

def tudo(s):
    marcas_conteiner(s); chao_pintado(s); limites_vestidos(s); patio_vestido(s); oeste_vestido(s); galeria_vestida(s); oficina_vestida(s); sul_vestido(s); leste_vestido(s); treino_vestido(s); fundo(s)
    s.decs = [d for d in s.decs if d[4] > .02]
