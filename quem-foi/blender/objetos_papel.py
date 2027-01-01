"""Envelope fechado e aberto (720x520 transparente), verso da carta (480x640) e icone (512x512).
python3 objetos_papel.py envelope|aberto|verso|icone <escala> <amostras> <saida>     1 unidade = 100 px na tela"""
from objetos import *
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, TOPO, BASE = 3.36, .65, -2.44          # mesmo corpo nos dois envelopes: boca a 37% e lacre a 56% da altura (pedido da animacao)
def uv_xy(o, x0, x1, y0, y1):
    P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); i = np.empty(len(o.data.loops), np.int32); o.data.loops.foreach_get('vertex_index', i); u = o.data.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.stack([(P[i, 0] - x0) / (x1 - x0), (P[i, 1] - y0) / (y1 - y0)], 1).astype(np.float32).ravel())
def forro():
    """forro de seda cor de vinho com losangos e estrelinhas douradas"""
    w, h = 1360, 1000; im = Image.new('RGB', (w, h), (74, 16, 34)); d = ImageDraw.Draw(im); p = 68
    for i in range(-20, 40): d.line([(i * p, 0), (i * p + h, h)], fill=(104, 28, 48), width=5); d.line([(i * p, 0), (i * p - h, h)], fill=(104, 28, 48), width=5)
    for j in range(0, h // (p // 2) + 2):
        for i in range(-1, w // p + 2): x = i * p + (p // 2 if j % 2 == 0 else 0); y = j * p / 2; r = 11; d.polygon([(x + (r if k % 2 == 0 else r * .36) * math.sin(k * math.pi / 4), y - (r if k % 2 == 0 else r * .36) * math.cos(k * math.pi / 4)) for k in range(8)], fill=(206, 152, 66))
    return np.asarray(im, np.float32) / 255
def carimbo():
    """papel com filete dourado e carimbo apagado"""
    w, h = 2016, 926; im = Image.new('L', (w, h), 0); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 74); t = Image.new('L', (760, 170), 0); d = ImageDraw.Draw(t); d.rounded_rectangle([8, 8, 751, 161], 22, outline=255, width=12); d.text((380, 84), 'CONFIDENCIAL', font=f, fill=255, anchor='mm'); t = t.rotate(4, expand=True, resample=3); im.paste(t, (1008 - t.width // 2, 745 - t.height // 2)); rn = np.random.default_rng(8); n = np.asarray(Image.fromarray((rn.random((130, 280)) * 255).astype(np.uint8)).resize((w, h), 3), np.float32) / 255; a = np.asarray(im, np.float32) / 255 * np.clip((n - .22) * 3.2, 0, 1); return np.dstack([a] * 3)
def aba_papel(nome, y0, y1, m, z0=.10, z1=.16, bojo=.10, larg=W, ponta=.16, n=40, k=41):
    """aba triangular de ponta arredondada, da dobra y0 ate o bico y1"""
    L = []; H = abs(y1 - y0); r = .62
    for v in np.r_[np.linspace(0, .80, n - 14), np.linspace(.82, 1, 14)]: d = (1 - v) * H; lw = min(larg * (1 - v * .93), math.sqrt(max(0, 2 * r * d - d * d)) * 1.25 if d < r * .8 else 9); s = np.linspace(-1, 1, k); L.append(np.stack([s * lw, np.full(k, y0 + (y1 - y0) * v), z0 + (z1 - z0) * v + bojo * math.sin(math.pi * min(1, v * 1.02)) ** .7 * (1 - .35 * s ** 2)], 1))
    P, F = grade(A(L), False); return malha(nome, P, F, m, 1, .022, True, 0), A(L)
def filete(C, m, r=.014): return malha('filete', *tubo(C, r, 8), m)
def corpo_env(aberto):
    pa = papel('papel', '#f2d9a0'); a = No(pa); tx = a.n('TexImage', {'Vector': a.n('UVMap').outputs[0]}, image=imagem('carimbo', carimbo()), extension='CLIP').outputs[0]; l_ = a.b.inputs['Base Color'].links[0].from_socket; a.liga(a.mix(a.conta('MULTIPLY', a.n('RGBToBW', {0: tx}).outputs[0], .72), l_, lin('#a3221c')), 'Base Color'); pb = papel('papelb', '#e9cd90'); la = latao('fio', '#d8a544', .22, .2); fr = mat('forro', '#ffffff', .42, Sheen_Weight=.6); q = No(fr); q.liga(q.n('TexImage', {'Vector': q.n('UVMap').outputs[0]}, image=imagem('forro', forro())).outputs[0], 'Base Color')
    o = placa('costas', [(-W, BASE), (W, BASE), (W, TOPO), (-W, TOPO)], -.03, 0, pb, .02); f = placa('dentro', [(-W + .05, BASE + .1), (W - .05, BASE + .1), (W - .05, TOPO - .03), (-W + .05, TOPO - .03)], 0, .01, fr, .003); uv_xy(f, -W, W, TOPO - 4.94, TOPO)
    def painel(n, C, z, m, curva_=.05):                     # lados e fundo, um pouco bojudos
        x = placa(n, C, z, z + .022, m, .012); return x
    yb = TOPO - .98
    for e in (-1, 1): C = [(e * W, TOPO), (e * .10, yb - .22), (e * .0, yb - .40), (e * W, BASE)]; painel('lado', C if e < 0 else C[::-1], .045, pb)
    n = 41; s = np.linspace(-1, 1, n); L = []                 # bolso da frente, de baixo para cima
    for v in np.linspace(0, 1, 26): lw = W * (1 - v) + .20 * v; yy = BASE + (yb - .05 - BASE) * v; L.append(np.stack([s * W, BASE + (np.minimum(yy, BASE + (yb - .05 - BASE) * 1.0) - BASE) * np.ones(n) * (1 - .0 * s), .085 + .09 * math.sin(math.pi * v * .9) * (1 - s ** 2 * .6)], 1))
    Q = A(L); alt = (BASE + .12 + (yb - .04 - BASE - .12) * (1 - np.sqrt(s ** 2 + .004)) ** 1.0); Q[:, :, 1] = BASE + (alt - BASE)[None] * np.linspace(0, 1, 26)[:, None]; P, F = grade(Q, False); o = malha('bolso', P, F, pa, 1, .024, True, 0); uv_xy(o, -W, W, BASE, TOPO); filete(Q[-1, 3:-3] + A([0, -.075, .016]), la)
    return pa, pb, la, fr
def lacre_partido(c, r, m, rn):
    """lacre quebrado em dois pedacos, com a fresta em zigue-zague"""
    for o in lacre((0, 0, 0), r, m, rn):
        P = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); F = [list(f.vertices) for f in o.data.polygons]; z = lambda x: r * (.10 + .55 * x / r + .13 * (2 * np.abs(((x / r * 2.3) % 1) - .5) - .5)); bpy.data.objects.remove(o)
        for s, d, g in ((1, (-.02, .035), 0), (-1, (.05, -.075), -9)):
            f = [q for q in F if s * (P[q, 1].mean() - z(P[q, 0].mean())) > 0]
            if f: u = np.unique(np.concatenate(f)); k = np.full(len(P), -1); k[u] = np.arange(len(u)); malha('lacre', gira(P[u], (0, 0, 1), g) + A(c) + A([*d, 0]), [[k[i] for i in q] for q in f], m, 1, .05, True, -1)
def luz_env(): luz((-5, 5.5, 6), (0, -.6, 0), 560, 1.8, (1, .93, .80)); luz((5, -5, 6), (0, 0, 0), 120, 4, (.75, .84, 1.)); luz((-1, 9, 9), (0, 0, 0), 260, 5, (1, .97, .92))
def envelope(aberto):
    mundo((.9, .92, 1.), .30); pa, pb, la, fr = corpo_env(aberto); rn = dados(70); ce = cera('#a8141d')
    if not aberto:
        o, L = aba_papel('aba', TOPO, -.84, papel('papelc', '#f5dea8'), .13, .20, .07); B = np.vstack([L[1:-1, 0] + A([.16, -.01, .020]), L[1:-1, -1][::-1] + A([-.16, -.01, .020])]); k = np.abs(B[:, 0]) < W - .34; filete(curva(B[k][::3], 140), la); lacre((0, -.31, .25), .56, ce, rn)
        for x, y, r in ((.66, -.56, .05), (-.60, -.70, .035)): malha('pingo', *esfera((x, y, .24), 1, 16, (r, r, .025)), ce)
    else:
        o, L = aba_papel('aba', TOPO, 2.42, papel('papelc', '#efd69b'), .0, .10, .12); f = malha('forroaba', *grade(L * A([.955, 1, 1]) + A([0, 0, .016]) - A([0, 0, 0]), False), fr, 1); uv_xy(f, -W, W, TOPO - 2.2, TOPO + 2.74); B = np.vstack([L[1:-1, 0] + A([.20, -.02, .030]), L[1:-1, -1][::-1] + A([-.20, -.02, .030])]); filete(curva(B[::3], 160), la)
        lacre_partido((0, 1.88, .20), .47, ce, rn)
    luz_env(); camera((0, 0, 20), (0, 0, 0), orto=7.2)
# ---------- verso ----------
def desenho_verso(w=1440, h=1920):
    """mascaras: ouro (relevo dourado) e fundo (verniz discreto)"""
    o = Image.new('L', (w, h), 0); f = Image.new('L', (w, h), 0); d, e = ImageDraw.Draw(o), ImageDraw.Draw(f); cx, cy = w / 2, h / 2; p = 96
    for j in range(-1, int(h / p * 2) + 2):
        for i in range(-1, w // p + 2): x = i * p + (p / 2 if j % 2 else 0); y = j * p / 2; e.ellipse([x - 11, y - 17, x + 11, y + 5], fill=255); e.polygon([(x - 5, y), (x + 5, y), (x + 10, y + 20), (x - 10, y + 20)], fill=255)
    def moldura(m, r, l):                                 # quadro com cantos recortados para dentro
        a = np.linspace(0, math.pi / 2, 30); P = []
        for sx, sy, k in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)): X = m if sx > 0 else w - m; Y = m if sy > 0 else h - m; q = [(X + sx * r * math.cos(t), Y + sy * r * math.sin(t)) for t in a]; P += q if k % 2 == 0 else q[::-1]
        P = P[::-1]; d.line(P + [P[0], P[1]], fill=255, width=l, joint='curve')
    moldura(58, 0, 16); moldura(92, 118, 7); moldura(120, 118, 18)
    for sx in (1, -1):
        for sy in (1, -1):
            X, Y = (96 if sx > 0 else w - 96), (96 if sy > 0 else h - 96); G = lambda a, b: (X + sx * a, Y + sy * b); c = G(40, 40); d.ellipse([c[0] - 26, c[1] - 26, c[0] + 26, c[1] + 26], fill=255); d.ellipse([c[0] - 42, c[1] - 42, c[0] + 42, c[1] + 42], outline=255, width=6)
            for b in (0, 1):                              # voluta do canto
                t = np.linspace(0, 1, 90); ang = 4.3 * t; r = 150 * (1 - t) ** 1.15 + 10; u = 250 + 70 * t - r * np.cos(ang) * .9 + 60; v = 110 + r * np.sin(ang) * .8; P = [G(a_ + 0, b_) if b == 0 else G(b_, a_) for a_, b_ in zip(u, v)]
                for i in range(len(P) - 1): k = 5 + 15 * math.sin(math.pi * min(1, i / 70)); d.ellipse([P[i][0] - k / 2, P[i][1] - k / 2, P[i][0] + k / 2, P[i][1] + k / 2], fill=255); d.line([P[i], P[i + 1]], fill=255, width=int(k))
    R = 420; f.paste(0, (0, 0), Image.new('L', (w, h), 0)); e.ellipse([cx - R - 190, cy - R - 190, cx + R + 190, cy + R + 190], fill=0); n = 64
    for i in range(n): a = 2 * math.pi * i / n; r0, r1 = R * .70, R * (1.36 if i % 4 == 0 else 1.20 if i % 2 == 0 else 1.10); g = .020 if i % 2 == 0 else .010; d.polygon([(cx + r0 * math.sin(a - g), cy - r0 * math.cos(a - g)), (cx + r1 * math.sin(a), cy - r1 * math.cos(a)), (cx + r0 * math.sin(a + g), cy - r0 * math.cos(a + g))], fill=255)
    C = lambda r, **k: d.ellipse([cx - r, cy - r, cx + r, cy + r], **k); C(R * .86, fill=0); C(R * .86, outline=255, width=24); C(R * .77, outline=255, width=7); [d.ellipse([cx + R * .815 * math.sin(a) - 9, cy - R * .815 * math.cos(a) - 9, cx + R * .815 * math.sin(a) + 9, cy - R * .815 * math.cos(a) + 9], fill=255) for a in np.linspace(0, 2 * math.pi, 73)[:-1]]
    for a in (0, math.pi):                                # losangos e fios em cima e embaixo
        G = lambda x, y: (cx + (x if a == 0 else -x), cy + (y if a == 0 else -y)); d.polygon([G(0, -700), G(30, -650), G(0, -600), G(-30, -650)], fill=255); [d.line([G(s * 54, -650), G(s * 300, -650)], fill=255, width=8) for s in (-1, 1)]; [d.ellipse([G(s * 330, 0)[0] - 13, G(0, -650)[1] - 13, G(s * 330, 0)[0] + 13, G(0, -650)[1] + 13], fill=255) for s in (-1, 1)]
    return o, f
def verso():
    mundo((.5, .6, .8), .30); o, f = desenho_verso(); alt = o.filter(ImageFilter.GaussianBlur(3.2)); I = lambda n, im: imagem(n, np.dstack([np.asarray(im, np.float32) / 255] * 3)); m = couro('capa', '#0e3a40', .42, .30); a = No(m); uv = a.n('UVMap').outputs[0]
    def tx(n, im): i = I(n, im); i.colorspace_settings.name = 'Non-Color'; return a.n('RGBToBW', {0: a.n('TexImage', {'Vector': uv}, image=i).outputs[0]}).outputs[0]
    g, fu, al = tx('ouro', o.filter(ImageFilter.GaussianBlur(.8))), tx('fundo', f.filter(ImageFilter.GaussianBlur(1.))), tx('alto', alt); c = a.b.inputs['Base Color'].links[0].from_socket; r = a.b.inputs['Roughness'].links[0].from_socket; nn = a.b.inputs['Normal'].links[0].from_socket; a.liga(a.mix(g, a.mix(a.conta('MULTIPLY', fu, .55), c, lin('#1c5c60')), a.mix(a.ruido(1.2, 4), lin('#c98a2e'), lin('#f5cf7c'))), 'Base Color'); a.liga(g, 'Metallic'); a.liga(a.n('Mix', {0: g, 2: r, 3: .24}).outputs[0], 'Roughness'); a.liga(a.relevo(al, .8, .05, nn), 'Normal')
    P, F = grade(A([[(x, y, 0) for x in np.linspace(-2.4, 2.4, 9)] for y in np.linspace(-3.2, 3.2, 9)]), False); k = malha('carta', P, F, m, 0); uv_xy(k, -2.4, 2.4, -3.2, 3.2); la = latao('ouro', '#e9b650', .15, .2); es = mat('escuro', '#071417', .2, Coat_Weight=1.); P, F = torno([(.001, .02), (.66, .02), (.70, .07), (.66, .12)], 64, False); malha('disco', P * A([.95, 1.25, 1]), F, es, 1)
    for e, r in ((1., .085), (.80, .03)): t = np.linspace(0, 2 * math.pi, 90, endpoint=False); malha('aro', *tubo(np.stack([.66 * e * .95 * np.cos(t), .66 * e * 1.25 * np.sin(t), 0 * t + .09], 1), r, 14, True), la)
    br = mat('brilho', '#000000', 1, Emission_Color='#ffc253', Emission_Strength=5.); t = np.linspace(-1.02, math.pi + 1.02, 44); C = [(.185 * math.cos(x), .20 + .185 * math.sin(x)) for x in t]; C = [(.20, -.44)] + C + [(-.20, -.44)]; placa('buraco', C, .03, .06, br, .008); C3 = curva([(*c, .09) for c in C], 120, True); malha('bordaburaco', *tubo(C3, .030, 10, True), la)
    luz((0, 0, .35), (0, 0, 0), 3, .35, (1, .7, .3)); luz((-5, 5, 6), (0, 0, 0), 430, 2.4, (1, .9, .72)); luz((4, -6, 5), (0, 0, 0), 190, (4, 1), (.6, .85, 1.)); luz((0, 1.5, 9), (0, 0, 0), 120, 2., (1, .95, .85)); camera((0, 0, 20), (0, 0, 0), orto=6.4)
# ---------- icone ----------
def icone(fonte):
    """lupa dourada sobre veludo escuro com o ponto de interrogacao do titulo dentro da lente"""
    mundo((.3, .4, .5), .35); n = 120; U, V = np.meshgrid(np.linspace(-5, 5, n), np.linspace(-5, 5, n)); fu = tecido('fundo', '#0c4a4c', .8, 40, .05, .9, mancha=.06)[0]; P, F = grade(np.stack([U, V, -.06 + .05 * np.sin(U * 1.3 + np.sin(V)) * np.cos(V * 1.1)], 2), False); malha('fundo', P, F, fu, 1); la = latao('ouro', '#ecb548', .15, .25); c = A([-.36, .42, .50]); R = 1.56; t = np.linspace(0, 2 * math.pi, 120, endpoint=False)
    G = lambda P: np.asarray(P) + c; P, F = torno([(R * .93, -.20), (R * 1.0, -.25), (R * 1.13, -.20), (R * 1.17, 0), (R * 1.13, .20), (R * 1.0, .25), (R * .93, .20), (R * .91, 0), (R * .93, -.20)], 120, False); malha('aro', G(P), F, la, 1); ds = mat('lente', '#fff0cf', .5, Emission_Color='#ffe2a6', Emission_Strength=.55); a = No(ds); q = a.n('SeparateXYZ', {0: a.attr('repouso').outputs['Vector']}); d = a.conta('SQRT', a.conta('ADD', a.conta('POWER', a.conta('SUBTRACT', q.outputs[0], c[0]), 2), a.conta('POWER', a.conta('SUBTRACT', q.outputs[1], c[1]), 2))); a.liga(a.rampa(a.conta('DIVIDE', d, R), ((.0, '#fff6dc'), (.6, '#ffdf9a'), (1., '#d98a2a'))), 'Base Color'); a.liga(a.rampa(a.conta('DIVIDE', d, R), ((.0, '#ffe9b8'), (.7, '#f2b04a'), (1., '#a8540f'))), 'Emission Color'); P, F = torno([(.001, -.16), (R * .95, -.16)], 96, False); malha('disco', G(P), F, ds)
    d = uni(A([.72, -.72, 0])); e = (d[0], d[1], 0); O = c + d * R * 1.12; T = lambda P: poe_em(P, O, e, (0, 0, 1)); malha('virola', T(torno([(.20, -.05), (.30, 0), (.30, .12), (.24, .18), (.24, .40), (.33, .46), (.33, .62), (.27, .68)], 48, False)[0]), torno([(.20, -.05), (.30, 0), (.30, .12), (.24, .18), (.24, .40), (.33, .46), (.33, .62), (.27, .68)], 48, False)[1], la, 1); P, F = torno([(.26, .60), (.33, .80), (.37, 1.25), (.35, 1.75), (.30, 2.1), (.30, 2.4)], 48, False); ma = foto('cabo', MAD + 'rosewood_veneer1', .35, .4, .4, '#8a3a22', .7, Coat_Weight=1., Coat_Roughness=.05); malha('cabo', T(P), F, ma, 1); P, F = torno([(.28, 2.05), (.37, 2.10), (.38, 2.25), (.30, 2.36), (.001, 2.42)], 48, False); malha('ponteira', T(P), F, la, 1)
    k = bpy.data.curves.new('q', 'FONT'); k.body = '?'; k.font = bpy.data.fonts.load(fonte); k.size = 3.0; k.extrude = .10; k.bevel_depth = .045; k.bevel_resolution = 4; k.align_x = 'CENTER'; k.align_y = 'CENTER'; o = bpy.data.objects.new('q', k); bpy.context.scene.collection.objects.link(o); k.materials.append(mat('letra', '#a5121d', .18, Coat_Weight=1., Coat_Roughness=.04)); bpy.context.view_layer.update(); b = A([tuple(v) for v in o.bound_box]); m = (b.max(0) + b.min(0)) / 2; s = R * 1.50 / np.ptp(b[:, 1]); o.scale = (s, s, 1); o.location = (c[0] - m[0] * s, c[1] - m[1] * s, c[2] + .02)
    vd = mat('vidro', '#ffffff', .0, Transmission_Weight=1., IOR=1.04, Specular_IOR_Level=.9); P, F = torno([(.001, .30), (R * .5, .27), (R * .92, .12)], 96, False); malha('vidro', G(P), F, vd, 1); cu = curva([c + A([R * .74 * math.cos(x), R * .74 * math.sin(x), .30]) for x in np.linspace(1.95, 2.85, 12)], 30); malha('reflexo', *tubo(cu, np.stack([.075 * np.sin(np.linspace(.05, 3.09, 30)) ** .6, np.full(30, .004)], 1), 12, N=np.tile((0, 0, 1.), (30, 1))), mat('reflexo', '#ffffff', .3, Emission_Color='#ffffff', Emission_Strength=1.2))
    luz((-5, 5.5, 7), (0, 0, 0), 620, 2.2, (1, .9, .72)); luz((5.5, -3, 4), (0, 0, 0), 260, (1, 5), (.5, .9, 1.)); luz((2, 6, 3), (0, 0, 0), 180, (4, .8), (1, .8, .5)); camera((0, 0, 20), (0, 0, 0), orto=5.12)
if __name__ == '__main__':
    m, esc, spp, sai = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), os.path.abspath(sys.argv[4]); t = time.time(); w, h, tr = {'envelope': (720, 520, True), 'aberto': (720, 520, True), 'verso': (480, 640, False), 'icone': (512, 512, False)}[m]; limpa(); cena(int(w * esc), int(h * esc), spp, tr, exp=.15 if tr else .1, quique=8)
    if tr: envelope(m == 'aberto')
    elif m == 'verso': verso()
    else: icone(os.environ.get('FONTE', '/tmp/claude-0/s/402155607738/scratchpad/quemfoi/pessoas/shri.ttf'))
    grava(sai); print(m, round(time.time() - t, 1), 's')
