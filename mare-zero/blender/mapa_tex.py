"""Texturas do Terminal Bruma.  python3 blender/mapa_tex.py [ladrilhos] [decalques] [nome...]
Ladrilho = 2 arquivos: <n>_c.ktx2 (cor sRGB + rugosidade no alfa) e <n>_n.ktx2 (R,G = normal XY; B = mascara: onde a tinta colore (metais/reboco) ou altura (pisos))."""
import os, sys, json, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
AQ = os.path.dirname(os.path.abspath(__file__)); M = '/home/user/_material/'; SAI = os.environ.get('MAPA_SAI', AQ + '/../dados/mapa'); TMP = os.environ.get('MAPA_TMP', '/tmp/claude-0/s/402155607738/scratchpad/mz-mapa/tmp'); os.makedirs(TMP, exist_ok=True)
TK = M + 'ferr/KTX-Software-4.3.2-Linux-x86_64/'; FONTE = '/tmp/claude-0/s/402155607738/scratchpad/mz-mapa/fonte/bc%d.ttf'
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def le(p, t=1024, cinza=False): im = Image.open(p).convert('L' if cinza else 'RGB'); im = im if im.size == (t, t) else im.resize((t, t), Image.LANCZOS); return np.asarray(im, np.float32) / 255
def ktx(arr, saida, srgbf=False, uastc=False, ql=200, rdo=1.0, normal=False):
    """arr HxWx(3|4) 0..1"""
    p = f'{TMP}/{os.path.basename(saida)}.png'; Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8)).save(p); q = saida if saida.startswith('/') else f'{SAI}/{saida}'
    op = ['--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', str(rdo), '--zcmp', '18'] if uastc else ['--encode', 'etc1s', '--clevel', '2', '--qlevel', str(ql)]
    subprocess.run([TK + 'bin/toktx', '--t2', '--genmipmap', '--assign_oetf', 'srgb' if srgbf else 'linear', '--assign_primaries', 'bt709' if srgbf else 'none', *op, q, p], check=True, env={**os.environ, 'LD_LIBRARY_PATH': TK + 'lib'}); print(os.path.basename(q), arr.shape[:2], round(os.path.getsize(q) / 1e3), 'KB', flush=True)
AC = lambda pasta, n: {k: f'{M}{pasta}/{n}/1K-JPG/{n}_1K-JPG_{v}.jpg' for k, v in dict(c='Color', r='Roughness', n='NormalGL', d='Displacement').items()}
FK = lambda n: {k: f'{M}fpskit/textures/{n}/{n}_2K-JPG_{v}.jpg' for k, v in dict(c='Color', r='Roughness', n='NormalGL', d='Displacement').items()}
def PH(pasta, n):
    b = f'{M}{pasta}/{n}/1k/{n}_'; f = lambda *l: next((b + x + '_1k.jpg' for x in l if os.path.exists(b + x + '_1k.jpg')), None); return dict(c=f('diff', 'color'), r=f('rough', 'arm'), n=f('nor_gl', 'normal_gl'), d=f('disp', 'bump'))
def abre(s, t): d = {k: (le(v, t, k in 'rd') if v else None) for k, v in s.items()}; return d
def plano(c, forca=.75, sig=.18):
    """tira manchas grandes (evita repeticao visivel) sem apagar o detalhe"""
    t = c.shape[0]; L = c.mean(-1); B = nd.gaussian_filter(L, sig * t, mode='wrap'); return np.clip(c * (1 + forca * (B.mean() / np.maximum(B, 1e-3) - 1))[..., None], 0, 1)
def neutro(c, limiar=(.10, .28), alvo=.62):
    """tinta vira cinza neutro (alvo linear) para receber a cor do vertice; ferrugem/risco guarda a propria cor. devolve cor sRGB e mascara"""
    l = lin(c); med = np.median(l.reshape(-1, 3), 0); r = l / np.maximum(med, 1e-3); cro = np.abs(np.log(np.maximum(r, 1e-2)) - np.log(np.maximum(r, 1e-2)).mean(-1, keepdims=True)).max(-1); m = 1 - np.clip((cro - limiar[0]) / (limiar[1] - limiar[0]), 0, 1); m = nd.gaussian_filter(m, .7, mode='wrap')
    g = np.clip(r.mean(-1), .25, 1.55)[..., None] * alvo; return srgb(np.clip(l * (1 - m[..., None]) + g * m[..., None], 0, 1)), m
