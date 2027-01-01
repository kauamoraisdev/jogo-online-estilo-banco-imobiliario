/* Arma, maos e bracos em primeira pessoa. Dono: mz-arte-armas.
   CONTRATO: Arma1p.boca(v) = ponta do cano no mundo · Arma1p.janela(v) = janela de ejecao no mundo (as duas ja corrigidas para o campo de visao proprio da arma: o clarao nasce onde o olho ve o cano)
   Arma1p.vitrine(arma, skin) -> Promise<Object3D> e Arma1p.vitrineFim(obj): arsenal do menu (ver skins.js) · Arma1p.modeloMundo(arma, skin): terceira pessoa.
   REGRAS: a animacao so LE o jogo (ator, eventos, relogio J.t) e nunca muda nada. Toda acao entra pela marca do evento/ator (id, t0, t1, fases): o mesmo id nunca toca duas vezes.
   CAMADAS (nesta ordem, por quadro): pose base (quadril/mira/corrida/parede) + folha da acao (recarga, ferrolho, granada, faca, inspecao) -> transicao por inercia (parte sempre da pose e da velocidade atuais:
   cancelar em qualquer ponto nao da salto) -> aditiva (respiracao, passo, giro, coice com molas) -> bracos por cinematica inversa -> dedos.
   Mirando, a linha de mira do modelo (pino "mira") fica no eixo da camera: o centro cai no centro da tela em qualquer campo de visao; nenhuma camada aditiva mexe nisso, so o coice.
   Espaco: tudo no referencial da camera (metros, -z = frente). Poses de mao em dados/armas/poses.json (feitas por blender/armas_pega.mjs: dedos fecham ate encostar na malha). */
