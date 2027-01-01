"""Efeitos do Quem Foi?: monta cada som em camadas a partir de gravacoes CC0 (docs/CREDITOS.md), de material calculado aqui e de instrumentos gravados.
python3 efeitos.py            -> gera wav/<nome>.<n>.wav (estereo, 48 kHz) fora do repositorio; quem junta e comprime e o monta.py
python3 efeitos.py porta lacre -> so estes"""
import sys, glob
from sala import *
from instrumentos import Inst, FONTES, hz, midi as M
SAIDA = os.path.join(os.path.dirname(FONTES.rstrip('/')), 'wav', ''); os.makedirs(SAIDA, exist_ok=True)
OGA = os.environ.get('OGA', '/home/user/_material/oga-sfx/')   # outra pasta de gravacoes, se houver; fontes.sh baixa tudo em FONTES
_ach = {}
def arq(n, onde=None):
    """acha a gravacao pelo nome em qualquer pasta das fontes"""
    if not _ach:
        for r in (OGA, FONTES):
            for d, _, fs in os.walk(r):
                if '.git' in d or any(k in d for k in ('VCSL', 'VSCO', 'karoryfer')): continue
                for f in fs: _ach.setdefault(f.lower().replace(' ', '_'), []).append(os.path.join(d, f))
    l = [a for a in _ach[n.lower()] if not onde or onde in a]; return l[0]
_le = {}
def g(n, onde=None, canal=None):
    k = (n, onde, canal)
    if k not in _le: _le[k] = le(arq(n, onde), canal=canal)
    return _le[k].copy()
R = np.random.default_rng(77)
u = lambda a, b: a + (b - a) * R.random()
def N(x, L): return nivel(x, L)
# ---------- material calculado ----------
def modos(fs, t60, am, d, atq=.0006):
    """corpo solido batido: soma de modos que morrem cada um no seu tempo"""
    t = np.arange(seg(d)) / SR; y = sum(a * np.sin(2 * np.pi * f * t + u(0, .6)) * 10 ** (-3 * t / q) for f, q, a in zip(fs, t60, am)); return y * np.minimum(1, t / atq)
def tabua(f=190, v=1.):
    """tampo de mesa de madeira: modos de placa com muito amortecimento"""
    r = [1, 1.58, 2.24, 2.92, 4.1, 5.3, 7.2]; return modos([f * k * u(.985, 1.015) for k in r], [.11, .09, .07, .05, .035, .025, .018], [1, .8, .6, .45, .3, .2, .12], .22) * v
def atrito(d, f, largo, grao, env):
    """arrasto: graos soltos de ruido que passam por um corpo"""
    n = seg(d); p = R.random(n) < grao / SR; x = np.zeros(n); x[p] = R.standard_normal(p.sum()) * R.random(p.sum()) ** 2 * 3; x += .05 * R.standard_normal(n); return pf(x, f / largo, f * largo, 2) * np.interp(np.arange(n) / SR, [e[0] for e in env], [e[1] for e in env])
# ---------- dados ----------
def dadosacode():
    r = []
    for i, q in enumerate(('dice-shake-1.ogg', 'dice-shake-2.ogg', 'dice-shake-3.ogg')):
        x = apara(pa(g(q), 260), -22, -40); x = tom(x, .86); x = N(x, -22); mao = pf(x, 380, 1100) * 1.6   # mao fechada: osso mais surdo, com a concha da palma
        y = x * .55 + mao; o = [arq(f'{k}.ogg', 'bones-rattle') for k in range(10)]; L = [(y, 0, 1)]
        for t in np.arange(.08, len(y) / SR - .1, .11): L.append((pa(tom(le(o[R.integers(10)]), u(.8, 1.05)), 500), t + u(-.03, .03), u(.05, .16)))
        r.append(sala(teto(junta(*L), -3), .10))
    return r
def dadosrola():
    r = []
    for q in (3, 7, 10, 22, 25):
        x = pa(g(f'dice-{q}.wav'), 150); x = N(x[inicio(x, -24):], -20); ts = golpes(x, -12, .07)[:6]; e = envolve(x, .003); L = [(tom(x, .94), 0, 1)]
        for k, t in enumerate(ts): L.append((tabua(u(165, 215)), t / .94, .34 * e[seg(t):seg(t + .02)].max() / e.max() * (1 if k < 3 else .6)))
        r.append(sala(teto(grave(junta(*L), 220, .5), -2), .16))
    return r
