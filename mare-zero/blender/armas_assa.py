"""Assa e exporta uma arma: masc (oclusao, quina, fresta), nor (relevo + tinta) e malha com peca/material por vertice.
  ferramentas/vez.sh blender python3 blender/armas_assa.py cais9 [resolucao] [amostras]   -> $TMP/armas/cais9.{json,bin,_m.png,_n.png}
  depois: node blender/armas_glb.mjs cais9
  python3 blender/armas_assa.py --mundo a b c ...   -> versoes leves de terceira pessoa ($TMP/armas/m_*.json/.bin)"""
import sys, os, json, math, numpy as np, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armas_base import *
from armas_ver import acha
TMP = os.environ.get('SAIARMAS', '/tmp/claude-0/s/402155607738/scratchpad/mz-arte-armas/armas'); os.makedirs(TMP, exist_ok=True)

cz2 = lambda a, b: a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
def prepara(A):
    """triangula, junta tudo em um objeto com atributos por face"""
    b = bmesh.new(); fp = b.faces.layers.int.new('peca'); fm = b.faces.layers.int.new('mat'); fi = b.faces.layers.float.new('imp')
    for o, mat, peca, imp, liso in A.l:
        t = bmesh.new(); t.from_mesh(o.data); lm = t.faces.layers.int.get('mat'); bmesh.ops.triangulate(t, faces=t.faces, quad_method='BEAUTY', ngon_method='BEAUTY'); vs = [b.verts.new(v.co) for v in t.verts]; t.verts.index_update()
        for f in t.faces:
            try: n = b.faces.new([vs[v.index] for v in f.verts])
            except ValueError: continue
            n.smooth = True; n[fp] = PI[peca]; n[fm] = (f[lm] - 1) if lm and f[lm] else MI[mat]; n[fi] = imp
        t.free(); bpy.data.objects.remove(o)
    b.normal_update(); lim = math.radians(56)
    for e in b.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim: e.smooth = False
    m = bpy.data.meshes.new(A.nome); b.to_mesh(m); b.free(); o = bpy.data.objects.new(A.nome, m); bpy.context.scene.collection.objects.link(o); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60; return o

def ilhas_uv(o):
    """projecao automatica, ilhas escaladas pela importancia e pelo lado que o jogador ve, e empacotadas"""
    bpy.context.view_layer.objects.active = o; o.select_set(True); m = o.data; uv = m.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.0, area_weight=.3, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    n = len(m.loops); U = np.empty(n * 2); uv = m.uv_layers['UVMap']; uv.uv.foreach_get('vector', U); U = U.reshape(-1, 2); F = np.empty(len(m.polygons) * 3, int); m.polygons.foreach_get('vertices', F) if False else m.loops.foreach_get('vertex_index', F); T = F.reshape(-1, 3); nf = len(T)
    # ilhas = faces ligadas pelo mesmo vertice com o mesmo uv
    ch = {}; pai = list(range(nf))
    def ac(i):
        while pai[i] != i: pai[i] = pai[pai[i]]; i = pai[i]
        return i
    for f in range(nf):
        for k in range(3):
            c = (T[f, k], round(U[f * 3 + k, 0], 5), round(U[f * 3 + k, 1], 5)); g = ch.setdefault(c, f); a, b = ac(g), ac(f)
            if a != b: pai[b] = a
    il = np.array([ac(i) for i in range(nf)]); No = np.empty(nf * 3); m.polygons.foreach_get('normal', No); No = No.reshape(-1, 3); Ar = np.empty(nf); m.polygons.foreach_get('area', Ar); Im = np.empty(nf); m.attributes['imp'].data.foreach_get('value', Im); P = U.reshape(-1, 3, 2); au = np.abs(cz2(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])) / 2
    rz = {i: math.sqrt(Ar[il == i].sum() / max(au[il == i].sum(), 1e-14)) for i in np.unique(il)}; teto = float(np.median(list(rz.values()))) * 2.5 # ilha quase sem area nao pode crescer e espremer as outras
    for i in np.unique(il):
        s = il == i; a = Ar[s].sum(); nm = (No[s] * Ar[s, None]).sum(0) / max(a, 1e-12); v = 1. + .15 * (nm[0] < -.4) + .12 * (nm[2] > .5) + .1 * (nm[1] < -.5) - .28 * (nm[2] < -.6) - .3 * (nm[1] > .7) - .1 * (nm[0] > .5); d = min(rz[i], teto) * v * (Im[s] * Ar[s]).sum() / max(a, 1e-12); q = P[s]; c = q.reshape(-1, 2).mean(0); P[s] = c + (q - c) * d
    uv.uv.foreach_set('vector', P.reshape(-1)); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT') if False else None; bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', margin_method='FRACTION', margin=.0022, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    U = np.empty(n * 2); uv = m.uv_layers['UVMap']; uv.uv.foreach_get('vector', U); P = U.reshape(-1, 3, 2); print('ilhas', len(np.unique(il)), 'ocupacao uv %.2f' % (np.abs(cz2(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])).sum() / 2), 'faixa', U.min(), U.max())