import * as THREE from 'three';
import { E, J, V, suave, lim, ang } from './base.js';
import { ARMAS, GRANADAS } from './config.js';
import { Mundo } from './mundo.js';
import { Mapa } from './mapa.js';
import { Camera } from './camera.js';
import { Partida } from './partida.js';
import { olhoVis } from './atores.js';
import POSES from '../dados/armas/poses.json';
import { pegaArma, materialArma, solta, skinDe, arqDe, Sonda, luzMao, leve, refazPerfil, pronto, pegaMundo, novoMat, bolas, LUZ, PECA, NP, modeloMundo, vitrine } from './skins.js';
import { gltf } from './carrega.js';
const Q4 = THREE.Quaternion, V3 = THREE.Vector3, M4 = THREE.Matrix4, EU = THREE.Euler, PI = Math.PI;
const facil = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, facil5 = t => { t = lim(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }, sai = t => 1 - (1 - lim(t, 0, 1)) ** 3, sobe = (t, a, b) => facil((t - a) / (b - a)), pulso = (t, a, b, c, d) => sobe(t, a, b) * (1 - sobe(t, c, d));
/* ===== jeito de segurar cada arma. q = quadril [x y z | rx ry rz]; olho = distancia do olho ate a alca; cor = pose correndo; peso = quanto a arma arrasta; fovM = campo da arma mirando; tranco = [recuo m, sobe rad, rola rad, desce m] */
const CL = {
  pistola: { q: [.118, -.112, -.335, .015, .05, -.02], olho: .43, cor: [-.02, .0, .02, -.34, .32, .14], peso: .55, fovM: 44, tranco: [.030, .20, .035, .004], comp: .17 },
  smg: { q: [.092, -.128, -.27, .012, .03, -.02], olho: .20, cor: [-.045, -.004, .04, -.2, .62, .28], peso: .8, fovM: 44, tranco: [.022, .035, .02, .002], comp: .42 },
  fuzil: { q: [.102, -.142, -.3, .012, .028, -.02], olho: .19, cor: [-.05, -.004, .04, -.18, .6, .26], peso: 1, fovM: 42, tranco: [.028, .034, .018, .002], comp: .56 },
  escopeta: { q: [.095, -.135, -.27, .012, .028, -.02], olho: .22, cor: [-.05, -.004, .04, -.18, .6, .26], peso: 1.15, fovM: 44, tranco: [.055, .15, .04, .004], comp: .62 },
  sniper: { q: [.1, -.142, -.27, .012, .028, -.02], olho: .085, cor: [-.05, -.008, .04, -.18, .58, .24], peso: 1.3, fovM: 40, tranco: [.06, .13, .04, .004], comp: .7 },
  apoio: { q: [.105, -.15, -.28, .012, .028, -.02], olho: .21, cor: [-.05, -.012, .04, -.17, .5, .2], peso: 1.6, fovM: 42, tranco: [.026, .026, .022, .003], comp: .66 },
  faca: { q: [.150, -.125, -.34, .50, .86, .10], olho: .3, cor: [-.02, -.022, .02, -.2, .2, .1], peso: .4, fovM: 54, tranco: [0, 0, 0, 0], comp: .1 },
  granada: { q: [.12, -.13, -.36, .1, 0, -.1], olho: .3, cor: [0, -.04, .02, 0, 0, 0], peso: .4, fovM: 54, tranco: [0, 0, 0, 0], comp: .1 }
};
const AJ = { lume12: { tranco: [.045, .34, .05, .006] }, orla5: { tranco: [.024, .13, .025, .003], comp: .3 }, giro: { tranco: [.018, .028, .02, .002] }, vetor6: { tranco: [.034, .042, .024, .002] }, vigia: { tranco: [.045, .09, .03, .003] }, farol8: { olho: .14 } };
const cfgDe = k => cfgs[k] || (cfgs[k] = { ...CL[ARMAS[k]?.tipo || 'granada'], ...AJ[k] }), cfgs = {};
/* ===== trilha de poses: curva suave (Hermite com tangentes de Catmull-Rom), velocidade zero nas pontas ===== */
class Trilha {
  constructor(n, ks) { this.n = n; this.t = ks.map(k => k[0]); this.v = ks.map(k => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = k[i + 1] || 0; return a; }); const T = this.t, v = this.v; this.m = v.map((a, i) => { const o = new Float32Array(n); if (i && i < v.length - 1) for (let j = 0; j < n; j++) { const d0 = (v[i][j] - v[i - 1][j]) / (T[i] - T[i - 1]), d1 = (v[i + 1][j] - v[i][j]) / (T[i + 1] - T[i]); o[j] = d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); } return o; }); }
  em(t, o) { const T = this.t, L = T.length - 1; let i = 0; if (t <= T[0]) { for (let j = 0; j < this.n; j++) o[j] = this.v[0][j]; return o; } if (t >= T[L]) { for (let j = 0; j < this.n; j++) o[j] = this.v[L][j]; return o; } while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = (t - T[i]) / h, s2 = s * s, s3 = s2 * s, a = this.v[i], b = this.v[i + 1], p = this.m[i], q = this.m[i + 1]; for (let j = 0; j < this.n; j++) o[j] = (2 * s3 - 3 * s2 + 1) * a[j] + (s3 - 2 * s2 + s) * h * p[j] + (3 * s2 - 2 * s3) * b[j] + (s3 - s2) * h * q[j]; return o; }
}
/* ===== mola (passo fixo por dentro: igual em qualquer fps) ===== */
class Mola { constructor(f, z) { this.x = this.v = this.a = 0; this.k = (2 * PI * f) ** 2; this.c = 2 * z * 2 * PI * f; } anda(dt, alvo = 0) { let n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; while (n--) { this.v += (-(this.x - alvo) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } zera() { this.x = this.v = 0; } }
const mo = { rz: new Mola(4.2, .62), rp: new Mola(4.6, .55), rr: new Mola(5.5, .45), ry: new Mola(4.4, .6), gx: new Mola(2.6, .72), gy: new Mola(2.6, .72), gr: new Mola(2.2, .7), pouso: new Mola(2.7, .5), poe: new Mola(3.4, .5), bate: new Mola(6.5, .42) };
/* ===== pose = tudo que a transicao suaviza: arma (p, giro), mao esquerda, mao direita, carregador, 40 dedos ===== */
const novaPose = () => ({ p: V(), q: new Q4(), ep: V(), eq: new Q4(), dp: V(), dq: new Q4(), cp: V(), cq: new Q4(), fe: new Float32Array(20), fd: new Float32Array(20) });
const A = novaPose(), S = novaPose(), S0 = novaPose(); // alvo, saida, saida do quadro anterior
const NC = 64, off = new Float32Array(NC), vel = new Float32Array(NC), ca = new Float32Array(NC), cb = new Float32Array(NC), cc = new Float32Array(NC), cA = new Float32Array(NC), TF = new Float32Array(NC); let tIn = 9, limpo = true;
const tq = new Q4(), tq2 = new Q4(), tv = V(), tv2 = V(), tv3 = V(), tm = new M4(), tm2 = new M4(), te = new EU(), tb = new Float32Array(8);
const logq = (q, o, i) => { let w = q.w, s = 1; if (w < 0) { w = -w; s = -1; } const l = Math.hypot(q.x, q.y, q.z), a = l < 1e-6 ? 2 : 2 * Math.atan2(l, w) / l; o[i] = q.x * s * a; o[i + 1] = q.y * s * a; o[i + 2] = q.z * s * a; }, expq = (x, y, z, q) => { const a = Math.hypot(x, y, z), k = a < 1e-6 ? .5 : Math.sin(a / 2) / a; return q.set(x * k, y * k, z * k, Math.cos(a / 2)); };
const PQ = [['p', 'q'], ['ep', 'eq'], ['dp', 'dq'], ['cp', 'cq']];
function diferenca(a, b, o) { let i = 0; for (const [p, q] of PQ) { o[i++] = a[p].x - b[p].x; o[i++] = a[p].y - b[p].y; o[i++] = a[p].z - b[p].z; tq.copy(b[q]).invert().premultiply(a[q]); logq(tq, o, i); i += 3; } for (let k = 0; k < 20; k++) { o[i++] = a.fe[k] - b.fe[k]; o[i++] = a.fd[k] - b.fd[k]; } return o; }
function soma(a, o, s) { let i = 0; for (const [p, q] of PQ) { s[p].set(a[p].x + o[i], a[p].y + o[i + 1], a[p].z + o[i + 2]); expq(o[i + 3], o[i + 4], o[i + 5], tq); s[q].copy(a[q]).premultiply(tq); i += 6; } for (let k = 0; k < 20; k++) { s.fe[k] = a.fe[k] + o[i++]; s.fd[k] = a.fd[k] + o[i++]; } }
const copia = (a, b) => { for (const k in a) if (a[k].copy) b[k].copy(a[k]); else b[k].set(a[k]); };
/* comeca uma transicao: guarda a diferenca (e a velocidade) entre a pose que esta na tela e a nova, e a dissolve com um polinomio de 5o grau (parte e chega com aceleracao zero) */
let pedeIn = 0; const inercia = T => { pedeIn = Math.max(pedeIn, T); }, tmpO = new Float32Array(NC);
function ligaInercia(T, dt) {
  diferenca(S, A, off); diferenca(S, S0, tmpO); for (let i = 0; i < NC; i++) { let x = off[i], v = dt > 1e-4 ? tmpO[i] / dt : 0; const lm = i < 24 && i % 6 < 3 ? 3 : 18; v = lim(v, -lm, lm); if (x * v > 0) v *= .35; let t = T; if (Math.abs(v) > 1e-4 && x * v < 0) t = Math.min(t, -5 * x / v); t = Math.max(t, .04); let a0 = (-8 * v * t - 20 * x) / (t * t); if (x * a0 > 0) a0 = 0; TF[i] = t; vel[i] = v; cA[i] = a0; const t2 = t * t; ca[i] = -(a0 * t2 + 6 * v * t + 12 * x) / (2 * t2 * t2 * t); cb[i] = (3 * a0 * t2 + 16 * v * t + 30 * x) / (2 * t2 * t2); cc[i] = -(3 * a0 * t2 + 12 * v * t + 20 * x) / (2 * t2 * t); } tIn = 0;
}
function resta(o) { for (let i = 0; i < NC; i++) { const t = tIn; o[i] = t >= TF[i] ? 0 : ((((ca[i] * t + cb[i]) * t + cc[i]) * t + cA[i] / 2) * t + vel[i]) * t + off[i]; } return o; }
/* ===== o que esta na mao ===== */
let g, atual = null, bracos = null, tShake = 0; const prontos = new Map(), indo = new Map(), pec = Array.from({ length: NP }, () => new M4()), I = Object.fromEntries(PECA.map((k, i) => [k, i]));
const chave = (k, s) => k + '|' + s;
function carrega(k, skin = '') {
  const c = chave(k, skin); if (prontos.has(c)) return prontos.get(c); if (!indo.has(c)) indo.set(c, (async () => { const d = await pegaArma(k, skin), mat = await materialArma(d, skin), m = new THREE.Mesh(d.geo, mat); m.frustumCulled = false; m.renderOrder = -20; m.visible = false; m.matrixAutoUpdate = false; g.add(m); const o = { k, skin, m, mat, d, pinos: d.pinos, piv: d.piv, info: d.info, pose: POSES[d.nome] || POSES[k] || {}, usada: J.quadro }; mat.uniforms.uPeca.value = pec; prontos.set(c, o); indo.delete(c); return o; })().catch(e => { indo.delete(c); if (!carrega.avisou) { carrega.avisou = true; console.info('arma sem arquivo:', k, e.message || e); } return null; })); return null;
}
/* guarda no maximo 6 modelos na memoria: solta o que nao se usa ha mais tempo */
function faxina() { if (prontos.size <= 6) return; const usa = new Set(preciso().map(([k, s]) => chave(k, s))); let v = null, c = null; for (const [ch, o] of prontos) if (o !== atual && !usa.has(ch) && (!v || o.usada < v.usada)) { v = o; c = ch; } if (v) { prontos.delete(c); g.remove(v.m); v.mat.dispose(); if (![...prontos.values()].some(o => o.d === v.d)) solta(v.k, v.skin); } }
function preciso() { const a = J.eu, l = []; if (a) { for (const k of a.kit) if (k && ARMAS[k]) l.push([k, skinDe(a, k)]); for (const t in GRANADAS) if (a.granadas?.[t] > 0) l.push([t, '']); if (!l.some(x => x[0] === a.arma)) l.push([a.arma, skinDe(a, a.arma)]); } return l; }
const adianta = () => { if (g && J.eu) { for (const [k, s] of preciso()) carrega(k, s); faxina(); } };
for (const e of ['renasce', 'compra', 'opcoes', 'partida']) E.on(e, () => adianta());
/* ===== eventos: so anotam instante e fazem o tranco ===== */
const ev = { tiro: -9, nTiro: 0, faca: -9, nFaca: 0, ferr: null, cart: null, rec: null, recFim: null, insp: null, gran: null, solta: null, fimGran: -9, seco: -9, vazio: false, troca: null, giraP: null, conf: -9 }; const meu = d => d.a === J.eu;
E.on('tiro', d => { if (!meu(d) || !atual) return; const c = cfgDe(d.arma), k = c.tranco, m = (J.op.reduz ? .35 : 1) * (1 - .62 * facil(d.a.ads)), r = () => .85 + Math.random() * .3; ev.tiro = J.t; ev.nTiro++; const at = d.a.rajada > 2 ? .72 : 1; mo.rz.v += k[0] * 34 * r() * at * (1 - .25 * facil(d.a.ads)) * (J.op.reduz ? .5 : 1); mo.rp.v += k[1] * 38 * r() * m * at; mo.rr.v += k[2] * 40 * (Math.random() < .5 ? -1 : 1) * r() * m; mo.ry.v += k[3] * 30 * m; });
E.on('vazio', d => { if (meu(d)) ev.vazio = true; }); E.on('seco', d => { if (meu(d)) ev.seco = J.t; });
E.on('facada', d => { if (meu(d)) { ev.faca = J.t; ev.nFaca++; ev.acertou = !!d.hit || !!d.alvo; inercia(.1); } });
E.on('recarga', d => { if (meu(d)) { ev.rec = { id: d.id, t0: J.t, dur: d.dur, conf: d.conf, f: d.fases, seca: d.seca, um: d.umPorUm }; ev.recFim = null; ev.cart = null; inercia(.2); } });
E.on('recarga-conf', d => { if (meu(d)) { ev.conf = J.t; ev.vazio = false; mo.bate.v += .5; } });
E.on('cartucho', d => { if (meu(d)) { ev.cart = { id: d.id, t0: J.t, dur: d.dur, conf: d.conf }; } });
E.on('recarga-fim', d => { if (meu(d)) { ev.recFim = { t: J.t, corta: !!d.corta, um: !!ARMAS[d.arma]?.umPorUm }; ev.rec = null; ev.cart = null; inercia(d.corta ? .24 : ARMAS[d.arma]?.umPorUm ? .3 : .12); } });
E.on('ferrolho', d => { if (meu(d)) { ev.ferr = { ...d, t0: J.t }; inercia(.12); } }); E.on('ferrolho-fim', d => { if (meu(d)) { ev.ferr = null; inercia(d.corta ? .2 : .1); } });
E.on('inspeciona', d => { if (meu(d)) { ev.insp = { id: d.id, t0: J.t, dur: d.dur, arma: d.arma }; inercia(.16); } }); E.on('inspeciona-fim', d => { if (meu(d)) { ev.insp = null; if (d.corta) inercia(.14); } });
E.on('granada-pino', d => { if (meu(d)) { ev.gran = { ...d, t0: J.t }; ev.solta = null; inercia(.16); } }); E.on('granada-solta', d => { if (meu(d)) ev.solta = { t0: J.t, dur: d.dur }; });
E.on('granada-fim', d => { if (meu(d)) { ev.fimGran = J.t; ev.gran = ev.solta = null; ev.corteG = !!d.corta; inercia(.17); } });
E.on('troca', d => { if (meu(d)) { ev.troca = { t0: J.t, ja: !!d.ja, de: atual }; ev.vazio = J.eu.mun[d.arma]?.pente === 0; inercia(d.ja ? 0 : .12); ev.rec = ev.cart = ev.ferr = ev.insp = null; adianta(); } });
E.on('pouso', d => { if (meu(d) && !J.op.reduz) mo.pouso.v -= .35 + 1.5 * d.forca; }); E.on('pulo', d => { if (meu(d) && !J.op.reduz) mo.pouso.v -= .28; });
E.on('renasce', d => { if (meu(d)) { limpo = true; for (const k in mo) mo[k].zera(); } }); E.on('nivel', () => { cuboAt = null; });
/* ===== luz: sondas (suavizadas), sol em tres distancias e reflexo da zona ===== */
const sd = Sonda.novo(); let cuboAt = null, passoSol = 0, tCub = 0; const solA = [1, 1, 1];
function luz(dt) {
  const c = J.camera, e = c.matrixWorld.elements, k = 1 - Math.exp(-7 * dt), am = luzMao.uAmb.value; tv.setFromMatrixPosition(c.matrixWorld); Sonda.em(tv, sd); for (let i = 0; i < 6; i++) { const q = am[i], j = i * 3; q.r += (sd.amb[j] - q.r) * k; q.g += (sd.amb[j + 1] - q.g) * k; q.b += (sd.amb[j + 2] - q.b) * k; }
  if (Mundo.pronto && Mundo.bvh) { const i = passoSol = (passoSol + 1) % 3, d = i === 0 ? .02 : i === 1 ? .4 : .8; tv2.set(tv.x - e[8] * d - e[4] * .1, tv.y - e[9] * d - e[5] * .1, tv.z - e[10] * d - e[6] * .1); solA[i] = Mundo.solEm(tv2); } const s = luzMao.uSolV.value, ks = 1 - Math.exp(-13 * dt); s.x += (solA[0] - s.x) * ks; s.y += (solA[1] - s.y) * ks; s.z += (solA[2] - s.z) * ks;
  luzMao.uVM.value.setFromMatrix4(c.matrixWorld);
  if (Mapa.cubos?.[0]?.textura && !leve()) { let z = null; for (const i of ORDEM) { const q = Mapa.cubos[i]; if (q && tv.x > q.min.x && tv.x < q.max.x && tv.z > q.min.z && tv.z < q.max.z && tv.y < q.max.y + 1) { z = q; break; } } z ||= Mapa.cubos[2]; if (z !== cuboAt) { const nv = !cuboAt; if (!nv && tCub < .5) luzMao.tCubo.value = luzMao.tCubo2.value; luzMao.tCubo2.value = z.textura; if (nv) { luzMao.tCubo.value = z.textura; luzMao.uCL.value.x = z.lum.value; refazPerfil(); } cuboAt = z; tCub = 0; } tCub += dt; const m = facil(tCub / .45); luzMao.uMixC.value = m; luzMao.uCL.value.x += (z.lum.value - luzMao.uCL.value.x) * k; if (m >= 1) { luzMao.tCubo.value = z.textura; luzMao.uMixC.value = 0; } }
}
const ORDEM = [0, 1, 3, 4, 5, 6, 2];
/* ===== bracos ===== */
const VERTB = /* glsl */`
attribute vec4 osso, peso; uniform mat4 uOsso[38]; varying vec3 vP, vN; varying vec2 vU; uniform mat4 uProj;
void main() { ivec4 b = ivec4(osso + .5); mat4 m = uOsso[b.x] * peso.x + uOsso[b.y] * peso.y + uOsso[b.z] * peso.z + uOsso[b.w] * peso.w; vec4 v = modelViewMatrix * (m * vec4(position, 1.)); vN = normalMatrix * (mat3(m) * normal); vP = v.xyz; vU = uv; gl_Position = uProj * v; gl_Position.z = gl_Position.z * .045 - gl_Position.w * .955; }`;
const FRAGB = '#define F0D .014\n' + LUZ + /* glsl */`
precision highp sampler2DArray; varying vec3 vP, vN; varying vec2 vU; uniform sampler2D tCor, tNor, tMasc; uniform sampler2DArray tDet; uniform float uEsc, uManY; uniform vec3 uTom, uLuva, uMan[4];
void main() { vec3 N = normalize(vN), Ng = N, mk = texture2D(tMasc, vU).rgb; vec4 tc = texture2D(tCor, vU), nn = texture2D(tNor, vU).raga; vec3 alb = tc.rgb * uTom; nn.b = tc.a; bool man = vU.y < uManY;
  if (man) { vec3 t = mix(mix(uMan[0], uMan[1], smoothstep(.15, .35, tc.g)), uMan[2], smoothstep(.65, .85, tc.g)); alb = mix(t * tc.r * 2., uMan[3], tc.b * .75); } /* manga: tinta do time x claro/escuro das dobras */ else alb *= mix(vec3(1.), uLuva, smoothstep(.026, .042, lumi(tc.rgb))); vec3 tn = desX(nn.rg, 1.); float cam = nn.b < .25 ? 9. : nn.b < .75 ? 8. : 7., rp = nn.b < .25 ? 46. : nn.b < .75 ? 40. : 38., f = mk.b * (nn.b < .75 ? 1. : 1.15); vec3 d = texture(tDet, vec3(man ? vU * vec2(.423, .648) * 36. : vU * uEsc * rp, cam)).rgb, dn = desX(d.rg, .8 * f); tn = normalize(vec3(tn.xy + dn.xy, tn.z)); alb *= 1. + (d.b - .5) * .9 * f; if (cam == 7.) alb *= 1.06 - .55 * smoothstep(.10, .34, length(d.rg - .5)); /* fio grosso do tecido antirrasgo */ float rug = clamp(mk.g + (d.b - .5) * .1, .3, 1.);
  N = relevoV(vP, N, vU, tn); vec3 V = normalize(-vP); float fe = pow(1. - clamp(dot(N, V), 0., 1.), 3.) * (nn.b > .3 && nn.b < .7 ? .2 : 1.); alb *= 1. + fe * .9; // pelinho do tecido na borda
  gl_FragColor = vec4(min(ilumina(vP, N, Ng, alb, 0., rug, mk.r, mk.r, 0., Ng), vec3(40.)), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
async function carregaBracos() {
  const r = await gltf('dados/armas/maos.glb'); let o = null; r.scene.traverse(x => { if (x.isMesh) o = x; }); const u = { ...r.scene.userData, ...o.parent?.userData, ...o.userData }, s = o.geometry, n = s.attributes.position.count, ge = new THREE.BufferGeometry(), P = new Float32Array(n * 6), Nn = new Float32Array(n * 6), U = new Float32Array(n * 4), B = new Float32Array(n * 8), W = new Float32Array(n * 8), v = V(); o.updateWorldMatrix(true, false);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(o.matrixWorld); const nx = s.attributes.normal.getX(i), ny = s.attributes.normal.getY(i), nk = s.attributes.normal.getZ(i); for (let l = 0; l < 2; l++) { const j = i + l * n, e = l ? -1 : 1; P[j * 3] = v.x * e; P[j * 3 + 1] = v.y; P[j * 3 + 2] = v.z; Nn[j * 3] = nx * e; Nn[j * 3 + 1] = ny; Nn[j * 3 + 2] = nk; U[j * 2] = s.attributes.uv.getX(i); U[j * 2 + 1] = s.attributes.uv.getY(i); for (let k = 0; k < 4; k++) { B[j * 4 + k] = Math.round(s.attributes._osso.getComponent(i, k) * 255) + l * 19; W[j * 4 + k] = s.attributes._peso.getComponent(i, k); } } }
  for (let i = 0; i < n * 2; i++) { const t = W[i * 4] + W[i * 4 + 1] + W[i * 4 + 2] + W[i * 4 + 3] || 1; for (let k = 0; k < 4; k++) W[i * 4 + k] /= t; } const ix = s.index.array, m = ix.length, I2 = new Uint32Array(m * 2); for (let i = 0; i < m; i += 3) { I2[i] = ix[i]; I2[i + 1] = ix[i + 1]; I2[i + 2] = ix[i + 2]; I2[m + i] = ix[i] + n; I2[m + i + 1] = ix[i + 2] + n; I2[m + i + 2] = ix[i + 1] + n; }
  ge.setAttribute('position', new THREE.BufferAttribute(P, 3)); ge.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); ge.setAttribute('uv', new THREE.BufferAttribute(U, 2)); ge.setAttribute('osso', new THREE.BufferAttribute(B, 4)); ge.setAttribute('peso', new THREE.BufferAttribute(W, 4)); ge.setIndex(new THREE.BufferAttribute(n * 2 > 65535 ? I2 : Uint16Array.from(I2), 1)); s.dispose();
  const om = o.material, tx = [om.map, om.normalMap, om.aoMap]; for (const t of tx) t.anisotropy = leve() ? 1 : 4; const { pegaDet } = await import('./skins.js'), det = await pegaDet(), mat = novoMat({ vert: VERTB, frag: FRAGB, defines: { PRIMEIRA: 1 }, uniforms: { ...luzMao, tCor: { value: tx[0] }, tNor: { value: tx[1] }, tMasc: { value: tx[2] }, tDet: { value: det }, uEsc: { value: u.uvm }, uTom: { value: new THREE.Color(1.15, 1.15, 1.13) }, uManY: { value: u.manga ?? -1 }, uLuva: { value: V(1, 1, 1) }, uMan: { value: [V(), V(), V(), V()] }, uOsso: { value: Array.from({ length: 38 }, () => new M4()) }, uBola: bolas() } });
  const me = new THREE.Mesh(ge, mat); me.frustumCulled = false; me.renderOrder = -19; me.matrixAutoUpdate = false; g.add(me); bracos = { m: me, mat, lado: [esq(u, 0), esq(u, 1)] }; om.dispose();
}
/* roupa do time: Guarda marinho e grafite, Ressaca areia e ferrugem (tintas de blender/soldados.py, do mz-arte-corpo) */
const ROUPA = [{ man: [[.041, .053, .074], [.027, .035, .051], [.060, .070, .084], [.14, .16, .18]], luva: [.66, .71, .80] }, { man: [[.491, .361, .202], [.305, .202, .102], [.271, .076, .032], [.66, .56, .40]], luva: [1.9, 1.34, .78] }]; let roupa = -1;
function veste(a) { let h = 0; if (a.time < 0) for (const c of String(a.id)) h = h * 31 + c.charCodeAt(0) >>> 0; const r = a.time < 0 ? (h % 6 < 3 ? 0 : 1) : a.time ? 1 : 0; if (r === roupa) return; roupa = r; const u = bracos.mat.uniforms, q = ROUPA[r]; q.man.forEach((c, i) => u.uMan.value[i].set(...c)); u.uLuva.value.set(...q.luva); }
/* esqueleto de repouso: para cada osso, matriz inversa do repouso, deslocamento e giro em relacao ao pai. lado 1 = esquerdo (espelhado em x) */
function esq(u, l) {
  const e = l ? -1 : 1, os = u.ossos.map(o => { const r = o.r, m = new M4(), y = [r[0][1] * e, r[1][1], r[2][1]], z = [r[0][2] * e, r[1][2], r[2][2]], x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; m.set(x[0], y[0], z[0], o.p[0] * e, x[1], y[1], z[1], o.p[1], x[2], y[2], z[2], o.p[2], 0, 0, 0, 1); return { n: o.n, pai: o.pai, m, inv: m.clone().invert(), w: new M4(), loc: V(), q: new Q4() }; });
  for (const o of os) if (o.pai >= 0) { tm.copy(os[o.pai].inv).multiply(o.m); o.loc.setFromMatrixPosition(tm); o.q.setFromRotationMatrix(tm); }
  return { os, LB: tv.setFromMatrixPosition(os[0].m).distanceTo(tv2.setFromMatrixPosition(os[1].m)), LA: tv.setFromMatrixPosition(os[1].m).distanceTo(tv2.setFromMatrixPosition(os[3].m)), LT: os[2].loc.y, e, ombro: V(e * .19, -.25, .06), cot: V(), seg: .42 };
}
const dir = V(), polo = V(), ex = V(), ey = V(), ez = V(), U1 = V(1, 1, 1);
const base = (m, x, y, z, p) => { const e = m.elements; e[0] = x.x; e[1] = x.y; e[2] = x.z; e[3] = 0; e[4] = y.x; e[5] = y.y; e[6] = y.z; e[7] = 0; e[8] = z.x; e[9] = z.y; e[10] = z.z; e[11] = 0; e[12] = p.x; e[13] = p.y; e[14] = p.z; e[15] = 1; };
const giraZ = a => { tq.setFromAxisAngle(ey, a); ez.copy(tv3).applyQuaternion(tq); tv.crossVectors(ey, ez); }; // eixo z do antebraco, girado em volta do osso
function braco(L, mp, mq, dd, k0) {
  const O = L.os, uo = bracos.mat.uniforms.uOsso.value; ex.copy(L.ombro); ey.set(0, 1, 0).applyQuaternion(mq); tv.copy(mp).addScaledVector(ey, -(L.LA + L.LB) * .92); ex.lerp(tv, L.seg); ex.z = Math.max(ex.z, -.03); ex.y = Math.min(ex.y, -.2); /* o ombro (fora da tela) acompanha a mao: o pulso nao quebra */ dir.copy(mp).sub(ex); let d = dir.length(); const mx = (L.LA + L.LB) * .985; if (d > mx) { ex.addScaledVector(dir, (d - mx) / d); dir.copy(mp).sub(ex); d = mx; } dir.normalize(); // longe demais: o ombro acompanha, o braco nao estica
  const c = lim((L.LB * L.LB + d * d - L.LA * L.LA) / (2 * L.LB * d), -1, 1), s = Math.sqrt(1 - c * c); polo.set(L.e * .75, -1, .15); ey.set(0, 1, 0).applyQuaternion(mq); polo.addScaledVector(ey, -.35); polo.addScaledVector(dir, -polo.dot(dir)).normalize(); L.cot.copy(ex).addScaledVector(dir, c * L.LB).addScaledVector(polo, s * L.LB);
  // braco: y = ombro -> cotovelo
  ey.copy(L.cot).sub(ex).normalize(); ez.copy(dir).addScaledVector(ey, -dir.dot(ey)); if (ez.lengthSq() < 1e-6) ez.set(0, 0, -1); ez.normalize(); tv.crossVectors(ey, ez); base(O[0].w, tv, ey, ez, ex);
  // antebraco: z acompanha metade do giro da mao, o osso de torcao fica com o resto
  ey.copy(mp).sub(L.cot).normalize(); tv2.set(0, 0, 1).applyQuaternion(mq); tv2.addScaledVector(ey, -tv2.dot(ey)).normalize(); tv3.copy(polo).negate().addScaledVector(ey, polo.dot(ey)).normalize(); /* referencia: dobra do cotovelo */ ez.copy(tv3).multiplyScalar(-1); { const co = tv3.dot(tv2), si = tv.crossVectors(tv3, tv2).dot(ey); const an = Math.atan2(si, co); giraZ(an * .38); base(O[1].w, tv, ey, ez, L.cot); giraZ(an * .78); tv2.copy(L.cot).addScaledVector(ey, L.LT); base(O[2].w, tv, ey, ez, tv2); }
  O[3].w.compose(mp, mq, U1); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const o = O[4 + i * 3 + j]; te.set(dd[i * 4 + j], i || j ? 0 : dd[3] * L.e * .9, j ? 0 : dd[i * 4 + 3] * L.e, 'ZXY'); tq.setFromEuler(te); tq2.copy(o.q).multiply(tq); tm.compose(o.loc, tq2, U1); o.w.multiplyMatrices(O[o.pai].w, tm); }
  for (let i = 0; i < 19; i++) uo[k0 + i].multiplyMatrices(O[i].w, O[i].inv);
}
/* ===== mao presa a alguma coisa. cada ancora = pose da mao no espaco do dono (arma, carregador, peca) ===== */
const PZ = { p: [0, 0, 0], q: [0, 0, 0, 1], d: new Array(20).fill(.3) }, hp = V(), hq = new Q4();
const AB = [.12, .15, .1, .1, .2, .22, .15, .06, .24, .26, .18, 0, .28, .3, .2, -.05, .32, .34, .22, -.1]; // mao solta
function presa(ps, P, Q, op, oq) { op.set(ps.p[0], ps.p[1], ps.p[2]).applyQuaternion(Q).add(P); oq.set(ps.q[0], ps.q[1], ps.q[2], ps.q[3]).premultiply(Q); }
const poeDedos = (o, d) => { for (let i = 0; i < 20; i++) o[i] = d[i]; }, misturaDedos = (o, d, k) => { for (let i = 0; i < 20; i++) o[i] += (d[i] - o[i]) * k; };
/* move a mao (op, oq, od) em direcao a outra ancora, com o caminho abaulado para fora e os dedos abrindo no meio */
function vai(op, oq, od, p, q, d, k, bx = 0, by = 0, bz = 0) { if (k <= 0) return; const e = facil5(k), m = Math.sin(PI * e); op.lerp(p, e); op.x += bx * m; op.y += by * m; op.z += bz * m; oq.slerp(q, e); misturaDedos(od, d, sobe(k, .35, 1)); if (m > 0) misturaDedos(od, AB, .55 * m * m); }
/* ===== folhas de acao, montadas uma vez por arma a partir das marcas de config.js ===== */
const folhas = {};
function folha(k, seca) {
  const id = k + (seca ? 1 : 0); if (folhas[id]) return folhas[id]; const w = ARMAS[k], f = w.fases, i = f.inclina, t = f.tira, r = f.troca, c = f.encaixa, fim = seca ? w.rec2 : w.rec1, pis = w.tipo === 'pistola', ap = w.tipo === 'apoio', s = w.tipo === 'smg' ? .9 : 1, o = { i, t, r, c, fim };
  if (pis) { // sobe para perto do rosto, boca do cabo virada para a mao esquerda
    o.arma = new Trilha(6, [[0], [i, -.016, .044, .025, .16, .12, -.32], [i + (t - i) * .35, -.022, .064, .03, .26, .17, -.45], [t, -.027, .062, .034, .23, .2, -.5], [r, -.03, .066, .034, .24, .21, -.54], [c - .05, -.03, .06, .034, .21, .21, -.52], [c + .02, -.03, .077, .031, .28, .2, -.5], ...(seca ? [[c + .2, -.02, .046, .026, .08, .07, -.2], [c + .36, -.014, .038, .035, .08, .03, -.14], [c + .43, -.008, .028, -.005, .0, .01, -.08]] : []), [fim]]);
    o.pente = new Trilha(6, [[0], [i], [i + (t - i) * .3, 0, -.03, .008], [t, -.01, -.34, .05, -.3, 0, .2], [t + .02, -.13, -.36, .16, .5, .3, .5], [r - .12, -.07, -.19, .08, .35, .2, .35], [r, -.012, -.105, .03, .06, .05, .08], [c - .09, 0, -.058, .018], [c], [fim]]);
  } else if (ap) {
    o.arma = new Trilha(6, [[0], [i, -.02, .03, .03, .1, .12, -.2], [t * .75, -.025, .025, .035, .14, .16, -.26], [t, -.025, .03, .035, .12, .16, -.28], [r, -.025, .034, .035, .13, .17, -.28], [c - .06, -.025, .03, .035, .12, .16, -.27], [c + .03, -.025, .042, .03, .15, .15, -.26], [c + .3, -.02, .026, .025, .06, .1, -.16], ...(seca ? [[c + .75, -.01, .02, .03, .04, .04, -.08], [c + .9, -.008, .018, .0, .02, .02, -.05]] : []), [fim]]);
    o.pente = new Trilha(6, [[0], [i + .42], [t, -.03, -.09, .01, 0, 0, .15], [t + .35, -.16, -.4, .14, .2, .2, .4], [r - .45, -.17, -.4, .14, .2, .2, .4], [r, -.03, -.1, .02, .05, .05, .1], [c - .12, 0, -.03, .003], [c], [fim]]);
  } else {
    o.arma = new Trilha(6, [[0], [i, -.024 * s, .052, .004, .24, .12, -.36 * s], [i + (t - i) * .45, -.03 * s, .05, .0, .21, .16, -.43 * s], [t, -.032 * s, .068, .002, .28, .17, -.48 * s], [(t + r) / 2, -.034 * s, .066, .004, .26, .18, -.5 * s], [r, -.033 * s, .068, .003, .28, .18, -.49 * s], [c - .06, -.032 * s, .059, .001, .23, .17, -.45 * s], [c + .025, -.031 * s, .079, -.003, .3, .155, -.44 * s], ...(seca ? [[c + .2, -.016, .044, .01, .1, .05, .04], [c + .36, -.012, .036, .018, .06, .01, .15], [c + .46, -.01, .034, .03, .07, -.01, .18], [c + .53, -.006, .024, -.006, .01, 0, .1]] : []), [fim]]);
    const cu = k === 'arco' || k === 'vigia' ? .6 : 1; o.pente = new Trilha(6, [[0], [i + .06], [i + (t - i) * .5, 0, -.05 * cu, .004], [t, -.025, -.15, .03, -.12, .1, .12], [t + (r - t) * .42, -.15, -.40, .16, .1, .3, .45], [t + (r - t) * .58, -.15, -.40, .16, .1, .3, .45], [r, -.02, -.135, .012, -.1, .06, .1], [c - .085, 0, -.05 * cu, .002], [c - .02, 0, -.004, 0], [c], [fim]]);
  }
  return folhas[id] = o;
}
const T6 = new Float32Array(6), P6 = new Float32Array(6), aP = V(), aQ = new Q4(), bP = V(), bQ = new Q4(), eu6 = (o, q) => q.setFromEuler(te.set(o[3], o[4], o[5], 'YXZ'));
/* faca: dois golpes. Marcas: 0 = instante do acerto (a regra ja decidiu), 0,07 = extensao maxima */
const GOLPE = [new Trilha(6, [[0, -.03, .03, .03, .1, -.55, .5], [.075, -.19, .035, -.17, .05, .75, 1.15], [.15, -.27, .0, -.12, -.1, 1.15, 1.3], [.3, -.12, -.06, .02, -.1, .5, .6], [.52]]), new Trilha(6, [[0, .02, .04, .06, .55, .1, -.2], [.08, -.075, .055, -.25, -.12, -.12, -.35], [.15, -.08, .035, -.23, -.05, -.1, -.4], [.32, -.03, -.03, .03, .25, .05, -.1], [.52]])];
/* inspecao (1,80 s): 0-0,25 cotovelo firma; 0,25-0,85 inclina; 0,85-1,22 o reflexo corre; ate 1,80 volta freando */
const INSP = {
  faca: new Trilha(6, [[0], [.25, -.02, .02, .01, .05, .06, .03], [.85, -.085, .07, .03, .10, .42, .22], [1.05, -.09, .073, .03, .13, .48, .06], [1.22, -.085, .07, .03, .10, .42, -.08], [1.5, -.04, .035, .015, .05, .2, -.02], [1.8]]),
  podio: new Trilha(6, [[0], [.25, -.03, .03, .01, .05, .1, .05], [.6, -.08, .07, .0, .1, .5, .3], [.95, -.09, .075, .01, .12, .62, .1], [1.22, -.085, .07, .02, .1, .55, .15], [1.5, -.04, .035, .01, .05, .25, .05], [1.8]]),
  pistola: new Trilha(6, [[0], [.25, -.01, .01, .01, .04, .06, .05], [.85, -.055, .055, .04, .16, .92, .32], [1.05, -.056, .057, .04, .2, 1.0, .2], [1.22, -.054, .054, .04, .16, .94, .1], [1.5, -.025, .025, .015, .08, .4, .06], [1.8]]),
  longa: new Trilha(6, [[0], [.25, -.008, .012, .012, .04, .04, -.05], [.85, -.03, .04, .0, .14, .62, .38], [1.05, -.032, .042, .0, .17, .68, .28], [1.22, -.03, .04, .0, .14, .62, .2], [1.5, -.014, .018, .005, .06, .26, .08], [1.8]])
};
const GR = { seg: new Trilha(6, [[0, 0, -.2, .05], [.16, -.05, .0, .02, .1, .5, .1], [.28, -.02, .02, .0, .05, .3, .0], [.6, .04, .075, .1, .4, -.1, -.25]]), joga: new Trilha(6, [[0, .04, .075, .1, .4, -.1, -.25], [.045, .05, .1, .14, .6, -.1, -.3], [.12, -.04, .12, -.3, -.9, .1, .1]]) };
/* orientacao da mao pela direcao dos dedos (Y) e da palma (Z), no espaco da camera */
const baseQ = (y, z) => { const Y = V(...y).normalize(), Z = V(...z); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); return new Q4().setFromRotationMatrix(new M4().makeBasis(V().crossVectors(Y, Z), Y, Z)).toArray(); };
const BOLSO = { p: [-.17, -.43, -.1], q: baseQ([.1, -.75, -.6], [.7, -.3, .2]), d: AB };
const LIVRE = { p: [-.16, -.245, -.25], q: baseQ([.40, .22, -.88], [.80, -.52, .2]), d: [.35, .3, .3, -.35, .75, .95, .5, .05, .9, 1.05, .55, 0, 1, 1.1, .6, -.08, 1.05, 1.15, .6, -.16] };
const TOCA = { p: [-.05, -.13, -.36], q: baseQ([.2, .3, -.93], [.1, -.95, -.3]), d: [.1, .15, .1, .1, .05, .08, .05, .05, .5, .7, .4, 0, .7, .9, .5, 0, .8, .9, .5, 0] };
/* ===== estado suave do corpo ===== */
const es = { corre: 0, parede: 0, folego: 0, yaw: 0, pitch: 0, gy: 0, gp: 0, ag: 0, ocup: 0, fov: 54, vy: 0 }; let ultAcao = -1, baixa = 0;
const pecaT = (n, x, y, z) => pec[I[n]].makeTranslation(x, y, z), pecaG = (n, piv, q, x = 0, y = 0, z = 0) => { const m = pec[I[n]]; m.makeRotationFromQuaternion(q); const e = m.elements, a = piv.x, b = piv.y, c = piv.z; e[12] = a + x - (e[0] * a + e[4] * b + e[8] * c); e[13] = b + y - (e[1] * a + e[5] * b + e[9] * c); e[14] = c + z - (e[2] * a + e[6] * b + e[10] * c); return m; };
const eX = V(1, 0, 0), eY = V(0, 1, 0), eZ = V(0, 0, 1), qp = new Q4();
/* quanto o ferrolho esta aberto (0..1) t segundos depois do tiro */
const abre = (t, per) => { const a = Math.min(.022, per * .22), b = Math.min(.03, per * .3), c = Math.min(.085, per * .9); return t < 0 || t > c ? 0 : t < a ? sai(t / a) : t < b ? 1 : 1 - facil((t - b) / (c - b)); };
export const Arma1p = {
  async inicia() {
    g = this.g = new THREE.Group(); g.name = 'arma1p'; J.camera.add(g); g.visible = false; await Promise.all([pronto(), carregaBracos().catch(e => console.info('sem bracos:', e.message || e))]); await Promise.race([Promise.all([carrega(J.op.arma1 || 'serra4', skinDe(J.eu, J.op.arma1 || 'serra4')) || indo.get(chave(J.op.arma1 || 'serra4', '')), indo.get(chave(J.op.arma1 || 'serra4', ''))]), new Promise(f => setTimeout(f, 6000))]); carrega(J.op.arma2 || 'cais9'); carrega('faca');
  },
  boca(v) { return ponto('boca', v); }, janela(v) { return ponto('janela', v); }, vitrine, vitrineFim: o => o?.userData?.solta?.(), modeloMundo,
  get atual() { return atual; }, get pose() { return S; }, get bracos() { return bracos; }, prontos, ev, carrega,
  passo(dt) {
    const a = J.eu; if (!g) return; const vis = !!a && a.vivo && J.fase === 'jogo'; if (!vis) { g.visible = false; limpo = true; return; }
    J.camera.updateMatrixWorld(); luz(dt); const t = J.t, w = ARMAS[a.arma]; escolhe(a, t); if (!atual) { g.visible = false; return; } atual.usada = J.quadro;
    corpo(a, w, dt); alvo(a, w, t, dt); if (limpo) { copia(A, S); copia(A, S0); tIn = 9; pedeIn = 0; limpo = false; for (let i = 0; i < NC; i++) TF[i] = 0; } else { if (pedeIn) { ligaInercia(pedeIn, dt); pedeIn = 0; } copia(S, S0); tIn += dt; if (tIn < .6) soma(A, resta(tmpO), S); else copia(A, S); }
    pinta(a, w, t, dt);
  }
};
/* qual modelo aparece. Um so por vez: a troca acontece com a mao fora do quadro */
function escolhe(a, t) {
  let k = a.arma, s = skinDe(a, k); const gr = a.gran, sac = a.estado === 'sacando', f = sac ? (t - a.t0) / Math.max(.01, a.t1 - a.t0) : 1; baixa = 0;
  if (gr) { const q = t - gr.t0; if (q >= .09 || atual?.k === gr.tipo) { k = gr.tipo; s = ''; } else { k = atual?.k || k; s = atual?.skin || ''; baixa = facil(q / .09); } }
  else if (sac && atual && atual.k !== k && !ev.troca?.ja) { if (atual.k in GRANADAS) baixa = 1; else if (f < .3) { baixa = facil(f / .3); k = atual.k; s = atual.skin; } }
  if (atual?.k !== k || atual?.skin !== s) { const o = carrega(k, s) || carrega(k, ''); if (o) { if (atual) atual.m.visible = false; atual = o; o.m.visible = true; for (const m of pec) m.identity(); if (!gr) baixa = 0; tShake = 0; } else if (atual) baixa = 1; }
}
function corpo(a, w, dt) {
  const v = Math.hypot(a.vel.x, a.vel.z), red = J.op.reduz; const atirando = J.t - ev.tiro < .35 || a.estado !== 'pronta' || ev.faca > J.t - .55 || a.insp || a.ferrolho; es.corre = suave(es.corre, a.corre && v > 3.4 && a.chao && !atirando ? 1 : 0, atirando ? 16 : 7, dt); es.folego = suave(es.folego, a.corre && v > 3.4 ? 1 : 0, a.corre ? .7 : .28, dt); es.ag = suave(es.ag, a.ag, 10, dt); es.vy = suave(es.vy, a.chao ? 0 : lim(a.vel.y, -7, 5), 9, dt); es.ocup = suave(es.ocup, Partida.ocupado(a) ? 1 : 0, 9, dt);
  // giro da camera -> atraso da arma
  const y = a.yaw + a.recY, p = a.pitch + a.recP, k = dt > 0 ? 1 / dt : 0; es.gy = suave(es.gy, lim(ang(y - es.yaw) * k, -7, 7), 18, dt); es.gp = suave(es.gp, lim((p - es.pitch) * k, -5, 5), 18, dt); es.yaw = y; es.pitch = p; const c = cfgDe(atual.k), ps = c.peso * (red ? .15 : 1); mo.gx.anda(dt, lim(es.gy * .011 * ps, -.05, .05)); mo.gy.anda(dt, lim(es.gp * .011 * ps, -.045, .045)); mo.gr.anda(dt, lim(es.gy * .016 * ps, -.07, .07));
  // parede: recua e sobe a arma quando o cano entraria nela
  olhoVis(a, tv); tv2.set(0, 0, -1).applyQuaternion(J.camera.quaternion); if (J.quadro % 3 === 0) { const L = c.comp + .32, h = Mundo.pronto && a.arma !== 'faca' && !a.gran ? Mundo.raio(tv, tv2, L) : null; es.paredeA = h ? lim((L - h.dist) / .42, 0, 1) : 0; } es.parede = suave(es.parede, es.paredeA || 0, 11, dt); // um raio a cada 3 quadros basta
}
const bl = (d, f) => { if (f < 1e-3) return; A.p.x += d[0] * f; A.p.y += d[1] * f; A.p.z += d[2] * f; A.q.multiply(tq.setFromEuler(te.set(d[3] * f, d[4] * f, d[5] * f, 'YXZ'))); }; // soma um deslocamento [x y z rx ry rz] a pose alvo
const leva = (p, q, op, oq) => { op.copy(p).sub(tv).applyQuaternion(dQ).add(tv).add(dP); oq.copy(q).premultiply(dQ); };
/* pose que a acao pede agora, sem suavizar */
function alvo(a, w, t, dt) {
  const o = atual, c = cfgDe(o.k), ps = o.pose, m = o.pinos.mira, k = facil(a.ads) * (o.k === a.arma ? 1 : 0), q = c.q, gr = o.k in GRANADAS, faca = w.tipo === 'faca' && !gr;
  A.p.set(q[0], q[1], q[2]); A.q.setFromEuler(te.set(q[3], q[4], q[5], 'YXZ')); let fora = 0; for (const x of pec) if (x !== pec[I.pente]) x.identity();
  // correndo / parede / ocupado / agachado (somem mirando)
  const kc = es.corre * (1 - k), kp = es.parede * (1 - k);
  bl(c.cor, kc); if (kp > .001 && !faca && !gr) bl(PAR, kp); bl(OCU, es.ocup); if (es.ag > .01) bl(AGA, es.ag * (1 - k));
  // mirar: arco curto ate a linha de mira ficar no eixo da camera
  if (k > 0) { const ar = Math.sin(PI * k); tv.set(-m.x, -m.y, -c.olho - m.z); A.p.lerp(tv, k); A.p.y -= .010 * ar * c.peso; A.p.x += .004 * ar; A.q.slerp(tq.identity(), k); A.q.multiply(tq.setFromAxisAngle(eZ, -.07 * ar)); }
  // folha da acao
  let folg = null, tr = 0; const mun = a.mun[a.arma], sac = a.estado === 'sacando' && !baixa; let penteFora = false; P6.fill(0);
  if (baixa) bl(DESCE, baixa);
  else if (sac) { const f0 = ev.fimGran > a.t0 - .01 ? .3 : !ev.troca || ev.troca.ja ? 0 : .3, f = lim(((t - a.t0) / (a.t1 - a.t0) - f0) / (1 - f0), 0, 1); const s = 1 - sai(f * 1.12); bl(w.tipo === 'pistola' || faca ? SOBE : SOBEL, s); if (f > .55 && tShake < 1) { tShake = 1; mo.poe.v -= .35 * c.peso; } if (w.tipo === 'pistola' && f0) {} }
  const R = ev.rec; if (R && a.estado === 'recarregando' && o.k === a.arma) {
    tr = t - R.t0; if (!R.um) { folg = folha(a.arma, R.seca); folg.arma.em(tr, T6); bl(T6, 1); folg.pente.em(tr, P6); penteFora = tr > folg.i && tr < folg.c; }
    else { const f = ev.cart ? 1 : facil(tr / R.dur); bl(CARTU, f); if (ev.cart) { const u = t - ev.cart.t0; bl([0, .006 * pulso(u, .3, ev.cart.conf, ev.cart.conf + .02, .58), 0, .03 * pulso(u, .3, ev.cart.conf, ev.cart.conf + .02, .58), 0, 0], 1); } }
  }
  const F = ev.ferr; let fo = null; if (F && o.k === a.arma) { const u = t - F.t0; fo = { u, F }; if (F.bomba) bl([0, -.012 * pulso(u, F.ini, F.abre, F.fecha, F.fim), .02 * pulso(u, F.ini, F.abre, F.abre + .06, F.fecha), .05 * pulso(u, F.ini, F.abre, F.fecha, F.fim), 0, -.05 * pulso(u, F.ini, F.abre, F.fecha, F.fim)], 1 - .5 * k); else bl(ROLA, pulso(u, F.ini - .12, F.abre, F.fecha, F.fim)); }
  const G = ev.gran; if (gr) { if (G && !ev.solta) { GR.seg.em(t - G.t0, T6); bl(T6, 1); } else if (ev.solta) { GR.joga.em(t - ev.solta.t0, T6); bl(T6, 1); } else bl(DESCE, 1); }
  if (faca && t - ev.faca < .52) { GOLPE[ev.nFaca & 1].em(t - ev.faca, T6); if (ev.acertou) { const u = t - ev.faca; T6[2] += .02 * pulso(u, .05, .08, .1, .16); } bl(T6, 1); }
  const N = ev.insp; let ti = -1; if (N && a.insp) { ti = t - N.t0; (INSP[o.d.nome === 'podio' ? 'podio' : w.tipo] || INSP.longa).em(ti, T6); bl(T6, J.op.floreio === false ? .55 : 1); }
  o.mat.uniforms.uVarre.value = ti > .85 && ti < 1.26 ? (ti - .85) / .37 * 230 - 70 : -9999;
  // pecas que se mexem
  const per = 60 / (w.cad || 600), curso = o.info.curso || .04, vz = mun?.pente === 0 && ev.vazio && !gr && !faca; let ab = w.ciclo ? 0 : abre(t - ev.tiro, per); if (o.k === a.arma && !gr && !faca) { if (vz && !w.ciclo && w.tipo !== 'apoio') ab = Math.max(ab, t - ev.tiro > .02 ? .93 : ab); if (R && !R.um && R.seca && folg) { const p = racka(folg, tr, w); ab = tr < folg.c + .2 ? (w.ciclo ? 0 : .93) : p; if (w.ciclo) ab = p; } if (fo) ab = Math.max(ab, sobe(fo.u, fo.F.ini + (fo.F.bomba ? 0 : (fo.F.abre - fo.F.ini) * .55), fo.F.abre + (fo.F.bomba ? 0 : .08)) * (1 - sobe(fo.u, fo.F.ejeta + .03, fo.F.fecha - (fo.F.bomba ? 0 : .04)))); }
  o.ab = ab; if (o.piv.ferrolho) { pecaT('ferrolho', 0, 0, ab * curso); if (w.ferrolho) { const lev = R && R.seca && folg ? pulso(tr, folg.c + .24, folg.c + .34, folg.c + (folg.fim - folg.c) * .5 + .04, folg.c + (folg.fim - folg.c) * .5 + .11) : fo ? pulso(fo.u, fo.F.ini, fo.F.ini + (fo.F.abre - fo.F.ini) * .55, fo.F.fecha - .05, fo.F.fecha + .02) : 0; o.lev = lev; pecaG('ferrolho', o.piv.ferrolho, qp.setFromAxisAngle(eZ, lev * 1.05), 0, 0, ab * curso); } }
  if (o.piv.bomba) pecaT('bomba', 0, 0, ab * curso); if (o.piv.alavanca && !gr) pecaT('alavanca', 0, 0, (R && R.seca && folg ? racka(folg, tr, w) : 0) * (o.info.alav || .07));
  if (o.piv.gatilho) { const gt = lim(1 - (t - Math.max(ev.tiro, ev.seco)) / .11, 0, 1); pecaG('gatilho', o.piv.gatilho, qp.setFromAxisAngle(eX, -.28 * facil(gt))); o.gt = gt; } if (o.piv.cao) pecaG('cao', o.piv.cao, qp.setFromAxisAngle(eX, lim(ab * 3, 0, 1) * .5 + (vz ? .5 : 0)));
  if (o.piv.tampa && w.tipo === 'apoio') { const ta = R && folg ? pulso(tr, folg.i + .02, folg.i + .3, folg.c + .06, folg.c + .26) : 0; o.ta = ta; pecaG('tampa', o.piv.tampa, qp.setFromAxisAngle(eX, ta * 1.25)); }
  if (o.piv.bala && !gr) { const u = ev.cart ? t - ev.cart.t0 : -1; if (u > .05 && u < (ev.cart?.conf || 0) + .02) { const e = facil((u - .24) / ((ev.cart.conf) - .24)); pecaT('bala', 0, -.07 * (1 - e), .03 * (1 - e) - .07 * e); o.bala = 1; } else { pec[I.bala].makeScale(0, 0, 0); o.bala = 0; } }
  if (gr) { const u = G ? t - G.t0 : 9, p = sobe(u, .17, .3), e = ev.solta ? facil((t - ev.solta.t0) / .1) : 0; if (o.piv.argola) { if (p >= 1) pec[I.argola].makeScale(0, 0, 0); else pecaT('argola', -.11 * p, -.03 * p, .02 * p); } if (o.piv.alavanca) pecaG('alavanca', o.piv.alavanca, qp.setFromAxisAngle(eX, -e * 1.9)); o.arg = p; }
  if (o.d.nome === 'podio') { let b = 0, h = 0; if (ti >= 0) { const s = J.op.floreio === false ? 0 : 1; h = s * (pulso(ti, .28, .5, .56, .74) * PI); b = s * (pulso(ti, .34, .62, .72, .98) * PI); } else if (sac) { const f = 1 - lim((t - a.t0) / (a.t1 - a.t0) * 1.1, 0, 1); h = f * f * PI; b = Math.min(PI, f * PI * 1.2); } pecaG('talaA', o.piv.talaA, qp.setFromAxisAngle(eX, h)); tm.copy(pec[I.talaA]); pecaG('talaB', o.piv.talaB, qp.setFromAxisAngle(eX, -b)); pec[I.talaB].premultiply(tm); }
  // carregador: no espaco da arma (preso) ou solto
  const cpv = o.piv.pente; if (cpv) { aQ.setFromEuler(te.set(P6[3], P6[4], P6[5], 'YXZ')); const ix = o.info.eixo || EIXO; let cx = P6[0], cy = P6[1], cz = P6[2]; if (w.tipo === 'pistola') cz += -cy * .31; tv.set(cpv.x + cx, cpv.y + cy, cpv.z + cz); A.cp.copy(tv); A.cq.copy(aQ); } else { A.cp.set(0, 0, 0); A.cq.identity(); }
  // ===== maos =====
  const md = ps.md || PZ, me = ps.me || LIVRE; presa(md, A.p, A.q, A.dp, A.dq); poeDedos(A.fd, md.d); if (o.gt && !faca && !gr) { A.fd[4] += .12 * o.gt; A.fd[5] += .22 * o.gt; } else if (!faca && !gr && (kc > .3 || kp > .5 || R || ti >= 0) && ps.reto) { const f = R || ti >= 0 ? 1 : Math.max(kc, kp); for (let i = 4; i < 8; i++) A.fd[i] += (ps.reto[i - 4] - A.fd[i]) * f; }
  if (faca) { poeLivre(1); const u = t - ev.faca; if (u < .52) { A.ep.x -= .03 * pulso(u, 0, .1, .2, .5); A.ep.y -= .03 * pulso(u, 0, .1, .2, .5); } if (kc) A.ep.y += .03 * kc * Math.sin(PI * Camera.fase); }
  else if (gr) { // esquerda puxa a argola e depois equilibra
    const an = ps.me || LIVRE; presa(an, A.p, A.q, A.ep, A.eq); poeDedos(A.fe, an.d); const p = o.arg; A.ep.x -= .1 * p; A.ep.y -= .035 * p; if (G) { const u = t - G.t0; livreP(bP, bQ); vai(A.ep, A.eq, A.fe, bP, bQ, LIVRE.d, sobe(u, .32, .62), -.02); if (u < .16) { presa(BOLSO, ZERO, IDQ, aP, aQ); const e = 1 - facil(u / .16); A.ep.lerp(aP, e); } } }
  else {
    // apoio normal; bomba leva a mao junto
    presa(me, A.p, A.q, A.ep, A.eq); if (o.piv.bomba && ab) { tv.set(0, 0, ab * curso).applyQuaternion(A.q); A.ep.add(tv); } poeDedos(A.fe, me.d);
    if (folg) maoRecarga(o, folg, tr, w, R.seca); else if (R?.um) maoCartucho(o, a, t, R);
    if (fo && w.ferrolho && ps.fer) { const u = fo.u, F = fo.F; presaF(o, ps.fer, curso, ab, aP, aQ); vai(A.dp, A.dq, A.fd, aP, aQ, ps.fer.d, sobe(u, F.ini - .14, F.ini + .02) * (1 - sobe(u, F.fecha + .02, F.fim)), .02, .01, .02); }
    if (es.ocup > .02) { presa(TOCA, ZERO, IDQ, aP, aQ); vai(A.ep, A.eq, A.fe, aP, aQ, TOCA.d, es.ocup); }
  }
}
const ZERO = V(), IDQ = new Q4(), EIXO = [0, 1, 0], PAR = [.0, .02, .16, .62, .1, .12], OCU = [.03, -.06, .05, -.35, -.1, .1], AGA = [-.006, .004, .008, 0, 0, .05], DESCE = [.03, -.24, .07, -.75, .1, .15], SOBE = [.03, -.25, .06, -.8, .18, .22], SOBEL = [.05, -.27, .03, -.42, .34, .30], CARTU = [-.045, .06, .02, .34, .22, -.80], ROLA = [.0, -.004, .012, .035, -.02, -.12];
const livreP = (p, q) => { p.set(LIVRE.p[0], LIVRE.p[1], LIVRE.p[2]); q.set(LIVRE.q[0], LIVRE.q[1], LIVRE.q[2], LIVRE.q[3]); }, poeLivre = () => { livreP(A.ep, A.eq); poeDedos(A.fe, LIVRE.d); };
/* alavanca/ferrolho puxado pela mao na recarga vazia: 0..1 */
function racka(f, t, w) { const c = f.c, D = f.fim - c, a = c + D * .34, b = c + D * .5, s = b + .035; return t < a ? 0 : t < b ? facil((t - a) / (b - a)) : t < s ? 1 - (t - b) / (s - b) : 0; }
function presaF(o, ps, curso, ab, p, q) { presa(ps, A.p, A.q, p, q); const pv = o.piv.ferrolho; if (o.lev) { tq2.setFromAxisAngle(eZ, o.lev * 1.05).premultiply(A.q); tv3.set(ps.p[0] - pv.x, ps.p[1] - pv.y, ps.p[2] - pv.z).applyAxisAngle(eZ, o.lev * 1.05); tv3.x += pv.x; tv3.y += pv.y; tv3.z += pv.z; p.copy(tv3).applyQuaternion(A.q).add(A.p); q.set(ps.q[0], ps.q[1], ps.q[2], ps.q[3]); tq.setFromAxisAngle(eZ, o.lev * .5).premultiply(A.q); q.premultiply(tq); } tv.set(0, 0, ab * curso).applyQuaternion(A.q); p.add(tv); }
function noPente(o, p, q) { tv2.copy(A.cp).applyQuaternion(A.q).add(A.p); tq2.copy(A.q).multiply(A.cq); presa(o.pose.pente || LIVRE, tv2, tq2, p, q); }
/* mao esquerda na recarga: apoio -> carregador -> fora -> carregador novo -> encaixe -> (vazia: alavanca ou ferrolho) -> apoio */
function maoRecarga(o, f, t, w, seca) {
  const ps = o.pose, dp = (ps.pente || LIVRE).d, me = ps.me || LIVRE, D = f.fim - f.c, pis = w.tipo === 'pistola', ap = w.tipo === 'apoio'; noPente(o, bP, bQ);
  if (pis) { const x = f.i + (f.t - f.i) * .75; if (t < f.t) { presa(BOLSO, ZERO, IDQ, aP, aQ); aP.x += .03; vai(A.ep, A.eq, A.fe, aP, aQ, AB, sobe(t, f.i * .4, x), -.03, -.02, .02); } else { A.ep.copy(bP); A.eq.copy(bQ); poeDedos(A.fe, dp); } }
  else if (ap) { const u = sobe(t, .02, f.i + .04) * (1 - sobe(t, f.i + .3, f.i + .42)); if (ps.tampa && t < f.i + .42) { presa(ps.tampa, A.p, A.q, aP, aQ); aP.y += .05 * (o.ta || 0); vai(A.ep, A.eq, A.fe, aP, aQ, ps.tampa.d, u, -.03, .02, .01); } if (t >= f.i + .3) { vai(A.ep, A.eq, A.fe, bP, bQ, dp, sobe(t, f.i + .3, f.i + .52)); } }
  else vai(A.ep, A.eq, A.fe, bP, bQ, dp, sobe(t, .0, f.i + .05), -.025, -.02, .015);
  if (!pis && !ap && t > f.i + .05 || t > f.t) { A.ep.copy(bP); A.eq.copy(bQ); poeDedos(A.fe, dp); }
  if (t > f.c + .02) { // solta o carregador
    if (seca && (ps.alav || ps.rack || ps.fer)) { const aux = ps.alav || ps.rack, tv0 = f.c + .03, a = f.c + D * .34, b = f.c + D * .5;
      if (aux) { presa(aux, A.p, A.q, aP, aQ); tv.set(0, 0, racka(f, t, w) * (ps.alav ? o.info.alav || .07 : o.info.curso || .04)).applyQuaternion(A.q); aP.add(tv); if (t > b) { tv.set(0, 0, (ps.alav ? o.info.alav || .07 : o.info.curso || .04)).applyQuaternion(A.q); aP.copy(hp.copy(aP)).add(tv); } vai(A.ep, A.eq, A.fe, aP, aQ, aux.d, sobe(t, tv0, a - .02), -.045, .01, .02); presa(me, A.p, A.q, bP, bQ); vai(A.ep, A.eq, A.fe, bP, bQ, me.d, sobe(t, b + .02, f.fim - .05), -.04, .0, .01); }
      else { presa(me, A.p, A.q, bP, bQ); vai(A.ep, A.eq, A.fe, bP, bQ, me.d, sobe(t, f.c + .04, f.c + .3), -.02, -.02); presaF(o, ps.fer, o.info.curso || .07, o.ab, aP, aQ); vai(A.dp, A.dq, A.fd, aP, aQ, ps.fer.d, sobe(t, f.c + .08, f.c + .22) * (1 - sobe(t, f.c + .74, f.fim)), .02, .01, .02); } }
    else { if (ap && ps.tampa) { presa(ps.tampa, A.p, A.q, aP, aQ); aP.y += .05 * (o.ta || 0); vai(A.ep, A.eq, A.fe, aP, aQ, ps.tampa.d, pulso(t, f.c + .02, f.c + .1, f.c + .26, f.c + .4), -.03, .03); } presa(me, A.p, A.q, bP, bQ); vai(A.ep, A.eq, A.fe, bP, bQ, me.d, sobe(t, f.c + (ap ? .3 : .04), f.fim - .04), -.022, -.018, .01); }
  }
}
/* escopeta: a mao busca um cartucho embaixo e empurra pela janela de baixo */
function maoCartucho(o, a, t, R) {
  const ps = o.pose, c = ps.cart || LIVRE, C = ev.cart; presa(BOLSO, ZERO, IDQ, aP, aQ); aP.x += .07; aP.y += .05; if (!C) { vai(A.ep, A.eq, A.fe, aP, aQ, c.d, R ? facil((t - R.t0) / R.dur) : 1, -.02, -.02); return; }
  const u = t - C.t0; presa(c, A.p, A.q, bP, bQ); const e = facil((u - .24) / (C.conf - .24)); tv.set(0, -.07 * (1 - e), .03 * (1 - e) - .03 * e).applyQuaternion(A.q); bP.add(tv); A.ep.copy(aP); A.eq.copy(aQ); poeDedos(A.fe, c.d); const v = facil5(u / .24) * (1 - facil5((u - C.conf - .02) / (C.dur - C.conf - .02))); A.ep.lerp(bP, v); A.eq.slerp(bQ, v); A.ep.x -= .03 * Math.sin(PI * v); if (o.bala && u < C.conf) { tv.copy(A.ep).sub(bP).applyQuaternion(tq.copy(A.q).invert()); const b = pec[I.bala].elements; b[12] += tv.x; b[13] += tv.y; b[14] += tv.z; } // o cartucho vem na mao
}
/* ===== aditiva, bracos, pecas e uniforms ===== */
const gP = V(), gQ = new Q4(), dQ = new Q4(), dP = V(), pBo = [V(), V(), V(), V(), V(), V(), V(), V()];
function pinta(a, w, t, dt) {
  const o = atual, c = cfgDe(o.k), k = facil(a.ads) * (o.k === a.arma ? 1 : 0), red = J.op.reduz ? .18 : 1, sm = 1 - k, x = mo.rz.anda(dt), rp = mo.rp.anda(dt), rr = mo.rr.anda(dt), ry = mo.ry.anda(dt), po = mo.pouso.anda(dt), pe = mo.poe.anda(dt), bt = mo.bate.anda(dt), b = Camera.balanco * sm * (J.op.reduz ? 0 : 1), f = PI * Camera.fase, cr = es.corre, m = o.pinos.mira;
  // deslocamentos: respiracao, passo, giro, queda (zero mirando) e coice
  const resp = (1 + 2.4 * es.folego) * red * sm, r1 = Math.sin(t * (1.65 + es.folego * 1.6)), r2 = Math.sin(t * .83 + 1.1); dP.set(-mo.gx.x * .55 * sm + Math.sin(f - .35) * (.0065 + .011 * cr) * b + r2 * .0006 * resp, -mo.gy.x * .4 * sm - Math.abs(Math.cos(f - .25)) * (.006 + .012 * cr) * b + .004 * b + r1 * .0013 * resp + po * .028 * sm + pe * .03 * sm + bt * .02 * sm - es.vy * .0035 * sm * red - ry * .4, x * (1 - .1 * k));
  dQ.setFromEuler(te.set(rp * (1 - .55 * k) + (-mo.gy.x * 1.3 + r1 * .0016 * resp + po * .12 + pe * .1 + Math.cos(2 * f - .5) * (.004 + .014 * cr) * b + es.vy * .006 * red) * sm, (-mo.gx.x * 1.35 + Math.sin(f - .5) * (.006 + .03 * cr) * b) * sm, rr * (1 - .4 * k) + (mo.gr.x + Math.sin(f - .15) * (.007 + .03 * cr) * b) * sm, 'YXZ'));
  // gira em torno do ombro/coronha no quadril e em torno da alca de mira mirando
  tv.copy(m); if (k < 1) { tv.y *= k; tv.z = tv.z * k + .06 * sm; } tv.applyQuaternion(S.q).add(S.p); gP.copy(S.p).sub(tv).applyQuaternion(dQ).add(tv).add(dP); gQ.copy(S.q).premultiply(dQ);
  // maos: o que mudou na arma leva as maos junto
  leva(S.ep, S.eq, aP, aQ); leva(S.dp, S.dq, bP, bQ);
  o.m.matrix.compose(gP, gQ, U1); if (o.piv.pente) { const p = o.piv.pente; pecaG('pente', p, S.cq, S.cp.x - p.x, S.cp.y - p.y, S.cp.z - p.z); }
  const lun = !!w.luneta && a.ads > .93 && !o.gr; g.visible = !lun; o.m.visible = !!a.gran || t - ev.fimGran > .135; // jogou a granada: a mao vazia desce e so depois a arma sobe
  if (bracos) { veste(a); const [D, Ee] = bracos.lado; { const fc = o.k === 'faca' || o.d.nome === 'podio' || o.d.nome === 'prisma'; D.seg = suave(D.seg, fc ? .8 : a.insp ? .6 : .42, 9, dt); Ee.seg = suave(Ee.seg, ev.rec ? .66 : .42, 7, dt); } D.ombro.set(.2, -.33, .05); Ee.ombro.set(-.225, -.35, -.01); braco(D, bP, bQ, S.fd, 0); braco(Ee, aP, aQ, S.fe, 19); contatos(o); }
  // projecao propria
  const cam = J.camera, fv = 54 + (c.fovM - 54) * k + (cam.fov > 53.5 && !k ? 0 : 0); es.fov = fv; const n = .012, fa = 4, h = 1 / Math.tan(fv * PI / 360), e = luzMao.uProj.value.elements, la = J.op.canhotoArma ? -1 : 1; e.fill(0); e[0] = h / cam.aspect * la; e[5] = h; e[10] = -(fa + n) / (fa - n); e[11] = -1; e[14] = -2 * fa * n / (fa - n);
}
/* bolas de contato: maos sobre a arma e arma sobre as maos (espaco da camera) */
const bolaMao = (U, i, l, n, y, z, r) => { tv.set(0, y, z).applyMatrix4(l.os[n].w); U[i].set(tv.x, tv.y, tv.z, r); }, bolaArma = (W, i, o, x, y, z, r) => { tv.set(x, y, z).applyMatrix4(o.m.matrix); W[i].set(tv.x, tv.y, tv.z, r); };
function contatos(o) {
  const U = o.mat.uniforms.uBola.value, W = bracos.mat.uniforms.uBola.value, [D, L] = bracos.lado; bolaMao(U, 0, D, 3, .062, .006, .034); bolaMao(U, 1, D, 8, .012, .004, .017); bolaMao(U, 2, L, 3, .062, .006, .034); bolaMao(U, 3, L, 8, .012, .004, .017); bolaMao(U, 4, D, 5, .012, 0, .013); bolaMao(U, 5, L, 5, .012, 0, .013); bolaMao(U, 6, D, 11, .012, .004, .017); bolaMao(U, 7, L, 11, .012, .004, .017);
  const me = o.pose.me, pp = o.pinos, z1 = me ? me.p[2] : -.2; bolaArma(W, 0, o, 0, -.045, .0, .02); bolaArma(W, 1, o, 0, .02, -.04, .024); bolaArma(W, 2, o, pp.me.x, pp.me.y + .02, pp.me.z, .026); bolaArma(W, 3, o, 0, .03, -.11, .024); bolaArma(W, 4, o, 0, -.075, .02, .019); bolaArma(W, 5, o, pp.me.x, pp.me.y + .02, pp.me.z - .05, .024); bolaArma(W, 6, o, pp.me.x, pp.me.y + .02, pp.me.z + .05, .024); bolaArma(W, 7, o, 0, .035, .03, .02);
}
/* ponto da arma no mundo, onde o olho o ve: corrige a diferenca entre o campo de visao da arma e o da camera */
function ponto(n, v) { const c = J.camera; if (!atual || !g) return v.set(.1, -.08, -.6).applyMatrix4(c.matrixWorld); v.copy(atual.pinos[n] || ZERO).applyMatrix4(atual.m.matrix); const k = Math.tan(c.fov * PI / 360) / Math.tan(es.fov * PI / 360); v.x *= k; v.y *= k; if (ARMAS[J.eu?.arma]?.luneta && J.eu.ads > .93) v.set(0, -.03, -.9); return v.applyMatrix4(c.matrixWorld); }
(J.mod ??= {}).Arma1p = Arma1p;