# ---------- passos ----------
def _bota(i): return apara(pa(g(f'boots-leather-step-0{i % 4 + 1}.wav', 'apparel'), 110), -20, -38, maxd=.3)
def passomadeira():
    r = []
    for i in range(6):
        b = N(tom(_bota(i), u(.95, 1.06) + (.05 if i > 3 else 0)), -20); w = N(pa(g(f'footstep_wood_00{i % 5}.ogg'), 95), -20); p = u(.058, .08)
        r.append(sala(teto(grave(junta((b, 0, .75), (tom(w, u(1., 1.14)), .002, .8), (pa(tom(b, 1.16), 320), p, .34), (tom(w, u(1.25, 1.35)), p, .22)), 200, .5), -4), .13))
    return r
def passotapete():
    r = []
    for i in range(5):
        c = g(f'footstep_carpet_00{i}.ogg'); c = N(pb(pa(c, 90), 2600), -20); w = N(pb(pa(g(f'footstep_wood_00{(i + 2) % 5}.ogg'), 90), 520), -20); p = u(.06, .09)
        r.append(sala(teto(grave(junta((c, 0, .8), (w, 0, .55), (pb(tom(c, 1.12), 1900), p, .36)), 200, .45), -4), .05))
    return r
def passopedra():
    r = []
    for i, q in enumerate(('L1', 'L2', 'R1', 'R2', 'L3')):
        x = N(pa(g(f'Fantozzi-Stone{q}.flac'), 120), -20); k = N(pa(g(f'footstep_concrete_00{i}.ogg'), 140), -20); x = borda(x, .001, .12)
        r.append(sala(teto(grave(junta((pb(x, 7500), 0, .55), (tom(k, .85), .001, .9), (pa(tom(k, 1.05), 400), u(.07, .09), .3)), 220, .5), -4), .16, PEDRA[:, :seg(.6)] * np.linspace(1, 0, seg(.6)) ** 1.5))
    return r
# ---------- casa ----------
def porta():
    r = []; tr = pa(g('door_open.wav', 'various-sound-effects'), 110); tr = N(apara(tr, -13, -40, .004), -20); ran = pa(g('door_creak_open.wav'), 150)[seg(.1):seg(.72)]
    hinge = pa(g('creaky_door_hinge.wav'), 200); R3 = [ran, hinge[seg(2.15):seg(3.1)], pa(g('creak1.ogg'), 180)]; fe = [pa(g('doorClose_4.ogg'), 90), pa(g('door.2.ogg', '4-door'), 90), pa(g('door.4.ogg', '4-door'), 90)]
    for i in range(3):
        c = N(borda(tom(R3[i], (.9, .8, .86)[i]), .03, .12), -24); d = len(c) / SR; c = pb(c, 6500); f = N(apara(fe[i], -22, -42), -20)
        L = [(tr[:seg(.34)], 0, .6), (c, .2, 1.), (f, .2 + d + .04, .62), (tabua(118) * .2, .2 + d + .05, 1)]; r.append(sala(teto(grave(junta(*L), 180, .4), -2.5), .24, SALAO))
    return r
