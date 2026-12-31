"""Monumentos e tabuleiro. Uso: python3 cidade.py icones|tab|dado <saida> <px> <amostras> [nomes]"""
import os, sys, json
MODO = sys.argv.pop(1); NOMES = sys.argv.pop(4).split(',') if len(sys.argv) > 4 else None
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bonecos.py')).read()
exec(src.split('def pirata')[0]); exec('R = S.render'+src.split('R = S.render')[1].split('for i in Q')[0])
pc = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pecas.py')).read(); exec('def presente'+pc.split('def presente')[1].split('CORES =')[0])
M = {n: mat(n, *v) for n, v in dict(cal=('#fbf6ea', .55), telha=('#c9542f', .6), azul=('#2f7fd6', .35), azulc=('#8fd4f5', .08), rosa=('#f08aa0', .5), amar=('#ffcf3a', .45), verde=('#3fae5a', .7), verdee=('#1f7f45', .75), mar=('#1fb5c9', .06), marc=('#8ff0ea', .1), pedra=('#8b8177', .8), pedrac=('#b7aa9b', .75), areia=('#fff0cf', .8), verm=('#e02f2a', .3), vidroe=('#2a3f5c', .06), conc=('#eef0f2', .5), grama=('#58c45f', .8), espuma=('#ffffff', .6), asf=('#4b5160', .8), madeira=('#a8662f', .5)).items()}
def cx(x, y, z, a, b, c, m, ch=.012, rot=(0, 0, 0)): return caixa((x, y, z+c/2), (a, b, c), M[m] if isinstance(m, str) else m, ch, rot)   # z = base
def placa(cs, esp, m, p=(0, 0, 0)):                        # contornos (x,z), furos incluidos, espessura em y
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = esp/2; c.bevel_depth = .006
    for pts in cs:
        s = c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = True
        for q, (x, z) in zip(s.points, pts): q.co = (x, z, 0, 1)
    o = bpy.data.objects.new('p', c); S.collection.objects.link(o); o.location = p; o.rotation_euler = (math.pi/2, 0, 0); c.materials.append(M[m]); partes.append(o); return o
