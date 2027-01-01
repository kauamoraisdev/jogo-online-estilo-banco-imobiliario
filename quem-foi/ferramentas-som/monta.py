"""Junta os WAV de efeitos.py em poucos MP3, mede o que ficou gravado e escreve a tabela dentro do som.js.
python3 monta.py            -> som/efeitos.mp3, som/cenas.mp3, som/trovao.mp3 e a parte entre /*TAB*/ e /*FIM*/ do som.js
Cada arquivo comeca com uma marca (um estalo de uma amostra, que nunca toca): o som.js acha a marca e desconta o atraso que cada navegador poe no MP3."""
import sys, json, glob, re
from sala import *
from instrumentos import FONTES
AQUI = os.path.dirname(os.path.abspath(__file__)); JOGO = os.path.join(AQUI, '..', ''); W = os.path.join(os.path.dirname(FONTES.rstrip('/')), 'wav', '')
# volume percebido de cada som tocando no jogo (LUFS, janela de 0,4 s)
ALVO = dict(clique=-27, abre=-26, fecha=-26, dadosacode=-24, dadosrola=-19, passomadeira=-26, passotapete=-28, passopedra=-26, porta=-22, passagem=-19, carta=-25, cartavira=-23, reparte=-21, lacre=-20, palpite=-19, naotem=-23, mostra=-21, acusa=-16, envelope=-20, certo=-17, errado=-18, vitoria=-15, derrota=-17, suavez=-19, relogio=-27, lapis=-27, trovao=-18, estalo=-35, entra=-22, sai=-23, erro=-23, misterio=-20)
PAC = {  # arquivo: (kbps, canais, nomes)
 'efeitos': (80, 1, 'clique abre fecha suavez erro entra sai carta cartavira naotem lapis relogio dadosacode dadosrola passomadeira passotapete passopedra porta'.split()),
 'cenas': (96, 2, 'palpite mostra reparte lacre passagem acusa envelope certo errado vitoria derrota misterio'.split()),
 'casarao': (48, 2, ['trovao', 'estalo'])}
VAZIO = .07; MARCA = .05; INI = .25   # o som.js procura a marca nos primeiros 0,16 s
def monta():
    T = {}; A = {}
    for p, (k, ch, nomes) in PAC.items():
        L = [np.zeros((2, seg(INI)))]; L[0][:, seg(MARCA)] = .98; t = INI
        for n in nomes:
            fs = sorted(glob.glob(f'{W}{n}.*.wav')); v = [le_todos(a) for a in fs]
            if ch == 1: v = [np.stack([x.mean(0)] * 2) for x in v]
            # todas as variacoes no mesmo volume, o mais alto que cabe sem passar de -1,5 dB de pico
            alvo = min(lu(x) - pico(np.abs(x).max(0) * np.sign(x[0] + 1e-12)) for x in v) - 1.5; alvo = min(alvo + 2, -14); v = [teto(nivel(x, alvo), -1.5) for x in v]; r = []
            for x in v:
                d = x.shape[1] / SR; r.append([round(t - MARCA, 4), round(d + .012, 3)]); L += [x, np.zeros((2, seg(VAZIO)))]; t = sum(q.shape[1] for q in L) / SR
            T[n] = dict(p=p, g=round(float(amp(ALVO[n] - np.mean([lu(x) for x in v]))), 3), r=r)
        x = np.concatenate(L + [np.zeros((2, seg(.1)))], 1); a = f'{JOGO}som/{p}.mp3'; mp3(x if ch == 2 else x[0], a, k, 24000 if k < 60 else 44100, ch); A[p] = os.path.getsize(a); print(p, '%.1f s' % (x.shape[1] / SR), A[p], 'bytes')
    return T, A
def escreve(T):
    a = JOGO + 'som.js'; s = open(a).read(); j = ',\n    '.join(f"{n}: ['{v['p']}', {v['g']}, {json.dumps(v['r'], separators=(',', ':'))}]" for n, v in T.items()); s = re.sub(r'/\*TAB\*/.*?/\*FIM\*/', lambda m: '/*TAB*/{\n    ' + j + '\n  }/*FIM*/', s, flags=re.S); open(a, 'w').write(s)
if __name__ == '__main__':
    T, A = monta(); escreve(T)   # arquivo e tabela sempre juntos
