"""Banco de sons do MARE ZERO: pega as gravacoes (todas CC0), monta em camadas, nivela e empacota.
som(nome, pacote, [recortes], alvo LUFS, ...) registra; empacota() grava dados/som/*.mp3 + tabela.json. Cada arquivo lido fica anotado em USADOS (creditos)."""
import glob, json, os, re, hashlib
from functools import lru_cache
from som_base import *
from som_mesa import MESA
MAT = os.environ.get('MZ_MATERIAL', '/home/user/_material/'); OGA = MAT + 'oga-sfx/'; GUN = MAT + 'sidekick/gun/'; FAN = MAT + 'fpskit/sfx/footsteps/Fantozzi-footsteps/flac/'
DEST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dados/som/')
APELIDO = {'mw': 's-10/100-cc0-metal-and-wood-sfx/**/', 'c1': 's-10/100-cc0-sfx/**/', 'c2': 's-9/100-cc0-sfx-2/**/sfx100v2_', 'br': 's-10/75-cc0*/**/bfh1_', 'cl': 's-10/87-clickety-clips/**/', 'ck': 's-9/10-clicks*/**/click.', 'dl': 's-10/door-lock-sounds/**/', 'mm': 's-10/202-more*/**/', 'lama': 's-10/25-cc0-mud*/**/', 'agua': 's-10/40-cc0*/**/', 'bum': 's-9/25-cc0*/**/', 'of': 's-11/68-workshop*/**/workshop - ', 'eq': 's-11/', 'q': 's-12/', 't': 's-3/toy*/**/toy-double-barrel-shotgun-', 'lp': 's-10/30-cc0-sfx-loops/**/', 'mt': 's-9/27-metal*/**/', 'oga': '', 'dg': 's-9/4-metal*/**/'}
USADOS = {}; SONS = {}; PAC = {}
@lru_cache(None)
def acha(pad):
    if pad.startswith('gun:'): p = GUN + pad[4:]; l = [p]
    elif pad.startswith('fan:'): l = [FAN + pad[4:]]
    else:
        a, r = pad.split(':', 1); l = sorted(p for e in ('', '.ogg', '.wav', '.mp3', '.flac', '.WAV') for p in glob.glob(OGA + APELIDO[a] + r + e, recursive=True) if os.path.isfile(p) and not p.endswith(('.txt', '.md')))
    if not l or not os.path.exists(l[0]): raise IOError('nao achei ' + pad)
    return l[0]
@lru_cache(None)
def _le(p, canal): return le(p, canal=canal)
def F(pad, canal=None):
    p = acha(pad); USADOS[p] = USADOS.get(p, 0) + 1; return _le(p, canal).copy()
def nivel(x, alvo=-20, jan=.05): return x * amp(alvo - lufs(x, jan))
@lru_cache(None)
def _golpes(p, lim): return golpes(_le(p, None), lim)
def ev(pad, i=0, dur=.2, antes=.003, sai=.03, lim=-18):
    """o golpe numero i da gravacao, comecando 'antes' s antes do ataque"""
    x = F(pad); h = _golpes(acha(pad), lim) or [0]; j = max(0, seg(h[min(i, len(h) - 1)]) - seg(.004)); w = envolve(x[j: j + seg(max(.03, dur * .6))], .0015); k = max(0, j + int(np.argmax(w > w.max() * .5)) - seg(antes)); y = x[k: k + seg(dur)]
    return borda(y, min(.0015, antes * .8), min(sai, dur * .5))
def mistura(cam, contato=None, dur=None):
    """cam = [(x, t do ataque, dB, {tom, pa, pb, sai})]: cada camada nivelada em 50 ms e somada. t e onde o ATAQUE da camada cai (3 ms depois do comeco do recorte)"""
    y = np.zeros(seg(dur or .05))
    for c in cam:
        x, t, g = c[:3]; o = c[3] if len(c) > 3 else {}
        if 'tom' in o: x = tom(x, o['tom'])
        if 'pa' in o: x = pa(x, o['pa'], 2)
        if 'pb' in o: x = pb(x, o['pb'], 2)
        if 'dur' in o: x = borda(x[:seg(o['dur'])], 0, o['dur'] * .5)
        y = poe(y, nivel(x), max(0, t - .003), amp(g))
    if dur: y = borda(y[:seg(dur)], .001, min(.04, dur * .3))
    return borda(y, .0008, .008)
