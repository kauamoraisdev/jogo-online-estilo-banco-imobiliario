"""Eco dos lugares do Terminal Bruma: resposta de sala calculada pelo tamanho de cada zona (fontes-imagem) e, no patio, tirada do eco real de um tiro gravado ao ar livre.
salas() -> {nome: (esq, dir)} a 48 kHz, energia 1 (0 dB). Medidas do mapa: galeria 34x5,5x3,6 m, oficina 30x19x9,2, sala 10,8x4,4x3, conteiner 6,06x2,44x2,6."""
from som_base import *
G = '/home/user/_material/sidekick/gun/'; C = 343.
def caixa(dim, fonte, mic, ref, dur, sem, borra=.03, ordem_max=60):
    """fontes-imagem em 3 faixas. ref = [(grave, medio, agudo)] refletido por paredes, piso e teto"""
    r = np.random.default_rng(sem); L = np.array(dim, float); R = C * dur; n = np.minimum(np.ceil(R / (2 * L)).astype(int), ordem_max); out = np.zeros((3, seg(dur) + 64))
    ax = [np.arange(-k, k + 1) for k in n]; I, J, K = np.meshgrid(*ax, indexing='ij'); base = np.stack([I.ravel(), J.ravel(), K.ravel()], 1)
    for p in range(8):
        q = np.array([p & 1, p >> 1 & 1, p >> 2 & 1]); pos = (1 - 2 * q) * np.array(fonte) + 2 * base * L; ord3 = np.abs(2 * base - q); o = ord3.sum(1)
        pos = pos * (1 + (r.standard_normal(pos.shape) * borra) * np.minimum(1, o / 4)[:, None]); d = np.linalg.norm(pos - np.array(mic), axis=1); m = (d < R) & (o > 0); d = d[m]; o3 = ord3[m]; i = np.round(d / C * SR).astype(int); s = np.where(r.random(len(d)) < .5 * np.minimum(1, o[m] / 6), -1, 1)
        for b in range(3): g = ref[0][b] ** (o3[:, 0] + o3[:, 1]) * ref[1][b] ** o3[:, 2] / np.maximum(d, .5) * np.exp(-d * [.0004, .0015, .009][b]); np.add.at(out[b], i, g * s)
    return pb(out[0], 350, 2) + pf(out[1], 350, 2600, 1) + pa(out[2], 2600, 2)
def modos(dur, f0, f1, n, t60, sem):
    """chapa de aco vibrando: muitas ressonancias curtas"""
    r = np.random.default_rng(sem); t = np.arange(seg(dur)) / SR; y = np.zeros(len(t))
    for f in np.exp(r.uniform(np.log(f0), np.log(f1), n)): y += r.normal() * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * 10 ** (-3 * t / (t60 * r.uniform(.6, 1.4) * (300 / f) ** .3))
    return y / np.sqrt(n)
def eco_real(arq, ini, dur, canal):
    """o tiro gravado de longe e a propria resposta do lugar: pega so o eco"""
    x = le_todos(G + arq)[canal]; x = x[inicio(x):]; y = pa(corta(x, ini, ini + dur), 140, 2); e = envolve(y, .04); alvo = 10 ** (-3 * np.arange(len(y)) / SR / 1.9); y = y / (e + e.max() * 1e-3) * alvo; return borda(y, .02, .4)
def norma(x): return x / np.sqrt(np.sum(x * x))
def salas():
    S = {}
    # galeria: concreto liso e teto de grade metalica: breve e metalica
    r = [(.86, .82, .7), (.8, .8, .66)]; f, m = (6, 2.9, 1.5), (9.5, 2.5, 1.65); a = [caixa((34, 5.5, 3.6), f, (m[0], m[1] + dy, m[2]), r, .85, 11) for dy in (-.3, .3)]
    S['galeria'] = [borda(borda_met(x, 21 + k), 0, .15) for k, x in enumerate(a)]
    r = [(.9, .88, .74), (.9, .85, .7)]; a = [caixa((30, 19, 9.2), (11, 8, 1.5), (16, 11 + dy, 1.65), r, 2.1, 12) for dy in (-.35, .35)]; S['oficina'] = [borda(x, 0, .5) for x in a]
    r = [(.8, .72, .55), (.8, .7, .5)]; a = [caixa((10.8, 4.4, 3), (3, 2, 1.4), (6, 2.4 + dy, 1.65), r, .6, 13) for dy in (-.3, .3)]; S['sala'] = [borda(x, 0, .15) for x in a]
    r = [(.8, .84, .74), (.8, .8, .68)]; a = [caixa((6.06, 2.44, 2.6), (2.1, 1.3, 1.4), (3.6, 1.15 + dy, 1.65), r, .5, 14, .015) for dy in (-.2, .2)]; S['conteiner'] = [borda(met(x, 31 + k, .5, 95, 2600, 90, .38, .3), 0, .12) for k, x in enumerate(a)]
    # patio: fachadas de conteiner a 8-28 m (chapa ondulada devolve um "zing" curto) + eco aberto real
    P = []
    for k, (canal, desl) in enumerate(((0, 0), (1, .0006))):
        y = np.zeros(seg(1.9)); q = np.random.default_rng(41)
        for d, g in ((7.5, .5), (11, .85), (15.5, .7), (19, .62), (24, .5), (31, .42), (40, .3), (52, .22)):
            t = 2 * d / C + desl * (1 if k else 0) * d / 10 + q.uniform(0, .004); im = np.zeros(seg(.02)); u = 0.
            for j in range(12): im[min(len(im) - 1, seg(u))] += .8 ** j * (1 if j % 2 == 0 else -.6); u += .00105 - .00004 * j
            y = poe(y, pb(im, 5200 - d * 60, 1), t, g * 3.2 / (1 + d / 12))[:len(y)]
        e = eco_real(['rifle/springfield-1917-3006-mid-shot2.flac', 'rifle/tikka-mid-shot1.flac'][k], .1, 1.7, 0); P.append(borda(poe(norma(y) * .75, norma(e) * .66, .06)[:seg(1.9)], 0, .5))
    S['patio'] = P
    for n, (a, b) in S.items(): k = np.sqrt((np.sum(a * a) + np.sum(b * b)) / 2); S[n] = (a / k, b / k)
    return S
def met(x, sem, dur, f0, f1, n, t60, q): m = modos(dur, f0, f1, n, t60, sem); y = x * 1.; k = min(len(y), len(m)); y[:k] += m[:k] * q * np.sqrt(np.sum(x * x) / np.sum(m * m)); return y
def borda_met(x, sem): return met(x * cai(len(x), 1.3), sem, .85, 380, 3400, 60, .42, .3)
def t60(x):
    """tempo para cair 60 dB (Schroeder, reta de -5 a -25 dB)"""
    e = np.cumsum((x * x)[::-1])[::-1]; e = 10 * np.log10(e / e[0] + 1e-12); a = np.argmax(e < -5); b = np.argmax(e < -25); return (b - a) / SR * 3
if __name__ == '__main__':
    import sys; S = salas(); L = []
    for n, (a, b) in S.items(): print(f'{n:10s} dur {len(a)/SR:.2f}s  T60 total {t60(a):.2f}  grave {t60(pb(a,300)):.2f}  agudo {t60(pa(a,3000)):.2f}  semelhanca E/D {np.corrcoef(a[:len(b)],b[:len(a)])[0,1]:.2f}'); L.append((n, a))
    imagem(L, sys.argv[1], dur=2, alt=160)
