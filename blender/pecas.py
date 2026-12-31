"""Pecas do tabuleiro (casinhas, presente, estrela...). Uso: python3 pecas.py <saida> <px> <amostras>"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bonecos.py')).read()
exec(src.split('def pirata')[0]); exec('R = S.render'+src.split('R = S.render')[1].split('for i in Q')[0])
R.resolution_y = PX; cd.ortho_scale = 2.85; cam.location = (0, -8, 5.2); cam.rotation_euler = (Vector((0, 0, .98))-cam.location).to_track_quat('-Z', 'Y').to_euler()
AZ = mat('jan', '#bfe9ff', .08); PAR = mat('par', '#fff3dc', .5)
def casa(c):
    caixa((0, 0, .5), (1.2, 1.0, .9), PAR, .05); torno([(1.12, 0), (.02, .75)], c, (0, 0, .93)).scale = (.92, .84, 1); caixa((-.25, -.51, .36), (.3, .06, .6), MARROM, .02); caixa((.28, -.51, .56), (.34, .06, .32), AZ, .02); caixa((.42, .1, 1.4), (.2, .2, .5), PAR, .03)
def loja(c):
    caixa((0, 0, .6), (1.5, 1.0, 1.1), PAR, .05); caixa((0, 0, 1.22), (1.6, 1.1, .16), c, .04); caixa((0, -.51, .42), (1.2, .06, .58), AZ, .02)
    [caixa((-.6+.24*k, -.68, .88), (.24, .46, .08), c if k % 2 == 0 else BRANCO, .02, (.5, 0, 0)) for k in range(6)]; caixa((0, -.35, 1.5), (.9, .12, .36), c, .05); [bola((x, -.43, 1.5), .07, OURO) for x in (-.25, 0, .25)]
def predio(c):
    caixa((0, 0, 1.0), (.95, .9, 1.95), c, .06); caixa((0, 0, 2.02), (1.05, 1.0, .12), BRANCO, .03); [caixa((x, -.46, z), (.24, .05, .26), AZ, .02) for x in (-.26, .26) for z in (.75, 1.15, 1.55)]; caixa((0, -.46, .24), (.34, .05, .42), PRETO, .02); caixa((.72, .1, .55), (.55, .75, 1.05), PAR, .05)
def presente():
    v, f = mat('p', '#ff3d7f'), mat('f', '#ffd23c'); caixa((0, 0, .6), (1.3, 1.3, 1.1), v, .07); caixa((0, 0, 1.22), (1.44, 1.44, .28), v, .06)
    for e in ((.26, 1.34, 1.13), (1.34, .26, 1.13)): caixa((0, 0, .6), e, f, .01)
    for e in ((.26, 1.48, .31), (1.48, .26, .31)): caixa((0, 0, 1.22), e, f, .01)
    for s in (-1, 1): anel((s*.28, 0, 1.58), .22, .085, f, (math.pi/2, 0, 0)).scale = (1.2, 1, 1)
    bola((0, 0, 1.46), .13, f)
def estrela():
    v = [((.95 if k % 2 == 0 else .42)*math.sin(k*math.pi/5), y, 1+(.95 if k % 2 == 0 else .42)*math.cos(k*math.pi/5)) for y in (-.17, .17) for k in range(10)]
    d = bpy.data.meshes.new('e'); d.from_pydata(v, [], [tuple(range(10)), tuple(reversed(range(10, 20)))]+[(k, k+10, (k+1) % 10+10, (k+1) % 10) for k in range(10)]); d.update()
    o = bpy.data.objects.new('e', d); S.collection.objects.link(o); fim(o, mat('est', '#ffb800', .2, .55), False, .07)
    for s in (-1, 1): bola((s*.2, -.24, 1.08), .075, PRETO, (.8, .4, 1.2))
def saida():
    membro((-.6, 0, .1), (-.6, 0, 2.0), .06, BRANCO); g = mat('g', '#22b35e'); [caixa((-.4+.32*k, -.06*math.sin(k*1.4), 1.6), (.34, .06, .74), g if k % 2 else BRANCO, .02) for k in range(4)]; torno([(.45, 0), (.4, .16)], g, (-.6, 0, 0))
def castigo():
    a = mat('a', '#ff7a1a'); caixa((0, 0, .1), (1.5, 1.1, .2), a, .05); caixa((0, 0, 1.75), (1.5, 1.1, .2), a, .05); [membro((x, y, .2), (x, y, 1.68), .055, CINZA) for x in (-.62, -.31, 0, .31, .62) for y in (-.45, .45)]; caixa((0, -.52, .85), (.34, .1, .3), OURO, .04); anel((0, -.52, 1.04), .11, .035, CINZA, (math.pi/2, 0, 0))
def festa():
    for x, y, z, h in ((-.5, 0, 1.35, '#ff3d7f'), (.5, .05, 1.4, '#1f9bff'), (0, -.1, 1.75, '#ffd23c')): membro((0, 0, .15), (x, y, z-.35), .015, BRANCO); bola((x, y, z), .42, mat('ba', h, .08), (1, 1, 1.15))
    caixa((0, 0, .12), (.4, .4, .24), mat('q', '#7a2bd0'), .04)
def soneca():
    l = mat('l', '#6a5cff'); caixa((0, 0, .35), (1.0, 1.8, .3), MARROM, .05); caixa((0, 0, .58), (.95, 1.7, .22), BRANCO, .08); caixa((0, -.25, .66), (1.04, 1.25, .24), l, .09); caixa((0, .6, .8), (.7, .42, .2), BRANCO, .09); caixa((0, .92, .75), (1.1, .12, 1.0), MARROM, .05); bola((0, .5, 1.02), .27, PELE)
CORES = ('#e8352b', '#ff9a1f', '#1fae62', '#1f7ae0'); LIS = [(f'c{g}{k}', f, h) for g, h in enumerate(CORES) for k, f in enumerate((casa, loja, predio))]+[(n, globals()[n], None) for n in ('presente', 'estrela', 'saida', 'castigo', 'festa', 'soneca')]
for n, f, h in LIS:
    partes.clear(); f(mat(n, h)) if h else f(); g = bpy.data.objects.new('g', None); S.collection.objects.link(g)
    for o in partes: o.parent = g
    g.rotation_euler.z = math.radians(-28 if n != 'saida' else -8); R.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True)
    for o in list(g.children)+[g]: bpy.data.objects.remove(o)
