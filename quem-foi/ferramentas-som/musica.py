"""As tres musicas do Quem Foi?, compostas aqui (notas escritas neste arquivo) e tocadas com gravacoes CC0 de instrumentos.
python3 musica.py menu | casa | suspense   -> som/<nome>.mp3 e a parte dela no som.js
menu: 88 por minuto, 28 compassos, re menor: entrada de 4, tema de 8, meio de 8, tema de 8. Contrabaixo andando, vibrafone, piano seco, escova."""
import sys
from efeitos import *; from volta import *
RM = np.random.default_rng(1947); h = lambda s: RM.normal(0, s)
def bat(b, sw=.64): i = int(np.floor(b + 1e-6)); f = b - i; return i + (sw + (f - .5) if abs(f - .5) < .02 else f)   # colcheia de balanco
class Pista:
    def __init__(s, d): s.y = np.zeros((2, seg(d)))
    def soma(s, x, t, g=1., pan=0.):
        x = est(x); i = max(0, seg(t)); n = min(x.shape[1], s.y.shape[1] - i)
        if n > 0: a = (1 - max(0, pan), 1 + min(0, pan)); s.y[0, i:i + n] += x[0, :n] * g * a[0]; s.y[1, i:i + n] += x[1, :n] * g * a[1]
def motor(x, f=4.3, prof=.16):
    """ventoinha do vibrafone: o volume ondula e passeia entre os lados"""
    t = np.arange(x.shape[1]) / SR; return x * np.stack([1 + prof * np.sin(2 * np.pi * f * t), 1 + prof * np.sin(2 * np.pi * f * t + 1.1)])
def mistura(p):
    """p = [(som, LUFS, sala, resposta)]"""
    n = max(x.shape[1] for x, *_ in p); y = np.zeros((2, n + SALAO.shape[1]))
    for x, L, r, ir in p: z = sala(x * amp(L - lui(x)), r, ir); y[:, :z.shape[1]] += z
    return y
