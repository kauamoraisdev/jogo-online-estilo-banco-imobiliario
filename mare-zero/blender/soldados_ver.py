"""foto rapida de conferencia (Cycles, poucas amostras)"""
import bpy, math, numpy as np, os
from mathutils import Vector
def cena(luz=1.):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .82, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8 * luz
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3.2 * luz; l.angle = .02; l.color = (1, .92, .8); o = bpy.data.objects.new('sol', l); s.collection.objects.link(o); o.rotation_euler = (math.radians(55), 0, math.radians(35))
def foto(arq, alvo=(0, 0, .92), dist=2.6, ang=(25,), alt=.1, w=420, h=820, lente=50):
    s = bpy.context.scene; c = bpy.data.cameras.get('c') or bpy.data.cameras.new('c'); o = bpy.data.objects.get('c')
    if not o: o = bpy.data.objects.new('c', c); s.collection.objects.link(o)
    c.lens = lente; c.sensor_width = c.sensor_height = 24; c.sensor_fit = 'VERTICAL'; s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; ps = []
    for i, a in enumerate(ang):
        r = math.radians(a); p = Vector((alvo[0] + math.sin(r) * dist, alvo[1] - math.cos(r) * dist, alvo[2] + alt * dist)); o.location = p; o.rotation_euler = (Vector(alvo) - p).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{arq}_{i}.png'; bpy.ops.render.render(write_still=True); ps.append(s.render.filepath)
    from PIL import Image
    im = [Image.open(p).convert('RGB') for p in ps]; W = Image.new('RGB', (sum(i.width for i in im), h)); x = 0
    for i in im: W.paste(i, (x, 0)); x += i.width
    W.save(arq + '.jpg', quality=90); [os.remove(p) for p in ps]
def mat_fonte(nome, cor, nor=None):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .75; nt.links.new(b.outputs[0], o.inputs[0]); t = nt.nodes.new('ShaderNodeTexImage'); t.image = cor if not isinstance(cor, str) else bpy.data.images.load(cor); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if nor: t = nt.nodes.new('ShaderNodeTexImage'); t.image = nor if not isinstance(nor, str) else bpy.data.images.load(nor); t.image.colorspace_settings.name = 'Non-Color'; n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    return m
