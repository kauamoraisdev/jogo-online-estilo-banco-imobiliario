"""Costura fina: lapela, camisa, gravata, oculos, chapeu, botao dourado, luva, calcado de salto, joias."""
from pessoas_cabelo import *
def circ(n=12, a=1., b=1.): return [(a * math.cos(x), b * math.sin(x)) for x in np.linspace(0, 2 * math.pi, n, endpoint=False)]
def marcos(p):
    """pontos do rosto em repouso"""
    V = p.V[:13380]; lb = V[MASC()['labio'][:13380] > .9]; nz = V[np.argmin(V[:, 1] + 10 * (np.abs(V[:, 0]) > .01) + 10 * (WCAB[:13380] < .9) + 10 * (np.abs(V[:, 2] - (p.olho['L'][0][2] + lb[:, 2].max()) / 2) > .05))]; c = V[(WCAB[:13380] > .9) & (np.abs(V[:, 0]) < .006) & (V[:, 1] < p.cab[:, 1].mean() - .03)]; return dict(zl=lb[:, 2].max(), zb=lb[:, 2].min(), lx=np.abs(lb[:, 0]).max(), boca=lb.mean(0), nariz=nz, queixo=c[np.argmin(c[:, 2])], zo=p.olho['L'][0][2], xo=p.olho['L'][0][0], topo=V[:, 2].max())
def medida(p, zh, folga=.004):
    """elipse da cabeca na altura zh -> centro y, raio x, raio y"""
    s = p.cab[np.abs(p.cab[:, 2] - zh) < .018]; s = s[np.abs(s[:, 0]) < np.quantile(np.abs(p.cab[p.cab[:, 2] > p.olho['L'][0][2] + p.re][:, 0]), .999) + .004]; return (s[:, 1].max() + s[:, 1].min()) / 2, np.abs(s[:, 0]).max() + folga, np.ptp(s[:, 1]) / 2 + folga
def aba(r, E, D, m, sobe=.005, grossura=.004, nu=12, nv=40, sub=1, frente=1, nome='aba'): P, F = retalho(r, E, D, nu, nv, sobe, frente); return prega(r, malha(nome, P, F, m, sub, grossura, True, 1), P)
def esp(l): return [(-x, z) for x, z in l]
def lapelas(r, m, zn, zv, larg=.07, xv=.004, sobe=.009, bico=.10, linha=None, x0=.064, vivo=None):
    """lapela e gola de paleto, dos dois lados; zv = fundo do decote"""
    for e in (1, -1):
        s = (lambda l: l) if e > 0 else esp; I = [(x0, zn + .012), (x0 * .86, zn - .05), (x0 * .5, (zn + zv) / 2 - .02), (xv, zv)]; O = [(x0 + .022, zn + .010), (x0 + larg * 1.05, zn - bico), (x0 + larg * .85, zn - bico - .035), (xv + .010, zv)]; aba(r, *((s(I), s(O)) if e > 0 else (s(O), s(I))), m, sobe, .005)
        I2 = [(x0 - .006, zn + .022), (x0 - .004, zn - .02), (x0 - .006, zn - .048)]; O2 = [(x0 + .030, zn + .020), (x0 + .052, zn - .022), (x0 + .056, zn - .062)]; aba(r, *((s(I2), s(O2)) if e > 0 else (s(O2), s(I2))), m, sobe + .005, .005)
        if vivo: costura(r, s(O), vivo, .0019, sobe=sobe + .004); costura(r, s(O2), vivo, .0019, sobe=sobe + .010)
        if linha: costura(r, s([(a[0] - .005, a[1]) for a in O]), linha, .0009, sobe=sobe + .0065, ponto=.006)
def peito(r, m, zn, zv, sobe=.003, x0=.072): E = [(-x0, zn + .02), (-x0 * .9, zn - .05), (-x0 * .6, (zn + zv) / 2), (-.008, zv - .01)]; return aba(r, E, esp(E), m, sobe, .003, 14)
def colarinho(p, r, m, zn, folga=.006, alto=.024, asa=True):
    G = abre_gola(anel_pescoco(p, zn - .012, zn + alto * .3, (folga + .004, folga, folga, folga + .002), 48, .035), .10); P, F = grade(G, False); solta(p, 'colarinho', P, F, m, None, 2, .004, 1)
    if asa:
        for s in (lambda l: l, esp): I, O = [(.004, zn - .012), (.016, zn - .034), (.030, zn - .062)], [(.046, zn + .006), (.052, zn - .018), (.046, zn - .046)]; aba(r, *((s(I), s(O)) if s is not esp else (s(O), s(I))), m, .012, .004)