def passagem():
    r = []; p = pa(g('stone_door.ogg'), 60); gr = pa(g('grind_stone.wav'), 90); k0 = [pa(g(f'impactMining_00{i}.ogg'), 80) for i in range(5)]
    for i in range(2):
        a = N(tom(p, .72 + .05 * i), -20); b = N(tom(gr, .5 + .04 * i), -24); d = min(len(a), len(b)) / SR; a = borda(a[:seg(d)], .06, .2); b = borda(b[:seg(d)], .15, .3)
        graos = N(atrito(d, 620, 2.6, 260, [(0, 0), (.15, 1), (d * .5, .55), (d * .7, 1), (d, .1)]), -24); ronco = N(pf(ruido(d), 70, 190), -22) * np.interp(np.arange(seg(d)) / SR, [0, .2, d - .2, d], [0, 1, .9, 0])
        bat = N(junta((tom(k0[i], .55), 0, 1), (tom(k0[i + 2], .7), .012, .7), (modos([62, 97, 148, 231, 310], [.4, .3, .22, .15, .1], [1, .9, .7, .5, .3], .5) * .5, 0, 1)).mean(0), -17)
        ini = N(tom(k0[i + 1], .62), -21); L = [(ini, 0, .8), (a, .07, .9, -.2), (b, .1, .55, .25), (graos, .09, .6, .1), (ronco, .07, .6), (bat, .07 + d - .03, .95)]
        for t in np.sort(R.random(9)) * .7 + d * .9: L.append((pa(tom(k0[R.integers(5)], u(1.7, 2.6)), 900), t, u(.01, .05), u(-.6, .6)))   # pedrinhas
        r.append(sala(teto(grave(junta(*L), 170, .7), -2), .3, PEDRA))
    return r
# ---------- papel e cartas ----------
def carta():
    r = []
    for i, q in enumerate((1, 2, 3, 4, 7)):
        x = pa(g(f'card-slide-{q}.ogg'), 170); j = np.argmax(envolve(x, .004)); x = borda(x[max(0, j - seg(.11)): j + seg(.16)], .03, .07); s = pa(g(f'card-shove-{i % 4 + 1}.ogg'), 900); j = np.argmax(np.abs(s)); s = borda(s[j + seg(.02): j + seg(.2)], .03, .1)
        r.append(sala(teto(junta((N(s, -25), 0, .7, -.15), (N(x, -21), .03, .9, .1)), -3), .09))
    return r
def cartavira():
    """sopro curto da carta girando e o estalo dela na mesa, logo em seguida"""
    r = []
    for i in range(4):
        a = pa(g(('card-shove-1.ogg', 'card-shove-3.ogg', 'bookflip3.ogg', 'bookflip2.ogg')[i]), 700); j = np.argmax(np.abs(a)); a = N(borda(a[j:j + seg(.1)], .004, .05), -22); x = pa(g(('card-place-1.ogg', 'card-place-4.ogg', 'card-place-2.ogg', 'card-slide-5.ogg')[i]), 190); j = np.argmax(np.abs(x)); x = N(borda(x[max(0, j - seg(.012)):j + seg(.14)], .003, .07), -19)
        t = .05 + .006 * i; r.append(sala(teto(junta((a, 0, .9, -.2), (x, t - .012, 1., .1), (tabua(240), t, .1)), -3), .1))
    return r
def reparte():
    """embaralha duas vezes, acerta o monte na mesa e solta as primeiras cartas"""
    s1 = pa(g('shuffleandbridge.wav'), 180)[seg(.02):seg(.64)]; s2 = pa(g('shuffle.wav', 'playing-card'), 180)[seg(.02):seg(.5)]; bat = pa(g('card-place-3.ogg'), 190); j = np.argmax(np.abs(bat)); bat = N(bat[j - seg(.02): j + seg(.14)], -21); q = [pa(g(f'card-slide-{i}.ogg'), 190) for i in (2, 3, 5)]
    L = [(N(borda(s1, .02, .05), -20), 0, 1., -.1), (N(borda(tom(s2, .94), .03, .08), -21), .6, .9, .1), (bat, 1.13, .7), (bat, 1.27, .5)]
    for i, x in enumerate(q): j = np.argmax(envolve(x, .004)); L.append((N(borda(x[max(0, j - seg(.06)):j + seg(.1)], .02, .05), -22), 1.44 + .12 * i, .8, (-.5, 0, .5)[i]))
    return [sala(teto(junta(*L), -3), .12)]
