"""Confere a musica gravada: espectrograma com linhas de nota (do = linha clara) e energia por faixa. python3 partitura.py arquivo saida.png ini dur"""
import sys
from base import *
from PIL import Image, ImageDraw
def espectro(x, arq, ini=0., dur=12., W=1500, lo=36, hi=96, pxn=12, bpm=None):
    y = x[seg(ini):seg(ini + dur)]; N = 8192; passo = max(1, len(y) // W); y = np.pad(y, N // 2); k = (len(y) - N) // passo; fr = np.lib.stride_tricks.sliding_window_view(y, N)[::passo][:k] * np.hanning(N); S = db(np.fft.rfft(fr, N * 2, axis=1) / N * 4)
    f = 440 * 2 ** ((np.linspace(hi, lo, (hi - lo) * pxn) - 69) / 12); i = f / SR * N * 2; a = S[:, i.astype(int)].T; a = np.clip((a + 78) / 60, 0, 1); im = Image.fromarray((np.stack([a ** .8, a ** 1.6, .25 + .5 * a], -1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for m in range(lo, hi):
        Y = (hi - m) * pxn - pxn * 0
        if m % 12 == 0: d.line([0, Y, W, Y], fill='#4f6f6f'); d.text((2, Y - 11), 'C%d' % (m // 12 - 1), fill='#ffe9a8')
    if bpm:
        t = -(ini % (60 / bpm)) ; n = int(ini / (60 / bpm))
        while t < dur: d.line([t / dur * k, 0, t / dur * k, 14 if n % 4 else 40], fill='#ffffff'); t += 60 / bpm; n += 1
    im.save(arq)
if __name__ == '__main__':
    x = le(sys.argv[1]); espectro(x, sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), bpm=float(sys.argv[5]) if len(sys.argv) > 5 else None)
    N = 1 << 16; P = np.mean([np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))) ** 2 for i in range(0, len(x) - N, N // 2)], 0); f = np.fft.rfftfreq(N, 1 / SR); t = P.sum()
    print(' '.join(f'{a}-{b}: {10 * np.log10(P[(f >= a) & (f < b)].sum() / t):.0f}' for a, b in ((20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000))))
