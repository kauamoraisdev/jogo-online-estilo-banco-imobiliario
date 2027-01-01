"""Monta os operadores: python3 blender/soldados.py m1 b1 ... [--ver]  (sempre com ferramentas/vez.sh blender). Saida em $SAISOLD/<op>.{json,bin} e png; depois node blender/soldados_glb.mjs. Dono: mz-arte-corpo.
   Guarda = m1 m2 m3 (marinho acinzentado e grafite, capacete duro, sem mochila, faixas claras nos bracos e nas costas) · Ressaca = b1 b2 b3 (areia e ferrugem, cabeca macia, lenco no pescoco, mochila com rolo)."""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from soldados_base import *
from soldados_tex import *
import soldados_pecas as PC, soldados_ver as VER
PETR, PETR2, GRAF, GRAF2, PRETO, CINZA = RGB(36, 42, 52), RGB(29, 34, 42), RGB(44, 46, 49), RGB(36, 39, 43), RGB(29, 30, 33), RGB(196, 206, 210)
AREIA, AREIA2, FERR, MARR, TERRA, OSSO = RGB(160, 139, 106), RGB(129, 106, 77), RGB(134, 72, 46), RGB(72, 57, 45), RGB(96, 80, 60), RGB(184, 171, 146)
COLETE, CALCA, CASCO = RGB(158, 174, 186), RGB(41, 46, 55), RGB(136, 150, 161) # medido (contraste): roupa quase preta + colete e capacete cinza-gelo leem contra parede clara, azul e sombra; cinza medio some nas tres
um = lambda d, x: np.full(len(d['L']), x, np.float32)
def mix(a, b, m): return a * (1 - m[:, None]) + b * m[:, None] if getattr(a, 'ndim', 1) == 2 or getattr(b, 'ndim', 1) == 2 else a * (1 - m) + b * m
class Px:
    """acumula camadas (cor, aspereza, pele, altura em metros)"""
    def __init__(s, d, cor, rug): s.d = d; s.c = cor.astype(np.float32); s.r = rug.astype(np.float32); s.pele = um(d, 0); s.h = um(d, 0)
    def poe(s, m, cor, rug=None, pele=0):
        cor = np.broadcast_to(cor, s.c.shape); s.c = mix(s.c, cor, m); s.r = mix(s.r, rug if rug is not None else s.r, m) if rug is None or np.ndim(rug) else mix(s.r, um(s.d, rug), m); s.pele = s.pele * (1 - m) + pele * m; return s
def braco(d, lado, a, b, R):
    """mascara de faixa em volta do braco, entre a e b metros a partir do ombro"""
    o, q = R[lado + ' UpperArm'][:3, 3], R[lado + ' Forearm'][:3, 3]; x = (q - o) / np.linalg.norm(q - o); t = (d['P'] - o) @ x; s = np.sign(q[0]); return S(a - .003, a + .003, t) * (1 - S(b - .003, b + .003, t)) * (d['P'][:, 0] * s > .2)
def suja(px, cor, alt=.45, q=.5):
    """poeira que sobe das botas, encardido no fundo das dobras e desbotado onde o pano fica saltado"""
    d = px.d; P = d['P']; n = fbm(P, 9, 3, 41); pano = S(.70, .80, px.r) * (1 - px.pele); su = d['sulco'] if 'sulco' in d else um(d, 0)
    fundo = S(.18, .9, su) * S(.30, .62, fbm(P, 13, 3, 57)) * pano; px.c = mix(px.c, px.c * .55 + np.asarray(cor) * .10, fundo * .75); alto = S(.12, .7, -su) * S(.35, .7, fbm(P, 11, 3, 63)) * pano; px.c = mix(px.c, px.c * 1.16 + .010, alto * .8)
    larga = S(.52, .74, fbm(P, 3.6, 4, 71)) * pano; px.c = mix(px.c, px.c * .82 + np.asarray(cor) * .10, larga * .55)
    m = np.clip((1 - S(.02, alt, P[:, 2])) * .75 * S(.3, .75, n) + S(.62, .9, n) * .22, 0, 1) * q; px.c = mix(px.c, np.broadcast_to(cor, px.c.shape), m * (1 - px.pele)); px.r = np.clip(px.r + m * .1, 0, 1); return px
