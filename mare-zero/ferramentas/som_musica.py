"""Musica original do MARE ZERO, composta e sintetizada aqui: tema do menu (re menor, 72 bpm, 16 compassos = 53,3 s) e os fechos de vitoria e derrota.
O laco e perfeito por construcao: tudo e somado num anel do tamanho exato do tema e o eco e convolucao circular."""
from som_banco import *
from som_salas import salas, modos
BPM = 72; T_ = 60 / BPM; R = np.random.default_rng(72)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def serra(f, d, desaf=(0, .06, -.07), vib=0., fase=None):
    n = seg(d); t = np.arange(n) / SR; y = np.zeros(n)
    for k, c in enumerate(desaf):
        g = f * 2 ** (c / 12) * (1 + vib * np.sin(2 * np.pi * 5.1 * t + k) * np.minimum(1, t / .7)); ph = np.cumsum(g) / SR + (R.random() if fase is None else fase + .13 * k); H = int(min(28, 7000 / f)); y += sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, H + 1))
    return y / len(desaf)
def adsr(n, a, r, s=1.): t = np.arange(n) / SR; d = n / SR; return np.minimum(1, t / a) ** 1.3 * np.minimum(1, np.maximum(0, (d - t) / r)) ** 1.3 * s
def piano(m, d=3., v=1.):
    """corda batida, escura: parciais levemente esticados que morrem mais depressa quanto mais agudos"""
    f = hz(m); n = seg(d); t = np.arange(n) / SR; y = sum(np.sin(2 * np.pi * f * h * np.sqrt(1 + 4e-4 * h * h) * t + h) * np.exp(-t * (1.1 + .55 * h) * (f / 220) ** .4) / h ** (1.5 - .35 * v) for h in range(1, 13)); y += .06 * pf(R.standard_normal(n), 200, 1800, 1) * np.exp(-t / .012); return borda(y * v, .002, .4)
def arco(m, d, v=1.): f = hz(m); y = serra(f, d, (0, .05), .0045); y = pb(y, min(3200, f * 6), 1); y = sino(sino(y, 480, 4, 1.2), 1150, 3, 1.5); return y * adsr(len(y), min(.9, d * .35), min(1.1, d * .4), v)
def cama(notas, d): y = sum(serra(hz(m), d, (0, .09, -.08)) for m in notas) / len(notas); return pb(pb(y, 620, 1), 900, 2) * adsr(len(y), 1.4, 1.8)
def grave(m, d): f = hz(m); y = serra(f, d, (0, .04)); return (pb(satura(y, 1.6), 260, 2) + .35 * pf(satura(y, 4), 200, 700, 1)) * adsr(len(y), .25, .6)
def pulso(m, v=1.): f = hz(m); n = seg(.34); y = serra(f, .34, (0, .03)); e = np.exp(-np.arange(n) / SR / .075); return borda((pb(y, 1100, 1) * e + .5 * pb(y, 300, 1) * np.exp(-np.arange(n) / SR / .13)) * v, .002, .05)
def tambor(v=1.): return nivel(np.pad(baque(120, 38, .7, .9, .05, 2.6), (0, seg(.3))) + .3 * np.pad(tom(ev('mw:metal_slam_01', 0, .5, sai=.3), .5), (0, seg(.3)))[:seg(1.2)], -14, .1) * v
def tique(k): return pa(ev(('cl:*click57', 'of:dull ping', 'cl:*click45')[k % 3], 0, .09), 2200, 2)
class Mesa:
    def __init__(s, d, anel): s.n = seg(d); s.anel = anel; s.seco = np.zeros((2, s.n)); s.eco = np.zeros((2, s.n))
    def poe(s, x, t, db_, pan=0., eco=.3):
        i = seg(t); a = np.cos((pan + 1) * np.pi / 4) * amp(db_) * 1.414; b = np.sin((pan + 1) * np.pi / 4) * amp(db_) * 1.414; j = (i + np.arange(len(x)))
        if s.anel: j = j % s.n
        else: k = j < s.n; j = j[k]; x = x[:len(j)]
        for c, g in ((0, a), (1, b)): np.add.at(s.seco[c], j, x * g); np.add.at(s.eco[c], j, x * g * eco)
    def fecha(s, alvo):
        ir = SAL; y = np.zeros((2, s.n))
        for c in (0, 1):
            h = ir[c]; H = np.zeros(max(s.n, len(h)))
            if s.anel: np.add.at(H, np.arange(len(h)) % s.n, h); y[c] = np.fft.irfft(np.fft.rfft(s.eco[c]) * np.fft.rfft(H[:s.n]), s.n)
            else: y[c] = conv(s.eco[c], h)[:s.n]
        z = s.seco + y; F = np.fft.rfft(z, axis=1); f = np.fft.rfftfreq(s.n, 1 / SR); F *= 1 / np.sqrt(1 + (32 / np.maximum(f, .1)) ** 6); z = np.fft.irfft(F, s.n, axis=1)  # corte abaixo de 32 Hz, circular
        z /= np.abs(z).max(); z = np.tanh(z * 1.5) / np.tanh(1.5); return z