def lacre():
    """sinete de latao batendo na cera (no instante zero, junto da animacao), cera cedendo, sinete soltando"""
    cera = atrito(.22, 900, 2.2, 900, [(0, .9), (.1, 1), (.22, 0)]); cera = N(pb(cera, 2200), -25); b = pa(g('impactSoft_heavy_001.ogg'), 90); b = N(b * np.exp(-np.arange(len(b)) / seg(.055)), -18); m = N(pa(tabua(150), 120), -20); pap = N(borda(pa(g('Paper_Sound_-_1.wav'), 350)[seg(.1):seg(.3)], .004, .1), -25)
    lat = N(pa(g('impactMetal_light_002.ogg'), 900), -31); solta = N(borda(pa(g('Paper_Sound_-_2.wav'), 700)[seg(.1):seg(.34)], .02, .08), -27); est_ = N(pa(apara(g('wood_squeak_01.ogg'), -14, -30), 800), -33)
    return [sala(teto(grave(junta((b, 0, 1.), (m, 0, .8), (pap, .0, 1.1), (lat, .004, 1.2, .15), (cera, .02, 1.3), (est_, .26, .7), (solta, .3, .8, .2), (pa(lat, 1500), .42, .5, .2)), 190, .6), -2), .17)]
def envelope():
    """lacre quebrando, aba abrindo, cartas saindo"""
    q = pa(g('wood-twigs-break-01.wav'), 500); j = np.argmax(np.abs(q)); q = N(borda(q[j - seg(.005): j + seg(.11)], .002, .05), -20); im = N(pa(g('impactPlank_medium_001.ogg'), 200), -23); pg = pa(g('cover-paper-tear-02.wav'), 260); pg = N(borda(pg[seg(.55):seg(1.2)], .04, .15), -21); pp = N(borda(pa(g('book-page-02.wav'), 300), .05, .15), -24)
    c = pa(g('card-slide-7.ogg'), 200); j = np.argmax(envolve(c, .004)); c = N(borda(c[j - seg(.18): j + seg(.15)], .05, .08), -22)
    return [sala(teto(junta((q, .0, 1., -.1), (im, .0, .7), (tom(q, 1.3), .07, .4, .1), (pg, .18, .9, .1), (pp, .72, .8, -.15), (c, 1.2, .9), (c, 1.37, .6, .2), (c, 1.52, .5, -.2)), -2.5), .2, SALAO)]
def lapis():
    """riscos curtos: um X, um visto, um traco"""
    w = pa(g('pencil_write.flac'), 420); p = [[(.04, .19), (.235, .36)], [(.33, .42), (.42, .6)], [(.66, .84)], [(.84, 1.0), (1.0, 1.19)], [(.04, .12), (.12, .2), (.235, .33)]]; r = []
    for q in p:
        L = []; t = 0
        for a, b in q: x = borda(tom(w[seg(a):seg(b)], u(.92, 1.1)), .012, .03); L.append((N(x, -22), t, u(.8, 1.))); t += len(x) / SR + u(.015, .05)
        L += [(N(tabua(300), -34), .0, .8)]; r.append(sala(teto(junta(*L), -4), .06))
    return r
def relogio():
    """relogio de parede: escape batendo dentro da caixa de madeira. Dois sons: tique e taque"""
    x = pa(g('clock-1.wav', 'ticking-clock-0'), 130); ts = golpes(x, -10, .5); r = []
    for i in (0, 1):
        k = borda(x[max(0, seg(ts[i]) - seg(.012)): seg(ts[i]) + seg(.1)], .002, .05); k = N(tom(k, .74 if i else .8), -20); cx = modos([(232, 214)[i], 405, 612, 980, 1710], [.16, .12, .1, .06, .04], [1, .7, .5, .35, .2], .25)
        r.append(sala(teto(junta((k, 0, 1), (N(cx, -24), .010, 1.)), -4), .22))
    return r