def costas(px, cor, z0, z1, larg, R=None):
    """painel claro atras do colete (para ler contra parede escura): faixa deitada com borda costurada e um pouco gasta"""
    d = px.d; P = d['P']; x = np.abs(P[:, 0]); m = (P[:, 1] > .06) * (d['N'][:, 1] > .25) * S(z0 - .002, z0 + .002, P[:, 2]) * (1 - S(z1 - .002, z1 + .002, P[:, 2])) * (1 - S(larg - .002, larg + .002, x))
    g = 1 - .30 * S(.5, .75, fbm(P, 34, 3, 88)); bor = 1 - .45 * (1 - S(.003, .007, np.minimum(np.minimum(P[:, 2] - z0, z1 - P[:, 2]), larg - x))); px.poe(m, cor * (g * bor * np.clip(1 - np.clip(d['sulco'], 0, 1) * .4, .5, 1))[:, None], .5); px.h += m * .0014; return px
# ===== tinturas por tipo de roupa de origem =====
def corpo_preto(R, tec, col, luva, bota, faixa, cinto=None, calca=None):
    def f(d):
        u, v, P = d['u'], d['v'], d['P']; c, r = couro(d, tec if calca is None else np.where(((P[:, 2] < .96) & (np.abs(P[:, 0]) < .3))[:, None], calca, tec), .165, 1.05, .86); px = Px(d, c, r); mo = np.abs(P[:, 0])
        tor = S(.295, .315, u) * (1 - S(.685, .705, u)) * (1 - S(.80, .82, v)) * (mo < .3); am = np.maximum(d['amar'], (P[:, 1] > .06) * S(1.408, 1.414, P[:, 2]) * (1 - S(1.485, 1.495, P[:, 2])) * (1 - S(.100, .108, mo))); L = d['L'] * (1 - am) + .17 * am; dd = {**d, 'L': L}
        c, r = couro(dd, col, .165, 1.25, .72); px.poe(tor, c, r); fr = (mo < .235) * (P[:, 2] > .93) * (P[:, 2] < 1.47) * ((P[:, 1] < -.115) | (P[:, 1] > .12)); tor = np.maximum(tor, fr); cx = (P[:, 2] > .5) * (P[:, 2] < .82) * (P[:, 0] > .175) * S(.02, .05, d['sd']); tor = np.maximum(tor, cx); c, r = couro(dd, col, .165, 1.25, .72); px.poe(tor, c, r); cin = np.maximum(tor * (P[:, 2] < 1.02), (P[:, 2] < 1.04) * (P[:, 2] > .955) * (mo < .24)); c, r = couro(dd, cinto if cinto is not None else col * .7, .165, 1.2, .6); px.poe(cin, c, r)
        fx = np.maximum(braco(d, 'L', .115, .150, R), braco(d, 'R', .115, .150, R)) * (1 - tor); px.poe(fx, faixa * np.clip(d['L'] / .165, .6, 1.25)[:, None], .5); px.h += fx * .0012
        lu = S(.545, .56, mo) * (P[:, 2] < 1.2); c, r = couro(d, luva, .15, 1.2, .62); px.poe(lu, c, r); bo = (1 - S(.215, .235, P[:, 2])); c, r = couro(d, bota, .13, 1.2, .5); px.poe(bo, c, r)
        pe = S(.35, .6, d['pele']) * lu; px.poe(pe, d['cor'] * RGB(235, 205, 190) / RGB(235, 215, 205), .5, 1.); suja(px, TERRA * .8, q=.35); return costas(px, faixa * .92, 1.345, 1.405, .135)
    return f
