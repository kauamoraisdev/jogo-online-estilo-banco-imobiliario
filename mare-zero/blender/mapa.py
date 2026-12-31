"""Terminal Bruma: monta e exporta dados/mapa.   python3 blender/mapa.py [monta] [exporta]
monta  : geometria (mapa_layout + mapa_vestir) -> colisao.glb, mapa.json e $MAPA_TMP/cena.pkl (entrada de mapa_assa.py)
exporta: cena.pkl + luz assada ($MAPA_TMP/vl_*.npy) -> visual.glb.  Sem luz assada grava luz neutra.
Ordem completa: mapa_tex.py, mapa_props.py, mapa.py monta, mapa_assa.py, mapa.py exporta.
FAMILIAS (um desenho por regiao): chao/parede (lightmap UV2) | metal/props (luz por vertice) | dec (decalques sobre lightmap) | grade | vidro | luz | fundo | agua"""
import sys, os, json, math, subprocess, pickle
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
import numpy as np
import mapa_base as B, mapa_layout as L
from mapa_base import empacota, uv2_de, glb, solda, norm
R = os.path.join(AQ, '..'); SAI = os.environ.get('MAPA_SAI', os.path.join(R, 'dados', 'mapa')); TMP = os.environ.get('MAPA_TMP', '/tmp/claude-0/s/402155607738/scratchpad/mz-mapa/tmp'); os.makedirs(TMP, exist_ok=True); os.makedirs(SAI, exist_ok=True)
ESC_UV = 64.0 # uv de ladrilho em metros / 64 no arquivo
# material: (familia, camada da textura, metalico 0..1, multiplicador de rugosidade 0..2, albedo medio para a rebatida)
FAM = {'piso': ('chao', 0, 0, 1, .20), 'piso_of': ('chao', 1, 0, 1, .15), 'xadrez': ('chao', 2, .55, 1, .16),
       'concreto': ('parede', 0, 0, 1, .24), 'reboco': ('parede', 1, 0, 1, .62), 'telha': ('parede', 2, .25, 1, .55), 'cont': ('parede', 3, 0, 1, .55), 'chapa': ('parede', 4, 0, 1, .55), 'madeira': ('parede', 5, 0, 1, .22), 'persiana': ('parede', 6, .25, 1, .5), 'areia': ('parede', 7, 0, 1, .3), 'translucida': ('parede', 2, 0, 1, .6),
       'aco': ('metal', 4, 0, 1, .55), 'galv': ('metal', 4, .8, .85, .5), 'cabo': ('metal', 0, 0, .8, .6), 'lona': ('metal', 8, 0, 1, .7), 'madeirav': ('metal', 5, 0, 1, .22), 'concretov': ('metal', 0, 0, 1, .24),
       'grade': ('grade', 0, 1, 1, .4), 'vidro': ('vidro', 0, 0, 1, .1), 'props': ('props', 0, 0, 1, .3), 'luz': ('luz', 0, 0, 1, .8), 'fundo': ('fundo', 0, 0, 1, .7), 'agua': ('agua', 0, 0, 1, .1)}
def poe_props(s):
    z = np.load(TMP + '/props.npz'); C = {}
    for nome, r, t, cor, reg in s.props:
        if nome not in C: p, n, uv = (z[nome + '|' + k] for k in ('p', 'n', 'uv')); C[nome] = (p, n, np.where(uv < 0, [.95, .80], uv))
        p, n, uv = C[nome]; P = p @ r.T + t; N = n @ r.T; N /= np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9); T = np.ones((len(P), 4)); T[:, :3] = cor; T[:, 3] = 0; s.baldes.setdefault(('props', reg), B.Balde()).poe(P, N, uv, T, np.arange(len(P)).reshape(-1, 3))