def baque(f0, f1, t60, dur=None, tc=.02, drive=1.6, a=.0008):
    """corpo grave: seno que desce de f0 para f1 (tc s) e morre em t60; drive poe harmonicos para aparecer em alto-falante de celular"""
    n = seg(dur or t60 * 1.1); t = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-t / tc); return borda(satura(np.sin(2 * np.pi * np.cumsum(f) / SR) * cai(n, t60, a), drive), 0, .02)
def chiado(a, b, t60, dur=None, ataque=.0005): n = seg(dur or t60 * 1.1); return borda(pf(RNG.standard_normal(n + 400), a, b, 1)[400:] * cai(n, t60, ataque), 0, .01)
def raspa(dur, a, b, sobe=.5, grao=90):
    """metal ou plastico correndo num trilho: ruido em graos que cresce ate o fim"""
    n = seg(dur); g = np.zeros(n); t = 0.
    while t < dur: i = seg(t); g[min(i, n - 1)] = RNG.uniform(.4, 1); t += RNG.exponential(1 / grao)
    g = sg.lfilter([1], [1, -np.exp(-1 / (.004 * SR))], g); return borda(pf(RNG.standard_normal(n), a, b, 1) * (.35 + g) * (np.linspace(0, 1, n) ** sobe + .1), .008, .006)
def rms100(x):
    """maior janela de 100 ms, em dB"""
    m = x * x if x.ndim == 1 else (x ** 2).mean(0); n = seg(.1); c = np.cumsum(np.concatenate([np.zeros(n), m, np.zeros(n)])); return float(10 * np.log10(max((c[n:] - c[:-n]).max() / n, 1e-14)))
def adensa(x, alvo, maxd=8.):
    """densidade do som (tanh), parte do timbre: depende do alvo em LUFS de cada som e NAO do volume na mesa. Mexer na mesa nao muda o carater"""
    q = np.abs(x).max(); y = x / q; falta = min(maxd, alvo - lufs(y) + 1.2)
    if falta < .5: return x
    a, b = 1e-3, 60.
    for _ in range(40): k = (a + b) / 2; a, b = (k, b) if db(k / np.tanh(k)) < falta else (a, k)
    return np.tanh(y * k) / np.tanh(k)
def limpa_antes(x, c):
    """o que vem antes do contato (mao, trilho) fica no maximo a 1/3 da batida: o ouvido prende no contato certo"""
    e = envolve(x, .002); i = seg(c - .004)
    if i < 40: return x
    g = min(1., .33 * e[seg(c - .002): seg(c + .012)].max() / (e[:i].max() + 1e-9)); w = np.ones(len(x)); w[:i] = g; j = seg(c - .001); w[i:j] = np.linspace(g, 1, j - i); return x * w
def som(nome, pac, rec, alvo, contato=0., c='mundo', k=4, e=None, d=30, n=1., v=.03, laco=False, jan=.4, junto=True, teto=-1.5, limpo=False):
    """rec: lista de recortes mono (ou [(e,d)] estereo). alvo = LUFS de projeto: decide a densidade (adensa) e o volume de quem nao esta na mesa; o volume no jogo vem de som_mesa.py. contato: s do ataque no recorte (numero, lista ou 'pico')"""
    out = []
    M = MESA.get(nome); mede = (lambda x: lufs(x if x.ndim == 1 else x.mean(0), jan)) if M is None else rms100
    if limpo: rec = [limpa_antes(x, contato) for x in rec]
    if not laco and c != 'musica' and rec[0].ndim == 1: rec = [adensa(x, alvo) for x in rec]
    if M is not None: alvo = M
    for i, x in enumerate(rec):
        m = x if x.ndim == 1 else x.mean(0); q = contato[i] if isinstance(contato, (list, tuple)) else contato
        if q == 'pico': en = envolve(m, .002); q = float(np.argmax(en > en.max() * .5)) / SR
        elif q == 'ataque': q = float(np.argmax(np.abs(m) > np.abs(m).max() * .25)) / SR
        out.append([x, q, mede(x)])
    ref = np.median([o[2] for o in out]); xs = [o[0] * amp((ref - o[2]) * (1 if junto else .5)) for o in out]; p = max(pico(x if x.ndim == 1 else x[0]) for x in xs); p = max(p, max(pico(x[1]) if x.ndim > 1 else -99 for x in xs)); xs = [x * amp(teto - p) for x in xs]; g = amp(alvo - (ref + teto - p))
    if p + db(g) + teto - p > -1: print('AVISO', nome, 'passa de -1 dBFS a volume 1:', round(db(g) + teto, 1))
    SONS[nome] = dict(p=pac, x=xs, q=[o[1] for o in out], g=g, c=c, k=k, e=e, d=d, n=n, v=v, laco=laco, alvo=alvo); PAC.setdefault(pac, []).append(nome); return xs
