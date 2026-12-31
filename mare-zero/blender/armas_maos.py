"""Bracos e maos de primeira pessoa: luva tatica + manga, uma malha com esqueleto (2 x 19 ossos).
Base anatomica: malha CC0 do MakeHuman (mao e punho). Luva, costuras, protecoes, tira de pulso e manga: feitas aqui (numpy). Nao usa Cycles.
  ferramentas/vez.sh blender python3 blender/armas_maos.py [res]  ->  $TMP/maos.{json,bin}, maos_{c,n,m}.png ; depois node blender/armas_maos_glb.mjs"""
import sys, os, json, math, numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
from scipy import ndimage as nd
MH = '/home/user/_material/makehuman/makehuman/data/'; TMP = os.environ.get('SAIARMAS', '/tmp/claude-0/s/402155607738/scratchpad/mz-arte-armas/armas'); os.makedirs(TMP, exist_ok=True); RES = int(sys.argv[1]) if len(sys.argv) > 1 else 1024
rs = np.random.RandomState(3)
# ---- le a base ----
V = []; F = []; g = ''
for l in open(MH + '3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l[2:].strip()
    elif l.startswith('f ') and g == 'body': F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
V = np.array(V)
for f, k in (('macrodetails/caucasian-male-young.target', 1.), ('macrodetails/universal-male-young-averagemuscle-averageweight.target', .75), ('macrodetails/universal-male-young-maxmuscle-averageweight.target', .25)):
    for l in open(MH + 'targets/' + f):
        if l[0] != '#' and l.strip(): i, x, y, z = l.split(); V[int(i)] += np.array([float(x), float(y), float(z)]) * k
V *= .1 # metros
sk = json.load(open(MH + 'rigs/default.mhskel')); wt = json.load(open(MH + 'rigs/default_weights.mhw'))['weights']; J = lambda n: V[sk['joints'][n]].mean(0); B = sk['bones']
cab = lambda b: J(B[b]['head']); pon = lambda b: J(B[b]['tail'])
OSS = ['braco', 'ante', 'torce', 'mao'] + [f'd{i}{j}' for i in range(1, 6) for j in range(1, 4)]
MAPA = {'upperarm01.R': 0, 'upperarm02.R': 0, 'lowerarm01.R': 1, 'lowerarm02.R': 2, 'wrist.R': 3, **{f'metacarpal{i}.R': 3 for i in range(1, 5)}, **{f'finger{i}-{j}.R': 4 + (i - 1) * 3 + j - 1 for i in range(1, 6) for j in range(1, 4)}}
W = np.zeros((len(V), 19))
for b, k in MAPA.items():
    for i, w in wt.get(b, []): W[i, k] += w
nz = lambda v: v / np.linalg.norm(v)
# ---- referencial da mao: Y para os dedos, Z para fora da palma, X = Y x Z (lado do polegar na direita) ----
pul = cab('wrist.R'); k3 = cab('finger3-1.R'); k2 = cab('finger2-1.R'); k5 = cab('finger5-1.R'); Y = nz(k3 - pul); lado = nz(k2 - k5); Z = nz(np.cross(lado, Y)); X = np.cross(Y, Z)
# a palma: ponta dos dedos dobrada fica do lado da palma
if np.dot(pon('finger3-3.R') - k3 - Y * np.dot(pon('finger3-3.R') - k3, Y), Z) < 0: Z = -Z; X = np.cross(Y, Z)
R = np.stack([X, Y, Z]); L0 = lambda p: (np.asarray(p) - pul) @ R.T # espaco da mao, origem no pulso
esc = .198 / (np.linalg.norm(k3 - pul) + sum(np.linalg.norm(pon(f'finger3-{j}.R') - cab(f'finger3-{j}.R')) for j in (1, 2, 3))); print('escala da mao', round(esc, 3))
P = L0(V) * esc; cb = lambda b: L0(cab(b)) * esc; pt = lambda b: L0(pon(b)) * esc
cot = cb('lowerarm01.R'); omb = cb('upperarm01.R'); print('antebraco', np.linalg.norm(cot), 'braco', np.linalg.norm(omb - cot), 'polegar +x?', cb('finger1-1.R'))
# referencial de cada osso (colunas X flexao, Y ao longo, Z palma)
def quadro(y, z): y = nz(y); x = nz(np.cross(y, z)); return np.stack([x, y, np.cross(x, y)], 1)
Rm = np.eye(3); ossos = [None] * 19
antY = nz(-cot); antZ = nz(np.array([0, 0, 1.]) - antY * antY[2]); Ra = quadro(antY, antZ); brY = nz(cot - omb); Rb = quadro(brY, antZ)
ossos[0] = (omb, Rb, -1); ossos[1] = (cot, Ra, 0); ossos[2] = (cot * .45, Ra, 1); ossos[3] = (np.zeros(3), Rm, 2)
for i in range(1, 6):
    a, b, c, d = cb(f'finger{i}-1.R'), cb(f'finger{i}-2.R'), cb(f'finger{i}-3.R'), pt(f'finger{i}-3.R')
    n = np.cross(b - a, d - b); 
    if i == 1: n = np.cross(c - b, d - c) if np.linalg.norm(np.cross(nz(c - b), nz(d - c))) > .05 else np.cross(b - a, c - b)
    n = nz(n); 
    if i > 1: n = nz(n * .35 + np.array([1., 0, 0]) * np.sign(n[0] or 1) * .65); n = n * np.sign(n[0])
    zs = []
    for j, (p, q) in enumerate(((a, b), (b, c), (c, d))): y = nz(q - p); z = nz(np.cross(n, y)); ossos[4 + (i - 1) * 3 + j] = (p, quadro(y, z), 3 if j == 0 else 4 + (i - 1) * 3 + j - 1)
    print('dedo', i, 'z palma', np.round(ossos[4 + (i - 1) * 3][1][:, 2], 2), 'comp', [round(np.linalg.norm(q - p) * 1000) for p, q in ((a, b), (b, c), (c, d))])
# ---- malha da luva ----
CORTE = -.052; uso = [f for f in F if W[f].sum(1).min() > .4 and (W[f][:, 3:].sum() > .3 or (P[f][:, 1].min() > CORTE and W[f][:, 1:3].sum() > .5)) and P[f][:, 1].min() > CORTE]; us = sorted({i for f in uso for i in f}); mp = {i: j for j, i in enumerate(us)}; print('faces da mao', len(uso))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
me = bpy.data.meshes.new('luva'); me.from_pydata([P[i] for i in us], [], [[mp[i] for i in f] for f in uso]); me.update(); ob = bpy.data.objects.new('luva', me); S.collection.objects.link(ob)
for k in range(19): vg = ob.vertex_groups.new(name=OSS[k]); [vg.add([j], float(W[i, k]), 'REPLACE') for j, i in enumerate(us) if W[i, k] > .002]
m = ob.modifiers.new('s', 'SUBSURF'); m.levels = 1
def aplica(o): dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = n
aplica(ob)
def pesos(o): 
    A = np.zeros((len(o.data.vertices), 19))
    for v in o.data.vertices:
        for gr in v.groups:
            if gr.group < 19: A[v.index, gr.group] = gr.weight
    return A
def alisa(o, it, f=.5, sel=None):
    n = len(o.data.vertices); C = np.array([v.co for v in o.data.vertices]); E = np.array([e.vertices[:] for e in o.data.edges]); g = np.bincount(E.ravel(), minlength=n)[:, None]
    for _ in range(it):
        s = np.zeros_like(C); np.add.at(s, E[:, 0], C[E[:, 1]]); np.add.at(s, E[:, 1], C[E[:, 0]]); d = (s / g - C) * f
        if sel is not None: d *= sel[:, None]
        C = C + d
    for v, c in zip(o.data.vertices, C): v.co = c
    o.data.update(); return C
def param(C, Wv):
    """por vertice: dedo (0 = palma), t ao longo (0 junta .. 3 ponta), angulo (0 = palma, pi = costas)"""
    k = np.argmax(Wv, 1); d = np.where(k >= 4, (k - 4) // 3 + 1, 0); t = np.zeros(len(C)); a = np.zeros(len(C)); r = np.zeros(len(C))
    for i in range(len(C)):
        if d[i] == 0: continue
        j0 = 4 + (d[i] - 1) * 3; bt = None
        for j in range(3):
            p, Q, _ = ossos[j0 + j]; q = ossos[j0 + j + 1][0] if j < 2 else pt(f'finger{d[i]}-3.R'); u = (C[i] - p) @ Q; L = np.linalg.norm(q - p); s = u[1] / L; dd = math.hypot(u[0], u[2]) + max(0, -s, s - 1) * L
            if bt is None or dd < bt[0]: bt = (dd, j + min(1.15, max(-.3 if j == 0 else 0, s)), math.atan2(u[0], u[2]), math.hypot(u[0], u[2]))
        t[i], a[i], r[i] = bt[1:]
    return d, t, a, r
Wv = pesos(ob); C = np.array([v.co for v in ob.data.vertices]); d, t, a, r = param(C, Wv)
alisa(ob, 6, .5, np.where((d > 0) & (t > 2.2), 1., np.where(d > 0, .35, .25))) # tira unha e dobra de pele
C = np.array([v.co for v in ob.data.vertices]); N = np.array([v.normal for v in ob.data.vertices]); sm = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((x - e0) / (e1 - e0), 0, 1))
def alto(C, N, d, t, a, r, fino=False):
    """relevo da luva em metros, usado na malha (macio) e na textura (fino)"""
    h = np.zeros(len(C)); mm = C * 1000; costas = sm(.25, .8, -N[:, 2]); e = .22 if not fino else .05
    ca = np.abs(np.abs(a) - math.pi) # 0 = meio das costas do dedo
    for i, (t0, t1, alt) in ((0, (.26, .80, 1.5)), (1, (.22, .78, 1.2))):
        q = sm(t0 - e, t0 + e * .3, t - i) * (1 - sm(t1 - e * .3, t1 + e, t - i)) * (1 - sm(.62, .62 + (.5 if not fino else .16), ca)) * (d > 1); h += q * alt * 1e-3
    q = sm(1.18 - e, 1.18 + e * .3, t) * (1 - sm(1.8 - e * .3, 1.8 + e, t)) * (1 - sm(.7, .7 + (.5 if not fino else .16), ca)) * (d == 1); h += q * 1.2e-3
    # barra dos nos: quatro gomos sobre as juntas
    s = 0.
    for i in range(2, 6):
        p = ossos[4 + (i - 1) * 3][0] * 1000; dx = mm[:, 0] - p[0]; dy = mm[:, 1] - (p[1] - 3); q = np.sqrt((dx / 9.6) ** 2 + (dy / 12.5) ** 2); s = np.maximum(s, 1 - sm(.62 if fino else .4, 1.05 if fino else 1.5, q))
    return h + s * costas * (d == 0 if fino else 1) * 3.0e-3
G = .0013 + alto(C, N, d, t, a, r); C2 = C + N * G[:, None]
for v, c in zip(ob.data.vertices, C2): v.co = c
ob.data.update()
# ---- costura: divide em palma e costas e abre a UV ----
bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); bm.verts.ensure_lookup_table()
# campo palma(+)/costas(-) por vertice, alisado, e a malha e cortada bem na linha de zero: costura lisa
C = np.array([v.co for v in bm.verts]); Nv = np.array([v.normal for v in bm.verts]); Wv = pesos(ob); d, t, a, r = param(C, Wv); cp = np.where(d > 0, np.cos(a) * .9 + np.where(d == 1, .12, .0), Nv[:, 2] + .05); E_ = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges]); gr = np.bincount(E_.ravel(), minlength=len(C))
for _ in range(26): q = np.zeros(len(C)); np.add.at(q, E_[:, 0], cp[E_[:, 1]]); np.add.at(q, E_[:, 1], cp[E_[:, 0]]); cp = cp * .45 + q / gr * .55
fv = {v: float(x) for v, x in zip(bm.verts, cp)}
for v in bm.verts: # ponto quase na linha: gruda nela, para nao criar triangulo fino
    if abs(fv[v]) < .035: fv[v] = 0.