def fio(pts, r, m):
    c = bpy.data.curves.new('f', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = True; s.order_u = min(3, len(pts))
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('f', c); S.collection.objects.link(o); c.materials.append(M[m] if isinstance(m, str) else m); partes.append(o)
def morro(p, r, h, m, larg=1):
    o = torno([(r, 0), (r*.96, h*.25), (r*.8, h*.55), (r*.52, h*.82), (r*.22, h*.97), (.01, h)], M[m], p); o.scale = (larg, .85, 1); return o
def palma(x, y, z=0, e=1):
    fio([(x, y, z), (x+.03*e, y, z+.18*e), (x+.09*e, y, z+.36*e)], .016*e, 'madeira')
    for k in range(6): a = k*1.047; bola((x+.09*e+.085*e*math.cos(a), y+.085*e*math.sin(a), z+.35*e), .1*e, M['verdee'], (1, .34, .16), (0, .45, a))
def mata(x, y, z, r, n=6):
    for k in range(n): a = k*2.4; q = r*(k/n)**.5; bola((x+q*math.cos(a), y+q*math.sin(a)*.8, z), .085, M['verde' if k % 2 else 'verdee'], (1, 1, .85))
def pelourinho():
    for k, (h, m) in enumerate(((.5, 'rosa'), (.62, 'azul'), (.52, 'amar'), (.58, 'verde'))):
        x = -.345+.23*k; cx(x, .05, 0, .22, .42, h, m); placa([[(-.125, 0), (.125, 0), (0, .13)]], .44, 'telha', (x, .05, h)); cx(x, -.165, .0, .07, .02, .15, 'madeira', .004)
        for z in (.22, .38): [cx(x+s*.05, -.165, z, .05, .02, .09, 'cal', .004) for s in (-1, 1)]
    cx(0, -.3, 0, .94, .2, .03, 'pedrac')
def lacerda():
    cx(.2, .1, 0, .3, .5, .42, 'pedrac', .03); cx(.27, .1, .42, .42, .4, .05, 'grama'); cx(-.2, 0, 0, .2, .24, .98, 'conc', .02); cx(-.2, -.125, .06, .06, .02, .82, 'vidroe', .004); cx(.08, 0, .72, .6, .17, .13, 'conc'); cx(.08, -.09, .755, .5, .02, .06, 'vidroe', .004); cx(-.2, 0, .98, .24, .28, .05, 'azul'); cx(.3, 0, .46, .12, .16, .27, 'conc'); cx(-.2, -.25, 0, .5, .2, .03, 'mar')
def veropeso():
    cx(0, 0, 0, .74, .5, .3, 'azul'); cx(0, -.255, .03, .6, .02, .2, 'cal', .004); [cx(-.24+.16*k, -.27, .03, .05, .02, .2, 'azul', .004) for k in range(4)]; placa([[(-.4, 0), (.4, 0), (.24, .17), (-.24, .17)]], .54, 'conc', (0, 0, .3))
    for x in (-.37, .37):
        for y in (-.25, .25): torno([(.085, 0), (.085, .42)], M['azul'], (x, y, 0)); torno([(.115, 0), (.05, .12), (.008, .3)], M['conc'], (x, y, .42))
    cx(0, -.4, 0, .94, .14, .02, 'mar')
def amazonas():
    cx(0, .03, 0, .84, .56, .08, 'pedrac'); cx(0, .05, .08, .74, .48, .34, 'rosa'); cx(0, -.2, .08, .4, .1, .32, 'rosa'); [torno([(.022, 0), (.022, .28)], M['cal'], (-.16+.08*k, -.29, .08)) for k in range(5)]; cx(0, -.27, .36, .42, .12, .05, 'cal'); placa([[(-.22, 0), (.22, 0), (0, .12)]], .1, 'rosa', (0, -.24, .41)); cx(0, .05, .42, .78, .52, .04, 'cal')
    [cx(s*.28, -.195, z, .08, .02, .11, 'cal', .004) for s in (-1, 1) for z in (.14, .29)]; torno([(.19, 0), (.19, .09)], M['cal'], (0, .08, .46)); bola((0, .08, .55), .2, M['verdee'], (1, 1, 1.05)); [fio([(.2*math.cos(a), .08+.2*math.sin(a), .56), (.17*math.cos(a), .08+.17*math.sin(a), .7), (0, .08, .77)], .014, 'amar' if k % 2 else 'azul') for k, a in enumerate([k*.785 for k in range(8)])]; bola((0, .08, .79), .035, M['amar'])
def congresso():
    cx(0, -.05, 0, .92, .5, .02, 'grama'); cx(0, -.02, .02, .84, .34, .1, 'conc'); cx(0, -.19, .04, .78, .02, .05, 'vidroe', .004); [cx(s*.055, .14, .02, .07, .15, .92, 'conc') for s in (-1, 1)]; cx(0, .14, .45, .06, .08, .07, 'conc'); [cx(s*.055, .06, .06, .05, .01, .84, 'vidroe', .003) for s in (-1, 1)]
    bola((-.27, -.03, .1), .14, M['conc'], (1, 1, .85)); torno([(.07, 0), (.13, .05), (.19, .15), (.18, .155), (.1, .08)], M['conc'], (.27, -.03, .12)); cx(0, -.36, 0, .9, .12, .025, 'mar')
def catedral():
    torno([(.42, 0), (.42, .02)], M['mar']); torno([(.27, 0), (.2, .3), (.13, .52), (.15, .56)], M['azulc'], (0, 0, .02))
    for k in range(14): a = k*math.pi/7; f = lambda r, z: (r*math.cos(a), r*math.sin(a), z); fio([f(.36, .02), f(.27, .25), f(.1, .5), f(.17, .66), f(.27, .8)], .024, 'conc')
    torno([(.12, 0), (.13, .02)], M['conc'], (0, 0, .54)); cx(0, 0, .56, .012, .012, .26, 'conc', .002); cx(0, 0, .72, .1, .012, .012, 'conc', .002)
def cataratas():
    cx(0, .2, 0, .94, .5, .62, 'pedra', .05); cx(0, .22, .62, .94, .46, .05, 'verde', .02); cx(0, -.06, 0, .94, .3, .3, 'pedra', .05); cx(0, -.33, 0, .94, .26, .05, 'mar')
    for x, l in ((-.32, .17), (-.08, .2), (.2, .24)): cx(x, .19, .64, l, .46, .045, 'marc', .01); cx(x, -.065, .3, l, .03, .38, 'espuma', .012); cx(x, -.1, .29, l+.02, .24, .03, 'marc', .01); cx(x, -.222, .04, l, .03, .27, 'espuma', .012); [bola((x-.08+.055*k, -.26, .06), .05, M['espuma'], (1, .8, .7)) for k in range(4)]
    mata(.38, .3, .7, .1, 4); mata(-.43, .25, .7, .07, 3); mata(.06, .3, .7, .05, 2)
def botanico():
    cx(0, -.05, 0, .94, .8, .03, 'grama'); [cx(s*.3, -.33, .03, .22, .06, .03, c) for s in (-1, 1) for c in ('verdee',)]; cx(0, -.32, .03, .12, .2, .02, 'areia')
    for x, r, h in ((-.27, .17, .3), (.27, .17, .3), (0, .2, .5)):
        cx(x, .08, .03, r*2, .34, h*.55, 'azulc', .01); o = bola((x, .08, .03+h*.55), r, M['azulc'], (1, .85, 1)); [fio([(x+r*math.cos(t), .08-.18+.0*k, .03+h*.55+r*math.sin(t)*.98) for t in [i*math.pi/8 for i in range(9)]], .012, 'cal') for k in (0,)]; [cx(x+r*q, -.095, .03, .016, .016, h*.55, 'cal', .003) for q in (-1, -.5, 0, .5, 1)]
    cx(0, .08, .49, .06, .06, .09, 'cal'); [bola((-.36+.12*k, -.2, .05), .035, M['rosa' if k % 2 else 'verm']) for k in range(7) if k != 3]
def masp():
    cx(0, 0, 0, .94, .7, .02, 'pedrac'); [cx(s*.41, y, 0, .08, .08, .6, 'verm') for s in (-1, 1) for y in (-.14, .14)]; [cx(0, y, .56, .9, .08, .08, 'verm') for y in (-.14, .14)]; cx(0, 0, .25, .72, .4, .3, 'conc', .01); cx(0, -.205, .29, .68, .02, .22, 'vidroe', .004); [cx(-.27+.09*k, -.22, .28, .012, .012, .24, 'conc', .002) for k in range(7)]; [bola((x, -.3, .06), .045, M['verdee']) for x in (-.36, .36)]; cx(0, -.3, .02, .2, .1, .012, 'asf')
def ponte():
    cx(0, -.05, 0, .94, .8, .03, 'mar'); [membro((s*.17, 0, .03), (-s*.13, 0, .95), .032, M['conc']) for s in (-1, 1)]; cx(0, 0, .3, .3, .06, .04, 'conc'); cx(0, -.09, .22, .94, .1, .03, 'asf'); cx(0, .11, .34, .94, .1, .03, 'asf')
    for s in (-1, 1): [fio([(s*.11*(1-k*.06), 0, .92-k*.07), (s*(.45-k*.055), y, z)], .006, 'amar') for k in range(6) for y, z in ((-.09, .25), (.11, .37))]
    cx(-.25, -.09, .25, .09, .05, .04, 'verm'); cx(.3, -.09, .25, .09, .05, .04, 'azul')
def lencois():
    cx(0, 0, 0, .94, .84, .06, 'areia', .03)
    for x, y, r, h, l in ((-.24, .2, .24, .3, 1.2), (.2, .24, .27, .38, 1.15), (.34, -.14, .17, .19, 1.1), (-.3, -.16, .17, .17, 1.2)): morro((x, y, .04), r, h, 'areia', l)
    for x, y, a, b in ((0, -.06, .19, .1), (-.02, -.3, .24, .085), (.14, .03, .1, .06)): o = torno([(1, 0), (1, .02)], M['mar'], (x, y, .055)); o.scale = (a, b, 1); o = torno([(1, 0), (1, .012)], M['marc'], (x, y, .053)); o.scale = (a+.03, b+.025, 1)
    palma(-.42, .02, .05, .8)
def noronha():
    cx(0, 0, 0, .94, .84, .04, 'mar', .02); o = torno([(1, 0), (1, .03)], M['areia'], (.0, .14, .03)); o.scale = (.44, .24, 1); morro((-.13, .12, .04), .19, .62, 'pedra', .85); morro((.13, .14, .04), .17, .54, 'pedra', .85); mata(-.13, .02, .13, .13, 5); mata(.15, .02, .11, .12, 5); mata(-.13, .12, .6, .04, 2)
    cx(.24, -.26, .04, .16, .07, .04, 'cal', .015); placa([[(0, 0), (.11, 0), (0, .22)]], .008, 'cal', (.23, -.26, .09)); cx(.225, -.26, .08, .01, .01, .25, 'madeira', .002); palma(-.36, .05, .05, .7); palma(.36, .06, .05, .6)
def aro(perfil, m, k=1.25, l=.95):                        # anel aberto: gira um perfil fechado
    n = 64; q = len(perfil); v = [(r*math.cos(2*math.pi*t/n)*k, r*math.sin(2*math.pi*t/n)*l, z) for r, z in perfil for t in range(n)]
    f = [(i*n+t, i*n+(t+1) % n, (i+1) % q*n+(t+1) % n, (i+1) % q*n+t) for i in range(q) for t in range(n)]
    d = bpy.data.meshes.new('a'); d.from_pydata(v, [], f); d.update(); o = bpy.data.objects.new('a', d); S.collection.objects.link(o); return fim(o, M[m], False)
def maracana():
    o = torno([(.22, 0), (.22, .05)], M['grama']); o.scale = (1.25, .95, 1)
    aro([(.2, .02), (.36, .02), (.36, .27), (.34, .27)], 'conc'); [aro([(.205+.045*k, .05+.055*k), (.25+.045*k, .05+.055*k), (.25+.045*k, .1+.055*k), (.205+.045*k, .1+.055*k)], c) for k, c in enumerate(('amar', 'azul', 'amar'))]; aro([(.26, .345), (.385, .29), (.385, .305), (.26, .36)], 'cal')
    for k in range(26): a = k*math.pi/13; cx(.462*math.cos(a), .351*math.sin(a), .02, .024, .024, .27, 'cal', .004)
    cx(0, 0, .05, .008, .3, .004, 'cal', .001); anel((0, 0, .053), .05, .005, M['cal']); cx(0, -.42, 0, .9, .06, .02, 'pedrac')
def jeri():
    cx(0, 0, 0, .94, .84, .05, 'areia', .03); cx(0, .28, .02, .94, .26, .045, 'mar', .01); m = 'telha'
    placa([[(-.36, 0), (.38, 0), (.36, .2), (.3, .42), (.14, .56), (-.1, .54), (-.27, .4), (-.35, .2)], [(-.15, .02), (.17, .02), (.18, .2), (.1, .33), (-.05, .33), (-.14, .2)]], .24, m, (0, .02, .05)); bola((-.33, 0, .1), .11, M[m], (1, 1, .8)); bola((.36, 0, .1), .12, M[m], (1, 1, .8)); bola((0, .26, .28), .1, M['amar']); palma(-.36, -.28, .05, .8)
def jangada():
    cx(0, 0, 0, .94, .84, .05, 'mar', .03); o = torno([(1, 0), (1, .02)], M['marc'], (0, -.05, .045)); o.scale = (.4, .26, 1); cx(0, -.05, .06, .5, .17, .05, 'madeira', .02); cx(-.08, -.05, .1, .018, .018, .75, 'madeira', .003); placa([[(-.06, .16), (.32, .2), (.2, .45), (-.07, .8)]], .012, 'cal', (0, -.05, 0)); placa([[(-.045, .42), (.21, .43), (.16, .5), (-.05, .52)]], .02, 'verm', (0, -.05, 0)); cx(.33, .3, .02, .3, .24, .07, 'areia', .03); palma(.34, .3, .08, 1); palma(-.38, .3, .04, .8)
def pantanal():
    cx(0, 0, 0, .94, .84, .05, 'grama', .03); o = torno([(1, 0), (1, .02)], M['mar'], (.02, -.14, .045)); o.scale = (.42, .22, 1); v = 'verdee'
    bola((.05, -.14, .09), .1, M[v], (2.1, .85, .6)); bola((-.2, -.16, .1), .075, M[v], (1.7, .8, .5)); fio([(.2, -.13, .09), (.34, -.08, .08), (.42, -.14, .07)], .03, v); [bola((-.14, -.16+s*.045, .145), .026, M['amar']) for s in (-1, 1)]; [bola((-.05+.07*k, -.14, .16), .022, M['verde']) for k in range(5)]
    membro((.22, .22, .05), (.22, .22, .42), .035, M['madeira']); [bola((.22+x, .22+y, .5+z), .13, M['rosa' if k % 2 else 'verm']) for k, (x, y, z) in enumerate(((0, 0, .06), (.12, 0, 0), (-.12, 0, 0), (.04, -.09, 0), (-.05, .08, .02)))]
    cx(-.26, .22, .04, .014, .014, .24, 'verm', .002); cx(-.22, .22, .04, .014, .014, .24, 'verm', .002); bola((-.24, .22, .33), .075, M['cal'], (1.3, .8, .85)); fio([(-.3, .22, .36), (-.34, .2, .46), (-.31, .18, .53)], .022, 'verm'); bola((-.31, .18, .55), .036, M['asf']); fio([(-.31, .17, .55), (-.4, .12, .48)], .014, 'asf')
def gramado():
    cx(0, 0, 0, .94, .84, .05, 'grama', .03); cx(0, .05, .05, .6, .42, .3, 'cal'); placa([[(-.4, 0), (.4, 0), (0, .42)]], .54, 'telha', (0, .05, .33)); placa([[(-.22, 0), (.22, 0), (0, .24)]], .02, 'cal', (0, -.225, .36))
    [cx(x, -.165, .05, .03, .02, .3, 'madeira', .004) for x in (-.285, -.1, .1, .285)]; cx(0, -.165, .33, .6, .02, .03, 'madeira', .004); cx(0, -.17, .05, .12, .02, .2, 'verm', .004); [cx(s*.19, -.17, .16, .1, .02, .11, 'azulc', .004) for s in (-1, 1)]; cx(.2, .12, .5, .09, .09, .24, 'pedrac'); cx(0, -.24, .43, .08, .02, .1, 'azulc', .004)
    for x, y in ((-.4, -.2), (.4, -.2), (-.42, .3), (.42, .3)): [torno([(.1-.025*k, 0), (.01, .15)], M['verdee'], (x, y, .08+.09*k)) for k in range(3)]
    [bola((-.3+.075*k, -.33, .08), .042, M['azul' if k % 2 else 'rosa']) for k in range(9)]
def pampulha():
    cx(0, 0, 0, .94, .84, .04, 'grama', .03); cx(0, -.34, .02, .94, .14, .03, 'mar'); arc = lambda x, l, h: [(x+l*math.cos(t), .04+h*math.sin(t)) for t in [i*math.pi/16 for i in range(17)]]
    placa([arc(-.02, .2, .5)], .62, 'cal', (0, .06, 0)); placa([arc(-.3, .11, .27)], .3, 'cal', (0, .2, 0)); placa([arc(.24, .11, .3)], .3, 'cal', (0, .2, 0)); placa([arc(.4, .07, .2)], .3, 'cal', (0, .2, 0)); placa([arc(-.02, .165, .43)], .02, 'azul', (0, -.255, 0)); [cx(-.14+.08*k, -.27, .05, .012, .012, .3, 'cal', .002) for k in range(4)]; [bola((x, -.27, z), .03, M['azulc']) for x, z in ((-.08, .3), (.04, .3), (-.02, .38))]
    placa([[(.3, 0), (.4, 0), (.44, .72), (.26, .72)]], .06, 'conc', (0, -.12, .04)); mata(-.4, -.12, .08, .05, 3)
def copacabana():
    cx(0, 0, 0, .94, .84, .05, 'areia', .03); cx(0, .26, .03, .94, .3, .045, 'mar', .01); cx(0, .1, .05, .94, .05, .035, 'espuma', .012); cx(0, -.33, .045, .94, .17, .02, 'cal', .005)
    [fio([(-.46+.092*k, -.33+.03*(1 if k % 2 else -1)+.05*q, .068) for k in range(11)], .014, 'asf') for q in (-1, 0, 1)]
    for x, y, m in ((-.22, -.08, 'verm'), (.2, -.12, 'amar')):
        cx(x, y, .05, .016, .016, .42, 'cal', .002); torno([(.2, 0), (.12, .08), (.01, .13)], M[m], (x, y, .42)); cx(x+.17, y-.03, .07, .1, .2, .03, 'azul', .01)
    bola((.0, -.17, .1), .045, M['cal']); palma(-.4, -.16, .05, 1.1); palma(.42, -.02, .05, 1.1)
def itaipu():
    cx(0, .26, 0, .94, .32, .5, 'mar', .02); cx(0, .03, 0, .94, .16, .56, 'conc', .01); cx(0, .03, .56, .96, .12, .03, 'asf', .005); cx(0, -.26, 0, .94, .4, .05, 'mar'); [membro((-.36+.12*k, -.12, .06), (-.36+.12*k, -.03, .46), .042, M['cal']) for k in range(5)]; cx(.3, -.06, .04, .26, .04, .46, 'espuma', .015, (.18, 0, 0)); [bola((.2+.05*k, -.2, .07), .055, M['espuma']) for k in range(5)]; cx(-.12, -.16, .03, .62, .1, .12, 'amar')
def porto():
    cx(0, 0, 0, .94, .84, .05, 'mar', .03); cx(0, .3, .02, .94, .22, .1, 'pedrac'); placa([[(-.36, .12), (-.3, 0), (.32, 0), (.42, .15), (-.36, .15)]], .2, 'verm', (0, -.1, .05)); cx(-.27, -.1, .2, .12, .15, .2, 'cal'); cx(-.27, -.1, .4, .06, .07, .09, 'amar')
    for k in range(4):
        for z in range(2+(k % 2)): cx(-.12+.12*k, -.1, .2+.085*z, .108, .15, .08, ('azul', 'amar', 'verde', 'telha')[(k+z*2) % 4], .005)
    for x in (-.2, .22): [cx(x+s*.06, .24, .12, .025, .025, .6, 'telha', .003) for s in (-1, 1)]; cx(x, .1, .7, .05, .56, .035, 'telha', .004); cx(x, -.08, .45, .008, .008, .25, 'asf', .001)
def imposto():
    o = [torno([(.15, 0), (.15, .045)], OURO, (-.2+.012*(k % 2), .05, .05*k)) for k in range(5)]; [torno([(.15, 0), (.15, .045)], OURO, (.18-.012*(k % 2), -.02, .05*k)) for k in range(8)]; [torno([(.15, 0), (.15, .045)], OURO, (0, -.28, .05*k)) for k in range(2)]
def taxa():
    placa([[(-.22, 0)]+[(-.22+.055*k, .035*(k % 2)) for k in range(1, 8)]+[(.22, 0), (.22, .74), (-.22, .74)]], .03, 'cal', (0, 0, .05)); [cx(-.02, -.02, .5-.09*k, .3, .01, .03, 'asf', .002) for k in range(3)]; cx(0, -.025, .64, .32, .012, .06, 'verm', .004); cx(.06, -.025, .16, .2, .012, .06, 'verde', .004)
def ferias():
    cx(0, 0, 0, .94, .84, .05, 'areia', .03); cx(0, .3, .03, .94, .24, .04, 'mar', .01); cx(-.05, .05, .04, .02, .02, .68, 'cal', .003); torno([(.36, 0), (.22, .13), (.01, .2)], M['verm'], (-.05, .05, .62)); torno([(.2, 0), (.1, .07), (.01, .1)], M['cal'], (-.05, .05, .745)); cx(.12, -.1, .12, .22, .46, .035, 'azul', .01); cx(.12, .14, .15, .22, .035, .24, 'azul', .01, (-.5, 0, 0)); [cx(.12+s*.09, y, .04, .025, .025, .1, 'cal', .003) for s in (-1, 1) for y in (-.28, .08)]; bola((-.28, -.24, .13), .09, M['amar']); palma(.4, .1, .05, 1.2)
def policia():
    cx(0, 0, 0, .94, .84, .025, 'asf', .02); cx(0, -.02, .1, .74, .34, .16, 'cal', .05); cx(-.03, -.02, .25, .4, .3, .15, 'vidroe', .05); cx(-.03, -.02, .39, .36, .27, .03, 'cal', .01); cx(0, -.195, .14, .74, .012, .06, 'azul', .003); [torno([(.075, 0), (.075, .05)], PRETO, (x, y, .09), (math.pi/2, 0, 0)) for x in (-.23, .23) for y in (-.16, .17)]; cx(-.1, -.02, .42, .1, .12, .06, mat('vl', '#ff2222', .2, 0, 2.5), .015); cx(.04, -.02, .42, .1, .12, .06, mat('al', '#2266ff', .2, 0, 2.5), .015); [bola((.37, -.02+s*.11, .19), .03, M['amar']) for s in (-1, 1)]
def arcos():
    def arco(x, z, l, h): return [(x-l, z), (x+l, z)]+[(x+l*math.cos(t), z+h+l*math.sin(t)) for t in [i*math.pi/12 for i in range(13)]]
    placa([[(-.47, 0), (.47, 0), (.47, .62), (-.47, .62)]]+[arco(-.36+.18*k, .02, .062, .16) for k in range(5)]+[arco(-.36+.18*k, .32, .062, .14) for k in range(5)], .13, 'cal', (0, .05, 0)); cx(0, .05, .62, .96, .17, .025, 'cal'); cx(.1, .05, .655, .26, .1, .1, 'amar', .015); cx(.1, .05, .77, .29, .13, .018, 'cal'); [cx(.02+.055*k, -.003, .69, .035, .01, .05, 'vidroe', .003) for k in range(4)]; cx(0, -.2, 0, .94, .4, .02, 'pedrac'); palma(-.4, -.26, .02, .9); palma(.36, -.28, .02, .8)
def pao():
    cx(0, 0, 0, .94, .84, .04, 'mar', .02); morro((.2, .12, .03), .23, .86, 'pedra', .9); morro((-.27, .1, .03), .19, .4, 'pedrac', 1.05); mata(.2, -.06, .1, .2, 9); mata(-.27, -.05, .09, .16, 7); mata(-.27, .1, .42, .06, 3); fio([(-.25, .06, .46), (-.02, .06, .62), (.17, .06, .9)], .007, 'asf'); cx(-.03, .06, .545, .11, .07, .065, 'amar', .015); cx(-.03, .022, .565, .09, .008, .03, 'vidroe', .002); cx(.19, .1, .87, .1, .08, .05, 'cal'); cx(-.27, .08, .42, .08, .07, .05, 'cal')
    cx(-.02, -.31, .04, .13, .06, .035, 'cal', .012); placa([[(0, 0), (.09, 0), (0, .17)]], .008, 'verm', (-.03, -.31, .08))
def estatua():
    torno([(.13, 0), (.13, .05), (.09, .06), (.08, .13)], M['pedrac'], (0, .05, .37)); torno([(.075, 0), (.06, .12), (.055, .26), (.065, .33), (.03, .37)], M['conc'], (0, .05, .5))
    membro((-.29, .04, .8), (.29, .04, .8), .03, M['conc']); [cx(s*.15, .05, .7, .2, .035, .1, 'conc', .01) for s in (-1, 1)]; bola((0, .035, .91), .05, M['conc'], (.9, .95, 1.15)); [bola((s*.32, .04, .8), .03, M['conc'], (1.3, .7, .8)) for s in (-1, 1)]
def cristo():
    morro((0, .05, 0), .42, .27, 'verdee'); mata(-.24, -.14, .1, .16, 8); mata(.24, -.14, .1, .16, 8); mata(0, -.22, .09, .12, 5); solto(estatua, 1.38)(); partes[-1].location = (0, -.03, -.27)
def aviao():
    cx(0, 0, 0, .94, .84, .025, 'asf', .02); [cx(-.36+.18*k, -.02, .024, .09, .03, .004, 'cal', .001) for k in range(5)]
    n = len(partes); membro((-.27, 0, .26), (.27, 0, .26), .085, M['cal']); bola((.32, 0, .26), .085, M['cal'], (1.5, 1, 1)); cx(0, 0, .225, .17, .78, .025, 'azul', .01, (0, 0, .0)); placa([[(0, 0), (.13, 0), (.02, .22), (-.05, .22)]], .025, 'azul', (-.33, 0, .3)); cx(-.29, 0, .3, .1, .3, .018, 'azul'); [bola((.05, s*.22, .17), .045, M['conc'], (1.7, 1, 1)) for s in (-1, 1)]; [bola((-.2+.075*k, -.083, .285), .016, M['vidroe']) for k in range(7)]; [cx(x, 0, .02, .03, .03, .17, 'asf') for x in (-.12, .24)]
def solto(f, e):                                          # pecas antigas, reduzidas
    def g():
        n = len(partes); f(); v = bpy.data.objects.new('v', None); S.collection.objects.link(v)
        for o in partes[n:]: o.parent = v
        del partes[n:]; v.scale = (e,)*3; partes.append(v)
    return g
MON = dict(pelourinho=pelourinho, lacerda=lacerda, veropeso=veropeso, amazonas=amazonas, congresso=congresso, catedral=catedral, cataratas=cataratas, botanico=botanico, masp=masp, ponte=ponte, lencois=lencois, noronha=noronha, maracana=maracana, arcos=arcos, pao=pao, cristo=cristo, aviao=aviao, jeri=jeri, jangada=jangada, pantanal=pantanal, gramado=gramado, pampulha=pampulha, copacabana=copacabana, itaipu=itaipu, porto=porto, imposto=imposto, taxa=taxa, ferias=ferias, policia=policia, sorte=solto(estrela, .36), prenda=solto(presente, .42), saida=solto(saida, .42), castigo=solto(castigo, .42), festa=solto(festa, .44), soneca=solto(soneca, .42))
def por(n, x=0, y=0, z=0, e=1, g=0):
    partes.clear(); MON[n](); v = bpy.data.objects.new(n, None); S.collection.objects.link(v)
    for o in partes: o.parent = v
    v.location = (x, y, z); v.scale = (e,)*3; v.rotation_euler.z = g; return v
def olha(p, alvo): cam.location = p; cam.rotation_euler = (Vector(alvo)-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def some(v):
    for o in v.children_recursive+[v]: bpy.data.objects.remove(o)
for l in [o for o in S.objects if o.type == 'LIGHT']: bpy.data.objects.remove(l)
def sol(rot, w, t, c):
    d = bpy.data.lights.new('s', 'SUN'); d.energy = w; d.angle = t; d.color = c; o = bpy.data.objects.new('s', d); S.collection.objects.link(o); o.rotation_euler = rot
sol((.75, -.45, -.3), 3.6, .12, (1, .94, .84)); W.node_tree.nodes['Background'].inputs[1].default_value = .75; S.view_settings.exposure = .1
if MODO == 'icones':
    R.resolution_y = PX; cd.ortho_scale = 1.32; olha((0, -8, 5), (0, 0, .4))
    for n in NOMES or MON: v = por(n, g=-.38 if n not in ('saida', 'sorte', 'masp', 'arcos') else -.2); R.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); some(v)

ORDEM = 'saida veropeso prenda amazonas imposto aviao lencois sorte jeri jangada castigo pelourinho itaipu lacerda noronha aviao congresso prenda catedral pantanal ferias cataratas sorte botanico gramado aviao pampulha ponte porto masp policia arcos maracana prenda copacabana aviao sorte pao taxa cristo'.split()
GRUPO = {**dict.fromkeys(('veropeso', 'amazonas'), '#8a4b2a'), **dict.fromkeys(('lencois', 'jeri', 'jangada'), '#63c7f2'), **dict.fromkeys(('pelourinho', 'lacerda', 'noronha'), '#e0479e'), **dict.fromkeys(('congresso', 'catedral', 'pantanal'), '#ff8a1f'), **dict.fromkeys(('cataratas', 'botanico', 'gramado'), '#e62e2e'), **dict.fromkeys(('pampulha', 'ponte', 'masp'), '#ffd21f'), **dict.fromkeys(('arcos', 'maracana', 'copacabana'), '#1ea55b'), **dict.fromkeys(('pao', 'cristo'), '#2348c9')}
BR = [(-60.2,5.2),(-59.8,4.4),(-59.5,3.9),(-59.8,2.3),(-58.9,1.3),(-57.5,1.7),(-55.9,1.9),(-54.5,2.3),(-52.9,2.2),(-51.7,4.1),(-51,3.9),(-49.9,1.7),(-50.4,.1),(-48.6,-.2),(-47.4,-.6),(-44.9,-1.5),(-44.2,-2.6),(-41.5,-2.9),(-39.9,-2.8),(-38.5,-3.7),(-37.2,-4.7),(-35.6,-5.1),(-34.8,-7.2),(-35.1,-9),(-36.4,-10.5),(-37.4,-11.5),(-38.5,-13),(-39,-14),(-39,-16),(-39.3,-17.9),(-39.8,-19.6),(-40.9,-21.9),(-42,-23),(-44.6,-23.3),(-46.4,-24.1),(-48,-25),(-48.6,-26),(-48.7,-28),(-49.8,-29.4),(-50.7,-30.9),(-52.2,-32.2),(-53.4,-33.7),(-53.6,-32.3),(-55.6,-30.9),(-57.6,-30.2),(-55.8,-28.3),(-53.8,-27.1),(-54.6,-25.6),(-54.3,-24.1),(-55.5,-23.9),(-55.8,-22.3),(-57.9,-22.1),(-58.1,-20.1),(-57.5,-18.2),(-58.3,-17.3),(-60.1,-16.3),(-60.2,-13.7),(-62.8,-13),(-65,-12),(-65.4,-10),(-67,-10.3),(-69.5,-11),(-70.6,-11),(-70.5,-9.5),(-72.2,-10),(-73.2,-9.4),(-73.9,-7.4),(-72.9,-5.2),(-70.8,-4.2),(-69.9,-4.3),(-69.4,-1.1),(-70,.5),(-69.8,1.7),(-67.9,1.8),(-67.2,1.3),(-66.3,.8),(-64.2,1.5),(-63.4,2.2),(-64.1,4.1),(-62.8,3.7),(-61,4.5)]
def lugar(i): return ((5-i, -5) if i < 10 else (-5, i-15) if i < 20 else (i-25, 5) if i < 30 else (5, 35-i))
if MODO == 'tab':
    from bpy_extras.object_utils import world_to_camera_view as proj
    H = int(PX*.86); R.resolution_x, R.resolution_y = PX, H; cd.type = 'PERSP'; cd.lens = 85; olha((0, -21.6, 26.4), (0, -.12, 0)); R.film_transparent = True
    caixa((0, 0, -.3), (11.7, 11.7, .5), M['madeira'], .18); caixa((0, 0, -.06), (11.42, 11.42, .1), mat('fe', '#0d5f6e', .5), .06); caixa((0, 0, -.03), (8.94, 8.94, .1), M['mar'], .03)
    def chao(pts, z, h, m, e=1):
        c = bpy.data.curves.new('br', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = h/2; c.bevel_depth = .03; s = c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = True; c.offset = e
        for q, (a, b) in zip(s.points, pts): q.co = ((a+54.4)*.196, (b+14.2)*.196, 0, 1)
        o = bpy.data.objects.new('br', c); S.collection.objects.link(o); o.location = (0, 0, z); c.materials.append(m)
    chao(BR, .04, .06, M['marc'], .2); chao(BR, .1, .08, M['areia'], .06); chao(BR, .17, .14, M['grama'], -.03)
    import random; random.seed(4); partes.clear(); G = lambda a, b: ((a+54.4)*.196, (b+14.2)*.196)
    for k in range(34): x, y = G(random.uniform(-68, -53), random.uniform(-8.5, -.5)); bola((x, y, .3), random.uniform(.13, .22), M['verdee' if k % 3 else 'verde'], (1, 1, .8))
    for a, b in ((-43.5, -19), (-45, -21), (-44, -16.5), (-42.3, -13), (-50, -27.5)): x, y = G(a, b); morro((x, y, .22), .26, .4, 'verdee')
    for a, b in ((-38, -8), (-40.5, -6), (-42.5, -5), (-39.8, -10.5)): x, y = G(a, b); palma(x, y, .24, .95)
    for a, b in ((-51, -24.5), (-52, -26.5), (-53, -29.5), (-51.2, -28.8)): x, y = G(a, b); torno([(.03, 0), (.03, .22)], M['madeira'], (x, y, .22)); [bola((x+.11*math.cos(q*1.05), y+.11*math.sin(q*1.05), .46), .07, M['verdee'], (1, 1, .6)) for q in range(6)]
    fio([(*G(a, b), .25) for a, b in ((-69.5, -3.6), (-65, -3), (-60, -3.3), (-56, -2.2), (-52, -1.4), (-50.6, -.4))], .05, 'mar'); fio([(*G(a, b), .25) for a, b in ((-45.5, -19), (-44.5, -15), (-42.5, -10.5), (-39.5, -9), (-36.7, -10.3))], .035, 'mar')
    for x, y, m in ((3.4, -2.6, 'verm'), (3.0, 3.2, 'amar'), (-3.4, -3.0, 'azul')): cx(x, y, .03, .42, .18, .1, 'cal', .04); placa([[(0, 0), (.28, 0), (0, .6)]], .02, m, (x-.02, y, .15)); placa([[(0, 0), (-.17, 0), (0, .5)]], .02, 'cal', (x-.05, y, .15))
    for x, y in ((3.7, .9), (-3.7, 2.6), (1.6, -3.9), (-3.0, -.9)): [bola((x+.09*k, y+.02*k, .03), .05, M['espuma'], (1.3, .5, .4)) for k in range(3)]
    for i, n in enumerate(ORDEM):
        x, y = lugar(i); q = i % 10 == 0; caixa((x, y, .06), (.95, .95, .12), mat('k', '#cfeaff' if q else '#fff6dd' if n in GRUPO else '#ffe39a' if n == 'sorte' else '#ffc9dc' if n == 'prenda' else '#e3e7ef', .5), .04)
        if n in GRUPO: caixa((x, y-.405, .125), (.93, .13, .03), mat('g', GRUPO[n], .3), .01)
        por(n, x, y+.07, .12, .86)
    R.filepath = f'{OUT}/tab.png'; bpy.context.view_layer.update(); p = lambda x, y, z: [round(v, 4) for v in (lambda c: (c.x, 1-c.y))(proj(S, cam, Vector((x, y, z))))]
    json.dump(dict(casas=[dict(q=[p(x+a*.475, y+b*.475, .12) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], pe=p(x, y-.3, .12), l=round(p(x+.5, y-.3, .12)[0]-p(x-.5, y-.3, .12)[0], 4)) for x, y in map(lugar, range(40))], h=H/PX), open(f'{OUT}/tab.json', 'w'))
    bpy.ops.render.render(write_still=True)
