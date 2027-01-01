"""Dobras do tecido da manga (primeira pessoa). Uma so funcao para a malha (armas_maos.py) e para a pintura (armas_maos_tex.py): a dobra pintada cai em cima da dobra modelada.  Dono: mz-arte-armas"""
import numpy as np
P2 = 2 * np.pi
def _n(s, u, f=0.): return .5 * np.sin(P2 * (u + .031 * s) + 1. + f) + .36 * np.sin(P2 * (2 * u - .023 * s) + 2.2 + f * 2) + .22 * np.sin(P2 * (3 * u + .055 * s) + .4 + f * 3) + .14 * np.sin(P2 * (.083 * s) + f)
gomo = lambda x, p=.8: np.abs(np.sin(x)) ** p # crista redonda e vale vivo, como pano
def dobras(ps, an, LA):
    """ps = metros a partir do pulso; an = angulo em volta; LA = comprimento do antebraco. Devolve altura em mm (0 = pano esticado)"""
    s = np.asarray(ps) * 100; u = np.asarray(an) / P2; L = LA * 100; a, b, c = _n(s, u), _n(s, u, 1.7), _n(s, u, 3.9)
    pulso = np.exp(-((s - 6.) / 3.) ** 2); cot = np.exp(-((s - L) / 6.5) ** 2); meio = .55 + .45 * np.sin(P2 * (s / 17 + .3 * u) + .6)
    hp = gomo(s * 1.12 + a * 1.5 + .7 * np.sin(P2 * u)) # pano que sobra e amontoa em cima do punho
    hm = gomo(s * .30 + np.pi * 2 * u + a * 1.0) * .6 + gomo(s * .44 - np.pi * u + b * 1.3) * .55 # torcao ao longo do antebraco
    hc = np.minimum(gomo(s * .62 + np.pi * 2 * u + a * .8), gomo(s * .62 - np.pi * 2 * u + b * .8)) # losangos na dobra do cotovelo
    h = 5.2 * pulso * (hp - .55) + 3.6 * meio * (1 - .7 * pulso) * (1 - .6 * cot) * (hm - .72) + 7.5 * cot * (hc - .42)
    return h * np.clip((s - 3.4) / 1.6, 0, 1)
def vincos(ps, an, LA):
    """vincos pequenos (so na pintura), em mm"""
    s = np.asarray(ps) * 100; u = np.asarray(an) / P2; L = LA * 100; a, c = _n(s, u, .9), _n(s, u, 2.9); m = np.clip(.5 + .7 * _n(s * 1.3, u, 5.1), 0, 1); e = .45 + .9 * np.exp(-((s - 6.) / 3.6) ** 2) + 1. * np.exp(-((s - L) / 7.) ** 2)
    return (gomo(s * 1.5 + np.pi * 3 * u + a * 2.2, .55) * m + gomo(s * 2.1 - np.pi * 2 * u + c * 2.4, .55) * (1 - m) - .8) * 1.0 * e * np.clip((s - 3.4) / 1.6, 0, 1)
