"""Voltas sem emenda e gravacao das musicas. O arquivo guarda um pouco do fim antes do comeco e um pouco do comeco depois do fim:
assim a volta cai sempre em som igual, seja qual for o atraso que o navegador poe no MP3."""
import json, re
from sala import *
JOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '')
def fecha(x, L, X):
    """x com L + X segundos -> volta de L segundos: o fim some dentro do comeco (potencia igual)"""
    n, m = seg(L), seg(X); y = x[:, :n].copy(); r = np.linspace(0, np.pi / 2, m); y[:, :m] = y[:, :m] * np.sin(r) + x[:, n:n + m] * np.cos(r); return y
def dobra(x, L):
    """musica: o que passou do fim (caudas) e somado no comeco"""
    n = seg(L); y = x[:, :n].copy(); r = x[:, n:]
    while r.shape[1] > 0: k = min(n, r.shape[1]); y[:, :k] += r[:, :k]; r = r[:, k:]
    return y
def grava(nome, x, kbps, alvo, ini=0., volta=None, sr=44100, canais=2, sobra=.3, extra=None, entra=None):
    """x = intro + volta (estereo). volta = (a, b) em segundos dentro de x; None = x inteiro. alvo = LUFS integrado tocando no jogo"""
    d = x.shape[1] / SR; a, b = volta or (0, d); M = np.zeros((2, seg(.25))); M[:, seg(.05)] = .98
    x = nivel_i(x, -19); p = pico(np.abs(x).max(0)); g0 = amp(min(0, -1.5 - p)); x = x * g0
    pre = x[:, seg(b) - seg(sobra):seg(b)] if a == 0 else np.zeros((2, 0)); pos = x[:, seg(a):seg(a) + seg(sobra)]
    if pre.shape[1]: pre = pre * np.minimum(1, np.arange(pre.shape[1]) / seg(.05))
    y = np.concatenate([M, pre, x, pos, np.zeros((2, seg(.1)))], 1); t0 = .2 + pre.shape[1] / SR; arq = f'{JOGO}som/{nome}.mp3'; mp3(y if canais == 2 else y.mean(0), arq, kbps, sr, canais)
    M = dict(a=nome, g=round(float(amp(alvo - lui(x))), 3), ini=round(t0 + ini, 5), volta=[round(t0 + a, 5), round(t0 + b, 5)])
    M['volta'] = [round(v + emenda(arq, t0 + a, t0 + b), 5) for v in M['volta']]
    if entra: M['entra'] = entra
    if extra: M.update(extra)
    print(nome, '%.2f s' % (y.shape[1] / SR), os.path.getsize(arq), 'bytes', M); tabela(nome, M); return M
def emenda(arq, a, b, folga=.22):
    """le o MP3 pronto e procura, perto da emenda, o ponto onde as duas pontas mais se parecem (o som dos dois lados e o mesmo; so muda o erro da compressao)"""
    x = le_todos(arq); m = np.argmax(np.abs(x[0, :seg(.16)])); i, j = m + seg(a), m + int(round(b * SR)); k = np.arange(-seg(folga), min(seg(folga), x.shape[1] - j - 200)); e = np.abs(x[:, i + k] - x[:, j + k]).max(0) + np.abs(x[:, i + k] - x[:, j + k - 1]).max(0); e = np.convolve(e, np.ones(9) / 9, 'same') + .5 * np.convolve(np.abs(x[:, i + k]).max(0), np.ones(96) / 96, 'same') * .05; e[:200] = e[-200:] = 9; return k[np.argmin(e)] / SR
def nivel_i(x, L): return x * amp(L - lui(x))
def tabela(nome, M):
    a = JOGO + 'som.js'; s = open(a).read(); m = re.search(r'/\*MUS\*/(.*?)/\*FIMMUS\*/', s, re.S); T = json.loads(m[1]); T[nome] = M; s = s[:m.start(1)] + json.dumps(T, separators=(', ', ': ')) + s[m.end(1):]; open(a, 'w').write(s)