def corpo_acu(R, tec, col, luva, bota, faixa, joelho, padrao=None, pack=None, calca=None, pelecor=None, faixas='LR', larg=(.12, .165), curta=False, atras=None):
    """uniforme com camuflagem de fabrica: a camuflagem sai, entra tinta lisa ou padrao proprio; colete, correias, luvas e botas tingidos pela luminancia"""
    def f(d):
        u, v, P = d['u'], d['v'], d['P']; mo = np.abs(P[:, 0]); perna = (P[:, 2] < .93) & (mo < .3); base = np.where((perna[:, None]), calca if calca is not None else tec, tec)
        if padrao is not None: base = padrao(P, perna)
        c, r = tecido(d, base); px = Px(d, c, r); lado = np.maximum(1 - S(.30, .315, u), S(.695, .71, u)); tor = (1 - lado) * (mo < .3) * (v < .73) * S(.99, 1.0, P[:, 2])
        cam = S(.16, .34, d['cool']); web = tor * (1 - cam); c, r = couro(d, col, .56, 1.5, .8); px.poe(tor * (d['L'] > .02), c, r); c, r = tecido(d, np.broadcast_to(pack if pack is not None else col * .8, base.shape), .8); px.poe(tor * cam, c, r)
        # correias do joelho e joelheira
        jo = (P[:, 2] > .36) & (P[:, 2] < .66) & (mo < .3); co = jo * (1 - S(.10, .22, d['cool'])); c, r = couro(d, col * .9, .47, 1.3, .7); px.poe(co, c, r); jp = jo * (P[:, 1] < -.03) * S(.55, .75, d['cool']) * S(1.12, .98, np.hypot((mo - .118) / .058, (P[:, 2] - .497) / .072)) if joelho is not None else jo * 0.; c, r = couro(d, joelho if joelho is not None else col, .47, 1., .5); px.poe(jp, c, r)
        lu = (np.maximum(S(.548, .562, mo), S(.840, .846, v) * (mo > .5)) if curta else S(.862, .867, v) * (mo > .5)) * (P[:, 2] < 1.2); c, r = couro(d, luva, .40, 1.25, .66); px.poe(lu, c, r); bo = 1 - S(.20, .215, P[:, 2]); bo = np.maximum(bo, (1 - S(.235, .25, P[:, 2])) * (1 - S(.05, .16, d['cool']))); c, r = couro(d, bota, .70, 1.5, .6); px.poe(bo, c, r)
        pe = S(.4, .7, d['pele']) * (P[:, 2] > .95) * (mo > .3) * (1 - lu)
        if curta: pe = np.maximum(pe, S(.45, .46, mo) * (P[:, 2] < 1.25)) * (1 - lu)
        px.poe(pe, d['cor'] * (pelecor if pelecor is not None else 1.), .52, 1.)
        for l in faixas: fx = braco(d, l, *larg, R) * (1 - tor) * (1 - pe); px.poe(fx, faixa * np.clip(1 - np.clip(d['sulco'], 0, 1) * .5, .4, 1)[:, None], .6); px.h += fx * .0012
        suja(px, TERRA * (.8 if atras is not None else 1), q=.4); return costas(px, atras, 1.345, 1.405, .115) if atras is not None else px
    return f
def equip(col, ref=.42, metal=None, camu=True):
    def f(d):
        c, r = couro(d, col, ref, 1.3, .72)
        if camu: a, b = tecido(d, np.broadcast_to(col, c.shape), .82); m = S(.16, .34, d['cool']) * S(.03, .06, d['sd']); c = mix(c, a, m); r = mix(r, b, m)
        px = Px(d, c, r); return suja(px, TERRA, q=.3)
    return f
