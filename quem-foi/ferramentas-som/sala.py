"""Salas do casarao (reverberacao por convolucao, resposta calculada aqui) e ajudas de mistura em estereo."""
from base import *
def _ir(rt, pre, cedo, brilho, semente, dur):
    """rt = {Hz: segundos para cair 60 dB}; cedo = [(ms, ganho)] primeiras batidas nas paredes"""
    r = np.random.default_rng(semente); n = seg(dur); f = sorted(rt); y = np.zeros((2, n)); t = np.arange(n) / SR
    for i, q in enumerate(f):
        a = np.sqrt(f[i - 1] * q) if i else 40; b = np.sqrt(q * f[i + 1]) if i < len(f) - 1 else 15000
        for c in (0, 1): y[c] += pf(r.standard_normal(n), a, b, 2) * 10 ** (-3 * t / rt[q]) * (1 if q < 2000 else brilho)
    dens = np.minimum(1, t / .018) ** 1.5; y *= dens; y /= np.sqrt((y ** 2).sum(1, keepdims=True)); z = np.zeros((2, n + seg(pre)))
    z[:, seg(pre):] = y * .8
    for ms, g in cedo:
        for c in (0, 1): k = seg(ms / 1000 * (1 + (.07 if c else -.05) * r.random())); z[c, k:k + 40] += pb(np.r_[1., np.zeros(39)], 5200) * g * (.8 + .4 * r.random())
    z = pa(z, 130); return z / np.sqrt((z ** 2).sum(1)).mean()
QUARTO = _ir({250: .42, 1000: .38, 4000: .26, 9000: .17}, .002, [(5, .30), (9, .26), (13, .2), (19, .16), (26, .11)], .8, 3, .55)
SALAO = _ir({250: 1.15, 1000: 1.2, 3500: .85, 9000: .45}, .012, [(11, .22), (17, .2), (23, .17), (31, .13), (43, .1)], .7, 5, 1.7)
PEDRA = _ir({200: 1.9, 900: 1.9, 3000: 1.3, 8000: .6}, .018, [(15, .3), (24, .26), (37, .2), (52, .16)], .75, 9, 2.4)
def est(x, pan=0.):
    """mono -> estereo com potencia igual; pan de -1 a 1"""
    if x.ndim > 1: return x
    a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)
def sala(x, g, ir=QUARTO):
    """soma a sala a g (0,1 = seco; 0,5 = bem molhado). Devolve estereo"""
    x = est(x); m = x.mean(0); n = x.shape[1] + ir.shape[1] - 1; y = np.zeros((2, n)); y[:, :x.shape[1]] = x
    for c in (0, 1): y[c] += sg.fftconvolve(.7 * m + .3 * x[c], ir[c])[:n] * g
    return y
def junta(*p):
    """p = (som, instante, ganho[, pan]) -> soma em estereo"""
    p = [(est(q[0], q[3] if len(q) > 3 else 0), q[1], q[2]) for q in p]; n = max(seg(t) + x.shape[1] for x, t, g in p); y = np.zeros((2, n))
    for x, t, g in p: i = seg(t); y[:, i:i + x.shape[1]] += x * g
    return y
def f2(f, x, *a): return np.stack([f(v, *a) for v in x]) if x.ndim > 1 else f(x, *a)
def grave(x, f=150, g=.5):
    """poe harmonicos da parte grave nos medios, para o alto-falante do celular dar corpo"""
    def u(v): b = pb(v, f); p = np.max(np.abs(b)) + 1e-9; h = pf(np.tanh(b / p * 3.2) + .5 * np.abs(b / p), f * 1.3, f * 6); return v + h * p * g
    return f2(u, x)
def borda2(x, a=.001, b=.02): return np.stack([borda(v, a, b) for v in x]) if x.ndim > 1 else borda(x, a, b)
def cauda(x, piso=-62, b=.06):
    """corta quando a cauda some e fecha em silencio"""
    m = np.abs(x).max(0) if x.ndim > 1 else np.abs(x); e = envolve(m, .02); k = np.nonzero(e > e.max() * amp(piso))[0][-1] + 1; return borda2(x[..., :k], .0008, min(b, k / SR / 3))
def teto(x, t=-1.5, jan=.004):
    """limitador com antecipacao: segura os picos sem distorcer"""
    l = amp(t); m = np.abs(x).max(0) if x.ndim > 1 else np.abs(x); g = np.minimum(1, l / np.maximum(maximum_filter1d(m, 2 * seg(jan) + 1), 1e-9)); w = np.hanning(2 * seg(jan) + 1); g = sg.fftconvolve(np.pad(g, seg(jan), mode='edge'), w / w.sum(), 'valid'); return x * np.minimum(g, 1)
def lu(x): return lufs(x) if x.ndim < 2 else -.691 + 10 * np.log10(sum(10 ** ((lufs(v) + .691) / 10) for v in x))
def lui(x):
    """volume integrado de estereo (soma dos canais, como manda a BS.1770)"""
    return lufs_int(x) if x.ndim < 2 else 10 * np.log10(sum(10 ** (lufs_int(v) / 10) for v in x))
def nivel(x, L): return x * amp(L - lu(x))
