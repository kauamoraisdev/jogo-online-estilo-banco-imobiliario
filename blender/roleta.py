"""Roleta 3D do quiz em camadas (disco gira; moldura, miolo e pino ficam parados). Uso: python3 roleta.py icones <saida> <px> <amostras> [camadas]"""
import os, sys
CAM = sys.argv.pop(5).split(',') if len(sys.argv) > 5 else ['disco', 'moldura', 'miolo', 'pino']
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mascotes.py')).read().split('os.makedirs(OUT')[0].replace("os.path.abspath(__file__)", "os.path.abspath(sys.argv[0])"))
CORES = ['#1f7bff', '#ffa310', '#14b35c', '#ff6a0f', '#ee2f2c', '#ff3d98', '#7d4bff', '#34196e']; NOM = ['geografia', 'historia', 'ciencia', 'esportes', 'arte', 'entretenimento', 'gerais', 'coroa']
FR = (math.pi/2, 0, 0); ouro = mat('ou', '#ffc22e', .22, 1); roxo = mat('rx', '#4a1fb8', .25); roxc = mat('rc', '#7a45ff', .25); luz = mat('lz', '#fff6d0', .3, 0, 1.6)
def disco():
    for k, c in enumerate(CORES):
        a0 = math.radians(k*45-22.5); m = mat('f%d' % k, c, .32); M['f'] = m; g = math.radians(1.1)
        pts = [(.1*math.sin(a0+math.pi/8), .1*math.cos(a0+math.pi/8))]+[(.985*math.sin(a0+g+t*(math.pi/4-2*g)/14), .985*math.cos(a0+g+t*(math.pi/4-2*g)/14)) for t in range(15)]
        o = placa([pts], .1, 'f', (0, 0, 0)); o.data.bevel_depth = .018; o.data.bevel_resolution = 4; o.data.offset = -.018
        a = math.radians(k*45-22.5); membro((.12*math.sin(a), -.05, .12*math.cos(a)), (.97*math.sin(a), -.05, .97*math.cos(a)), .012, ouro)
    torno([(.01, .0), (1.0, .0), (1.0, .03), (.01, .03)], ouro, (0, .06, 0), FR)
def moldura():
    M['rx'] = roxo; o = aro([(.965, .02), (.98, -.1), (1.25, -.1), (1.25, .16), (1.225, .2), (1.185, .2), (1.17, .165), (1.045, .165), (1.03, .2), (.995, .2), (.965, .17)], 'rx', 1, 1); o.rotation_euler = FR; b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 3
    for r, z in ((1.008, .195), (1.21, .195)): anel((0, -z, 0), r, .024, ouro, FR)
    for k in range(24): a = 2*math.pi*(k+.5)/24; p = (1.108*math.sin(a), -.175, 1.108*math.cos(a)); torno([(.05, 0), (.05, .02), (.036, .03)], ouro, p, FR); bola((p[0], -.2, p[2]), .037, luz)
    M['rx'] = roxo; M['rc'] = roxc; placa([[(-.3, -1.2), (.3, -1.2), (.44, -1.52), (-.44, -1.52)]], .3, 'rx', (0, .05, 0)); cx(0, .02, -1.62, 1.25, .5, .13, roxc, .05); cx(0, .02, -1.5, 1.05, .42, .03, ouro, .01)
def miolo():
    torno([(.33, 0), (.33, .06), (.3, .1), (.27, .1), (.25, .07)], ouro, (0, 0, 0), FR); torno([(.265, .05), (.255, .1), (.2, .135), (.1, .15), (.005, .153)], roxc, (0, 0, 0), FR)
def pino():
    M['ve'] = mat('vp', '#ff2e4d', .2); o = placa([[(.17*math.cos(t*math.pi/12-.35), .17*math.sin(t*math.pi/12-.35)) for t in range(16)]+[(0, -.36)]], .1, 've'); o.data.bevel_depth = .035; o.data.bevel_resolution = 5; torno([(.095, 0), (.095, .05), (.07, .08), (.005, .085)], ouro, (0, -.08, .02), FR)
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -.35
os.makedirs(OUT, exist_ok=True); MON.update({m: globals()[m] for m in NOM}, disco=disco, moldura=moldura, miolo=miolo, pino=pino)
BG = W.node_tree.nodes['Background'].inputs[1]; SOIS = [o for o in S.objects if o.type == 'LIGHT']
for n in CAM:
    w, hh, z = dict(disco=(2.04, 2.04, 0), moldura=(2.6, 3.0, -.17), miolo=(.7, .7, 0), pino=(.5, .7, -.07))[n]; px = PX if n in ('disco', 'moldura') else PX//3
    R.resolution_x = px; R.resolution_y = round(px*hh/w); cd.ortho_scale = max(w, hh); olha((0, -8, z), (0, 0, z)); v = [por(n)]
    BG.default_value = 1.25 if n == 'disco' else .75
    for l in SOIS: l.data.energy = 1.7 if n == 'disco' else 3.6; l.rotation_euler = (1.15, 0, -.1) if n == 'disco' else (.75, -.45, -.3)
    if n == 'disco':
        for k, m in enumerate(NOM):
            a = math.radians(k*45); e = .4; d = .525; q = por(m, e=e); q.rotation_euler = (.12, a, 0); q.scale = (e, e*.45, e); q.location = (d*math.sin(a), -.22, d*math.cos(a)); v.append(q)
    R.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); [some(x) for x in v]