casco_mil = lambda d: S(.245, .26, d['v']) * (1 - S(.66, .67, d['v'])) * S(.20, .27, d['larga'])
def capacete(col, ref, faixa=None, camu=False, resto=PRETO, corte=None, rug=.6, fv=.55, z0=1.7445):
    """casco tingido + correias escuras; faixa refletiva em volta"""
    def f(d):
        P = d['P']; casco = corte(d) if corte else um(d, 1); a, r = (tecido(d, np.broadcast_to(col, (len(P), 3)), rug) if camu else couro(d, col, ref, 1.1, rug)); b, q = couro(d, resto, .16, 1., .6); px = Px(d, mix(b, a, casco), mix(q, r, casco)); n = fbm(P, 60, 2, 9); px.c = mix(px.c, px.c * 1.5 + .01, S(.66, .8, n) * .35 * casco)
        if faixa is not None: z = P[:, 2]; m = S(z0 - .001, z0 + .001, z) * (1 - S(z0 + .018, z0 + .020, z)) * casco * (d['v'] > fv); px.poe(m, faixa, .45); px.h += m * .0008
        return px
    return f
def cabeca(chapeu=None, cor=None, balaclava=None, tom=1., ref=.17):
    """rosto: pele fica; gorro ou balaclava tingidos"""
    def f(d):
        px = Px(d, d['cor'] * tom, np.clip(.62 - d['sp'] * .5, .38, .7)); px.pele = um(d, 1.); olho = (d['P'][:, 1] < -.085) & (np.abs(d['P'][:, 2] - 1.686) < .016) & (d['u'] < .56) & ((d['v'] > .8) | (d['v'] < .12)); px.r = np.where(olho, .18, px.r)
        if balaclava is not None: m = 1 - S(.35, .62, d['pele']); m = m * (1 - olho); c, r = couro(d, balaclava, .16, 1.15, .88); px.poe(m, c, r, 0)
        if chapeu is not None: m = chapeu(d); c, r = tecido(d, np.broadcast_to(cor, d['P'].shape), .92) if chapeu is bone else couro(d, cor, ref, 1.05, .92); px.poe(m, c, r, 0)
        return px
    return f
def bone(d): c = d['cor']; return (1 - S(.35, .6, (c[:, 0] - c[:, 2]) / (c.max(1) + .004))) * (d['v'] > .46) * ~((((d['u'] < .165) & (d['v'] > .64)) | ((d['u'] < .35) & (d['v'] > .83))) & (d['P'][:, 1] < .03)) * (d['P'][:, 2] > 1.66)
def liso(cor, rug=.9, ref=.12):
    """peca de pano escura de origem (bone): so relevo e sombra, sem letreiro"""
    def f(d): c, r = tecido({**d, 'sulco': d['sulco'] * .8}, np.broadcast_to(cor, d['P'].shape), rug); return suja(Px(d, c, r), TERRA, q=.3)
    return f
