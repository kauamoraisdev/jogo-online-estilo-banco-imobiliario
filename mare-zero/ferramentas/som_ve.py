"""Ver e medir o que esta GRAVADO em dados/som (depois do MP3), nao o que o gerador quis gravar.
python3 ferramentas/som_ve.py medidas            -> tabela: volume no jogo, pico, contato medido x contato na tabela, degraus, emenda dos lacos
python3 ferramentas/som_ve.py folha saida.png nome1 nome2...   (aceita passo-* )"""
import sys, json, fnmatch, numpy as np
from som_base import *
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados', 'som', ''); T = json.load(open(D + 'tabela.json')); _c = {}
def pacote(p):
    if p not in _c:
        x = le_todos(D + T['pacotes'][p]['arq']); x = np.atleast_2d(x); m = int(np.argmax(np.abs(x[0][:seg(.15)]))); _c[p] = (x, m)
    return _c[p]
def recorte(n, i, folga=0.):
    s = T['sons'][n]; x, m = pacote(s['p']); a, d, c = s['r'][i]; k = m + seg(a) - seg(folga); return x[:, k: k + seg(d + 2 * folga)]
def ataque(m, c, jan=.03):
    """instante do ataque perto de c: o envelope de 1 ms passa da metade do maximo da janela"""
    a = max(0, seg(c - jan)); e = envolve(m, .001)[a: seg(c + jan)]; return (a + int(np.argmax(e > e.max() * .5))) / SR
if __name__ == '__main__':
    if sys.argv[1] == 'folha':
        L = [(f'{n}.{i+1}', recorte(n, i)[0]) for q in sys.argv[3:] for n in T['sons'] if fnmatch.fnmatch(n, q) for i in range(len(T['sons'][n]['r']))]; imagem(L, sys.argv[2]); print(len(L), 'recortes')
    else:
        for n, s in T['sons'].items():
            l = []; dc = []; bd = []; pk = []
            for i, (a, d, c) in enumerate(s['r']):
                x = recorte(n, i); m = x.mean(0) if len(x) > 1 else x[0]; l.append((lufs_int if d > 3 else lufs)(m) + db(s['g'])); pk.append(db(np.abs(x).max()) + db(s['g']))
                if c: dc.append((ataque(m, c) - c) * 1000)
                e = np.abs(np.diff(recorte(n, i, .002)[0])); bd.append(max(abs(m[0]), abs(m[-1])))
            print(f"{n:24s} {len(l)}x LUFS {min(l):6.1f} a {max(l):6.1f}  pico {max(pk):6.1f}  ponta {db(max(bd)):6.1f}" + (f"  contato {min(dc):+5.1f} a {max(dc):+5.1f} ms" if dc else ''))
