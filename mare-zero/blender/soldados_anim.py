"""Tira dos FBX capturados do Rocketbox (MIT) o que o corpo precisa por fase da passada: bacia, coluna, caminho do tornozelo, direcao do joelho, giro do pe. Saida: dados/soldados/anim.json. Dono: mz-arte-corpo.
   Tudo no eixo do jogo (x direita, y cima, -z frente), giros relativos ao repouso (repouso = identidade em todos os ossos). Fase 0 = pe esquerdo encosta."""
import sys, os, json, glob, base64; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from soldados_base import *
N = 32; AN = '/home/user/_material/rocket/Assets/Animations/'
C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float) # Blender -> jogo
def quat(m):
    q = Matrix(m.tolist()).to_quaternion(); return np.array([q.x, q.y, q.z, q.w])
def qmul(a, b): ax, ay, az, aw = a; bx, by, bz, bw = b; return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])
def rot(q, v): u = q[:3]; return v + 2 * np.cross(u, np.cross(u, v) + q[3] * v)
u3 = lambda m: m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)
limpa(); base = le('Military_Male_03', so=('pistol',)); R = base['R']; rep = repouso(R) @ C.T
idx = {n: i for i, n in enumerate(NOMES)}; pai = [-1 if p is None else idx[p] for _, p, _ in OSSOS]; saida = {'ossos': NOMES, 'pais': pai, 'rep': np.round(rep, 5).reshape(-1).tolist(), 'n': N, 'clipes': {}}
CL = {'parado': ('m_idle_breathe_01', 1), 'joelho': ('m_crouch_idle', 1), 'anda': ('m_walk_neutral', 0), 'trota': ('m_run_neutral_01', 0), 'corre': ('m_run_fast_01', 0)}
for nome, (arq, fixo) in CL.items():
    f = glob.glob(AN + f'*/{arq}.max.fbx')[0]; antes = set(bpy.context.scene.objects); bpy.ops.import_scene.fbx(filepath=f); nv = [o for o in bpy.context.scene.objects if o not in antes]; B = next(o for o in nv if o.type == 'ARMATURE'); sc = bpy.context.scene; f0, f1 = map(int, B.animation_data.action.frame_range); G = []; PB = []
    for t in range(f0, f1 + 1):
        sc.frame_set(t); g = {}
        for n, _, rb in OSSOS:
            if rb: M = np.array(B.matrix_world @ B.pose.bones['Bip01 ' + rb].matrix); g[n] = quat(C @ (u3(M) @ u3(R[rb]).T) @ C.T)
        G.append(g); PB.append(C @ np.array((B.matrix_world @ B.pose.bones['Bip01 Pelvis'].matrix).translation))
    for o in nv: bpy.data.objects.remove(o)
    PB = np.array(PB); nf = len(G) - 1; desl = 0. if fixo else -(PB[-1] - PB[0])[2]; dur = nf / 30
    # tira o avanco medio e centra
    k = np.arange(len(PB)) / max(nf, 1); PB[:, 2] += desl * k; 
    if fixo: med = PB.mean(0)
    # cinematica direta: tornozelo, joelho, ponta, calcanhar
    def fk(g, pb):
        p = {}; p['bacia'] = pb
        for l in 'ED':
            h = pb + rot(g['bacia'], rep[idx['coxa' + l]] - rep[idx['bacia']]); j = h + rot(g['coxa' + l], rep[idx['perna' + l]] - rep[idx['coxa' + l]]); a = j + rot(g['perna' + l], rep[idx['pe' + l]] - rep[idx['perna' + l]]); t = a + rot(g['pe' + l], rep[idx['dedo' + l]] - rep[idx['pe' + l]]); c = a + rot(g['pe' + l], np.array([0, -.10, .05])); p.update({'coxa' + l: h, 'perna' + l: j, 'pe' + l: a, 'dedo' + l: t, 'calc' + l: c})
        return p
    FK = [fk(g, p) for g, p in zip(G, PB)]; sola = {l: np.array([min(p['dedo' + l][1], p['calc' + l][1]) for p in FK]) for l in 'ED'}; chao = min(sola['E'].min(), sola['D'].min()); cont = {}
    if not fixo:
        for l in 'ED':
            z = np.array([p['pe' + l][2] for p in FK])[:nf]; s = sola[l][:nf] - sola[l].min(); vz = np.gradient(np.r_[z[-2:], z, z[:2]])[2:-2] * 30; alvo = desl / dur; e = (s < .035) & (vz > alvo * .45); cont[l] = e
        # inicio do contato do esquerdo = primeira amostra ligada depois de uma desligada
        e = cont['E']; ini = next(i for i in range(nf) if e[i] and not e[i - 1]); 
    else: ini = 0
    def am(arr, ph): # amostra ciclica com interpolacao
        x = (ini + ph * nf) % nf; i = int(x); q = x - i; a, b = arr[i], arr[(i + 1)]; 
        if len(np.shape(a)) and len(a) == 4: b = b if np.dot(a, b) > 0 else -b; r = a * (1 - q) + b * q; return r / np.linalg.norm(r)
        return a * (1 - q) + b * q
    n = 1 if fixo else N; ph = np.arange(n) / n; L = {}
    pega_ = lambda f: np.array([am([f(i) for i in range(nf + 1)], x) for x in ph])
    cb = np.array([0, chao, 0]); xc = PB[:, 0].mean() if fixo else (PB[:-1, 0].mean()); zc = PB[:-1, 2].mean() if nf else PB[0, 2]; org = np.array([xc, chao, zc])
    L['bp'] = pega_(lambda i: PB[i] - org); L['bq'] = pega_(lambda i: G[i]['bacia'])
    for a, b in (('esp0', 'bacia'), ('esp1', 'esp0'), ('esp2', 'esp1'), ('pesc', 'esp2'), ('cab', 'pesc')): L[a] = pega_(lambda i: qmul(G[i][b] * [-1, -1, -1, 1], G[i][a]))
    for l in 'ED':
        L['pe' + l] = pega_(lambda i: FK[i]['pe' + l] - org); L['peq' + l] = pega_(lambda i: G[i]['pe' + l]); L['dedo' + l] = pega_(lambda i: qmul(G[i]['pe' + l] * [-1, -1, -1, 1], G[i]['dedo' + l]))
        def polo(i): h, j, a = FK[i]['coxa' + l], FK[i]['perna' + l], FK[i]['pe' + l]; d = (a - h) / np.linalg.norm(a - h); v = j - h; v = v - d * (v @ d); return v / max(np.linalg.norm(v), 1e-6)
        L['polo' + l] = pega_(polo)
    q = {'n': n, 'dur': round(dur, 4), 'desl': round(float(desl), 4), 'altura': round(float(L['bp'][:, 1].mean()), 4)}
    if not fixo:
        for l in 'ED':
            e = np.roll(cont[l], -ini); i0 = next(i for i in range(nf) if e[i] and not e[i - 1]); m = 0
            while e[(i0 + m) % nf]: m += 1
            q['cont' + l] = [round(i0 / nf, 3), round((i0 + m) / nf, 3)]
    for kk, v in L.items(): q[kk] = np.round(v, 4).reshape(-1).tolist()
    saida['clipes'][nome] = q; print(nome, 'fases', n, 'dur', q['dur'], 'ciclo', q['desl'], 'bacia', q['altura'], q.get('contE'), q.get('contD'), 'pe z', L['peE'][:, 2].min().round(2), L['peE'][:, 2].max().round(2), 'x', L['peE'][:, 0].mean().round(3), L['peD'][:, 0].mean().round(3))
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados', 'soldados'); os.makedirs(d, exist_ok=True); json.dump(saida, open(d + '/anim.json', 'w'), separators=(',', ':')); print('anim.json', os.path.getsize(d + '/anim.json') // 1000, 'KB', 'ossos', len(NOMES))
print({n: rep[idx[n]].round(3).tolist() for n in NOMES})
