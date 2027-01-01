"""Instrumentos tocados com gravacoes CC0 (Karoryfer, Versilian). Cada nota escolhe a gravacao mais proxima, corrige a afinacao medida e muda de gravacao a cada repeticao.
I = Inst.vibra() ... ; I.nota(midi, vel 0..1, dur s) -> estereo (2, n). FONTES = pasta onde fontes.sh baixou tudo."""
import os, re, glob, pickle
from base import *
FONTES = os.environ.get('FONTES', '/tmp/claude-0/s/402155607738/scratchpad/quemfoi/som/src/')
NOMES = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def midi(n):
    """'D3', 'F#4', 'Bb2' -> numero (do central C4 = 60)"""
    m = re.match(r'([A-Ga-g])([#b]?)(-?\d)$', n); return NOMES[m[1].lower()] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def afina(x, esp, hs=(1, 2, 3, 4), jan=None):
    """frequencia medida perto da esperada (Hz), pelo pico dos parciais 1 a 4"""
    m = x.mean(0) if x.ndim > 1 else x; i = np.argmax(envolve(m, .01)); y = m[i + seg(.08): i + seg(1.3)]
    if len(y) < seg(.3): y = m[i:i + seg(.6)]
    if jan: y = m[seg(jan[0]):seg(jan[1])]
    N = 1 << 19; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), N)); f = np.arange(len(S)) * SR / N; r = []
    for h in hs:
        a, b = np.searchsorted(f, [esp * h * 2 ** (-.6 / 12), esp * h * 2 ** (.6 / 12)])
        if b < len(S): k = a + np.argmax(S[a:b]); r.append((S[k], f[k] / h))
    p = max(q[0] for q in r); r = [q for q in r if q[0] > p * .2]; return float(np.average([q[1] for q in r], weights=[q[0] for q in r]))