CHAO, PAREDE = ['piso', 'piso_of', 'xadrez'], ['concreto', 'reboco', 'telha', 'cont', 'chapa', 'madeira', 'persiana', 'areia', 'lona']
def grava(n, cor, rug, nor, b, tn=None, uastc_n=False, ql=200, forca=1.0, qn=235):
    xy = (nor[..., :2] - .5) * forca + .5; f = lambda a, t: a if a.shape[0] == t else np.asarray(Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).resize((t, t), Image.LANCZOS), np.float32) / 255
    np.save(f'{TMP}/lad_{n}.npy', np.concatenate([f(np.dstack([cor, rug]), 1024), f(np.dstack([xy, b]), 1024)], -1).astype('f2')); print('ladrilho', n, 'cor media linear', lin(cor).mean((0, 1)).round(3), flush=True)
def matriz(nomes, saida, canais, t, srgbf, uastc, ql=200, rdo=1.0):
    """textura em camadas (uma so chamada de desenho para varios materiais)"""
    fs = []
    for n in nomes: a = np.load(f'{TMP}/lad_{n}.npy').astype('f4')[..., canais]; p = f'{TMP}/cam_{saida}_{n}.png'; Image.fromarray((a.clip(0, 1) * 255 + .5).astype(np.uint8)).resize((t, t), Image.LANCZOS if a.shape[-1] == 3 else Image.BOX).save(p); fs.append(p)
    op = ['--encode', 'uastc', '--uastc_quality', '2', '--uastc_rdo_l', str(rdo), '--zcmp', '18'] if uastc else ['--encode', 'etc1s', '--clevel', '2', '--qlevel', str(ql)]
    q = f'{SAI}/{saida}.ktx2'; subprocess.run([TK + 'bin/toktx', '--t2', '--layers', str(len(fs)), '--genmipmap', '--assign_oetf', 'srgb' if srgbf else 'linear', '--assign_primaries', 'bt709' if srgbf else 'none', *op, q, *fs], check=True, env={**os.environ, 'LD_LIBRARY_PATH': TK + 'lib'}); print(saida, len(fs), 'camadas', t, round(os.path.getsize(q) / 1e3), 'KB', flush=True)
