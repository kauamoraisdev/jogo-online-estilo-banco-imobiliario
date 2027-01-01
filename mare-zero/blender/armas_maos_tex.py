"""Pinta a luva e a manga no atlas (so numpy, a partir de maos_geo.npz) e grava a malha final.  python3 blender/armas_maos_tex.py [res]
Saida: maos_c.png cor (sRGB) · maos_n.png RG normal, B camada do micro relevo (0 malha tricotada, .5 couro, 1 ripstop) · maos_m.png R oclusao, G aspereza, B forca do micro relevo · maos.bin/json"""
import numpy as np, sys, os, json, math
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from armas_manga import dobras, vincos
TMP = os.environ.get('SAIARMAS', '/tmp/claude-0/s/402155607738/scratchpad/mz-arte-armas/armas'); R = int(sys.argv[1]) if len(sys.argv) > 1 else 1024; g = np.load(TMP + '/maos_geo.npz'); rs = np.random.RandomState(5); AT = float(g['AT']); MMT = AT * 1000 / R # mm por texel
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); OP, OR = g['OP'], g['OR']; PT = g['PT']
C1, W1, T1, U1 = g['C1'], g['W1'], g['T1'], g['U1']; T2, U2, Vm, W2, sv, av = g['T2'], g['U2'], g['Vm'], g['W2'], g['sv'], g['av']; LA = float(g['LA'])
def normais(C, T): n = np.zeros_like(C); f = np.cross(C[T[:, 1]] - C[T[:, 0]], C[T[:, 2]] - C[T[:, 0]]); [np.add.at(n, T[:, k], f) for k in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
N1 = normais(C1, T1); 
if (N1 * (C1 - C1.mean(0))).sum() < 0: N1 = -N1; T1 = T1[:, ::-1]; U1 = U1[:, ::-1]
# solda a emenda da manga para a normal nao marcar
Tm = T2.copy(); Tm = np.where(Tm % 23 == 22, Tm - 22, Tm); N2 = normais(Vm, Tm); N2[np.arange(len(N2)) % 23 == 22] = N2[np.arange(len(N2)) % 23 == 0]; cm = np.array([Vm[i * 23:(i + 1) * 23 - 1].mean(0) for i in range(len(Vm) // 23)]).repeat(23, 0)
if (N2 * (Vm - cm)).sum() < 0: N2 = -N2; T2 = T2[:, ::-1]; U2 = U2[:, ::-1]
def param(C, Wv):
    k = np.argmax(Wv, 1); d = np.where(k >= 4, (k - 4) // 3 + 1, 0); t = np.zeros(len(C)); a = np.zeros(len(C))
    for i in range(len(C)):
        if d[i] == 0: continue
        j0 = 4 + (d[i] - 1) * 3; bt = None
        for j in range(3):
            p, Q = OP[j0 + j], OR[j0 + j]; q = OP[j0 + j + 1] if j < 2 else PT[d[i] - 1]; u = (C[i] - p) @ Q; L = np.linalg.norm(q - p); s = u[1] / L; dd = math.hypot(u[0], u[2]) + max(0, -s, s - 1) * L
            if bt is None or dd < bt[0]: bt = (dd, j + min(1.2, max(-.3 if j == 0 else 0, s)), math.atan2(u[0], u[2]))
        t[i], a[i] = bt[1:]
    return d, t, a
d, t, a = param(C1, W1)
# ---- rasteriza no atlas ----
def raster(T, U, at):
    k = at.shape[1]; O = np.zeros((R, R, k), np.float32); M = np.zeros((R, R), bool)
    for q in range(len(T)):
        p = U[q] * R - .5; x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(R - 1, x1), min(R - 1, y1); A = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(A) < 1e-9: continue
        Yg, Xg = np.mgrid[y0:y1 + 1, x0:x1 + 1]; b1 = ((Xg - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Yg - p[0, 1])) / A; b2 = ((p[1, 0] - p[0, 0]) * (Yg - p[0, 1]) - (Xg - p[0, 0]) * (p[1, 1] - p[0, 1])) / A; b0 = 1 - b1 - b2; s = (b0 > -.02) & (b1 > -.02) & (b2 > -.02)
        if s.any(): v = b0[s, None] * at[T[q, 0]] + b1[s, None] * at[T[q, 1]] + b2[s, None] * at[T[q, 2]]; O[Yg[s], Xg[s]] = v; M[Yg[s], Xg[s]] = True
    return O, M
# atributos por canto para nao misturar dedos: angulo como cos/sen
A1 = np.concatenate([C1 * 1000, N1, np.stack([t, np.cos(a), np.sin(a)], 1), np.eye(6)[d]], 1); O, M = raster(T1, U1, A1); Pal, _ = raster(np.arange(len(T1) * 3).reshape(-1, 3), U1, np.repeat(g['pal'], 3).astype(np.float32)[:, None])
O2, M2 = raster(T2, U2, np.concatenate([np.stack([sv * 1000, np.cos(av), np.sin(av)], 1), (np.arange(len(sv)) % 23 / 22)[:, None]], 1))
i0 = nd.distance_transform_edt(~M, return_indices=True)[1]; O = O[i0[0], i0[1]]; Pal = Pal[i0[0], i0[1], 0] > .5; borda = nd.distance_transform_edt(M) * MMT # mm ate a costura
P = O[..., :3]; Nn = O[..., 3:6]; tt = O[..., 6]; co, se = O[..., 7], O[..., 8]; dd = np.argmax(O[..., 9:15], -1); ang = np.arctan2(se, co); ca = math.pi - np.abs(ang) # 0 = costas do dedo
yb = float(g['yb']) / AT * R; Yt = np.arange(R)[:, None] * np.ones((1, R)); manga = Yt > yb - 4; 
def ruido3(p, f, seed=0, oit=3):
    r = 0; am = 1; q = np.random.RandomState(seed)
    for _ in range(oit):
        G = q.randn(24, 24, 24).astype(np.float32); c = [(p[..., i] * f + q.rand() * 24) % 24 for i in range(3)]; r = r + am * nd.map_coordinates(G, c, order=1, mode='grid-wrap'); am *= .5; f *= 2.03
    return r
h = np.zeros((R, R)); cor = np.zeros((R, R, 3)); rug = np.full((R, R), .8); cam = np.zeros((R, R)); fo = np.ones((R, R)); oc = np.ones((R, R))
C_MAL, C_COU, C_TPR, C_REF, C_LIN = np.array([.052, .062, .070]), np.array([.060, .058, .054]), np.array([.021, .024, .027]), np.array([.038, .037, .036]), np.array([.12, .17, .18])
def poe(m, c): cor[...] = cor * (1 - m[..., None]) + np.asarray(c) * m[..., None]
luva = ~manga; poe(luva & ~Pal, C_MAL); poe(luva & Pal, C_COU); cam[luva & Pal] = .5; rug[luva & Pal] = .66; rug[luva & ~Pal] = .88
X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; costas = sm(.2, .6, -Nn[..., 2])
# --- costuras na divisa palma/costas: vala, rebordo e linha ---
val = np.exp(-(borda / .55) ** 2); h -= val * .55 * luva; h += np.exp(-((borda - 1.5) / .8) ** 2) * .28 * luva; oc *= 1 - .55 * val * luva
fase = np.where(dd > 0, tt * 24, (Y + X * .35) * .42); pon = (np.abs(borda - 2.3) < .42) * (np.sin(fase * 2 * math.pi) > -.35) * luva; pon = nd.gaussian_filter(pon.astype(float), .6); h += pon * .3; poe(np.clip(pon * 1.3, 0, 1) * (~Pal), C_LIN); poe(np.clip(pon * 1.3, 0, 1) * Pal * .8, C_LIN * .8)
def linha(dist, compr, larg=.42, passo=3.2, cort=C_LIN, m=1.): # pesponto em volta de uma forma
    p = (np.abs(dist) < larg) * (np.sin(compr / passo * 2 * math.pi) > -.35) * m; p = nd.gaussian_filter(p.astype(float), .6); h[...] += p * .28; h[...] -= np.exp(-(dist / 1.1) ** 2) * .12 * m; poe(np.clip(p * 1.3, 0, 1), cort)
# --- gomos de borracha nas costas dos dedos ---
for i, (t0, t1, al) in enumerate(((.27, .80, 1.1), (.24, .78, .9))):
    q = tt - i; dy = np.maximum(t0 - q, q - t1) * 38; dx = (ca - .66) * 8.5; sd = np.where((dx > 0) & (dy > 0), np.hypot(dx, dy), np.maximum(dx, dy)) - 1.2 * 0; m = (dd > 1) & luva & (tt > -.1); k = sm(.5, -.9, sd) * m; h += k * al; w = sm(.25, -.25, sd) * m; poe(w, C_TPR); rug = rug * (1 - w) + .5 * w; cam = np.where(w > .5, .5, cam); fo = fo * (1 - w) + .35 * w; ri = np.clip(np.cos((q - (t0 + t1) / 2) * 38 / 3.4 * 2 * math.pi), 0, 1) ** 2 * sm(-1., -2., sd) * m; h -= ri * .5; oc *= 1 - .35 * np.exp(-(np.maximum(sd, 0) / .9) ** 2) * m * (1 - w)
q = tt - 1; dy = np.maximum(.2 - q, q - .8) * 34; dx = (ca - .72) * 9.5; sd = np.maximum(dx, dy); m = (dd == 1) & luva; w = sm(.25, -.25, sd) * m; h += sm(.5, -.9, sd) * m * .9; poe(w, C_TPR); rug = rug * (1 - w) + .5 * w; fo = fo * (1 - w) + .35 * w
# --- barra dos nos ---
s = np.full((R, R), 9.); 
for i in range(2, 6): p = OP[4 + (i - 1) * 3] * 1000; s = np.minimum(s, (np.sqrt(((X - p[0]) / 9.9) ** 2 + ((Y - p[1] + 3) / 12.6) ** 2) - 1) * 10)
m = costas * luva * (dd == 0) + costas * luva * (dd > 1) * (tt < .12); w = sm(.3, -.3, s) * np.clip(m, 0, 1); poe(w, C_TPR); rug = rug * (1 - w) + .46 * w; cam = np.where(w > .5, .5, cam); fo = fo * (1 - w) + .3 * w; h += sm(.6, -2.2, s) * np.clip(m, 0, 1) * 1.2; h -= np.exp(-((s + 3.6) / .7) ** 2) * .45 * w; oc *= 1 - .4 * np.exp(-(np.maximum(s, 0) / 1.4) ** 2) * m * (1 - w)
# painel das costas: moldura costurada e gomos de ventilacao
p2, p5 = OP[7] * 1000, OP[16] * 1000; cx = (p2[0] + p5[0]) / 2; u = (X - cx - (Y - 40) * .06) / 26; v = (Y - 36) / 20; sd = (np.maximum(np.abs(u), np.abs(v)) + .25 * np.hypot(u, v) - 1.12) * 18; m = costas * luva * (dd == 0); linha(sd, X + Y, m=m); w = sm(.4, -.4, sd + 1.2) * m; poe(w * .55, C_MAL * 1.25)
for k in range(3): r = np.maximum(np.abs(X - cx - (Y - 40) * .06) - 13 + k * 1.5, np.abs(Y - 27 - k * 7.5) - 1.6); q = sm(.5, -.5, r) * m; h += q * .7; poe(q, C_TPR * 1.1); rug = rug * (1 - q) + .5 * q
# --- palma: reforcos de camurca com pesponto duplo ---
pm = Pal & luva; pol = OP[4] * 1000; r1 = np.hypot((X - 24) / 1.25, (Y - 62) / .9) - 21; r2 = np.hypot((X + 20) / .95, (Y - 26) / 1.5) - 17
for r in (r1, r2): w = sm(.3, -.3, r) * pm * (dd < 2); h += sm(.4, -.4, r) * pm * (dd < 2) * .45; poe(w, C_REF); rug = rug * (1 - w) + .9 * w; linha(r + 1.6, X * 1.2 - Y, m=w); linha(r + 3.2, X * 1.2 - Y, m=w)
# pontas dos dedos: tecido para tela, sem costura grossa
w = sm(2.45, 2.6, tt) * pm * (dd > 0); poe(w * .8, C_REF * .8); rug = rug * (1 - w) + .72 * w; h -= np.exp(-((tt - 2.5) / .025) ** 2) * .3 * pm * (dd > 0)
# vincos de dobra nas juntas
for j in (0.02, 1.0, 2.0):
    for o_ in (-.09, 0, .085): h -= np.exp(-((tt - j - o_) / .022) ** 2) * (.42 if o_ == 0 else .26) * luva * (dd > 0) * np.where(Pal, 1, .8) * (1 - .75 * (fo < .5)); oc *= 1 - .22 * np.exp(-((tt - j - o_) / .03) ** 2) * luva * (dd > 0)
rz = ruido3(P, .05, 1, 2); h += (nd.gaussian_filter(np.clip(1 - np.abs(rz) * 1.3, 0, 1) ** 2., .9 / MMT) * .6 - .1) * luva * np.where(dd == 0, 1., .55) * fo # rugas soltas
# --- tira de pulso com fecho ---
py = Y + 6; w = sm(9.4, 8.9, np.abs(py)) * luva; h += sm(10, 9, np.abs(py)) * 1.2 * luva; poe(w, C_REF * .9); cam = np.where(w > .5, 1, cam); rug = rug * (1 - w) + .85 * w; linha(np.abs(py) - 7.6, X + Z, m=w); ab = sm(.4, -.4, np.maximum(np.abs(X + 6) - 15, np.abs(py) - 7.0)) * costas * luva; h += ab * .9; poe(ab, C_TPR * 1.3); rug = rug * (1 - ab) + .55 * ab; linha(np.maximum(np.abs(X + 6) - 13, np.abs(py) - 5.4), X + Y, m=ab); oc *= 1 - .5 * np.exp(-((np.abs(py) - 10.2) / 1.2) ** 2) * luva
q = sm(.3, -.3, np.maximum(np.abs(X + 6) - 5.5, np.abs(py) - 2.6)) * costas * luva; poe(q, [.33, .36, .36]) # etiqueta
# --- MANGA ---
S, cv, svv, uu = (O2[..., i] for i in range(4)); i2 = nd.distance_transform_edt(~M2, return_indices=True)[1]; S, cv, svv = (k[i2[0], i2[1]] for k in (S, cv, svv)); an = np.arctan2(svv, cv) % (2 * math.pi)
# cor da manga NAO e cor: R = claro/escuro (.5 = tinta pura), G = mancha (0, .5, 1 = primeira, segunda e terceira tinta do time), B = linha da costura. As tintas entram no jogo (uniforme uManga)
sm_ = S / 1000; H = dobras(sm_, an, LA); Vn = vincos(sm_, an, LA); q3 = np.stack([np.cos(an) * 45, np.sin(an) * 45, S], -1); r3 = ruido3(q3, .05, 9); r4 = ruido3(q3 * [1, 1, .55], .028, 33, 4); LAm = LA * 1000
hm = Vn * 1.15 + H * .22 + r3 * .12; som = np.clip((nd.gaussian_filter(H, 9) - H) * .16 + (nd.gaussian_filter(Vn, 7) - Vn) * .34, -.35, .6) # vale escurece, crista desbota
sh = .5 * (1 - som) * (1 + .10 * np.clip(r3, -1.4, 1.4)) * (1 + .10 * np.clip(H / 4, -1, 1)); lnh = np.zeros((R, R)); oc_ = np.clip(1 - np.clip(som, 0, 1) * 1.05, .3, 1)
man = np.clip(.5 * sm(.25, .33, r4) + .5 * sm(.95, 1.03, r4), 0, 1) # manchas de borda firme
def pes(dist, ph, passo=3.4, larg=.42, m=1.): # pesponto da manga
    global hm, lnh
    p = (np.abs(dist) < larg) * (np.sin(ph / passo * 2 * math.pi) > -.35) * m; p = nd.gaussian_filter(p.astype(float), .55); hm = hm + p * .34; lnh = np.maximum(lnh, np.clip(p * 1.35, 0, 1))
def vala(dist, f=.55, l=.8, m=1.):
    global hm, oc_
    hm = hm - np.exp(-(dist / l) ** 2) * f * m; oc_ = oc_ * (1 - .45 * np.exp(-(dist / (l * 1.5)) ** 2) * m)
RA = 45. # raio medio, mm por radiano
for a0 in (4.35, 1.05): # duas costuras ao longo do braco, com pano franzido dos dois lados
    d_ = ((an - a0 + math.pi) % (2 * math.pi) - math.pi) * RA; vala(d_, .7, .8); pes(d_ - 2.2, S); pes(d_ + 2.2, S) if a0 > 2 else None; hm = hm + np.exp(-(d_ / 9.) ** 2) * .42 * np.sin(S / 8.2 * 2 * math.pi + np.sin(S * .11) * 1.5) * sm(38, 46, S)
# punho: barra dobrada com dois pespontos e aba de velcro
ba = sm(37.5, 36.5, S); hm = hm * (1 - ba * .8) + ba * (.9 - .12 * np.cos(S / 1.9 * 2 * math.pi)); vala(S - 37.8, .9, 1.); pes(S - 34.2, an * RA, m=1.); pes(S - 14.5, an * RA, m=1.); sh = sh * (1 - .10 * ba)
dv = ((an - 2.55 + math.pi) % (2 * math.pi) - math.pi) * 34; ab = np.maximum(np.abs(dv) - 24, np.abs(S - 24.5) - 8.6); abm = sm(.5, -.5, ab); hm = hm + abm * 1.5; vala(ab, .8, 1.); pes(ab + 2.2, dv + S); sh = sh * (1 - .16 * abm); xx = np.maximum(np.abs(dv - 13) - 6, np.abs(S - 24.5) - 5); pes(np.minimum(np.abs(xx), np.minimum(np.abs(dv - 13 - (S - 24.5)), np.abs(dv - 13 + (S - 24.5))) + 99 * (xx > 0)), dv + S, m=(xx < .6))
# reforco do cotovelo: chapa costurada em volta, do lado de fora
de = ((an - math.pi + math.pi) % (2 * math.pi) - math.pi) * RA; ref = (np.sqrt((de / 46) ** 2 + ((S - LAm) / 74) ** 2) - 1) * 50 + .10 * np.abs(de); rm = sm(.5, -.5, ref); hm = hm + rm * .8; vala(ref, .7, .9); pes(ref + 2.4, de + S); pes(ref + 5.6, de + S); sh = sh * (1 - .13 * rm)
cor_m = np.stack([np.clip(sh, .05, 1), man * (1 - rm) + .5 * rm, lnh], -1); cor[manga] = cor_m[manga]; h[manga] = hm[manga]; rug[manga] = (.9 - .10 * np.clip(H / 5, 0, 1))[manga]; cam[manga] = 1.; fo[manga] = np.where((S > 38), 1., .75)[manga]; oc[manga] = (oc_ * (1 - .3 * np.exp(-((S - 39.5) / 2.5) ** 2)))[manga]
# --- desgaste e sujeira geral ---
suj = ruido3(np.where(manga[..., None], q3, P), .03, 21); tinta = np.where(manga[..., None], [1., 0., 0.], 1.); cor = cor * (1 + tinta * ((1 + .16 * np.clip(suj, -1.5, 1.5)) * (.86 + .14 * oc) - 1)[..., None]); cor = np.clip(cor, .004, 1)
# altura -> normal; oclusao de fresta
h = nd.gaussian_filter(h, .55); gx = np.gradient(h, axis=1) / MMT; gy = np.gradient(h, axis=0) / MMT; ff = 1.; l = np.sqrt((gx * ff) ** 2 + (gy * ff) ** 2 + 1); nx, ny = -gx * ff / l, -gy * ff / l; cav = np.clip((nd.gaussian_filter(h, 3.5) - h) * .55, 0, .6); oc = np.clip(oc * (1 - cav), .15, 1)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055)
sv8 = lambda im, n: Image.fromarray((np.clip(im, 0, 1)[::-1] * 255 + .5).astype(np.uint8)).save(f'{TMP}/maos_{n}.png')
sv8(srgb(cor), 'c'); sv8(np.stack([nx * .5 + .5, ny * .5 + .5, cam], -1), 'n'); sv8(np.stack([oc, rug, fo], -1), 'm')
# ---- grava malha: braco direito (o esquerdo e espelhado no carregamento) ----
V = np.concatenate([C1[T1].reshape(-1, 3), Vm[T2].reshape(-1, 3)]); N = np.concatenate([N1[T1].reshape(-1, 3), N2[T2].reshape(-1, 3)]); U = np.concatenate([U1.reshape(-1, 2), U2.reshape(-1, 2)]); W = np.concatenate([W1[T1].reshape(-1, 19), W2[T2].reshape(-1, 19)])
jo = np.argsort(-W, 1)[:, :4]; we = np.take_along_axis(W, jo, 1); we /= np.maximum(we.sum(1, keepdims=True), 1e-6)
ch = np.concatenate([np.round(V * 1e5), np.round(N * 80), np.round(U * 16384)], 1).astype(np.int64); _, i0, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
with open(TMP + '/maos.bin', 'wb') as f:
    for x, ty in ((V[i0], '<f4'), (N[i0], '<f4'), (np.stack([U[i0, 0], 1 - U[i0, 1]], 1), '<f4'), (jo[i0], '<f4'), (we[i0], '<f4'), (inv, '<u4')): f.write(x.astype(ty).tobytes())
OSS = ['braco', 'ante', 'torce', 'mao'] + [f'd{i}{j}' for i in range(1, 6) for j in range(1, 4)]
json.dump({'verts': len(i0), 'ind': len(inv), 'uvm': AT, 'manga': 1 - (yb - 4) / R, 'ossos': [{'n': OSS[i], 'pai': int(g['OI'][i]), 'p': np.round(OP[i], 6).tolist(), 'r': np.round(OR[i], 6).tolist()} for i in range(19)], 'pontas': np.round(PT, 6).tolist()}, open(TMP + '/maos.json', 'w')); print('braco tri', len(inv) // 3, 'vert', len(i0), 'mm/texel %.2f' % MMT)
