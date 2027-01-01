"""As 12 armas: tiro (corpo, mecanica, longe), caudas por lugar, recarga peca por peca. Gravacoes reais (The Free Firearm Sound Library, CC0) + reforco sintetizado."""
from som_banco import *
from som_salas import salas, norma
# base = gravacao de perto, longe = de longe; dur do corpo; sub = (Hz ini, Hz fim, T60, dB); soco = (faixa, T60, dB); estalo = (Hz, T60, dB); forca = compressao; tom
T = {
 'cais9':  dict(perto=['pistol/walther-ppq-near-shot1', 'pistol/walther-ppq-near-shot2', 'pistol/walther-ppq-near-shot3'], longe=['pistol/walther-ppq-mid-shot1', 'pistol/walther-ppq-mid-shot2'], dur=.17, sub=(190, 78, .11, -7), soco=(260, 1500, .085, -6), estalo=(3200, .035, -10), f=3.2, tom=1., alvo=-13, classe='pist'),
 'lume12': dict(perto=['pistol/1911-45-near-shot1', 'pistol/1911-45-near-shot2'], longe=['pistol/1911-45-mid-shot1', 'pistol/1911-45-mid-shot3'], dur=.23, sub=(150, 52, .19, -3), soco=(170, 900, .12, -5), estalo=(2400, .04, -13), f=3.8, tom=.94, alvo=-11.5, classe='pist'),
 'giro':   dict(perto=['automatic/ppsh-near-shot1', 'automatic/ppsh-near-shot2', 'automatic/ppsh-near-shot3', 'automatic/ppsh-near-shot4'], longe=['automatic/carl-gustav-m45-mid-shot3', 'automatic/carl-gustav-m45-mid-shot1'], dur=.13, sub=(210, 92, .08, -8), soco=(320, 1900, .06, -5), estalo=(3600, .028, -9), f=3.4, tom=1.05, alvo=-14, classe='pist'),
 'serra4': dict(perto=['rifle/ar-15-near-shot1', 'rifle/ar-15-near-shot2'], longe=['rifle/ar-15-mid-shot1', 'rifle/ar-15-mid-shot2'], dur=.19, sub=(170, 64, .12, -5), soco=(300, 1700, .09, -5), estalo=(3000, .05, -6), f=4., tom=1., alvo=-12, classe='fuz'),
 'vetor6': dict(perto=['automatic/ak-47-near-shot1', 'automatic/ak-47-near-shot2', 'automatic/ak-47-near-shot3', 'automatic/ak-47-near-shot4'], longe=['automatic/ak-47-mid-shot1', 'automatic/ak-47-mid-shot2'], dur=.23, sub=(140, 50, .18, -2), soco=(170, 950, .13, -4), estalo=(2300, .045, -10), f=4.2, tom=.95, alvo=-11.2, classe='fuz'),
 'farol8': dict(perto=['rifle/sks-near-shot1', 'rifle/sks-near-shot2', 'rifle/sks-near-shot3'], longe=['rifle/sks-mid-shot1', 'rifle/sks-mid-shot2'], dur=.2, sub=(155, 58, .15, -4), soco=(240, 1250, .1, -5), estalo=(2700, .06, -8), f=3.6, tom=1.03, alvo=-11.8, classe='fuz'),
 'arco':   dict(perto=['rifle/mosin-nagant-near-shot1', 'rifle/mosin-nagant-near-shot2', 'rifle/mosin-nagant-near-shot3'], longe=['rifle/mosin-nagant-mid-shot1', 'rifle/mosin-nagant-mid-shot2'], dur=.36, sub=(125, 38, .34, 0), soco=(130, 800, .2, -4), estalo=(2600, .07, -6), f=4.8, tom=.93, alvo=-9, classe='pes'),
 'vigia':  dict(perto=['rifle/tikka-near-shot1', 'rifle/tikka-near-shot2'], longe=['rifle/tikka-mid-shot1', 'rifle/tikka-mid-shot2'], dur=.29, sub=(140, 46, .25, -2), soco=(190, 1100, .15, -4), estalo=(2900, .065, -5), f=4.4, tom=1., alvo=-10, classe='pes'),
 'mastro': dict(perto=['rifle/marlin-336-near-shot1', 'rifle/marlin-336-near-shot2', 'rifle/springfield-1917-3006-near-shot1'], longe=['rifle/marlin-336-mid-shot1', 'rifle/springfield-1917-3006-mid-shot1'], dur=.21, sub=(125, 46, .17, -1), soco=(140, 780, .13, -3), estalo=(2100, .05, -9), f=4.4, tom=.97, alvo=-10.8, classe='pes'),
 'duna':   dict(perto=['shotgun/mossberg-near-shot1', 'shotgun/mossberg-near-shot2', 'shotgun/nova-near-shot1'], longe=['shotgun/mossberg-mid-shot1', 'shotgun/mossberg-mid-shot2'], dur=.36, sub=(115, 40, .32, 0), soco=(110, 640, .22, -2), estalo=(1700, .06, -11), f=4.8, tom=.95, alvo=-9.2, classe='pes'),
}
def corpo(q, arq, i):
    x = pa(F('gun:' + arq + '.flac', 0), 38, 2); x = tom(x, q['tom'] * (1 + (i % 3 - 1) * .012)); x = x[inicio(x, -20, .0006):][:seg(q['dur'])]; n = len(x); e = envolve(x, .004); y = x * (e / e.max() + .015) ** -.42 * cai(n, q['dur'] * 1.7); y /= np.abs(y).max()
    a, b, t, g = q['sub']; s = baque(a * RNG.uniform(.95, 1.05), b * RNG.uniform(.96, 1.04), t, q['dur'], .016, 2.8); c1, c2, t2, g2 = q['soco']; p = chiado(c1, c2, t2 * 1.7, q['dur'], .0012); f3, t3, g3 = q['estalo']; z = chiado(f3, 13000, t3, q['dur'], .0002)
    y = nivel(y, -12); m = min(map(len, (y, s, p, z))); y = y[:m] + nivel(s[:m], -14 + g) + nivel(p[:m], -8.5 + g2) + nivel(z[:m], -12 + g3); y = satura(y / np.abs(y).max(), q['f']); return borda(prat(pa(y, 42, 2), 7000, -2.5), .0003, q['dur'] * .35)
