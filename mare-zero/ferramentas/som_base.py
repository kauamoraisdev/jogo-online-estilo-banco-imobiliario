"""Base das ferramentas de som do MARE ZERO (mz-som): ler, filtrar, medir, desenhar e gravar. Tudo em mono float, 48 kHz por dentro.
Precisa de numpy, scipy, PIL e ffmpeg com libmp3lame."""
import os
for _v in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS"): os.environ.setdefault(_v, "1")  # sem isto o numpy briga por nucleo e fica 10x mais lento
import subprocess, numpy as np
from scipy import signal as sg
from scipy.ndimage import maximum_filter1d
SR = 48000
RNG = np.random.default_rng(8310)
db = lambda x: 20 * np.log10(np.maximum(np.abs(x), 1e-9))
amp = lambda d: 10 ** (d / 20)

def le(p, sr=SR, canal=None):
    """arquivo -> mono float32. canal=0/1 pega um lado so (evita filtro pente de microfones afastados)"""
    f = ['-ac', '1'] if canal is None else ['-af', f'pan=mono|c0=c{canal}']
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *f, '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    if r.returncode: raise IOError(p + ' ' + r.stderr.decode()[:300])
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)

def le_todos(p, sr=SR):
    n = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.split()[0].strip(','))
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64).reshape(-1, n).T

# ---- filtros ----
def pb(x, f, o=2): return sg.sosfilt(sg.butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'), x)      # passa-baixa
def pa(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'high', fs=SR, output='sos'), x)                     # passa-alta
def pf(x, a, b, o=2): return sg.sosfilt(sg.butter(o, [a, min(b, SR * .49)], 'band', fs=SR, output='sos'), x)  # passa-faixa
def sino(x, f, g, q=1.):
    """realce em sino (g em dB)"""
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]; return sg.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def prat(x, f, g, alto=True):
    """prateleira (shelf) aguda ou grave"""
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; c = np.cos(w); s = np.sin(w) / 2 * np.sqrt(2); r = 2 * np.sqrt(A) * s; k = 1 if alto else -1
    b = [A * ((A + 1) + k * (A - 1) * c + r), -2 * k * A * ((A - 1) + k * (A + 1) * c), A * ((A + 1) + k * (A - 1) * c - r)]
    a = [(A + 1) - k * (A - 1) * c + r, 2 * k * ((A - 1) - k * (A + 1) * c), (A + 1) - k * (A - 1) * c - r]; return sg.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

# ---- forma ----
def seg(t): return int(round(t * SR))
def silencio(t): return np.zeros(seg(t))
def corta(x, a, b=None): return x[seg(a): None if b is None else seg(b)].copy()
def poe(base, x, t=0., g=1.):
    """soma x em base no instante t (cresce se precisar)"""
    i = seg(t); n = i + len(x)
    if n > len(base): base = np.concatenate([base, np.zeros(n - len(base))])
    base = base.copy(); base[i:n] += x * g; return base
def borda(x, a=.001, b=.01):
    x = x.copy(); n = min(seg(a), len(x)); m = min(seg(b), len(x))
    if n: x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / n)
    if m: x[-m:] *= .5 + .5 * np.cos(np.pi * (np.arange(m) + 1) / m)
    return x
def cai(n, t60, a=0.):
    """envelope que cai 60 dB em t60 s, com ataque a"""
    t = np.arange(n) / SR; e = 10 ** (-3 * t / t60); return e * np.minimum(1, t / a) if a else e
def ruido(t): return RNG.standard_normal(seg(t))
def tom(x, k):
    """muda a afinacao (k > 1 = mais agudo e mais curto)"""
    if abs(k - 1) < 1e-3: return x.copy()
    n = int(len(x) / k); return sg.resample_poly(x, 1000, int(round(1000 * k)))[:n]
def satura(x, g=1.): return np.tanh(x * g) / np.tanh(g)
def conv(x, ir): return sg.fftconvolve(x, ir)
def inicio(x, lim=-26, antes=.0015):
    """primeiro instante (amostra) em que passa de lim dB abaixo do pico"""
    p = np.max(np.abs(x)); i = np.argmax(np.abs(x) > p * amp(lim)); return max(0, i - seg(antes))
def apara(x, ini=-26, fim=-52, antes=.0015, maxd=None):
    """tira o silencio do comeco e do fim (fim medido no envelope de 10 ms)"""
    x = x[inicio(x, ini, antes):]; e = envolve(x, .01); p = e.max(); k = np.nonzero(e > p * amp(fim))[0]; x = x[: k[-1] + 1 if len(k) else len(x)]
    if maxd and len(x) > seg(maxd): x = x[:seg(maxd)]
    return x