def matrizes(): matriz(CHAO, 'chao_c', slice(0, 4), 1024, True, False, 220); matriz(CHAO, 'chao_n', slice(4, 7), 1024, False, False, 245); matriz(PAREDE, 'parede_c', slice(0, 4), 1024, True, False, 150); matriz(PAREDE, 'parede_n', slice(4, 7), 512, False, True, rdo=3.5)
nor01 = lambda d: (d - np.percentile(d, 2)) / max(1e-3, np.percentile(d, 98) - np.percentile(d, 2))
def normal_de(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; z = 1 / np.sqrt(gx * gx + gy * gy + 1); return np.dstack([-gx * z * .5 + .5, gy * z * .5 + .5, z * .5 + .5])
def ruido(t, oit, sem, exp=1.0, asp=(1, 1)):
    """ruido que repete (fft), 0..1"""
    r = np.random.default_rng(sem); f = np.fft.rfft2(r.standard_normal((t, t))); fy = np.fft.fftfreq(t)[:, None] * t * asp[1]; fx = np.fft.rfftfreq(t)[None] * t * asp[0]; k = np.hypot(fx, fy); k[0, 0] = 1; g = np.where((k >= oit[0]) & (k <= oit[1]), k ** -(1 + exp), 0); g[0, 0] = 0; h = np.fft.irfft2(f * g, (t, t)); return np.clip(nor01(h), 0, 1)

def L_piso():
    s = abre(AC('ambientcg-materials-concrete-2', 'Concrete036'), 1024); e = abre(AC('ambientcg-materials-concrete-2', 'Concrete032'), 1024); c = plano(s['c'], .8); m = c.mean((0, 1)); c = c.mean(-1, keepdims=True) * .55 + c * .45; c = np.clip((c - m) * .72 + .47, .12, .8); h = nor01(s['d']) * .6 + ruido(1024, (3, 60), 3) * .4; c = c * (.92 + .16 * ruido(1024, (40, 400), 5, .2)[..., None]) * [1.03, 1, .95]; grava('piso', c, np.clip(s['r'] * .5 + .42, .4, .95), s['n'], h, forca=1.25)
def L_piso_of():
    s = abre(AC('ambientcg-materials-concrete-2', 'Concrete033'), 1024); c = plano(s['c'], .8); g = c.mean(-1, keepdims=True); c = g * .7 + c * .3; c = np.clip((c - c.mean()) * 1.1 + .40, .1, .7) * [.97, 1, 1.01]; h = ruido(1024, (3, 50), 9) * .7 + nor01(s['d']) * .3; grava('piso_of', c, np.clip(s['r'] * .55 + .12, .2, .8), s['n'], h, tn=512, uastc_n=False)
def L_concreto():
    s = abre(AC('ambientcg-materials-concrete-2', 'Concrete042A'), 1024); c = plano(s['c'], .8); g = c.mean(-1, keepdims=True); c = np.clip((g * .75 + c * .25 - g.mean()) * 1.25 + .50, .1, .85) * [1.0, .995, .97]; grava('concreto', c, np.clip(s['r'], .6, .95), s['n'], nor01(s['d']), forca=1.3)
def L_reboco():
    s = abre(FK('Plaster007'), 1024); a = abre(FK('Plaster001'), 1024); c = plano(s['c'], .8); l = lin(c); g = l.mean(-1); cro = np.abs(l / l.mean(-1, keepdims=True).clip(.01) - 1).max(-1); m = 1 - np.clip((cro - .09) / .25, 0, 1); r = np.clip(g / np.median(g), .35, 1.3)[..., None] * .7; cor = srgb(np.clip(r * m[..., None] + l * (1 - m[..., None]) * .8, 0, 1)); n = (s['n'] - .5) * .8 + (a['n'] - .5) * .6 + .5; grava('reboco', cor, np.clip(s['r'] * .4 + .5, .5, .95), n, m, tn=1024, qn=215)
def L_cont(): s = abre(PH('phmetal', 'container_side'), 1024); c, m = neutro(plano(s['c'], .5)); grava('cont', c, np.clip(s['r'] * .9 + .08, .3, .85), s['n'], m, tn=512, uastc_n=True, forca=1.0)
def L_telha(): s = abre(PH('phmetal', 'box_profile_metal_sheet'), 1024); c, m = neutro(plano(s['c'], .5), (.2, .5)); grava('telha', c, np.clip(s['r'] * .8 + .15, .3, .8), s['n'], m, tn=512, uastc_n=True)
def L_chapa(): s = abre(PH('phmetal', 'green_metal_rust'), 1024); c, m = neutro(plano(s['c'], .8), (.16, .4)); grava('chapa', c, np.clip(s['r'] * .9 + .05, .25, .8), s['n'], m, forca=1.2, tn=1024, qn=200)
def L_xadrez():
    s = abre(PH('phmetal', 'metal_plate'), 1024); c = plano(s['c'], .9); l = lin(c); g = l.mean(-1, keepdims=True); r = g / np.median(g); d = nor01(s['d'])[..., None]; cor = srgb(np.clip(r ** .7 * (.10 + .14 * d) * [1.0, .98, .94], .015, .6)); grava('xadrez', cor, np.clip(.62 - .3 * d[..., 0] + (s['r'] - .5) * .3, .22, .8), s['n'], d[..., 0], tn=512, uastc_n=True)
def L_persiana(): s = abre(PH('phmetal', 'painted_metal_shutter'), 1024); c, m = neutro(plano(s['c'], .5), (.2, .5), .55); grava('persiana', c, np.clip(s['r'], .3, .8), s['n'], m, tn=512, uastc_n=True)
def L_areia(): s = abre(FK('Ground054'), 512); grava('areia', plano(s['c']), np.clip(s['r'], .7, 1), s['n'], nor01(s['d']))
def L_madeira():
    t = 1024; a = le(FK('Wood094')['c'], t); b = Image.open(FK('Wood095')['c']).convert('RGB').resize((t, t)); b = np.asarray(b, np.float32) / 255; r = np.random.default_rng(4); C = np.zeros((t, t, 3), np.float32); H = np.zeros((t, t), np.float32); n = 7; w = t / n
    for i in range(n):
        y0, y1 = int(i * w), int((i + 1) * w); f = (a if i % 2 else b); f = np.roll(f, (r.integers(t), r.integers(t)), (0, 1))[:y1 - y0]; g = f.mean(-1, keepdims=True); f = (g * .72 + f * .28); f = (f - f.mean()) * 1.7 + r.uniform(.36, .52); C[y0:y1] = f * [1.04, .98, .9]; H[y0:y1] = .75 + (g[..., 0] - g.mean()) * .8 + r.uniform(-.06, .06); H[y0:y0 + 4] = 0; H[y1 - 4:y1] = 0; C[y0:y0 + 4] *= .22; C[y1 - 4:y1] *= .3
        for x in (.06, .56): cx, cy = int(x * t), (y0 + y1) // 2; Y, X = np.ogrid[:t, :t]; q = np.hypot(X - cx, Y - cy); C[q < 6] = [.13, .10, .08]; C[(q >= 6) & (q < 14)] *= .75
    gr = ruido(t, (4, 300), 8, .3, (9, .6)); C *= (.72 + .5 * gr)[..., None]; H = nd.gaussian_filter(H + gr * .12, .8); grava('madeira', np.clip(C, .03, .9), np.clip(.75 + .2 * (1 - gr), .6, .98), normal_de(H, 5), H, tn=512, uastc_n=False, qn=200)
def L_lona():
    t = 512; Y, X = np.mgrid[:t, :t]; f = 2 * np.pi / 8; h = (np.sin(X * f) * .5 + .5) * ((np.sin(Y * f / 2) > 0) * 1.) + (np.sin(Y * f) * .5 + .5) * ((np.sin(Y * f / 2) <= 0) * 1.); am = ruido(t, (2, 14), 81, .8); h2 = am * 5 + h * .25; n = normal_de(h2, 2.2); c = .60 + .12 * (ruido(t, (2, 60), 82, .4) - .5) + .05 * (h - .5); grava('lona', np.dstack([srgb(np.clip(c, 0, 1) * .75)] * 3), np.full((t, t), .62) + .1 * am, n, np.ones((t, t)))
def L_detalhe():
    """R manchas grandes, G ferrugem/lasca (limiar), B escorrido vertical fino, A respingo/poeira"""
    t = 1024; f = lin(le(f'{M}phmetal/rusty_metal_02/1k/rusty_metal_02_diff_1k.jpg', t)); g = nor01(f[..., 0] - f[..., 2] - .4 * f[..., 1]); q = lin(le(f'{M}phmetal/rusty_metal_04/1k/rusty_metal_04_diff_1k.jpg', t)); q = 1 - nor01(q.mean(-1)); G = np.clip(.55 * nd.gaussian_filter(g, .8, mode='wrap') + .45 * nd.gaussian_filter(q, .8, mode='wrap'), 0, 1); G = (np.argsort(np.argsort(G.ravel())) / G.size).reshape(t, t)
    e = ruido(t, (3, 300), 21, .35, (1, 14)); e = np.clip((e - .35) * 1.8, 0, 1); ktx(np.dstack([ruido(t, (2, 90), 11, .7), G, e]), 'detalhe.ktx2', ql=170)
def L_grade():
    t = 256; n = 4; Y, X = np.mgrid[:t, :t] / t * n; f = lambda q: np.abs((q + .5) % 1 - .5); a, b = f(X + Y), f(X - Y); w = .085; d = np.minimum(a, b); al = np.clip((w - d) / .03 + .5, 0, 1); h = np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1)); c = np.dstack([.42 + .22 * h] * 3); ktx(np.dstack([c, al]), 'grade_c.ktx2', True, ql=128)