def distante(q, arq, i):
    """o mesmo tiro ouvido de longe: estalo fino, boca abafada e o eco do porto"""
    x = pa(F('gun:' + arq + '.flac', 0), 60, 2); x = x[inicio(x, -24, .001):][:seg(1.25)]; e = envolve(x, .01); y = x * (e / e.max() + .02) ** -.3; b = q['sub']; y = nivel(pb(y, 3600, 1), -18) ; y = poe(y, nivel(baque(b[0] * .8, b[1] * .9, b[2] * 1.7, None, .03, 1.8), -23 + b[3] * .5), .004); return borda(satura(y / np.abs(y).max(), 1.7)[:seg(1.25)], .001, .6)
def pfft(peso, i):
    """silenciador de verdade: gas saindo abafado, sem estalo; o que se ouve e o sopro e o ferrolho batendo"""
    g = pf(F('gun:pistol/ruger-mark-iii-near-shot%d.flac' % (i % 2 + 1), 0), 180, 2400, 1); g = g[inicio(g, -22, .001):][:seg(.12)] * cai(seg(.12), .1); s = chiado(420 / peso, 3400 / peso, .085 * peso, .15, .0015); r = chiado(1500, 7000, .15, .17, .004); b = baque(180 / peso, 80 / peso, .07 * peso, .13, .015, 1.5)
    return mistura([(g, .003, -6), (s, .003, 0), (r, .006, -15), (b, .003, -5)], dur=.17)
