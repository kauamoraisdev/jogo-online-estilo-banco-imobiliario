"""Corpo e rosto: proporcao de boneco de colecao, pele, olhos, cilios, sobrancelha, bigode, barba."""
from pessoas_base import *
def filhos(b):
    i = IO[b]; r = {i}
    for j, p in enumerate(PAI):
        if p in r: r.add(j)
    return sorted(r)
WCAB = PESO[:, filhos('head')].sum(1); WMAO = {l: PESO[:, filhos('wrist.' + l)].sum(1) for l in 'LR'}; WPE = {l: PESO[:, filhos('foot.' + l)].sum(1) for l in 'LR'}
CORPO = np.zeros(NV, bool); CORPO[:13380] = True
class Pessoa:
    def __init__(s, k, forma, rosto=(), altura=1.7, cabeca=1.32, maos=1.14, pes=1.1, olhos=1.22, expr=(), perna=1., infla=(), bolsa=0.):
        """forma = argumentos de molda ; rosto = alvos do rosto ; expr = alvos de expressao"""
        s.k = k; s.rnd = dados(k); s.pecas = []; d = dict(rosto); [d.__setitem__('expression/units/caucasian/' + a, b) for a, b in dict(expr).items()]; f = dict(forma); f['det'] = {**f.get('det', {}), **d}
        V = molda(**f); V *= altura / np.ptp(V[:13380, 2]); J = juntas(V)
        if perna != 1:                                   # pernas mais curtas ou longas, sem mexer nas maos
            q = J['upperleg01.L'][0][2] - .02; w = PESO[:, sorted(set(filhos('pelvis.L') + filhos('pelvis.R')))].sum(1); z = np.minimum(V[:, 2], q); V[:, 2] += (q - z) * (1 - perna) * np.clip(w * 1.2, 0, 1)
        for w, b, e in [(WCAB, 'head', cabeca)] + [(WMAO[l], 'wrist.' + l, maos) for l in 'LR'] + [(WPE[l], 'foot.' + l, pes) for l in 'LR']: V += (e - 1) * (V - J[b][0]) * w[:, None]
        J = juntas(V)
        for l in 'LR':                                   # olho maior: lupa suave em volta do centro
            c = V[GRUV['helper-' + l.lower() + '-eye']]; c = (c.max(0) + c.min(0)) / 2; r = .5 * np.ptp(V[GRUV['helper-' + l.lower() + '-eye'], 0]); dd = np.linalg.norm((V - c) * A([1, .8, 1.15]), axis=1); V += (olhos - 1) * (V - c) * (1 - suave(r * .9, r * 2.5, dd))[:, None]
        if bolsa:                                        # tira a bolsa de baixo dos olhos: alisa so aquela area
            E = np.unique(np.sort(np.concatenate([[(f[i], f[(i + 1) % len(f)]) for i in range(len(f))] for f in GRU['body']]), 1), axis=0); m = np.zeros(len(V))
            for l in 'LR': c = V[GRUV['helper-' + l.lower() + '-eye']]; r = .5 * np.ptp(c[:, 0]); c = (c.max(0) + c.min(0)) / 2; dd = np.linalg.norm((V - c) * A([.85, .8, 1.]), axis=1) / r; m = np.maximum(m, suave(1.05, 1.5, dd) * suave(4.2, 3.0, dd) * suave(-.15, -.75, (V[:, 2] - c[2]) / r))
            m[13380:] = 0; p_ = m > 1e-3; E = E[p_[E].any(1)]; n_ = np.zeros(len(V)); np.add.at(n_, E.ravel(), 1)
            for _ in range(26): S_ = np.zeros_like(V); np.add.at(S_, E[:, 0], V[E[:, 1]]); np.add.at(S_, E[:, 1], V[E[:, 0]]); V = V + (bolsa * m / np.maximum(n_, 1))[:, None] * (S_ - V * n_[:, None]) * .6
        for b, des, raio, q in infla:                        # volume extra: empurra para fora em volta de um ponto (barriga, peito)
            J = juntas(V); d = V - J[b][0] - A(des); e = np.linalg.norm(d / A(raio), axis=1); w = np.exp(-e ** 2) * (1 - np.clip(PESO[:, filhos('clavicle.L') + filhos('clavicle.R')].sum(1), 0, 1)) * (1 - np.clip(WCAB, 0, 1)); w = w * (1 - .85 * suave(0, .8, uni(d)[:, 1])); V += uni(d) * A(q) * w[:, None]
        V[:, 2] -= V[:13380, 2].min(); s.V = V; s.J = juntas(V); s.alt = V[:13380, 2].max(); s.F = GRU['body']
        s.olho = {}
        for l in 'LR': c = V[GRUV['helper-' + l.lower() + '-eye']]; s.olho[l] = ((c.max(0) + c.min(0)) / 2, .5 * np.ptp(c[:, 0]))
        s.re = s.olho['L'][1]; s.cab = V[:13380][WCAB[:13380] > .99]; s.tam = np.ptp(s.cab[:, 2])
    def junta(s, ob, P, prende, fios=False): p = Peca(ob, P, prende, fios); s.pecas.append(p); return p
    def posa(s, pose): G = pose.faz(); [p.posa(G) for p in s.pecas]; bpy.context.view_layer.update(); return G
    # ---- pele ----
    def corpo(s, pele, labio, rubor, esconde=None, sub=2, barba=None, palpebra=None, sardas=0, rug=.42, forca_rubor=1.):
        V = s.V; fica = CORPO.copy()
        if esconde is not None: fica &= ~esconde
        P, F, u = recorta(V, s.F, fica); m = pele_mat(f'pele{s.k}', sardas, rug); o = malha(f'corpo{s.k}', P, F, m, sub); s.u = u
        c = np.tile(A(lin(pele)), (NV, 1)); mis = lambda c, q, w: c + (A(lin(q)) - c) * np.clip(w, 0, 1)[:, None]
        M = MASC(); fr = forca_rubor
        c = mis(c, rubor, .55 * fr * M['bochecha']); c = mis(c, rubor, .6 * fr * M['nariz']); c = mis(c, rubor, .5 * fr * M['orelha']); c = mis(c, rubor, .35 * fr * s.junto('finger'))
        if barba: c = mis(c, barba[0], barba[1] * M['barba'])
        if palpebra: c = mis(c, palpebra[0], palpebra[1] * M['palpebra'])
        c = mis(c, labio, M['labio'] * .95); atributo(o, 'cor', np.c_[c[u], np.ones(len(u))]); atributo(o, 'labio', M['labio'][u]); s.junta(o, P, PESO[u]); s.ocorpo = o
        g = [f for q in ('helper-upper-teeth', 'helper-lower-teeth') for f in GRU[q]]; P, F, u = recorta(V, g, np.ones(NV, bool)); s.junta(malha('dentes', P, F, mat('dente', '#f3eee2', .18, Coat_Weight=.5), 2), P, PESO[u])
        P, F, u = recorta(V, GRU['helper-tongue'], np.ones(NV, bool)); s.junta(malha('lingua', P, F, mat('lingua', '#b4474a', .3), 2), P, PESO[u]); return o
    def junto(s, pre): i = [IO[b] for b in OS if b.startswith(pre)]; return PESO[:, i].sum(1)
    def rosto_bvh(s):
        """rosto fechado em repouso, ja alisado, para plantar fios e encostar pecas"""
        if not hasattr(s, '_bv'):
            P, F, u = recorta(s.V, s.F, CORPO & (WCAB + PESO[:, [IO[b] for b in ('neck01', 'neck02', 'neck03')]].sum(1) > .3)); o = malha('tmp', P, F, None, 2); P, F = avalia(o); bpy.data.objects.remove(o); s._bv = arvore(P, F)
        return s._bv
    def encosta(s, O, D, bv=None):
        """raios de O na direcao D -> pontos, normais, acertou"""
        bv = bv or s.rosto_bvh(); P, N, K = [], [], []
        for o, d in zip(np.atleast_2d(O), np.broadcast_to(D, np.atleast_2d(O).shape)): h = bv.ray_cast(Vector(o), Vector(d)); ok = h[0] is not None; P.append(h[0] if ok else o); N.append(h[1] if ok else (0, -1, 0)); K.append(ok)
        N = A([tuple(x) for x in N]); D = np.broadcast_to(D, N.shape); N = np.where((N * D).sum(1, keepdims=True) > 0, -N, N); return A([tuple(x) for x in P]), N, A(K)
    # ---- olhos ----
    def olhos(s, cor, cor2='#1a0f08', iris=.5, olhar=(0, 0), raio=.985, pupila=.42, avermelha=.1, brilho=3.):
        """olhar = (graus para a esquerda dela, graus para cima)"""
        m = olho_mat(f'olho{s.k}', cor, cor2, iris, pupila, avermelha); g = mat('cornea', '#ffffff', .03, IOR=1.376, Transmission_Weight=1.); nn = No(g); lp = nn.n('LightPath'); tr = nn.n('BsdfTransparent'); mx = nn.n('MixShader'); nn.t.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); nn.t.links.new(nn.b.outputs[0], mx.inputs[1]); nn.t.links.new(tr.outputs[0], mx.inputs[2]); 
        # dois brilhos pintados na cornea, como em boneco de cinema
        x = nn.n('SeparateXYZ', {0: nn.attr('loc').outputs['Vector']}); mk = lambda a, b, r: nn.rampa(nn.conta('SQRT', nn.conta('ADD', nn.conta('POWER', nn.conta('SUBTRACT', x.outputs[0], a), 2), nn.conta('POWER', nn.conta('SUBTRACT', x.outputs[2], b), 2))), ((r * .8, 1.), (r * 1.25, 0.))); em = nn.n('Emission', {'Color': (1, .97, .92), 'Strength': brilho}); fc = nn.conta('ADD', mk(-.19, .20, .105), nn.conta('MULTIPLY', mk(.20, -.17, .055), .5)); m2 = nn.n('MixShader', {0: nn.conta('MULTIPLY', fc, lp.outputs['Is Camera Ray'])}); nn.t.links.new(mx.outputs[0], m2.inputs[1]); nn.t.links.new(em.outputs[0], m2.inputs[2]); nn.t.links.new(m2.outputs[0], nn.t.nodes['Material Output'].inputs[0])
        for l in 'LR':
            c, r = s.olho[l]; r = r * raio; P, F = esfera(n=64); P = gira(P, (1, 0, 0), 90); q = P.copy(); d = np.hypot(P[:, 0], P[:, 2]); f = P[:, 1] < 0; R = rot((0, 0, 1), math.radians(olhar[0])) @ rot((1, 0, 0), math.radians(-olhar[1])); R = rot((0, 0, 1), math.radians(olhar[0])) @ rot((1, 0, 0), math.radians(-olhar[1]))
            z = P.copy(); k = f & (d < iris); z[k, 1] += .10 * (1 - (d[k] / iris) ** 2) ** .5 * iris * 1.3               # iris um pouco concava
            o = malha('olho', z @ R.T * r + c, F, m, 0); atributo(o, 'loc', q); s.junta(o, z @ R.T * r + c, 'head')
            z = P * 1.012; w = np.clip(1 - (d / (iris * 1.25)) ** 2, 0, 1) * f; z[:, 1] -= .13 * w; oc = malha('cornea', z @ R.T * r + c, F, g, 0); atributo(oc, 'loc', P); s.junta(oc, z @ R.T * r + c, 'head')
    def cilios(s, m, comp=1., baixo=.45, qtd=90, curva_=1., so_cima=False, grosso=.028, linha=0.):
        """cilios por fios, plantados na beira da palpebra do MakeHuman"""
        S = []
        for l in 'lr':
            c, r = s.olho[l.upper()]
            for q, k in ((1, 1.), (2, baixo)):
                i = GRUV[f'helper-{l}-eyelashes-{q}']; P = s.V[i]; d = np.linalg.norm(P - c, axis=1); base = P[d < np.quantile(d, .5)]; base = base[np.argsort(base[:, 0])]
                x = np.linspace(base[0, 0], base[-1, 0], 24); px = np.polyfit(base[:, 0] - c[0], base[:, 2], 4); py = np.polyfit(base[:, 0] - c[0], base[:, 1], 4); cima = np.mean(s.V[i, 2]) > np.mean(s.V[GRUV[f'helper-{l}-eyelashes-{3 - q}'], 2])
                if so_cima and not cima: continue
                if linha and cima:                       # delineado fino na beira, com rabinho para fora
                    e = 1 if l == 'l' else -1; u = np.linspace(x[0], x[-1], 26) - c[0]; u = u[::e]; B = np.stack([u + c[0], np.polyval(py, u), np.polyval(px, u)], 1); f_ = uni(B - c); B = B + f_ * r * .03; d_ = uni(B[-1] - B[-4]); B = np.vstack([B, B[-1] + A([e * .16, .05, .10]) * r, B[-1] + A([e * .34, .12, .24]) * r]); P_, F_ = tubo(curva(B, 40), linha * r * np.interp(np.linspace(0, 1, 40), (0, .15, .6, .85, 1), (.25, .7, 1.1, 1., .08)), 8); s.junta(malha('delineado', P_, F_, m, 1), P_, 'head')
                n = int(qtd * (1 if cima else .6)); xx = s.rnd.uniform(x[0], x[-1], n) - c[0]; B = np.stack([xx + c[0], np.polyval(py, xx), np.polyval(px, xx)], 1); fora = uni(B - c); fora = uni(fora * A([1.1, 1, .7]) + s.rnd.normal(0, .07, (n, 3))); L = (comp if cima else comp * .5) * r * .75 * s.rnd.uniform(.75, 1.1, n) * (.75 + .5 * np.abs(xx) / r * (np.sign(xx) == (1 if l == 'l' else -1)))
                t = np.linspace(0, 1, 8)[None, :, None]; S.append(B[:, None] + fora[:, None] * L[:, None, None] * t + A([0, 0, 1 if cima else -1]) * L[:, None, None] * .75 * curva_ * t ** 2)
        S = np.vstack(S); s.junta(fios('cilios', S, s.re * grosso, m, .2), S.reshape(-1, 3), 'head', True)
    def sobrancelha(s, m, pts, gros=.3, qtd=420, comp=.55, raio=.03, bagunca=.18, dif=None):
        """pts = pontos (x, z) a partir do centro do olho, em raios do olho, de dentro para fora; dif = pontos do olho direito dela quando for diferente"""
        S = []
        for l in 'LR':
            e = 1 if l == 'L' else -1; c, r = s.olho[l]; q = A(pts if (l == 'L' or dif is None) else dif, float); C = curva(q, 40); t = np.sort(s.rnd.uniform(0, 1, qtd)); i = t * 39; i0 = np.minimum(i.astype(int), 38); w = (i - i0)[:, None]; p = C[i0] * (1 - w) + C[i0 + 1] * w; T = uni(C[i0 + 1] - C[i0]); Nn = np.stack([-T[:, 1], T[:, 0]], 1); g = gros * (1 - .75 * t ** 1.6) * np.minimum(1, .55 + t * 3); h = s.rnd.uniform(-1, 1, qtd); p = p + Nn * (h * g)[:, None]
            O = np.stack([c[0] + e * p[:, 0] * r, np.full(qtd, c[1] - .3), c[2] + p[:, 1] * r], 1); B, N, ok = s.encosta(O, A([0, 1, 0])); a = -h * .55 + .75 * (1 - t) ** 2 + s.rnd.normal(0, bagunca, qtd); d2 = T * np.cos(a)[:, None] + Nn * np.sin(a)[:, None]; D = np.stack([e * d2[:, 0], np.zeros(qtd), d2[:, 1]], 1); D = uni(D - N * (D * N).sum(1, keepdims=True)); L = comp * r * s.rnd.uniform(.7, 1.15, qtd); t_ = np.linspace(0, 1, 7)[None, :, None]
            S.append((B[:, None] + D[:, None] * L[:, None, None] * t_ + N[:, None] * (L[:, None, None] * (.28 * np.sin(t_ * 2.6)) + r * .01))[ok])
        S = np.vstack(S); s.junta(fios('sobrancelha', S, r * raio, m, .25), S.reshape(-1, 3), 'head', True)
    def cabeleira(s, S, raio, m, prende='head', nome='cabelo', ponta=.15):
        P = S.reshape(-1, 3); return s.junta(fios(nome, S, raio, m, ponta), P, prende, True)