def gravata(r, m, zn, zv, larg=.026, sobe=.010):
    E = [(-.014, zn - .016), (-.010, zn - .046)]; aba(r, E, esp(E), m, sobe + .009, .010, 8, 12, 2); E = [(-.009, zn - .044), (-larg * .7, zn - .10), (-larg, zv - .02)]; aba(r, E, esp(E), m, sobe, .005, 10, 30, 1)
def oculos(p, armacao, lente, R=1.35, grosso=.0026, y=1.42, incl=-4, quadrado=0., z=-.05, fora=.06):
    """aros na frente dos olhos, ponte e hastes ate as orelhas"""
    mk = marcos(p); re = p.re; ps = []; ls = []; cs = {}; or_ = p.V[:13380][MASC()['orelha'][:13380] > .8]; yo = or_[:, 1].min() + .012; zo = np.quantile(or_[:, 2], .93); xo = np.abs(or_[:, 0]).min()
    for l, e in (('L', 1), ('R', -1)):
        c = p.olho[l][0] + A([e * re * fora, -re * y, re * z]); th = np.linspace(0, 2 * math.pi, 48, endpoint=False); q = (1 + quadrado * np.cos(4 * th)); C = np.stack([np.cos(th) * R * re * q, 0 * th, np.sin(th) * R * re * q], 1); C = gira(gira(C, (1, 0, 0), incl), (0, 0, 1), e * 7) + c; ps.append(tubo(C, grosso, 10, True, cima=(0, 1, 0))); k = gira(gira(np.r_[[(0, -.002, 0)], np.stack([np.cos(th) * R * re * .985 * q, 0 * th, np.sin(th) * R * re * .985 * q], 1)], (1, 0, 0), incl), (0, 0, 1), e * 7) + c; ls.append((k, [[0, 1 + i, 1 + (i + 1) % 48] for i in range(48)])); cs[l] = C
        a = C[np.argmax(e * C[:, 0])] + A([0, 0, re * .25]); ps.append(tubo(curva([a, a + A([e * .006, .014, 0]), A([e * (xo + .004), yo, zo]), A([e * (xo + .002), yo + .028, zo - .016])], 20), np.linspace(grosso, grosso * .8, 20), 8, cima=(0, 0, 1)))
    a = cs['L'][np.argmin(cs['L'][:, 0])]; b = cs['R'][np.argmax(cs['R'][:, 0])]; m = (a + b) / 2 + A([0, -.005, re * .28]); ps.append(tubo(curva([a + A([0, 0, re * .1]), m, b + A([0, 0, re * .1])], 12), grosso * 1.1, 8, cima=(0, 1, 0))); P, F = soma(*ps); solta(p, 'oculos', P, F, armacao, 'head'); P, F = soma(*ls); solta(p, 'lentes', P, F, lente, 'head')