# metais da mecanica e da recarga: (gravacao, golpe) por peca. Cada arma tem peso (tom < 1 = peca maior) e timbre
CL = ['cl:*click5', 'cl:*click6', 'cl:*click8', 'cl:*click10', 'cl:*click11', 'cl:*click12']
P = { # peso, clique da trava, saida, entrada, batida no fundo, ferrolho p/ tras, ferrolho p/ frente
 'cais9':  dict(w=1.16, trava=('ck:5', 0), bate=('mm:*Lock_Door_47', 0), ferro=('mm:*Lock_Door_26', 0), frente=('mm:*Lock_Door_48', 0), plast=1, cano='pist'),
 'lume12': dict(w=.98, trava=('ck:3', 0), bate=('mm:*Lock_Door_28', 0), ferro=('mm:*Lock_Door_24', 0), frente=('mw:metal_close_01', 0), plast=0, cano='pist'),
 'orla5':  dict(w=1.22, trava=('ck:7', 0), bate=('mm:*Lock_Door_47', 0), ferro=('mm:*Lock_Door_38', 0), frente=('mm:*Lock_Door_26', 0), plast=1, cano='pist'),
 'giro':   dict(w=1.1, trava=('mw:misc_08', 0), bate=('mm:*Lock_Door_03', 0), ferro=('t:cocked', 0), frente=('mm:*Lock_Door_48', 0), plast=0, cano='smg'),
 'riacho': dict(w=1.02, trava=('ck:2', 0), bate=('mm:*Lock_Door_31', 0), ferro=('mm:*Lock_Door_24', 0), frente=('t:uncocked', 0), plast=1, cano='smg'),
 'serra4': dict(w=1., trava=('ck:4', 0), bate=('mm:*Lock_Door_48', 0), ferro=('t:cocked', 0), frente=('mw:metal_close_01', 0), plast=0, cano='fuz'),
 'vetor6': dict(w=.86, trava=('mw:misc_04', 0), bate=('mw:metal_hit_03', 0), ferro=('mm:*Lock_Door_28', 0), frente=('mw:metal_hit_01', 0), plast=0, cano='fuz'),
 'farol8': dict(w=.94, trava=('ck:6', 0), bate=('mm:*Lock_Door_03', 0), ferro=('mm:*Lock_Door_31', 0), frente=('mw:metal_hit_02', 0), plast=1, cano='fuz'),
 'arco':   dict(w=.84, trava=('mw:misc_09', 0), bate=('mm:*Lock_Door_28', 0), ferro=('t:cocked', 1), frente=('mw:metal_close_01', 0), plast=0, cano='pes'),
 'vigia':  dict(w=.9, trava=('ck:8', 0), bate=('mm:*Lock_Door_48', 0), ferro=('mm:*Lock_Door_24', 0), frente=('mw:metal_hit_04', 0), plast=0, cano='pes'),
 'mastro': dict(w=.72, trava=('mw:misc_12', 0), bate=('mw:metal_hit_05', 0), ferro=('mm:*Lock_Door_28', 0), frente=('mw:metal_slam_01', 0), plast=0, cano='pes'),
 'duna':   dict(w=.88, trava=('mw:misc_03', 0), bate=('mm:*Lock_Door_03', 0), ferro=('t:cocked', 0), frente=('t:uncocked', 0), plast=1, cano='pes'),
}
def E_(p, d=.16): return ev(p[0], p[1], d)
def pecas(k):
    q = P[k]; w = q['w']; dw = {'tom': w, 'pa': 260 * w}; g = 1 / w; R = {}
    toque = lambda n, a=.05: chiado(300 * w, 2600, a, .07, .002)  # mao na peca
    pano = lambda d=.22: borda(pf(RNG.standard_normal(seg(d)), 500, 3800, 1) * np.interp(np.arange(seg(d)) / SR, [0, d * .35, d * .6, d], [0, 1, .5, 0]), .01, .05)
    fund = lambda f=150, t=.07: baque(f * w * 1.3, f * w * .7, t * g, None, .012, 1.8)  # peso batendo no fundo
    plast = [(ev('cl:*click%d' % n, 0, .1), .0) for n in (23, 31)]
    # trava do pente: dois cliques curtos e a mola
    R['sai'] = (mistura([(toque(0), .004, -10), (E_(q['trava'], .09), .02, 0, dw), (plast[0][0], .032, -7, {'tom': w * 1.1}), (raspa(.13, 900 * w, 5200 * w, .2, 160), .045, -9), (E_(q['ferro'], .08), .165, -9, {'tom': w * 1.25, 'pa': 500})], dur=.27), .02)
    # pente sai de vez: atrito curto + peso solto na mao
    R['fora'] = (mistura([(raspa(.075, 700 * w, 4200 * w, .6, 200), .003, -6), (E_(q['trava'], .1), .078, -6, {'tom': w * .86, 'pa': 300}), (fund(190, .05), .08, -9), (pano(.2), .06, -13)], dur=.27), .078)
    # pente novo na boca do encaixe
    R['boca'] = (mistura([(plast[1][0], .02, -4, {'tom': w * .95}), (E_(q['bate'], .07), .022, -7, {'tom': w * 1.3, 'pa': 500}), (raspa(.1, 800 * w, 4800 * w, .8, 220), .035, -8), (toque(0), .005, -12)], dur=.17), .02)
    # encaixou: trilho, batida no fundo, trava
    R['entra'] = (mistura([(raspa(.06, 800 * w, 5000 * w, 1.2, 260), .003, -8), (E_(q['bate'], .17), .06, 1, dw), (fund(170, .085), .06, -2), (E_(q['trava'], .1), .073, -3, {'tom': w * 1.05, 'pa': 700}), (chiado(1200, 7500, .03, .05), .06, -9)] + ([(plast[0][0], .06, -4, {'tom': w * .8})] if q['plast'] else []), dur=.3), .06)
    # tapa na base (carga parcial termina assim)
    R['tapa'] = (mistura([(fund(210, .06), .02, -2), (plast[1][0], .02, -3, {'tom': w * .75}), (pano(.16), .03, -13), (chiado(600, 3200, .04, .06), .02, -5)], dur=.19), .02)
    # ferrolho: para tras (trilho e mola) e a batida para a frente
    R['puxa'] = (mistura([(E_(q['ferro'], .12), .012, -3, dw), (raspa(.11, 700 * w, 5600 * w, .3, 320), .015, -6), (E_(q['ferro'], .14), .115, 0, {'tom': w * .9, 'pa': 240}), (fund(200, .05), .115, -8)], dur=.24), .012)
    R['bate'] = (mistura([(E_(q['frente'], .22), .012, 1, dw), (E_(q['bate'], .12), .016, -4, {'tom': w * 1.08, 'pa': 500}), (fund(160, .09), .012, -1), (chiado(1800, 9000, .035, .06), .012, -7), (E_(q['trava'], .08), .042, -8, {'tom': w * 1.2, 'pa': 900})], dur=.3), .012)
    return R