GRUV = {g: np.unique(np.concatenate(f)) for g, f in GRU.items()}
_m = {}
def MASC():
    """mascaras do rosto (0..1) por vertice"""
    if not _m:
        e = 'expression/units/caucasian/'; lab = quanto('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'); J = juntas(V0); z, x, y = V0[:, 2], np.abs(V0[:, 0]), V0[:, 1]; ol = J['eye.L'][0]; boca = V0[:13380][lab[:13380] > .8].mean(0)
        _m['labio'] = suave(.10, .30, lab); _m['bochecha'] = suave(.1, .9, quanto('cheek/l-cheek-volume-incr') + quanto('cheek/r-cheek-volume-incr')); _m['nariz'] = suave(.15, .9, quanto('nose/nose-point-width-incr', 'nose/nose-flaring-incr')); _m['orelha'] = suave(.2, .7, quanto('ears/l-ear-scale-incr') + quanto('ears/r-ear-scale-incr')) if os.path.exists(MH + 'targets/ears/l-ear-scale-incr.target') else np.zeros(NV)
        _m['palpebra'] = suave(.12, .5, quanto(e + 'eye-left-closure') + quanto(e + 'eye-right-closure')) * (z > ol[2] - .004)
        _m['barba'] = suave(ol[2] - .033, ol[2] - .05, z + 0 * x) * suave(boca[2] - .085, boca[2] - .045, z) * (WCAB > .5) * suave(boca[1] + .125, boca[1] + .095, y) * (1 - _m['labio'])
    return _m