for e in list(bm.edges):
    x, y = fv[e.verts[0]], fv[e.verts[1]]
    if x * y < 0: ne, nv = bmesh.utils.edge_split(e, e.verts[0], x / (x - y)); fv[nv] = 0.
for f in list(bm.faces):
    z = [v for v in f.verts if fv[v] == 0.]; sg = {fv[v] > 0 for v in f.verts if fv[v] != 0.}
    if len(z) >= 2 and len(sg) == 2:
        try: bmesh.utils.face_split(f, z[0], z[-1])
        except ValueError: pass
bm.normal_update(); bm.faces.ensure_lookup_table(); lp = np.array([sum(fv[v] for v in f.verts) > 0 for f in bm.faces])
for e in bm.edges: e.seam = bool(len(e.link_faces) == 2 and lp[e.link_faces[0].index] != lp[e.link_faces[1].index])
la = bm.faces.layers.int.new('palma')
for f in bm.faces: f[la] = int(lp[f.index]); f.smooth = True
bm.to_mesh(ob.data); bm.free(); kv = ob.vertex_groups.new(name='solta'); sv_ = {i for e in ob.data.edges if e.use_seam for i in e.vertices}; kv.add([v.index for v in ob.data.vertices if v.index not in sv_], 1., 'REPLACE'); kv.add(list(sv_), .02, 'REPLACE'); print('costura', len(sv_))
bpy.context.view_layer.objects.active = ob; ob.select_set(True); ob.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
# ---- tubos: tira do pulso e manga ----
def tubo(nome, ys, raio, n, eixo, grupo, extra=None):
    """ys = lista de (s ao longo, raio x, raio z); eixo(s) -> centro e base (x, y, z)"""
    vs = []; uv = []; fs = []; K = len(ys)
    for k, (s, rx, rz) in enumerate(ys):
        c, Q = eixo(s)
        for i in range(n + 1): b = 2 * math.pi * i / n; vs.append(c + Q[:, 0] * rx * math.sin(b) + Q[:, 2] * rz * math.cos(b)); uv.append((i / n, k / (K - 1)))
    for k in range(K - 1):
        for i in range(n): fs.append((k * (n + 1) + i, k * (n + 1) + i + 1, (k + 1) * (n + 1) + i + 1, (k + 1) * (n + 1) + i))
    return np.array(vs), np.array(uv), fs