def arma(k):
    p = k; TAXA[p] = (44100, 80, 1); w = P[k]['w']
    if k in ('orla5', 'riacho'):
        pe = 1. if k == 'orla5' else 1.22; som(k + '-corpo', p, [pfft(pe, i) for i in range(4)], -25 if k == 'orla5' else -24, .003, 'armas', 8, .1, 15, 1.2, .035)
        l = [pb(pfft(pe * 1.25, i), 1500, 1) for i in range(2)]; som(k + '-longe', p, l, -27, .003, 'armas', 6, .2, 15, 1.2, .04)
    else:
        q = T[k]; q['x'] = [corpo(q, a, i) for i, a in enumerate(q['perto'])]
        if len(q['x']) < 3: q['x'].append(corpo({**q, 'tom': q['tom'] * .982}, q['perto'][0], 2))
        som(k + '-corpo', p, q['x'], q['alvo'], .0006, 'armas', 8, .05, 70, 2.2, .018); som(k + '-longe', p, [distante(q, a, i) for i, a in enumerate(q['longe'])], q['alvo'] - 4, .001, 'armas', 6, .1, 70, 2.2, .03)
    # mecanica do tiro: ferrolho vai e volta (38 a 60 ms)
    M = []; d = {'pist': .042, 'smg': .036, 'fuz': .046, 'pes': .058}[P[k]['cano']]
    if k not in ('arco', 'duna'):
        for i in range(3): M.append(mistura([(E_(P[k]['ferro'], .07), .006, -2, {'tom': w * (1.1 + i * .03), 'pa': 900}), (E_(P[k]['frente'], .11), .006 + d * (1 + i * .04), 0, {'tom': w * (1.12 - i * .03), 'pa': 800}), (chiado(2500, 9000, .02, .04), .006 + d, -7), (E_(P[k]['trava'], .06), .012 + d * 1.3, -9, {'tom': w * 1.3, 'pa': 1200})], dur=.17))
        som(k + '-mec', p, M, -27 if k in ('orla5', 'riacho') else -25.5, .006, 'armas', 5, .1, 14, 1., .03)
    R = pecas(k)
    if k == 'duna':
        w = P[k]['w']; D = []
        for i in range(3): D.append(mistura([(ev('t:reloading', 1, .16), .05, 0, {'tom': .8 + i * .03, 'pa': 200}), (raspa(.05, 700, 4200, 1, 260), .003, -7), (E_(P[k]['trava'], .09), .078, -4, {'tom': 1.05 + i * .04, 'pa': 600}), (baque(260, 130, .05, None, .01), .05, -6), (ev('cl:*click31', 0, .08), .05, -5, {'tom': .7})], dur=.2))
        som('duna-cartucho', p, D, -25, .05, 'armas', 7, .12, 9, 1., .03)
        som('duna-tras', p, [mistura([(ev('t:cocked', 0, .12), .012, 0, {'tom': .84 + i * .03, 'pa': 180}), (raspa(.09, 500, 4600, .3, 340), .014, -5), (E_(P[k]['bate'], .14), .1, 1, {'tom': .82, 'pa': 200}), (baque(190, 95, .07, None, .012), .1, -3)], dur=.24) for i in range(2)], -21, .1, 'armas', 7, .15, 9, 1., .02)
        som('duna-frente', p, [mistura([(raspa(.07, 500, 4600, .8, 340), .003, -6), (ev('t:uncocked', 0, .2), .07, 0, {'tom': .82 + i * .03, 'pa': 180}), (E_(P[k]['frente'], .14), .078, -3, {'tom': 1., 'pa': 500}), (baque(180, 85, .09, None, .012), .07, -2), (chiado(1500, 8000, .03, .05), .07, -6)], dur=.28) for i in range(2)], -20, .07, 'armas', 7, .15, 9, 1., .02)
    else:
        niv = {'sai': -29, 'fora': -29, 'boca': -29, 'entra': -23, 'tapa': -26, 'puxa': -24, 'bate': -21}
        for n, (x, c) in R.items(): som(f'{k}-{n}', p, [x], niv[n] - (2 if P[k]['cano'] == 'pist' else 0), c, 'armas', 7, .12, 9, 1., .015, limpo=f'{k}-{n}' in ('arco-sai', 'vigia-fora', 'mastro-fora'))  # nestes o ruido da mao cobria a batida
    if k == 'arco': # ferrolho manual: levanta, puxa, empurra, abaixa
        q = P[k]; dw = {'tom': .9, 'pa': 240}
        som('arco-levanta', p, [mistura([(E_(q['trava'], .1), .015, 0, {'tom': .95, 'pa': 300}), (ev('t:cocked', 0, .09), .034, -3, dw), (raspa(.05, 900, 5000, .4, 260), .012, -9)], dur=.17)], -25, .034, 'armas', 7, .12, 8, 1., .02, limpo=True)
        som('arco-atras', p, [mistura([(raspa(.085, 600, 5200, .5, 420), .003, -4), (E_(q['bate'], .15), .085, 1, {'tom': .9, 'pa': 220}), (baque(200, 100, .06, None, .012), .085, -5), (ev('mm:*Lock_Door_26', 0, .09), .097, -6, {'tom': 1.1, 'pa': 900})], dur=.24)], -22, .085, 'armas', 7, .14, 8, 1., .02)
        som('arco-frente', p, [mistura([(raspa(.1, 600, 5200, .7, 420), .003, -4), (E_(q['frente'], .16), .1, 0, {'tom': .95, 'pa': 240}), (baque(180, 95, .07, None, .012), .1, -4)], dur=.24)], -22.5, .1, 'armas', 7, .14, 8, 1., .02)
        som('arco-abaixa', p, [mistura([(E_(q['frente'], .16), .014, 1, {'tom': 1.02, 'pa': 260}), (E_(q['trava'], .1), .02, -2, {'tom': .85, 'pa': 400}), (baque(190, 90, .07, None, .012), .014, -3), (chiado(1800, 8000, .025, .05), .014, -8)], dur=.22)], -21.5, .014, 'armas', 7, .14, 8, 1., .02)
    if k == 'mastro': # tampa da fita
        som('mastro-tampa', p, [mistura([(ev('mw:metal_open_01', 0, .3), .02, 0, {'tom': .9, 'pa': 200}), (E_(P[k]['trava'], .1), .02, -2, {'tom': .9, 'pa': 400})], dur=.34), mistura([(ev('mw:metal_slam_01', 0, .3), .02, 0, {'tom': 1.05, 'pa': 200}), (E_(P[k]['bate'], .15), .02, -2, {'tom': .85, 'pa': 200}), (baque(170, 80, .09), .02, -3)], dur=.34)], -21, .02, 'armas', 7, .15, 9, 1., .01)
        fita = [mistura([(ev('of:rummaging through nails', i * 3 + 2, .4), .02, 0, {'pa': 900, 'tom': .85}), (ev('mw:keys_0%d' % (i + 2), 0, .4), .03, -6, {'pa': 700, 'tom': .7})], dur=.42) for i in range(2)]; som('mastro-fita', p, fita, -28, .02, 'armas', 6, .1, 9, 1., .03)
