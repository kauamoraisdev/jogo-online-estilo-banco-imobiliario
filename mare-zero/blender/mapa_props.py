"""Biblioteca de objetos reais (Poly Haven CC0, Mint CC0): importa, reduz, junta num atlas 2048.
python3 blender/mapa_props.py  -> $MAPA_TMP/props.npz + props_c.ktx2 (cor+rugosidade) + props_n.ktx2 (normal XY + metal)"""
import bpy, os, sys, json, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mapa_tex import ktx, TMP, lin, srgb, nor01
M = '/home/user/_material/'; P = lambda r, n: f'{M}polyhaven-models-{r}/{n}/1k/{n}_1k.gltf'; I, C, LU, F, T, VV = 'industrial-and-infrastructure', 'containers-and-storage', 'lighting', 'furniture', 'tools-and-equipment', 'vehicles-and-transport'; CB = M + 'combat/V2_Military_Pack/04_Arctic_Base_Map/models/'; SI = M + 'combat/V1_Combat_Pack/02_Realistic_Weapons_Grenades_GLB/'
# nome: (arquivo, triangulos, tamanho no atlas, filtro de objetos, escala, extra)
LISTA = {
 'barreira1': (P(I, 'concrete_road_barrier_02'), 260, 512, None, 1, ''), 'barreira2': (P(I, 'concrete_road_barrier'), 260, 512, None, 1, ''), 'tambor': (P(C, 'barrel_03'), 300, 512, None, 1, 'neutro'), 'bombona': (P(C, 'Barrel_02'), 320, 256, None, 1, ''), 'gerador': (P(I, 'portable_generator'), 1300, 512, None, 1, ''),
 'caixa_m': (P(C, 'wooden_crate_02'), 260, 512, None, 1, 'chao'), 'quadro1': (P(I, 'utility_box_01'), 300, 512, None, 1, ''), 'quadro2': (P(I, 'utility_box_02'), 340, 512, None, 1, ''), 'quadro_p': (P(I, 'power_box_01'), 220, 256, ['power_box_01_box', 'power_box_01_door'], 1, ''),
 'camera': (P(I, 'security_camera_01'), 260, 256, None, 1, ''), 'papelao': (P(C, 'cardboard_box_01'), 160, 256, None, 1.3, 'chao'), 'cimento': (P(C, 'cement_bag'), 180, 256, None, 1, 'kraft'), 'caixa_pl': (P(C, 'industrial_pastic_container'), 420, 256, ['=industrial_pastic_container'], 1.25, ''), 'engradado': (P(C, 'plastic_crate_02'), 700, 256, None, 1.1, ''),
 'galao': (P(C, 'metal_jerrycan'), 320, 256, None, 1, ''), 'gas': (P(C, 'propane_tank'), 320, 256, None, 1.6, ''), 'saco': (P(C, 'trashbag'), 260, 256, None, 1.25, ''), 'lampada': (P(LU, 'hanging_industrial_lamp'), 420, 256, None, 1.1, ''), 'arandela': (P(LU, 'industrial_wall_lamp'), 260, 256, None, 1, ''), 'carrinho': (P(F, 'tool_cart'), 750, 256, None, .95, ''), 'estante_m': (P(F, 'worn_metal_rack'), 420, 256, None, 1.05, ''), 'mesa': (P(F, 'metal_office_desk'), 320, 256, None, 1, ''),
 'carro': (P(VV, 'covered_car'), 2200, 256, None, 1, 'centro'), 'cadeira': (P(F, 'plastic_monobloc_chair_01'), 520, 256, None, 1, ''), 'furadeira': (P(T, 'drill_press_01'), 2600, 256, None, 1.25, 'chao'), 'compressor': (P(T, 'old_military_compressor'), 1700, 512, None, 1, 'centro'), 'solda': (P(T, 'portable_welding_cart'), 1200, 256, None, 1, ''), 'gaveteiro': (P(T, 'metal_tool_chest'), 420, 256, None, 1.1, ''),
 'carrinho_m': (P(F, 'hand_truck'), 620, 256, None, 1, ''), 'escada_m': (P(T, 'wooden_ladder'), 420, 256, None, 1.4, ''), 'pneu': (P(VV, 'old_tyre'), 320, 256, None, 1.6, 'centro'), 'boiasv': (P(VV, 'lifebuoy'), 420, 256, None, 1, 'centro'), 'boia': (P(VV, 'ocean_buoy'), 1700, 512, None, 1.12, 'chao'), 'torre_luz': (CB + 'portable_light_tower.glb', 1500, 256, None, 1, 'chao centro'),
}
def principled(m):
    n = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None); achou = {}
    def tex(soq):
        f = [l.from_node for l in soq.links]; vis = set()
        while f:
            x = f.pop()
            if x in vis: continue
            vis.add(x)
            if x.type == 'TEX_IMAGE' and x.image: return x.image
            f += [l.from_node for i in x.inputs for l in i.links]
    if n:
        for k, s in (('c', 'Base Color'), ('r', 'Roughness'), ('n', 'Normal'), ('m', 'Metallic')): achou[k] = tex(n.inputs[s]); achou[k + 'v'] = n.inputs[s].default_value if s != 'Normal' else None
    return achou