def gorro(d): a = np.abs(d['u'] - .5); b = .181 + .150 * S(.02, .24, a) + .03 * S(.24, .45, a); return (1 - S(b - .004, b + .004, d['v'])) * (d['v'] < .4) * (1 - S(.5, .8, d['pele']))
# ===== operadores =====
def ops():
    pad = lambda P, perna: manchas(P, [AREIA, AREIA2 * 1.05, OSSO, FERR * .8 + AREIA2 * .2], (5.5, 5.5, 10), 3, (.50, .62, .665))
    return {
        'm1': dict(time=0, nome='Âncora', base='Police_Male_02', tira=('pistol', 'opacity'), regras=lambda R: {'body': corpo_preto(R, PETR, COLETE, PRETO, PRETO * 1.1, CINZA, cinto=GRAF, calca=CALCA), 'equipment': equip(GRAF, .17, camu=False), 'head': cabeca(balaclava=RGB(42, 44, 48)), 'helmet': capacete(CASCO, .30, CINZA, resto=PRETO, corte=lambda d: S(.60, .63, d['v']) * (1 - S(.90, .93, d['v'])))}, extras=[]),
        'b1': dict(time=1, nome='Fagulha', base='Military_Male_03', tira=('pistol', 'head', 'helmet'), cabeca=('Delivery_Male_01', ('head',)), regras=lambda R: {'body': corpo_acu(R, AREIA, MARR, TERRA, MARR * 1.15, FERR, MARR, padrao=pad, pack=MARR * .85, larg=(.075, .125), curta=True), 'equipment': equip(MARR * 1.25), 'head': cabeca(gorro, FERR), 'scarf': PC.pinta_lenco(FERR, OSSO), 'pack': PC.pinta_mochila(TERRA, MARR, FERR), 'roll': PC.pinta_rolo(FERR * .8, MARR)}, extras=['scarf', 'pack']),
        'm2': dict(time=0, nome='Baliza', base='Military_Male_04', tira=('pistol',), regras=lambda R: {'body': corpo_acu(R, PETR, COLETE * .95, PRETO, PRETO * 1.5, CINZA, GRAF2, pack=COLETE * .8, calca=CALCA, atras=CINZA * .92), 'equipment': equip(COLETE * .8), 'head': cabeca(), 'helmet': capacete(CASCO * .9, .30, CINZA, camu=True, corte=casco_mil, rug=.82, fv=0)}, extras=[]),
        'm3': dict(time=0, nome='Quilha', base='Military_Female_02', tira=('pistol',), mulher=True, regras=lambda R: {'body': corpo_acu(R, PETR, COLETE * 1.05, PRETO, PRETO * 1.3, CINZA, GRAF2, padrao=lambda P, perna: manchas(P, [CALCA * 1.1, GRAF * .7, PETR2 * .8, CALCA * 2.6], (7, 7, 13), 9, (.49, .60, .66)), pack=COLETE * .85, atras=CINZA * .92), 'equipment': equip(COLETE * .9), 'head': cabeca(), 'helmet': capacete(CASCO * 1.1, .30, CINZA, camu=True, corte=casco_mil, rug=.8, fv=0)}, extras=[]),
        'b2': dict(time=1, nome='Restinga', base='Military_Male_01', tira=('pistol', 'head', 'helmet'), cabeca=('Military_Male_06', ('head',)), regras=lambda R: {'body': corpo_acu(R, AREIA, MARR * 1.05, MARR, MARR * 1.3, FERR, None, pack=TERRA * .8, calca=TERRA * 1.15), 'equipment': equip(TERRA * .85), 'combat_knife': equip(MARR * .8, camu=False), 'head': cabeca(bone, OSSO * .92), 'scarf': PC.pinta_lenco(OSSO * .9, FERR), 'pack': PC.pinta_mochila(FERR * .75 + MARR * .25, MARR, OSSO), 'roll': PC.pinta_rolo(TERRA * 1.1, MARR)}, extras=['scarf', 'pack']),
        'b3': dict(time=1, nome='Duneira', base='Military_Female_01', tira=('pistol', 'head', 'helmet'), cabeca=('Security_Female_01', ('head', 'hat')), mulher=True, regras=lambda R: {'body': corpo_acu(R, OSSO, FERR * .55 + MARR * .3, MARR, TERRA * .9, FERR, MARR, padrao=lambda P, perna: manchas(P, [AREIA2 * 1.1, TERRA * .95, AREIA * 1.08, MARR * 1.2], (8, 8, 14), 21, (.50, .57, .67)), pack=MARR), 'equipment': equip(MARR * 1.05), 'head': cabeca(), 'hat': liso(FERR), 'scarf': PC.pinta_lenco(AREIA * .9, MARR), 'pack': PC.pinta_mochila(AREIA2 * .85, MARR, FERR), 'roll': PC.pinta_rolo(FERR * .85, MARR)}, extras=['scarf', 'pack']),
    }