def caudas(S):
    """cauda do tiro em cada lugar: o corpo da classe tocado na sala. No patio, com o eco gravado ao ar livre"""
    TAXA['caudas'] = (32000, 64, 1); alvo = {'pist': -19, 'fuz': -17, 'pes': -14}; rep = {'pist': ('cais9', 'pistol/walther-ppq-near-shot1'), 'fuz': ('vetor6', 'automatic/ak-47-near-shot1'), 'pes': ('arco', 'rifle/mosin-nagant-near-shot1')}
    for c, (k, arq) in rep.items():
        x = T[k]['x'][0]
        for l, (a, b) in S.items():
            y = conv(x, (a + b) / 1.414); f = {'pist': 5200, 'fuz': 4600, 'pes': 3800}[c]; y = pb(y, f if l != 'conteiner' else 7000, 1); 
            if l == 'patio': r = pa(F('gun:' + arq + '.flac', 0), 70, 2); r = r[inicio(r, -20, .001):]; r = corta(r, .1, 1.9); e = envolve(r, .05); r = r * (e / e.max() + .03) ** -.35; y = poe(nivel(y, -20, .4), borda(nivel(r, -21, .4), .03, .6), .1)
            d = {'patio': 1.9, 'oficina': 2., 'galeria': .9, 'sala': .5, 'conteiner': .5}[l]; y = borda(y[:seg(d)], .004, d * .45); g = {'patio': 0, 'oficina': 2.5, 'galeria': 3.5, 'sala': 2.5, 'conteiner': 4.5}[l]; som(f'cauda-{c}-{l}', 'caudas', [y], alvo[c] + g, 0, 'armas', 3, 0, 70, 3., .03, jan=.4)