LAD = {k[2:]: v for k, v in list(globals().items()) if k.startswith('L_')}

# ---------------------------------------------------------------- decalques
class Atlas:
    def __init__(s, t): s.t = t; s.im = np.zeros((t, t, 4), np.float32); s.im[..., :3] = .5; s.mapa = {}; s.fila = []
    def poe(s, nome, rgba, w=None, h=None, m=3):
        a = np.asarray(rgba, np.float32); a = a / 255 if a.max() > 1.5 else a
        if w: a = np.asarray(Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS), np.float32) / 255
        h, w = a.shape[:2]
        # cor sangra para fora do alfa (sem borda escura)
        al = a[..., 3:]; pr = a[..., :3] * al; b, k = pr, al
        for q in (2, 6, 20): b = b + np.dstack([nd.gaussian_filter(pr[..., i], q) for i in range(3)]) * .02 / q; k = k + nd.gaussian_filter(al[..., 0], q)[..., None] * .02 / q
        cor = np.where(al > .5, a[..., :3], b / np.maximum(k, 1e-5)); cor = np.where(k > 1e-5, cor, .3)
        s.fila.append((nome, cor, a[..., 3], w, h, m))
    def fecha(s):
        """empacota pela linha do horizonte (mais altos primeiro)"""
        alt = np.zeros(s.t, int)
        for nome, cor, al, w, h, m in sorted(s.fila, key=lambda q: (-q[4], -q[3])):
            W, H = w + 2 * m, h + 2 * m; tops = np.array([alt[i:i + W].max() for i in range(0, s.t - W + 1, 2)]); i = int(np.argmin(tops)); x0, y0 = i * 2, int(tops[i]); assert y0 + H <= s.t, ('atlas cheio', nome, y0, h); alt[x0:x0 + W] = y0 + H
            y, x = y0 + m, x0 + m; s.im[y - m:y + h + m, x - m:x + w + m, :3] = np.pad(cor, ((m, m), (m, m), (0, 0)), 'edge'); s.im[y:y + h, x:x + w, 3] = al; s.mapa[nome] = [x / s.t, y / s.t, w / s.t, h / s.t]
        print('atlas ocupado ate', alt.max())
fonte = lambda tam, peso=700: ImageFont.truetype(FONTE % peso, tam)
def gasta(a, f, sem, esc=(3, 200)):
    """tinta gasta: alfa some em manchas; f = quanto some"""
    h, w = a.shape[:2]; t = 1024; n = ruido(t, esc, sem, .15); q = le(f'{M}phmetal/rusty_metal_04/1k/rusty_metal_04_diff_1k.jpg', t, True); n = (.5 * n + .5 * q); n = (np.argsort(np.argsort(n.ravel())) / n.size).reshape(t, t)
    n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).resize((max(w, h),) * 2, Image.LANCZOS), np.float32)[:h, :w] / 255; a = a.copy(); a[..., 3] *= np.clip((n - f) / .08 + .5, 0, 1) * (.82 + .18 * n); return a