def envolve(x, jan=.005): n = max(1, seg(jan)); return np.sqrt(np.maximum(0, np.convolve(x * x, np.ones(n) / n, 'same')))
def golpes(x, lim=-18, sep=.08, jan=.004):
    """instantes (s) dos ataques: subidas do envelope"""
    e = envolve(x, jan); p = e.max() * amp(lim); r = []; i = 0; alto = False; ult = -1e9
    d = e[seg(.003):] / (e[:-seg(.003)] + e.max() * 1e-3)
    for i in range(len(d)):
        if e[i + seg(.003)] > p and d[i] > 2.2 and i - ult > seg(sep): r.append(i / SR); ult = i
        elif e[i] > p and i - ult < seg(sep): ult = max(ult, i - seg(sep) + seg(.02))
    return r

# ---- medidas ----
def _k(x):
    s = sg.sosfilt([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]], x); return s
def lufs(x, jan=.4):
    """volume percebido (BS.1770): maximo da janela jan (s). Som mais curto que a janela: energia toda dentro dela"""
    y = _k(np.concatenate([x, np.zeros(seg(jan))])) ** 2; n = seg(jan); c = np.concatenate([[0], np.cumsum(y)]); m = (c[n:] - c[:-n]).max() / n; return -.691 + 10 * np.log10(max(m, 1e-12))
def lufs_int(x):
    y = _k(x) ** 2; n = seg(.4); h = seg(.1); m = np.array([y[i:i + n].mean() for i in range(0, max(1, len(y) - n), h)]); l = -.691 + 10 * np.log10(np.maximum(m, 1e-12)); g = m[l > -70]
    if not len(g): return -99.
    r = -.691 + 10 * np.log10(g.mean()) - 10; g = m[l > r]; return -.691 + 10 * np.log10(g.mean())
def pico(x): return float(db(np.max(np.abs(sg.resample_poly(x, 4, 1))) if len(x) < SR * 20 else np.max(np.abs(x))))
def para(x, alvo, jan=.4, teto=-1.):
    """leva ao volume alvo (LUFS na janela), sem passar do teto de pico"""
    x = x * amp(alvo - lufs(x, jan)); p = pico(x); return x * amp(teto - p) if p > teto else x

# ---- ver ----
def imagem(lista, arq, larg=1500, alt=150, fmax=16000, dur=None, piso=-90):
    """lista = [(nome, x)]: onda em cima, espectrograma embaixo, mesma escala de tempo em todos se dur for dado"""
    from PIL import Image, ImageDraw
    col = 1 if len(lista) <= 6 else 2 if len(lista) <= 16 else 3; lw = larg // col; lin = -(-len(lista) // col); H = alt + 16
    im = Image.new('RGB', (larg, lin * H), '#101418'); d = ImageDraw.Draw(im)
    for q, (nome, x) in enumerate(lista):
        X, Y = (q // lin) * lw, (q % lin) * H; D = dur or len(x) / SR; w = lw - 8; ho = alt // 3; hs = alt - ho; n = max(1, int(D * SR / w)); p = max(np.max(np.abs(x)), 1e-6)
        for i in range(w):
            s = x[int(i * D * SR / w): int(i * D * SR / w) + n]
            if len(s): d.line([X + i, Y + 14 + ho / 2 - s.max() / p * ho / 2, X + i, Y + 14 + ho / 2 - s.min() / p * ho / 2], fill='#7fc8ff')
        N = 1024; passo = max(16, int(D * SR / w)); y = np.concatenate([x, np.zeros(max(0, int(D * SR) - len(x)) + N)]); k = min(w, max(1, (len(y) - N) // passo))
        fr = np.lib.stride_tricks.sliding_window_view(y, N)[::passo][:k] * np.hanning(N); S = db(np.fft.rfft(fr, axis=1) / N * 4)
        f = np.geomspace(60, fmax, hs) / SR * N; S = S[:, np.minimum(f.astype(int), N // 2)].T[::-1]; S = np.clip((S - piso) / -piso, 0, 1)
        rgb = np.stack([np.clip(S * 2.2 - .5, 0, 1), np.clip(S * 1.6 - .45, 0, 1) ** 1.2, np.clip(.12 + S * 1.3 - np.clip(S - .6, 0, 1) * 2.4, 0, 1)], -1)
        im.paste(Image.fromarray((rgb * 255).astype(np.uint8)), (X, Y + 14 + ho))
        d.text((X + 2, Y + 1), f'{nome}  {len(x)/SR:.2f}s  pico {db(p):.1f}  LUFS {lufs(x):.1f}', fill='#ffe9a8')
    im.save(arq)

# ---- gravar ----
def mp3(x, arq, kbps=96, sr=44100, canais=1):
    """x mono (n,) ou estereo (2, n)"""
    y = np.atleast_2d(x).T.astype(np.float32); os.makedirs(os.path.dirname(arq), exist_ok=True)
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(y.shape[1]), '-i', '-', '-af', f'aresample={sr}:resampler=soxr:precision=28', '-ac', str(canais), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', arq], input=y.tobytes(), capture_output=True)
    if r.returncode: raise IOError(r.stderr.decode()[:400])
def wav(x, arq):
    y = np.clip(np.atleast_2d(x).T, -1, 1); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(y.shape[1]), '-i', '-', '-c:a', 'pcm_s16le', arq], input=y.astype(np.float32).tobytes(), check=True)