def trovao():
    """gravacoes de trovao de verdade; a chuva do fundo sai com filtro que fecha"""
    T = pa(np.mean([g('rain-thunder.ogg', canal=c) for c in (0, 1)], 0), 38); L = le_todos(arq('rain-thunder.ogg')); S = le_todos(arq('sfx100v2_thunder_01.ogg')); r = []
    def fecha(x, f0, f1, d):
        n = x.shape[1]; y = np.zeros_like(x); p = 2048; w = np.hanning(2 * p)
        for i in range(0, n - 2 * p, p): f = f0 * (f1 / f0) ** min(1, i / n); y[:, i:i + 2 * p] += f2(pb, x[:, i:i + 2 * p] * w, f)
        return y
    a = fecha(L[:, seg(21.35):seg(27.4)], 7000, 500, 6) * np.interp(np.arange(seg(6.05)) / SR, [0, .01, 3, 6.05], [0, 1, 1, 0]); b = fecha(S[:, seg(.62):seg(5.2)], 6000, 700, 4.5) * np.interp(np.arange(S[:, seg(.62):seg(5.2)].shape[1]) / SR, [0, .03, 2.4, 4.58], [0, 1, .9, 0]); c = f2(tom, L[:, seg(25.6):seg(30.4)], .88); c = fecha(c, 1500, 350, 5) * np.interp(np.arange(c.shape[1]) / SR, [0, .9, 2, 5.4], [0, 1, .8, 0])
    for x in (a, b, c): r.append(teto(grave(f2(pa, x, 42) * amp(-18 - lu(x)), 130, .9), -2))
    return r
# ---------- interface: madeira, couro e papel, nunca bipe ----------
def clique():
    r = []
    for i in (0, 2, 3): x = pa(g(f'impactWood_light_00{i}.ogg'), 300); t = pa(g('ticking_clock_-_tick4.wav'), 1200); r.append(sala(teto(junta((N(borda(tom(x, 1.5 + .06 * i), .0005, .03)[:seg(.07)], -22), 0, 1.), (N(borda(t[:seg(.05)], .001, .02), -30), 0, .8)), -4), .05))
    return r
def abre():
    a = N(borda(pa(g('pageturn1.wav'), 320), .02, .1), -22); b = pa(g('bookOpen.ogg'), 170); return [sala(teto(junta((N(b, -24), 0, .8), (a[:seg(.42)], .03, .8, .1)), -4), .09), sala(teto(junta((N(b, -24), 0, .7), (N(borda(pa(g('book_flip.8.ogg'), 320), .01, .1), -22)[:seg(.42)], .02, .8, -.1)), -4), .09)]
def fecha():
    b = N(pa(g('bookClose.ogg'), 130), -21); a = N(borda(pa(g('book_flip.4.ogg'), 420), .01, .05), -25); a = a[seg(.03):seg(.2)]; b = b[max(0, np.argmax(np.abs(b)) - seg(.006)):]; return [sala(teto(junta((borda(a, .003, .05), 0, .7), (tom(b, k), .018, 1.)), -4), .1) for k in (.92, 1.)]
def entra():
    """aldrava: duas batidas na porta da frente e o trinco"""
    k = N(pa(g('impactWood_heavy_001.ogg'), 110), -19); k2 = N(pa(g('impactWood_heavy_003.ogg'), 110), -19); t = N(apara(pa(g('DoorOpen.wav'), 160), -20, -36), -23); m = N(pa(g('impactMetal_light_001.ogg'), 700), -30)
    return [sala(teto(grave(junta((k, 0, .9), (m, .0, .6), (k2, .2, 1.), (m, .2, .7), (t, .52, .8)), 190, .5), -3), .26, SALAO)]
def sai():
    f = N(apara(pa(g('doorClose_2.ogg'), 100), -22, -40), -20); t = N(apara(pa(g('DoorLock.wav'), 200), -20, -36), -25); return [sala(teto(grave(junta((f, 0, 1.), (t, .5, .9)), 180, .5), -3), .26, SALAO)]
def naotem():
    """quem nao tem carta bate os nos dos dedos na mesa, como se faz para passar a vez"""
    r = []
    for i in range(3):
        k = pa(g(f'impactWood_medium_00{i}.ogg'), 130); k = N(borda(k, .0005, .05), -20); k = junta((k, 0, .8), (N(tabua(205 + 12 * i), -20), 0, .8)); r.append(sala(teto(grave(junta((k, 0, 1.), (f2(tom, k, 1.03), .165 + .01 * i, .72)), 200, .4), -3), .13))
    return r
def erro():
    b = Inst.baixo(); y = np.zeros((2, seg(.6))); L = [(b.nota(M('G2'), .55, .07, .05), 0, 1), (b.nota(M('F#2'), .6, .1, .06), .13, 1), (N(pa(g('impactSoft_medium_001.ogg'), 110), -26), 0, .8), (N(pa(g('impactSoft_medium_002.ogg'), 110), -26), .13, .8)]; return [sala(teto(grave(junta(*L), 220, .9), -3), .12)]