def vidro_lente(cor=(1, 1, 1), forca=.10):
    m = bpy.data.materials.new('lente'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = No(m); tr = a.n('BsdfTransparent', {'Color': cor}); gl = a.n('BsdfGlossy', {'Color': (1, 1, 1), 'Roughness': .03}); f = a.n('LayerWeight', {'Blend': .22}).outputs[1]; x = a.n('MixShader', {0: a.conta('ADD', a.conta('MULTIPLY', f, .5), forca * .5)}); t.links.new(tr.outputs[0], x.inputs[1]); t.links.new(gl.outputs[0], x.inputs[2]); a.n('OutputMaterial', {0: x.outputs[0]}); return m
def fita_braco(p, m, a, b, folga=.021, lado='LR', grossura=.003): 
    """galao em volta do antebraco entre as alturas a e b (1 cotovelo, 2 pulso)"""
    for l in lado:
        A0, A1 = p.J['lowerarm01.' + l][0], p.J['wrist.' + l][0]; d = uni(A1 - A0); ys = []
        for u in np.linspace(a, b, 4): c = A0 + (A1 - A0) * (u - 1); x = uni(np.cross(d, (0, 0, 1))); z = np.cross(d, x); th = np.linspace(0, 2 * math.pi, 40, endpoint=False); V = p.V[:13380]; q = V[(np.abs((V - c) @ d) < .02) & (WBRACO[l][:13380] > .5)]; R = max(np.abs((q - c) @ x).max(), np.abs((q - c) @ z).max()) + folga; k = (q - c); cc = c + x * (k @ x).mean() + z * (k @ z).mean(); R = np.linalg.norm(q - cc - ((q - cc) @ d)[:, None] * d, axis=1).max() + folga; ys.append(cc + R * (np.cos(th)[:, None] * x + np.sin(th)[:, None] * z))
        P, F = grade(A(ys)); solta(p, 'galao', P, F, m, pesos_de(p, P, so=CORPO & (WBRACO[l] > .5)), 1, grossura, 0)
def galao_manga(p, r, m, a, b, sobe=.003, lado='LR', grossura=.0025):
    """galao costurado na propria manga da roupa r, entre as alturas a e b (1 cotovelo, 2 pulso)"""
    th = np.linspace(0, 2 * math.pi, 48, endpoint=False)
    for l in lado:
        A0, A1 = p.J['lowerarm01.' + l][0], p.J['wrist.' + l][0]; d = uni(A1 - A0); x = uni(np.cross(d, (0, 0, 1))); z = np.cross(d, x); W = r.W[:, filhos('upperarm01.' + l)].sum(1) > .5; ys = []
        for u in np.linspace(a, b, 4):
            c = A0 + (A1 - A0) * (u - 1); q = r.P[W & (np.abs((r.P - c) @ d) < .022)]; k = q - c; c = c + x * ((k @ x).max() + (k @ x).min()) / 2 + z * ((k @ z).max() + (k @ z).min()) / 2; k = q - c; g = np.arctan2(k @ z, k @ x); R = np.hypot(k @ x, k @ z); o = np.argsort(g); R = np.interp(th, g[o], R[o], period=2 * math.pi); ft = np.fft.rfft(R); ft[6:] = 0; R = np.fft.irfft(ft, 48) + sobe; ys.append(c + R[:, None] * (np.cos(th)[:, None] * x + np.sin(th)[:, None] * z))
        P, F = grade(A(ys)); prega(r, malha('galao', P, F, m, 1, grossura, True, 1), P)
def luvas(p, m, ate=1.62, folga=.0035, sub=2):
    """luva tirada da mao, ate a altura 'ate' do antebraco"""
    for l in 'LR': r = molde(p, 'luva', CORPO & (WBRACO[l] > .5) & (pelo_braco(p, l) > ate), folga, 'corpo', 1); r.veste(m, sub, .002)
    return (WMAO['L'] + WMAO['R'] > .3) | ((WBRACO['L'] > .5) & (pelo_braco(p, 'L') > ate + .03)) | ((WBRACO['R'] > .5) & (pelo_braco(p, 'R') > ate + .03))
def esconde_corpo(p, zn, nu=1.6, colo=None):
    """parte da pele que a roupa tampa: tudo abaixo do pescoco menos as maos"""
    e = p.V[:, 2] < (zn - .03 if colo is None else colo)
    for l in 'LR': e &= ~((WBRACO[l] > .5) & (pelo_braco(p, l) > nu))
    return e & ~(WMAO['L'] + WMAO['R'] > .02)
def colar(p, r, z, folga, R, m, n=46, inclina=.06, ang=180, nome='colar', formato=None, sobre=True, forma=3.2):
    """contas em volta do pescoco, caindo na frente"""
    C = anel_pescoco(p, z, z, (folga,), 220, inclina, sobre=r if sobre else None, forma=forma)[0]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([C, C[:1]]), axis=0), axis=1))]; n = n or int(L[-1] / (R * 2.02)); x = np.linspace(0, L[-1], n, endpoint=False); Q = np.stack([np.interp(x, L, np.r_[C[:, j], C[0, j]]) for j in range(3)], 1); e = formato or esfera(n=14); P, F = soma(*[(e[0] * R + c, e[1]) for c in Q]); return solta(p, nome, P, F, m)
def perola(): m = mat('perola', '#f3ece0', .12, Coat_Weight=1., Coat_Roughness=.05, Sheen_Weight=.3); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .2; m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.004, .003, .003); return m
def ouro(rug=.2): return metal('ouro', '#e8b04a', rug)
def fecha(p, total=None, **x): p.total = total or p.alt + .04; return x
def orelha(p, l):
    """ponto do lobulo"""
    e = 1 if l == 'L' else -1; q = p.V[:13380][(MASC()['orelha'][:13380] > .5) & (e * p.V[:13380, 0] > 0)]; z = q[:, 2].min(); return q[q[:, 2] < z + .008].mean(0) + A([e * .002, 0, 0])
def saltos(p, m, sola, alto=.085): sapatos(p, m, sola, alto, .005, bico=1.15)
