"""O porto ao amanhecer: lacos por zona (estereo) e sons avulsos de pontos do mapa."""
from som_banco import *
from som_salas import modos, salas, norma
def laco(x, f=1.5, coer=False):
    """fecha o laco: o fim cruza com o comeco (potencia igual). x (n,) ou (2, n); devolve n - f segundos"""
    y = np.atleast_2d(x); k = seg(f); w = np.linspace(0, 1, k); w, u = (w, 1 - w) if coer else (np.sqrt(w), np.sqrt(1 - w)); m = y.shape[1] - k; z = y[:, :m].copy(); z[:, :k] = y[:, :k] * w + y[:, m:m + k] * u; return z if x.ndim > 1 else z[0]
def lento(n, f, sem): r = np.random.default_rng(sem); x = np.interp(np.arange(n), np.linspace(0, n, max(4, int(n / SR * f) + 3)), r.standard_normal(max(4, int(n / SR * f) + 3))); return x
def lugar():
    p = 'lugar'; TAXA[p] = (32000, 64, 2); A = dict(c='amb', k=2, e=0, v=0, laco=True); D = 14.; n = seg(D + 1.5); r = np.random.default_rng(5)
    # mar encostado no cais: ondas gravadas + arrebentacao funda e devagar
    on = [F('eq:beach*/wave_0%d*' % i) for i in (1, 2, 3, 4)]; on = [pf(x, 90, 5000, 1) for x in on]
    def mar(s):
        q = np.random.default_rng(60 + s); y = np.zeros(n + seg(5)); t = q.uniform(0, 1.5)
        while t < D + 1: x = on[q.integers(4)]; x = tom(x, q.uniform(.62, .85)); x = x * np.interp(np.arange(len(x)) / len(x), [0, .3, .6, 1], [0, 1, .7, 0]) ** 1.3; y = poe(y, nivel(x, -24, .4), t, q.uniform(.45, 1)); t += q.uniform(1.6, 3.2)
        b = pb(q.standard_normal(n), 520, 2) * (1 + .55 * lento(n, .22, 70 + s)); g = pf(q.standard_normal(n), 60, 190, 1) * (1 + .5 * lento(n, .3, 80 + s)); return y[:n] + nivel(b, -29, .4) + nivel(g, -30, .4)
    som('amb-mar', p, [laco(np.stack([mar(0), mar(1)]))], -38, **A)
    v = F('oga:s-3/windy*/**/*'); lk = []
    for s in (20, 71): x = pf(v[seg(s): seg(s) + n], 130, 2600, 1); e = envolve(x, .8); lk.append(x * (e / e.mean() + .25) ** -.6)
    est = lambda s: sum(sg.lfilter(*sg.iirpeak(f, 26, fs=SR), np.random.default_rng(s + k).standard_normal(n)) * np.maximum(0, .5 + lento(n, .5, s + 9 * k)) * g for k, (f, g) in enumerate(((212, 1), (318, .7), (467, .45), (701, .25))))  # vento assobiando em cabo e estrutura
    som('amb-vento', p, [laco(np.stack([nivel(lk[0], -24, 1) + nivel(est(3), -37, 1), nivel(lk[1], -24, 1) + nivel(est(4), -37, 1)]))], -41, **A)
    ex = F('oga:s-9/airvent-loop/*'); ex = np.tile(ex, 3); of = []
    for s in (0, 1): x = pf(np.roll(ex, seg(2.3 * s))[:n], 70, 2400, 1); of.append(nivel(x, -26, 1) + nivel(pf(np.random.default_rng(90 + s).standard_normal(n), 110, 700, 1) * (1 + .3 * lento(n, .25, 95 + s)), -31, 1))
    som('amb-oficina', p, [laco(np.stack(of))], -40, **A)
    ba = F('oga:s-8/fridge*/**/*.*'); ba = np.tile(ba, 3); ga = []
    for s in (0, 1): x = pf(np.roll(ba, seg(3.1 * s))[:n], 90, 1800, 1); ga.append(nivel(x, -27, 1) + nivel(sg.lfilter(*sg.iirpeak(147 + 11 * s, 9, fs=SR), np.random.default_rng(99 + s).standard_normal(n)) * (1 + .4 * lento(n, .3, 97 + s)), -30, 1) + nivel(pb(lk[s], 700, 2), -33, 1))
    som('amb-galeria', p, [laco(np.stack(ga))], -41, **A)
    p = 'pontos'; TAXA[p] = (32000, 56, 1); A = dict(c='amb', k=2, e=.1, v=.01)
    # gerador a diesel: gravacao grave + harmonicos para existir em celular
    g = F('oga:s-4/generator*/**/*'); g = np.tile(g, 2)[:seg(6.5)]; g = nivel(pf(g, 38, 900, 1), -20, 1) + nivel(pf(satura(g / np.abs(g).max(), 5), 160, 1500, 1), -24, 1) + nivel(pf(np.random.default_rng(1).standard_normal(len(g)), 500, 2600, 1) * (1 + .6 * np.sin(2 * np.pi * 23.5 * np.arange(len(g)) / SR)), -34, 1); som('p-gerador', p, [laco(g, 1.)], -34, d=26, n=2.5, laco=True, **A)
    t = np.arange(seg(5)) / SR; am = 1 + .12 * lento(len(t), 2, 7); z = sum(np.sin(2 * np.pi * 120 * h * t + h) * a for h, a in ((1, 1), (2, .8), (3, .5), (4, .5), (6, .3), (8, .22), (10, .15), (16, .07))) * am; z += .5 * pf(np.random.default_rng(2).standard_normal(len(t)), 2400, 7000, 1) * (np.abs(np.sin(2 * np.pi * 60 * t)) ** 6); som('p-lampada', p, [laco(z, 1., True)], -40, d=7, n=.8, laco=True, **A)
    ve = np.tile(F('lp:machine_11'), 2)[:seg(6.5)]; pas = 1 + .35 * np.sin(2 * np.pi * 6.5 * np.arange(len(ve)) / SR); som('p-ventilador', p, [laco(nivel(pf(ve, 90, 2200, 1), -24, 1) + nivel(pf(np.random.default_rng(3).standard_normal(len(ve)), 180, 1500, 1) * pas, -25, 1), 1.)], -37, d=17, n=2., laco=True, **A)
    # avulsos
    pi = lambda f, i: borda(np.sin(2 * np.pi * np.cumsum(np.interp(np.arange(seg(.09)) / SR, [0, .012, .09], [f * .72, f, f * 1.22])) / SR) * cai(seg(.09), .1, .001), .001, .03)
    som('goteira', p, [mistura([(pi(f, i), .004, 0), (chiado(1800, 7000, .015, .03), .003, -9), (pi(f * 1.7, i), .03, -11)], dur=.16) for i, f in enumerate((880, 1050, 760, 1240, 940))], -36, .004, d=11, n=.8, **A)
    dr = F('of:dragging metal'); R = [borda(pf(tom(dr[seg(a): seg(a + d)], .62), 110, 1700, 1), .25, .5) for a, d in ((.4, 1.3), (4., 1.4), (7.4, 1.2))]; ho = F('oga:s-3/creaky*/**/*'); R.append(borda(pf(tom(ho[seg(.9): seg(2.2)], .42), 120, 1500, 1), .2, .7)); som('range', p, R, -38, 0, d=48, n=6., **A)
    som('cabo', p, [borda(sum(np.sin(2 * np.pi * f * np.arange(seg(1.3)) / SR * (1 + .001 * k)) * cai(seg(1.3), t6) * a for k, (f, a, t6) in enumerate(((b, 1, 1.6), (b * 2.7, .6, 1.), (b * 5.1, .35, .6), (b * 8.3, .2, .35)))) + .5 * np.pad(chiado(1500, 7000, .02, .03), (0, seg(1.3) - seg(.03))), .001, .5) for b in (311, 277, 348)], -39, 0, d=46, n=6., **A)
    # gaivota: assovio com harmonicos e o "quebrado" no meio do grito; longe, abafada pelo ar e com o eco do porto
    def grito(f0, d, s):
        q = np.random.default_rng(s); k = seg(d); u = np.arange(k) / k; f = f0 * np.interp(u, [0, .12, .35, .7, 1], [.72, 1.12, 1.2, 1.02, .78]) * (1 + .012 * np.sin(2 * np.pi * 31 * u * d) + .008 * pb(q.standard_normal(k), 60, 1) * 12); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(ph * h + h) * a for h, a in ((1, .5), (2, 1), (3, .75), (4, .5), (5, .28), (6, .16))); y *= 1 + .35 * np.sin(ph * .5) * (u < .3); y += .25 * pf(q.standard_normal(k), 1800, 5200, 1); return y * np.interp(u, [0, .08, .5, .85, 1], [0, 1, .85, .5, 0])
    ir = salas()['patio'][0]
    def gaiv(s, ns):
        q = np.random.default_rng(s); y = np.zeros(seg(.1)); t = .02
        for j in range(ns): d = q.uniform(.2, .3) * (1.5 if j == 0 else 1); y = poe(y, grito(q.uniform(760, 860) * (1 - .02 * j), d, s * 10 + j), t, 1 - .1 * j); t += d + q.uniform(.07, .14)
        y = np.concatenate([y, silencio(.7)]); w = conv(y, ir)[:len(y)]; return borda(pb(nivel(y, -20, .2) + nivel(w, -21, .2), 3000, 1), .01, .4)
    som('gaivota', p, [gaiv(1, 3), gaiv(2, 5), gaiv(3, 2), gaiv(4, 4)], -40, 0, d=130, n=30., **A)
    b = np.arange(seg(3.6)) / SR; nv = sum(np.sin(2 * np.pi * 87.3 * h * b * (1 - .004 * np.exp(-b * 3))) * a for h, a in ((1, .8), (2, 1), (3, .8), (4, .6), (5, .35), (6, .2), (8, .08))) * np.interp(b, [0, .25, 2.4, 3.6], [0, 1, .9, 0]); nv = pb(nv, 900, 2); som('navio', p, [borda(nivel(nv, -20, .4) + nivel(conv(nv, ir)[:len(nv)], -21, .4), .05, .8)], -40, 0, d=400, n=120., **A)
def eco():
    TAXA['salas'] = (32000, 96, 2)
    for n, (a, b) in salas().items():
        x = np.stack([a, b]); e = np.sqrt((x ** 2).sum() / 2); k = .84 / np.abs(x).max(); SONS['sala-' + n] = dict(p='salas', x=[x * k], q=[0], g=float(1 / k / 1), c='mundo', k=0, e=None, d=0, n=1., v=0, laco=False, alvo=0); PAC.setdefault('salas', []).append('sala-' + n)
if __name__ == '__main__':
    import sys; O = sys.argv[1]; lugar()
    folha(PAC['lugar'] + PAC['pontos'], O + 'l1.png', dur=None, alt=120)
    for n in SONS: s = SONS[n]; print(f"{n:14s} g {s['g']:.4f} alvo {s['alvo']} n {len(s['x'])} dur {s['x'][0].shape[-1]/SR:.2f}")