def cauda_musica():
    a, b = salas()['oficina']; L = seg(3.6); o = []
    for k, x in enumerate((a, b)): q = np.random.default_rng(200 + k); d = pb(q.standard_normal(L), 3800, 1) * cai(L, 3.4, .03); d /= np.sqrt((d * d).sum()); y = np.zeros(L); y[:len(x)] += x * .6; o.append(y + d * .8)
    return o
SAL = None
def tema():
    B = 4 * T_; m = Mesa(16 * B, True)
    # re menor | si bemol | sol menor | la suspenso-la, duas vezes; a segunda volta tem a melodia no arco e o pulso
    ac = [((50, 57, 62, 65), 26), ((50, 58, 62, 65), 34), ((50, 55, 62, 70), 31), ((52, 57, 62, 64), 33), ((50, 57, 60, 65), 26), ((53, 58, 62, 69), 34), ((55, 58, 62, 67), 31), ((52, 57, 61, 67), 33)]
    for i, (n, b) in enumerate(ac): t = i * 2 * B; m.poe(nivel(cama(n, 2 * B + 1.6), -20, .4), t - .3 if t else 16 * B - .3, -9, (-.25, .25)[i % 2], .7); m.poe(nivel(grave(b + 12 if b < 30 else b, 2 * B + .4), -20, .4), t, -7, 0, .12)
    for i in range(0, 16, 2): m.poe(tambor(1. if i % 4 == 0 else .55), i * B, -8 if i % 4 == 0 else -11, 0, .45)
    for i in (7, 15): m.poe(tambor(.5), i * B + 3 * T_, -12, .1, .5); m.poe(tambor(.4), i * B + 3.5 * T_, -13, -.1, .5)
    # pulso em colcheias: nasce no compasso 5, aperta no 9 e some no 16
    ost = (0, 0, 3, 0, 0, 7, 3, 2)
    for c in range(4, 16):
        for j in range(8): v = (.45 if c < 8 else .8 if c < 14 else .5) * (1. if j in (0, 3, 5) else .62); r = ac[c // 2][1] % 12; r = 38 + r if r < 8 else 26 + r; g = {4: 4, 3: 3}.get(3 if r % 12 in (2, 7) else 4, 3); no = r + {0: 0, 3: g, 7: 7, 2: 2 if j == 7 else 0}[ost[j]]; m.poe(nivel(pulso(no, 1), -18, .1) * v, c * B + j * T_ / 2 + R.uniform(-.004, .004), -11, -.12 if j % 2 else .12, .22)
    for c in range(0, 16):
        for j in range(16):
            if (j % 4 == 2) or (c % 4 == 3 and j in (11, 13, 15)): m.poe(nivel(tique(j + c), -24, .05) * R.uniform(.5, 1), c * B + j * T_ / 4, -13 if c >= 4 else -17, .55 if j % 8 < 4 else -.55, .35)
    # chamado: tres notas de piano, como sino de cais
    for c, l in ((0, ((0, 74), (1.5, 77), (2.5, 76))), (2, ((0, 74), (1.5, 70))), (4, ((0, 74), (1.5, 77), (2.5, 79))), (6, ((0, 76), (2, 73))), (8, ((0, 62), (2.5, 65))), (12, ((0, 67), (2.5, 70)))):
        for t, n in l: m.poe(nivel(piano(n, 3.6, .8), -19, .2), c * B + t * T_, -5.5, .2, .8); m.poe(nivel(piano(n - 12, 3.6, .6), -19, .2), c * B + t * T_, -11, -.2, .6)
    for t, n, d in ((32, 69, 3), (35, 65, 1), (36, 67, 2), (38, 65, 2), (40, 65, 3), (43, 62, 1), (44, 64, 4), (48, 70, 3), (51, 69, 1), (52, 67, 2), (54, 65, 2), (56, 64, 4), (60, 61, 3.4)): m.poe(nivel(arco(n, d * T_ + .5), -20, .4), t * T_, -6, -.15, .55); m.poe(nivel(arco(n - 12, d * T_ + .5), -20, .4), t * T_ + .02, -10, .25, .5)
    return m.fecha(0)
def fecho(ganha):
    d = 6.2; m = Mesa(d, False); m.poe(tambor(1.), .02, -4, 0, .5)
    if ganha:
        for t, n, dd, db_ in ((0, (50, 57, 62, 66), 2.2, -7), (1.9, (50, 55, 62, 67), 1.5, -7), (3., (50, 57, 62, 66, 69), 3., -5)): m.poe(nivel(cama(n, dd + .5) + .5 * pb(cama(n, dd + .5), 2000, 1), -19, .4), max(0, t - .15), db_, 0, .6)
        for t, n in ((.02, 69), (.72, 74), (1.42, 76), (2.1, 78), (3.1, 81)): m.poe(nivel(piano(n, 3., .9), -17, .2), t, -5, .15, .7); m.poe(nivel(piano(n - 12, 3., .7), -17, .2), t, -10, -.2, .5)
        m.poe(nivel(arco(74, 2.9), -19, .4), 3., -7, -.2, .6); m.poe(nivel(arco(66, 2.9), -19, .4), 3.02, -9, .3, .6); m.poe(tambor(.9), 3.1, -5, 0, .5); m.poe(nivel(grave(38, 2.8), -19, .4), 0, -7, 0, .1); m.poe(nivel(grave(38, 3.), -19, .4), 3.05, -6, 0, .1)
    else:
        for t, n, dd, db_ in ((0, (50, 57, 62, 65), 2.4, -6), (2., (46, 53, 58, 65), 2., -7), (3.5, (45, 52, 57, 64), 2.7, -7)): m.poe(nivel(cama(n, dd + .5), -19, .4), max(0, t - .15), db_, 0, .7)
        for t, n in ((.02, 74), (1., 72), (2., 70), (3.5, 69)): m.poe(nivel(piano(n - 12, 3.2, .7), -17, .2), t, -5, .1, .8)
        m.poe(nivel(arco(53, 2.3), -19, .4), 1.9, -9, -.2, .6); m.poe(nivel(arco(52, 2.6), -19, .4), 3.5, -8, .2, .6); m.poe(tambor(.8), 3.5, -5, 0, .6); m.poe(nivel(grave(38, 2.2), -19, .4), 0, -7, 0, .1); m.poe(nivel(grave(33, 2.8), -19, .4), 3.5, -6, 0, .1)
    z = m.fecha(0); return np.stack([borda(c, .002, 1.2) for c in z])
def musica():
    global SAL; SAL = cauda_musica(); A = dict(c='musica', k=10, e=0, v=0); TAXA['tema'] = (44100, 96, 2); TAXA['fecho'] = (44100, 96, 2)
    som('tema', 'tema', [tema()], -22, 0, laco=True, **A); som('vitoria', 'fecho', [fecho(True)], -19, 0, **A); som('derrota', 'fecho', [fecho(False)], -20, 0, **A)
if __name__ == '__main__':
    import sys; O = sys.argv[1]; musica(); L = [(n, SONS[n]['x'][0][0]) for n in SONS]; imagem(L, O + 'm1.png', alt=260)
    x = SONS['tema']['x'][0]; e = [round(lufs(c[seg(i * 4 * T_): seg((i + 1) * 4 * T_)], .4), 1) for c in x[:1] for i in range(16)]; print('LUFS por compasso', e, 'integrado', lufs_int(x.mean(0)))
    w = np.concatenate([x[0], x[0]]); j = len(x[0]); s = np.abs(np.diff(w)); print('salto na emenda', s[j - 1], 'mediana', np.median(s), 'p99', np.quantile(s, .99), 'dur', j / SR); wav(x, O + 'tema.wav')