LA = np.linalg.norm(cot); LB = np.linalg.norm(omb - cot)
def eixo_b(s): # s = metros a partir do pulso para tras (positivo = para o cotovelo)
    f = sm(LA - .06, LA + .06, np.array(s)); a = -antY * s if s < LA else cot - brY * (s - LA); 
    if abs(s - LA) < .06: u = (s - LA + .06) / .12; p0 = -antY * (LA - .06); p1 = cot; p2 = cot - brY * .06; a = p0 * (1 - u) ** 2 + p1 * 2 * u * (1 - u) + p2 * u * u
    y = nz(antY * (1 - f) + brY * f); return a, quadro(y, antZ)
# secoes da manga: punho justo com elastico, corpo folgado
sec = []; s = .012; NM = 34
for k in range(NM):
    q = k / (NM - 1); s = .010 + (LA + .16) * q ** 1.12; f = sm(.0, .055, np.array(s - .03)); rx = .0302 * (1 - f) + (.0385 + .0105 * sm(.08, .24, np.array(s))) * f; rz = .0240 * (1 - f) + (.035 + .012 * sm(.08, .24, np.array(s))) * f
    if s < .034: rx = .0304 + .0008 * math.sin(k * 3.1); rz = .0242 + .0008 * math.sin(k * 3.1)
    sec.append((s, rx, rz))
