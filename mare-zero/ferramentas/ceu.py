#!/usr/bin/env python3
"""Ceu do Terminal Bruma (amanhecer depois da chuva). Dono: mz-arte-luz.
Uso: python3 ferramentas/ceu.py [pasta de rascunho] [--ver]  -> dados/ceu/nuvens.ktx2 (metade de cima do ceu em mapa octaedrico). --ver = so a figura, sem comprimir.
De onde vem: foto em HDR "Kloppenheim 06 (Pure Sky)", Poly Haven, CC0. E a MESMA foto usada para assar a luz do mapa (blender/mapa_assa.py), por isso o ceu combina com a luz.
O que e feito: na foto o sol esta a 4,6 graus de altura; no jogo ele esta a 24. Por isso a figura guarda so o DESVIO da foto em relacao ao ceu limpo dela (nuvem / azul em volta, em luz por canal): onde nao ha nuvem vale 1.
  figura = (log2(desvio) + 1.5) / 3.7.   ceu final = degrade x desvio, e o degrade (azul, bruma, clarao e sol na direcao exata de Mundo.sol) e conta no shader (CEU em src/luz.js).
  Assim nao ha faixa no degrade, nem emenda, nem sol duplo; e a nuvem continua sendo foto, nao desenho.
Mapa octaedrico: p = d.xz / (|x|+|y|+|z|); uv = (p.x+p.z, p.x-p.z)*.5+.5. A borda do quadrado e o horizonte."""
import sys, os, json, subprocess, numpy as np, scipy.ndimage as nd
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = [a for a in sys.argv[1:] if a[:2] != '--']; TMP = A[0] if A else '/tmp/ceu'; os.makedirs(TMP, exist_ok=True)
HDR = '/home/user/_material/polyhaven-hdris-pure-skies/kloppenheim_06_puresky/kloppenheim_06_puresky_2k.hdr'; TAM = 2048; L0, L1 = -1.5, 3.7
SOL = np.array(json.load(open(R + '/dados/mapa/mapa.json'))['sol'], float); SOL /= np.linalg.norm(SOL)
def le_hdr(f):
    b = open(f, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); p = b[i:j].split(); h, w = int(p[1]), int(p[3]); d = np.frombuffer(b, np.uint8, offset=j + 1); o = np.zeros((h, w, 4), np.uint8); k = 0
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(d[k]); k += 1
                if n > 128: n -= 128; o[y, x:x + n, c] = d[k]; k += 1
                else: o[y, x:x + n, c] = d[k:k + n]; k += n
                x += n
    return o[..., :3].astype('f4') * np.exp2(o[..., 3].astype('f4') - 136)[..., None]
liso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
G = lambda a, s: nd.gaussian_filter(a, s, mode=('nearest', 'wrap'))
def desvio():
    """foto / ceu limpo dela, em log2, metade de cima (512 x 2048 x 3)"""
    c = TMP + '/k06.npy'
    if not os.path.exists(c): np.save(c, le_hdr(HDR))
    a = np.load(c)[:512]; h, w = a.shape[:2]; lum = np.array([.2126, .7152, .0722], 'f4'); l = a @ lum; rb = a[..., 0] / np.maximum(a[..., 2], 1e-4)
    # onde e ceu limpo: o tom mais azul da vizinhanca
    p = nd.zoom(rb, .25, order=1); s0 = nd.percentile_filter(np.pad(p, ((0, 0), (60, 60)), 'wrap'), 15, size=(9, 45), mode='nearest')[:, 60:-60]; s0 = nd.zoom(G(s0, (3, 12)), 4, order=1)[:h, :w]; limpo = 1 - liso(.02, .16, (rb - s0) / np.maximum(1, s0)); l1 = G(l * limpo, (10, 50)) / np.maximum(G(limpo, (10, 50)), 1e-4); limpo *= liso(.75, .92, l / l1); limpo += 1e-4
    y, x = np.mgrid[0:h, 0:w]; el = np.pi / 2 - (y + .5) / 1024 * np.pi; az = (x + .5) / w * 2 * np.pi; ys, xs = np.unravel_index(np.argmax(l), l.shape); es, as_ = np.pi / 2 - (ys + .5) / 1024 * np.pi, (xs + .5) / w * 2 * np.pi; g = np.degrees(np.arccos(np.clip(np.sin(el) * np.sin(es) + np.cos(el) * np.cos(es) * np.cos(az - as_), -1, 1))); print('sol na foto: azimute %.1f altura %.1f' % (np.degrees(as_), np.degrees(es)))
    la = np.log2(np.maximum(a, 1e-4)); base = np.dstack([G(la[..., c] * limpo, (7, 34)) / G(limpo, (7, 34)) for c in range(3)]); perto = np.dstack([G(la[..., c] * limpo, (4, 12)) / G(limpo, (4, 12)) for c in range(3)]); k = liso(40, 12, g)[..., None]; d = la - (base * (1 - k) + perto * k)
    # raios e estouro do sol da foto: some perto dele; longe, desvio pequeno (raio, sujeira da lente) vira ceu limpo
    m = np.abs(d @ lum); cor = liso(.0, .30, m) * liso(60, 25, g) + liso(.0, .06, m) * (1 - liso(60, 25, g)); d = d * cor[..., None] * liso(2.5, 9, g + 5 * liso(5.5, 9, np.degrees(el)))[..., None]
    d2 = d - np.maximum(d, 0) * liso(34, 14, g)[..., None]; d2 *= liso(4, 20, g)[..., None]; d = d - np.maximum(d, 0) * liso(17, 7, g)[..., None]; return d, d2, as_, limpo # d2: copia para o lado frio, sem nada do estouro