def poe_decalques(s, tam):
    """cada decalque vira pedacos recortados pelas faces da ilha em que encosta (nunca sobra no ar)"""
    A = json.load(open(TMP + '/decalques.json')); fora = []; I = [i for i in s.ilhas.values()]; Nn = np.array([i.n for i in I]); D0 = np.array([i.n @ i.o for i in I])
    def corta(pol, a, b, n): # semiplano (x-a).n >= 0
        r = []
        for i in range(len(pol)):
            p, q = pol[i], pol[(i + 1) % len(pol)]; dp, dq = (p - a) @ n, (q - a) @ n
            if dp >= 0: r.append(p)
            if (dp > 0) != (dq > 0) and abs(dp - dq) > 1e-12: r.append(p + (q - p) * dp / (dp - dq))
        return r
    for k, (nome, p, n, up, l, h, g, cor, a) in enumerate(s.decs):
        u = norm(np.cross(up, n)); v = np.cross(n, u); c, q = math.cos(g), math.sin(g); u, v = u * c + v * q, v * c - u * q; cand = np.where((Nn @ n > .97) & (np.abs(Nn @ p - D0) < .05))[0]; X, Y, W, H = A[nome]; achou = 0
        for i in cand:
            J = I[i]; pc = J.proj(p); raio = math.hypot(l, h) / 2
            if (pc < J.a - raio).any() or (pc > J.b + raio).any(): continue
            for b, i0, m in J.ref:
                P = b.p[0][i0:i0 + m]; e = P - p; F = np.stack([e @ u, e @ v], -1)
                if F[:, 0].min() > l / 2 or F[:, 0].max() < -l / 2 or F[:, 1].min() > h / 2 or F[:, 1].max() < -h / 2: continue
                ar = sum(F[t][0] * F[(t + 1) % m][1] - F[(t + 1) % m][0] * F[t][1] for t in range(m)); F = F if ar > 0 else F[::-1]; pol = [np.array(t) for t in ((-l / 2, -h / 2), (l / 2, -h / 2), (l / 2, h / 2), (-l / 2, h / 2))]
                for t in range(m):
                    d = F[(t + 1) % m] - F[t]; pol = corta(pol, F[t], None, np.array([-d[1], d[0]]) / max(1e-9, np.linalg.norm(d)))
                    if len(pol) < 3: break
                if len(pol) < 3: continue
                Q = np.array(pol); W3 = p + Q[:, :1] * u + Q[:, 1:] * v; W3 = W3 + n * (J.n @ J.o - W3 @ J.n)[:, None] * 1.0 + n * .0015 * (1 + k % 3); U = np.stack([X + (Q[:, 0] / l + .5) * W, Y + (.5 - Q[:, 1] / h) * H], -1); T = np.empty((len(Q), 4)); T[:, :3] = cor; T[:, 3] = a
                reg = s.regiao(p[0] + n[0] * .3, p[2] + n[2] * .3); s.baldes.setdefault(('dec', reg, J.mapa), B.Balde()).poe(W3, np.tile(n, (len(Q), 1)), U, T, [(0, t, t + 1) for t in range(1, len(Q) - 1)], uv2_de(J, W3, tam)); achou += 1
        if not achou: fora.append((nome, np.round(p, 2).tolist(), n.round(1).tolist()))
    print('decalques', len(s.decs), 'sem superficie:', len(fora), fora[:14])
TAM_LM = 2048
def monta():
    import mapa_vestir as V
    s = L.monta(); V.tudo(s); poe_props(s); empacota(s.ilhas.values(), TAM_LM, 2, escala=1.12)
    for b in s.baldes.values(): b.junta()
    for I in s.ilhas.values():
        for b, i0, k in I.ref: b.uv2[0][i0:i0 + k] = uv2_de(I, b.p[0][i0:i0 + k], TAM_LM); b.l.append((i0, k, I.mapa))
    IL = [[], []] # retangulo de cada ilha no lightmap e a conta texel -> mundo (mapa_assa usa)
    for I in s.ilhas.values():
        if I.b[0] <= I.a[0]: continue
        x, y, g = I.px; w, h = (I.b - I.a) * I.dens; o = I.o + I.u * I.a[0] + I.v * I.a[1]; du, dv = I.u / I.dens, I.v / I.dens; w, h, du, dv = (h, w, dv, du) if g else (w, h, du, dv); m = 2; IL[I.mapa].append((x - m, y - m, math.ceil(w) + 2 * m, math.ceil(h) + 2 * m, o - (du + dv) * m, du, dv, I.n))
    pickle.dump(IL, open(TMP + '/ilhas.pkl', 'wb')); poe_decalques(s, TAM_LM); S = []
    for ch, b in sorted(s.baldes.items(), key=lambda q: tuple(map(str, q[0]))):
        mat, reg = ch[:2]; b.junta(); p, n, uv, uv2, t, f = (getattr(b, a)[0] for a in ('p', 'n', 'uv', 'uv2', 't', 'f')); mp = np.zeros(len(p), int)
        for i0, k, m in b.l: mp[i0:i0 + k] = m
        if mat == 'dec': mp[:] = ch[2]
        S.append(dict(mat=mat, reg=reg, p=p.astype('f4'), n=n.astype('f4'), uv=uv.astype('f4'), uv2=uv2.astype('f4'), t=t.astype('f4'), f=f.astype('i4'), mapa=mp))
    pickle.dump(S, open(TMP + '/cena.pkl', 'wb')); print('triangulos', sum(len(q['f']) for q in S)); return s
