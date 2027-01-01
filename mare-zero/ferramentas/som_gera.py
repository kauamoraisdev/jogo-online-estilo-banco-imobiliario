"""Gera tudo: python3 ferramentas/som_gera.py [pasta para as folhas de espectrograma]. Grava dados/som/*.mp3, tabela.json e a lista de arquivos usados (para creditos/mz-som.md)."""
import sys, time, json
import som_banco as B
from som_armas import P, arma, caudas, comum
from som_corpo import passos, corpo, granadas, partida
from som_lugar import lugar, eco
from som_musica import musica
from som_salas import salas
import faulthandler, os; faulthandler.dump_traceback_later(float(os.environ.get("MZ_PILHA", 600)))
t = time.time(); D = lambda n: print(n, round(time.time() - t), "s", flush=True)
passos(); D("passos"); comum(); D("acao"); partida(); D("partida")
for k in P: arma(k)
D("armas")
caudas(salas()); D("caudas"); corpo(); granadas(); D("corpo"); eco(); lugar(); D("lugar"); musica(); D("musica"); B.empacota()
u = sorted(p.replace(B.MAT, '') for p in B.USADOS); print(len(u), 'gravacoes usadas', round(time.time() - t), 's')
if len(sys.argv) > 1:
    json.dump(u, open(sys.argv[1] + 'usados.json', 'w'), indent=0)
    json.dump({n: dict(alvo=float(s['alvo']), n=len(s['x'])) for n, s in B.SONS.items()}, open(sys.argv[1] + 'alvos.json', 'w'))