sec = [(.013, .0272, .0205), (.0102, .0288, .0226)] + sec
Vm, Um, Fm = tubo('manga', sec, 0, 22, eixo_b, 0)
# dobras grandes na malha
def dobras(ps, an, forca=1.):
    """dobras de tecido: cristas diagonais que se juntam no cotovelo e no punho. ps = m do pulso, an = angulo"""
    u = an / (2 * math.pi); s = ps * 100
    w = .9 * np.sin(2 * math.pi * (u * 1 + s * .021)) + .5 * np.sin(2 * math.pi * (u * 2 - s * .035) + 1.3); c1 = 1 - np.abs(np.sin(s * .52 + w * 1.5 + np.sin(2 * math.pi * u + .7) * 1.2)); c2 = 1 - np.abs(np.sin(s * .83 - w * 1.1 + np.sin(2 * math.pi * u * 2 + 2.) * .9 + 1.)); env = .35 + .9 * np.exp(-((s - 7) / 5.) ** 2) + 1.1 * np.exp(-((s - LA * 100) / 7.) ** 2); mz = .5 + .5 * np.sin(2 * math.pi * (u + .13 * s * .1)); return (np.maximum(c1 ** 2.2 * mz, .85 * c2 ** 2.4 * (1 - mz)) - .3) * env * .0062 * forca * sm(.034, .055, ps)