def quadro(w, h, cor=(0, 0, 0, 0)): im = Image.new('RGBA', (w, h), cor); return im, ImageDraw.Draw(im)
def centro(d, w, y, txt, f, cor, **k): b = d.textbbox((0, 0), txt, font=f, **k); d.text(((w - b[2] + b[0]) / 2 - b[0], y), txt, font=f, fill=cor, **k)
def placa(w, h, fundo, linhas, borda=None, faixa=None, icone=None):
    """placa de chapa pintada: linhas = [(texto, tamanho, cor, y)]"""
    e = 3; im, d = quadro(w * e, h * e); d.rounded_rectangle([0, 0, w * e - 1, h * e - 1], 10 * e, fill=fundo)
    if borda: d.rounded_rectangle([5 * e, 5 * e, (w - 5) * e, (h - 5) * e], 7 * e, outline=borda, width=3 * e)
    if faixa: y0, y1, c = faixa; d.rectangle([5 * e if borda else 0, y0 * e, (w - 5) * e if borda else w * e, y1 * e], fill=c)
    dx = 0
    if icone: dx = icone(d, e, w, h) * e
    for t, tam, c, y in linhas:
        se = t[0] if t[0] in '<>v' else ''; t = t[1:] if se else t; f = fonte(tam * e); b = d.textbbox((0, 0), t or 'X', font=f); L = b[2] - b[0] if t else 0; k = tam * e * (.9 if se in '<>' and se else 0); x0 = dx + (w * e - dx - L - k * 1.25) / 2; tx = x0 + (k * 1.25 if se == '<' else 0); d.text((tx - b[0], y * e), t, font=f, fill=c)
        if se: # seta desenhada
            cy = y * e + (b[1] + b[3]) / 2; g = tam * e * .1
            if se == 'v': cx = (w * e) / 2; r = tam * e * .5; d.polygon([(cx - r, cy - r * .6), (cx + r, cy - r * .6), (cx, cy + r * .7)], fill=c)
            else: a, z = (x0, x0 + k) if se == '<' else (x0 + L + k * 1.25, x0 + L + k * .25); m = 1 if se == '<' else -1; d.polygon([(a, cy), (a + m * k * .45, cy - k * .36), (a + m * k * .45, cy - g), (z, cy - g), (z, cy + g), (a + m * k * .45, cy + g), (a + m * k * .45, cy + k * .36)], fill=c)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
    # desgaste: poeira, risco, ferrugem na borda e nos parafusos
    n = ruido(1024, (3, 200), w + h, .4)[:h, :w] if max(w, h) <= 1024 else 0; r = ruido(1024, (6, 400), w * h, .2)[:h, :w]; Y, X = np.mgrid[:h, :w]; bd = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)); fe = np.clip((r - .62) * 6 - bd * .12 + 1.0, 0, 1) * np.clip(1.6 - bd * .1, 0, 1)
    for px, py in ((11, 11), (w - 12, 11), (11, h - 12), (w - 12, h - 12)): q = np.hypot(X - px, Y - py); fe = np.maximum(fe, np.clip(1.2 - q / 5, 0, 1) * .9); esc = np.clip(1 - np.abs(X - px) / 3.5, 0, 1) * np.clip((Y - py) / 6, 0, 1) * np.clip(1 - (Y - py) / 46, 0, 1); fe = np.maximum(fe, esc * .55)
    a = a.copy(); a[..., :3] = a[..., :3] * (.80 + .2 * n)[..., None]; a[..., :3] = a[..., :3] * (1 - fe[..., None]) + np.array([.28, .14, .08]) * fe[..., None]; return a
def tri(sim):
    def f(d, e, w, h):
        s = h * .72; x, y = h * .16, h * .14; d.polygon([((x + s / 2) * e, y * e), ((x + s) * e, (y + s * .88) * e), (x * e, (y + s * .88) * e)], fill=(20, 20, 20)); k = s * .1; d.polygon([((x + s / 2) * e, (y + k * 1.5) * e), ((x + s - k * 1.3) * e, (y + s * .88 - k * .75) * e), ((x + k * 1.3) * e, (y + s * .88 - k * .75) * e)], fill=(240, 185, 20)); cx = x + s / 2
        if sim == 'raio': d.polygon([((cx + a) * e, (y + b) * e) for a, b in ((s * .06, s * .27), (-s * .1, s * .56), (-s * .01, s * .56), (-s * .06, s * .8), (s * .12, s * .48), (s * .02, s * .48), (s * .1, s * .27))], fill=(20, 20, 20))
        else: f2 = fonte(int(s * .55 * e)); b = d.textbbox((0, 0), '!', font=f2); d.text((cx * e - (b[2] + b[0]) / 2, (y + s * .24) * e), '!', font=f2, fill=(20, 20, 20))
        return h * 1.0
    return f