def pix(im, t, cor=False):
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]; q = Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).convert('RGB').resize((t, t), Image.LANCZOS); return np.asarray(q, np.float32) / 255
def main():
    A = 2048; cor = np.zeros((A, A, 4), np.float32); nor = np.zeros((A, A, 3), np.float32); nor[...] = .5; nor[..., 2] = 0; livres = []; saida = {}; info = {}; prox = [0]
    def celula(t):
        if t == 512:
            i = prox[0]; prox[0] += 1; assert i < 16, 'atlas cheio'; return (i % 4) * 512, i // 4 * 512
        if not livres: x, y = celula(512); livres.extend([(x + a, y + b) for b in (0, 256) for a in (0, 256)])
        return livres.pop(0)
    for nome, (arq, alvo, tam, filtro, esc, ex) in sorted(LISTA.items(), key=lambda k: -k[1][2]):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=arq); ob = [o for o in bpy.data.objects if o.type == 'MESH' and 'Icosphere' not in o.name and (not filtro or any(o.name == f[1:] if f[0] == '=' else f in o.name for f in filtro))]
        if filtro: ob = [o for o in ob if not (nome == 'ar' and o.name == 'exterior_aircon_unit')]
        bpy.ops.object.select_all(action='DESELECT')
        for o in ob: o.select_set(True)
        bpy.context.view_layer.objects.active = ob[0]; bpy.ops.object.make_single_user(object=True, obdata=True); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if len(ob) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; me = o.data
        if nome == 'morsa': # o frame vem em tamanho de caixa de 2 m
            pass
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0002); bpy.ops.object.mode_set(mode='OBJECT')
        tri = sum(len(p.vertices) - 2 for p in me.polygons); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, alvo / tri); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
        me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(48)); me.calc_loop_triangles(); uvl = me.uv_layers.active.data
        cel = {}
        for i, m in enumerate(me.materials):
            if not any(p.material_index == i for p in me.polygons): continue
            t = principled(m); 
            nm = m.name.lower()
            if t.get('c') is None or 'glass' in nm or 'vidro' in nm:
                cel[i] = None; info.setdefault(nome, []).append(('sem textura', m.name)); continue
            tt = tam if len(cel) == 0 or tam == 256 else 256; x, y = celula(tt); g = 4; q = tt - 2 * g; c = pix(t['c'], q); r = pix(t['r'], q)[..., 1] if t.get('r') else np.full((q, q), .6); n = pix(t['n'], q) if t.get('n') else np.full((q, q, 3), .5); me_ = pix(t['m'], q)[..., 2] if t.get('m') else np.zeros((q, q))
            if ex == 'neutro' : l = lin(c); md_ = np.median(l.reshape(-1, 3), 0); k = l / np.maximum(md_, .01); cr = np.abs(np.log(k.clip(.02) / k.mean(-1, keepdims=True).clip(.02))).max(-1); mk = 1 - np.clip((cr - .15) / .3, 0, 1); c = srgb(np.clip(np.where(mk[..., None] > .5, k.mean(-1, keepdims=True) * .6, l * 1.3), 0, 1))
            if ex == 'kraft': from scipy import ndimage as nd; k = c.mean(-1); k = nd.median_filter(k, 13); k = nd.gaussian_filter(k, 2.5); rz = np.random.default_rng(3).random((q, q)); k = np.clip(.80 + .45 * (k - np.median(k)) + .05 * (nd.gaussian_filter(rz, 6) - .5) * 12, .5, 1)[..., None]; c = np.array([.74, .64, .50]) * k # papel liso: some a marca e o texto em ingles
            pad = lambda a: np.pad(a, ((g, g), (g, g)) + (((0, 0),) if a.ndim == 3 else ()), 'edge'); cor[y:y + tt, x:x + tt] = pad(np.dstack([c, r])); nor[y:y + tt, x:x + tt] = pad(np.dstack([n[..., :2], me_])); cel[i] = ((x + g) / A, (y + g) / A, q / A)
        V, N, U, F = [], [], [], []; cn = me.corner_normals; me.vertices; co = np.array([v.co for v in me.vertices]); mn, mx = co.min(0), co.max(0); d = np.zeros(3)
        if 'centro' in ex: d[:2] = -(mn + mx)[:2] / 2
        if 'chao' in ex: d[2] = -mn[2]
        for lt in me.loop_triangles:
            ce = cel.get(lt.material_index)
            for li, vi in zip(lt.loops, lt.vertices):
                c = (co[vi] + d) * esc; n = cn[li].vector; u = uvl[li].uv; V.append((c[0], c[2], -c[1])); N.append((n[0], n[2], -n[1]))
                if ce: a, b = u[0], 1 - u[1]; a = a if 0 <= a <= 1 else a % 1; b = b if 0 <= b <= 1 else b % 1; U.append((ce[0] + a * ce[2], ce[1] + b * ce[2]))
                else: U.append((-1, -1))
        V = np.array(V); saida[nome + '|p'] = V; saida[nome + '|n'] = np.array(N); saida[nome + '|uv'] = np.array(U); print(nome, len(V) // 3, 'tri', 'dim', np.round(V.max(0) - V.min(0), 2), 'min', np.round(V.min(0), 2), info.get(nome, ''), flush=True)
    np.savez_compressed(TMP + '/props.npz', **saida); print('celulas', prox[0]); Image.fromarray((cor[..., :3] * 255).astype(np.uint8)).save(TMP + '/props_ver.png'); ktx(cor, 'props_c.ktx2', True, ql=120); ktx(nor, 'props_n.ktx2', ql=140)
main()