def monta(k, o, T=2048, N0=8900):
    t0 = time.time(); limpa(); d = le(o['base'], tira=o['tira']); Rm = d['R']
    if o.get('mulher'): Rm = le('Military_Male_03', so=('pistol',))['R']; d = veste(d, Rm)
    if o.get('corta'): pe = pedacos(d); d = filtra(d, ~o['corta'](d, pe))
    if o.get('cabeca'): h = le(o['cabeca'][0], so=o['cabeca'][1]); h = veste(h, Rm) if o.get('mulher') else h; d = junta([d, h])
    if o.get('ajusta'): d = o['ajusta'](d)
    d = torce(d); ex = [PC.PECAS[x](Rm) for x in o['extras']]; d = junta([d] + ex); v = escondidas(d); fica = v >= 2; n0 = len(d['T']); d = filtra(d, fica); print(k, 'triangulos', n0, '-> visiveis', len(d['T']))
    cheio = para_blender(d, 'cheio'); partes = {}; nome = [m.split(':')[1] for m in d['M']]; tot = len(d['T']); prio = {'head': 1.35, 'scarf': 1.2, 'pack': 1.2, 'roll': 1.2}; pes = {p: nome.count(p) * prio.get(p, 1.) for p in set(nome)}; s = sum(pes.values()); objs = []
    if tot > N0:
        for p in pes: x = para_blender(filtra({q: (w.copy() if hasattr(w, 'copy') else w) for q, w in d.items()}, np.array([n == p for n in nome])), p); reduz(x, min(nome.count(p), int(N0 * pes[p] / s))); objs.append(x)
        ativa(objs[0]); [x.select_set(True) for x in objs]; bpy.ops.object.join(); ob = objs[0]; reduz(ob, N0)
    else: ob = para_blender(d, 'l0')
    normais_de(ob, cheio)
    # densidade igual por ilha, com reforco no rosto e desconto no que quase nao se ve
    q = de_blender(ob); T3 = q['P'][q['T']]; a3 = np.linalg.norm(np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]), axis=1); e = q['U']; au = np.abs((e[:, 1, 0] - e[:, 0, 0]) * (e[:, 2, 1] - e[:, 0, 1]) - (e[:, 2, 0] - e[:, 0, 0]) * (e[:, 1, 1] - e[:, 0, 1]))
    ch = np.round(np.concatenate([q['T'][..., None], e * 4096], -1).reshape(-1, 3)).astype(int); mt = np.unique(q['M'], return_inverse=True)[1]; ch = np.c_[ch, np.repeat(mt, 3)]; _, w = np.unique(ch, axis=0, return_inverse=True); w = w.reshape(-1, 3)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    g = coo_matrix((np.ones(len(w) * 2), (np.r_[w[:, 0], w[:, 1]], np.r_[w[:, 1], w[:, 2]])), (w.max() + 1,) * 2); il = connected_components(g, directed=False)[1][w[:, 0]]; ni = il.max() + 1; k3 = np.sqrt(np.bincount(il, a3, ni) / np.maximum(np.bincount(il, au, ni), 1e-12)); pw = {'head': 1.5, 'helmet': .95, 'equipment': .85, 'pack': .8, 'roll': .7, 'scarf': 1.}; mat = np.array([m.split(':')[1] for m in q['M']])
    esc = np.array([k3[i] * pw.get(m, 1.) for i, m in zip(il, mat)]); olho = np.zeros(ni, bool); esc = np.clip(esc, 0, np.percentile(esc, 99.5)); ob.data.calc_loop_triangles(); de_pol = np.array([t.polygon_index for t in ob.data.loop_triangles]); por = np.zeros(len(ob.data.polygons)); por[de_pol] = esc; atlas(ob, lambda n, p: por[p.index]); print('  ilhas', ni)
    l0 = de_blender(ob); usa = np.zeros((512, 512), bool); tri, ba = pinta_tri(l0['A'], T); ok = tri >= 0; print('  atlas usado %.0f%%' % (ok.mean() * 100), 'tempo %.0f s' % (time.time() - t0)); print('  densidade: %.0f pixels/m (1K)' % (np.sqrt(ok.sum() / (a3.sum() / 2)) / 2))
    # oclusao
    AO = oclusao(ob, 1024); AO = np.asarray(Image.fromarray((AO * 255).astype(np.uint8)).resize((T, T), Image.BILINEAR)).astype(np.float32) / 255
    # cor, relevo, aspereza
    cor = np.zeros((T, T, 3), np.float32); no = np.zeros((T, T, 2), np.float32); ru = np.zeros((T, T), np.float32); pele = np.zeros((T, T), np.float32); alt = np.zeros((T, T), np.float32); reg = o['regras'](Rm); y, x = np.nonzero(ok); ti = tri[y, x]; bb = ba[y, x]; P = np.einsum('nc,ncd->nd', bb, l0['P'][l0['T'][ti]]); Nn = np.einsum('nc,ncd->nd', bb, l0['N'][ti]); U = np.einsum('nc,ncd->nd', bb, l0['U'][ti]); mats = l0['M'][ti]
    eu = l0['U'][:, 1:] - l0['U'][:, :1]; ea = l0['A'][:, 1:] - l0['A'][:, :1]; dt = eu[:, 0, 0] * eu[:, 1, 1] - eu[:, 0, 1] * eu[:, 1, 0]; inv = np.stack([np.stack([eu[:, 1, 1], -eu[:, 0, 1]], -1), np.stack([-eu[:, 1, 0], eu[:, 0, 0]], -1)], 1) / np.where(np.abs(dt) < 1e-14, 1e-14, dt)[:, None, None]; J = np.einsum('tij,tjk->tik', inv, ea); J /= np.sqrt(np.abs(np.linalg.det(J)) + 1e-20)[:, None, None]
    for m in np.unique(mats):
        f = mats == m; p = m.split(':')[1]
        if m.startswith('proc:'): px, n2 = reg[p](dict(P=P[f], N=Nn[f], u=U[f, 0], v=U[f, 1], L=np.zeros(f.sum())), Px), np.zeros((f.sum(), 2))
        else: px, dd = compoe(m, P[f], Nn[f], U[f], reg[p]); n2 = np.stack([dd['nx'], dd['ny']], 1)
        n2 = np.einsum('nj,njk->nk', n2, J[ti[f]]); cor[y[f], x[f]] = px.c; no[y[f], x[f]] = n2; ru[y[f], x[f]] = px.r; pele[y[f], x[f]] = px.pele; alt[y[f], x[f]] = px.h
    mpp = np.sqrt((a3.sum() / 2) / ok.sum()); al = sangra(alt, ok); gy, gx = np.gradient(nd.gaussian_filter(al, .8)); no[..., 0] -= gx / mpp * 1.2; no[..., 1] += gy / mpp * 1.2
    cor, no, ru, pele, AO = [sangra(i, ok) for i in (cor, no, ru, pele, AO)]; c1 = srgb(metade(cor, np.ones_like(ok))[0]); n1 = metade(no, np.ones_like(ok))[0]; r1 = metade(ru, np.ones_like(ok))[0]; a1 = metade(AO, np.ones_like(ok))[0]
    ll = np.linalg.norm(n1, axis=-1, keepdims=True); n1 = n1 * np.minimum(1, .95 / np.maximum(ll, 1e-6)); grava(f'{TMP}/{k}_c.png', c1); grava(f'{TMP}/{k}_n.png', np.dstack([n1 * .5 + .5, r1, a1])); Image.fromarray((np.clip(c1, 0, 1) * 255).astype(np.uint8)).save(f'{TMP}/{k}_c.jpg')
    # niveis de detalhe
    niveis = [l0]
    for n in (2950, 880): x = ob.copy(); x.data = ob.data.copy(); bpy.context.scene.collection.objects.link(x); reduz(x, n); normais_de(x, cheio); niveis.append(de_blender(x)); x.hide_render = True
    grava_malha(k, o, niveis, pele, T, Rm); cheio.hide_render = True; return ob