def pele_mat(n, sardas, rug):
    m = mat(n, '#ffffff', rug); a = No(m); c = a.attr('cor').outputs['Color']; r1 = a.ruido(28, 4); r2 = a.ruido(9, 3); c = a.mix(.10, c, a.mix(1, c, a.rampa(r1, ((.35, (.55, .4, .36)), (.65, (1.15, 1.1, 1.1)))), 'MULTIPLY')); c = a.mix(.22, c, a.mix(1, c, a.rampa(r2, ((.3, (.75, .62, .58)), (.7, (1.1, 1.08, 1.05)))), 'MULTIPLY'))
    if sardas:
        v = a.n('TexVoronoi', {'Vector': a.attr('repouso').outputs['Vector'], 'Scale': 260}); d = a.rampa(v.outputs['Distance'], ((.18, 1.), (.34, 0.))); k = a.conta('MULTIPLY', d, a.attr('sarda').outputs['Fac']); k = a.conta('MULTIPLY', k, a.rampa(a.ruido(120, 2), ((.42, 0.), (.56, 1.)))); c = a.mix(a.conta('MULTIPLY', k, sardas), c, lin('#8a4526'))
    a.liga(c, 'Base Color'); b = a.b; b.inputs['Subsurface Weight'].default_value = .28; b.inputs['Subsurface Radius'].default_value = (.018, .007, .004); b.inputs['Subsurface Scale'].default_value = .55; b.inputs['Specular IOR Level'].default_value = .5; b.inputs['Coat Weight'].default_value = .12; b.inputs['Coat Roughness'].default_value = .3
    lb = a.attr('labio').outputs['Fac']; a.liga(a.conta('SUBTRACT', rug, a.conta('MULTIPLY', lb, .16)), 'Roughness'); por = a.n('TexVoronoi', {'Vector': a.attr('repouso').outputs['Vector'], 'Scale': 900}); h = a.conta('ADD', a.conta('MULTIPLY', por.outputs['Distance'], .5), a.ruido(420, 3)); a.liga(a.relevo(h, .10, .0006), 'Normal'); return m
