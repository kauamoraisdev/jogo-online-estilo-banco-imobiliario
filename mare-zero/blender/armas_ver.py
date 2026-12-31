"""Previa rapida (so para conferir a forma).  python3 armas_ver.py arma saida.jpg [amostras]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armas_base import *
import importlib
COR = {'aco': (.06, .063, .07, 1, .35), 'alum': (.09, .1, .115, .8, .45), 'poli': (.028, .03, .034, 0, .55), 'borr': (.018, .018, .02, 0, .8), 'niq': (.45, .45, .44, 1, .3), 'lat': (.6, .42, .16, 1, .3), 'branco': (.8, .8, .78, 0, .5), 'amar': (.85, .5, .05, 0, .5), 'lente': (.02, .05, .07, .5, .05), 'espA': (.075, .085, .1, .9, .38), 'espB': (.03, .06, .08, 0, .4), 'cartucho': (.4, .03, .02, 0, .45), 'cobre': (.55, .25, .12, 1, .35), 'furo': (.004, .004, .004, 0, .9), 'tecido': (.05, .055, .05, 0, .95), 'lamina': (.4, .41, .42, 1, .25)}
def acha(n):
    if n == 'prisma': n = 'prisma_faca'
    for m in ('armas_pistolas', 'armas_longas', 'armas_facas'):
        try: M = importlib.import_module(m)
        except ModuleNotFoundError as e:
            if m in str(e): continue
            raise
        if hasattr(M, n): return getattr(M, n)
    raise SystemExit('nao achei ' + n)
def mats():
    r = []
    for k in MAT:
        m = bpy.data.materials.new(k); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; c = COR[k]; p.inputs['Base Color'].default_value = (*c[:3], 1); p.inputs['Metallic'].default_value = c[3]; p.inputs['Roughness'].default_value = c[4]; r.append(m)
    return r
def cena(A, am=16):
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = am; S.cycles.use_denoising = True; M = mats()
    for o, *_ in A.l:
        o.data.materials.clear()
        for m in M: o.data.materials.append(m)
        a = o.data.attributes['mat']
        for p in o.data.polygons: p.material_index = a.data[p.index].value - 1
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = False
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); import glob
    h = sorted(glob.glob('/home/user/_material/polyhaven-hdris-*/**/*.hdr', recursive=True) + glob.glob('/home/user/_material/polyhaven-hdris-*/**/*.exr', recursive=True)); e.image = bpy.data.images.load(h[0]); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = 1.3
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3.5; l.data.angle = .02; l.rotation_euler = (math.radians(50), math.radians(-25), 0); S.collection.objects.link(l); S.view_settings.view_transform = 'AgX'
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.clip_start = .005; return S, cam
def tira(S, cam, arq, p, alvo, fov, w, h):
    p = Vector(p) * MM; alvo = Vector(alvo) * MM; cam.location = p; cam.rotation_euler = (alvo - p).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(fov); S.render.resolution_x = w; S.render.resolution_y = h; S.render.filepath = arq; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    limpa(); n, out = sys.argv[1], sys.argv[2]; A = acha(n)(); print(n, 'tri', A.tri(), 'pecas', sorted({x[2] for x in A.l})); S, cam = cena(A, int(sys.argv[3]) if len(sys.argv) > 3 else 12)
    ys = [v.co.y / MM for o, *_ in A.l for v in o.data.vertices]; zs = [v.co.z / MM for o, *_ in A.l for v in o.data.vertices]; y0, y1, z0, z1 = min(ys), max(ys), min(zs), max(zs); L = max(y1 - y0, (z1 - z0) * 1.5); cy, cz = (y0 + y1) / 2, (z0 + z1) / 2; print('mm', y0, y1, z0, z1)
    T = [('E', (-L * 1.75, cy, cz), (0, cy, cz), 34), ('D', (L * 1.75, cy, cz), (0, cy, cz), 34), ('P', (-L * .28 - 40, y0 - L * .32 - 60, z1 + L * .12 + 40), (10, cy + L * .1, cz + 20), 46), ('F', (-L * .7, y1 + L * .55, z1 + L * .25), (0, cy + L * .1, cz), 40)]
    for k, p, a, f in T: tira(S, cam, out + '.' + k + '.png', p, a, f, 900, 560)
    from PIL import Image
    s = Image.new('RGB', (1800, 1120))
    for i, (k, *_) in enumerate(T): s.paste(Image.open(out + '.' + k + '.png').convert('RGB'), ((i % 2) * 900, (i // 2) * 560)); os.remove(out + '.' + k + '.png')
    s.save(out, quality=90)
