"""Uso: python3 pessoas.py retrato|passos <k> <escala> <amostras> [saida] [quadros]. Retrato final: escala 2, 200 amostras."""
import sys, time
from pessoas_elenco import *
from pessoas_homens import *
def fundo_img(k, f):
    """fundo desfocado: sala escura na cor da pessoa, luz de abajur, janela de chuva e manchas de luz fora de foco"""
    from scipy.ndimage import gaussian_filter as gf
    n = dados(500 + k); W, H = 600, 800; cl = A(lin(COR[k])); y, x = np.mgrid[0:H, 0:W] / H; x0 = W / H / 2; I = np.zeros((H, W, 3)); I += cl * .030 + .002
    I += cl * .10 * np.exp(-(((x - x0) / .30) ** 2 + ((y - .36) / .30) ** 2))[..., None]; I *= (1 + .32 * np.sign(np.sin(x * 95)) * 1.)[..., None]; I = gf(I, (5, 5, 0))
    lado = 1 if k % 2 else -1; jx = x0 + lado * .24; J = ((np.abs(x - jx) < .115) & (y > .06) & (y < .50)).astype(float); J *= (np.abs(x - jx) > .006) & (np.abs(((y - .06) % .147) - .0735) < .068); I += gf(J, 9)[..., None] * A([.035, .07, .12]); ax = x0 - lado * .27
    ab = ((np.abs(x - ax) < .045 + (y - .36) * .35) & (y > .36) & (y < .47)).astype(float); I += gf(ab, 9)[..., None] * A([1., .52, .17]) * .75 + gf(ab, 60)[..., None] * A([1., .5, .16]) * .7
    for _ in range(15): bx, by, r, c = n.uniform(0, W / H), n.uniform(.03, .6), n.uniform(.010, .026), n.uniform(.02, .12); d = np.hypot(x - bx, y - by); I += (c * (1 - suave(r * .9, r * 1.12, d)) * (.75 + .25 * suave(r * .5, r, d)))[..., None] * (A([1, .55, .2]) * .6 + cl * .6)
    I *= (1 - .75 * suave(.45, 1.05, y))[..., None] * (1 - .55 * suave(.22, .5, np.abs(x - x0)))[..., None]; m = bpy.data.images.new('fundo', W, H, float_buffer=True, is_data=True); m.pixels.foreach_set(np.dstack([I[::-1], np.ones((H, W))]).astype(np.float32).ravel()); m.pack(); return m