def acaba(y): y = f2(pa, y, 42); y = grave(y, 120, .35); y = f2(lambda v: prat(sino(v, 2400, 1.5, .7), 95, -3, False), y); return teto(y, -2)
AC = {'Dm9': 'F3 A3 C4 E4', 'Dm69': 'F3 B3 E4 A4', 'Eb': 'G3 A3 D4 F4', 'Bb': 'D3 A3 C4 E4', 'A+': 'G3 C#4 F4 C5', 'Gm9': 'Bb3 D4 F4 A4', 'C13': 'Bb3 D4 E4 A4', 'E7': 'G#3 D4 G4 C5', 'A7b9': 'G3 Bb3 C#4 F#4', 'Am9': 'G3 B3 C4 E4', 'D7b9': 'F#3 C4 Eb4 A4', 'Eb9': 'G3 Db4 F4 A4', 'Em7b5': 'G3 Bb3 D4 E4', 'A7#5': 'G3 C#4 F4 Bb4'}
def menu():
    BPM = 88; q = 60 / BPM; NC = 28; L = NC * 4 * q; d = L + 6
    HA = 'Dm9 Eb Dm9 Eb  Dm9 Dm9 Bb A+ Gm9 C13 E7 A7b9  Gm9 C13 Am9 D7b9 Gm9 Eb9 Em7b5 A7#5  Dm9 Dm69 Bb Eb Em7b5 A7b9 Dm69 Eb'.split()
    bx = {0: '0 D2 2.6|3 A2 .7|3.5 C3 .45', 1: '0 Eb3 2.6|3 D3 .7|3.5 Bb2 .45', 2: '0 A2 1.8|2 D3 1.4|3.5 A2 .45', 3: '0 Eb2 1.9|2 Bb2 .95|3 Eb2 .9', 27: '0 Eb2 2.4|2.5 Bb2 .45|3 A2 .6|3.5 E2 .4'}
    AN = ('D2 F2 A2 C3|E3 D3 A2 C3|Bb2 D3 C3 Bb2|A2 C#3 E3 F3|G3 F3 D3 Bb2|C3 Bb2 G2 F2|E2 G#2 B2 D3|C#3 A2 G2 F#2|' 'G2 Bb2 D3 F3|E3 C3 Bb2 G2|A2 C3 E3 G3|F#3 D3 C3 Ab2|G2 A2 Bb2 D3|Eb3 Db3 Bb2 F2|E2 G2 Bb2 D3|C#3 A2 G2 Eb2|' 'D2 A2 D3 F3|E3 D3 C3 B2|Bb2 C3 D3 F3|Eb3 Bb2 G2 F2|E2 Bb2 D3 G3|A3 G3 E3 C#3|D3 A2 F2 E2').split('|')
    mel = {1: '2 D5 .5 .5|2.16 F5 .5 .5|2.33 A5 1.6 .55', 3: '1.5 A5 .5 .5|2 G5 .5 .45|2.5 D5 1.5 .5',
      4: '1 A4 .5 .6|1.5 C5 .5 .6|2 E5 1.5 .75|3.5 D5 1.4 .6', 5: '1.5 F5 .5 .6|2 E5 .5 .65|2.5 C5 .5 .55|3 A4 1.6 .6', 6: '1 D5 .5 .6|1.5 E5 .5 .6|2 A5 1.5 .8|3.5 G5 .5 .6', 7: '0 F5 1.5 .7|1.5 E5 .5 .6|2 C#5 2 .65',
      8: '1 Bb4 .5 .6|1.5 D5 .5 .6|2 F5 1 .7|3 A5 1.4 .8', 9: '1.5 G5 .5 .6|2 E5 .5 .65|2.5 D5 .5 .55|3 A4 1.5 .6', 10: '1 G#4 .5 .6|1.5 B4 .5 .6|2 D5 .5 .65|2.5 G5 1.5 .75', 11: '1 E5 .5 .6|1.5 Bb4 .5 .6|2 C#5 2 .65',
      12: '0 Bb4 .5 .6|.5 D5 .5 .6|1 F5 1 .7|2 A5 1.5 .8|3.5 Bb5 .9 .7', 13: '1 A5 .5 .65|1.5 G5 .5 .6|2 E5 2 .7', 14: '1 E5 .5 .6|1.5 G5 .5 .65|2 B5 1.4 .8|3.5 A5 .5 .65', 15: '0 A5 1.4 .7|1.5 F#5 .5 .6|2 Eb5 1 .65|3 C5 1 .6',
      16: '0 Bb4 2.3 .65|2.5 D5 .5 .55|3 F5 1 .65', 17: '0 A5 1.5 .8|1.5 F5 .5 .6|2 Db5 2 .7', 18: '1 D5 .5 .6|1.5 E5 .5 .6|2 G5 1 .7|3 Bb5 1 .75', 19: '0 A5 .5 .7|.5 F5 .5 .6|1 C#5 1.4 .65|3 Bb4 1 .55',
      20: '1 A4 .5 .6|1.5 C5 .5 .6|2 E5 1.5 .75|3.5 D5 1.4 .6', 21: '1.5 F5 .5 .6|2 E5 .5 .65|2.5 D5 .5 .6|3 C5 1 .55', 22: '1 D5 .5 .6|1.5 E5 .5 .6|2 A5 2 .8', 23: '0 G5 1.4 .7|1.5 F5 .5 .6|2 D5 2 .65',
      24: '1 Bb4 .5 .6|1.5 D5 .5 .6|2 G5 1 .7|3 F5 1 .65', 25: '0 E5 1.4 .7|1.5 C#5 .5 .6|2 Bb4 .5 .6|2.5 G4 1 .55', 26: '0 F4 3 .5|.12 B4 3 .5|.24 E5 3 .6|.36 A5 3 .55'}
    le_ = lambda s: [(float(a[0]), *a[1:]) for a in (e.split() for e in s.split('|'))]; VB, PN, BX, ES, TC = (Pista(d) for _ in range(5)); ib, ip, iv = I('baixo'), I('piano'), I('vibra', 'Soft')
    T = lambda c, b, atraso=0., s=.006: (c * 4 + bat(b)) * q + .03 + atraso + h(s)
    for c in range(NC):
        ev = [(a, n, float(x) * q, .64) for a, n, x in le_(bx[c])] if c in bx else [(i, n, q * .93, .6 if i % 2 else .66) for i, n in enumerate(AN[c - 4].split())]
        for a, n, x, v in ev: BX.soma(ib.nota(M(n), np.clip(v + h(.04), .45, .74), x, .07), T(c, a, -.006, .004))
        if c in (6, 9, 13, 17, 21, 24): n = ev[1][1]; BX.soma(ib.nota(M(n), .4, .1, .05), T(c, 1.5, 0), .6)   # nota morta de passagem
        # piano: poucas batidas, sempre fora do caminho do vibrafone
        pd = [[(0, 1.6, .42), (2.5, .5, .34)], [(1.5, .4, .36), (3, .9, .32)], [(0, .5, .38), (1.5, 1.8, .36)], [(.5, .35, .33), (2.5, 1.2, .36)]][(c * 3 + c // 4) % 4] if c not in (0, 26) else [(0, 2.6, .42)]
        if c in (10, 19): pd = pd[:1]
        for a, x, v in pd:
            for i, n in enumerate(AC[HA[c]].split()): PN.soma(ip.nota(M(n), np.clip(v + h(.03), .2, .6), x * q, .12), T(c, a, .004, .004) + .004 * i, 1. if i else .8)
        for a, n, x, v in le_(mel.get(c, '')) if c in mel else []: VB.soma(iv.nota(M(n), float(np.clip(float(v) + h(.04), .3, .95)), float(x) * q * 1.15, .6), T(c, a, .014, .007))
        # segunda voz nas notas compridas do meio
        for a, n, x, v in le_(mel[c]) if 12 <= c < 20 and c in mel else []:
            if float(x) >= 1.3: k = [m for m in (M(z) % 12 for z in AC[HA[c]].split())]; m = next(m for m in range(M(n) - 3, M(n) - 10, -1) if m % 12 in k); VB.soma(iv.nota(m, .5, float(x) * q * 1.1, .6), T(c, a, .02, .005), .7)
    # respostas do piano, notas soltas no agudo
    for c, s in ((2, '2.5 E5 .4|3 C5 .4|3.5 A4 .8'), (5, '.5 C6 .3|1 A5 .5'), (13, '3 D6 .3|3.5 B5 .6'), (17, '3 F5 .3|3.5 G5 .5'), (26, '2 F5 .3|2.5 A5 .3|3 B5 .9'), (27, '2 D6 .3|2.5 A5 .3|3 G5 .8')):
        for a, n, x in le_(s): PN.soma(ip.nota(M(n), .42, float(x) * q, .2), T(c, a, .01), .8)
    for c in range(NC):
        for m in (0, 2): ES.soma(giro(2 * q * 1.12, 1., c * 2 + m // 2, .42), (c * 4 + m) * q - .05 * q, .9 + h(.08))
        for m in (1, 3): ES.soma(ins(SW + 'snare_main', f'snare_hit_vl{5 + (c + m) % 2}_rr*_top*', c + m), T(c, m), 4.2); ES.soma(ins(SW + 'hat_foot', 'hh_foot_vl3_rr*', c + m)[:, :seg(.4)], T(c, m, 0, .003), 1.3)
        if c % 4 == 3: ES.soma(ins(SW + 'snare_main', 'snare_hit_vl4_rr*_top*', c), T(c, 3.5), 3.4)
        if 12 <= c < 26:
            for b in (0, 1, 1.5, 2, 3, 3.5): TC.soma(ins(SW + 'ride', f"ride_vl{6 if b % 1 else 8 if b % 2 else 7}_rr*", int(c * 3 + b * 2))[:, :seg(1.6)], T(c, b, 0, .004), 1. if b % 1 == 0 else .7)
    TC.soma(ins(SW + 'ride', 'ride_vl11_rr*', 1)[:, :seg(4)], T(12, 0), 1.3); TC.soma(ins(SW + 'ride', 'ride_vl10_rr*', 2)[:, :seg(4)], T(26, 0), 1.3)
    y = mistura([(BX.y, -23, .07, QUARTO), (motor(VB.y), -24.5, .26, SALAO), (f2(pb, PN.y, 5200), -30, .2, SALAO), (f2(pb, f2(pa, ES.y, 180), 9000), -33.5, .12, SALAO), (f2(pb, f2(pa, TC.y, 350), 10000), -38, .2, SALAO)])
    y = acaba(dobra(y, L)); wav(y, SAIDA + 'm-menu.wav'); return grava('menu', y, 80, -25, sr=32000, entra=.6)
def casa():
    """musica de pensar: 60 por minuto, quase vazia. Nao e uma faixa: sao trechos soltos de 16 s (baixo, piano) e frases de vibrafone que o som.js sorteia, cala e transpoe"""
    le_ = lambda s: [(float(a[0]), a[1], float(a[2]), float(a[3]) if len(a) > 3 else .5) for a in (e.split() for e in s.split('|'))]; ib, ip, iv, ia = I('baixo'), I('piano'), I('vibra', 'Soft'), I('arco')
    def toca_(inst, s, d, solta, atraso=.02, hm=.012):
        p = Pista(d)
        for t, n, x, v in le_(s): p.soma(inst.nota(M(n), float(np.clip(v + h(.02), .2, .74)), x, solta), t + atraso + h(hm))
        return p.y
    bA = '0 D2 3.3 .62|3.5 A2 .5 .5|4 D3 2.6 .58|7 C3 .95 .5|8 Bb2 3.2 .62|11.5 F2 .5 .48|12 Bb2 1.9 .58|14 A2 .9 .5|15 F2 .95 .5'; bB = '0 G2 3.3 .62|3.5 D3 .5 .5|4 Bb2 2.6 .58|7 F2 .95 .5|8 E2 2.8 .62|11 Bb2 .95 .5|12 A2 1.9 .6|14 E3 .9 .5|15 C#3 .95 .5'
    def ac(t, ns, x, v, rolo=.035): return '|'.join(f'{t + i * rolo:.3f} {n} {x} {v}' for i, n in enumerate(ns.split()))
    pA = '|'.join((ac(0, 'F3 C4 E4 A4', 4.2, .42), ac(5.5, 'E4 A4', 2., .3), ac(8, 'D3 A3 C4 E4', 4.2, .4), '12.5 D5 .7 .34|13.2 E5 2.2 .36')); pB = '|'.join((ac(0, 'F3 Bb3 D4 A4', 4.2, .42), '5 C5 .7 .32|5.7 A4 1.8 .34', ac(8, 'G3 Bb3 D4', 3.4, .38), ac(12, 'G3 C#4 F4 Bb4', 3.2, .4)))
    F = {'f1': '0 A4 1.1 .6|1 C5 .6 .55|1.5 E5 2.2 .68|3.5 D5 2.6 .58', 'f2': '0 F5 1.6 .62|1.5 E5 .6 .55|2 C5 1.1 .55|3 A4 3 .6', 'f3': '0 D5 .8 .55|.75 E5 .8 .55|1.5 A5 2.6 .7|4 E5 2.2 .56', 'f4': '0 A4 2.1 .5|.03 D5 2.1 .58|2 F4 2.1 .48|2.03 C5 2.1 .55|4 A4 3 .5|4.03 E5 3 .58'}
    C = [('bA', toca_(ib, bA, 17.4, .25), -25, .1, QUARTO, 17.2), ('bB', toca_(ib, bB, 17.4, .25), -25, .1, QUARTO, 17.2), ('pA', f2(pb, toca_(ip, pA, 18, .3), 4200), -29, .34, SALAO, 17.6), ('pB', f2(pb, toca_(ip, pB, 18, .3), 4200), -29, .34, SALAO, 17.2)]
    C += [(k, motor(toca_(iv, v, 8.5, .9)), -25.5, .4, SALAO, 7.6) for k, v in F.items()]
    w = Pista(8.5)
    for t, n, x in ((0, 'A4', 6), (.9, 'E5', 5.2)): z = ia.nota(M(n), .6, x, 1.2); k = seg(1.4); z[:, :k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2; w.soma(z, t, 1., .3 if t else -.3)
    C.append(('ar', w.y, -30, .5, SALAO, 7.8)); P = [np.zeros((2, seg(.25)))]; P[0][:, seg(.05)] = .98; t = .25; T = {}; D = []
    for k, x, L, r, ir, d in C:
        x = x * amp(L - lui(x)); y = sala(x, r, ir)[:, :seg(d)]; n = y.shape[1]; D.append((k, y * np.minimum(1, (n - np.arange(n)) / seg(1.2)) ** 1.5))
    m = np.concatenate([y for _, y in D], 1); m2 = acaba(m * amp(-19 - lui(m))); i = 0
    for k, y in D: n = y.shape[1]; z = borda2(m2[:, i:i + n], .001, .05); i += n; T[k] = [round(t - .05, 4), round(n / SR, 3)]; P += [z, np.zeros((2, seg(.08)))]; t += n / SR + .08
    y = np.concatenate(P + [np.zeros((2, seg(.1)))], 1); wav(y, SAIDA + 'm-casa.wav'); mp3(y, JOGO + 'som/casa.mp3', 48, 24000, 2); M_ = dict(a='casa', g=round(float(amp(-31 + 19)), 3), passo=16, partes=T, entra=2.); tabela('casa', M_); print('casa %.1f s' % (y.shape[1] / SR), os.path.getsize(JOGO + 'som/casa.mp3'), M_)
def suspense():
    """80 por minuto. 12 s subindo e depois 12 s em volta, sem descanso: coracao no baixo, cordas tremendo que andam de meio em meio tom, relogio e uma nota teimosa no piano"""
    q = .75; B4 = 4 * q; d = 42; ib, ip = I('baixo'), I('piano'); BX, PN, CO, TB, RE, AR = (Pista(d) for _ in range(6)); tq = [le_todos(f'{SAIDA}relogio.{i}.wav') for i in (0, 1)]; rolo = ins('VSCO-2-CE/Percussion/Timpani/Rolls', '*')
    AC_ = ['D3 A3', 'D3 Bb3', 'Eb3 Bb3 G3', 'E3 Bb3 D4', 'F3 B3 D4', 'F#3 C4 Eb4', 'F3 B3 E4', 'E3 Bb3 C#4']; BA = ['D2', 'D2', 'Eb2', 'E2', 'F2', 'F#2', 'F2', 'E2']
    def compasso(c, t, f):
        for b in (0, 2): BX.soma(ib.nota(M(BA[c]), .7, .42, .1), t + b * q, f); BX.soma(ib.nota(M(BA[c]), .55, .34, .1), t + (b + .5) * q, .75 * f); TB.soma(timp(BA[c], 1, 0)[:, :seg(.8)], t + b * q, f); TB.soma(timp(BA[c], 1, 1)[:, :seg(.7)], t + (b + .5) * q, .7 * f)
        for i, n in enumerate(AC_[c].split()):
            x = (I('cello') if i < 2 else I('viola')).nota(M(n), .5 if c < 2 else .8, B4 + .25, .35); k = np.minimum(1, np.arange(x.shape[1]) / seg(.22)); CO.soma(x * k * np.interp(np.arange(x.shape[1]) / SR, [0, B4 * .4, B4], [.75, .8, 1.15]), t, f, (-.45, .35, .1)[i])
        for b in range(4): RE.soma(tq[b % 2], t + b * q, .6 + .4 * f, .35)
        if c >= 2:
            for b in range(8): PN.soma(ip.nota(M(('A5', 'A5', 'Bb5', 'A5')[b % 4 if c >= 4 else 0]), .34 + .03 * (b % 2 == 0), .16, .1), t + b * q / 2 + .004, f)
        if c in (3, 7): k = rolo[:, :seg(B4)]; AR.soma(k * np.linspace(.08, 1, k.shape[1]) ** 1.6, t, 1.)
    F = [.45, .58, .74, .9, 1, 1, 1, 1]
    for c in range(8): compasso(c, c * B4, F[c])
    a, b = seg(4 * B4), seg(8 * B4)
    for p in (BX, PN, CO, TB, RE, AR): u_ = p.y[:, a:b].copy(); p.y[:, b:b + u_.shape[1]] = u_   # segunda passada identica
    L = 8 * B4 + 1.6; y = mistura([(CO.y, -24, .3, SALAO), (BX.y, -25, .1, QUARTO), (TB.y, -29, .3, SALAO), (f2(pb, PN.y, 6000), -33, .3, SALAO), (RE.y, -33, .15, SALAO), (AR.y, -33, .3, SALAO)])
    y = acaba(y)[:, :seg(L + .3)]; wav(y, SAIDA + 'm-suspense.wav'); return grava('suspense', y[:, :seg(L)], 80, -23, volta=(4 * B4 + 1.6, L), sr=32000, entra=.15)
if __name__ == '__main__':
    for n in sys.argv[1:] or ('menu', 'casa', 'suspense'): globals()[n]()