class Inst:
    def __init__(s, nome, itens, ganho=1., solta=.12, nivela=.75, **af):
        """itens = [(midi, camada, arquivo)]"""
        s.nome, s.g, s.solta, s.cont, s.mem = nome, ganho, solta, {}, {}; s.n = {}
        for m, c, a in itens: s.n.setdefault(m, {}).setdefault(c, []).append(a)
        for m in s.n: s.n[m] = [sorted(s.n[m][c]) for c in sorted(s.n[m])]
        s.af = {}; cache = os.path.join(FONTES, 'afina-' + nome + '.pkl')
        if os.path.exists(cache): s.af, s.lv = pickle.load(open(cache, 'rb'))
        else:
            s.lv = {}; nc = max(len(v) for v in s.n.values()); L = [{} for _ in range(nc)]
            for m in s.n:
                for i, c in enumerate(s.n[m]):
                    for a in c: x = s._le(a); s.af[a] = 12 * np.log2(afina(x, hz(m), **af) / hz(m)); L[i][a] = lufs(x.mean(0)[:seg(.7)])
            for q in L:   # volume de cada gravacao puxado para o da camada, para a linha nao ter nota saltando
                for a in q: s.lv[a] = float(amp((np.median(list(q.values())) - q[a]) * nivela))
            pickle.dump((s.af, s.lv), open(cache, 'wb'))
    def _le(s, a):
        if a not in s.mem:
            x = le_todos(a); x = np.vstack([x, x]) if len(x) < 2 else x[:2]; i = inicio(x.mean(0), -34, .002); s.mem[a] = x[:, i:i + seg(9)]
        return s.mem[a]
    def nota(s, m, vel=.6, dur=1., solta=None, tom_=0., camada=None):
        k = min(s.n, key=lambda q: abs(q - m) + (.1 if q > m else 0)); L = s.n[k]; c = camada if camada is not None else min(len(L) - 1, int(vel * len(L))); G = L[c]
        q = s.cont.get((k, c), -1) + 1; s.cont[(k, c)] = q; a = G[q % len(G)]; x = s._le(a); t = 2 ** ((m - k - s.af[a] + tom_) / 12)
        n = min(x.shape[1], int((dur + 1.) * SR * t) + 4); y = np.stack([tom(v, t) for v in x[:, :n]]); solta = s.solta if solta is None else solta
        fim = seg(dur); tt = np.arange(y.shape[1]); e = np.where(tt < fim, 1., np.exp(-(tt - fim) / (solta * SR / 3))); corte = min(y.shape[1], fim + seg(solta * 2.6)); y = y[:, :corte] * e[:corte]
        z = min(seg(.01), corte); y[:, -z:] *= np.linspace(1, 0, z); return y * s.g * s.lv[a] * (.25 + .75 * vel) ** 1.2
    @staticmethod
    def vibra(tipo='Soft'):
        d = FONTES + f'VCSL/Idiophones/Struck Idiophones/Vibraphone/{tipo} Mallets/'; r = []
        for a in glob.glob(glob.escape(d) + '*.wav'): m = re.search(r'_([A-G]#?\d)_v(\d)', a); r.append((midi(m[1]) + 12, int(m[2]), a))
        return Inst('vibra' + tipo, r, solta=.5)
    @staticmethod
    def arco():
        d = FONTES + 'VCSL/Idiophones/Struck Idiophones/Vibraphone/Bowed/'; return Inst('vibraArco', [(midi(re.search(r'_([A-G]#?\d)_', a)[1]) + 12, 1, a) for a in glob.glob(d + '*.wav')], solta=.8)
    @staticmethod
    def baixo():
        r = []
        for a in glob.glob(FONTES + 'karoryfer.meatbass/Samples/pizz/*_vl*.wav'): m = re.search(r'/([a-g]b?)(\d)_vl(\d)', a); r.append((midi(m[1][0].upper() + m[1][1:] + m[2]), int(m[3]), a))
        return Inst('baixo', r, solta=.1, nivela=.9, hs=(2, 3, 4, 5), jan=(.05, .6))
    @staticmethod
    def piano():
        r = []
        for a in glob.glob(FONTES + 'VSCO-2-CE/Keys/Upright Piano/Player_dyn*.wav'): m = re.search(r'dyn(\d)_rr\d_(\d+)', a); r.append((21 + 2 * int(m[2]), int(m[1]), a))
        return Inst('piano', r, solta=.18)
    @staticmethod
    def sus(nome, pasta, rx, oit=12, solta=.15):
        r = []
        for a in glob.glob(glob.escape(FONTES + 'VSCO-2-CE/' + pasta) + '/*.wav'):
            m = re.search(rx, a)
            if m: r.append((midi(m[1]) + oit, int(m[2]), a))
        return Inst(nome, r, solta=solta)
    clarinete = staticmethod(lambda: Inst.sus('clarinete', 'Woodwinds/Clarinet/susLong', r'_([A-G]#?\d)_v(\d)'))
    trompete = staticmethod(lambda: Inst.sus('trompete', 'Brass/Trumpet/harmonM-sus', r'_([A-G]#?\d)_v(\d)'))
    cello = staticmethod(lambda: Inst.sus('celloTrem', 'Strings/Cello Section/trem', r'_([A-G]#?\d)_v(\d)', solta=.3))
    viola = staticmethod(lambda: Inst.sus('violaTrem', 'Strings/Viola Section/trem', r'_([A-G]#?\d)_v(\d)', solta=.3))
if __name__ == '__main__':
    for f in (Inst.vibra, Inst.baixo, Inst.piano, Inst.clarinete, Inst.trompete, Inst.cello, Inst.viola, Inst.arco):
        I = f(); print(I.nome, sorted(I.n), 'camadas', max(len(v) for v in I.n.values())); v = np.array(list(I.af.values())); print('   desafino medido (semitons) mediana %.2f  min %.2f max %.2f' % (np.median(v), v.min(), v.max()))