def decalque(A, o, lado=4096):
    """gravacoes: imagem R = altura, G = tinta; metade de cima lado esquerdo, metade de baixo lado direito"""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    V = np.array([v.co for v in o.data.vertices]) / MM; y0, y1, z0, z1 = map(float, (V[:, 1].min(), V[:, 1].max(), V[:, 2].min(), V[:, 2].max())); L = max(y1 - y0, (z1 - z0) * 2); k = lado / L; H = lado // 2; FO = '/usr/share/fonts/truetype/'; cand = [p for p in (os.path.join(TMP, '..', 'bc600.ttf'), FO + 'dejavu/DejaVuSansCondensed-Bold.ttf', FO + 'liberation/LiberationSansNarrow-Bold.ttf', FO + 'dejavu/DejaVuSans-Bold.ttf') if os.path.exists(p)]
    ims = []
    for q in 'ED':
        a = Image.new('L', (lado, H), 128); t = Image.new('L', (lado, H), 0); da, dt = ImageDraw.Draw(a), ImageDraw.Draw(t)
        for it in (A.dec or {}).get(q, []):
            if isinstance(it[0], str) and it[0] != '#':
                tx, y, z, h, tin = it; f = ImageFont.truetype(cand[0], max(6, int(h * k * 1.32))) if cand else ImageFont.load_default(); x = (y1 - y) if q == 'E' else (y - y0); p = (x * k, (z1 - z) * k)
                da.text(p, tx, fill=60, font=f, anchor='mm'); tin and dt.text(p, tx, fill=int(255 * tin), font=f, anchor='mm')
            else: # ('#', [(y,z)...], largura mm, altura -1..1, tinta)
                _, pts, lg, al, tin = it; P = [(((y1 - y) if q == 'E' else (y - y0)) * k, (z1 - z) * k) for y, z in pts]; da.line(P, fill=int(128 + 90 * al), width=max(1, int(lg * k)), joint='curve'); tin and dt.line(P, fill=int(255 * tin), width=max(1, int(lg * k)))
        ims.append((a.filter(ImageFilter.GaussianBlur(k * .09)), t))
    im = Image.new('RGB', (lado, lado), (128, 0, 0)); im.paste(Image.merge('RGB', (*ims[0], Image.new('L', (lado, H)))), (0, 0)); im.paste(Image.merge('RGB', (*ims[1], Image.new('L', (lado, H)))), (0, H)); p = f'{TMP}/{A.nome}_dec.png'; im.save(p)
    uv = o.data.uv_layers.new(name='dec'); m = o.data
    for f in m.polygons:
        q = 0 if f.normal.x < -.45 else 1 if f.normal.x > .45 else -1
        for l in f.loop_indices:
            c = m.vertices[m.loops[l].vertex_index].co / MM; uv.uv[l].vector = (.999, .001) if q < 0 else (((y1 - c.y) if q == 0 else (c.y - y0)) * k / lado, 1 - ((z1 - c.z) * k + q * H) / lado)
    return bpy.data.images.load(p)

