"""Folha com onda e espectrograma de varios arquivos: python3 ver.py saida.png [-d segundos] arquivo..."""
import sys, os
from base import *
a = sys.argv[2:]; d = None
if a[0] == '-d': d = float(a[1]); a = a[2:]
L = []
for f in a:
    try: L.append((os.path.basename(f)[:34], le(f)[:SR * 30]))
    except Exception as e: print('ruim', f, str(e)[:80])
imagem(L, sys.argv[1], dur=d)