# ---------- cenas com instrumentos ----------
_i = {}
def I(n, *a):
    k = (n,) + a
    if k not in _i: _i[k] = getattr(Inst, n)(*a)
    return _i[k]
def V(t, n, v=.6, d=1.5, p=0., tipo='Soft'): return (est(I('vibra', tipo).nota(M(n), v, d)) * .9, t, 1.) if not p else (junta((I('vibra', tipo).nota(M(n), v, d).mean(0), 0, .9, p)), t, 1.)
def P(t, n, v=.5, d=1.5): return (I('piano').nota(M(n), v, d), t, 1.5)
def B(t, n, v=.7, d=.8): return (I('baixo').nota(M(n), v, d), t, .9)
def C(t, n, v=.6, d=.5, b=0.): return (I('clarinete').nota(M(n), v, d, tom_=b), t, 1.)
def T(t, n, v=.7, d=.5): return (I('trompete').nota(M(n), v, d), t, 1.)
def ins(pasta, filtro, i=0):
    l = sorted(glob.glob(FONTES + pasta + '/' + filtro)); x = le_todos(l[i % len(l)]); x = np.vstack([x, x]) if len(x) < 2 else x[:2]; return x[:, inicio(x.mean(0), -34):]
SW = 'karoryfer.swirly-drums/Samples/'
def giro(d, v=1., i=0, pico=.45):
    """escova girando na caixa: sobe e desce"""
    x = ins(SW + 'snare_stir', 'stir_dl3_rr*.wav', i)[:, seg(.3):seg(.3 + d)]; t = np.linspace(0, 1, x.shape[1]); return f2(pa, x, 250) * np.where(t < pico, t / pico, (1 - t) / (1 - pico)) ** 1.4 * v
def timp(nota, v=4, rr=0):
    from instrumentos import afina; x = ins('VSCO-2-CE/Percussion/Timpani', f'Timpani3_Hit_v{v}*', rr); y = x.mean(0)[seg(.05):seg(1.2)]; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); f = np.arange(len(S)) * SR / (1 << 18); k = (f > 55) & (f < 220); f0 = f[k][np.argmax(S[k])]; return borda2(f2(tom, x, hz(M(nota)) / f0)[:, :seg(2.2)], .0005, 1.4)
def gongo(n='gong_hit_mp.wav'): return ins('VSCO-2-CE/VSCO 1 Percussion/varMetal/Gong', n)
def fim(L, g=.26, ir=SALAO, t=-2, gr=.5): return sala(teto(grave(junta(*L), 150, gr), t), g, ir)
def suavez():
    return [fim([V(0, 'A4', .8, .9, -.2), V(.14, 'E5', .95, 1.2, .2), (giro(.5, 2., 1), .0, .5), B(.0, 'A2', .45, .4)], .22)]
def mostra():
    c = cartavira()[1]; k = carta()[2]; return [fim([(N(k, -23), 0, 1.), (N(c, -21), .16, 1.), (junta(V(.34, 'E5', .55, 1., -.2), V(.46, 'B5', .5, 1.1, .2)) * .5, 0, 1.)], .2)]
def palpite():
    """acorde de duvida: baixo, piano seco e vibrafone arpejado. Tres acordes que convivem com a musica da casa"""
    A = [('D2', ['F3', 'C#4', 'E4'], ['A4', 'C#5', 'E5']), ('Bb1', ['D3', 'A3', 'E4'], ['A4', 'D5', 'E5']), ('G2', ['F3', 'Bb3', 'E4'], ['Bb4', 'C#5', 'E5'])]; r = []
    for b, p, v in A:
        L = [B(0, b, .75, 1.3), (giro(.8, 2., 2), .0, .5)] + [P(.012 * i, n, .5, 1.5) for i, n in enumerate(p)] + [V(.1 + .1 * i, n, .75, 1.6, (-.3, 0, .3)[i]) for i, n in enumerate(v)]; r.append(fim(L, .28))
    return r