def material(img_dec, bev=.0004):
    m = bpy.data.materials.new('assa'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = lambda k, **p: (lambda n: [setattr(n, a, b) for a, b in p.items()] and n or n)(t.nodes.new(k)); L = t.links.new; out = N('ShaderNodeOutputMaterial')
    def conta(op, a, b=None, c=None):
        n = N('ShaderNodeMath', operation=op); n.use_clamp = op == 'MULTIPLY_ADD'
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L(x, n.inputs[i])
        return n.outputs[0]
    a1 = N('ShaderNodeAmbientOcclusion', samples=16); a1.inputs['Distance'].default_value = .045; a2 = N('ShaderNodeAmbientOcclusion', samples=8, inside=True); a2.inputs['Distance'].default_value = .0011; a3 = N('ShaderNodeAmbientOcclusion', samples=8); a3.inputs['Distance'].default_value = .0035
    ed = conta('MULTIPLY_ADD', conta('SUBTRACT', 1., a2.outputs['AO']), 2.1, -.12); cb = N('ShaderNodeCombineColor'); L(conta('POWER', a1.outputs['AO'], .8), cb.inputs[0]); L(ed, cb.inputs[1]); L(a3.outputs['AO'], cb.inputs[2]); em = N('ShaderNodeEmission'); L(cb.outputs[0], em.inputs[0])
    uv = N('ShaderNodeUVMap', uv_map='dec'); im = N('ShaderNodeTexImage', image=img_dec, extension='EXTEND'); im.image.colorspace_settings.name = 'Non-Color'; L(uv.outputs[0], im.inputs[0]); sp = N('ShaderNodeSeparateColor'); L(im.outputs[0], sp.inputs[0]); bu = N('ShaderNodeBump'); bu.inputs['Distance'].default_value = .0009; bu.inputs['Strength'].default_value = 1; L(sp.outputs[0], bu.inputs['Height']); bv = N('ShaderNodeBevel', samples=6); bv.inputs['Radius'].default_value = bev; L(bv.outputs[0], bu.inputs['Normal']); pr = N('ShaderNodeBsdfDiffuse'); L(bu.outputs[0], pr.inputs['Normal'])
    ti = N('ShaderNodeEmission'); L(sp.outputs[1], ti.inputs[0]); alvo = N('ShaderNodeTexImage'); t.nodes.active = alvo; return m, out, em, pr, ti, alvo, L

def assa(o, A, res, am):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = am; S.cycles.device = 'CPU'; S.cycles.use_denoising = False; dec = decalque(A, o); m, out, em, pr, ti, alvo, L = material(dec); o.data.materials.clear(); o.data.materials.append(m); o.data.uv_layers.active = o.data.uv_layers['UVMap']
    for p in o.data.polygons: p.material_index = 0
    # separa o carregador: ele e assado sozinho (a oclusao dele nao pode ficar presa na arma)
    obs = [o]; pe = np.empty(len(o.data.polygons), int); o.data.attributes['peca'].data.foreach_get('value', pe); gr = [np.isin(pe, [PI['pente'], PI['bala'], PI['bomba']])]; gr.insert(0, ~gr[0])
    def parte(sel):
        d = o.copy(); d.data = o.data.copy(); S.collection.objects.link(d); b = bmesh.new(); b.from_mesh(d.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in np.where(~sel)[0]], context='FACES'); b.to_mesh(d.data); b.free(); return d
    ps = [parte(g) for g in gr if g.any()]; o.hide_render = True; ims = {}
    for nome, sh, tipo in (('m', em, 'EMIT'), ('n', pr, 'NORMAL'), ('t', ti, 'EMIT')):
        im = bpy.data.images.new(nome, res, res, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; alvo.image = im; L(sh.outputs[0], out.inputs[0]); S.cycles.samples = am if nome == 'm' else 8; t0 = time.time()
        for i, p in enumerate(ps):
            for q in ps: q.hide_render = q is not p
            bpy.ops.object.select_all(action='DESELECT'); p.select_set(True); bpy.context.view_layer.objects.active = p; bpy.ops.object.bake(type=tipo, margin=max(3, res // 256), margin_type='EXTEND', use_clear=i == 0, normal_space='TANGENT')
        a = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(a); ims[nome] = a.reshape(res, res, 4)[::-1]; print(nome, '%.0fs' % (time.time() - t0))
    for p in ps: bpy.data.objects.remove(p)
    o.hide_render = False; from PIL import Image
    M = ims['m'][..., :3]; Image.fromarray((np.clip(M, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{TMP}/{A.nome}_m.png'); Nn = ims['n'][..., :3].copy(); Nn[..., 2] = ims['t'][..., 0]; Image.fromarray((np.clip(Nn, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{TMP}/{A.nome}_n.png')

def exporta(o, A, arq, cor=None):
    dg = bpy.context.evaluated_depsgraph_get(); m = o.evaluated_get(dg).to_mesh(); nl = len(m.loops); vi = np.empty(nl, int); m.loops.foreach_get('vertex_index', vi); V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3)[vi]; N = np.empty(nl * 3, np.float32); m.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    U = np.zeros((nl, 2)); k = m.uv_layers.get('UVMap')
    if k: b = np.empty(nl * 2); k.uv.foreach_get('vector', b); U = b.reshape(-1, 2)
    FN = np.empty(len(m.polygons) * 3); m.polygons.foreach_get('normal', FN); FN = np.repeat(FN.reshape(-1, 3), 3, 0); ax = np.argmax(np.abs(FN) * [1.05, .8, 1.], 1); T = np.stack([np.where(ax == 1, V[:, 0], V[:, 1]), np.where(ax == 2, V[:, 0], V[:, 2])], 1); T = (T + .64) / 1.28
    pe = np.empty(len(m.polygons), int); m.attributes['peca'].data.foreach_get('value', pe); ma = np.empty(len(m.polygons), int); m.attributes['mat'].data.foreach_get('value', ma); D = np.stack([np.repeat(pe, 3), np.repeat(ma, 3)], 1)
    P3 = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); N3 = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); C = np.zeros((nl, 2)) if cor is None else cor
    if cor is not None: T = T * 0; C = np.round(C * 16) / 16 # versao leve: sem textura, junta mais vertices
    ch = np.concatenate([np.round(P3 * 2e5), np.round(N3 * (90 if cor is None else 7)), np.round(U * 16384), np.round(T * 32768), D, np.round(C * 63)], 1).astype(np.int32); _, i0, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    with open(arq + '.bin', 'wb') as f:
        for a, t in ((P3[i0], '<f4'), (N3[i0], '<f4'), (np.stack([U[i0, 0], 1 - U[i0, 1]], 1), '<f4'), (T[i0], '<f4'), (np.concatenate([D[i0], np.zeros((len(i0), 2))], 1), '<f4'), (np.concatenate([C[i0], np.ones((len(i0), 2))], 1), '<f4'), (inv, '<u4')): f.write(a.astype(t).tobytes())
    json.dump({'nome': A.nome, 'verts': len(i0), 'ind': len(inv), 'cor': cor is not None, 'pinos': A.pinos, 'piv': A.piv, 'info': {**A.extra, 'curso': getattr(A, 'curso', 0) * MM}, 'mats': getattr(A, 'mats', {})}, open(arq + '.json', 'w')); print(A.nome, 'tri', len(inv) // 3, 'vert', len(i0)); return len(inv) // 3

def mundo(n, alvo=2300):
    limpa(); BAIXA[0] = True; A = acha(n)(); BAIXA[0] = False; o = prepara(A); S = bpy.context.scene; t = len(o.data.polygons)
    if t > alvo: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = alvo / t; d.use_collapse_triangulate = True; o.modifiers.move(1, 0); dg = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = m
    S.render.engine = 'CYCLES'; S.cycles.samples = 24; o.data.uv_layers.new(name='dec'); im = bpy.data.images.new('x', 8, 8); mt, out, em, pr, ti, al, L = material(im); L(em.outputs[0], out.inputs[0]); o.data.materials.clear(); o.data.materials.append(mt)
    for p in o.data.polygons: p.material_index = 0
    c = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = c; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.bake(type='EMIT', target='VERTEX_COLORS'); a = np.empty(len(o.data.loops) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', a); return exporta(o, A, f'{TMP}/m_{n}', np.clip(a.reshape(-1, 4)[:, :2], 0, 1))

if __name__ == '__main__':
    if sys.argv[1] == '--mundo':
        for n in sys.argv[2:]: mundo(n)
    else:
        n = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; am = int(sys.argv[3]) if len(sys.argv) > 3 else 16; limpa(); t0 = time.time(); A = acha(n)(); o = prepara(A); print('malha %.0fs' % (time.time() - t0)); ilhas_uv(o); print('uv %.0fs' % (time.time() - t0)); assa(o, A, res, am); exporta(o, A, f'{TMP}/{n}'); print('total %.0fs' % (time.time() - t0))