sv = np.repeat([x[0] for x in sec], 23); av = np.tile(np.arange(23) / 22 * 2 * math.pi, len(sec)); cen = np.array([eixo_b(x[0])[0] for x in sec]).repeat(23, 0); nr = Vm - cen; nr /= np.linalg.norm(nr, axis=1)[:, None]; Vm = Vm + nr * dobras(sv, av)[:, None]
# tira do pulso (velcro) por cima da luva
def eixo_p(s): return np.array([0, s, 0]) + np.array([.0, 0, .0]), np.eye(3)
print('caixa da luva perto do pulso', [np.round((C2[np.abs(C2[:, 1] - y) < .006].min(0), C2[np.abs(C2[:, 1] - y) < .006].max(0)), 4).tolist() for y in (-.02, 0., .012)])
# ---- junta tudo ----
json.dump(dict(cot=cot.tolist(), omb=omb.tolist()), open(TMP + '/maos_dbg.json', 'w'))
def pesa_manga(s):
    w = np.zeros(19); f = float(sm(LA - .055, LA + .055, np.array(s))); w[0] = f; k = float(sm(.02, LA * .8, np.array(s))); w[2] = (1 - f) * (1 - k); w[1] = (1 - f) * k
    if s < .03: q = float(1 - sm(.0, .035, np.array(s))) * .6; w[2] *= 1 - q; w[3] = q
    return w
bpy.ops.object.select_all(action='DESELECT')
mm_ = bpy.data.meshes.new('manga'); mm_.from_pydata(Vm.tolist(), [], Fm); mo = bpy.data.objects.new('manga', mm_); S.collection.objects.link(mo); ul = mm_.uv_layers.new(name='UVMap')
# palma/costas: cada parte da luva em um lugar do atlas; manga em baixo. escala comum em mm por unidade
def dados(o, tipo):
    m = o.data; m.calc_loop_triangles(); T = np.array([x.vertices[:] for x in m.loop_triangles]); TL = np.array([x.loops[:] for x in m.loop_triangles]); u = np.array([l.uv[:] for l in m.uv_layers['UVMap'].data]); return T, u[TL]