def _trem(ns, d, env, v=.8):
    y = np.zeros((2, seg(d)))
    for i, (q, n) in enumerate(ns): x = I(q).nota(M(n), v, d, .1)[:, :seg(d)]; y[:, :x.shape[1]] += junta((x.mean(0), 0, .6, (-.4, .35, 0, .5)[i % 4]), (x, 0, .6))[:, :x.shape[1]]
    return y * np.interp(np.arange(seg(d)) / SR, [e[0] for e in env], [e[1] for e in env])
def acusa():
    """golpe surdo, gongo e cordas tremendo que somem devagar"""
    L = [(timp('D2', 4), 0, 1.3), (N(gongo('gong_hit_mf.wav')[:, :seg(3.4)], -25), 0, 1.), P(0, 'D1', .9, 2.6), P(0, 'D2', .9, 2.4), P(0, 'G#2', .8, 2.4), P(.0, 'Eb3', .6, 2.), B(0, 'D2', .9, 1.8), (N(_trem([('cello', 'D3'), ('cello', 'G#3'), ('viola', 'Eb4')], 3.4, [(0, .7), (.35, .35), (1.6, .8), (3.4, 0)]), -23), 0, 1.)]; return [cauda(fim(L, .3, SALAO, -1.5, .8)[:, :seg(4.)], -58, .5)]
def misterio():
    """ninguem na mesa tem as cartas: baque surdo, cordas graves tremendo num tritono que incha e some, um brilho gelado de vibrafone"""
    tr = _trem([('cello', 'D3'), ('cello', 'G#3'), ('viola', 'F4'), ('cello', 'D2')], 1.35, [(0, .1), (.12, .45), (.5, 1), (.8, .7), (1.35, 0)]); L = [(N(timp('D2', 1), -23), 0, 1.), B(0, 'D2', .7, .9), P(0, 'D1', .5, 1.), (N(tr, -19), 0, 1.), (junta(V(.3, 'G#5', .5, .8, .3), V(.38, 'C#6', .45, .7, -.3)) * .4, 0, 1.)]
    y = fim(L, .2); n = seg(1.58); return [borda2(y[:, :n], .0005, .35)]
def certo():
    L = [B(0, 'D2', .8, 1.5)] + [P(.01 * i, n, .6, 1.7) for i, n in enumerate(('D3', 'F#3', 'B3', 'E4'))] + [V(.07 * i, n, .85, 1.7, (-.4, -.1, .1, .4)[i]) for i, n in enumerate(('A4', 'D5', 'F#5', 'A5'))] + [V(.36, 'B5', .8, 1.5), (giro(.9, 2., 3, .6), .0, .5)]; return [fim(L, .28)]
def errado():
    L = [B(0, 'A2', .7, .17), B(.19, 'G#2', .7, .17), B(.38, 'G2', .8, 1.3), P(.38, 'C#3', .55, 1.4), P(.38, 'F3', .5, 1.4), P(.39, 'B3', .5, 1.4), C(0, 'E4', .6, .17), C(.19, 'Eb4', .6, .17), C(.38, 'D4', .65, .9), (N(timp('G2', 1), -24), .38, 1.)]; return [fim(L, .26)]
