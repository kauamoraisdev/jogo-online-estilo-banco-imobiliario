"""Assa a luz do Terminal Bruma em Cycles (CPU).   ferramentas/vez.sh blender python3 blender/mapa_assa.py [rapido|medio|fino] [lm] [vl] [sondas] [grava]
Entrada: $MAPA_TMP/cena.pkl (mapa.py monta).  Unidade: valor assado = irradiancia / pi (cor final = albedo x valor).
  sol  = so o sol direto (vira VISIBILIDADE 0..1, canal separado: a sombra dos soldados so escurece essa parte)
  luz  = ceu + luminarias + todas as rebatidas (inclusive a rebatida do sol), sem o sol direto
Saida: luz_0/1.ktx2 (RGB = raiz(luz/2), A = sol), mascara_0/1.ktx2 (R umidade, G sujeira de canto, B variacao), vl_*.npy (luz por vertice), sondas.json"""
import bpy, sys, os, json, math, pickle, time, base64
import numpy as np
from scipy import ndimage as nd
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
import mapa as MP, mapa_layout as L
from mapa_tex import ktx, ruido, lin
TMP, SAI, TAM = MP.TMP, MP.SAI, MP.TAM_LM; ARG = sys.argv[1:]; Q = next((q for q in ('fino', 'medio') if q in ARG), 'rapido'); ETAPAS = [e for e in ('lm', 'vl', 'sondas', 'grava') if e in ARG] or ['lm', 'vl', 'sondas', 'grava']
AM = dict(rapido=(6, 16, 64), medio=(12, 48, 160), fino=(24, 144, 384))[Q] # sol, luz, por vertice
SOL_E = 3.4; SOL_COR = lin(np.array([1.0, .941, .839])); CEU_E = 1.05; MAXL = 2.0; LAMP = 80
# a camera e os olhos se acostumam ao escuro: sombra funda clareia um pouco (curva suave abaixo de .22), sem mexer no que ja e claro
abre = lambda v: v * (np.maximum(.28 / np.maximum(v.mean(-1, keepdims=True), .004), 1) ** .52)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.max_bounces = 6; C.diffuse_bounces = 6; C.transparent_max_bounces = 8; C.caustics_reflective = C.caustics_refractive = False; C.sample_clamp_indirect = 6; C.use_adaptive_sampling = False; S.render.threads_mode = 'FIXED'; S.render.threads = 4
bl = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1) # jogo -> blender
def ceu():
    f = '/home/user/_material/polyhaven-hdris-pure-skies/kloppenheim_06_puresky/kloppenheim_06_puresky_1k.hdr'; im = bpy.data.images.load(f); w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; lum = a.mean(-1); y, x = np.unravel_index(np.argmax(nd.gaussian_filter(lum, 2)), lum.shape); d = bl(L.SOL); u = -math.atan2(d[1], d[0]) / (2 * math.pi) + .5; a = np.roll(a, int(u * w) - x, 1)
    el = (np.arange(h) + .5) / h * math.pi - math.pi / 2; dw = np.cos(el)[:, None] * (math.pi / h) * (2 * math.pi / w); med = np.median(lum[h // 2:]); a = np.minimum(a, med * 9); e = (a * (np.clip(np.sin(el), 0, 1)[:, None] * dw)[..., None]).sum((0, 1)); a *= CEU_E / e.mean(); a[:h // 2] = a[h // 2:h // 2 + 6].mean((0, 1)) * .25
    print('ceu: sol na imagem', x, y, 'irradiancia', e, flush=True); o = bpy.data.images.new('ceu', w, h, float_buffer=True); o.colorspace_settings.name = 'Non-Color'; b = np.ones((h, w, 4), 'f4'); b[..., :3] = a; o.pixels.foreach_set(b.ravel()); o.update(); np.save(TMP + '/ceu.npy', a); return o
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; nt = W.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); te = nt.nodes.new('ShaderNodeTexEnvironment'); te.image = ceu(); nt.links.new(te.outputs[0], bg.inputs[0])
sl = bpy.data.lights.new('sol', 'SUN'); sl.energy = SOL_E; sl.color = SOL_COR; sl.angle = math.radians(.9); so = bpy.data.objects.new('sol', sl); S.collection.objects.link(so)
from mathutils import Vector
so.rotation_euler = Vector(bl(L.SOL)).to_track_quat('Z', 'Y').to_euler(); sl.use_nodes = True; snt = sl.node_tree; sem = next(n for n in snt.nodes if n.type == 'EMISSION'); lp = snt.nodes.new('ShaderNodeLightPath'); gt = snt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5; snt.links.new(lp.outputs['Diffuse Depth'], gt.inputs[0])
def modo(m):
    """sol: so sol direto | luz: tudo menos sol direto | dentro: superficies vistas por tras emitem | chuva: sol a pino, largo"""
    for l in list(sem.inputs['Strength'].links): snt.links.remove(l)
    sem.inputs['Strength'].default_value = 1; sl.energy = SOL_E; sl.angle = math.radians(.9); sl.color = SOL_COR; so.rotation_euler = Vector(bl(L.SOL)).to_track_quat('Z', 'Y').to_euler(); bg.inputs[1].default_value = 0; lampada(0); tras(0); so.hide_render = False
    if m == 'luz': snt.links.new(gt.outputs[0], sem.inputs['Strength']); bg.inputs[1].default_value = 1; lampada(LAMP)
    if m == 'dentro': so.hide_render = True; tras(1)
    if m == 'chuva': so.rotation_euler = (0, 0, 0); sl.angle = math.radians(38); sl.energy = math.pi; sl.color = (1, 1, 1)
MT = {}
def material(nome):
    m = bpy.data.materials.new(nome); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); A = lambda k: t.nodes.new('ShaderNode' + k); o = A('OutputMaterial'); at = A('VertexColor'); at.layer_name = 'alb'; d = A('BsdfDiffuse'); t.links.new(at.outputs[0], d.inputs[0]); fim = d
    if nome in ('grade', 'vidro', 'translucida'):
        x = A('MixShader'); x.inputs[0].default_value = dict(grade=.18, vidro=.22, translucida=.5)[nome]; q = A('BsdfTranslucent' if nome == 'translucida' else 'BsdfTransparent'); q.inputs[0].default_value = (.62, .68, .62, 1) if nome == 'translucida' else (1, 1, 1, 1); t.links.new(q.outputs[0], x.inputs[1]); t.links.new(d.outputs[0], x.inputs[2]); fim = x
    if nome == 'luz': e = A('Emission'); t.links.new(at.outputs[0], e.inputs[0]); fim = e; MT['_lamp'] = e
    else: # emissao pelas costas (so para achar texel dentro de solido)
        g = A('NewGeometry'); e = A('Emission'); mu = A('Math'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 0; t.links.new(g.outputs['Backfacing'], mu.inputs[0]); t.links.new(mu.outputs[0], e.inputs[1]); ad = A('AddShader'); t.links.new(fim.outputs[0], ad.inputs[0]); t.links.new(e.outputs[0], ad.inputs[1]); fim = ad; MT.setdefault('_tras', []).append(mu)
    t.links.new(fim.outputs[0], o.inputs[0]); i = A('TexImage'); t.nodes.active = i; MT[nome] = (m, i)
for k in ('difuso', 'translucida', 'grade', 'vidro', 'luz'): material(k)
def lampada(v): MT['_lamp'].inputs[1].default_value = v
def tras(v): [setattr(m.inputs[1], 'default_value', v) for m in MT['_tras']]
CENA = pickle.load(open(TMP + '/cena.pkl', 'rb')); from PIL import Image; AT = lin(np.asarray(Image.open(TMP + '/props_ver.png').resize((512, 512), Image.BOX), 'f4') / 255)
def objeto(nome, partes, uv2=False):
    """partes: [(P, N, F, albedo, uv2, material)]"""
    P, N_, F, A, U, SL = [], [], [], [], [], []; k = 0; mats = []
    for p, n, f, a, u, m in partes:
        if m not in mats: mats.append(m)
        P.append(p); N_.append(n); F.append(f + k); A.append(a); U.append(u); SL.append(np.full(len(f), mats.index(m))); k += len(p)
    P, N_, F, A, U, SL = map(np.concatenate, (P, N_, F, A, U, SL)); me = bpy.data.meshes.new(nome); me.vertices.add(len(P)); me.vertices.foreach_set('co', bl(P).astype('f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype('i4')); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype='i4') * 3); me.polygons.foreach_set('material_index', SL.astype('i4')); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(calc_edges=True)
    for m in mats: me.materials.append(MT[m][0])
    at = me.color_attributes.new('alb', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(P), 4), 'f4'); c[:, :3] = A; at.data.foreach_set('color', c.ravel())
    if uv2: ul = me.uv_layers.new(name='lm'); v = U[F.ravel()].astype('f4'); ul.data.foreach_set('uv', np.stack([v[:, 0], 1 - v[:, 1]], -1).ravel())
    me.normals_split_custom_set_from_vertices(bl(N_ / np.linalg.norm(N_, axis=1, keepdims=True).clip(1e-6)).astype('f4').tolist()); o = bpy.data.objects.new(nome, me); S.collection.objects.link(o); return o, F
def albedo(q):
    if q['mat'] == 'props': u = (q['uv'].clip(0, .999) * 512).astype(int); return np.clip(AT[u[:, 1], u[:, 0]] * lin(q['t'][:, :3]), .02, .8)
    if q['mat'] == 'luz': return lin(q['t'][:, :3]) * np.where(q['t'][:, :1] - q['t'][:, 2:3] > .15, [[6., 6, 6]], [[1., 1, 1]]) # lampadas pendentes sao pequenas: compensa
    k = MP.FAM[q['mat']][4] if q['mat'] != 'dec' else .3; return np.clip(lin(q['t'][:, :3]) * k, .015, .85)
LM = [[], []]; VL = []; IV = []; outros = []
for i, q in enumerate(CENA):
    if q['mat'] in ('dec', 'agua'): continue
    cl = MP.FAM[q['mat']][0]; a = albedo(q); m = q['mat'] if q['mat'] in MT else 'difuso'
    if cl in ('chao', 'parede'):
        for k in (0, 1): f = q['f'][q['mapa'][q['f'][:, 0]] == k]; len(f) and LM[k].append((q['p'], q['n'], f, a, q['uv2'], m))
    elif cl in ('metal', 'props', 'grade', 'vidro'): VL.append((q['p'], q['n'], q['f'], a, q['uv2'], m)); IV.append((i, len(q['p'])))
    else: outros.append((q['p'], q['n'], q['f'], a, q['uv2'], m))
oLM = [objeto(f'lm{k}', LM[k], True) for k in (0, 1)]; oVL, F_VL = objeto('vl', VL); objeto('outros', outros)
g = np.array([[-300, -.62, 300], [300, -.62, 300], [300, -.62, -28], [-300, -.62, -28], [-300, -2.2, -28.4], [300, -2.2, -28.4], [300, -2.2, -300], [-300, -2.2, -300]], float); objeto('terra', [(g, np.tile([0., 1, 0], (8, 1)), np.array([[0, 1, 2], [0, 2, 3], [4, 5, 6], [4, 6, 7]]), np.repeat([[.16, .16, .15], [.03, .05, .055]], 4, 0), np.zeros((8, 2)), 'difuso')])
# sondas: quadradinhos de 1 mm virados para +x -x +y -y +z -z e para o sol
GX, GY, GZ = np.arange(-32, 33, 2.0), np.array([.45, 1.55, 4.6]), np.arange(-23, 35, 2.0); DIR = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], L.SOL], float); PS = np.array([[x, y, z] for y in GY for z in GZ for x in GX])
def quadradinhos():
    P, N_ = [], []
    for d in DIR: u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); e = .0006; c = [-u * e - v * e, u * e - v * e, u * e + v * e, -u * e + v * e]; P.append(PS[:, None] + np.array(c)[None] + d * .02); N_.append(np.broadcast_to(d, (len(PS), 4, 3)))
    P = np.concatenate(P).reshape(-1, 3); N_ = np.concatenate(N_).reshape(-1, 3); n = len(P) // 4; F = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(n)[:, None, None] * 4).reshape(-1, 3); return objeto('sondas', [(P, N_, F, np.full((len(P), 3), .5), np.zeros((len(P), 2)), 'difuso')])