def olho_mat(n, cor, cor2, iris, pup, verm):
    m = mat(n, '#ffffff', .22); a = No(m); x = a.n('SeparateXYZ', {0: a.attr('loc').outputs['Vector']}); d = a.conta('SQRT', a.conta('ADD', a.conta('POWER', x.outputs[0], 2), a.conta('POWER', x.outputs[2], 2))); r = a.conta('DIVIDE', d, iris); ang = a.conta('ARCTAN2', x.outputs[0], x.outputs[2])
    cv = a.n('CombineXYZ', {0: a.conta('MULTIPLY', a.conta('SINE', ang), 9), 1: a.conta('MULTIPLY', a.conta('COSINE', ang), 9), 2: a.conta('MULTIPLY', r, 1.3)}); raj = a.n('TexNoise', {'Vector': cv.outputs[0], 'Scale': 1.6, 'Detail': 4}).outputs[0]
    c1 = lin(cor); esc = tuple(v * .28 for v in c1); cla = tuple(min(1, v * 1.9 + .03) for v in c1); ir = a.mix(a.rampa(raj, ((.35, 0.), (.68, 1.))), c1, cla); ir = a.mix(a.rampa(r, ((pup + .02, 0.), (pup + .22, 1.))), a.mix(.55, ir, lin(cor2)), ir); ir = a.mix(a.rampa(r, ((.74, 0.), (.96, 1.))), ir, esc); ir = a.mix(a.rampa(r, ((pup, 0.), (pup + .05, 1.))), (.002, .002, .002), ir)
    br = a.mix(a.rampa(d, ((.55, 0.), (1., verm * 4))), (.78, .75, .71), (.62, .30, .24)); a.liga(a.mix(a.rampa(r, ((.97, 0.), (1., 1.))), ir, br), 'Base Color'); a.b.inputs['Subsurface Weight'].default_value = .1; a.b.inputs['Subsurface Radius'].default_value = (.01, .006, .004); a.b.inputs['Coat Weight'].default_value = .6; a.b.inputs['Coat Roughness'].default_value = .05; return m
