"""Micro relevos repetidos das armas e das luvas (sem Blender, so numpy). Gera camadas PNG em $TMP/det e junta em dados/armas/detalhe.ktx2.
Camada 0: R manchas grandes, G riscos, B dedos/oleo. Demais: RG normal, B variacao de cor/aspereza (0,5 = neutro).
1 jateado/anodizado  2 polimero granulado  3 borracha com losangos  4 aco escovado  5 usinado fino  6 fibra de carbono  7 ripstop da manga  8 couro sintetico da palma  9 malha da luva"""
import numpy as np, sys, os, subprocess
from PIL import Image, ImageDraw
from scipy import ndimage as nd
N = 256; rs = np.random.RandomState(7); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def ruido(f0, f1, p=1.): # ruido que fecha nas bordas, entre as frequencias f0 e f1
    F = np.fft.fft2(rs.randn(N, N)); k = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)); m = np.where((k >= f0) & (k <= f1), 1 / np.maximum(k, 1) ** p, 0); r = np.real(np.fft.ifft2(F * m)); r -= r.mean(); return r / r.std()
def bl(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def n01(a, lo=1, hi=99): l, h = np.percentile(a, [lo, hi]); return np.clip((a - l) / (h - l), 0, 1)
def salva(i, h, forca, b):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * forca; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * forca; l = np.sqrt(dx * dx + dy * dy + 1); im = np.stack([-dx / l * .5 + .5, dy / l * .5 + .5, np.clip(b, 0, 1)], -1); Image.fromarray((im * 255 + .5).astype(np.uint8)).save(f'{OUT}/{i:02d}.png')
def riscos(n, cmin, cmax, S=4):
    im = Image.new('L', (N * S, N * S)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rs.rand(2) * N * S; a = rs.rand() * 6.28 if rs.rand() < .4 else rs.normal(.4, .25); c = (cmin + (cmax - cmin) * rs.rand() ** 3) * S; v = int(60 + 195 * rs.rand() ** 1.5); k = rs.normal(0, .12); pts = [(x + np.cos(a + k * t) * c * t, y + np.sin(a + k * t) * c * t) for t in np.linspace(0, 1, 6)]
        for ox in (-N * S, 0, N * S):
            for oy in (-N * S, 0, N * S): d.line([(px + ox, py + oy) for px, py in pts], fill=v, width=int(1 + rs.rand() * S * .8))
    return np.asarray(im.resize((N, N), Image.LANCZOS)) / 255.
# 0
man = n01(ruido(1, 14, 1.4)); ris = np.clip(riscos(130, 6, 90) * 1.1 + .18 * n01(ruido(20, 100, .5)), 0, 1); ded = np.zeros((N, N)); Y, X = np.mgrid[0:N, 0:N]
for _ in range(9): # digitais
    cx, cy, a = *(rs.rand(2) * N), rs.rand() * 3.14; dx = (X - cx + N / 2) % N - N / 2; dy = (Y - cy + N / 2) % N - N / 2; u = (dx * np.cos(a) + dy * np.sin(a)) / 15; v = (-dx * np.sin(a) + dy * np.cos(a)) / 22; r = np.hypot(u, v); ded = np.maximum(ded, np.clip(1.2 - r, 0, 1) * (.45 + .4 * np.sin(np.hypot(u * 15, v * 15 + 6) * 1.9)))
ded = np.clip(.5 + .5 * n01(ruido(2, 20, 1.2)) - .5 * ded - .15, 0, 1); Image.fromarray((np.stack([man, ris, ded], -1) * 255).astype(np.uint8)).save(f'{OUT}/00.png')
# 1 jateado
h = bl(ruido(24, 90, .3), .6); salva(1, h, .16, n01(h) * .5 + .25)
# 2 polimero granulado: celulas de altura diferente
def celulas(q, jit=.42):
    p = []; s = N / q
    for i in range(q):
        for j in range(q): p.append(((i + .5 + rs.uniform(-jit, jit)) * s, (j + .5 + rs.uniform(-jit, jit)) * s))
    p = np.array(p); P = np.concatenate([p + [a, b] for a in (-N, 0, N) for b in (-N, 0, N)]); from scipy.spatial import cKDTree
    d, i = cKDTree(P).query(np.stack([X.ravel(), Y.ravel()], -1), 2); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % len(p)).reshape(N, N)
d1, d2, ii = celulas(24); alt = rs.rand(24 * 24)[ii]; g = np.clip((d2 - d1) / 4.2, 0, 1); h = bl(np.sqrt(g) * (.55 + .45 * alt), .9) + .04 * ruido(40, 120, 0); salva(2, h, .9, .32 + .42 * n01(h))
# 3 losangos de borracha
q = 14; u = (X + Y) * q / N; v = (X - Y) * q / N; a = np.minimum(np.abs((u % 2) - 1), np.abs((v % 2) - 1)); h = np.clip(1 - a * 1.0, 0, 1); h = bl(np.clip(np.minimum(np.abs((u % 2) - 1), np.abs((v % 2) - 1)) * 2.2, 0, .8), 1.); h += .02 * ruido(30, 120, 0); salva(3, h, 2.2, .3 + .4 * n01(h))
# 4 escovado: riscos ao longo de u
f = rs.randn(N, N); F = np.fft.fft2(f); kx, ky = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); h = np.real(np.fft.ifft2(F * np.exp(-(kx / 2.2) ** 2) * (np.abs(ky) > 5))); h /= h.std(); h = h * (.75 + .25 * n01(ruido(1, 6, 1))); salva(4, h, .13, n01(h, 2, 98) * .7 + .15)
# 5 usinado: linhas finas regulares com ondulacao
h = np.sin(Y / N * 2 * np.pi * 40 + .4 * ruido(1, 4, 1)) * .5 + .3 * ruido(30, 100, .2); salva(5, h, .12, .5 + .16 * h / np.abs(h).max() + .1 * n01(ruido(2, 10, 1)))
# 6 carbono sarja 2x2
q = 8; c = N / q; ix = (X // c).astype(int); iy = (Y // c).astype(int); hor = ((ix + iy) % 4) < 2; fx = (X % c) / c; fy = (Y % c) / c; run = ((ix + iy) % 2); 
hh = np.where(hor, np.sin(np.pi * fy) ** .6, np.sin(np.pi * fx) ** .6); fio = np.where(hor, np.sin(Y / N * 2 * np.pi * 88), np.sin(X / N * 2 * np.pi * 88)); h = hh + .05 * fio; b = np.where(hor, .66, .3) * (.72 + .28 * hh) + .05 * fio + .02 * ruido(20, 100, 0); salva(6, bl(h, .5), 1.1, b)
# 7 ripstop: tafeta fina + fio grosso em grade
t = np.sin(X / N * 2 * np.pi * 32) * np.sin(Y / N * 2 * np.pi * 32); w = np.where((((X // 4) + (Y // 4)) % 2) == 0, np.sin((Y % 4 + .5) / 4 * np.pi), np.sin((X % 4 + .5) / 4 * np.pi)); g = np.maximum(np.exp(-(((X % 64) - 32) / 2.6) ** 2), np.exp(-(((Y % 64) - 32) / 2.6) ** 2)); h = bl(w * .8 + g * 1.5 + .12 * ruido(3, 40, .6), .7); salva(7, h, .85, .36 + .26 * n01(w) + .1 * g + .05 * ruido(2, 20, 1))
# 8 couro sintetico
d1, d2, ii = celulas(20, .48); g = np.clip((d2 - d1) / 3., 0, 1); e1, e2, _ = celulas(46, .48); g2 = np.clip((e2 - e1) / 2., 0, 1); h = bl(g ** .6 + .35 * g2 ** .6 + .25 * ruido(1, 8, 1), .8); salva(8, h, .8, .34 + .3 * n01(g))
# 9 malha tricotada
q = 26; px = X / N * q; py = Y / N * q * 1.0; s = np.abs((px % 1) - .5) * 2; fase = (py + s * .55) % 1; h = np.sin(np.pi * fase) ** .7 * (1 - .75 * np.exp(-((1 - s) / .16) ** 2)); h = bl(h, .7) + .03 * ruido(30, 120, 0); salva(9, h, 1.4, .3 + .36 * n01(h))
T = '/home/user/_material/ferr/KTX-Software-4.3.2-Linux-x86_64/'; dst = sys.argv[2]; pn = [f'{OUT}/{i:02d}.png' for i in range(10)]
subprocess.run([T + 'bin/toktx', '--t2', '--genmipmap', '--layers', '10', '--assign_oetf', 'linear', '--assign_primaries', 'none', '--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', '1.5', '--zcmp', '18', dst] + pn, check=True, env={**os.environ, 'LD_LIBRARY_PATH': T + 'lib'}); print(dst, os.path.getsize(dst) // 1000, 'KB')
s = Image.new('RGB', (N * 5, N * 2)); [s.paste(Image.open(p), ((i % 5) * N, (i // 5) * N)) for i, p in enumerate(pn)]; s.save(f'{OUT}/folha.png')
