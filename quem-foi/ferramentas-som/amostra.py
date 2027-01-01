"""Junta tudo que o jogo toca num MP3 so, com os volumes do jogo, para ouvir fora dele. python3 amostra.py saida.mp3 [agenda.json]
agenda.json: o sorteio da musica da partida gravado por testes/som.mjs (AGENDA=arquivo); sem ele, toca os trechos em ordem"""
import sys, re, json
from sala import *; from volta import JOGO
T = open(JOGO + 'som.js').read(); MUS = json.loads(re.search(r'/\*MUS\*/(.*?)/\*FIMMUS\*/', T).group(1)); t = re.search(r'/\*TAB\*/(.*?)/\*FIM\*/', T, re.S).group(1)
TAB = json.loads(re.sub(r'([{,]\s*)([a-z]+)\s*:', r'\1"\2":', t).replace("'", '"').replace('[.', '[0.').replace(',.', ',0.')); _a = {}
def ab(f):
    if f not in _a: x = le_todos(JOGO + 'som/%s.mp3' % f); x = np.vstack([x, x]) if len(x) < 2 else x; _a[f] = (x, int(np.argmax(np.abs(x[0, :seg(.16)]))))
    return _a[f]
def corta(f, a, d, r=1.):
    x, m = ab(f); i = m + seg(a); x = x[:, i:i + seg(d)]; n = int(x.shape[1] / r); return x if r == 1 else np.stack([np.interp(np.arange(n) * r, np.arange(x.shape[1]), c) for c in x])
def volta(n, d, ini=0):
    M = MUS[n]; a, b = M['volta']; y = corta(M['a'], M['ini'], b - M['ini']); v = corta(M['a'], a, b - a)
    while y.shape[1] < seg(d): y = np.concatenate([y, v], 1)
    return y[:, :seg(d)] * M['g']
def some_(y, a=.4, b=2.5): y = y.copy(); n = seg(a); y[:, :n] *= np.linspace(0, 1, n); n = seg(b); y[:, -n:] *= np.linspace(1, 0, n); return y
def partida(d, ag):
    M = MUS['casa']; y = np.zeros((2, seg(d) + seg(20)))
    for q, k, r, _ in ag:
        if q < d: z = corta(M['a'], *M['partes'][k], r); i = seg(q); y[:, i:i + z.shape[1]] += z * .9
    return y[:, :seg(d)] * M['g']
ag = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else [(16 * i, k, 1, 0) for i, k in enumerate(('bA', 'bB', 'bA'))] + [(16 * i, k, 1, 0) for i, k in enumerate(('pA', 'pB', 'pA'))] + [(18, 'f1', 1, 0), (37, 'f3', 1, 0)]
P = []; L = []; seg_t = lambda: sum(p.shape[1] for p in P) / SR
def poe(nome, y, vao=.6): t = seg_t(); L.append('%d:%04.1f %s' % (t // 60, t % 60, nome)); P.append(y); P.append(np.zeros((2, seg(vao))))
poe('musica do menu (volta inteira e mais 12 s, para ouvir a emenda)', some_(volta('menu', 88)), 1); poe('musica da partida com a chuva', some_(partida(100, ag) + volta('ambiente', 100), 1.5), 1); poe('so a chuva e o vento', some_(volta('ambiente', 12)), 1); poe('suspense da acusacao', some_(volta('suspense', 36), .1, .6), 1)
for n in 'clique abre fecha entra sai erro suavez dadosacode dadosrola passomadeira passotapete passopedra porta passagem reparte carta cartavira lapis relogio palpite lacre mostra naotem misterio acusa envelope certo errado vitoria derrota trovao estalo'.split():
    f, g, l = TAB[n]; z = [corta(f, a, d) * g for a, d in (l if n.startswith('passo') or len(l) < 4 else l[:3])]
    if n.startswith('passo') or n == 'relogio':
        y = np.zeros((2, seg(.9 if n == 'relogio' else .42) * (len(z) * 2) + seg(1)))
        for i in range(len(z) * 2): a = z[i % len(z)]; k = i * seg(.9 if n == 'relogio' else .42); a = a[:, :y.shape[1] - k]; y[:, k:k + a.shape[1]] += a
    else: y = np.concatenate([np.concatenate([a, np.zeros((2, seg(.25)))], 1) for a in z], 1)
    poe(n, y, .5)
y = teto(np.concatenate(P, 1) * amp(4.5), -1); mp3(y, sys.argv[1], 160, 44100, 2); print('\n'.join(L)); print('total %.0f s' % seg_t())
