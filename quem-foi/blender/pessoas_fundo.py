"""Cenarios desfocados atras dos retratos: um para cada pessoa (imagem em numpy, sem foto)."""
from pessoas_base import *
def fundo_img(k):
    from scipy.ndimage import gaussian_filter as gf
    n = dados(500 + k); W, H = 600, 800; cl = A(lin(COR[k])); y, x = np.mgrid[0:H, 0:W] / H; cx = W / H / 2; q = A([1., .52, .17]); I = np.zeros((H, W, 3)) + cl * .030 + .002
    S = lambda c: c.astype(float); ret = lambda x0, x1, y0, y1: S((x > x0) & (x < x1) & (y > y0) & (y < y1)); bor = lambda m, s, cor, f=1.: gf(m, s)[..., None] * A(cor) * f; disco = lambda a, b, r: 1 - suave(r * .92, r * 1.08, np.hypot(x - a, y - b)); halo = lambda a, b, r: np.exp(-(((x - a) ** 2 + (y - b) ** 2) / r ** 2))
    def bokeh(m, cor, y0=.03, y1=.6, r0=.010, r1=.026, f=.12):
        t = np.zeros((H, W, 3))
        for _ in range(m): a, b, r, c = n.uniform(0, W / H), n.uniform(y0, y1), n.uniform(r0, r1), n.uniform(.02, f); d = np.hypot(x - a, y - b); t += (c * (1 - suave(r * .9, r * 1.12, d)) * (.75 + .25 * suave(r * .5, r, d)))[..., None] * A(cor)
        return t
    def janela(a, b, w, h, cor=(.035, .07, .12), nx=2, ny=3):
        m = ret(a - w / 2, a + w / 2, b, b + h); u, v = (x - a + w / 2) / w * nx % 1, (y - b) / h * ny % 1; return bor(m * S(np.abs(u - .5) < .46) * S(np.abs(v - .5) < .46), 9, cor)
    def abajur(a, b, cor=q, f=1., t=1.): m = S((np.abs(x - a) < (.045 + (y - b) * .35) * t) & (y > b) & (y < b + .11 * t)); return bor(m, 9, cor, .75 * f) + bor(m, 60, cor, .7 * f)
    listra = lambda f=95, k_=.32: (1 + k_ * np.sign(np.sin(x * f)))[..., None]; cortina = lambda f, k_=.6, t=3.: (1 + k_ * np.sin(x * f + .8 * np.sin(x * 23) + y * t * np.sin(x * 9)))[..., None]; I += cl * .10 * np.exp(-(((x - cx) / .30) ** 2 + ((y - .36) / .30) ** 2))[..., None]; m_ = q * .6 + cl * .6
    if k == 2: I = gf(I * listra(), (5, 5, 0)) + janela(cx - .24, .06, .23, .44) + abajur(cx + .27, .36) + bokeh(15, m_)
    elif k == 0:                                            # salao: lareira, quadro dourado, luar
        I = gf(I * listra(70, .22), (6, 6, 0)) * 1.1 + janela(cx - .30, .03, .16, .50, (.05, .085, .15), 2, 4); f = ret(cx + .17, cx + .37, .08, .34) - ret(cx + .195, cx + .345, .11, .31); I += bor(f, 8, (.55, .32, .10), .55) + bor(ret(cx + .195, cx + .345, .11, .31), 9, cl, .05); I += halo(cx + .33, .66, .20)[..., None] * A([1., .36, .08]) * .30 + halo(cx + .33, .62, .07)[..., None] * A([1., .5, .15]) * .5 + bokeh(9, (1., .5, .2), .45, .75, .006, .016, .2)
    elif k == 1:                                            # biblioteca: estantes e luminaria verde
        t = np.zeros((H, W, 3))
        for l in range(5):
            a = -.01; yb = .17 + l * .155
            while a < W / H: w, h = n.uniform(.010, .026), n.uniform(.085, .125); c = [(.10, .035, .02), (.03, .09, .05), (.12, .08, .03), (.03, .05, .09), (.09, .02, .025)][n.integers(5)]; t += ret(a, a + w * .9, yb - h, yb)[..., None] * A(c) * n.uniform(.5, 1.3); a += w
            t += ret(0, 1, yb, yb + .012)[..., None] * A([.09, .045, .02])
        I = I * .7 + gf(t, (7, 7, 0)) * .75; I += abajur(cx - .27, .40, (.25, 1., .45), .8, 1.1) + halo(cx - .27, .56, .10)[..., None] * q * .22 + bokeh(6, m_)
    elif k == 3:                                            # tenda: panos, lanternas e estrelas
        I = gf((I + cl * .035) * cortina(52, .75), (7, 7, 0)) * 1.15
        for a, b, r in ((cx - .30, .22, .030), (cx + .29, .13, .036), (cx + .34, .40, .024), (cx - .22, .47, .020)): I += (disco(a, b, r) * .55)[..., None] * A([1., .55, .2]) + halo(a, b, r * 3.2)[..., None] * A([1., .42, .25]) * .22 + bor(ret(a - .002, a + .002, 0, b - r), 2, (.3, .2, .1), .3)
        I += bokeh(26, (.9, .6, 1.), .02, .55, .004, .012, .16)
    elif k == 4:                                            # cabine: escotilha com luar no mar e lampiao
        I = gf(I * (1 + .28 * np.sign(np.sin(y * 62)))[..., None], (6, 6, 0)); a, b = cx - .24, .25; d = np.hypot(x - a, y - b); I += bor(S(d < .125), 7, (.06, .13, .19)) + bor(S((d > .125) & (d < .155)), 6, (.55, .33, .10), .45) + bor(S((d < .12) & (y > b + .03)), 7, (.01, .05, .07)) + (disco(a + .035, b - .045, .024) * .32)[..., None] * A([.8, .9, 1.]) + bor(S((np.abs(x - a - .035) < .018) & (y > b + .035) & (d < .12)), 7, (.3, .4, .45), .5); I += abajur(cx + .28, .24, (1., .55, .18), .9, .85) + bor(ret(cx + .277, cx + .283, 0, .24), 3, (.4, .25, .1), .5) + bokeh(7, m_)
    elif k == 5:                                            # garagem: bandeira quadriculada, neon e farois
        I = I * .9; u, v = x * 15 + .6 * np.sin(y * 9), y * 15 + .5 * np.sin(x * 11); I += bor(ret(0, cx - .13, .05, .44) * S((np.floor(u) + np.floor(v)) % 2 == 0), 8, (.24, .22, .21)); I += bor(ret(cx + .14, cx + .40, .10, .118), 6, (1., .09, .06), 2.2) + bor(ret(cx + .14, cx + .40, .10, .118), 50, (1., .09, .06), 2.6) + bor(ret(cx + .18, cx + .40, .17, .188), 6, (1., .5, .2), 1.6)
        for e in (.20, .37): I += (disco(cx + e, .50, .030) * .8)[..., None] * A([1., .82, .55]) + halo(cx + e, .50, .10)[..., None] * A([1., .7, .4]) * .28
        I += bokeh(9, (1., .35, .2))
    elif k == 6:                                            # estufa a noite: vidraca, folhagem e lampiao amarelo
        I = I * .5 + gf(np.ones((H, W)) * (.5 + .5 * np.cos(y * 3)), 9)[..., None] * A([.020, .050, .045]); I += janela(cx, -.02, .80, .70, (.030, .075, .080), 6, 5); t = np.zeros((H, W))
        for _ in range(46): a, b, r, g = n.choice([n.uniform(-.02, .24), n.uniform(.51, .77)]), n.uniform(.12, .85), n.uniform(.05, .11), n.uniform(0, 6.28); c, s = math.cos(g), math.sin(g); u, v = (x - a) * c + (y - b) * s, -(x - a) * s + (y - b) * c; m = S(np.abs(v) < .30 * r * np.sqrt(np.clip(1 - (u / r) ** 2, 0, 1))); t = np.where(m > 0, n.uniform(.3, 1.2), t)
        I = I * (1 - gf(S(t > 0), 7) * .8)[..., None] + gf(t, 7)[..., None] * A([.018, .070, .020]); I += abajur(cx - .28, .20, (1., .72, .2), .85, .8) + bokeh(12, (.9, 1., .35), .1, .6, .004, .010, .22)
    elif k == 7:                                            # palco: cortina de veludo, canhao de luz e ribalta
        I = gf((I + cl * .05) * cortina(60, .8, 1.5), (7, 7, 0)) * 1.1; a = (x - cx) + (y + .1) * .42; I += (np.exp(-(a / (.05 + .11 * (y + .1))) ** 2) * (1 - suave(.2, .95, y)) * .17)[..., None] * A([1., .75, .8]); a = (x - cx) - (y + .1) * .52; I += (np.exp(-(a / (.04 + .10 * (y + .1))) ** 2) * (1 - suave(.2, .95, y)) * .10)[..., None] * A([1., .6, .9])
        for i in range(9): I += (disco(.02 + i * .091, .615 + .004 * (i % 2), .016) * .50)[..., None] * A([1., .68, .38])
        I += bokeh(20, (1., .62, .8), .02, .5, .004, .014, .14)
    I = np.maximum(I, 0) * (1 - .75 * suave(.45, 1.05, y))[..., None] * (1 - .45 * suave(.22, .5, np.abs(x - cx)))[..., None]; m = bpy.data.images.new('fundo', W, H, float_buffer=True, is_data=True); m.pixels.foreach_set(np.dstack([I[::-1], np.ones((H, W))]).astype(np.float32).ravel()); m.pack(); return m
if __name__ == '__main__':                                 # conferencia: todos lado a lado
    from PIL import Image
    T = Image.new('RGB', (1200, 800))
    for k in range(8): m = fundo_img(k); a = np.empty(600 * 800 * 4, np.float32); m.pixels.foreach_get(a); a = a.reshape(800, 600, 4)[::-1, :, :3]; a = np.clip(a * 1.6, 0, 1) ** (1 / 2.2); T.paste(Image.fromarray((a * 255).astype(np.uint8)).resize((300, 400)), (k % 4 * 300, k // 4 * 400))
    T.save(SAI + 'fundos.png')
