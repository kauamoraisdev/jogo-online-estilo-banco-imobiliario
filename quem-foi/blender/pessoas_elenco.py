"""Os oito suspeitos. Cada funcao monta a pessoa em repouso e devolve (p, sims, poses)."""
from pessoas_pecas import *
def genaro(modo):
    bon = modo == 'passos'
    p = Pessoa(2, dict(sexo=1, idade=.66, musc=.5, peso=1., alt=.5, prop=.3, det={'stomach/stomach-pregnant-incr': 1.15, 'neck/neck-scale-vert-decr': .5}),
        rosto={'nose/nose-scale-horiz-incr': .9, 'nose/nose-scale-vert-incr': .25, 'nose/nose-scale-depth-incr': 1.1, 'nose/nose-point-width-incr': 1.3, 'nose/nose-volume-incr': 1.3, 'nose/nose-flaring-incr': .8, 'cheek/*-cheek-volume-incr': 1., 'neck/neck-double-incr': 1.1, 'chin/chin-width-incr': .7, 'head/head-fat-incr': .7, 'ears/*-ear-scale-incr': .7, 'ears/*-ear-wing-incr': .5, 'eyes/*-eye-bag-incr': .4, 'eyebrows/eyebrows-trans-up': .4},
        expr={'mouth-corner-puller': 1.05, 'mouth-part-later': .2, 'mouth-open': .10, 'eyebrows-left-up': .9, 'eyebrows-left-extern-up': .9, 'eyebrows-right-down': .35, 'eye-left-opened-up': .5, 'eye-right-opened-up': .15}, altura=1.74, cabeca=1.62 if bon else 1.42, olhos=1.72, maos=1.32 if bon else 1.22, pes=1.15, perna=.88, infla=[('spine03', (0, .0, -.02), (.26, .30, .26), (.10, .16, .03)), ('spine01', (0, .05, .0), (.3, .3, .2), (.05, .03, 0))])
    V, J = p.V, p.J; qz = J['upperleg01.L'][0][2]; f = ET & (V[:, 2] > qz - .02)
    for l in 'LR': f &= ~((WBRACO[l] > .5) & (pelo_braco(p, l) > 1.86))
    f &= WPERNA['L'] + WPERNA['R'] < .55
    zc = qz + .085; r = molde(p, 'jaqueta', f, manga_justa(p, .016, .010), lisa=8).divide(1); az, _ = tecido('jaqueta', '#ee7d1c', .75, 800, .22, .3, mancha=.07); r.veste(az, 1, .0045); b = r.borda(); z = r.P[:, 2]; topo = b & (z > J['neck01'][0][2] - .08) & (np.abs(r.P[:, 0]) < .16); punho = b & (np.abs(r.P[:, 0]) > .3)
    w = np.maximum(np.maximum(perto(r.P, r.P[topo], .07), perto(r.P, r.P[punho], .09)), 1 - suave(zc - .01, zc + .03, z)); sims = [(r, w)]
    br, _ = tecido('branco', '#f2efe6', .8, 800, .2, .25, mancha=.05); esc = mat('linha', '#7a3a08', .8); bt = mat('botao', '#f6f1e4', .25, Coat_Weight=.6); viv = mat('vivo', '#fbf6ea', .6)
    # frente trespassada: aba costurada com vivo branco e duas fileiras de botoes
    zt, zb = J['neck01'][0][2] - .035, qz + .01; E = [(-.050, zt), (-.088, zt - .10), (-.098, zt - .25), (-.092, zb)]; D = [(.052, zt), (.105, zt - .09), (.118, zt - .25), (.108, zb)]; P, F = retalho(r, E, D, 16, 44, .005); o = malha('aba', P, F, az, 1, .004, True, 1); prega(r, o, P); costura(r, E, viv, .0028, sobe=.0085); costura(r, D, viv, .0022, sobe=.0075)
    zs = np.linspace(zt - .055, zb + .08, 5); botoes(r, [(x, z_) for z_ in zs for x in (-.058 - .02 * (z_ < zt - .1), .066 + .02 * (z_ < zt - .1))], bt, .0125, .006, sobe=.010)
    # gola em pe
    zn = J['neck01'][0][2]; G = abre_gola(anel_pescoco(p, zn - .020, zn - .002, (.016, .012, .010, .010), 48, .05), .16); P, F = grade(G, False); solta(p, 'gola', P, F, az, None, 2, .005, 1)
    # lenco branco no pescoco, com no
    G = anel_pescoco(p, zn + .004, zn + .004, (.020,), 64, .050, sobre=r)[0]; t = np.linspace(0, 2 * math.pi, 65)[:-1]; rr = .019 + .003 * np.sin(5 * t) + .002 * np.sin(11 * t + 1); perfil = [(math.cos(a) * 1. * (1 + .10 * math.sin(6 * a)), math.sin(a) * .8 * (1 + .10 * math.sin(6 * a))) for a in np.linspace(0, 2 * math.pi, 25)[:-1]]; P, F = tubo(G, rr, fecha=True, perfil=perfil, cima=(0, -1, 0)); solta(p, 'lenco', P, F, br, 'neck01', 1)
    c = G[0] + A([0, -.012, -.006]); P, F = esfera(c, 1, 20, (.024, .018, .021)); P[:, 0] += .002 * np.sin(P[:, 2] * 500); solta(p, 'no', P, F, br, 'neck01', 1)
    for e, a in ((-1, -38), (1, 30)):
        C = curva([c + A([e * .004, -.004, -.006]), c + A([e * .030, -.014, -.030]), c + A([e * .046, -.012, -.072])], 12); rr = np.stack([np.interp(np.linspace(0, 1, 12), (0, .3, .85, 1), (.010, .024, .036, .030)), np.full(12, .0035)], 1); pf = [(math.cos(x), math.sin(x) + .55 * math.sin(3 * math.cos(x) * 1.6)) for x in np.linspace(0, 2 * math.pi, 29)[:-1]]; P, F = tubo(C, rr, perfil=pf, cima=(0, -1, .2)); solta(p, 'ponta', P, F, br, 'neck01', 1)
    # chapeu de chef
    cab = p.cab; cc = A([0, cab[:, 1].mean() + .008, 0]); zh = p.olho['L'][0][2] + p.re * 2.75; alt = p.tam * .30; n = 96; th = np.linspace(0, 2 * math.pi, n, endpoint=False); s_ = cab[cab[:, 2] > zh - .03]; rx, ry = np.abs(s_[:, 0]).max() + .004, (np.ptp(s_[:, 1])) / 2 + .004; cc[1] = (s_[:, 1].max() + s_[:, 1].min()) / 2
    faixa = A([np.stack([(rx + d) * np.cos(th), cc[1] + (ry + d) * np.sin(th), np.full(n, zh + h)], 1) for d, h in ((-.006, .0), (.001, -.002), (.003, .004), (.006, alt * .5), (.008, alt - .003), (.004, alt), (-.01, alt))])
    copa = [];
    for h, e, pr in ((.0, .97, .0), (.02, 1.02, .5), (.07, 1.17, 1.), (.14, 1.30, 1.), (.20, 1.31, .8), (.245, 1.16, .8), (.265, .86, .9), (.262, .55, .9), (.25, .28, .6), (.245, .02, 0)):
        g = 1 + pr * (.028 * np.sin(th * 17 + 1.5 * h * 20) + .05 * np.sin(th * 3 + 1 + h * 9) + .02 * np.sin(th * 7 + 2)); copa.append(np.stack([(rx + .004) * e * g * np.cos(th) + .10 * h ** 1.3 * 3, cc[1] + (ry + .004) * e * g * np.sin(th) + .05 * h, zh + alt - .004 + h * .92 + pr * .008 * np.sin(th * 5 + 3) - .10 * suave(.1, .28, h) * suave(-.2, 1.2, np.cos(th)) * (e > .3)], 1))
    incl = lambda P: gira(gira(P, (1, 0, 0), 7, (0, cc[1], zh)), (0, 1, 0), -5, (0, cc[1], zh))
    P, F = grade(faixa); P = incl(P); solta(p, 'faixa', P, F, br, 'head', 1); P, F = grade(A(copa)); P = incl(P); solta(p, 'copa', P, F, br, 'head', 2)
    lar, _ = tecido('laranja', '#ee7d1c', .7, 800, .2, .3, mancha=.06); fx = A([np.stack([(rx + d) * np.cos(th), cc[1] + (ry + d) * np.sin(th), np.full(n, zh + h)], 1) for d, h in ((.0045, .010), (.0085, .0115), (.0088, .030), (.0048, .0315))]); P, F = grade(fx); P = incl(P); solta(p, 'fita', P, F, lar, 'head', 1)
    # cabelo curto ao lado, bigode de ponta enrolada, sobrancelhas
    pr = fio('preto', '#20140e', .28, .3, .5); gr = fio('grisalho', '#4a3a32', .3, .3, .6)
    S = []; rn = p.rnd
    for l in (-1, 1):
        m = 5200; a = rn.uniform(.05, 3.3, m); z_ = zh + .02 - rn.uniform(0, 1, m) ** .8 * (.03 + .085 * suave(.1, .9, a)); z_ = np.maximum(z_, J['head'][0][2] - .03); O = np.stack([l * .5 * np.cos(a - .15), cc[1] + .5 * np.sin(a - .15), z_], 1); D = uni(A([0, cc[1], 0]) * 1. + np.stack([0 * z_, 0 * z_, z_], 1) - O); B, N, ok = p.encosta(O, D); ok &= (np.abs(B[:, 0]) > .02) | (B[:, 1] > cc[1]); B, N = B[ok], N[ok]; d = uni(np.stack([0 * B[:, 0], .75 + 0 * B[:, 0], -.75 + 0 * B[:, 0]], 1) + rn.normal(0, .16, B.shape) - N * .0); d = uni(d - N * (d * N).sum(1, keepdims=True) + N * .22); L = rn.uniform(.018, .034, len(B)); t = np.linspace(0, 1, 7)[None, :, None]; S.append(B[:, None] + d[:, None] * L[:, None, None] * t - N[:, None] * L[:, None, None] * .2 * t ** 2)
    S = np.vstack(S); p.cabeleira(S, .00042, gr, nome='lateral')
    nz = V[:13380][np.argmax(quanto('nose/nose-point-width-incr')[:13380])]; lb = V[:13380][MASC()['labio'][:13380] > .9]; zl = lb[:, 2].max(); bx = []
    for l in (-1, 1):
        B0, N0, _ = p.encosta(A([[l * .012, -1, zl + .008], [l * .045, -1, zl - .001], [l * .075, -1, zl - .012]]), A([0, 1, 0])); c0, c1, c2 = B0 + N0 * .010; C = [c0 + A([-l * .011, .002, .004]), c0 + A([l * .008, -.006, .006]), c1 + A([0, -.014, .006]), c2 + A([l * .002, -.020, -.002]), c2 + A([l * .034, -.020, .010]), c2 + A([l * .046, -.016, .040]), c2 + A([l * .030, -.014, .058]), c2 + A([l * .016, -.014, .046])]
        bx.append(mecha(C, [.004, .0125, .0175, .018, .010, .0052, .0030, .0008], 2600, rn, 34, .72, (0, 0, 1), .05, voltas=.25, pontas=.10)); bx.append(mecha(A(C[:5]) + A([0, .004, -.007]), [.003, .010, .014, .011, .002], 900, rn, 34, .7, (0, 0, 1), .12, pontas=.35))
    p.cabeleira(np.vstack(bx), .00040, pr, nome='bigode')
    p.sobrancelha(pr, [(-.50, 1.02), (.05, 1.42), (.8, 1.62), (1.45, 1.2)], gros=.30, qtd=1100, comp=.62, raio=.016); p.cilios(mat('cilio', '#1c120e', .6), .30, .2, 40, grosso=.012, so_cima=True)
    p.olhos('#6a3d1a', olhar=(-4, 1) if modo == 'retrato' else (0, 0), iris=.52)
    esconde = (V[:, 2] < zn - .03) & ~((WMAO['L'] + WMAO['R'] > .02) | (pelo_braco(p, 'L') > 1.6) & (WBRACO['L'] > .5) | (pelo_braco(p, 'R') > 1.6) & (WBRACO['R'] > .5))
    p.corpo('#e0a078', '#b9604f', '#cf4f38', esconde, 2, barba=('#6a5650', .38), forca_rubor=1.1)
    # punho branco dobrado, avental, calca quadriculada, sapato
    punhos(p, br, 1.56, 1.95, .019);  av, _ = tecido('avental', '#f4f1e9', .8, 700, .2, .25, mancha=.05, rugas=.25, esc=10); saia_peca(p, r, 'avental', zc, p.alt * .24, av, (-112, 112), .035, .012, 60, 24, onda=.008, cai=.5)
    C, _, _ = anel_roupa(r, zc - .008, .018); P, F = tubo(C, np.tile((.0045, .019), (len(C), 1)), fecha=True, n=12, N=np.tile((0, 0, 1.), (len(C), 1))); o = malha('faixa_av', P, F, br, 1); prega(r, o, P)
    xa = mat('xadrez', '#2b2422', .8); a = No(xa); u = a.n('SeparateXYZ', {0: a.attr('repouso').outputs['Vector']}); k1, k2 = (a.conta('GREATER_THAN', a.conta('SINE', a.conta('MULTIPLY', u.outputs[i], 210)), 0) for i in (0, 2)); a.liga(a.mix(a.conta('MULTIPLY', a.conta('ADD', k1, k2), .5), lin('#2a211e'), lin('#b9aca0')), 'Base Color'); calca(p, xa, .026, zc); sapatos(p, mat('sapato', '#1d1613', .3, Coat_Weight=.5), mat('sola', '#0e0b0a', .7))
    # colher de pau
    mad = mat('madeira', '#b9763c', .5); a = No(mad); g = a.n('TexWave', {'Vector': a.attr('repouso').outputs['Vector'], 'Scale': 30, 'Distortion': 3, 'Detail': 3}).outputs[1]; a.liga(a.mix(g, lin('#8f5426'), lin('#c98a4c')), 'Base Color'); a.b.inputs['Coat Weight'].default_value = .25
    p.total = zh + alt + .28; return p, sims, dict(r=r, mad=mad, br=br, az=az, qz=qz, zn=zn)
def genaro_colher(p, x):
    C = curva([(0, 0, -.10), (0, 0, .12), (0, .004, .235)], 16); P, F = tubo(C, np.interp(np.linspace(0, 1, 16), (0, .15, .8, 1), (.0085, .0095, .0078, .009)), 14); E, G = esfera((0, .006, .275), 1, 28, (.034, .012, .050)); k = E[:, 1] < .004; E[k, 1] = .004 + (.006 - .012 + 0 * E[k, 1]) * 0 + .010 * (1 - np.clip(((E[k, 0] / .030) ** 2 + ((E[k, 2] - .275) / .045) ** 2), 0, 1)) - .004; P, F = soma((P, F), (E, G)); na_mao(p, None, 'R', P, F, x['mad'], (.022, .024, .0), (.0, .0, 1), (0, 1, 0), 1)
