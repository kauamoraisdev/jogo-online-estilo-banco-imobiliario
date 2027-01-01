"""Texturas de fumaca, fogo, faisca e marcas de bala, 100% por conta (sem material de terceiros).
python3 ferramentas/efeitos_tex.py PASTA_TMP  -> particulas.png, marcas.png, marcas_n.png. Depois: ferramentas/comprime.mjs --imagem (ver fim do arquivo).
particulas (4x4 de 256): 0-3 fumaca, 4-5 poeira de impacto, 6-7 bola de fogo, 8-11 clarao de frente, 12 clarao de lado, 13 risco, 14 brilho, 15 = 4 cacos de 128 (pedra, lasca, vidro, anel de poeira).
   fumaca e poeira: RGB = luz vinda de cima, da direita e da frente; A = densidade. fogo e clarao: RGB = calor; A = cobertura.
marcas (4x4 de 256): 0-3 concreto, 4-5 metal, 6-7 madeira, 8-9 tijolo, 10-11 vidro, 12 terra, 13 tecido, 14 queimado, 15 respingo. marcas_n = relevo (RG)."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter as gf, zoom, map_coordinates
from PIL import Image
T = sys.argv[1]; C = 256; rs = np.random.default_rng(77)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fbm(dim, n, base, oit=5, ganho=.55):
    out = np.zeros((n,) * dim, 'f4'); amp = 1; tot = 0
    for o in range(oit):
        k = base * 2 ** o
        if k > n: break
        g = rs.standard_normal((k + 3,) * dim).astype('f4'); z = zoom(g, n / k, order=3 if dim == 2 else 2, mode='nearest')[(slice(0, n),) * dim]; out += z * amp; tot += amp * amp; amp *= ganho
    return out / np.sqrt(tot)
def bolha(borda=.34, forca=.62, base=3, k=13., n=128, achata=1.):
    """nuvem 3D com sombra propria, vista de frente"""
    q = (np.arange(n) + .5) / n * 2 - 1; Y, X, Z = np.meshgrid(-q, q, q, indexing='ij'); d = np.zeros((n, n, n), 'f4')
    for _ in range(9):
        c = rs.normal(0, .25, 3); r = rs.uniform(.34, .56); c *= min(1, (.80 - r) / (np.linalg.norm(c) + 1e-6)) if np.linalg.norm(c) + r > .80 else 1
        d = np.maximum(d, 1 - np.sqrt((X - c[0]) ** 2 + ((Y - c[1]) / achata) ** 2 + (Z - c[2]) ** 2) / r)
    f = fbm(3, n, base); den = sm(0, borda, d + f * forca * .24 - .06) * sm(1., .82, np.sqrt(X * X + Y * Y + Z * Z)); dz = 2 / n
    som = lambda e, inv: (lambda a: np.flip(np.cumsum(np.flip(a, e), e), e) if inv else np.cumsum(a, e))(den) * dz
    luz = [np.exp(-k * .55 * som(0, False)), np.exp(-k * .55 * som(1, True)), np.exp(-k * .4 * som(2, True))]   # de cima (Y cresce para cima = linha 0), da direita (+X), da frente (+Z)
    tv = np.exp(-k * som(2, True)); ab = tv * (1 - np.exp(-k * den * dz)); A = np.clip(ab.sum(2) * 1.02, 0, 1)
    R = [np.where(A > 1e-3, (ab * l).sum(2) / np.maximum(ab.sum(2), 1e-4), .5) for l in luz]
    im = np.stack([gf(r, .6) for r in R] + [A], -1); return np.clip(zoom(im, (C / n, C / n, 1), order=1), 0, 1)
P = np.zeros((4 * C, 4 * C, 4), 'f4'); put = lambda i, im: P.__setitem__((slice(i // 4 * C, i // 4 * C + C), slice(i % 4 * C, i % 4 * C + C)), im)
y, x = np.mgrid[0:C, 0:C].astype('f4'); x = (x + .5) / C * 2 - 1; y = 1 - (y + .5) / C * 2; r = np.hypot(x, y); th = np.arctan2(y, x)
for i in range(4): put(i, bolha())
for i in range(2):                                                                   # poeira: leque que sai de baixo
    im = bolha(borda=.5, forca=1.05, base=5, k=7); f = fbm(2, C, 6); im[..., 3] *= np.clip(.75 + .35 * f, 0, 1); put(4 + i, im)
for i in range(2):                                                                   # fogo: calor alto no meio dos rolos
    im = bolha(borda=.3, forca=.9, base=4, k=15); f = fbm(2, C, 5); h = np.clip(.16 + .95 * im[..., 2] ** 1.5 * (.75 + .3 * f) * sm(1.02, .25, r), 0, 1); put(6 + i, np.stack([h, h, h, im[..., 3]], -1))
def polar(n): return map_coordinates(n, [((th / np.pi + 1) * .5 * (n.shape[0] - 1)) % (n.shape[0] - 1), np.clip(r, 0, 1) * (n.shape[1] - 1)], order=1)
for i in range(4):                                                                   # clarao de frente: jatos irregulares do quebra-chamas
    n = [5, 6, 4, 3][i]; a0 = rs.uniform(0, 6.28); I = np.exp(-(r / .17) ** 2) * 1.3 + np.exp(-(r / .36) ** 1.6) * .42; no = fbm(2, C, 7)
    for j in range(n + 3):
        lar = j < n; a = a0 + j * 6.283 / n + rs.normal(0, .16) if lar else rs.uniform(0, 6.28); L = rs.uniform(.55, .92) if lar else rs.uniform(.3, .55); w = rs.uniform(.085, .14) if lar else .035
        u = x * np.cos(a) + y * np.sin(a); v = -x * np.sin(a) + y * np.cos(a); v = v + no * .035 * np.clip(u, 0, 1); lg = w * (1 - np.clip(u / L, 0, 1)) ** .7 * (.35 + 1.6 * np.clip(u / L, 0, 1)) + 1e-3; I += np.where(u > 0, np.exp(-(v / lg) ** 2) * sm(L, L * .2, u), 0) * (1. if lar else .5)
    I *= np.clip(.86 + .3 * no, .3, 1.5) * sm(.99, .8, r); I = np.clip(I, 0, 1); put(8 + i, np.stack([I, I, I, np.clip(I * 1.6, 0, 1)], -1))
u = (x + 1) / 2; no = fbm(2, C, 6); no2 = fbm(2, C, 12); lg = .06 + .34 * np.sin(np.pi * np.clip(u, 0, 1) ** .62) ** 1.2 * (1 - .35 * u); I = np.exp(-((y + no * .07 * u) / lg) ** 2) * (1 - sm(.55, .98, u + no2 * .06)) * sm(0, .04, u); I = np.clip(I * (1.15 - .5 * u + .28 * no2 * u) + .7 * np.exp(-((x + .82) ** 2 + y * y) / .02), 0, 1); put(12, np.stack([I, I, I, np.clip(I * 1.6, 0, 1)], -1))
I = np.exp(-(y / (.05 + .16 * u ** 2)) ** 2) * u ** 1.5 * sm(1., .93, u) * sm(1, .8, np.abs(y)); put(13, np.stack([I, I, I, I], -1))                                                             # risco: cabeca viva na direita
I = np.clip(np.exp(-(r / .30) ** 1.35) - np.exp(-(1 / .30) ** 1.35), 0, 1) * sm(1, .7, r); put(14, np.stack([I, I, I, I], -1))
def caco(tipo):                                                                      # 128 px
    c = 128; yy, xx = np.mgrid[0:c, 0:c].astype('f4'); xx = (xx + .5) / c * 2 - 1; yy = 1 - (yy + .5) / c * 2; rr = np.hypot(xx, yy)
    if tipo == 3: f = fbm(2, c, 5); a = np.exp(-((rr - .68 + f * .04) / .15) ** 2) * np.clip(.6 + .35 * f, 0, 1) * sm(1, .9, rr); return np.stack([np.full_like(a, .8), np.full_like(a, .6), np.full_like(a, .8), a], -1)
    m = np.ones_like(xx) * 9; k = {0: 7, 1: 4, 2: 4}[tipo]; aa = np.sort(rs.uniform(0, 6.283, k)) if tipo != 1 else np.array([.08, 1.6, 3.2, 4.75])
    if tipo == 0: aa = np.arange(k) / k * 6.283 + rs.uniform(-.3, .3, k)
    if tipo == 2: aa = np.array([.4, 2.2, 3.5, 5.2])
    for a in aa: e = {0: rs.uniform(.5, .74), 1: .78 if abs(np.cos(a)) > .7 else .2, 2: rs.uniform(.3, .6)}[tipo]; m = np.minimum(m, e - (xx * np.cos(a) + yy * np.sin(a)))
    a = sm(-.01, .05, m); f = fbm(2, c, 6); l = np.clip(.55 + .3 * yy - .2 * xx + .2 * f + .25 * sm(.12, 0, m), 0, 1); return np.stack([l, np.clip(l + .1, 0, 1), np.clip(l * .5 + .4, 0, 1), a * (.55 if tipo == 2 else 1)], -1)
q = np.zeros((C, C, 4), 'f4'); q[:128, :128] = caco(0); q[:128, 128:] = caco(1); q[128:, :128] = caco(2); q[128:, 128:] = caco(3); put(15, q)
Image.fromarray((np.clip(P, 0, 1) * 255 + .5).astype('u1')).save(T + '/particulas.png')
# ===== marcas ===== cor em sRGB, A cobertura, relevo
M = np.zeros((4 * C, 4 * C, 4), 'f4'); H = np.zeros((4 * C, 4 * C), 'f4')
def marca(i, cor, a, h): k = (slice(i // 4 * C, i // 4 * C + C), slice(i % 4 * C, i % 4 * C + C)); bo = sm(1, .93, np.maximum(np.abs(x), np.abs(y))); M[k] = np.dstack([np.clip(cor, 0, 1), np.clip(a, 0, 1) * bo]); H[k] = h * bo
cz = lambda v, t=(1, 1, 1): np.dstack([v * t[0], v * t[1], v * t[2]])
def furo(rf, irr, n): a = th + rs.uniform(0, 6.28); e = rf * (1 + irr * polar(np.tile(fbm(2, 64, n), (1, 1)))); return e
for i in range(4):                                                                   # concreto: cratera lascada, miolo claro, furo escuro, po em volta
    f, g, d2 = fbm(2, C, 9), fbm(2, C, 26), fbm(2, C, 4); e = .40 * (1 + .30 * d2 + .20 * f + .08 * g) * rs.uniform(.85, 1.1); b = .115 * (1 + .3 * f); cr = sm(e, e - .035, r); bu = sm(b, b * .55, r); prof = np.clip(1 - r / np.maximum(e, .05), 0, 1) ** .7
    v = .80 + .13 * g + .08 * f - .42 * prof - .16 * np.clip(-y * 1.6, -1, 1) * -sm(e * .45, e, r) + .16 * np.exp(-((r - e + .05) / .035) ** 2); po = np.exp(-((r - .1) / .42) ** 2) * np.clip(.5 + .4 * d2 + .2 * g, 0, 1) * .5; v = np.where(cr > .02, v, .74 + .05 * g) * (1 - bu) + .03 * bu; rac = np.zeros_like(r)
    for _ in range(3): a = rs.uniform(-3.14, 3.14); dd = np.angle(np.exp(1j * (th - a - .25 * f * r))); rac = np.maximum(rac, np.exp(-(dd * r / .010) ** 2) * sm(e * .8, e, r) * sm(rs.uniform(.6, .9), e, r))
    v = v * (1 - rac * .75); marca(i, cz(v, (1, .975, .93)), np.maximum(np.maximum(cr, po * (1 - cr)), rac * .8), -(prof * 1.1 + cr * .35 + bu * .9) + g * .09 * cr)
for i in range(2):                                                                   # metal: furo com borda virada e tinta lascada
    f, g = fbm(2, C, 8), fbm(2, C, 30); b = .20 * (1 + .10 * f); la = .34 * (1 + .35 * f + .1 * g) * (1.12 if i else .95); bu = sm(b, b - .04, r); lb = np.exp(-((r - b - .03) / .045) ** 2); nu = sm(la, la - .04, r); v = .50 + .12 * g + .34 * lb - .08 * sm(.1, .3, r); fu = np.exp(-(r / .55) ** 2) * .45 * np.clip(.7 + .4 * f, 0, 1)
    v = np.where(nu > .02, v, .07); v = v * (1 - bu) + .012 * bu; marca(4 + i, cz(v, (.97, .985, 1)), np.maximum(nu, fu * (1 - nu)), lb * .8 - bu * 1.2 - np.exp(-(r / .42) ** 2) * .5)
for i in range(2):                                                                   # madeira: furo com lascas na direcao do veio (vertical)
    n1 = zoom(rs.standard_normal((7, 90)).astype('f4'), (C / 7, C / 90), order=1)[:C, :C]; f = fbm(2, C, 8); b = .12 * (1 + .15 * f); la = sm(.0, .12, .30 * (1 + .5 * n1) * np.exp(-(np.abs(y) / .55) ** 2.2) - np.abs(x) * .85 - .02 + .02 * f); bu = sm(b, b * .6, np.hypot(x, y * .85)); v = .60 + .16 * n1; col = np.dstack([v * 1.02, v * .80, v * .54]) * (1 - bu[..., None]) + .02 * bu[..., None]; som_ = np.exp(-(np.hypot(x * 1.5, y * .8) / .34) ** 2) * .35
    col = np.where(la[..., None] > .02, col, np.array([.16, .11, .07])); marca(6 + i, col, np.maximum(np.maximum(la, bu), som_ * (1 - la)), n1 * .22 * la - bu * 1.1 - la * .2)
for i in range(2):                                                                   # tijolo
    f, g, d2 = fbm(2, C, 9), fbm(2, C, 26), fbm(2, C, 4); e = .44 * (1 + .30 * d2 + .22 * f + .08 * g); b = .13 * (1 + .3 * f); cr = sm(e, e - .06, r); bu = sm(b, b * .55, r); prof = np.clip(1 - r / np.maximum(e, .05), 0, 1) ** .7; v = .66 + .12 * g - .16 * prof; po = np.exp(-(r / .6) ** 2) * np.clip(.45 + .4 * d2, 0, 1) * .5; col = np.dstack([v * 1.0, v * .53, v * .39]) * (1 - bu[..., None]) + .03 * bu[..., None]; col = np.where(cr[..., None] > .02, col, np.array([.70, .47, .38])); marca(8 + i, col, np.maximum(cr, po * (1 - cr)), -(prof * .7 + bu * .9) * cr + g * .06 * cr)
for i in range(2):                                                                   # vidro: furo, estilhaco branco, trincas em estrela e aneis
    f = fbm(2, C, 8); b = .07; tr = np.zeros_like(r); n = 13
    for j in range(n): a = -np.pi + (j + rs.uniform(-.3, .3)) * 6.283 / n; L = rs.uniform(.45, .97); dd = np.angle(np.exp(1j * (th - a - rs.normal(0, .12) * r - .06 * f))); tr = np.maximum(tr, np.exp(-(dd * r / .0085) ** 2) * sm(L, L * .55, r))
    for R0 in rs.uniform(.2, .62, 3): s = np.floor((th + np.pi) / 6.283 * n + .5); seg = rs.uniform(0, 1, n + 2)[s.astype(int)]; tr = np.maximum(tr, np.exp(-((r - R0 * (1 + .12 * (seg - .5))) / .008) ** 2) * (seg > .45) * .8)
    mo = np.exp(-(r / .17) ** 2) * np.clip(.8 + .5 * f, 0, 1); bu = sm(b, b * .6, r); a = np.clip(np.maximum(tr * .85, mo * .9), 0, 1); v = .92 * (1 - bu) + .03 * bu; marca(10 + i, cz(v, (.95, 1, .99)), np.maximum(a, bu), tr * .3)
f, g, d2 = fbm(2, C, 7), fbm(2, C, 24), fbm(2, C, 4); e = .5 * (1 + .3 * d2 + .15 * f); cr = sm(e, e - .25, r); v = .30 + .1 * g - .12 * np.exp(-(r / .2) ** 2); marca(12, np.dstack([v * 1.05, v * .88, v * .68]), cr * .9, -np.exp(-(r / .26) ** 2) * .9 + np.exp(-((r - .36) / .1) ** 2) * .35 + g * .08)
b = .10 * (1 + .25 * f); bu = sm(b, b * .6, r); fr = np.exp(-((r - .13) / .06) ** 2) * np.clip(.5 + .6 * g, 0, 1); marca(13, cz(.05 + .2 * fr * (1 - bu)), np.maximum(bu, fr * .7), -bu)
f, g, d2 = fbm(2, C, 7), fbm(2, C, 26), fbm(2, C, 3); ra = np.clip(polar(zoom(rs.standard_normal((40, 3)).astype('f4'), (64 / 40, 64 / 3), order=1)[:64, :64]), -2, 2); a = np.exp(-(r / (.52 + .13 * ra * r + .05 * d2)) ** 2.4) * np.clip(.95 + .18 * f + .1 * g, 0, 1); marca(14, cz(.045 + .05 * np.clip(r + .2 * f, 0, 1), (1, .96, .9)), a * .93, -np.exp(-(r / .3) ** 2) * .5 + g * .06 * a)
a = np.zeros_like(r)
for _ in range(46): an, d = rs.uniform(0, 6.28), abs(rs.normal(0, .36)); w = rs.uniform(.012, .055) * (1.4 - min(d, 1)); cx, cy = d * np.cos(an), d * np.sin(an); u_ = (x - cx) * np.cos(an) + (y - cy) * np.sin(an); v_ = -(x - cx) * np.sin(an) + (y - cy) * np.cos(an); a = np.maximum(a, sm(1, .7, np.hypot(u_ / (w * (1 + 2.2 * d)), v_ / w)))
a = np.maximum(a, sm(.19, .12, r * (1 + .4 * f))); marca(15, np.dstack([np.full_like(a, .20), np.full_like(a, .012), np.full_like(a, .008)]), a * .9, a * .15)
Image.fromarray((M * 255 + .5).astype('u1')).save(T + '/marcas.png')
Hs = gf(H, 1.1); gy, gx = np.gradient(Hs); k = 9.; nx, ny = -gx * k, gy * k; l = np.sqrt(nx * nx + ny * ny + 1); N = np.dstack([nx / l * .5 + .5, ny / l * .5 + .5, np.ones_like(l)]); Image.fromarray((np.clip(N, 0, 1) * 255 + .5).astype('u1')).resize((512, 512), Image.LANCZOS).save(T + '/marcas_n.png')
# node ferramentas/comprime.mjs --imagem T/particulas.png dados/efeitos/particulas.ktx2 --tex 1024 --uastc ; marcas.png --srgb --uastc ; marcas_n.png --tex 512 --uastc