def oclusao(ob, T):
    im = bpy.data.images.new('ao', T, T, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; ant = list(ob.data.materials); m = bpy.data.materials.new('ao'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
    for i in range(len(ant)): ob.data.materials[i] = m
    for x in bpy.context.scene.objects: x.hide_render = x != ob
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; w = s.world or bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .35; ativa(ob); ob.data.uv_layers.active = ob.data.uv_layers['atlas']; bpy.ops.object.bake(type='AO', margin=6); a = np.empty(T * T * 4, np.float32); im.pixels.foreach_get(a)
    for i, q in enumerate(ant): ob.data.materials[i] = q
    return np.clip(nd.gaussian_filter(a.reshape(T, T, 4)[::-1, :, 0], .7), 0, 1)
def grava_malha(k, o, niveis, pele, T, R):
    """eixo do jogo: x = -x, y = z, z = y (frente -Z, direita +X)"""
    eixo = lambda v: np.stack([-v[..., 0], v[..., 2], v[..., 1]], -1); L = []; b = bytearray()
    for d in niveis:
        nt = len(d['T']); vi = d['T'].reshape(-1); N = d['N'].reshape(-1, 3); A = d['A'].reshape(-1, 2); ch = np.c_[vi, np.round(N * 60), np.round(A * 8192)].astype(int); _, i0, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); v = vi[i0]; W = d['W'][v]; q = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, q, 1); w /= w.sum(1, keepdims=True); w8 = np.floor(w * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1)
        a = A[i0]; pl = pele[np.clip(((1 - a[:, 1]) * T).astype(int), 0, T - 1), np.clip((a[:, 0] * T).astype(int), 0, T - 1)]; n = N[i0]; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        for x in (eixo(d['P'][v]), eixo(n), np.stack([a[:, 0], 1 - a[:, 1]], 1), q, w8 / 255., pl[:, None]): b += np.asarray(x, np.float32).tobytes()
        b += inv.astype(np.uint32).tobytes(); L.append(dict(verts=len(v), ind=len(inv))); print('  nivel', len(L) - 1, nt, 'tri', len(v), 'vert')
    json.dump(dict(nome=k, op=o['nome'], time=o['time'], niveis=L, ossos=NOMES), open(f'{TMP}/{k}.json', 'w')); open(f'{TMP}/{k}.bin', 'wb').write(b)