g8 = lambda a: (np.round(np.clip(a, 0, 1) * 255)).astype('uint8')
def exporta():
    S = pickle.load(open(TMP + '/cena.pkl', 'rb')); G = {}
    for i, q in enumerate(S):
        fam, cam, met, rug, _ = FAM[q['mat']] if q['mat'] != 'dec' else ('dec', 0, 0, 1, 0); n = len(q['p']); arq = f'{TMP}/vl_{i}.npy'; luz = np.load(arq) if os.path.exists(arq) and len(np.load(arq, mmap_mode='r')) == n else np.tile([.55, .6, .65, .7], (n, 1))
        d = np.tile([cam / 255, met, rug / 2, 1.0 if q['mat'] == 'translucida' else 0], (n, 1)); nomes = {0: q['reg']}; reg = q['reg']
        for m in np.unique(q['mapa'][q['f'][:, 0]]):
            f = q['f'][q['mapa'][q['f'][:, 0]] == m]; G.setdefault((fam, reg, int(m)), []).append((q, f, d, luz))
    ms = []; tot = 0
    for (fam, reg, m), l in sorted(G.items()):
        P, NN, U, U2, T, D, LZ, F = [], [], [], [], [], [], [], []; k = 0
        for q, f, d, luz in l:
            us = np.unique(f); mp = np.zeros(len(q['p']), int); mp[us] = np.arange(len(us)); P.append(q['p'][us]); NN.append(q['n'][us]); U.append(q['uv'][us]); U2.append(q['uv2'][us]); T.append(q['t'][us]); D.append(d[us]); LZ.append(luz[us]); F.append(mp[f] + k); k += len(us)
        P, NN, U, U2, T, D, LZ, F = map(np.concatenate, (P, NN, U, U2, T, D, LZ, F)); e = 300.0 if np.abs(P).max() > 60 else 60.0
        at = {'POSITION': (np.round(P / e * 32767).clip(-32767, 32767).astype('int16'), True)}
        if fam != 'agua': at['NORMAL'] = (np.round(NN * 127).astype('int8'), True)
        if fam in ('chao', 'parede', 'metal', 'grade'): at['TEXCOORD_0'] = (np.round(U / ESC_UV * 32767).clip(-32767, 32767).astype('int16'), True)
        if fam in ('props', 'dec'): at['TEXCOORD_0'] = (np.round(U.clip(0, 1) * 65535).astype('uint16'), True)
        if fam in ('chao', 'parede', 'dec'): at['TEXCOORD_1'] = (np.round(U2.clip(0, 1) * 65535).astype('uint16'), True)
        at['COLOR_0'] = (g8(T), True)
        if fam in ('metal', 'props', 'grade', 'vidro'): at['COLOR_1'] = (g8(LZ), True)
        if fam in ('chao', 'parede', 'metal'): at['_DADOS'] = (g8(D), True)
        at, F = solda(at, F); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; tot += len(F); ms.append(dict(nome=f'{fam}-{reg}-{m}', material=fam, esc=e, attrs=at, idx=F))
    glb(TMP + '/visual.glb', ms); subprocess.run(['node', AQ + '/mapa_glb.mjs', TMP + '/visual.glb', SAI + '/visual.glb'], check=True)