def fundo_retrato(k, c, larg):
    m = bpy.data.materials.new('fundo'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = No(m); uv = a.n('UVMap'); im = a.n('TexImage', {'Vector': uv.outputs[0]}, image=fundo_img(k, None)); e = a.n('Emission', {'Color': im.outputs[0], 'Strength': 1.}); o_ = a.n('OutputMaterial', {0: e.outputs[0]}); y = .9; w = larg * (2.6 + y) / 2.6 * .5 * 1.06; h = w * 4 / 3; cz = -larg * 4 / 3 * .18 - .035
    P, F = grade(A([[(-w, 0, -h), (w, 0, -h)], [(-w, 0, h), (w, 0, h)]]), False); o = malha('fundo', P, F, m); o.location = c + A([0, y, cz]); u = o.data.uv_layers.new(name='uv'); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
def luzes(c, cor, k=1.):
    """chave quente de lado, recorte forte atras dos dois lados, enchimento fraco na cor da pessoa"""
    cl = A(lin(cor)); cl = cl / cl.max(); luz(c + A([-.95, -1.05, .70]), c, 27 * k, .38, (1, .86, .70)); luz(c + A([1.3, -1.2, -.15]), c, 3.2 * k, 1.2, tuple(.45 + .55 * cl)); luz(c + A([.85, .75, .55]), c + A([0, 0, -.02]), 62 * k, .28, (1, .74, .45)); luz(c + A([-.95, .75, .35]), c, 46 * k, .28, tuple(.35 + .65 * cl))
    luz(c + A([-.16, -1.9, .30]), c, 2.2 * k, .12, (1, .97, .92))       # brilho nos olhos
def retrato(k, esc, spp, sai):
    limpa(); S = cena(int(480 * esc), int(640 * esc), spp, exp=.15, quique=8); mundo(tuple(.03 + .04 * x for x in lin(COR[k])), .5); t = time.time(); c, larg = globals()['ret' + str(k)](); print('montagem', round(time.time() - t, 1))
    fundo_retrato(k, c, larg); luzes(c, COR[k]); D = 2.6; alt = larg * 640 / 480; cz = c[2] - alt * .18; o = camera((c[0], c[1] - D, cz + .10), (c[0], c[1], cz)); o.data.sensor_fit = 'HORIZONTAL'; o.data.lens = 36 * D / larg; o.data.dof.use_dof = True; o.data.dof.focus_distance = D - .12; o.data.dof.aperture_fstop = o.data.lens / 42.; grava(sai); print('total', round(time.time() - t, 1))
def ret2():
    p, sims, x = genaro('retrato'); q = Pose(p.J); genaro_colher(p, x); q.gira('spine03', (0, 0, 1), 6).gira('neck02', (0, 0, 1), -8).gira('head', (0, 1, 0), 5).gira('head', (1, 0, 0), 2); o = q.ponto('upperarm01.R', p.J['upperarm01.R'][0]); u = q.ponto('upperarm01.L', p.J['upperarm01.L'][0])
    q.braco('R', o + A([-.10, -.30, -.10]), (-1, .1, -1), mao=(.45, -.9, .35), palma=(.85, .45, -.1)); q.dedos('R', (78, 82, 86, 90), (38, 30, 35)); q.braco('L', na_frente(x['r'], .135, x['qz'] + .29, .042), (1, .4, -.4), mao=(-1, -.36, -.10), palma=(-.3, 1, -.1)); q.dedos('L', (16, 18, 20, 24), (8, 10, 12), 5)
    retrato_pose(p, q, sims, dobra=.8, tensao=14, cresce=.02); f = p.olho; return q.ponto('head', (f['L'][0] + f['R'][0]) / 2 + A([0, .09, -p.re * .9])), .92
# ===== folha de passos =====
ELEV = float(os.environ.get('ELEV', 38))
JEITO = {1: dict(passo=.46, sobe=.075, ginga=.010, braco=20, abre=.11, lado=6, rola=1.5, coisa='maleta'), 4: dict(passo=.38, sobe=.07, ginga=.030, braco=22, abre=.15, lado=6, rola=5),
    2: dict(passo=.36, sobe=.07, ginga=.028, braco=24, abre=.16, lado=7, rola=5)}      # modo de andar de cada um
def parada(p, j, resp=0.):
    q = Pose(p.J); q.desl = A([0, 0, -.012 + .004 * resp]); a = j.get('abre', .1); q.gira('spine02', (1, 0, 0), -1.2 * resp).gira('neck02', (1, 0, 0), -5).gira('head', (1, 0, 0), -j.get('olha', 12) + resp)
    for l, e in (('L', 1), ('R', -1)):
        b = p.J['upperleg01.' + l][0]; h = p.J['foot.' + l][0]; q.membro('upperleg01.' + l, 'lowerleg01.' + l, h, A([b[0] * 1.02, h[1], h[2]]), (e * .15, -1, 0)); q.faz(); q.mundo('foot.' + l, rot((0, 0, 1), math.radians(e * 10)) @ q.qpai('foot.' + l).T)
        o = q.ponto('upperarm01.' + l, p.J['upperarm01.' + l][0]); L = np.linalg.norm(p.J['lowerarm01.' + l][0] - p.J['upperarm01.' + l][0]) + np.linalg.norm(p.J['wrist.' + l][0] - p.J['lowerarm01.' + l][0]); q.braco(l, o + A([e * a, -.06, -L * .955 + .004 * resp]), (e * .5, 1, 0), mao=(-e * .05, -.25, -1), palma=(-e, .25, 0)); q.dedos(l, (22, 26, 30, 34), (12, 14, 16))
    return q
def andando(p, j, f):
    """f = 0..1 no ciclo; passada com apoio, impulso e balanco"""
    q = Pose(p.J); S = j.get('passo', .34); H = j.get('sobe', .07); ap = .58; w = 2 * math.pi * f; g = j.get('ginga', .012); Lp = np.linalg.norm(p.J['lowerleg01.L'][0] - p.J['upperleg01.L'][0]) + np.linalg.norm(p.J['foot.L'][0] - p.J['lowerleg01.L'][0]); q.desl = A([g * math.sin(w), 0, -.004 - (Lp - math.sqrt(Lp ** 2 - (S / 2) ** 2) + j.get('pula', .004)) * (.5 + .5 * math.cos(2 * w))]); q.R['root'] = rot((0, 0, 1), math.radians(-j.get('lado', 6) * math.cos(w))) @ rot((0, 1, 0), math.radians(j.get('rola', 2) * math.sin(w))); q.gira('spine03', (1, 0, 0), j.get('inclina', 3)).gira('spine02', (0, 0, 1), j.get('lado', 6) * 1.7 * math.cos(w)).gira('spine02', (0, 1, 0), -j.get('rola', 2) * .8 * math.sin(w)); q.gira('neck02', (0, 0, 1), -j.get('lado', 6) * .7 * math.cos(w)).gira('neck02', (1, 0, 0), -j.get('inclina', 3) * .8 - 5).gira('head', (1, 0, 0), -j.get('olha', 12)); q.faz()
    for l, e, d in (('L', 1, 0.), ('R', -1, .5)):
        u = (f + d) % 1; h = p.J['foot.' + l][0]
        if u < ap: v = u / ap; y = -S / 2 + S * v; inc = -16 * (1 - suave(0, .18, v)) + 34 * suave(.62, 1, v); z = .045 * suave(.62, 1, v) + .01 * (1 - suave(0, .18, v))
        else: v = (u - ap) / (1 - ap); y = S / 2 - S * suave(0, 1, v); z = .045 * (1 - v) ** 2 + H * math.sin(math.pi * v) + .01 * v; inc = 34 * (1 - suave(0, .55, v)) - 16 * suave(.5, 1, v)
        t = A([h[0] * j.get('junta', .85), h[1] + y, h[2] + z]); q.membro('upperleg01.' + l, 'lowerleg01.' + l, h, t, (e * .12, -1, 0)); q.mundo('foot.' + l, rot((1, 0, 0), math.radians(inc)) @ rot((0, 0, 1), math.radians(e * 7)) @ q.qpai('foot.' + l).T); q.faz()
        c = math.cos(2 * math.pi * (f + d)) * j.get('braco', 28); o = q.ponto('upperarm01.' + l, p.J['upperarm01.' + l][0]); L1 = np.linalg.norm(p.J['lowerarm01.' + l][0] - p.J['upperarm01.' + l][0]); L2 = np.linalg.norm(p.J['wrist.' + l][0] - p.J['lowerarm01.' + l][0]); a1 = math.radians(c); a2 = a1 - math.radians(16 + .5 * max(0, -c) + .25 * j.get('braco', 28)); ab = j.get('abre', .1); k = o + A([e * ab * .55, L1 * math.sin(a1), -L1 * math.cos(a1)]); m = k + A([e * ab * .25, L2 * math.sin(a2), -L2 * math.cos(a2)]); q.braco(l, m, (e * .35, 1, .2), mao=uni(m - k) + A([0, 0, -.1]), palma=(-e, .15, 0)); q.dedos(l, (30, 34, 38, 42), (16, 16, 18))
    return q
def pensa(p, j, r):
    q = parada(p, j, r); q.gira('head', (1, 0, 0), 4).gira('head', (0, 1, 0), 7 + 2 * r).gira('neck02', (0, 0, 1), 10); c = q.ponto('head', p.queixo); q.braco('L', c + A([.05, -.085, -.095]), (.8, .1, -1), mao=(-.5, .1, .8), palma=(0, 1, .1)); q.dedos('L', (20, 75, 85, 90), (-4, 8, 10)); o = q.ponto('upperarm01.R', p.J['upperarm01.R'][0]); q.braco('R', A([.06, q.ponto('spine02', p.J['spine02'][0])[1] - p.frente - .07, o[2] - .30]), (-1, .2, -.4), mao=(1, -.1, .15), palma=(0, 1, 0)); q.dedos('R', 20); return q
def aponta(p, j, r):
    q = parada(p, j, r); q.gira('spine02', (0, 0, 1), 10).gira('neck02', (0, 0, 1), 10).gira('head', (0, 1, 0), -3); o = q.ponto('upperarm01.L', p.J['upperarm01.L'][0]); q.braco('L', o + A([.9, -.55, .10 + .02 * r]), (.2, .4, -1), mao=(1, -.45, .06), palma=(.1, .25, -1)); q.dedos('L', ((2, 2, 2), (80, 90, 80), (84, 92, 80), (86, 92, 80)), (30, 30, 30)); q.braco('R', A([-abs(p.J['pelvis.R'][1][0]) - p.quadril, .02, p.J['upperleg01.R'][0][2] + .13]), (-1, .35, 0), mao=(.6, -.7, -.35), palma=(.8, .5, .2)); q.dedos('R', 25); return q
def passos(k, spp, sai, quais, lado=320):
    limpa(); S = cena(lado, lado * 5 // 4, spp, True, .12, 'AgX - Punchy', 6); mundo((.55, .62, .78), .55); t = time.time(); p, sims, x = ELENCO[k]('passos'); j = JEITO.get(k, {}); j.get('coisa') and globals()[j['coisa']](p); V = p.V[:13380]; c = V[(WCAB[:13380] > .9) & (np.abs(V[:, 0]) < .004)]; c = c[c[:, 1] < c[:, 1].mean()]; p.queixo = c[np.argmin(c[:, 2])]; tr = V[np.abs(V[:, 2] - p.J['spine02'][0][2]) < .05]; p.frente = p.J['spine02'][0][1] - tr[np.abs(tr[:, 0]) < .2][:, 1].min(); p.quadril = .05
    if sims: assenta_pose(p, parada(p, j), sims, passos=18, assenta=16, cresce=.01)
    print('montagem', round(time.time() - t, 1)); e = math.radians(ELEV); px = (p.total * math.cos(e) + .16 * math.sin(e)) / 150; cima = A([0, math.sin(e), math.cos(e)]); tr = A([0, -math.cos(e), math.sin(e)]); al = cima * 80 * px; camera(al + tr * 8, al, orto=200 * px)
    c = A([0, 0, p.alt * .55]); luz(c + A([-2.0, -1.6, 3.2]), c, 260, 1., (1, .93, .82)); luz(c + A([2.6, -2.4, 1.4]), c, 60, 2., (.75, .85, 1)); luz(c + A([1.2, 2.4, 2.4]), c, 170, 1., (1, .9, .8)); luz(c + A([-2.2, 2., 1.4]), c, 60, 1., (.7, .85, 1))
    for l, f in quais:
        q = andando(p, j, f / 8) if l < 3 else parada(p, j, math.sin(f / 4 * 2 * math.pi)) if f < 4 else pensa(p, j, f - 4) if f < 6 else aponta(p, j, f - 6); G = q.faz(); ang = (0, 90, 180, 0)[l] + j.get('vira', 0) * (l in (0, 3)); M = np.eye(4); M[:3, :3] = rot((0, 0, 1), math.radians(ang)); q.G = np.einsum('ij,bjk->bik', M, G); [pc.posa(q.G) for pc in p.pecas]; bpy.context.view_layer.update(); grava(f'{sai}/p{k}_{l}{f}.png')
    print('total', round(time.time() - t, 1))
ELENCO = {1: ramiro, 2: genaro, 4: nestor}
if __name__ == '__main__':
    modo, k = sys.argv[1], int(sys.argv[2]); esc, spp = float(sys.argv[3]), int(sys.argv[4]); sai = sys.argv[5] if len(sys.argv) > 5 else SAI + f'{modo}{k}.png'; os.makedirs(SAI, exist_ok=True)
    if modo == 'retrato': retrato(k, esc, spp, sai)
    else: d = sys.argv[5] if len(sys.argv) > 5 else SAI + 'quadros'; os.makedirs(d, exist_ok=True); q = [(int(a[0]), int(a[1])) for a in sys.argv[6].split(',')] if len(sys.argv) > 6 else [(l, f) for l in range(4) for f in range(8)]; passos(k, spp, d, q, int(160 * esc))