if __name__ == '__main__':
    os.makedirs(TMP, exist_ok=True); O = ops()
    for k in [a for a in sys.argv[1:] if a in O]:
        ob = monta(k, O[k])
        if '--ver' in sys.argv:
            VER.cena(); m = VER.mat_fonte('ver', f'{TMP}/{k}_c.png'); nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TMP}/{k}_n.png'); t.image.colorspace_settings.name = 'Non-Color'; t.image.alpha_mode = 'CHANNEL_PACKED'; se = nt.nodes.new('ShaderNodeSeparateColor'); co = nt.nodes.new('ShaderNodeCombineColor'); co.inputs[2].default_value = 1; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'atlas'; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            nt.links.new(t.outputs[0], se.inputs[0]); nt.links.new(se.outputs[0], co.inputs[0]); nt.links.new(se.outputs[1], co.inputs[1]); nt.links.new(co.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs['Normal']); nt.links.new(se.outputs[2], b.inputs['Roughness']); ob.data.uv_layers['atlas'].active_render = True
            for i in range(len(ob.data.materials)): ob.data.materials[i] = m
            VER.foto(f'{TMP}/{k}_ver', alvo=(0, 0, .93), dist=4.2, ang=(-25, 65, 180), w=620, h=900); VER.foto(f'{TMP}/{k}_rosto', alvo=(0, 0, 1.6), dist=1.3, ang=(-20, 60, 200), w=600, h=600)