dec = ob.modifiers.new('d', 'DECIMATE'); nt = sum(len(p.vertices) - 2 for p in ob.data.polygons); print('luva antes', nt); ALVO = 3700
if nt > ALVO: dec.ratio = ALVO / nt; dec.use_collapse_triangulate = True; dec.vertex_group = 'solta'; dec.vertex_group_factor = 6.; aplica(ob)
T1, U1 = dados(ob, 0); C1 = np.array([v.co for v in ob.data.vertices]); W1 = pesos(ob); pal = np.zeros(len(ob.data.polygons), int); ob.data.attributes['palma'].data.foreach_get('value', pal); m = ob.data; m.calc_loop_triangles(); pal = pal[np.array([x.polygon_index for x in m.loop_triangles])]
area3 = lambda Q: np.linalg.norm(np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]), axis=1).sum() / 2; area2 = lambda Q: np.abs((Q[:, 1, 0] - Q[:, 0, 0]) * (Q[:, 2, 1] - Q[:, 0, 1]) - (Q[:, 1, 1] - Q[:, 0, 1]) * (Q[:, 2, 0] - Q[:, 0, 0])).sum() / 2
# escala as ilhas para metros reais e gira para caber
ilhas = []
for q in (1, 0):
    s = pal == q; Q = U1[s]; k = math.sqrt(area3(C1[T1[s]]) / area2(Q)); Q = Q * k; best = None
    for g in np.linspace(0, math.pi, 60, endpoint=False):
        M = np.array([[math.cos(g), -math.sin(g)], [math.sin(g), math.cos(g)]]); z = Q.reshape(-1, 2) @ M; e = np.ptp(z, 0); 
        if best is None or e[0] * e[1] < best[0]: best = (e[0] * e[1], M)
    z = Q.reshape(-1, 2) @ best[1]; e = np.ptp(z, 0)
    if e[0] > e[1]: z = z[:, ::-1] * [1, -1]
    z -= z.min(0); print('ilha', q, 'mm', np.round(np.ptp(z, 0) * 1000)); ilhas.append((s, z))
hl = max(np.ptp(i[1], 0)[1] for i in ilhas); wl = sum(np.ptp(i[1], 0)[0] for i in ilhas) + .008; LM = sec[-1][0]; wm = .27; AT = max(wl + .008, hl + wm * .8 + .012); AT = max(AT, .36); print('atlas mm', AT * 1000, 'luva', wl * 1000, hl * 1000)
x = .004
for s, z in ilhas: w = np.ptp(z, 0)[0]; U1[s] = ((z + [x, .004]) / AT).reshape(-1, 3, 2); x += w + .006
# manga deitada: comprimento no eixo u, volta no eixo v (com o espaco que sobrar)
yb = hl + .010; vh = AT - yb - .004; ulen = AT - .008; Uv = np.stack([.004 + np.array([(q[0] - sec[0][0]) / (LM - sec[0][0]) for q in sec]).repeat(23) * ulen, yb + np.tile(np.arange(23) / 22, len(sec)) * vh], 1) / AT; T2 = np.array([[f[0], f[1], f[2]] for f in Fm] + [[f[0], f[2], f[3]] for f in Fm]); U2 = Uv[T2]; W2 = np.array([pesa_manga(s) for s in sv]); print('manga: mm por unidade u %.0f v %.0f' % ((LM) / ulen * AT * 1000, 2 * math.pi * .046 / vh * AT * 1000))
np.savez(TMP + '/maos_geo.npz', T1=T1, U1=U1, C1=C1, W1=W1, pal=pal, T2=T2, U2=U2, Vm=Vm, W2=W2, sv=sv, av=av, AT=AT, LA=LA, hl=hl, yb=yb, vh=vh, ulen=ulen, s0=sec[0][0], LM=LM, OP=np.array([o[0] for o in ossos]), OR=np.array([o[1] for o in ossos]), OI=np.array([o[2] for o in ossos]), PT=np.array([pt(f'finger{i}-3.R') for i in range(1, 6)]))
print('ok geo', len(T1), len(T2))