def colisao(s):
    # confere: toda peca e um solido fechado (cada aresta usada 1 vez em cada sentido) com as faces para fora (a grossura conta quando a bala atravessa)
    ms = []; n = vir = 0; ruins = []
    for mat, l in s.col.items():
        for i, (v, f) in enumerate(l):
            q = v[f]; vol = np.einsum('ij,ij->i', q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() / 6; ar = {}
            for a_, b_, c_ in f.tolist():
                for e in ((a_, b_), (b_, c_), (c_, a_)): ar[e] = ar.get(e, 0) + 1
            if any(k != 1 or (b_, a_) not in ar for (a_, b_), k in ar.items()): ruins.append((mat, np.round(v.mean(0), 1).tolist()))
            if vol < 0: l[i] = (v, f[:, ::-1]); vir += 1
            n += 1
    print('colisao:', n, 'solidos, viradas', vir, 'abertas', len(ruins), ruins[:6]); assert not ruins
    for mat, l in s.col.items():
        P, F, k = [], [], 0
        for v, f in l: P.append(v); F.append(f + k); k += len(v)
        P = np.concatenate(P); F = np.concatenate(F); ms.append(dict(nome=mat + '_mapa', material=mat, esc=60., attrs={'POSITION': (np.round(P / 60 * 32767).astype('int16'), True)}, idx=F))
    glb(TMP + '/colisao.glb', ms); subprocess.run(['node', AQ + '/mapa_glb.mjs', TMP + '/colisao.glb', SAI + '/colisao.glb'], check=True)
def dados(s):
    lado = -math.pi / 2; T = L.TREINO; r = lambda l: [round(float(v), 3) for v in l]
    D = dict(nome='Terminal Bruma', spawns=[[[x, 0, z, lado] for x, z in L.SPAWN0], [[x, 0, z, -lado] for x, z in L.SPAWN1]], sol=r(L.SOL), menu=[-9.5, 1.55, -8.6, -.86, .06],
             objetivos=dict(A=dict(p=list(L.OBJ_A), r=2.6), B=dict(p=list(L.OBJ_B), r=2.6)),
             zonas=[dict(nome='galeria', min=[-14, 0, -4.5], max=[20, 3.6, 1]), dict(nome='oficina', min=[-10, 0, 1], max=[20, 9.2, 20]), dict(nome='treino', min=list(T['min']), max=list(T['max'])), dict(nome='patio', min=[-33, 0, -24], max=[33, 30, 24])],
             reverb=[dict(min=[-14, 0, -4.5], max=[20, 3.6, 1], tipo='corredor'), dict(min=[-2.1, 0, 15.6], max=[8.7, 3, 20], tipo='sala'), dict(min=[-10, 0, 1], max=[20, 9.2, 20], tipo='galpao'), dict(min=list(T['min']), max=list(T['max']), tipo='corredor'), dict(min=[-33, 0, -24], max=[33, 30, 24], tipo='rua')],
             sons=[dict(p=[0, 0, -30], tipo='mar'), dict(p=[-25, 0, -30], tipo='mar'), dict(p=[25, 0, -30], tipo='mar'), dict(p=[4.3, 12, -15], tipo='cabo'), dict(p=[4.3, 20, -34], tipo='guindaste'), dict(p=[3.2, 1.6, -1.75], tipo='zumbido'), dict(p=[5, 1.4, 9.5], tipo='zumbido'), dict(p=[14, 6.2, 14], tipo='ventilacao'), dict(p=[-6, .1, -3.8], tipo='goteira'), dict(p=[16, .1, 2.4], tipo='goteira'), dict(p=[-12, .1, 21], tipo='goteira'), dict(p=[17, 2.4, -20.3], tipo='metal'), dict(p=[-20, 5, -10], tipo='vento')],
             camerasRevisao=[dict(nome='Mãos sobre a Prisma', p=[-7.4, 1.66, -7.2], yaw=-1.0, pitch=-.12), dict(nome='Botas sobre uma rampa', p=[-5.0, .9, 10.4], yaw=2.45, pitch=.02), dict(nome='Entrada da oficina', p=[-15.6, 1.66, 7.2], yaw=-1.62, pitch=0), dict(nome='Corredor de grades', p=[-13.0, 1.66, -1.0], yaw=-1.6, pitch=-.03), dict(nome='Curva com fumaça', p=[-18.0, 1.66, -20.9], yaw=-1.68, pitch=0), dict(nome='Pátio molhado', p=[14.6, 1.66, -7.6], yaw=.95, pitch=-.1)],
             treino=dict(min=list(T['min']), max=list(T['max']), jogador=r(T['jogador']), alvos=[dict(p=list(a[:3]), dist=a[3], yaw=round(math.pi / 2, 4)) for a in T['alvos']]), limites=dict(min=[-33, -1, -24], max=[33, 12, 24]))
    json.dump(D, open(SAI + '/mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__':
    a = sys.argv[1:] or ['monta', 'exporta']
    if 'monta' in a: s = monta(); colisao(s); dados(s)
    if 'exporta' in a: exporta()
