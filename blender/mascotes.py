"""Mascotes do quiz. Uso: python3 mascotes.py icones <saida> <px> <amostras>"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cidade.py')).read().split("if MODO == 'icones'")[0])
def olhos(y, z, e=1, x=0):
    for s in (-1, 1):
        bola((x+s*.115*e, y, z), .05*e, PRETO, (.85, .5, 1.2)); bola((x+s*.115*e+.014*e, y-.027*e, z+.022*e), .015*e, BRANCO); bola((x+s*.2*e, y+.012, z-.085*e), .04*e, M['rosa'], (1.2, .4, .75))
    fio([(x-.05*e, y-.008, z-.07*e), (x-.03*e, y-.02, z-.105*e), (x+.03*e, y-.02, z-.105*e), (x+.05*e, y-.008, z-.07*e)], .011*e, PRETO)
def pes(m, r=.1, x=.17): [bola((s*x, -.06, .06), r, m, (1, 1.3, .65)) for s in (-1, 1)]
def geografia():
    az = mat('gz', '#2f8cff', .3); vd = mat('gv', '#3fce6a', .5); pes(M['azul']); bola((0, 0, .5), .42, az)
    for a, b, r, e in ((-2.6, .5, .2, 1.2), (-.45, .75, .19, 1.3), (-.35, -.35, .17, 1), (-2.7, -.45, .16, 1), (-1.55, 1.05, .15, 1.4), (1.6, .2, .3, 1)):
        d = (math.cos(a)*math.cos(b), math.sin(a)*math.cos(b), math.sin(b)); bola((d[0]*.31, d[1]*.31, .5+d[2]*.31), r*.92, vd, (e, 1, 1))
    olhos(-.415, .5, 1.15); anel((0, 0, .5), .5, .022, OURO, (math.pi/2-.2, .3, 0)); bola((.15, 0, .985), .035, OURO)
def historia():
    p = mat('hp', '#ffc933', .5); e = mat('he', '#e09a12', .5); tel = mat('ht', '#7a3cc9', .4); cx(0, 0, 0, .56, .46, .6, p, .03); cx(0, 0, .58, .64, .54, .08, e, .02)
    [cx(-.26+.173*k, y, .66, .11, .1, .11, p, .015) for k in range(4) for y in (-.21, .21)]
    for s in (-1, 1): torno([(.13, 0), (.13, .72)], p, (s*.36, -.02, 0)); torno([(.165, .7), (.165, .76)], e, (s*.36, -.02, 0)); torno([(.185, .76), (.01, 1.02)], tel, (s*.36, -.02, 0))
    cx(0, 0, .66, .02, .02, .36, 'madeira', .004); placa([[(0, 0), (.17, .07), (0, .14)]], .012, 'verm', (.01, 0, .87)); olhos(-.24, .4, 1.1); torno([(.09, 0), (.09, .02)], M['madeira'], (0, -.23, .1), (math.pi/2, 0, 0)); cx(0, -.235, 0, .18, .02, .1, 'madeira', .004)
def ciencia():
    v = mat('cv', '#2bd070', .2); g = mat('cg', '#c9f7dc', .12); torno([(.01, 0), (.4, 0), (.44, .05), (.43, .12), (.25, .5), (.2, .58)], v); torno([(.2, .575), (.15, .68), (.14, .86), (.19, .88), (.19, .93), (.13, .93)], g); anel((0, 0, .9), .165, .035, BRANCO)
    olhos(-.335, .3, 1.15); [bola(q, r, g) for q, r in (((.03, 0, .96), .07), ((-.07, 0, 1.02), .05))]; [bola((x, y, z), r, g) for x, y, z, r in ((.2, -.27, .16, .035), (-.24, -.25, .12, .028), (.12, -.24, .46, .024))]
def esportes():
    l = mat('el', '#ff7a1a', .55); pes(M['cal']); bola((0, 0, .5), .43, l); r = .428
    for rot in ((0, 0, 0), (math.pi/2, 0, .78), (math.pi/2, 0, -.78)): anel((0, 0, .5), r, .013, PRETO, rot) if rot != (0, 0, 0) else anel((0, 0, .62), .413, .013, PRETO)
    olhos(-.42, .47, 1.15); anel((0, 0, .74), .365, .045, BRANCO); anel((0, 0, .74), .372, .02, M['verm'])
def arte():
    n = 40; f = lambda t: (.5*math.cos(t)*(1+.05*math.cos(2*t)), .5+.4*math.sin(t)*(1+.08*math.sin(t+.6))); m = 'verm'; furo = [(.27+.075*math.cos(-t*math.pi/8), .3+.06*math.sin(-t*math.pi/8)) for t in range(16)]
    placa([[f(2*math.pi*k/n) for k in range(n)], furo], .11, m); olhos(-.075, .47, 1.1, -.05)
    for x, z, c in ((-.33, .62, '#ffd23c'), (-.16, .78, '#2f8cff'), (.07, .82, '#35d07f'), (.28, .7, '#ffffff'), (-.34, .3, '#ff7a1a')): bola((x, -.07, z), .075, mat('ar', c, .2), (1, .5, .85))
    membro((.2, -.12, .12), (.52, -.12, .82), .025, M['madeira']); membro((.5, -.12, .77), (.54, -.12, .87), .036, CINZA); bola((.565, -.12, .94), .05, mat('pi', '#2f8cff', .3), (.8, .8, 1.5), (0, .43, 0))
def entretenimento():
    r = mat('nr', '#ff4fa3', .4)
    for k in range(16):
        a, b = 2*math.pi*k/16, 2*math.pi*(k+1)/16; v = [(q*math.cos(t), q*math.sin(t), z) for t, q, z in ((a, .29, 0), (b, .29, 0), (b, .4, .62), (a, .4, .62))]; d = bpy.data.meshes.new('n'); d.from_pydata(v, [], [(0, 1, 2, 3)]); d.materials.append(r if k % 2 else BRANCO); o = bpy.data.objects.new('n', d); S.collection.objects.link(o); partes.append(o)
    anel((0, 0, .62), .4, .025, BRANCO); torno([(.29, .4), (.29, .56)], r, (0, 0, 0)); pc = mat('pc', '#fff3c4', .6); pd = mat('pd', '#ffd76a', .6); bola((0, 0, .6), .36, pd, (1, 1, .5))
    for k in range(26): a = k*2.4; q = .34*(k/26)**.5; [bola((q*math.cos(a)+dx, q*math.sin(a)+dy, .84-q*.55+dz), .062, pc if k % 3 else pd) for dx, dy, dz in ((0, 0, 0), (.05, .02, .03), (-.03, -.04, .03))]
    bola((0, -.325, .32), .2, BRANCO, (1.25, .25, .9)); olhos(-.385, .35, 1)
def gerais():
    g = mat('lg', '#ffe88a', .15, 0, .25); torno([(.12, .2), (.15, .3), (.33, .52), (.38, .7), (.33, .9), (.2, 1.02), (.01, 1.06)], g); torno([(.17, .06), (.18, .1), (.18, .22), (.14, .24)], CINZA); [anel((0, 0, z), .178, .018, CINZA) for z in (.09, .15, .21)]; torno([(.01, 0), (.09, .02), (.13, .07)], PRETO)
    olhos(-.37, .7, 1.1); [membro((.5*math.cos(a), 0, .7+.5*math.sin(a)), (.58*math.cos(a), 0, .7+.58*math.sin(a)), .022, M['amar']) for a in (-.15, .45, 2.69, 3.29)]
def coroa():
    torno([(.4, 0), (.42, .02), (.4, .22), (.37, .22), (.37, .02)], OURO)
    for k in range(7): a = 2*math.pi*k/7+math.pi/2; p = (.4*math.cos(a), .4*math.sin(a)); torno([(.15, .18), (.1, .4), (.01, .7)], OURO, (*p, 0)); bola((*p, .73), .055, OURO)
    cx(0, -.4, .0, .5, .06, .25, OURO, .05); [bola((.42*math.cos(a), .42*math.sin(a), .06), .035, mat('j', c, .05)) for a, c in ((-2.5, '#ff2e4d'), (-.65, '#2f8cff'))]; bola((0, 0, .2), .35, mat('ve', '#c42038', .8), (1, 1, 1)); olhos(-.455, .16, .95)
os.makedirs(OUT, exist_ok=True); R.resolution_x = R.resolution_y = PX; cd.ortho_scale = 1.32; olha((0, -8, 2.4), (0, 0, .52))
MON.update(geografia=geografia, historia=historia, ciencia=ciencia, esportes=esportes, arte=arte, entretenimento=entretenimento, gerais=gerais, coroa=coroa)
for n in ('geografia', 'historia', 'ciencia', 'esportes', 'arte', 'entretenimento', 'gerais', 'coroa'): v = por(n, z=.1 if n == 'coroa' else 0, g=0 if n in ('arte',) else -.12); R.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); some(v)
