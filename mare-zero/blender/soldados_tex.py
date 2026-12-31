"""Soldados: tintura e texturas do atlas em numpy (cor, relevo, oclusao/aspereza/tecido). Dono: mz-arte-corpo.
   A cor original (camuflagem, bandeiras, nomes, distintivos) NAO passa: do tecido so aproveito o relevo e o sombreado; a tinta, o padrao e as faixas sao daqui, feitos em 3D (sem emenda nas costuras)."""
import numpy as np, glob
from PIL import Image
from scipy import ndimage as nd
from soldados_base import acha
Image.MAX_IMAGE_PIXELS = None
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)) # a > b inverte
lin = lambda c: np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def RGB(r, g, b): return lin(np.array([r, g, b], np.float32) / 255)
_guar = {}
def fonte(m):
    """mapas do material 'Modelo:parte' prontos para amostrar: cor linear, luminancia, relevo xy, brilho, 'cool' (camuflagem), desvio, pele, sulco (sombra tirada do relevo)"""
    if m in _guar: return _guar[m]
    n, p = m.split(':'); d = acha(n) + 'Textures/'; f = [x for x in glob.glob(d + f'*_{p}_color*.tga')][0]; ab = lambda q: np.asarray(Image.open(q).convert('RGB')).astype(np.float32) / 255
    c = ab(f); base = f.split('_color')[0]; no = ab(base + '_normal.tga'); sp = ab(base + '_specular.tga'); H, W = c.shape[:2]
    if no.shape != c.shape: no = np.asarray(Image.fromarray((no * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    if sp.shape != c.shape: sp = np.asarray(Image.fromarray((sp * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; v = (c.sum(2) > .03).astype(np.float32); L = .3 * r + .59 * g + .11 * b; me = lambda x, s: nd.gaussian_filter(x * v, s) / np.maximum(nd.gaussian_filter(v, s), 1e-3)
    cool = me((b >= r - .012).astype(np.float32), 16); mu = me(L, 16); sd = np.sqrt(np.maximum(me(L * L, 16) - mu * mu, 0)); sat = (c.max(2) - c.min(2)) / np.maximum(c.max(2), .02); pele = me(((sat > .30) & (r > g) & (g > b) & (r > .22)).astype(np.float32), 5)
    nx, ny = no[..., 0] * 2 - 1, no[..., 1] * 2 - 1; su = 0
    for s, k in ((1.2, .5), (3., 1.), (8., 1.6)): su = su + k * s * (-nd.gaussian_filter(nx, s, order=(0, 1)) + nd.gaussian_filter(ny, s, order=(1, 0)))
    # escuro pintado das dobras largas (minimo macio local): so o que e mais escuro que a tinta em volta
    larga = me(L, 40); fundo = np.clip(me(nd.grey_erosion(nd.gaussian_filter(L, 3), 1), 12) / np.maximum(larga, .02), 0, 1.2)
    q = dict(cor=lin(c).astype(np.float32), L=L, nx=nx, ny=ny, sp=sp.mean(2), cool=cool, sd=sd, pele=pele, sulco=su.astype(np.float32), larga=larga, fundo=fundo.astype(np.float32), v=v, amar=np.clip(nd.gaussian_filter(nd.binary_dilation((r > .42) & (g > .3) & (b < .62 * g) & (r > 1.05 * g), iterations=9).astype(np.float32), 2) * 1.0, 0, 1) if n.startswith('Police') else np.zeros_like(L)); _guar[m] = q; return q
def pega(a, u, v):
    """amostra bilinear (uv com v para cima)"""
    H, W = a.shape[:2]; x = np.clip(u * W - .5, 0, W - 1.001); y = np.clip((1 - v) * H - .5, 0, H - 1.001); i, j = x.astype(int), y.astype(int); f, g = (x - i).astype(np.float32), (y - j).astype(np.float32)
    if a.ndim == 3: f, g = f[:, None], g[:, None]
    return (a[j, i] * (1 - f) + a[j, i + 1] * f) * (1 - g) + (a[j + 1, i] * (1 - f) + a[j + 1, i + 1] * f) * g
def pinta_tri(A, T):
    """rasteriza as uv do atlas: triangulo e baricentricas por pixel (linha 0 = topo)"""
    tri = np.full((T, T), -1, np.int32); ba = np.zeros((T, T, 3), np.float32); UV = A * T; UV = np.stack([UV[..., 0], T - UV[..., 1]], -1)
    for i, (a, b, c) in enumerate(UV):
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - 1).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + 1).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, T), min(y1, T); de = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(de) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / de; w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / de; w2 = 1 - w0 - w1
        folga = .75 * max(np.linalg.norm(b - c), np.linalg.norm(a - c), np.linalg.norm(a - b)) / abs(de); d = np.minimum(np.minimum(w0, w1), w2); dentro = d >= 0; perto = (d > -folga) & (tri[y0:y1, x0:x1] < 0); f = dentro | perto
        t = tri[y0:y1, x0:x1]; q = ba[y0:y1, x0:x1]; t[f] = i; q[f] = np.stack([w0, w1, w2], -1)[f]
    return tri, ba
# ===== ruido 3D (sem emenda) =====
_g = np.random.default_rng(7).random((32, 32, 32)).astype(np.float32)
def ruido(P, esc, s=0):
    q = P * esc + s * 7.31; i = np.floor(q).astype(int); f = (q - i).astype(np.float32); f = f * f * (3 - 2 * f); r = 0
    for k in range(8):
        a = np.array([k & 1, k >> 1 & 1, k >> 2]); w = np.prod(np.where(a, f, 1 - f), 1); j = (i + a) % 32; r = r + w * _g[j[:, 0], j[:, 1], j[:, 2]]
    return r
def fbm(P, esc, n=3, s=0): return sum(ruido(P, esc * 2 ** k, s + k) * .5 ** k for k in range(n)) / sum(.5 ** k for k in range(n))
def manchas(P, cores, esc=(5, 5, 9), s=0, corte=(.44, .56, .66)):
    """padrao proprio: manchas organicas alongadas em ate 4 cores, bordas firmes"""
    Q = P * np.array(esc); w = np.stack([fbm(Q, .9, 2, s + 11), fbm(Q, .9, 2, s + 17), fbm(Q, .9, 2, s + 23)], 1) - .5; c = np.tile(cores[0], (len(P), 1)).astype(np.float32)
    for k, x in enumerate(cores[1:]): n = fbm(Q + w * 1.6, 1., 4, s + 3 * k); m = S(corte[k] - .005, corte[k] + .005, n)[:, None]; c = c * (1 - m) + x * m
    return c
def tecido(d, cor, rug=.86, forca=1.):
    """tecido: tinta x sombreado (sulco do relevo + dobra larga). d = dicionario do pixel"""
    k = np.clip(1 - np.clip(d['sulco'], 0, 1.4) * .55 * forca + np.clip(-d['sulco'], 0, 1) * .22 * forca, .3, 1.25); k = k * (.93 + .14 * fbm(d['P'], 26, 2, 5)); return cor * k[:, None], np.full(len(k), rug, np.float32)
def couro(d, cor, ref, gama=1., rug=.6):
    """pecas sem camuflagem (colete, luva, bota, capacete, bolsa): a luminancia original vira variacao da tinta nova"""
    k = np.clip((np.maximum(d['L'], .01) / ref) ** gama, .22, 1.9); return cor * k[:, None], np.clip(rug + (.5 - d['sp']) * .25, .3, .95)
def compoe(m, P, N, U, regra, T_=None):
    """cor linear, aspereza, metal, pele de cada pixel de um material de origem. regra(d) devolve (cor, asp, metal, pele)"""
    f = fonte(m); d = {k: pega(f[k], U[:, 0], U[:, 1]) for k in ('cor', 'L', 'sp', 'cool', 'sd', 'pele', 'sulco', 'larga', 'fundo', 'amar')}; d.update(P=P, N=N, u=U[:, 0], v=1 - U[:, 1], nx=pega(f['nx'], U[:, 0], U[:, 1]), ny=pega(f['ny'], U[:, 0], U[:, 1])); return regra(d), d
def sangra(im, ok, n=12):
    """espalha a borda das ilhas (sem isso os niveis menores pegam fundo)"""
    i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return im[tuple(i)]
def metade(im, ok):
    """2x menor, so com pixels validos"""
    w = ok.astype(np.float32); x = im * (w if im.ndim == 2 else w[..., None]); s = lambda a: a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]; q = s(w); r = s(x) / np.maximum(q if im.ndim == 2 else q[..., None], 1e-6); return r, q > 0
def grava(arq, im): Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(arq)
