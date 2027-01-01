"""Uso: python3 pessoas.py retrato|passos <k> <escala> <amostras> [saida] [quadros]. Retrato final: escala 2, 200 amostras."""
import sys, time
from pessoas_elenco import *
def fundo_retrato(cor, c, larg):
    """parede com padrao, abajur desfocado e nevoa na cor da pessoa"""
    cl = lin(cor); m = mat('parede', '#222222', .7); a = No(m); x = a.n('TexCoord').outputs['Object']; v = a.n('SeparateXYZ', {0: x}); u, w = (a.conta('MULTIPLY', v.outputs[i], 26) for i in (0, 2)); d = a.conta('MULTIPLY', a.conta('SINE', u), a.conta('SINE', w)); d = a.conta('ADD', d, a.conta('MULTIPLY', a.conta('SINE', a.conta('MULTIPLY', u, 3)), a.conta('MULTIPLY', a.conta('COSINE', a.conta('MULTIPLY', w, 2)), .35))); pd = a.rampa(d, ((.18, 0.), (.3, 1.)))
    a.liga(a.mix(pd, tuple(q * .16 for q in cl), tuple(q * .34 for q in cl)), 'Base Color'); P, F = grade(A([[(-2.5, 0, -2), (2.5, 0, -2)], [(-2.5, 0, 2), (2.5, 0, 2)]]), False); o = malha('parede', P, F, m); o.location = c + A([0, 1.15, 0]); return o
def luzes(c, cor, k=1.):
    cl = A(lin(cor)); cl = cl / cl.max(); luz(c + A([-.95, -1.25, .75]), c, 30 * k, .55, (1, .86, .70)); luz(c + A([1.3, -1.1, -.1]), c, 7 * k, 1.2, tuple(.45 + .55 * cl)); luz(c + A([.95, .75, .65]), c + A([0, 0, -.05]), 46 * k, .35, (1, .72, .42)); luz(c + A([-1.05, .7, .45]), c, 26 * k, .35, tuple(.25 + .75 * cl)); luz(c + A([.05, .55, .1]), c + A([0, 1.15, .05]), 14 * k, .3, tuple(.35 + .65 * cl))
def retrato(k, esc, spp, sai):
    limpa(); S = cena(int(480 * esc), int(640 * esc), spp, exp=.15, quique=8); mundo(tuple(.04 + .05 * x for x in lin(COR[k])), .6); t = time.time(); c, larg = globals()['ret' + str(k)](); print('montagem', round(time.time() - t, 1))
    fundo_retrato(COR[k], c, larg); luzes(c, COR[k]); D = 2.6; alt = larg * 640 / 480; cz = c[2] - alt * .18; o = camera((c[0], c[1] - D, cz + .10), (c[0], c[1], cz), foco=None); o.data.sensor_fit = 'HORIZONTAL'; o.data.lens = 36 * D / larg; o.data.dof.use_dof = True; o.data.dof.focus_distance = D - .12; o.data.dof.aperture_fstop = o.data.lens / 28.; grava(sai); print('total', round(time.time() - t, 1))
def ret2():
    p, sims, x = genaro('retrato'); q = Pose(p.J); genaro_colher(p, x); q.gira('spine03', (0, 0, 1), 6).gira('neck02', (0, 0, 1), -8).gira('head', (0, 1, 0), 5).gira('head', (1, 0, 0), 2); o = q.ponto('upperarm01.R', p.J['upperarm01.R'][0]); u = q.ponto('upperarm01.L', p.J['upperarm01.L'][0])
    q.braco('R', o + A([-.10, -.30, -.10]), (-1, .1, -1), mao=(.35, -.45, .9), palma=(.55, -.6, -.3)); q.dedos('R', (78, 82, 86, 90), (38, 30, 35)); q.braco('L', u + A([-.10, -.33, -.36]), (1, .4, -.5), mao=(-1, .12, -.05), palma=(0, 1, .25)); q.dedos('L', (16, 18, 20, 24), (8, 10, 12), 5)
    retrato_pose(p, q, sims, dobra=.8, tensao=14, cresce=.02); f = p.olho; return q.ponto('head', (f['L'][0] + f['R'][0]) / 2 + A([0, .09, -p.re * .9])), .86
if __name__ == '__main__':
    modo, k = sys.argv[1], int(sys.argv[2]); esc, spp = float(sys.argv[3]), int(sys.argv[4]); sai = sys.argv[5] if len(sys.argv) > 5 else SAI + f'{modo}{k}.png'; os.makedirs(SAI, exist_ok=True); retrato(k, esc, spp, sai)