oSO, F_SO = quadradinhos()
def assa(o, spp, imagem=None):
    t = time.time(); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; C.samples = spp; b = S.render.bake
    if imagem is not None:
        for k, v in MT.items():
            if k[0] != '_': v[1].image = imagem
        b.target = 'IMAGE_TEXTURES'; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); w, h = imagem.size; a = np.empty(w * h * 4, 'f4'); imagem.pixels.foreach_get(a); r = a.reshape(h, w, 4)[::-1].copy()
    else:
        me = o.data; at = me.color_attributes.get('saida') or me.color_attributes.new('saida', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = at; b.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); at = me.color_attributes['saida']; r = np.empty(len(me.loops) * 4, 'f4'); at.data.foreach_get('color', r); r = r.reshape(-1, 4)
    print('  assado', o.name, spp, 'amostras', round(time.time() - t, 1), 's', flush=True); return r
def amostras(P, N_, F):
    """quadradinho de 0,6 mm por vertice, puxado para o meio das faces dele (ponta de barra enterrada em outra peca nao sai preta)"""
    n = len(P); c = np.zeros((n, 3)); k = np.zeros(n); g = P[F].mean(1)
    for i in range(3): np.add.at(c, F[:, i], g); np.add.at(k, F[:, i], 1)
    N_ = N_ / np.linalg.norm(N_, axis=1, keepdims=True).clip(1e-6); d = c / k.clip(1)[:, None] - P; d[k == 0] = 0; d -= N_ * (d * N_).sum(1, keepdims=True); L_ = np.linalg.norm(d, axis=1, keepdims=True); d *= np.minimum(.35, .16 / L_.clip(1e-6)); Q_ = P + d + N_ * .003
    u = np.cross(N_, np.where(np.abs(N_[:, 1:2]) < .9, [[0., 1, 0]], [[1., 0, 0]])); u /= np.linalg.norm(u, axis=1, keepdims=True).clip(1e-6); v = np.cross(N_, u); e = .0003
    V = np.stack([Q_ - u * e - v * e, Q_ + u * e - v * e, Q_ + u * e + v * e, Q_ - u * e + v * e], 1).reshape(-1, 3); f = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(n)[:, None, None] * 4).reshape(-1, 3); m = len(V); return objeto('amostras', [(V, np.repeat(N_, 4, 0), f, np.full((m, 3), .5), np.zeros((m, 2)), 'difuso')])