def ruido(q, oit, semente, freq):
    r = np.random.default_rng(semente); N = 64; o = 0; k = 1; t = 0
    for i in range(oit): b = r.random((N, N, N), 'f4'); o = o + k * nd.map_coordinates(b, [(q[..., j] * freq * 2 ** i + 7.3 * j) % N for j in range(3)], order=1, mode='grid-wrap'); t += k; k *= .6
    return o / t - .5
def monta(D, Db, a0):
    u, v = np.meshgrid((np.arange(TAM) + .5) / TAM * 2 - 1, (np.arange(TAM) + .5) / TAM * 2 - 1); px, pz = (u + v) / 2, (u - v) / 2; d = np.stack([px, 1 - np.abs(px) - np.abs(pz), pz], -1).astype('f4'); d /= np.linalg.norm(d, axis=-1, keepdims=True); el = np.arcsin(np.clip(d[..., 1], 0, 1)); az = np.arctan2(d[..., 2], d[..., 0]) - np.arctan2(SOL[2], SOL[0]); cg = np.cos(az)
    q = d * np.array([1, 2., 1], 'f4'); e1, e2, e3 = (ruido(q, 3, 11 + i, 60.) for i in range(3)); am = np.radians(.42) # treme a leitura menos de 1 ponto da foto: a beirada ganha o rasgado fino que a foto (5,7 pontos por grau) nao guarda
    filtra = lambda D: [nd.spline_filter(np.pad(D[..., c], ((8, 8), (8, 8)), 'wrap'), 3, mode='nearest') for c in range(3)]; P, Pb = filtra(D), filtra(Db)
    def le(P, a, e): return np.stack([nd.map_coordinates(p, [np.clip((np.pi / 2 - e) / np.pi * 1024 - .5, 0, 511) + 8, (a / (2 * np.pi) * 2048 - .5) % 2048 + 8], order=3, mode='nearest', prefilter=False) for p in P], -1)
    k = 1 / np.maximum(np.cos(el), .25); D1 = le(P, az + a0 + e1 * am * k, el + e2 * am * .7)
    # o lado oposto ao sol da foto e quase vazio: recebe o banco de nuvens do lado esquerdo do sol, espelhado (multiplicar desvios = por uma nuvem na frente da outra)
    m = liso(.15, -.55, cg)[..., None]; D2 = le(Pb, -az + np.pi + a0 - np.radians(62) + e2 * am * k, el * .93 + e1 * am * .7); D1 = D1 * (1 - m * .35) + D2 * m
    D1 = D1 + liso(.1, 1.4, D1 @ np.array([.3, .6, .1], 'f4'))[..., None] * m * np.array([.10, -.07, .14], 'f4') # nuvem do lado frio: creme rosado, nao esverdeado
    f = np.abs(D1 @ np.array([.3, .6, .1], 'f4')); D1 = D1 * (1 + (e3 * .9)[..., None] * liso(.05, .5, f)[..., None]); return np.clip((D1 - L0) / L1, 0, 1)
if __name__ == '__main__':
    D, Db, a0, limpo = desvio(); Image.fromarray((np.clip((D - L0) / L1, 0, 1) * 255).astype('u1')).save(TMP + '/separa.png'); Image.fromarray((np.clip(limpo, 0, 1) * 255).astype('u1')).save(TMP + '/limpo.png'); t = monta(D, Db, a0); Image.fromarray((t * 255 + .5).astype('u1')).save(TMP + '/nuvens.png'); os.makedirs(R + '/dados/ceu', exist_ok=True)
    if '--ver' not in sys.argv: subprocess.run(['node', R + '/ferramentas/comprime.mjs', '--imagem', TMP + '/nuvens.png', R + '/dados/ceu/nuvens.ktx2', '--tex', str(TAM)], check=True)