def vitoria():
    """final de banda de danca: escova, baixo subindo, trompete com surdina e clarineta"""
    q = .43; s = lambda b: (int(b) + (.64 if b % 1 > .3 else 0)) * q; L = []
    mel = [(0, 'F#4', .5), (.5, 'A4', .45), (1, 'B4', .9), (2, 'D5', .5), (2.5, 'E5', .45), (3, 'F#5', .9), (4, 'E5', .5), (4.5, 'D5', .45), (5, 'E5', .55), (5.5, 'F#5', 3.4)]; har = ['D4', 'F#4', 'G4', 'B4', 'C5', 'D5', 'C5', 'B4', 'C5', 'A4']
    for i, (b, n, d) in enumerate(mel): L += [(T(0, n, .85, d * q)[0], s(b), .95), (junta((C(0, har[i], .75, d * q)[0].mean(0), 0, .8, -.35)), s(b) + .008, .9)]
    for b, n in ((0, 'D2'), (1, 'F#2'), (2, 'G2'), (3, 'G#2'), (4, 'A2'), (5, 'A1')): L.append(B(s(b), n, .85, .36))
    L.append(B(s(5.5), 'D2', .9, 1.9))
    for b, ns in ((1, ('C4', 'E4', 'G4')), (3, ('D4', 'F#4', 'B4')), (4.5, ('G3', 'C#4', 'F4')), (5.5, ('D3', 'F#3', 'B3', 'E4'))): L += [P(s(b) + .005 * i, n, .7, .22 if b < 5 else 2.1) for i, n in enumerate(ns)]
    for i, n in enumerate(('A4', 'B4', 'E5', 'A5')): L.append(V(s(5.5) + .09 + .06 * i, n, .85, 2.0, (-.4, -.1, .2, .4)[i]))
    for b in range(6): L.append((ins(SW + 'ride', 'ride_vl12_rr*', b)[:, :seg(1.2)], s(b), 2.2)); L += [(ins(SW + 'snare_main', 'snare_hit_vl10_rr*_top*', b), s(b), 2.)] if b % 2 else [(giro(q * 1.3, 2.4, b), s(b), .6)]
    for b in (1.5, 3.5, 4.5, 5): L.append((ins(SW + 'ride', 'ride_vl9_rr*', int(b))[:, :seg(1.)], s(b), 1.6))
    L += [(ins(SW + 'snare_main', 'snare_hit_vl12_rr*_top*', 2), s(5.5), 2.6), (ins(SW + 'ride', 'ride_vl15_rr*', 1)[:, :seg(3.)], s(5.5), 3.2), (timp('D2', 3), s(5.5), .6)]; return [cauda(fim(L, .26, SALAO, -1.5, .6), -55, .4)]
def derrota():
    """clarineta descendo sozinha, piano que nao resolve, ultima nota do baixo"""
    q = .66; L = []
    for b, n, d in ((0, 'A4', .95), (1, 'G#4', .45), (1.5, 'G4', .5), (2, 'E4', 1.), (3, 'F4', .45), (3.5, 'D4', 2.3)): L.append((C(0, n, .62, d * q * .96)[0], b * q, 1.))
    for b, ns in ((0, ('F3', 'C#4', 'E4')), (2, ('G3', 'Bb3', 'C#4')), (3.5, ('F3', 'B3', 'E4'))): L += [P(b * q + .02 * i, n, .42, 1.25 if b < 3 else 2.2) for i, n in enumerate(ns)]
    L += [B(0, 'D2', .7, .6), B(q, 'C#2', .6, .6), B(2 * q, 'A1', .7, .9), B(3.5 * q, 'D2', .7, 2.), V(3.5 * q + .25, 'B4', .5, 2., .3), (giro(1.3, 2., 0), 0, .5), (giro(1.3, 2., 1), 2 * q, .5)]; return [cauda(fim(L, .3), -55, .4)]
PISO = dict(acusa=-46, vitoria=-46, derrota=-46, palpite=-44, certo=-46, errado=-44, suavez=-44, mostra=-46, passagem=-46, trovao=-44, clique=-40, passopedra=-42)   # ate onde guardar a cauda (dB abaixo do maximo)
TUDO = 'clique abre fecha dadosacode dadosrola passomadeira passotapete passopedra porta passagem carta cartavira reparte lacre palpite naotem mostra acusa envelope certo errado vitoria derrota suavez relogio lapis trovao entra sai erro misterio'.split()
if __name__ == '__main__':
    for n in sys.argv[1:] or TUDO:
        try: v = globals()[n]()
        except Exception as e: import traceback; print('FALHOU', n); traceback.print_exc(limit=3); continue
        for a in glob.glob(SAIDA + n + '.*.wav'): os.remove(a)
        for i, x in enumerate(v): x = cauda(teto(est(x), -1.2), PISO.get(n, -50)); wav(x, f'{SAIDA}{n}.{i}.wav')
        print(f"{n:14s}", ' '.join(f'{est(x).shape[1] / SR:.2f}s/{lu(x):.0f}' for x in v), flush=True)
