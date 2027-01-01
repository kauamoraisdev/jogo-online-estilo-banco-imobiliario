/* Queda do soldado: parte da ultima pose da animacao e segue com fisica simples propria (20 pontos ligados por distancias, com limites de junta e colisao com o mapa). So visual. Dono: mz-arte-corpo.
   Queda.nova(c, a, morte, esqueleto) · Queda.passo(c, a, dt, dist) -> 0..1 de sumico (1 = nao desenha) · Queda.solta(c). c.queda = { m (matriz do corpo), centro (local), chao (mundo), mudou, ativa }.
   Anda no maximo 2,5 s e congela; congelada nao custa nada. No maximo 3 (Economico) ou 6 fisicas ao mesmo tempo: quem passar disso, ou cair muito longe, usa uma queda pronta (gravada em prontas()).
   Nao existe para o jogo: nao entra em Mundo nem em `partes`, entao nunca bloqueia passagem, tiro ou visao. */
import * as THREE from 'three';
import { J, V, lim, suave } from './base.js';
import { ARMAS, RENASCE } from './config.js';
import { Mundo } from './mundo.js';
import { Partida } from './partida.js';
import { Q } from './render.js';
const H = 1 / 60, FIM = 2.5, { sin, cos, min, max, hypot, sqrt, abs, PI } = Math, onda = (a, b, t) => { t = lim((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* pontos: nome do osso, raio, peso inverso */
const PT = [['cab', .105, 1], ['pesc', .085, .7], ['braE', .085, .6], ['braD', .085, .6], ['anteE', .05, 1.1], ['anteD', .05, 1.1], ['maoE', .045, 1.4], ['maoD', .045, 1.4], ['coxaE', .11, .5], ['coxaD', .11, .5], ['pernaE', .065, .9], ['pernaD', .065, .9], ['peE', .055, 1.2], ['peD', .055, 1.2], ['dedoE', .03, 1.6], ['dedoD', .03, 1.6], ['arma', .03, .9], ['boca', .025, .9], ['costas', .10, .7], ['peito', .10, .7]];
const NP = PT.length, CAB = 0, PES = 1, AR = 16, BO = 17, CO = 18, PE = 19;
/* ligacoes [a, b, minimo, maximo, forca]: minimo/maximo multiplicam o comprimento de repouso (ou em metros quando a forca e negativa) */
const LIG = [[2, 4], [4, 6], [3, 5], [5, 7], [8, 10], [10, 12], [9, 11], [11, 13], [12, 14], [13, 15], [8, 9], [2, 3], [1, 2], [1, 3], [0, 1], [CO, PE], [CO, 2], [CO, 3], [PE, 2], [PE, 3], [CO, 1], [PE, 1]].map(x => [...x, 1, 1, 1]);
LIG.push([2, 8, .86, 1.03, .7], [3, 9, .86, 1.03, .7], [2, 9, .88, 1.05, .6], [3, 8, .88, 1.05, .6], [1, 8, .86, 1.02, .7], [1, 9, .86, 1.02, .7], [CO, 8, .88, 1.08, .6], [CO, 9, .88, 1.08, .6], [PE, 8, .84, 1.06, .6], [PE, 9, .84, 1.06, .6], [0, 2, .82, 1.14, .8], [0, 3, .82, 1.14, .8], [0, PE, .72, 1.25, .8], [0, CO, .72, 1.25, .8]);
const LIM = [[2, 6, .17, 9], [3, 7, .17, 9], [8, 12, .30, 9], [9, 13, .30, 9], [10, 14, .42, .545], [11, 15, .42, .545], [10, 11, .15, .60], [12, 13, .13, .92], [14, 15, .10, 9], [4, 3, .24, 9], [5, 2, .24, 9], [10, 2, .36, 9], [11, 3, .36, 9], [10, 3, .36, 9], [11, 2, .36, 9], [0, 10, .28, 9], [0, 11, .28, 9], [6, PE, .16, 9], [7, PE, .16, 9], [6, CO, .16, 9], [7, CO, .16, 9], [4, CO, .16, 9], [5, CO, .16, 9], [6, 0, .16, 9], [7, 0, .16, 9], [12, 9, .24, 9], [13, 8, .24, 9]];
/* musculo que ainda segura a pose no comeco e vai soltando (os 6 primeiros sao dos bracos: soltam antes) */
const MUS = [[6, 3], [7, 2], [6, 8], [7, 9], [4, 8], [5, 9], [10, 9], [11, 8], [12, 8], [13, 9], [10, 2], [11, 3], [12, 13]];
/* corpo solto nao fica encolhido: distancia para onde as pernas e os bracos se abrem devagar [a, b, metros, quanto varia] */
const ABRE = [[8, 12, .74, .16], [9, 13, .74, .16], [2, 10, .74, .12], [3, 11, .74, .12], [6, 2, .44, .10], [7, 3, .44, .10], [6, 9, .52, .22], [7, 8, .52, .22], [12, 13, .30, .14], [0, 8, .68, .02], [0, 9, .68, .02], [0, 12, 1.42, .12], [0, 13, 1.42, .12]];
let rep = null, ativas = 0, X = null, prontas = null; const t1 = V(), t2 = V(), t3 = V(), ex = V(), ey = V(), ez = V(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), BAIXO = V(0, -1, 0), UM = V(1, 0, 0), polo = V(), P = Array.from({ length: NP }, () => V());
let base0 = null; // giro inverso de repouso do pe
function repouso(e) { X = e; const r = n => e.REP[e.O[n]], pt = PT.map(([n]) => n === 'cab' ? r('cab').clone().add(V(0, .098, -.006)) : n === 'costas' ? V(0, 1.27, .10) : n === 'peito' ? V(0, 1.24, -.09) : n === 'arma' || n === 'boca' ? V() : r(n).clone()); rep = LIG.map(([a, b]) => pt[a].distanceTo(pt[b])); base0 = { E: e.base(new THREE.Quaternion(), e.OFF[e.O.dedoE], UM).invert(), D: e.base(new THREE.Quaternion(), e.OFF[e.O.dedoD], UM).invert() }; }
const novaBase = () => ({ x: new Float64Array(NP * 3), b: new Float64Array(NP * 3), a: new Float64Array(NP * 3), pl: new Float64Array(NP * 16), raio: PT.map(p => p[1]), polo: [V(), V(), V(), V()], mus: new Float64Array(MUS.length), abre: new Float64Array(ABRE.length), y0: 0, tx: 0, tz: 0, cede: [1, 1] });
const raio = (o, d, m) => Mundo.pronto ? Mundo.raio(o, d, m) : null;
/* planos por perto de cada ponto (0 = chao, 1 = para onde vai), refeitos a cada poucos passos */
function plano(s, i, k, dx, dy, dz, lim2) { const o = i * 16 + k * 8, p = i * 3; t1.set(s.x[p], s.x[p + 1] + (k ? 0 : .28), s.x[p + 2]); t2.set(dx, dy, dz); let h = s.chato ? (k ? null : { n: CIMA, p: t3.set(t1.x, s.chato, t1.z) }) : raio(t1, t2, lim2); if (h && !k && h.n.y < .5) h = null; const w = s.pl; if (!h) { w[o + 7] = 0; return; } w[o] = h.n.x; w[o + 1] = h.n.y; w[o + 2] = h.n.z; w[o + 3] = h.p.x; w[o + 4] = h.p.y; w[o + 5] = h.p.z; w[o + 7] = 1; }
const CIMA = V(0, 1, 0);
function colide(s, i) {
  const x = s.x, a = s.a, p = i * 3, r = s.raio[i], w = s.pl; for (let k = 0; k < 2; k++) { const o = i * 16 + k * 8; if (!w[o + 7]) continue; const nx = w[o], ny = w[o + 1], nz = w[o + 2], dx = x[p] - w[o + 3], dy = x[p + 1] - w[o + 4], dz = x[p + 2] - w[o + 5], d = dx * nx + dy * ny + dz * nz; if (d >= r || d < -.5) continue; const lx = dx - nx * d, ly = dy - ny * d, lz = dz - nz * d; if (lx * lx + ly * ly + lz * lz > .3) continue; const e = r - d; x[p] += nx * e; x[p + 1] += ny * e; x[p + 2] += nz * e;
    /* atrito: segura o que desliza; quase nao quica */
    let vx = x[p] - a[p], vy = x[p + 1] - a[p + 1], vz = x[p + 2] - a[p + 2]; const vn = vx * nx + vy * ny + vz * nz; vx -= nx * vn; vy -= ny * vn; vz -= nz * vn; const at = i >= 14 && i < 18 ? .80 : .62; a[p] = x[p] - vx * at; a[p + 1] = x[p + 1] - vy * at; a[p + 2] = x[p + 2] - vz * at; }
}
function liga(x, a, b, mn, mx, f) { const i = a * 3, j = b * 3; let dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2]; const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; if (d >= mn && d <= mx) return; const al = d < mn ? mn : mx, wa = PT[a][2], wb = PT[b][2], k = (d - al) / d / (wa + wb) * f; dx *= k; dy *= k; dz *= k; x[i] += dx * wa; x[i + 1] += dy * wa; x[i + 2] += dz * wa; x[j] -= dx * wb; x[j + 1] -= dy * wb; x[j + 2] -= dz * wb; }
/* pescoco: a cabeca fica dentro de um cone em volta da linha do peito */
function pescoco(s) { const x = s.x; pega(x, PES, t1); for (let k = 0; k < 3; k++) t2.setComponent(k, x[3 + k] - (x[24 + k] + x[27 + k]) / 2); t2.normalize(); for (let k = 0; k < 3; k++) t3.setComponent(k, x[CO * 3 + k] - x[PE * 3 + k]); t3.normalize(); t2.addScaledVector(t3, -.16).normalize(); pega(x, CAB, t3).sub(t1); const l = t3.length() || 1, c = t3.dot(t2) / l; if (c > .80) return; t3.addScaledVector(t2, -c * l).normalize(); const e = l * .80, f = l * .6; for (let k = 0; k < 3; k++) x[k] += (t1.getComponent(k) + t2.getComponent(k) * e + t3.getComponent(k) * f - x[k]) * .6; }
const pega = (x, i, v) => v.set(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]);
/* joelho so dobra para a frente do corpo */
function joelho(s, h, j, t, fr, cima) { const x = s.x; pega(x, h, t1); pega(x, t, t2).sub(t1); const l = t2.length() || 1; t2.divideScalar(l); pega(x, j, t3).sub(t1); t3.addScaledVector(t2, -t3.dot(t2)); q1.setFromUnitVectors(ey.copy(cima).negate(), t2); ez.copy(fr).applyQuaternion(q1); const e = t3.dot(ez) - .012; if (e < 0) { x[j * 3] -= ez.x * e * .8; x[j * 3 + 1] -= ez.y * e * .8; x[j * 3 + 2] -= ez.z * e * .8; for (const k of [h, t]) { x[k * 3] += ez.x * e * .15; x[k * 3 + 1] += ez.y * e * .15; x[k * 3 + 2] += ez.z * e * .15; } } }
function passoFis(s, t) {
  const x = s.x, a = s.a, freio = t > 1.5 ? .94 : .988, fr = s.fr, cima = s.cima;
  /* frente e cima da bacia agora */
  for (let k = 0; k < 3; k++) { ex.setComponent(k, x[27 + k] - x[24 + k]); ey.setComponent(k, x[3 + k] - (x[24 + k] + x[27 + k]) / 2); } ey.normalize(); ex.addScaledVector(ey, -ex.dot(ey)).normalize(); fr.crossVectors(ey, ex); cima.copy(ey);
  const cede = 11 * onda(.02, .12, t) * (1 - onda(.3, .5, t)); if (s.n % 4 === 0 || s.n < 2) for (let i = 0; i < NP; i++) { const p = i * 3, vx = (x[p] - a[p]) * 60, vy = (x[p + 1] - a[p + 1]) * 60, vz = (x[p + 2] - a[p + 2]) * 60; plano(s, i, 0, 0, -1, 0, 1.9); let l = hypot(vx, vz), dx = vx, dy = vy * .5, dz = vz; if (l < .3) { dx = x[p] - (x[24] + x[27]) / 2; dy = 0; dz = x[p + 2] - (x[26] + x[29]) / 2; } l = hypot(dx, dy, dz) || 1; if (l > .02) plano(s, i, 1, dx / l, dy / l, dz / l, .55 + hypot(vx, vy, vz) * .07); }
  s.n++; let mexe = 0; for (let i = 0; i < NP; i++) { const p = i * 3; for (let k = 0; k < 3; k++) { const v = (x[p + k] - a[p + k]) * freio; a[p + k] = x[p + k]; x[p + k] += lim(v, -.16, .16); } x[p + 1] -= 9.8 * H * H; if (i === 10 || i === 11) { const q = cede * s.cede[i - 10] * H * H; x[p] += fr.x * q; x[p + 2] += fr.z * q; } }
  const mus = .30 * (1 - onda(.12, .5, t)), musB = .22 * (1 - onda(.03, .22, t)), chao = s.pl[8 * 16 + 7] ? s.pl[8 * 16 + 4] : s.y0, alt = (x[CO * 3 + 1] + x[PE * 3 + 1]) / 2 - chao, ab = .14 * onda(.15, .7, t) * (1 - onda(.34, .62, alt));
  /* sentado ou ajoelhado nao fica: o tronco tomba para o lado em que ja ia */
  const tb = 7 * onda(.25, .6, t) * onda(.28, .5, x[PES * 3 + 1] - (x[25] + x[28]) / 2) * H * H; if (tb > 1e-5) { let dx = x[3] - (x[24] + x[27]) / 2, dz = x[5] - (x[26] + x[29]) / 2, l = hypot(dx, dz); if (l < .06) { dx += s.tx * .1; dz += s.tz * .1; l = hypot(dx, dz) || 1; } for (const i of [0, 1, 2, 3, CO, PE]) { x[i * 3] += dx / l * tb; x[i * 3 + 2] += dz / l * tb; } } for (let n = 0; n < 7; n++) {
    if (mus > .01 && n < 3) for (let i = 0; i < MUS.length; i++) liga(x, MUS[i][0], MUS[i][1], s.mus[i], s.mus[i], i < 6 ? musB : mus); if (ab > .001 && n < 4) for (let i = 0; i < ABRE.length; i++) if (i < 4 || i > 7 || x[ABRE[i][0] * 3 + 1] - chao < .3) liga(x, ABRE[i][0], ABRE[i][1], s.abre[i], 9, i > 3 && i < 8 ? ab * .5 : ab); for (let i = 0; i < LIG.length; i++) { const l = LIG[i]; liga(x, l[0], l[1], rep[i] * l[2], rep[i] * l[3], l[4]); } for (const l of LIM) liga(x, l[0], l[1], l[2], l[3], .8); liga(x, AR, BO, s.la, s.la, 1); if (n % 2) { pescoco(s); joelho(s, 8, 10, 12, fr, cima); joelho(s, 9, 11, 13, fr, cima); } for (let i = 0; i < NP; i++) colide(s, i);
  }
  for (let i = 0; i < 16; i++) { const p = i * 3; mexe = max(mexe, abs(x[p] - s.b[p]) + abs(x[p + 1] - s.b[p + 1]) + abs(x[p + 2] - s.b[p + 2])); } return mexe * 60;
}
/* empurrao da bala por regiao */
function empurra(s, a, mo, sem) {
  const w = ARMAS[mo.arma], ex2 = mo.arma === 'granada' || mo.arma === 'frag', F = ex2 ? 1.55 : { escopeta: 1.5, sniper: 1.45, smg: .85, pistola: .9, faca: .6, apoio: 1.1 }[w?.tipo] ?? 1, d = t1; if (mo.dir && mo.dir.lengthSq() > .01) d.copy(mo.dir).normalize(); else d.set(sin(a.yaw) * .4, 0, cos(a.yaw) * .4); d.y = ex2 ? .5 : lim(d.y, -.3, .4) + .12;
  const V0 = new Array(NP).fill(0), poe = (l, v) => l.forEach(i => V0[i] = v), dir = d.x * cos(a.yaw) - d.z * sin(a.yaw); if (mo.parte === 'cabeca') { poe([2, 3, CO, PE], 1.1); poe([PES], 2); poe([CAB], 3.4); poe([8, 9], .1); } else if (mo.parte === 'perna') { poe([sem > 0 ? 10 : 11], 2.6); poe([sem > 0 ? 12 : 13], 2); poe([8, 9], .7); poe([2, 3, 1, 0], -.2); } else { poe([1, 2, 3, CO, PE], 2.1); poe([CAB], 1.2); poe([8, 9], .9); V0[sem > 0 ? 2 : 3] += .9; } if (ex2) for (let i = 0; i < 16; i++) V0[i] = 1.6 + .5 * V0[i];
  const vx = lim(a.vel.x, -6, 6) * .85, vz = lim(a.vel.z, -6, 6) * .85, vy = lim(a.vel.y || 0, -6, 4) * .7; for (let i = 0; i < NP; i++) { const p = i * 3, f = V0[i] * F; s.a[p] = s.x[p] - (vx + d.x * f) * H; s.a[p + 1] = s.x[p + 1] - (vy + d.y * f) * H; s.a[p + 2] = s.x[p + 2] - (vz + d.z * f) * H; }
  /* cada queda e de um jeito: um joelho cede antes, o corpo gira um pouco, pernas e bracos param em lugares diferentes */
  s.y0 = a.vis.y; s.tx = d.x + (Math.random() - .5) * .8; s.tz = d.z + (Math.random() - .5) * .8;
  const R = Math.random, gy = (R() - .5) * 3.4 + (mo.parte === 'tronco' ? sem * .5 : 0), cx = (s.x[24] + s.x[27]) / 2, cz = (s.x[26] + s.x[29]) / 2, k = R(); s.cede[0] = .25 + 1.3 * k; s.cede[1] = .25 + 1.3 * (1 - k);
  for (let i = 0; i < 16; i++) { const p = i * 3, h = lim(s.x[p + 1] - a.vis.y, 0, 1.6) / 1.6; s.a[p] -= (s.x[p + 2] - cz) * gy * h * H; s.a[p + 2] += (s.x[p] - cx) * gy * h * H; }
  for (let i = 0; i < 2; i++) { const l = R() - .5; for (const p of [6 + i, 4 + i]) { const f = (i ? 1 : -1) * (1.2 + l) * H * (p > 5 ? 1.2 : .6); s.a[p * 3] -= cos(a.yaw) * f; s.a[p * 3 + 2] += sin(a.yaw) * f; } }
  for (let i = 0; i < ABRE.length; i++) s.abre[i] = ABRE[i][2] + (R() * 1.5 - 1) * ABRE[i][3];
  for (const i of [AR, BO]) { s.a[i * 3 + 1] -= .5 * H; s.a[i * 3] -= dir * .3 * H; }
}
/* pontos iniciais (mundo) da pose do soldado */
function lePose(c, a, s) {
  const { O } = X, y = a.yaw, sy = sin(y), cy = cos(y), poe = (i, p) => { s.x[i * 3] = a.vis.x + p.x * cy + p.z * sy; s.x[i * 3 + 1] = a.vis.y + p.y; s.x[i * 3 + 2] = a.vis.z + p.z * cy - p.x * sy; };
  PT.forEach(([n], i) => { if (n === 'cab') t1.set(0, .098, -.006).applyQuaternion(c.G[O.cab]).add(c.P[O.cab]); else if (n === 'costas') t1.set(0, 1.27, .10).sub(X.REP[O.esp2]).applyQuaternion(c.G[O.esp2]).add(c.P[O.esp2]); else if (n === 'peito') t1.set(0, 1.24, -.09).sub(X.REP[O.esp2]).applyQuaternion(c.G[O.esp2]).add(c.P[O.esp2]); else if (n === 'arma') t1.copy(c.W.p); else if (n === 'boca') { const b = c.arma?.userData.pinos?.boca; t1.set(0, 0, b ? min(-.12, b.z) : -.4).applyQuaternion(c.W.q).add(c.W.p); } else t1.copy(c.P[O[n]]); poe(i, t1); });
  s.la = hypot(s.x[48] - s.x[51], s.x[49] - s.x[52], s.x[50] - s.x[53]); if (c.op > 2) s.raio[CO] = .19; // com mochila deita mais alto
  /* o que ja estava do outro lado de uma parede volta para o lado do corpo */
  if (!s.chato) { t3.set(a.vis.x, a.vis.y + 1 - .4 * a.ag, a.vis.z); const o = V().copy(t3), d = V(); for (let i = 0; i < NP; i++) { pega(s.x, i, d).sub(o); const l = d.length(); if (l < .05) continue; d.divideScalar(l); const h = raio(o, d, l + s.raio[i]); if (h && h.n.y < .6) { const k = max(.02, h.dist - s.raio[i] - .01); s.x[i * 3] = o.x + d.x * k; s.x[i * 3 + 1] = o.y + d.y * k; s.x[i * 3 + 2] = o.z + d.z * k; } } }
  for (let i = 0; i < MUS.length; i++) { const [p, q] = MUS[i]; s.mus[i] = hypot(s.x[p * 3] - s.x[q * 3], s.x[p * 3 + 1] - s.x[q * 3 + 1], s.x[p * 3 + 2] - s.x[q * 3 + 2]); }
}
/* pontos -> ossos (no espaco do corpo parado no lugar da morte) */
function monta(c, q, f, t) {
  const s = q.s, { O, L, fk, ik, base } = X, G = c.G, R = c.P, sy = sin(q.y), cy = cos(q.y); for (let i = 0; i < NP; i++) { const p = i * 3, x = s.b[p] + (s.x[p] - s.b[p]) * f - q.p.x, y = s.b[p + 1] + (s.x[p + 1] - s.b[p + 1]) * f - q.p.y, z = s.b[p + 2] + (s.x[p + 2] - s.b[p + 2]) * f - q.p.z; P[i].set(x * cy - z * sy, y, z * cy + x * sy); }
  t1.addVectors(P[8], P[9]).multiplyScalar(.5); ey.subVectors(P[1], t1).normalize(); ex.subVectors(P[9], P[8]); ex.addScaledVector(ey, -ex.dot(ey)).normalize(); ez.crossVectors(ex, ey); G[0].setFromRotationMatrix(m4.makeBasis(ex, ey, ez)); R[0].copy(t1);
  /* peito: ombros + a linha costas-peito, que nao deixa virar do avesso */
  ex.subVectors(P[3], P[2]); ez.subVectors(P[CO], P[PE]).normalize(); ex.addScaledVector(ey, -ex.dot(ey)).normalize(); t2.crossVectors(ex, ey); t2.lerp(ez, .35).normalize(); ey.crossVectors(t2, ex).normalize(); ez.crossVectors(ex, ey); q1.setFromRotationMatrix(m4.makeBasis(ex, ey, ez));
  const e = O.esp0; for (let j = 0; j < 3; j++) { G[e + j].copy(G[0]).slerp(q1, (j + 1) / 3); fk(c, e + j); } q2.copy(q1);
  t2.set(0, .164, -.026).applyQuaternion(q2).normalize(); t3.subVectors(P[0], P[1]).normalize(); const cr = q3.setFromUnitVectors(t2, t3); const an = 2 * Math.acos(min(1, abs(cr.w))); if (an > .7) cr.slerp(q1.identity(), 1 - .7 / an); G[O.pesc].copy(q2).premultiply(q1.identity().slerp(cr, .5)); fk(c, O.pesc); G[O.cab].copy(q2).premultiply(cr); fk(c, O.cab); G[O.mochila].copy(G[O.esp2]); fk(c, O.mochila);
  let k = 0; for (const l of 'ED') { const d = l === 'D' ? 1 : 0, cl = O['clav' + l], br = O['bra' + l], an2 = O['ante' + l], mao = O['mao' + l], tc = O['torc' + l]; G[cl].copy(G[O.esp2]).multiply(q.cl[d]); fk(c, cl); fk(c, br); acha(s.polo[k], P[2 + d], P[4 + d], P[6 + d]); ik(c, br, an2, mao, P[6 + d], s.polo[k++], L['b' + l]); const v = onda(0, .4, t); G[mao].copy(q.rel[d]).slerp(q1.identity(), v).premultiply(G[an2]); G[tc].copy(G[an2]); R[tc].copy(X.OFF[tc]).applyQuaternion(G[an2]).add(R[an2]); const eixo = L['m' + l].eixo; for (const [n, p, a] of [['ind0', mao, .35], ['ind1', O['ind0' + l], .45], ['ded0', mao, .5], ['ded1', O['ded0' + l], .6], ['pol0', mao, .1], ['pol1', O['pol0' + l], .15]]) { const i = O[n + l]; G[i].copy(G[p]).multiply(q1.setFromAxisAngle(eixo, a)); fk(c, i); }
    const cx = O['coxa' + l], jo = O['perna' + l], pe = O['pe' + l], de = O['dedo' + l]; fk(c, cx); acha(s.polo[k], P[8 + d], P[10 + d], P[12 + d]); ik(c, cx, jo, pe, P[12 + d], s.polo[k++], L['p' + l]); t1.subVectors(P[14 + d], P[12 + d]); t2.set(1, 0, 0).applyQuaternion(G[jo]); base(G[pe], t1, t2).multiply(base0[l]); fk(c, de); G[de].copy(G[pe]); }
  /* arma no chao: deita de lado */
  if (c.arma) { t1.subVectors(P[BO], P[AR]).normalize(); t2.set(0, 1, 0).applyQuaternion(q.wq); ex.crossVectors(CIMA, t1); if (ex.lengthSq() < .01) ex.set(1, 0, 0); ex.normalize(); const v = onda(.1, .55, t); t2.lerp(ex, v); t2.addScaledVector(t1, -t2.dot(t1)).normalize(); ez.copy(t1).negate(); ex.crossVectors(t2, ez); const o = c.arma; q1.setFromAxisAngle(CIMA, q.y); o.quaternion.copy(q1).multiply(q2.setFromRotationMatrix(m4.makeBasis(ex, t2, ez))); o.position.copy(P[AR]).applyQuaternion(q1).add(q.p); }
  q.centro.copy(R[0]).lerp(P[1], .5); q.chao.set((s.x[24] + s.x[27] + s.x[3]) / 3, 0, (s.x[26] + s.x[29] + s.x[5]) / 3); q.chao.y = s.pl[8 * 16 + 7] ? s.pl[8 * 16 + 4] : q.p.y;
}
function acha(o, a, b, c) { t1.subVectors(c, a); const l = t1.length() || 1; t1.divideScalar(l); t2.subVectors(b, a); t2.addScaledVector(t1, -t2.dot(t1)); const n = t2.length(); if (n > .004) { t2.divideScalar(n); if (o.lengthSq() < .1) o.copy(t2); else o.lerp(t2, min(1, n * 12)).normalize(); } else if (o.lengthSq() < .1) o.set(0, 0, -1); }
export const Queda = {
  get ativas() { return ativas; },
  nova(c, a, mo, e, longe) {
    if (!rep) repouso(e); const s = novaBase(), q = { a, y: a.yaw, p: a.vis.clone(), m: new THREE.Matrix4().makeRotationY(a.yaw).setPosition(a.vis), centro: V(0, .6, 0), chao: a.vis.clone(), mudou: true, t: 0, ac: 0, ativa: true, quieto: 0, s, wq: c.W.q.clone(), rel: ['E', 'D'].map(l => c.G[e.O['ante' + l]].clone().invert().multiply(c.G[e.O['mao' + l]])), cl: ['E', 'D'].map(l => c.G[e.O.esp2].clone().invert().multiply(c.G[e.O['clav' + l]])) };
    s.fr = V(); s.cima = V(0, 1, 0); s.n = 0; lePose(c, a, s); s.b.set(s.x); empurra(s, a, mo, c.sem % 2 > 1 ? 1 : -1); const teto = Q.fps <= 30 ? 3 : 6; if ((ativas >= teto || longe) && prontas) { q.pronta = prontas[(mo.dir && -(mo.dir.x * sin(a.yaw) + mo.dir.z * cos(a.yaw)) > .2) ? 1 : 0]; q.ini = s.x.slice(); } else ativas++; q.conta = !q.pronta; return q;
  },
  passo(c, a, dt) {
    const q = c.queda, s = q.s, t = J.t - a.tMorte; q.mudou = false;
    if (q.ativa) { q.t += dt; q.mudou = true; if (q.pronta) this.gravada(c, q); else { q.ac = min(q.ac + dt, H * 4); while (q.ac >= H) { q.ac -= H; s.b.set(s.x); const v = passoFis(s, q.t); q.quieto = v < .08 ? q.quieto + 1 : 0; } monta(c, q, q.ac / H, q.t); if (q.t > FIM || (q.quieto > 14 && q.t > 1.1)) this.para(q); } }
    return Partida.int || Partida.modo === 'treino' && Partida.fase !== 'jogando' ? 0 : lim((t - (RENASCE - .75)) / .55, 0, 1);
  },
  /* queda pronta: leva cada ponto da pose de agora ate a posicao final gravada, com o chao do lugar */
  gravada(c, q) { const s = q.s, g = q.pronta, f = lim(q.t / .8, 0, 1), k = f * f * (3 - 2 * f), sy = sin(q.y), cy = cos(q.y); s.b.set(s.x); for (let i = 0; i < NP; i++) { const p = i * 3, gx = q.p.x + g[p] * cy + g[p + 2] * sy, gz = q.p.z + g[p + 2] * cy - g[p] * sy; s.x[p] = q.ini[p] + (gx - q.ini[p]) * k; s.x[p + 1] = q.ini[p + 1] + (q.p.y + g[p + 1] - q.ini[p + 1]) * f * f; s.x[p + 2] = q.ini[p + 2] + (gz - q.ini[p + 2]) * k; } for (const l of LIG) liga(s.x, l[0], l[1], rep[LIG.indexOf(l)] * l[2], rep[LIG.indexOf(l)] * l[3], 1); monta(c, q, 1, q.t); if (f >= 1) this.para(q); },
  para(q) { if (!q.ativa) return; q.ativa = false; if (q.conta) ativas--; },
  solta(c) { if (c.queda) this.para(c.queda); c.queda = null; },
  /* grava duas quedas em chao plano (para tras e para a frente) para o caso de muitas ao mesmo tempo. c = soldado qualquer ja posado em (0,0,0) */
  grava(c, a, e) { if (!rep) repouso(e); prontas = [1, -1].map(k => { const s = novaBase(); s.chato = 1e-9; s.fr = V(); s.cima = V(0, 1, 0); s.n = 0; lePose(c, a, s); empurra(s, a, { dir: V(sin(a.yaw) * k, 0, cos(a.yaw) * k), parte: 'tronco', arma: 'serra4' }, 1); for (let i = 0; i < 130; i++) { s.b.set(s.x); passoFis(s, i / 60); } return s.x.slice(); }); }
};