def comum():
    """o que serve para todas: gatilho em falso, sacar, mirar, estojos, faca"""
    p = 'acao'; TAXA[p] = (44100, 80, 1)
    som('seco', p, [mistura([(ev('ck:%d' % n, 0, .09), .006, 0, {'pa': 500, 'tom': .95}), (ev('mm:*Lock_Door_27', 0, .08), .009, -3, {'pa': 900, 'tom': 1.1}), (baque(420, 260, .025), .006, -10)], dur=.12) for n in (4, 6, 8)], -25, .006, 'armas', 7, .1, 6, 1., .03)
    tec = ['mm:*Cloth_0%d' % i for i in range(1, 8)]; T_ = lambda i, d, f=420: borda((lambda x: x * np.interp(np.arange(len(x)) / len(x), [0, .3, .5, 1], [.15, 1, .7, 0]) ** 1.5)(pa(apara(F(tec[i]), maxd=d), f, 2)), .01, .06)
    pano = lambda d, a=500, b=4200, pk=.4: borda(pf(RNG.standard_normal(seg(d)), a, b, 1) * np.interp(np.arange(seg(d)) / d / SR, [0, pk, pk + .15, 1], [0, 1, .55, 0]) ** 1.3, .01, .05)
    som('saca', p, [mistura([(T_(i, .3), .003, 0), (pano(.24), .003, -5), (ev('eq:equipment-clicks-iii/**/*', i + 1, .1), .12, -6, {'pa': 700}), (ev('cl:*click%d' % n, 0, .08), .19, -8, {'tom': .85})], dur=.34) for i, n in ((0, 35), (2, 38), (4, 40))], -30, .003, 'armas', 6, .06, 5, 1., .04)
    som('guarda', p, [mistura([(T_(i, .25), .003, 0), (pano(.18, 400, 3200), .003, -4), (ev('cl:*click%d' % n, 0, .08), .1, -11, {'tom': .8})], dur=.24) for i, n in ((1, 42), (3, 43))], -33, .003, 'armas', 5, .06, 5, 1., .05)
    som('mira', p, [mistura([(pano(.13, 600, 4600, .3), .003, 0), (ev('cl:*click%d' % n, 0, .05), .05, -9, {'tom': .9, 'pa': 900})], dur=.15) for n in (45, 57, 59)], -37, .003, 'armas', 5, .03, 3, 1., .06)
    # estojo caindo: latao de verdade (moeda e pings de oficina) no piso certo
    lat = lambda n, t, f: mistura([(ev('of:' + n, 0, .22), .004, 0, {'tom': t, 'pa': 1800})], dur=.22); base = [('dull pings 2', 1.05), ('clink1', 1.2), ('dull ping', 1.1), ('clink2', 1.12), ('ping', 1.25), ('jingle4', 1.15)]
    def quica(i, vezes, amorte, extra=None, pbx=16000, anel=1.):
        n, t = base[i % 6]; y = np.zeros(seg(.05)); u = .0; g = 0.
        for j in range(vezes): x = lat(n, t * RNG.uniform(.95, 1.06), 0)[:seg(.2 * anel)]; x = borda(x, 0, .1 * anel); y = poe(y, nivel(x), u, amp(g)); y = poe(y, nivel(extra()), u, amp(g - 6)) if extra else y; u += RNG.uniform(.075, .12) * (.8 ** j); g -= amorte
        return borda(pb(y, pbx, 1), .0005, .04)[:seg(.5)]
    som('estojo-concreto', p, [quica(i, 3, 5, lambda: chiado(2000, 8000, .012, .02)) for i in range(5)], -36, .003, 'mundo', 2, .1, 7, .6, .08); som('estojo-metal', p, [quica(i, 3, 4, lambda: ev('mw:metal_sheet_01', 0, .12)) for i in range(4)], -35, .003, 'mundo', 2, .15, 8, .6, .08)
    som('estojo-madeira', p, [quica(i, 2, 6, lambda: baque(520, 340, .03), 6500, .6) for i in range(3)], -37, .003, 'mundo', 2, .08, 6, .6, .08); som('estojo-terra', p, [mistura([(chiado(500, 3500, .03, .05), .004, 0), (lat('clink1', 1., 0)[:seg(.05)], .004, -12)], dur=.09) for i in range(2)], -42, .003, 'mundo', 1, .03, 4, .6, .1)
    som('estojo-agua', p, [mistura([(ev('agua:splash_%s' % n, 0, .16), .004, 0, {'tom': 1.7, 'pa': 900})], dur=.16) for n in ('09', '10')], -40, .003, 'mundo', 1, .05, 5, .6, .1)
    som('estojo-plastico', p, [mistura([(ev('of:hammering on plastic', i, .12), .004, 0, {'tom': 1.75, 'pa': 500}), (ev('of:hammering on plastic', i + 1, .1), .115, -6, {'tom': 1.9, 'pa': 500}), (ev('of:clink1', 0, .08), .004, -9, {'pa': 2500})], dur=.28) for i in range(3)], -35, .003, 'mundo', 2, .1, 7, .6, .08)
    # faca
    ar = lambda n, t: mistura([(pa(apara(F('q:swish*/**/swosh-%s.*' % n), maxd=.34), 160, 2), .003, 0, {'tom': t}), (pano(.24, 900, 8000, .35), .01, -3)], dur=.32)
    som('faca-ar', p, [ar(n, t) for n, t in (('11', 1.12), ('12', 1.2), ('17', 1.15), ('20', 1.2), ('22', 1.1))], -26, .06, 'armas', 6, .08, 7, 1., .05)
    som('faca-parede', p, [mistura([(ev('mw:metal_hit_0%d' % n, 0, .2), .004, 0, {'tom': 1.5, 'pa': 900}), (ev('br:rock_hit_01', 0, .1), .004, -3), (chiado(2500, 11000, .05, .08), .004, -6), (baque(300, 170, .04), .004, -6)], dur=.25) for n in (1, 2, 4)], -21, .004, 'armas', 7, .2, 9, 1., .04)
    som('faca-carne', p, [mistura([(ev('q:40-wet*/**/wet_towel_on_body-%s.*' % a, 0, .24), .004, 0, {'pb': 5200}), (ev('q:37-hits*/**/%s.mp3*' % b, 0, .22), .004, -3, {'pa': 70}), (ev('lama:mud_10', 0, .16), .02, -9, {'pa': 500})], dur=.28) for a, b in (('05', 'hit07'), ('06', 'hit02'), ('25', 'hit26'))], -19, .004, 'armas', 8, .08, 7, 1., .04)
    lam = [mistura([(ev('of:' + n, 0, .4), .02, -4, {'pa': 3000, 'tom': t}), (raspa(.16, 2500, 9000, .8, 500), .003, 0), (T_(5, .2), .003, -8)], dur=.42) for n, t in (('ping', .8), ('jingle5', .85))]; som('faca-saca', p, lam, -32, .003, 'armas', 6, .08, 5, 1., .03)
    som('manuseia', p, [mistura([(T_(i, .3), .003, 0), (ev('eq:equipment-clicks-iii/**/*', j, .12), .09, -4, {'pa': 500}), (pano(.25), .02, -6)], dur=.33) for i, j in ((1, 3), (3, 5), (6, 7), (0, 8))], -34, .003, 'armas', 5, .05, 4, 1., .05)
if __name__ == '__main__':
    import sys; O = sys.argv[1]
    for k in P: arma(k)
    caudas(salas()); comum()
    for a, l in (('t1', [k + '-corpo' for k in P]), ('t2', [k + '-longe' for k in P] + [k + '-mec' for k in P if k not in ('arco', 'duna')]), ('t3', [n for n in SONS if n.startswith('cauda-')]), ('t4', [n for n in SONS if n.split('-')[0] in ('serra4', 'cais9', 'arco', 'duna') and not n.endswith(('corpo', 'longe', 'mec'))]), ('t5', PAC['acao'])): folha(l, O + a + '.png', dur={'t1': .4, 't2': 1.3, 't3': 2, 't4': .35, 't5': .5}[a], alt=110)
    for n in SONS: s = SONS[n]; print(f"{n:22s} g {s['g']:.3f} alvo {s['alvo']} dur {[round(len(x)/SR,2) for x in s['x']]} contato {[round(q*1000) for q in s['q']]}")