def por_vertice(r, F, n): s = np.zeros((n, 3)); c = np.zeros(n); np.add.at(s, F.ravel(), r[:, :3]); np.add.at(c, F.ravel(), 1); return s / c.clip(1)[:, None]
def oidn(a):
    h, w = a.shape[:2]; D = bpy.data.scenes.new('dn'); R = D.render; R.engine = 'CYCLES'; c = D.cycles; c.samples = 1; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB'; c.pixel_filter_type = 'BOX'; c.use_adaptive_sampling = False; c.max_bounces = 0; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1; co = bpy.data.objects.new('c', cam); co.location = (.5, .5 * h / w, 1); D.collection.objects.link(co); D.camera = co; R.resolution_x = w; R.resolution_y = h; R.resolution_percentage = 100; R.use_compositing = False
    im = bpy.data.images.new('dn_i', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; b = np.ones((h, w, 4), 'f4'); b[..., :3] = a; im.pixels.foreach_set(b.ravel()); im.update(); m = bpy.data.materials.new('dn'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); i = t.nodes.new('ShaderNodeTexImage'); i.image = im; i.interpolation = 'Closest'; e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(i.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
    me = bpy.data.meshes.new('p'); me.from_pydata([(0, 0, 0), (1, 0, 0), (1, h / w, 0), (0, h / w, 0)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[k], 'uv', v) for k, v in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; me.materials.append(m); D.collection.objects.link(bpy.data.objects.new('p', me)); f = TMP + '/dn.exr'; R.filepath = f; s = R.image_settings; s.file_format = 'OPEN_EXR'; s.color_mode = 'RGB'; s.color_depth = '32'
    bpy.ops.render.render(write_still=True, scene=D.name); r = bpy.data.images.load(f); q = np.empty(w * h * 4, 'f4'); r.pixels.foreach_get(q); bpy.data.images.remove(r); bpy.data.images.remove(im); bpy.data.scenes.remove(D); return q.reshape(h, w, 4)[..., :3].copy()
def alisa(a, ident, raio=3, esp=1.7):
    """bilateral em log, sem passar de uma ilha para outra: tira o granulado que o OIDN deixa nas ilhas pequenas e escuras; sombra nitida em lugar claro fica"""
    lg = np.log(np.maximum(a, 1e-4)); m = lg.mean(-1); lu = a.mean(-1); sg = np.interp(nd.gaussian_filter(lu, 4), [.02, .10, .35], [.60, .32, .09]).astype('f4'); num = np.zeros_like(a); den = np.zeros(a.shape[:2], 'f4')
    for _ in (0, 1):
        num[:] = 0; den[:] = 0; m = nd.gaussian_filter(m, .6) if _ == 0 else np.log(np.maximum(sai, 1e-4)).mean(-1)
        for dy in range(-raio, raio + 1):
            for dx in range(-raio, raio + 1): v = lambda q: np.roll(q, (dy, dx), (0, 1)); w = (v(ident) == ident) * np.exp(-(dx * dx + dy * dy) / (2 * esp * esp) - .5 * ((v(m) - m) / sg) ** 2); num += v(a) * w[..., None]; den += w
        sai = num / den[..., None]
    return sai.astype('f4')
def espalha(a, ok, n=6):
    """preenche texel invalido com o vizinho valido mais perto (na mesma ilha ou margem)"""
    i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return a[i[0], i[1]]
if 'lm' in ETAPAS:
    im = bpy.data.images.new('alvo', TAM, TAM, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for k in (0, 1):
        o = oLM[k][0]; r = {}
        for m, n in (('sol', AM[0]), ('luz', AM[1]), ('dentro', 8), ('chuva', max(8, AM[0]))): modo(m); r[m] = assa(o, n, im)
        cob = r['luz'][..., 3] > .5; np.savez(f'{TMP}/lm_{k}.npz', sol=r['sol'][..., :3].astype('f2'), luz=r['luz'][..., :3].astype('f4'), dentro=r['dentro'][..., 1].astype('f2'), chuva=r['chuva'][..., 1].astype('f2'), cob=cob)
if 'vl' in ETAPAS:
    oAM, F_AM = amostras(np.concatenate([p[0] for p in VL]), np.concatenate([p[1] for p in VL]), F_VL); n = len(oAM.data.vertices); r = lambda q: por_vertice(assa(oAM, q), F_AM, n).reshape(-1, 4, 3).mean(1); modo('sol'); a = r(16); modo('luz'); b = r(max(16, AM[2] // 5)); modo('dentro'); c = r(8); np.savez(TMP + '/vl.npz', sol=a, luz=b, dentro=c[:, 1]); bpy.data.objects.remove(oAM)
if 'sondas' in ETAPAS:
    n = len(oSO.data.vertices); modo('sol'); a = por_vertice(assa(oSO, 64), F_SO, n); modo('luz'); b = por_vertice(assa(oSO, max(512, AM[2] * 2)), F_SO, n); modo('dentro'); c = por_vertice(assa(oSO, 64), F_SO, n); r = lambda x: x.reshape(7, len(PS), 4, 3).mean(2); np.savez(TMP + '/sondas.npz', sol=r(a), luz=r(b), dentro=r(c))
if 'grava' in ETAPAS:
    sc = SOL_E / math.pi * SOL_COR; V = np.concatenate([p[0] for p in VL]); Nv = np.concatenate([p[1] for p in VL]); z = np.load(TMP + '/vl.npz'); ndl = (Nv @ L.SOL); vis = np.clip(z['sol'][:, 1] / sc[1] / np.maximum(ndl, .06), 0, 1) * (ndl > 0)
    # vertice dentro de outra peca: pega a luz dos vizinhos da mesma malha; ilha toda enterrada pega o vertice valido mais perto
    ok = z['dentro'] < .3; lu = z['luz'].copy(); ed_ = np.concatenate([F_VL[:, [0, 1]], F_VL[:, [1, 2]], F_VL[:, [2, 0]]]); ed_ = np.concatenate([ed_, ed_[:, ::-1]]); n_ruim = int((~ok).sum())
    for _ in range(12):
        e = ed_[ok[ed_[:, 1]] & ~ok[ed_[:, 0]]]
        if not len(e): break
        c = np.bincount(e[:, 0], minlength=len(V)); g = c > 0
        for q in range(3): lu[g, q] = np.bincount(e[:, 0], lu[e[:, 1], q], len(V))[g] / c[g]
        vis[g] = np.bincount(e[:, 0], vis[e[:, 1]], len(V))[g] / c[g] * (ndl[g] > 0); ok = ok | g
    if (~ok).any(): from scipy.spatial import cKDTree; j = np.flatnonzero(ok)[cKDTree(V[ok]).query(V[~ok])[1]]; lu[~ok] = lu[j]; vis[~ok] = vis[j] * (ndl[~ok] > 0)
    print('vertices dentro de solido', n_ruim, 'de', len(V)); z = dict(luz=lu)
    # media entre vertices na mesma posicao e normal parecida (tira ruido e escuro de encontro de pecas)
    ch = np.round(np.concatenate([V * 50, Nv * 2], 1)).astype(np.int64); _, inv = np.unique(ch, axis=0, return_inverse=True); inv = inv.ravel(); ct = np.bincount(inv); lz = np.stack([np.bincount(inv, z['luz'][:, c]) / ct for c in range(3)], -1)[inv]; vis = (np.bincount(inv, vis) / ct)[inv]; out = np.concatenate([np.sqrt(np.clip(abre(lz) / MAXL, 0, 1)), vis[:, None]], 1); k = 0
    for i, n in IV: np.save(f'{TMP}/vl_{i}.npy', out[k:k + n].astype('f4')); k += n
    print('vertices', len(V), 'luz media', lz.mean(0))
    # sondas -> json
    z = np.load(TMP + '/sondas.npz'); lz, so_, de = z['luz'], z['sol'][6][:, 1] / sc[1], z['dentro'][:6].mean((0, 2)); G3 = (len(GY), len(GZ), len(GX)); ruim = (de > .30).reshape(G3); ix = nd.distance_transform_edt(ruim, sampling=(9, 1, 1), return_distances=False, return_indices=True); arr = np.concatenate([np.sqrt(np.clip(abre(lz[:6]) / MAXL, 0, 1)).transpose(1, 0, 2).reshape(-1, 18), np.clip(so_, 0, 1)[:, None]], 1).reshape(*G3, 19)[ix[0], ix[1], ix[2]]
    json.dump(dict(leia='grade [y][z][x]; 19 bytes por sonda: 6 direcoes (+x -x +y -y +z -z) x RGB = raiz(irradiancia/pi / max)*255, depois sol 0..255. cor = max*(b/255)^2; multiplique por albedo', origem=[float(GX[0]), float(GY[0]), float(GZ[0])], passo=[2, 0, 2], alturas=GY.tolist(), n=[len(GX), len(GY), len(GZ)], max=MAXL, b64=base64.b64encode((arr * 255 + .5).astype('u1').tobytes()).decode()), open(SAI + '/sondas.json', 'w')); print('sondas', G3, 'dentro de solido', int(ruim.sum()))
    for k in (0, 1):
        z = np.load(f'{TMP}/lm_{k}.npz'); cob = z['cob']; ok = cob & (z['dentro'] < .22); luz = z['luz'].astype('f4'); sol = z['sol'][..., 1].astype('f4') / sc[1]; chuva = z['chuva'].astype('f4'); ident = np.zeros((TAM, TAM), 'i4'); Nm = np.zeros((TAM, TAM, 3), 'f4'); Pm = np.zeros((TAM, TAM, 3), 'f4')
        print('lm', k, 'cobertura', round(cob.mean(), 3), 'dentro', round((cob & ~ok).sum() / cob.sum(), 3)); reg = MP.pickle.load(open(TMP + '/ilhas.pkl', 'rb'))[k]
        for x, y, w, h, o, du, dv, n in reg: J, I = np.meshgrid(np.arange(x, x + w) + .5, np.arange(y, y + h) + .5); Pm[y:y + h, x:x + w] = o + (J - x)[..., None] * du + (I - y)[..., None] * dv; Nm[y:y + h, x:x + w] = n; ident[y:y + h, x:x + w] = x + y * TAM + 1
        nl = Nm @ np.array(L.SOL, 'f4'); sol = np.where(nl > .01, np.clip(sol / np.maximum(nl, .04), 0, 1), 0); luz, sol, chuva = (espalha(q, ok) for q in (luz, sol, chuva)); luz = alisa(np.maximum(oidn(luz), 0), ident) if 'cru' not in ARG else luz; sol = np.clip(oidn(np.repeat(sol[..., None], 3, -1))[..., 1], 0, 1); chuva = np.clip(oidn(np.repeat(chuva[..., None], 3, -1))[..., 1], 0, 1); longe = nd.distance_transform_edt(~cob) > 7
        # umidade: exposicao a chuva + baixadas do piso (ruido em posicao do mundo) ; sujeira: cantos escuros
        t = 1024; rn = lambda s, m, sem: ruido(t, m, sem, .9)[(Pm[..., 2] * s % t).astype(int), (Pm[..., 0] * s % t).astype(int)]; bx = rn(14, (2, 24), 71) * .72 + rn(37, (2, 60), 72) * .28; piso = (Nm[..., 1] > .9) & (Pm[..., 1] < .3); dentro = (Pm[..., 0] > -9.9) & (Pm[..., 0] < 19.9) & (Pm[..., 2] > 1.1) & (Pm[..., 2] < 19.9); gal = (Pm[..., 0] > -14) & (Pm[..., 0] < 20) & (Pm[..., 2] > -4.5) & (Pm[..., 2] < 1.1); ch = nd.gaussian_filter(chuva, 9 * TAM / 2048); poca = np.clip((bx - .58) / .14, 0, 1); um = np.where(piso, np.clip(ch * (.20 + .28 * np.clip((bx - .36) / .3, 0, 1) + .75 * poca) + np.where(dentro | gal, np.clip((bx - .72) * 3, 0, .6), 0), 0, 1), np.clip(ch * .45 + .25 * np.clip(chuva, 0, 1) * (Pm[..., 1] < 4), 0, .6)); L_ = luz.mean(-1); suj = np.clip(1 - L_ / nd.gaussian_filter(L_, 26).clip(1e-3), 0, 1); ms = np.dstack([um, suj, bx]); ms[longe] = .3
        E = np.dstack([np.sqrt(np.clip(abre(luz) / MAXL, 0, 1)), sol]); E[longe] = [.3, .3, .3, .5]; print('  luz media', luz[ok].mean(0), 'p99', np.percentile(luz[ok], 99), 'sol', sol[ok].mean()); ktx(E, f'luz_{k}.ktx2', uastc=True, rdo=6); ktx(np.asarray(Image.fromarray((ms.clip(0, 1) * 255).astype('u1')).resize((1024, 1024), Image.BOX), 'f4') / 255, f'mascara_{k}.ktx2', ql=160)
        Image.fromarray((np.clip(E[..., :3] * 1.0, 0, 1) * 255).astype('u1')).resize((1024, 1024), Image.BOX).save(f'{TMP}/luz_{k}.png'); Image.fromarray((sol * 255).astype('u1')).resize((1024, 1024), Image.BOX).save(f'{TMP}/sol_{k}.png'); Image.fromarray((ms.clip(0, 1) * 255).astype('u1')).resize((1024, 1024), Image.BOX).save(f'{TMP}/masc_{k}.png')