def estencil(w, h, linhas, cor, gasto, sem, peso=700):
    im, d = quadro(w * 2, h * 2)
    for t, tam, y in linhas: centro(d, w * 2, y * 2, t, fonte(tam * 2, peso), cor + (255,))
    a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255; r = gasta(a, gasto, sem); peq = [y for _, t, y in linhas if t < 40]
    if peq and gasto: y = int(min(peq)); r[y:] = gasta(a, gasto * .35, sem)[y:] # letra miuda gasta menos: tem que continuar legivel
    return r
def decalques():
    A = Atlas(2048); D = M + 'ambientcg-decals/'; D2 = M + 'ambientcg-decals-2/'; AM = (228, 172, 30); BR = (226, 226, 218); PET = (22, 66, 80); PR = (28, 30, 32)
    def ac(b, n, corf=None, ganho=1.0, corte=None, w=None, h=None, esc=1.0):
        c = Image.open(f'{b}{n}/1K-JPG/{n}_1K-JPG_Color.jpg').convert('RGB'); o = Image.open(f'{b}{n}/1K-JPG/{n}_1K-JPG_Opacity.jpg').convert('L').resize(c.size)
        if corte: q = [int(corte[i] * c.size[i % 2]) for i in range(4)]; c = c.crop(q); o = o.crop(q)
        c = np.asarray(c.resize((w, h), Image.LANCZOS), np.float32) / 255 * esc; o = np.clip(np.asarray(o.resize((w, h), Image.LANCZOS), np.float32) / 255 * ganho, 0, 1)
        if corf is not None: c = np.broadcast_to(np.asarray(corf, np.float32), c.shape)
        return np.dstack([c, o])
    # sujeira de parede
    A.poe('escorre1', ac(D, 'Leaking001', (.10, .10, .08), 1.0, w=512, h=256)); A.poe('escorre2', ac(D, 'Leaking004', (.09, .09, .075), 1.0, w=512, h=256)); A.poe('limo', ac(D, 'Leaking003', None, .9, w=512, h=256, esc=.8)); A.poe('rodape1', ac(D, 'Leaking007', (.11, .11, .08), 1.5, w=480, h=128))
    A.poe('rodape2', ac(D, 'Leaking008', (.10, .095, .075), 1.5, w=512, h=128)); A.poe('ferrugem1', ac(D, 'Leaking006', (.34, .17, .07), 1.0, w=96, h=384)); A.poe('ferrugem2', ac(D, 'Leaking010C', (.27, .13, .06), 1.0, corte=(.2, 0, .8, 1), w=160, h=288))
    # ferrugem que escorre de uma linha
    e = ruido(1024, (4, 400), 31, .3, (1, 12))[:256, :512]; Y = np.linspace(0, 1, 256)[:, None]; al = np.clip((e - .32 - Y * .55) * 3.2, 0, 1) * np.clip(1.1 - Y, 0, 1); A.poe('ferrugem3', np.dstack([np.full_like(al, .36), np.full_like(al, .17), np.full_like(al, .075), al * .9]))
    # pisos
    A.poe('zebra', gasta(ac(D2, 'RoadLines022B', (.80, .57, .10), 1, w=320, h=320), .30, 5)); A.poe('tampa', ac(D, 'ManholeCover006', None, 1, w=256, h=256, esc=.9)); A.poe('remendo', ac(D, 'AsphaltDamage001', None, .8, w=256, h=256, esc=.62))
    im = np.zeros((48, 512, 4), np.float32); im[8:40, :, :3] = np.array(AM) / 255; im[8:40, :, 3] = 1; A.poe('faixa', gasta(im, .28, 8)); im[..., :3] = np.array(BR) / 255; A.poe('faixab', gasta(im, .34, 9))
    A.poe('seta', gasta(ac(D2, 'RoadLines029B', np.array(BR) / 255, 1, w=128, h=384, corte=(.38, 0, .62, 1)), .33, 14)); A.poe('pedestre', gasta(ac(D2, 'RoadLines035B', np.array(BR) / 255, 1, w=192, h=256, corte=(.15, 0, .85, 1)), .3, 15))
    # pneus, oleo, rachaduras
    t = np.zeros((128, 512), np.float32); X = np.arange(512)[None]; Yg = np.arange(128)[:, None]
    for c in (28, 98): bl = ((X + np.abs(Yg - c) * .9).astype(int) % 16 < 10) & (np.abs(Yg - c) < 17) & ((Yg - c) % 11 > 1); t += bl
    n = ruido(1024, (3, 120), 41, .3)[:128, :512]; A.poe('pneu', np.dstack([np.full((128, 512), .035)] * 3 + [nd.gaussian_filter(t, .8) * np.clip(n * 1.5 - .25, 0, .75)]))
    Y, X = np.mgrid[:256, :256] / 127.5 - 1; n = ruido(256, (2, 40), 42, .6); q = np.hypot(X, Y) + (n - .5) * .75; A.poe('oleo', np.dstack([np.full((256, 256), .03), np.full((256, 256), .028), np.full((256, 256), .025), np.clip((.72 - q) * 3.5, 0, .82) * (.75 + .5 * n)]))
    rg = np.random.default_rng(3)
    for k in range(2):
        im, d = quadro(1024, 512)
        def racha(x, y, ang, L, w, niv):
            for _ in range(int(L / 9)):
                ang += rg.normal(0, .28); x2, y2 = x + math.cos(ang) * 9, y + math.sin(ang) * 9; d.line([x, y, x2, y2], fill=(24, 22, 20, 255), width=max(1, int(w))); x, y = x2, y2; w *= .985
                if niv and rg.random() < .055: racha(x, y, ang + rg.choice([-1, 1]) * rg.uniform(.6, 1.3), L * .35, w * .6, niv - 1)
        racha(30, 256 + rg.uniform(-60, 60), 0, 1000, 6, 2); A.poe(f'racha{k + 1}', np.asarray(im.filter(ImageFilter.GaussianBlur(.8)).resize((512, 256), Image.LANCZOS), np.float32) / 255 * [1, 1, 1, .85])
    # reboco caido (tijolo a vista)
    for k, (cx, sem) in enumerate(((0, 51), (400, 52))):
        t = 320; b = Image.open(FK('Bricks104')['c']).convert('RGB'); s = b.size; b = b.crop((cx, 0, cx + int(s[0] * .42), int(s[0] * .42))) if s[1] >= s[0] * .42 else b; b = np.asarray(b.resize((t, t), Image.LANCZOS), np.float32) / 255; b = b * .62 + b.mean(-1, keepdims=True) * .12; m = np.asarray(Image.fromarray((ruido(512, (2, 90), sem, .45) * 255).astype(np.uint8)).resize((t, t)), np.float32) / 255; Y, X = np.mgrid[:t, :t] / (t / 2) - 1; q = np.hypot(X * (1 + .2 * k), Y * (1.25 - .3 * k)) + (m - .5) * 1.0; al = np.clip((.62 - q) / .035, 0, 1); bor = np.clip((.70 - q) / .02, 0, 1); cor = b * (al * (.45 + .55 * np.clip((.60 - q) * 9, 0, 1)))[..., None] + np.array([.60, .57, .52]) * (.75 + .4 * m)[..., None] * (1 - al)[..., None]; A.poe(f'reboco{k + 1}', np.dstack([cor, bor]))
    # ralo de ferro
    im, d = quadro(256, 128); d.rounded_rectangle([2, 2, 253, 125], 6, fill=(62, 58, 54, 255))
    for i in range(14): d.rounded_rectangle([14 + i * 16.6, 16, 23 + i * 16.6, 111], 4, fill=(8, 8, 9, 255))
    a = np.asarray(im, np.float32) / 255; a = a.copy(); r = ruido(256, (3, 100), 61, .3)[:128]; a[..., :3] = a[..., :3] * (.6 + .6 * r)[..., None] + np.array([.12, .05, .02]) * np.clip(r - .5, 0, 1)[..., None]; A.poe('ralo', a)
    # letras no chao e paredes
    A.poe('A', estencil(256, 288, [('A', 330, -52)], AM, .22, 71)); A.poe('B', estencil(256, 288, [('B', 330, -52)], AM, .22, 72)); A.poe('carga', estencil(512, 176, [('CARGA E', 96, -8), ('DESCARGA', 96, 74)], AM, .3, 73)); A.poe('pare', estencil(320, 128, [('PARE', 140, -22)], BR, .3, 74)); A.poe('portao3', estencil(384, 160, [('PORTÃO 3', 96, 18)], BR, .2, 75)); A.poe('terminal', estencil(800, 144, [('TERMINAL BRUMA', 134, -14)], (222, 224, 218), .16, 76)); A.poe('oficinab', estencil(640, 150, [('OFICINA B', 146, -20)], (222, 224, 218), .15, 77)); A.poe('patioa', estencil(512, 150, [('PÁTIO A', 146, -20)], (222, 224, 218), .16, 78))
    # marcas de conteiner (empresas ficticias)
    for i, (n, sub) in enumerate((('BRUMA LOG', 'CARGAS DO LITORAL'), ('ROTA SUL', 'NAVEGAÇÃO'), ('MARINAVE', 'TRANSPORTE MARÍTIMO'))): A.poe(f'marca{i}', estencil(512, 144, [(n, 120, -18), (sub, 28, 106)], (232, 232, 226), .13, 80 + i))
    for i, c in enumerate(('BRML 482107 3', 'RSNU 730918 6', 'MRNV 215544 0')): A.poe(f'cod{i}', estencil(256, 128, [(c, 40, 0), ('22G1', 34, 40), ('PESO BRUTO 30.480 KG', 18, 82), ('TARA 2.230 KG', 18, 102)], (235, 235, 230), .1, 90 + i))
    # placas
    AMP = (236, 178, 24); VD = (18, 104, 62); AZ = (24, 78, 132); VM = (172, 28, 24)
    A.poe('p_epi', placa(256, 160, (238, 238, 232), [('USO OBRIGATÓRIO', 33, PR, 58), ('CAPACETE • COLETE • BOTA', 21, PR, 100), ('DE EPI', 1, PR, 150)], borda=None, faixa=(0, 46, AZ), icone=None)); A.poe('p_tensao', placa(256, 128, (240, 240, 234), [('PERIGO', 36, VM, 18), ('ALTA TENSÃO', 25, PR, 66)], icone=tri('raio'))); A.poe('p_piso', placa(256, 128, AMP, [('ATENÇÃO', 33, PR, 18), ('PISO MOLHADO', 23, PR, 66)], borda=PR, icone=tri('!')))
    A.poe('p_saida', placa(256, 96, VD, [('>SAÍDA', 58, (240, 244, 238), 6)], borda=(240, 244, 238))); A.poe('p_fumar', placa(192, 128, (240, 240, 234), [('PROIBIDO', 40, VM, 14), ('FUMAR', 46, PR, 58)], borda=VM)); A.poe('p_carga', placa(224, 128, AMP, [('CARGA MÁXIMA', 34, PR, 12), ('3,2 t', 56, PR, 48)], borda=PR)); A.poe('p_vel', placa(160, 208, (240, 240, 234), [('VELOCIDADE', 24, PR, 10), ('20', 96, PR, 40), ('km/h', 34, PR, 146)], borda=VM)); A.poe('p_ext', placa(128, 176, VM, [('EXTINTOR', 27, (245, 240, 236), 14), ('ABC', 50, (245, 240, 236), 48), ('v', 44, (245, 240, 236), 112)], borda=(245, 240, 236)))
    A.poe('p_gal', placa(448, 112, PET, [('GALERIA DE SERVIÇO', 54, (236, 238, 232), 20)], borda=(236, 238, 232))); A.poe('p_ofi', placa(384, 112, PET, [('>OFICINA B', 58, (236, 238, 232), 14)], borda=(236, 238, 232))); A.poe('p_pat', placa(384, 112, PET, [('<PÁTIO A', 58, (236, 238, 232), 14)], borda=(236, 238, 232))); A.poe('p_term', placa(512, 192, PET, [('TERMINAL BRUMA', 72, (236, 238, 232), 20), ('PORTO DE MANUTENÇÃO', 40, AMP, 110)], borda=(236, 238, 232)))
    A.poe('p_mar', placa(256, 128, (240, 240, 234), [('RISCO DE QUEDA', 34, PR, 14), ('NO MAR', 48, VM, 56)], borda=PR)); A.poe('p_painel', placa(224, 112, (240, 240, 234), [('TRANSMISSÃO', 36, PET, 12), ('ACESSO RESTRITO', 26, VM, 62)], borda=PET)); im, d = quadro(160, 208, (232, 230, 218, 255)); d.text((14, 8), 'AVISO', font=fonte(34), fill=(30, 30, 30))
    for i in range(9): d.line([14, 58 + i * 15, 146 - (i * 37 % 50), 58 + i * 15], fill=(70, 70, 76), width=3)
    a = np.asarray(im, np.float32) / 255; A.poe('papel', a * np.dstack([.8 + .2 * ruido(256, (2, 60), 97)[:208, :160]] * 3 + [np.ones((208, 160))]))
    A.fecha(); ktx(A.im, 'decalques_c.ktx2', True, ql=190); json.dump(A.mapa, open(TMP + '/decalques.json', 'w')); Image.fromarray((A.im * 255).astype(np.uint8)).save(TMP + '/decalques.png')
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or 'ladrilhos' in a: [f() for f in LAD.values()]
    for k in a:
        if k in LAD: LAD[k]()
    if not a or 'ladrilhos' in a or any(k in LAD for k in a): matrizes()
    if not a or 'decalques' in a: decalques()
