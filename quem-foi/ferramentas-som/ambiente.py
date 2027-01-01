"""Chuva na janela + vento, volta de 26 s, e os estalos da casa (soltos, sorteados pelo som.js)"""
from efeitos import *; from volta import *
def chuva(L=26., X=2.):
    d = L + X; J = le_todos(arq('rain_on_window_loop.wav')); J = J[:, seg(.1):-seg(.1)]; A = le_todos(arq('amb_rain_loop_1.wav'))[:, seg(50):seg(50 + d)]; V = le_todos(arq('storm_arwen_2022.flac'))[:, seg(47):seg(47 + d)]
    # janela: a gravacao tem 10 s; pedacos sorteados, cruzados, para nao se ouvir a repeticao
    y = np.zeros((2, seg(d) + seg(6))); t = 0; c = 1.4; D = J.shape[1] / SR
    while t < d: k = u(4.2, 6.5); a = u(0, D - k); p = J[:, seg(a):seg(a + k)].copy(); r = np.linspace(0, np.pi / 2, seg(c)); p[:, :seg(c)] *= np.sin(r); p[:, -seg(c):] *= np.cos(r); p = p[::-1] if R.random() < .5 else p; y[:, seg(t):seg(t) + p.shape[1]] += p; t += k - c
    y = y[:, seg(3):seg(3 + d)] if y.shape[1] >= seg(3 + d) else y[:, :seg(d)]
    jan = f2(pb, f2(pa, y, 260), 6500); lon = f2(pb, f2(pa, A, 180), 3200); ven = f2(pf, V, 170, 900)
    e = envolve(ven.mean(0), .6); e = (e / e.mean()) ** 1.3; tt = np.arange(ven.shape[1]) / SR; uivo = f2(pf, V, 380, 620) * e    # rajada assobia um pouco na fresta
    nv = lambda x, L: x * amp(L - lui(x)); return fecha(junta((nv(jan, -27), 0, 1), (nv(lon, -29), 0, 1), (nv(ven * e ** .5, -30), 0, 1), (nv(uivo, -33), 0, 1)), L, X)
def estalo():
    r = []
    for n, a, b, k, c in (('floor_creak1.wav', 0, 1.1, .9, .3), ('floor_creak2.wav', .45, 1.9, .85, -.4), ('floor_creak3.wav', 1.1, 2.5, .8, .5), ('floor-creak-01.wav', 0, .62, .72, -.6), ('wood_squeak_02.ogg', 0, .39, .7, 0)):
        x = pa(g(n), 150)[seg(a):seg(b)]; x = tom(borda(x[inicio(x, -16, .004):], .003, .1), k); x = N(pb(x, 3800), -22); r.append(sala(teto(est(x, c), -3), .45, SALAO))
    return r
if __name__ == '__main__':
    for i, x in enumerate(estalo()): wav(cauda(teto(x, -1.2), -44), f'{SAIDA}estalo.{i}.wav')
    grava('ambiente', chuva(), 48, -38, sr=24000)
