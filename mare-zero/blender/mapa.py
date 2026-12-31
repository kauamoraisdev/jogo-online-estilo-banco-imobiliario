"""Terminal Bruma: monta e exporta dados/mapa.   python3 blender/mapa.py geo [--rapido]   (etapas pesadas em mapa_assa.py e mapa_tex.py)
geo: geometria + colisao + mapa.json. Se existir $MAPA_TMP/luz_*.npy (assado) grava a luz junto; sem ele, luz neutra."""
import sys, os, json, math, subprocess
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
import numpy as np
import mapa_base as B, mapa_layout as L
from mapa_base import empacota, uv2_de, glb, solda
R = os.path.join(AQ, '..'); SAI = os.environ.get('MAPA_SAI', os.path.join(R, 'dados', 'mapa')); TMP = os.environ.get('MAPA_TMP', '/tmp/claude-0/s/402155607738/scratchpad/mz-mapa/tmp'); os.makedirs(TMP, exist_ok=True); os.makedirs(SAI, exist_ok=True)
ESC_UV = 64.0 # uv de ladrilho em metros / 64 no arquivo
CAIXAS = {'barreira': [(-1, 0, -.27, 1, .82, .27)], 'caixote': [(-.65, 0, -.55, .65, 1.1, .55)], 'gerador_g': [(-1.1, 0, -.55, 1.1, 1.35, .55)], 'boia': [(-.9, 0, -.9, .9, 1.2, .9), (-.35, 1.2, -.35, .35, 2.2, .35)], 'carretel': [(-.75, 0, -.5, .75, 1.5, .5)], 'armario': [(-1.2, 0, -.42, 1.2, 1.95, .42)], 'tambores': [(-.65, 0, -.3, -.05, .9, .3), (.05, 0, -.3, .65, .9, .3)], 'bancada': [(-1.2, 0, -.4, 1.2, .92, .4)], 'estante': [(-1, 0, -.3, 1, 2, .3)], 'cacamba': [(-1.6, 0, -.8, 1.6, 1.35, .8)]}
COR = {'barreira': (.6, .6, .58), 'caixote': (.5, .38, .26), 'gerador_g': (.7, .5, .1), 'boia': (.6, .15, .08), 'carretel': (.5, .38, .26), 'armario': (.5, .55, .56), 'tambores': (.15, .3, .5), 'bancada': (.4, .3, .22), 'estante': (.35, .4, .4), 'cacamba': (.12, .3, .34)}
def props_simples(s):
    for nome, r, t, cor, reg in s.props:
        s.M.append((r, t))
        with s.reg(reg):
            for c in CAIXAS[nome]: s.caixa('props', *c, tinta=COR[nome], bis=.03)
        s.M.pop()
def exporta(s, nome='visual.glb'):
    for b in s.baldes.values(): b.junta()
    for I in s.ilhas.values():
        for b, i0, k in I.ref: b.uv2[0][i0:i0 + k] = uv2_de(I, b.p[0][i0:i0 + k], 2048); b.l.append((i0, k, I.mapa))
    ms = []; tot = 0
    for (mat, reg), b in sorted(s.baldes.items()):
        p, n, uv, uv2, t, f = (getattr(b, a)[0] for a in ('p', 'n', 'uv', 'uv2', 't', 'f')); lm = L.CLASSE[mat] == 'LM'; grupos = [(0, f)]
        if lm: # um lightmap por malha
            q = np.zeros(len(p), int); 
            for i0, k, m in b.l: q[i0:i0 + k] = m
            grupos = [(m, f[q[f[:, 0]] == m]) for m in sorted(set(q.tolist()))]
        for m, ff in grupos:
            if not len(ff): continue
            us = np.unique(ff); mp = np.zeros(len(p), int); mp[us] = np.arange(len(us)); gi = mp[ff]; P = p[us]; e = 300.0 if np.abs(P).max() > 60 else 60.0
            at = {'POSITION': (np.round(P / e * 32767).clip(-32767, 32767).astype('int16'), True), 'NORMAL': (np.round(n[us] * 127).astype('int8'), True), 'TEXCOORD_0': (np.round(uv[us] / ESC_UV * 32767).clip(-32767, 32767).astype('int16'), True)}
            if lm: at['TEXCOORD_1'] = (np.round(uv2[us].clip(0, 1) * 65535).astype('uint16'), True)
            at['COLOR_0'] = (np.round(t[us].clip(0, 1) * 255).astype('uint8'), True)
            at, gi = solda(at, gi); gi = gi[(gi[:, 0] != gi[:, 1]) & (gi[:, 1] != gi[:, 2]) & (gi[:, 0] != gi[:, 2])]; ms.append(dict(nome=f'{mat}.{reg}.{m}', material=mat, esc=e, attrs=at, idx=gi)); tot += len(gi)
    glb(TMP + '/' + nome, ms); subprocess.run(['node', AQ + '/mapa_glb.mjs', TMP + '/' + nome, SAI + '/' + nome], check=True)
def colisao(s):
    ms = []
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
             camerasRevisao=[dict(nome='Mãos sobre a Prisma', p=[-7.4, 1.66, -7.2], yaw=-1.0, pitch=-.12), dict(nome='Botas sobre uma rampa', p=[-5.0, .9, 10.4], yaw=2.45, pitch=.02), dict(nome='Entrada da oficina', p=[-15.6, 1.66, 7.2], yaw=-1.62, pitch=0), dict(nome='Corredor de grades', p=[-13.0, 1.66, -1.0], yaw=-1.6, pitch=-.03), dict(nome='Curva com fumaça', p=[-20.6, 1.66, -20.6], yaw=-1.75, pitch=0), dict(nome='Pátio molhado', p=[14.6, 1.66, -7.6], yaw=.95, pitch=-.1)],
             treino=dict(min=list(T['min']), max=list(T['max']), jogador=r(T['jogador']), alvos=[dict(p=list(a[:3]), dist=a[3], yaw=round(math.pi / 2, 4)) for a in T['alvos']]), limites=dict(min=[-33, -1, -24], max=[33, 12, 24]))
    json.dump(D, open(SAI + '/mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__':
    s = L.monta(); props_simples(s); empacota(s.ilhas.values(), 2048, 2); exporta(s); colisao(s); dados(s)