TAXA = {}  # pacote -> (taxa Hz, kbps, canais)
def empacota(so=None):
    """grava os pacotes e a tabela. Marca = pulso curto 60 ms depois do comeco; todos os tempos contam a partir dela"""
    tb = {'v': '', 'pacotes': {}, 'sons': {}}; os.makedirs(DEST, exist_ok=True); h = hashlib.sha1(); tot = 0
    pulso = np.zeros(seg(.01)); pulso[seg(.005)] = 1; pulso = pb(pulso[::-1], 9000, 2)[::-1]; pulso = pb(pulso, 9000, 2); km = int(np.argmax(np.abs(pulso))); pulso *= .9 / np.abs(pulso).max() * np.sign(pulso[km])
    for p, nomes in PAC.items():
        taxa, kbps, ch = TAXA.get(p, (32000, 64, 1)); ini = seg(.06); buf = [np.zeros((ch, ini - km)), np.tile(pulso, (ch, 1))]; pos = ini - km + len(pulso); g = np.zeros((ch, seg(.1))); buf.append(g); pos += seg(.1); m = ini
        for n in nomes:
            s = SONS[n]; r = []
            for x, q in zip(s['x'], s['q']):
                y = np.atleast_2d(x); y = np.tile(y, (ch, 1)) if y.shape[0] < ch else y[:ch]; L = y.shape[1]
                if s['laco']: a = seg(.08); y = np.concatenate([y[:, -a:], y, y[:, :a]], 1); buf.append(y); r.append([round((pos + a - m) / SR, 5), round(L / SR, 5), 0]); pos += y.shape[1]
                else: buf.append(y); r.append([round((pos - m) / SR, 5), round(L / SR, 5), round(q, 4)]); pos += L
                b = seg(.045); buf.append(np.zeros((ch, b))); pos += b
            t = {'p': p, 'r': r, 'g': round(float(s['g']), 5), 'c': s['c'], 'k': s['k'], 'd': s['d'], 'n': s['n'], 'v': s['v']}
            if s['e'] is not None: t['e'] = s['e']
            tb['sons'][n] = t
        z = np.concatenate(buf, 1); arq = p + '.mp3'
        if so is None or p in so: mp3(z if ch > 1 else z[0], DEST + arq, kbps, taxa, ch)
        b = open(DEST + arq, 'rb').read(); h.update(b); tot += len(b); tb['pacotes'][p] = {'arq': arq, 'taxa': taxa, 'dur': round(z.shape[1] / SR, 2)}; print(f'{p:10s} {z.shape[1]/SR:6.1f}s {len(b)/1024:6.0f} KB  {len(nomes)} sons')
    j = json.dumps(tb, separators=(',', ':')); h.update(j.encode()); tb['v'] = h.hexdigest()[:8]; open(DEST + 'tabela.json', 'w').write(json.dumps(tb, separators=(',', ':'))); print(f'total {tot/1024:.0f} KB em {len(PAC)} pacotes, {len(SONS)} sons'); return tb
def folha(nomes, arq, **k):
    """espectrogramas do que foi gerado"""
    L = []
    for n in nomes:
        for i, x in enumerate(SONS[n]['x']): L.append((n + (f'.{i+1}' if len(SONS[n]['x']) > 1 else ''), x if x.ndim == 1 else x[0]))
    imagem(L, arq, **k)
