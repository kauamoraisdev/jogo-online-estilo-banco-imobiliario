/* Soldados vistos de fora: modelo, luz e animacao por camadas. Dono: mz-arte-corpo.
   SO VISUAL: a regra (acerto, mira, tempo) vem de atores.js; aqui o desenho e que se ajusta a `partes(a)`: a cabeca e o tronco desenhados sao postos dentro das capsulas por conta (a bacia sai dai).
   O QUE EXPORTA
   . Corpo.boca(a, v) / Corpo.janela(a, v): ponta do cano / janela de ejecao no mundo, dos pinos da arma que o soldado segura (valem em qualquer distancia).
   . Corpo.mao(a, lado, v): punho desenhado ('E' | 'D') no mundo. · Corpo.operador(a) -> 0..5. · Corpo.osso = {nome: indice}.
   . Corpo.vitrine(time, n = 0, arma = 'serra4', skin = '') -> Object3D (metros, pes em y 0, frente = -Z): soldado parado, respirando, arma cruzada no peito, para a tela inicial. Ponha na sua cena (com ou sem 1 DirectionalLight),
       chame .userData.passo(dt) por quadro e .userData.solta() ao sair. .userData.estudio({amb: 6 x [r,g,b], sol}) muda a luz; .userData.pose({porte, pitch, yaw, ag, ads}) muda a postura. Devolve null antes de Corpo.inicia().
   ESPACO: x direita, y cima, -z frente; repouso = giro zero em todos os ossos. Dados: dados/soldados/anim.json (esqueleto + passadas capturadas) e <op>.glb (3 niveis de detalhe).
   DESENHO: 1 chamada por soldado + 1 pela arma; os ossos de todos ficam em UMA textura (1 linha por soldado, 1 envio por quadro). Longe ou fora da tela a pose e refeita menos vezes; a posicao anda sempre.
   PE: fase da passada = a.pe + a.passoD (o mesmo contador do som). No apoio a ponta do pe fica presa no chao do mundo; o que sobra vira um desvio que some no ar. */
import * as THREE from 'three';
import { E, J, V, lim, mix, suave, ang } from './base.js';
import { ARMAS, GRANADAS, RENASCE } from './config.js';
import { Mundo } from './mundo.js';
import { Mapa } from './mapa.js';
import { Q } from './render.js';
import { Partida } from './partida.js';
import { passada, partes } from './atores.js';
import { cegueira } from './combate.js';
import { gltf } from './carrega.js';
import { modeloMundo, Sonda, skinDe, pegaDet, leve } from './skins.js';
import { Queda } from './queda.js';
const D = 'dados/soldados/', OPS = ['m1', 'm2', 'm3', 'b1', 'b2', 'b3'], MAXA = 24, { PI, sin, cos, min, max, abs, hypot, sqrt, exp, atan2 } = Math;
const facil = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, onda = (a, b, t) => facil((t - a) / (b - a));
const Qt = () => new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), ypr = (q, y, p = 0, r = 0) => q.setFromEuler(eu.set(p, y, r, 'YXZ'));
/* ===== esqueleto ===== */
let NO = 0, NOME, PAI, REP, OFF, O = {}, CL = {}, L = {}, dados = null; // O.nome = indice; L = comprimentos e quadros de repouso
const m4 = new THREE.Matrix4(), e1 = V(), e2 = V(), e3 = V();
/* giro que leva (d0, n0) de repouso para (d, n): b0 = inverso do quadro de repouso */
const base = (q, d, n) => { e1.copy(d).normalize(); e3.crossVectors(e1, n).normalize(); e2.crossVectors(e3, e1); return q.setFromRotationMatrix(m4.makeBasis(e1, e2, e3)); };
function prepara(d) {
  dados = d; NOME = d.ossos; PAI = d.pais; NO = NOME.length; NOME.forEach((n, i) => O[n] = i); REP = NOME.map((_, i) => V(d.rep[i * 3], d.rep[i * 3 + 1], d.rep[i * 3 + 2])); OFF = REP.map((p, i) => PAI[i] < 0 ? p.clone() : p.clone().sub(REP[PAI[i]]));
  for (const l of 'ED') { const s = l === 'D' ? 1 : -1, r = n => REP[O[n + l]]; const perna = (a, b, c, w) => { const d1 = r(b).clone().sub(r(a)), d2 = r(c).clone().sub(r(b)), u = r(c).clone().sub(r(a)).normalize(); w.addScaledVector(u, -w.dot(u)).normalize(); const n = w.clone().cross(u); return { l1: d1.length(), l2: d2.length(), q1: base(Qt(), d1, n).invert(), q2: base(Qt(), d2, n).invert() }; };
    L['p' + l] = perna('coxa', 'perna', 'pe', V(.24 * s, 0, -.97)); const mb = r('ante').clone().sub(r('bra')); L['b' + l] = perna('bra', 'ante', 'mao', mb.addScaledVector(r('mao').clone().sub(r('bra')).normalize(), -1).sub(V()).clone());
    const f = r('ded0').clone().sub(r('mao')).normalize(), t = V(0, 0, -1); t.addScaledVector(f, -t.dot(f)).normalize(); const p = l === 'D' ? t.clone().cross(f) : f.clone().cross(t); // f = dedos, t = polegar, p = palma
    L['m' + l] = { q: base(Qt(), f, p).invert(), f, t, p, eixo: t.clone().multiplyScalar(s), pega: l === 'D' ? r('pol0').clone().add(r('ind0')).multiplyScalar(.5).sub(r('mao')) : r('ind0').clone().add(r('ded0')).multiplyScalar(.5).sub(r('mao')).multiplyScalar(.78).addScaledVector(p, .021) }; }
  /* clipes: cada fase vira uma fila de 55 numeros; giros da coluna viram desvio em volta da media (a pose base e daqui) */
  const q = Qt(), m = Qt(); for (const [nome, c] of Object.entries(d.clipes)) { const n = c.n, f = new Float32Array(n * 55); let o = 0; const poe = (a, w) => { for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) f[i * 55 + o + k] = a[i * w + k]; o += w; }, medio = a => { m.set(0, 0, 0, 0); for (let i = 0; i < n; i++) { const s = a[i * 4 + 3] < 0 ? -1 : 1; m.x += a[i * 4] * s; m.y += a[i * 4 + 1] * s; m.z += a[i * 4 + 2] * s; m.w += a[i * 4 + 3] * s; } m.normalize().invert(); const b = []; for (let i = 0; i < n; i++) { q.set(a[i * 4], a[i * 4 + 1], a[i * 4 + 2], a[i * 4 + 3]).premultiply(m); const s = q.w < 0 ? -1 : 1; b.push(q.x * s, q.y * s, q.z * s, q.w * s); } return b; }, sinal = a => { const b = a.slice(); for (let i = 0; i < n; i++) if (b[i * 4 + 3] < 0) for (let k = 0; k < 4; k++) b[i * 4 + k] *= -1; return b; };
    poe(c.bp, 3); poe(medio(c.bq), 4); for (const k of ['esp0', 'esp1', 'esp2', 'pesc', 'cab']) poe(medio(c[k]), 4); for (const l of 'ED') { poe(c['pe' + l], 3); poe(sinal(c['peq' + l]), 4); poe(sinal(c['dedo' + l]), 4); poe(c['polo' + l], 3); }
    let my = 0; for (let i = 0; i < n; i++) my += f[i * 55 + 1] / n; for (let i = 0; i < n; i++) f[i * 55 + 1] -= my; CL[nome] = { n, f, desl: c.desl, E: c.contE || [0, 1], D: c.contD || [0, 1] }; }
}
const S = new Float32Array(55), jan = { E: [0, .4], D: [.5, .9] }; // amostra misturada das passadas
function soma(c, ph, w, D) { if (w < .002) return; const n = c.n, x = (ph - Math.floor(ph)) * n, i = min(n - 1, x | 0), j = (i + 1) % n, q = x - i, a = i * 55, b = j * 55, f = c.f, e = D / c.desl; for (let k = 0; k < 55; k++) { let v = f[a + k] + (f[b + k] - f[a + k]) * q; if (k === 29 || k === 43) v *= e; S[k] += v * w; } for (const l of 'ED') { jan[l][0] += c[l][0] * w; jan[l][1] += c[l][1] * w; } }
/* ===== soldado ===== */
const cs = new Map(), livres = []; let tex, texD, geos = {}, mats = {}, molde = null, bolhas = null, frus = new THREE.Frustum(), pv = new THREE.Matrix4(), uns = null;
const nada = V(), T = { a: V(), b: V(), c: V(), d: V(), u: V(), w: V(), h: V(), alvo: V(), polo: V(), hE: V(), hD: V() }, tq = Qt(), tq2 = Qt(), tq3 = Qt(), qE = Qt(), qD = Qt(), BAIXO = V(0, -1, 0);
export const opDe = a => { let h = 0; for (const c of String(a.id)) h = h * 31 + c.charCodeAt(0) >>> 0; return a.time < 0 ? h % 6 : a.time * 3 + h % 3; };
const mola = T => ({ x: 0, v: 0, w: 1 / T, bate(p) { this.v += p * Math.E * this.w; }, anda(dt) { const c = this.v + this.w * this.x, e = exp(-this.w * dt); this.x = (this.x + c * dt) * e; this.v = (this.v - this.w * c * dt) * e; return this.x; }, zera() { this.x = this.v = 0; } });
const pe = () => ({ x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, q: Qt(), preso: false, lx: 0, lz: 0, ch: 0, chA: 0, viu: false, passo: 1, dur: .25, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, torto: 0, tc: 0 });
function novo(a, op = opDe(a)) {
  const c = { a, op, linha: livres.pop() ?? -1, G: REP.map(Qt), P: REP.map(p => p.clone()), pe: { E: pe(), D: pe() }, regime: '', mov: 0, re: false, mb: 0, yp: a.yaw, ar: 0, k: 1, inc: 0, baixa: 0, porte: 0, abaixa: 0, cego: 0, ocup: 0, fase: 0, quadros: 99, sem: (op * 1.7 + cs.size * 2.3) % 9, nasceu: true,
    m: { peito: mola(.06), giro: mola(.06), cab: mola(.05), cabY: mola(.05), rola: mola(.07), baixo: mola(.09), coice: mola(.035), sobe: mola(.05) }, W: { p: V(), q: Qt() }, W0: { p: V(), q: Qt() }, armas: new Map(), arma: null, nomeA: '', rec: null, ferr: null, tr: null, gr: null, faca: -9, tAt: -9, amb: Sonda.novo(), sol: [1, 1, 1], solA: [1, 1, 1], iSol: 0, queda: null, some: 0, nivel: 2, salto: 0 };
  if (c.linha >= 0) { c.obj = new THREE.Mesh(geos[OPS[c.op]]?.[2] || molde, matDe(c.op)); const o = c.obj; o.castShadow = true; o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(); o.customDepthMaterial = mats.sombra; o.matrixAutoUpdate = false; o.onBeforeRender = (r, s, cam, g, mt) => { const U = mt.uniforms; U.uLinha.value = c.linha; U.uAmb.value = c.amb.amb; U.uSolV.value.fromArray(c.sol); U.uSome.value = c.some; U.uVM.value.setFromMatrix4(cam.matrixWorld); U.uLuz.value = Mapa.uniforms?.uLuz?.value ?? 1.8; mt.uniformsNeedUpdate = true; }; o.onBeforeShadow = (r, ob, cam, sc, g, mt) => { mt.uniforms.uLinha.value = c.linha; mt.uniformsNeedUpdate = true; }; J.cena.add(o); }
  cs.set(a, c); return c;
}
function solta(c) { if (c.obj) { c.obj.removeFromParent(); livres.push(c.linha); } for (const g of c.armas.values()) g.userData.solta?.(); c.armas.clear(); c.gran?.removeFromParent(); if (c.queda) Queda.solta(c); cs.delete(c.a); }
const matDe = op => mats[OPS[op]] || mats.liso;
/* ===== cinematica ===== */
const fk = (c, i) => { const p = PAI[i]; return c.P[i].copy(OFF[i]).applyQuaternion(c.G[p]).add(c.P[p]); };
const local = (c, i, y, p, r) => c.G[i].copy(c.G[PAI[i]]).multiply(ypr(tq, y, p, r));
/* dois ossos: poe o fim em alvo, o meio cai para o lado de polo. devolve quanto faltou (m) */
const d1 = V(), d2 = V(), uu = V(), ww = V(), nn = V();
function ik(c, a, b, f, alvo, polo, r) {
  const p0 = c.P[a]; uu.subVectors(alvo, p0); const dist = uu.length() || 1e-5; uu.divideScalar(dist); const mx = (r.l1 + r.l2) * .9985, l = lim(dist, .12, mx), x = (r.l1 * r.l1 + l * l - r.l2 * r.l2) / (2 * l), h = sqrt(max(0, r.l1 * r.l1 - x * x));
  ww.copy(polo).addScaledVector(uu, -polo.dot(uu)); if (ww.lengthSq() < 1e-6) ww.set(0, 0, -1); ww.normalize(); c.P[b].copy(p0).addScaledVector(uu, x).addScaledVector(ww, h); c.P[f].copy(p0).addScaledVector(uu, l); nn.crossVectors(ww, uu);
  base(c.G[a], d1.subVectors(c.P[b], p0), nn).multiply(r.q1); base(c.G[b], d2.subVectors(c.P[f], c.P[b]), nn).multiply(r.q2); return max(0, dist - mx);
}
function braco(c, l, alvo, q, polo) {
  const bra = O['bra' + l], an = O['ante' + l], tc = O['torc' + l], mao = O['mao' + l], falta = ik(c, bra, an, mao, alvo, polo, L['b' + l]); c.G[mao].copy(q);
  /* o giro da mao em volta do antebraco se espalha: metade no osso de torcao */
  tq2.copy(c.G[an]).invert().multiply(q); d1.copy(OFF[mao]).normalize(); const s = tq2.x * d1.x + tq2.y * d1.y + tq2.z * d1.z; let a = 2 * atan2(s, tq2.w); if (a > PI) a -= 2 * PI; else if (a < -PI) a += 2 * PI; a = lim(a, -2.4, 2.4);
  c.G[tc].copy(c.G[an]).multiply(tq2.setFromAxisAngle(d1, a * .62)); c.G[an].multiply(tq2.setFromAxisAngle(d1, a * .18)); c.P[tc].copy(OFF[tc]).applyQuaternion(c.G[an]).add(c.P[an]); return falta;
}
function dedos(c, l, ind0, ind1, ded0, ded1, pol0, pol1, polA = 0) {
  const e = L['m' + l].eixo, m = O['mao' + l], r = (n, p, ang2) => { const i = O[n + l]; c.G[i].copy(c.G[p]).multiply(tq.setFromAxisAngle(e, ang2)); fk(c, i); return i; }; r('ind1', r('ind0', m, ind0), ind1); r('ded1', r('ded0', m, ded0), ded1);
  const i = O['pol0' + l], j = O['pol1' + l], f = L['m' + l].f, s = l === 'D' ? -1 : 1; c.G[i].copy(c.G[m]).multiply(tq.setFromAxisAngle(f, s * pol0)).multiply(tq.setFromAxisAngle(e, polA)); fk(c, i); c.G[j].copy(c.G[i]).multiply(tq.setFromAxisAngle(f, s * pol1 * .5)).multiply(tq.setFromAxisAngle(e, pol1 * .5)); fk(c, j);
}
/* giro da mao no espaco da arma: para onde vao os dedos e a palma */
const maoQ = (l, f, p) => base(Qt(), V(...f), V(...p)).multiply(L['m' + l].q); let PEGA;
function preparaPegas() {
  PEGA = { cabo: maoQ('D', [-.10, -.30, -.95], [-1, -.05, .1]), baixo: maoQ('E', [.74, .12, -.66], [.25, .95, .12]), carrega: maoQ('E', [.55, .62, -.55], [.75, -.1, .6]), bolsa: maoQ('E', [.25, -.9, .1], [.6, .1, .75]), alav: maoQ('E', [.6, .1, -.8], [.35, -.9, .2]), duas: maoQ('E', [.62, -.32, -.72], [.55, .1, .83]), ferr: maoQ('D', [-.35, .2, -.9], [-.5, -.85, .1]), faca: maoQ('D', [-.6, -.25, -.75], [-.7, .2, .68]), solta: maoQ('D', [-.1, .3, -.95], [-.95, -.1, .1]), rosto: maoQ('E', [.72, .62, -.3], [.1, .1, 1]), guarda: maoQ('E', [.25, .85, -.45], [.7, .1, .7]), aparelho: maoQ('E', [.25, .1, -.96], [.15, -.98, -.05]), alto: maoQ('D', [-.15, .75, .6], [-.3, .5, -.8]), solto: maoQ('D', [-.1, -.35, -.93], [-.4, -.85, .3]), peitoD: maoQ('D', [-.85, .25, -.4], [-.2, .2, .95]), peitoE: maoQ('E', [.85, .3, -.4], [.2, .1, .95]) };
}
/* ===== pes ===== */
const raioChao = V();
function chaoEm(x, y, z) { const h = Mundo.pronto ? Mundo.raio(raioChao.set(x, y + .55, z), BAIXO, 1.1) : null; return h && h.n.y > .5 ? h.p.y : null; }
/* alvo da ponta do pe (mundo) + giro do pe (local) para o quadro de agora */
function pes(c, a, dt, g, v, vr, fr, conta) {
  const s = sin(a.yaw), k = cos(a.yaw), vis = a.vis, ar = !a.chao && c.ar > .25, andando = !ar && c.mov > .5, reg = ar ? 'ar' : andando ? 'anda' : 'para', novoR = reg !== c.regime, giroP = ang(c.yp - a.yaw); c.regime = reg;
  /* passada */
  let ph = 0, D = 1; if (andando) { D = 2 * passada(a, v); const f = ((a.pe ? 1 : 0) + a.passoD) / 2 - hypot(a.pos.x - vis.x, a.pos.z - vis.z) / D; c.fase = f; ph = f; S.fill(0); jan.E[0] = jan.E[1] = jan.D[0] = jan.D[1] = 0; const wc = g > .5 ? 0 : onda(2.8, 5.2, v), wa = (1 - onda(1.3, 2.5, v)) * (1 - wc); if (c.re) ph = CL.trota.E[1] - f; soma(CL.anda, ph, wa, D); soma(CL.trota, ph, 1 - wa - wc, D); soma(CL.corre, ph, wc, D); ph -= Math.floor(ph); }
  let falta = 0; const mb = c.mb, hy = c.hy, mdx = -sin(c.mr), mdz = -cos(c.mr);
  for (const l of 'ED') {
    const p = c.pe[l], sg = l === 'D' ? 1 : -1, of = OFF[O['dedo' + l]], i = l === 'E' ? 27 : 41; let tx, ty, tz, prende = false; const q = tq3;
    if (andando) {
      const lado = sg * max(abs(S[i]), .055 + .05 * g), z = S[i + 2], alto = S[i + 1] * (1 - .38 * abs(sin(c.mr || 0))); ypr(q, mb * .72 + sg * -.06 - sg * .12 * g); tq.set(S[i + 3], S[i + 4], S[i + 5], S[i + 6]).normalize(); eu.setFromQuaternion(tq); const lat = abs(sin(c.mr || 0)), pit = eu.x * (c.re ? .7 : 1) * (1 - .25 * lat); q.multiply(ypr(tq, 0, pit, 0));
      T.a.copy(of).applyQuaternion(q); const lx = mdx * -z * (c.re ? -1 : 1) * 1 + cos(hy) * lado, lz = mdz * -z * (c.re ? -1 : 1) - sin(hy) * lado; const avx = lx, avz = lz; // tornozelo no referencial do corpo
      const w = jan[l], w0 = w[0], w1 = w[1], den = ph >= w0 ? ph - w0 : ph + 1 - w0; prende = den < w1 - w0; if (!prende) p.larga = false; else if (p.larga) prende = false; const bx = avx + T.a.x, bz = avz + T.a.z; tx = vis.x + bx * k + bz * s; tz = vis.z + bz * k - bx * s; ty = max(0, alto * mix(.86, 1, lim(v / 5, 0, 1)) + T.a.y + .002);
      /* chao onde o pe vai pousar */
      if (!prende && !p.larga) { const f = (den - (w1 - w0)) / (1 - (w1 - w0)); if (f > .35 && !p.viu) { p.viu = true; const e = (1 - f) * (1 - (w1 - w0)) * D / max(v, .5), h = c.nivel < 2 ? chaoEm(tx + a.vel.x * e, vis.y, tz + a.vel.z * e) : null; p.chA = h === null ? 0 : lim(h - vis.y - a.vel.y * e, -.35, .35); } } else p.viu = false; p.ch = suave(p.ch, p.chA, 16, dt); ty += vis.y + p.ch;
    } else if (ar) {
      const sobe = lim(a.vel.y / 5, -1, 1), alto = .13 + .12 * max(0, sobe) + (l === 'E' ? .13 : 0), z = l === 'E' ? -.20 : .20; ypr(q, sg * -.12, -.45 - .25 * max(0, sobe)); T.a.copy(of).applyQuaternion(q); const bx = sg * .11 + T.a.x, bz = z + T.a.z; tx = vis.x + bx * k + bz * s; tz = vis.z + bz * k - bx * s; ty = vis.y + max(.02, alto + T.a.y + .1);
    } else {
      /* parado: o pe fica plantado; troca de lugar com um passo curto quando o corpo gira, agacha ou para torto */
      const sp = sin(c.yp), kp = cos(c.yp), bx = sg * mix(.125, .135, g) + sg * .03, bz = l === 'E' ? mix(-.10, -.20, g) - .13 : mix(.13, .20, g) - .13, wx = vis.x + bx * kp + bz * sp, wz = vis.z + bz * kp - bx * sp, outro = c.pe[l === 'E' ? 'D' : 'E'], longe = hypot(p.x - wx, p.z - wz);
      if (c.nasceu) { p.preso = true; p.x = p.wx = wx; p.y = vis.y; p.z = p.wz = wz; p.yw = c.yp; p.vy = vis.y; }
      if (novoR) { p.passo = p.preso ? 1 : 0; p.dur = .2; if (!p.preso) comeca(c, p, wx, wz, vis.y); p.bx = p.preso ? p.x : wx; p.bz = p.preso ? p.z : wz; if (p.preso) p.by = p.y; p.torto = 0; }
      if (p.passo >= 1 && outro.passo >= 1 && (longe > .10 || abs(ang(p.yw - c.yp)) > .5) && (longe >= hypot(outro.x - outro.wx, outro.z - outro.wz) || longe > .10)) { p.passo = 0; p.dur = lim(.30 - longe * .35, .15, .28); comeca(c, p, wx, wz, vis.y); }
      p.wx = wx; p.wz = wz; if (p.passo < 1) { p.passo = min(1, p.passo + dt / p.dur); p.bx = suave(p.bx, wx, 10, dt); p.bz = suave(p.bz, wz, 10, dt); const f = facil(p.passo); tx = mix(p.ax, p.bx, f); tz = mix(p.az, p.bz, f); ty = mix(p.ay, p.by, f) + sin(PI * p.passo) * .075; if (p.passo >= 1) p.yw = c.yp; } else { tx = p.bx; tz = p.bz; ty = p.by; if (abs(vis.y - p.vy) > .02) { const h = chaoEm(tx, vis.y, tz); p.by = h ?? vis.y; } } if (p.passo >= 1 || p.vy === undefined) p.vy = vis.y; prende = false;
      const yw = p.passo < 1 ? c.yp : p.yw ?? c.yp, calc = (l === 'D' ? .62 * g : 0) + .22 * sin(PI * p.passo) * (p.passo < 1 ? 1 : 0); ypr(q, ang(yw - a.yaw) + (l === 'E' ? .10 : -.42 + .2 * g), -calc);
    }
    /* desvio: tudo que pula (troca de regime, pe preso) some aos poucos */
    if (c.nasceu) p.ox = p.oy = p.oz = 0; else if (novoR) { p.ox = p.x - tx; p.oy = p.y - ty; p.oz = p.z - tz; }
    if (prende) { if (!p.preso) { p.preso = true; p.lx = tx + p.ox; p.lz = tz + p.oz; p.folga = max(.20, hypot(p.ox, p.oz) + .08); } p.ox = p.lx - tx; p.oz = p.lz - tz; const d = hypot(p.ox, p.oz); if (d > p.folga) { const e = p.folga / d; p.lx = tx + p.ox * e; p.lz = tz + p.oz * e; p.ox *= e; p.oz *= e; } p.oy = suave(p.oy, 0, 22, dt); }
    else { if (reg === 'anda') p.preso = false; const e = exp(-(reg === 'para' ? 16 : 13) * dt); p.ox *= e; p.oy = p.larga ? min(.07, p.oy + dt * .9) : p.oy * e; p.oz *= e; if (reg !== 'anda') p.preso = reg === 'para' && p.passo >= 1; }
    p.x = tx + p.ox; p.y = ty + p.oy; p.z = tz + p.oz; if (c.nasceu) p.q.copy(q); else p.q.slerp(q, 1 - exp(-(reg === 'anda' ? 34 : 18) * dt));
    if (reg !== 'para') { p.yw = c.yp; p.passo = 1; p.vy = vis.y; }
  }
}
function comeca(c, p, x, z, y) { p.ax = p.x; p.ay = p.y; p.az = p.z; p.bx = x; p.bz = z; p.by = (c.nivel < 2 ? chaoEm(x, y, z) : null) ?? y; }
/* ===== pose completa ===== */
function pose(c, a, dt) {
  const t = J.t, g = a.ag, s = sin(a.yaw), k = cos(a.yaw), v = hypot(a.vel.x, a.vel.z), vr = a.vel.x * k - a.vel.z * s, fr = -a.vel.x * s - a.vel.z * k, G = c.G, P = c.P, w = ARMAS[c.arma?.userData.arma] || ARMAS[a.arma], tipo = w.tipo === 'pistola' ? 'p' : w.tipo === 'faca' ? 'f' : 'l';
  const inc = lim((fr - 3.3) / 1.6, 0, 1) * (1 - g); c.inc = suave(c.inc, inc, 18, dt); c.ar = a.chao ? suave(c.ar, 0, 14, dt) : suave(c.ar, 1, 16, dt); const quer = v > (c.mov > .5 ? .45 : .7) ? 1 : 0; c.mov = c.nasceu ? quer : quer > c.mov ? min(1, c.mov + dt * 9) : max(0, c.mov - dt * 7);
  if (v > .4) { const mu = atan2(-vr, fr); if (abs(mu) > 2.05) c.re = true; else if (abs(mu) < 1.72) c.re = false; const alvo = c.re ? ang(mu - PI) : mu; c.mb = suave(c.mb, alvo, 11, dt); c.mr = mu; } else c.mb = suave(c.mb, 0, 6, dt); if (c.nasceu) { c.yp = a.yaw; c.mr ??= 0; c.hy = 0; }
  const and = lim(v / 4.6, 0, 1) * c.mov;
  /* giro no lugar: o corpo de baixo fica e vem depois, em passos */
  if (c.mov > .5 || c.ar > .4) c.yp = a.yaw + c.mb * .5; const tor = ang(a.yaw - c.yp); if (abs(tor) > .62) c.girando = true; if (c.girando) { c.yp += tor * (1 - exp(-13 * dt)); if (abs(tor) < .06) c.girando = false; }
  c.hy = suave(c.hy, c.mov > .5 ? c.mb * .5 : ang(c.yp - a.yaw) * .75 - (tipo === 'l' ? .22 : .10) * (1 - g * .6), 14, dt); c.gv = suave(c.gv || 0, ang(a.yaw - (c.ay ?? a.yaw)) / max(dt, .004), 10, dt); c.ay = a.yaw;
  pes(c, a, dt, g, v, vr, fr);
  /* acoes */
  const ac = acao(c, a, t, dt, tipo, w), pit = lim(a.pitch + a.recP * .8, -1.45, 1.45), m = c.m, mp = m.peito.anda(dt), mg = m.giro.anda(dt), mc = m.cab.anda(dt), mcy = m.cabY.anda(dt), mr = m.rola.anda(dt), mb = m.baixo.anda(dt), co = m.coice.anda(dt), sb = m.sobe.anda(dt);
  const resp = sin(t * 1.55 + c.sem) * (1 - .6 * and), usa = c.mov > .5 ? c.mov : 0, bob = usa ? S[1] * .38 * mix(.5, 1, lim(v / 5, 0, 1)) : 0, cego = c.cego, ocup = c.ocup;
  /* coluna: giros do mundo do corpo, da bacia ate a cabeca. lean < 0 = para a frente */
  const peitoY = (tipo === 'l' ? -.42 : tipo === 'p' ? -.10 : -.25) * (1 - .55 * c.porte) * (1 - ac.solto) + ac.peitoY + mg, rolar = -lim(vr / 5.3, -1, 1) * .07 * c.mov + mr, cabP = pit * .82 - .30 * cego - .42 * ocup + mc - .04, cabY = -.30 * cego + mcy + lim(c.gv * .03, -.2, .2);
  let lean = c.lean ?? -.12; const yb = c.hy, base0 = -.06 * c.inc - .20 * g, peitoP = -.10 * c.inc - .20 * g + pit * (pit > 0 ? .30 : .26) + mp + ac.peitoP + resp * .008 - co * .5, Oc = T.c, dq = (o, f, i) => { if (usa) { tq2.set(S[o] * f, S[o + 1] * f, S[o + 2] * f, 1).normalize(); G[i].multiply(tq2); } };
  const HY = 1.682 - .5 * g - .03 * c.inc + lim(bob + mb - c.baixa, -.038, .035) /* nunca sai da capsula da cabeca */, HZ = -.055 - .09 * g - .125 * c.inc, zp = .02 + .075 * g + .02 * c.inc, HX = .028 * (c.enc || 0);
  /* rosto encostado na coronha: pescoco para a frente, cabeca deitada para a direita */
  const enc = c.enc = suave(c.enc || 0, tipo === 'l' && !c.gr ? (.45 + .55 * a.ads) * (1 - c.porte) * (1 - c.ocup) * (1 - cego) * (c.rec ? .3 : 1) : 0, 12, dt);
  for (let it = 0; it < 3; it++) {
    ypr(G[0], yb, base0 + lean * .75, rolar * .6); dq(3, .8, 0); P[0].set(0, 0, 0); const E0 = O.esp0; for (let j = 0; j < 3; j++) { const f = (j + 1) / 3, i = E0 + j; ypr(G[i], mix(yb, peitoY, f), mix(base0, peitoP, f) + lean, mix(rolar * .6, rolar, f)); dq(7 + j * 4, .45, i); fk(c, i); }
    const pc = O.pesc, cb = O.cab; ypr(G[pc], mix(peitoY, cabY, .55), mix(peitoP + lean, cabP, .5) - .12 - .40 * enc, rolar * .5 - .16 * enc); fk(c, pc); ypr(G[cb], cabY, cabP - .02 * enc, rolar * .3 - .24 * enc + .1 * cego); fk(c, cb);
    Oc.set(0, .098, -.006).applyQuaternion(G[cb]).add(P[cb]); lean += (HZ - zp - Oc.z) / max(.4, Oc.y); lean = lim(lean, -1.1, .5);
  } c.lean = lean;
  const bx = HX - Oc.x, by = HY - Oc.y, bz = HZ - Oc.z; for (const i of [0, O.esp0, O.esp1, O.esp2, O.pesc, O.cab]) { P[i].x += bx; P[i].y += by; P[i].z += bz; }
  /* mochila: atrasa um pouco no balanco */
  const mo = O.mochila; G[mo].copy(G[O.esp2]).multiply(ypr(tq, 0, usa ? S[1] * .9 : 0, 0)); fk(c, mo);
  /* pernas */
  let falta = 0; const sy = s, ky = k; for (const l of 'ED') {
    const p = c.pe[l], sg = l === 'D' ? 1 : -1, cx = O['coxa' + l], jo = O['perna' + l], tz = O['pe' + l], dd = O['dedo' + l], of = OFF[dd], dx = p.x - a.vis.x, dz = p.z - a.vis.z, lx = dx * ky - dz * sy, lz = dz * ky + dx * sy, ly = p.y - a.vis.y; fk(c, cx); const q = qE.copy(p.q), r = L['p' + l], mx = (r.l1 + r.l2) * .994;
    /* se nao alcanca, sobe o calcanhar girando na ponta do pe */
    let sob = 0; for (let n = 0; n < 5; n++) { T.a.copy(of).applyQuaternion(q); T.alvo.set(lx - T.a.x, ly - T.a.y, lz - T.a.z); const d = T.alvo.distanceTo(P[cx]); if (d <= mx || sob > .8) break; const e = lim((d - mx) * 9, .03, .3); sob += e; q.multiply(ypr(tq, 0, -e, 0)); if (n === 4 || sob > .8) { falta = max(falta, d - mx); if (p.preso && c.mov > .5 && d - mx > .004) p.larga = true; } if (sob > .34 && p.preso && c.mov > .5) p.larga = true; }
    eu.setFromQuaternion(q); const yf = eu.y, pf = eu.x; T.polo.set(-sin(yf) - sin(c.hy) + sg * (.12 + .5 * g), .12 * g, -cos(yf) - cos(c.hy)); ik(c, cx, jo, tz, T.alvo, T.polo, r); G[tz].copy(q); fk(c, dd); G[dd].copy(q).multiply(ypr(tq, 0, lim(-pf, 0, .75) * (p.y - a.vis.y - p.ch < .06 ? 1 : .3), 0));
  } c.baixa = suave(c.baixa, min(.05, falta + (c.baixa > 0 && falta === 0 ? c.baixa * .5 : falta > 0 ? c.baixa : 0)), falta > 0 ? 30 : 6, dt);
  /* arma e bracos */
  arma(c, a, t, dt, tipo, w, pit, ac, co, sb, resp, and); c.nasceu = false;
}
/* ===== o que as maos estao fazendo ===== */
const AC = { solto: 0, peitoY: 0, peitoP: 0, gran: 0 };
function acao(c, a, t, dt, tipo, w) {
  const A = AC; A.solto = A.peitoY = A.peitoP = 0; if (c.rec && (t > c.rec.t0 + c.rec.dur + .05 || a.arma !== c.rec.arma || (a.tipo !== 'remoto' && a.estado !== 'recarregando' && t > c.rec.t0 + .05))) c.rec = null; if (c.gr && t > c.gr.fim) c.gr = null; if (c.ferr && t > c.ferr.t0 + c.ferr.fim) c.ferr = null;
  const recente = t - c.tAt < .5 || a.ads > .05, corre = c.posa ?? (a.corre && a.chao && !c.gr && !c.rec && !recente && tipo !== 'f' ? 1 : 0); c.porte = suave(c.porte, corre, corre ? 7 : 16, dt); const ceg = lim(cegueira(a) * 1.6 - .5, 0, 1); c.cego = suave(c.cego, a.ads > .5 || c.gr ? 0 : ceg, ceg > c.cego ? 16 : 6, dt); c.ocup = suave(c.ocup, a.vivo && Partida.ocupado(a) ? 1 : 0, 9, dt);
  if (c.gr) { const q = c.gr, vai = q.solta ? onda(q.solta - .1, q.solta + .1, t) : 0, arma0 = onda(q.pino - .05, q.pino + .16, t); q.arma0 = arma0; q.vai = vai; A.peitoY = -.38 * arma0 * (1 - vai) + .30 * vai * (1 - onda(q.solta + .15, q.fim, t)); A.solto = onda(q.t0, q.t0 + .12, t) * (1 - (q.solta ? onda(q.solta + .2, q.fim, t) : 0)); A.peitoP = .10 * arma0 * (1 - vai) - .16 * vai * A.solto; }
  const kf = t - c.faca; if (kf < .5) { const x = onda(0, .09, kf) * (1 - onda(.09, .2, kf)); A.peitoY += -.3 * x + .45 * onda(.08, .2, kf) * (1 - onda(.24, .5, kf)); A.peitoP += -.10 * onda(.08, .2, kf) * (1 - onda(.24, .5, kf)); } return A;
}
const PO = V(.128, 1.432, -.072), W = V(), wq = Qt(), hq = Qt(), hq2 = Qt(), B1 = V(), B2 = V(), pin = V(), OLHO = V(.032, .098, -.105);
/* ponto da mao esquerda: em arma curta recua, para os dedos nao passarem da boca do cano */
const mePino = V(), empunha = (pi, tipo) => { if (!pi?.me) return nada; mePino.copy(pi.me); if (tipo === 'l' && pi.boca) mePino.z = max(mePino.z, pi.boca.z + .10); return mePino; };
const noPeito = (c, x, y, z, o) => o.set(x, y, z).sub(REP[O.esp2]).applyQuaternion(c.G[O.esp2]).add(c.P[O.esp2]);
/* punho para a mao `l` segurar o ponto p (espaco da arma) com o giro q (espaco da arma) */
function punho(l, p, q, o, oq) { oq.copy(wq).multiply(q); return o.copy(p).applyQuaternion(wq).add(W).sub(T.d.copy(L['m' + l].pega).applyQuaternion(oq)); }
function arma(c, a, t, dt, tipo, w, pit, ac, co, sb, resp, and) {
  const G = c.G, P = c.P, e2i = O.esp2, U = c.arma?.userData, pi = U?.pinos, g = a.ag;
  /* clavicula: ombros vem um pouco para a frente com a arma */
  for (const l of 'ED') { const sg = l === 'D' ? 1 : -1, i = O['clav' + l], f = tipo === 'l' ? (l === 'D' ? .10 : .30) : .24, u = (tipo === 'l' ? (l === 'D' ? .07 + .28 * (c.enc || 0) : .04 + .05 * (c.enc || 0)) : .06 + .08 * a.ads) + resp * .008; G[i].copy(G[e2i]).multiply(ypr(tq, sg * f, 0, sg * u)); fk(c, i); fk(c, O['bra' + l]); }
  /* troca: a de antes desce, a nova sobe */
  let desce = 0; if (c.tr) { const f = (t - c.tr.t0) / c.tr.dur; if (f >= 1) c.tr = null; else desce = f < .38 ? onda(0, .38, f) : 1 - onda(.38, 1, f); }
  const port = c.porte, baixa = max(desce, c.ocup, c.cego * .7), solt = ac.solto; let mira = a.ads * (1 - baixa); const olho = T.h.copy(OLHO).applyQuaternion(G[O.cab]).add(P[O.cab]);
  /* giro da arma: sempre para onde o ator mira; so sai disso quando a acao pede */
  let yw = a.recY * .8 + .62 * port * (1 - baixa) + .35 * desce, pw = pit * (1 - .8 * port) - .62 * port - 1.0 * desce - .9 * c.ocup - .5 * c.cego + sb * .10, rl = -.10 * port; const rc = c.rec; let fr = 0;
  if (rc) { const x = t - rc.t0, F = rc.f; fr = onda(0, F.inclina + .05, x) * (1 - onda(rc.dur - .32, rc.dur - .04, x)); if (tipo === 'l') { pw += fr * (.24 - pit * .55); rl += -fr * .42; yw += fr * .16; } else { pw += fr * (.38 - pit * .5); rl += -fr * .25; yw += fr * .10; } mira *= 1 - fr; }
  if (tipo === 'f') { pw = pit * .8; }
  if (solt) { yw = mix(yw, .75, solt); pw = mix(pw, -.75, solt); rl = mix(rl, -.3, solt); }
  ypr(wq, yw, lim(pw, -1.5, 1.5), rl);
  if (tipo === 'l') {
    noPeito(c, PO.x, PO.y - .05 * port - .34 * desce - .10 * c.ocup, PO.z, W); const cor = pi?.coronha?.z ?? .27; T.b.set(0, -.012, cor - .012).applyQuaternion(wq); W.sub(T.b); const pm = pi?.mira || nada; T.b.copy(pm).applyQuaternion(wq).add(W); T.a.subVectors(olho, T.b); T.u.set(0, 0, -1).applyQuaternion(wq); T.a.addScaledVector(T.u, -T.a.dot(T.u)); const q = mix(.42 * (1 - port) * (1 - baixa) * (1 - fr * .7), 1, mira) * (1 - solt); W.addScaledVector(T.a, q); W.addScaledVector(T.u, -co * .05 + fr * -.02);
    if (fr) W.y -= fr * .035;
  } else if (tipo === 'p') {
    const al = mix(mix(.40, .46, mira), .27, max(port, fr * .75)); T.u.set(0, 0, -1).applyQuaternion(ypr(tq, 0, pit)); W.copy(olho).addScaledVector(T.u, al); T.b.set(0, 1, 0).applyQuaternion(tq); W.addScaledVector(T.b, -mix(.115 + .12 * port + .07 * fr, pi?.mira?.y ?? .045, mira)); W.x += mix(.03, -.03, mira) + .03 * port; W.y -= .20 * desce + .2 * c.ocup; W.addScaledVector(T.u, -co * .06 - desce * .12);
  } else {
    const kf = t - c.faca, x1 = onda(0, .08, kf) * (1 - onda(.08, .17, kf)), x2 = onda(.08, .17, kf) * (1 - onda(.22, .48, kf)), a1 = kf < .5 ? x1 : 0, a2 = kf < .5 ? x2 : 0; noPeito(c, .17 + .20 * a1 - .26 * a2, 1.18 + .32 * a1 + .10 * a2 - .25 * desce, -.36 + .16 * a1 - .22 * a2, W); W.y += sin(pit) * .25 * a2; ypr(wq, .30 - .5 * a1 + .8 * a2, .55 + .4 * a1 - .55 * a2 + pit * .4, -.25 - .9 * a2);
  }
  W.y += resp * .003;
  /* arma na mao esquerda enquanto a direita joga a granada */
  if (solt) { noPeito(c, -.13, 1.13, -.30, B1); T.b.copy(pi?.me || nada).applyQuaternion(wq); B1.sub(T.b); W.lerp(B1, solt); }
  if (c.salto > .01) { W.lerp(c.W0.p, c.salto); wq.slerp(c.W0.q, c.salto); c.salto *= exp(-15 * dt); } c.W.p.copy(W); c.W.q.copy(wq);
  /* mao direita */
  const hD = T.hD, hE = T.hE; let curlD = 0; punho('D', pi?.md || nada, tipo === 'f' ? PEGA.faca : PEGA.cabo, hD, qD);
  if (c.ferr && !c.ferr.bomba && !solt) { const x = t - c.ferr.t0, F = c.ferr, vai = onda(F.ini, F.abre, x) * (1 - onda(F.fecha + .02, F.fim, x)), puxa = onda(F.abre, F.ejeta, x) * (1 - onda(F.ejeta + .05, F.fecha, x)), pf = U?.piv?.ferrolho || U?.piv?.alavanca; pin.set(pf ? pf.x + .03 : .035, pf ? pf.y : .05, (pf ? pf.z : -.05) + puxa * .07); punho('D', pin, PEGA.ferr, B1, hq); hD.lerp(B1, vai); qD.slerp(hq, vai); U?.peca?.('ferrolho', 0, 0, puxa * .07); curlD = vai; } else if (c.mexeu === 'f') { U?.peca?.('ferrolho'); c.mexeu = ''; } if (c.ferr && !c.ferr.bomba) c.mexeu = 'f';
  if (c.gr) { const q = c.gr, x = t - q.t0, cint = onda(0, .12, x), peito = onda(.11, .2, x); noPeito(c, .24, .98, -.02, B1); noPeito(c, .05, 1.30, -.30, B2); B1.lerp(B2, peito); hq.copy(G[e2i]).multiply(PEGA.solto); hq2.copy(G[e2i]).multiply(PEGA.peitoD); hq.slerp(hq2, peito);
    noPeito(c, .37, 1.60, .10, B2); B1.lerp(B2, q.arma0); hq2.copy(G[e2i]).multiply(PEGA.alto); hq.slerp(hq2, q.arma0); if (q.vai) { T.u.set(-sin(0) * cos(pit), sin(pit), -cos(pit)); B2.copy(olho).addScaledVector(T.u, .42); B2.x += .16; B2.y += .10 - .55 * onda(q.solta + .06, q.solta + .26, t); B2.x -= .25 * onda(q.solta + .06, q.solta + .26, t); B1.lerp(B2, q.vai); hq2.copy(G[e2i]).multiply(PEGA.solto); hq.slerp(hq2, q.vai); } hD.lerp(B1, solt * cint); qD.slerp(hq, solt * cint); }
  T.polo.set(tipo === 'l' ? .22 + .25 * port : .35, -1, tipo === 'l' ? .30 : .15).applyQuaternion(G[e2i]); if (c.gr) T.polo.lerp(T.a.set(1, -.25, .1).applyQuaternion(G[e2i]), solt * (c.gr.arma0 || 0)); braco(c, 'D', hD, qD, T.polo);
  /* mao esquerda: presa na arma; sai para o pente, a alavanca, os olhos ou o objetivo */
  const me = empunha(pi, tipo); if (tipo === 'f') { noPeito(c, -.15, 1.27, -.33, hE); qE.copy(G[e2i]).multiply(PEGA.guarda); } else { pin.copy(me); if (c.ferr?.bomba) { const x = t - c.ferr.t0, F = c.ferr, puxa = onda(F.ini, F.ejeta, x) * (1 - onda(F.ejeta + .04, F.fecha, x)); pin.z += puxa * .085; U?.peca?.('bomba', 0, 0, puxa * .085); c.mexeu = 'b'; } else if (c.mexeu === 'b') { U?.peca?.('bomba'); c.mexeu = ''; } punho('E', pin, tipo === 'p' ? PEGA.duas : PEGA.baixo, hE, qE); }
  if (rc && tipo !== 'f') recarga(c, a, t, rc, U, hE, qE); else if (c.pente) { U?.peca?.('pente'); c.pente = false; }
  if (c.gr && !c.gr.solta) { const x = t - c.gr.t0, f = onda(.12, .2, x) * (1 - onda(c.gr.pino, c.gr.pino + .12, x)); if (f) { noPeito(c, -.03, 1.33, -.30, B1); hq.copy(G[e2i]).multiply(PEGA.peitoE); hE.lerp(B1, f); qE.slerp(hq, f); } }
  if (c.ocup > .01) { const x = t * 5.2 + c.sem; B1.set(-.07 + .05 * sin(x * .37), 1.12 - .42 * g + .012 * max(0, sin(x)), -.50); hq.copy(PEGA.aparelho); hE.lerp(B1, c.ocup); qE.slerp(hq, c.ocup); }
  if (c.cego > .01) { B1.set(.025, .135, -.19).applyQuaternion(G[O.cab]).add(P[O.cab]); hq.copy(G[O.cab]).multiply(PEGA.rosto); B1.sub(T.d.copy(L.mE.pega).applyQuaternion(hq)); hE.lerp(B1, c.cego); qE.slerp(hq, c.cego); }
  /* alcance: se o ponto fica longe demais a mao escorrega para perto da arma, sem esticar o braco */
  T.a.subVectors(hE, P[O.braE]); const al = L.bE.l1 + L.bE.l2, le = T.a.length(); if (le > al * .985 && !c.gr) { T.u.set(0, 0, 1).applyQuaternion(wq); hE.addScaledVector(T.u, min(.16, (le - al * .985) * 1.5)); }
  T.polo.set(tipo === 'l' ? -.32 : -.5, -1, .12).applyQuaternion(G[e2i]); if (c.cego > .3) T.polo.set(-1, -.35, -.2); braco(c, 'E', hE, qE, T.polo);
  /* dedos */
  const gat = t - c.tAt < .09 ? .25 : 0; if (tipo === 'f') { dedos(c, 'D', 1.15, 1.25, 1.2, 1.3, .5, .6); dedos(c, 'E', .5, .6, .6, .7, .2, .3); } else { const gm = c.gr ? solt : 0; dedos(c, 'D', mix(.42 + gat, .75, gm), mix(.55 + gat, .7, gm), mix(1.05, .8, gm), mix(1.15, .75, gm), .35, .4); if (tipo === 'l') dedos(c, 'E', .82, .80, .95, .92, .10, .30); else dedos(c, 'E', .8, .9, .85, .95, .25, .3); }
}
/* recarga pelas fases da arma: mao no pente -> cinto -> pente novo -> (vazia) ferrolho -> volta para a frente */
function recarga(c, a, t, rc, U, hE, qE) {
  const x = t - rc.t0, F = rc.f, pp = U?.piv?.pente, G = c.G; const noPente = (o, oq) => { pin.set(pp?.x ?? 0, (pp?.y ?? -.03) - .075, pp?.z ?? -.11); punho('E', pin, PEGA.carrega, o, oq); }, bolsa = (o, oq) => { noPeito(c, -.17, .98, -.17, o); oq.copy(G[O.esp2]).multiply(PEGA.bolsa); };
  if (rc.um) { const f = lim(x / rc.dur, 0, 1), vai = onda(0, .38, f) * (1 - onda(.42, .8, f)); pin.set(pp?.x ?? 0, (pp?.y ?? -.02) - .03, (pp?.z ?? -.10)); punho('E', pin, PEGA.carrega, B1, hq); hE.copy(B1); qE.copy(hq); bolsa(B1, hq); hE.lerp(B1, vai); qE.slerp(hq, vai); return; }
  noPente(B1, hq); const k1 = onda(F.inclina * .4, F.tira - .02, x); hE.lerp(B1, k1); qE.slerp(hq, k1); if (x > F.tira) { const meio = F.tira + (F.troca - F.tira) * .55, ida = onda(F.tira, meio, x) * (1 - onda(meio + .04, F.troca + .06, x)); bolsa(B2, hq2); hE.lerp(B2, ida); qE.slerp(hq2, ida); const falta = x < F.encaixa ? 1 - onda(F.troca, F.encaixa, x) : 0; if (falta && ida < .02) { T.b.set(0, -.07 * falta, 0).applyQuaternion(c.W.q); hE.add(T.b); }
    if (U?.peca) { if (ida > .02 || falta) { /* pente acompanha a mao */ T.b.copy(hE).sub(B1).applyQuaternion(tq.copy(c.W.q).invert()); if (x > meio && x < meio + .06) T.b.y -= 3; U.peca('pente', T.b.x, T.b.y, T.b.z, -.35 * ida, 0, .5 * ida); c.pente = true; } else if (c.pente) { U.peca('pente'); c.pente = false; } } }
  if (rc.seca && x > F.encaixa + .06) { const r0 = F.encaixa + .06, r1 = rc.dur - .14, m1 = mix(r0, r1, .42), m2 = mix(r0, r1, .62), pf = U?.piv?.alavanca || U?.piv?.ferrolho, k = onda(r0, m1, x) * (1 - onda(m2 + .03, r1, x)), pux = onda(m1, m2, x) * (1 - onda(m2, m2 + .07, x)); pin.set(pf ? pf.x - .02 : -.02, pf ? pf.y + .02 : .06, (pf ? pf.z : -.10) + .06 * pux); punho('E', pin, PEGA.alav, B1, hq); hE.lerp(B1, k); qE.slerp(hq, k); }
  const vol = onda(rc.dur - (rc.seca ? .2 : .34), rc.dur - .02, x); if (vol) { { const pp2 = ARMAS[a.arma].tipo === 'pistola'; punho('E', empunha(U?.pinos, pp2 ? 'p' : 'l'), pp2 ? PEGA.duas : PEGA.baixo, B1, hq); }; hE.lerp(B1, vol); qE.slerp(hq, vol); }
}
/* ===== textura dos ossos ===== */
const mm = new THREE.Matrix4();
export function escreve(c) { if (c.linha < 0) return; let o = c.linha * NO * 12; for (let i = 0; i < NO; i++) { const e = mm.makeRotationFromQuaternion(c.G[i]).elements, r = REP[i], p = c.P[i]; texD[o] = e[0]; texD[o + 1] = e[4]; texD[o + 2] = e[8]; texD[o + 3] = p.x - e[0] * r.x - e[4] * r.y - e[8] * r.z; texD[o + 4] = e[1]; texD[o + 5] = e[5]; texD[o + 6] = e[9]; texD[o + 7] = p.y - e[1] * r.x - e[5] * r.y - e[9] * r.z; texD[o + 8] = e[2]; texD[o + 9] = e[6]; texD[o + 10] = e[10]; texD[o + 11] = p.z - e[2] * r.x - e[6] * r.y - e[10] * r.z; o += 12; } tex.needsUpdate = true; }
/* ===== arma no mundo ===== */
function pegaArma(c, a) {
  const troc = c.tr && (J.t - c.tr.t0) / c.tr.dur < .38 ? c.tr.velha : a.arma, k = troc || a.arma, sk = skinDe(a, k), n = k + '|' + sk; if (c.nomeA === n) return; if (c.arma) { c.arma.visible = false; if (c.tr) { c.W0.p.copy(c.W.p); c.W0.q.copy(c.W.q); c.salto = 1; } } c.nomeA = n; let o = c.armas.get(n); if (!o) { o = modeloMundo(k, sk); o.rotation.order = 'YXZ'; c.armas.set(n, o); J.cena.add(o); } o.userData.peca?.('pente'); o.userData.peca?.('ferrolho'); o.userData.peca?.('bomba'); c.pente = false; c.mexeu = ''; c.arma = o;
}
function poeArma(c, a, ver) { const o = c.arma; if (!o) return; o.visible = ver; if (!ver) return; tq.setFromAxisAngle(CIMA, a.yaw); o.position.copy(c.W.p).applyQuaternion(tq).add(a.vis); o.quaternion.copy(tq).multiply(c.W.q);
  const q = c.gr, mostra = q && q.t0 + .1 < J.t && (!q.solta || (J.t < q.solta + .02 && !q.foi)); if (mostra) { if (!c.gran || c.granT !== q.tipo) { c.gran?.removeFromParent(); c.gran = modeloMundo(q.tipo); c.granT = q.tipo; J.cena.add(c.gran); } c.gran.visible = true; const m = O.maoD; c.gran.quaternion.copy(tq).multiply(c.G[m]); T.a.copy(L.mD.f).multiplyScalar(.095).addScaledVector(L.mD.p, .045).applyQuaternion(c.G[m]).add(c.P[m]).applyQuaternion(tq); c.gran.position.copy(T.a).add(a.vis); } else if (c.gran) c.gran.visible = false; }
const CIMA = V(0, 1, 0);
function pino(a, n, v) { const c = cs.get(a); if (!c || !c.arma || c.nasceu) { const y = a.yaw, p = a.pitch; return v.set(a.vis.x - sin(y) * .75 + cos(y) * .1, a.vis.y + 1.5 - .5 * a.ag + sin(p) * .6, a.vis.z - cos(y) * .75 - sin(y) * .1); } const p = c.arma.userData.pinos?.[n]; if (c.queda && p) return v.copy(p).applyQuaternion(c.arma.quaternion).add(c.arma.position); return v.copy(p || nada).applyQuaternion(c.W.q).add(c.W.p).applyQuaternion(tq.setFromAxisAngle(CIMA, a.yaw)).add(a.vis); }
/* ===== luz ===== */
const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
uniform highp sampler2D tOssos; uniform float uLinha; attribute vec4 _osso, _peso; varying vec3 vP, vN; varying vec2 vU, vX;
void osso(float b, float w, int y, inout vec4 a, inout vec4 c, inout vec4 d) { int x = int(b) * 3; a += texelFetch(tOssos, ivec2(x, y), 0) * w; c += texelFetch(tOssos, ivec2(x + 1, y), 0) * w; d += texelFetch(tOssos, ivec2(x + 2, y), 0) * w; }
void main() {
  vec4 a = vec4(0.), b = a, d = a; int y = int(uLinha + .5); osso(_osso.x, _peso.x, y, a, b, d); osso(_osso.y, _peso.y, y, a, b, d); osso(_osso.z, _peso.z, y, a, b, d); float r = 1. - _peso.x - _peso.y - _peso.z; if (r > .003) osso(_osso.w, r, y, a, b, d);
  vec4 q = vec4(position, 1.); vec3 p = vec3(dot(a, q), dot(b, q), dot(d, q)), n = normalize(vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(d.xyz, normal)));
  vec4 worldPosition = modelMatrix * vec4(p, 1.); vec3 transformedNormal = normalMatrix * n; vec4 mvPosition = viewMatrix * worldPosition; vP = mvPosition.xyz; vN = transformedNormal; vU = uv; vX = vec2(_peso.w, worldPosition.y - modelMatrix[3].y); gl_Position = projectionMatrix * mvPosition;
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D tCor, tNor;
#ifdef TRAMA
uniform mediump sampler2DArray tDet;
#endif
uniform vec3 uAmb[6]; uniform vec3 uSolV; uniform mat3 uVM; uniform float uLuz, uSome; varying vec3 vP, vN; varying vec2 vU, vX;
vec3 amb6(vec3 w) { vec3 q = w * w; return q.x * (w.x > 0. ? uAmb[0] : uAmb[1]) + q.y * (w.y > 0. ? uAmb[2] : uAmb[3]) + q.z * (w.z > 0. ? uAmb[4] : uAmb[5]); }
float sombraSol() {
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow s = directionalLightShadows[0]; return receiveShadow ? getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]) : 1.;
#else
  return 1.;
#endif
}
void main() {
#ifdef SOME
  if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < uSome) discard;
#endif
  vec3 alb = texture2D(tCor, vU).rgb; vec4 t = texture2D(tNor, vU); vec3 Ng = normalize(vN), V = normalize(-vP), N = Ng; float rug = t.b, ao = t.a, pele = vX.x;
  { vec3 a = dFdx(vP), b = dFdy(vP); vec2 c = dFdx(vU), d = dFdy(vU); vec3 p = cross(b, Ng), q = cross(Ng, a), T = p * c.x + q * d.x, B = p * c.y + q * d.y; float k = max(dot(T, T), dot(B, B)); vec2 n = (t.rg * 2. - 1.) * 1.1;
#ifdef TRAMA
    float pano = smoothstep(.70, .80, rug) * (1. - pele) * smoothstep(9., 3.5, -vP.z); if (pano > .01) { vec3 d = texture(tDet, vec3(vU * 74., 7.)).rgb; n += (d.rg * 2. - 1.) * .55 * pano; alb *= 1. + (d.b - .5) * .7 * pano; }
#endif
    if (k > 1e-24) N = normalize((T * n.x + B * n.y) * inversesqrt(k) + Ng * sqrt(max(.05, 1. - dot(n, n)))); }
  float nv = clamp(dot(N, V), .03, 1.); vec3 w = uVM * N, dN = fwidth(N); rug = clamp(sqrt(rug * rug + min(.2, dot(dN, dN) * .5)), .12, 1.);
  /* ambiente: 6 direcoes; embaixo o proprio corpo tampa um pouco da luz do chao */
  vec3 am = amb6(w) * uLuz; float ab = ao * mix(1., .72, smoothstep(.2, -.8, w.y) * smoothstep(.9, .1, vX.y)); vec3 aoc = mix(vec3(ab), vec3(1.), alb * .45 * (1. - ab)); vec3 cor = alb * am * aoc;
  float so = clamp(pow(nv + ab, exp2(-16. * rug - 1.)) - 1. + ab, 0., 1.); vec3 R = uVM * reflect(-V, N); vec4 rr = rug * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); vec2 e = vec2(-1.04, 1.04) * (min(rr.x * rr.x, exp2(-9.28 * nv)) * rr.x + rr.y) + rr.zw; cor += amb6(R) * uLuz * (.04 * e.x + e.y) * so * .9;
  /* felpa: pano visto de raspao devolve mais luz do lugar (contorno natural) */
  float fel = pow(1. - nv, 3.) * smoothstep(.55, .9, rug); cor += (alb * .5 + .05) * am * fel * ab * .8;
#if NUM_DIR_LIGHTS > 0
  vec3 Ld = directionalLights[0].direction; float h = clamp(vX.y / 1.6, 0., 1.), vs = h < .5 ? mix(uSolV.x, uSolV.y, h * 2.) : mix(uSolV.y, uSolV.z, h * 2. - 1.);
  if (vs > .004) { float n1 = dot(N, Ld), ng = dot(Ng, Ld); vec3 nl = mix(vec3(max(n1, 0.)), clamp((vec3(n1) + vec3(.34, .16, .10)) / vec3(1.34, 1.16, 1.10), 0., 1.), pele); float sm = ng > -.25 ? sombraSol() : 1.; sm = mix(sm, 1., smoothstep(.0, -.25, ng)); vec3 Es = directionalLights[0].color * vs * sm * smoothstep(.0, .55, ao + .1); vec3 H = normalize(Ld + V); float nh = max(dot(N, H), 0.), lh = max(dot(Ld, H), 0.), a = rug * rug, a2 = a * a, dd = nh * nh * (a2 - 1.) + 1., k = a * .5 + .0001; float sp = a2 / (PI * dd * dd + 1e-6) * .25 / ((max(n1, 0.) * (1. - k) + k) * (nv * (1. - k) + k)); cor += Es * (nl * alb * RECIPROCAL_PI + max(n1, 0.) * (.04 + .96 * pow(1. - lh, 5.)) * min(sp, 12.) * smoothstep(-.05, .1, ng)); cor += Es * alb * RECIPROCAL_PI * fel * .35 * smoothstep(-.2, .4, n1); }
#endif
#if NUM_POINT_LIGHTS > 0
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 l = pointLights[i].position - vP; float d2 = max(dot(l, l), .04), al = pointLights[i].distance; if (al > 0. && d2 > al * al) continue; l *= inversesqrt(d2); cor += min(pointLights[i].color * getDistanceAttenuation(sqrt(d2), al, pointLights[i].decay), vec3(30.)) * alb * RECIPROCAL_PI * max(0., dot(N, l) * .8 + .2) * ao; }
#endif
  gl_FragColor = vec4(min(cor, vec3(30.)), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const FSOMBRA = /* glsl */`
#include <common>
#include <packing>
varying vec2 vZ; void main() { float z = .5 * vZ.x / vZ.y + .5; gl_FragColor = packDepthToRGBA(z); }`;
const VSOMBRA = VERT.replace(/#include <(fog|shadowmap)[^>]*>/g, '').replace('varying vec3 vP, vN; varying vec2 vU, vX;', 'varying vec2 vZ;').replace(/vec4 worldPosition[\s\S]*?gl_Position = projectionMatrix \* mvPosition;/, 'gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); vZ = gl_Position.zw;');
let det = null; // trama do pano (so de perto e fora dos perfis leves)
const material = (cor, nor, some) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, fog: true, defines: { ...(some ? { SOME: 1 } : {}), ...(det && !leve() ? { TRAMA: 1 } : {}) }, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog])), tOssos: { value: tex }, uLinha: { value: 0 }, tCor: { value: cor }, tNor: { value: nor }, tDet: { value: det }, uAmb: { value: new Float32Array(18).fill(.3) }, uSolV: { value: V(1, 1, 1) }, uVM: { value: new THREE.Matrix3() }, uLuz: { value: 1.8 }, uSome: { value: 0 } } });
const cor1 = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
/* geometria do GLB -> metros */
function metros(o) { o.updateWorldMatrix(true, false); const g = o.geometry, p = g.attributes.position, n = p.count, f = new Float32Array(n * 3), v = V(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(f, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.boundingSphere = new THREE.Sphere(V(0, .9, 0), 1.35); return g; }
/* sem arquivo: um corpo de capsulas com os mesmos ossos, para o jogo nunca ficar sem inimigo */
function boneco() { const l = [], tam = [['bacia', 'esp0', .13], ['esp0', 'esp2', .15], ['esp2', 'pesc', .15], ['cab', null, .11]]; for (const s of 'ED') tam.push(['bra' + s, 'ante' + s, .05], ['ante' + s, 'mao' + s, .04], ['mao' + s, 'ded1' + s, .035], ['coxa' + s, 'perna' + s, .085], ['perna' + s, 'pe' + s, .06], ['pe' + s, 'dedo' + s, .045]); let nv = 0; const P = [], N = [], B = [], W2 = [], U = [], I = []; for (const [a, b, r] of tam) { const p = REP[O[a]], q = b ? REP[O[b]] : p.clone().add(V(0, .13, 0)), g = new THREE.CapsuleGeometry(r, p.distanceTo(q), 4, 8), m = new THREE.Matrix4().makeRotationFromQuaternion(Qt().setFromUnitVectors(CIMA, q.clone().sub(p).normalize())).setPosition(p.clone().add(q).multiplyScalar(.5)); g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { B.push(O[a], 0, 0, 0); W2.push(255, 0, 0, 0); U.push(.5, .5); } for (const i of g.index.array) I.push(i + nv); nv += g.attributes.position.count; g.dispose(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('_osso', new THREE.BufferAttribute(new Uint8Array(B), 4)); g.setAttribute('_peso', new THREE.BufferAttribute(new Uint8Array(W2), 4, true)); g.setIndex(I); return g; }
/* ===== sombra de contato: 1 malha repetida ===== */
function criaBolhas() { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); bolhas = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv * 2. - 1.; vF = instanceMatrix[3][3]; mat4 m = instanceMatrix; m[3][3] = 1.; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; varying float vF; void main() { float d = dot(vU, vU); if (d > 1.) discard; float k = 1. - d; gl_FragColor = vec4(0., 0., 0., k * k * vF); }' }), MAXA * 3); bolhas.frustumCulled = false; bolhas.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bolhas.count = 0; bolhas.renderOrder = 4; J.cena.add(bolhas); }
let nB = 0; function bolha(x, y, z, r, rz, yaw, f) { const e = bolhas.instanceMatrix.array, o = nB++ * 16, s = sin(yaw), k = cos(yaw); e[o] = r * k; e[o + 1] = 0; e[o + 2] = -r * s; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = 1; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = rz * s; e[o + 9] = 0; e[o + 10] = rz * k; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y + .012; e[o + 14] = z; e[o + 15] = f; }
const ESQ = () => ({ O, REP, OFF, PAI, L, base, ik, fk });
/* ===== eventos ===== */
const de = d => d.a && cs.get(d.a), fases = (w, dur) => w.fases || { inclina: .2, tira: .5, troca: 1, encaixa: dur * .7 };
E.on('tiro', d => { const c = de(d); if (!c) return; const w = ARMAS[d.arma]; c.tAt = J.t; c.m.coice.bate(min(1.3, w.coice)); c.m.sobe.bate(w.coice * .7); c.m.peito.bate(.012 * w.coice); });
E.on('recarga', d => { const c = de(d), w = ARMAS[d.arma]; if (c) c.rec = { t0: J.t, dur: d.dur, seca: d.seca, arma: d.arma, f: d.fases || fases(w, d.dur), um: d.umPorUm ?? w.umPorUm }; });
E.on('cartucho', d => { const c = de(d); if (c) c.rec = { t0: J.t, dur: d.dur, seca: false, arma: d.arma, f: fases(ARMAS[d.arma], d.dur), um: true }; });
E.on('recarga-fim', d => { const c = de(d); if (c) c.rec = null; }); E.on('ferrolho', d => { const c = de(d); if (c) c.ferr = { t0: J.t, ...d }; });
E.on('troca', d => { const c = de(d); if (c) { c.rec = c.ferr = null; c.tr = d.ja ? null : { t0: J.t, dur: ARMAS[d.arma].saca, velha: d.a.ant || c.nomeA.split('|')[0] }; } });
E.on('granada-pino', d => { const c = de(d); if (c) c.gr = { t0: J.t, pino: J.t + d.pino, tipo: d.tipo, solta: 0, fim: 1e9, volta: d.volta, arma0: 0, vai: 0 }; });
E.on('granada-solta', d => { const c = de(d); if (c?.gr) { c.gr.solta = J.t + d.dur; c.gr.fim = c.gr.solta + c.gr.volta; } });
E.on('granada-fim', d => { const c = de(d); if (c?.gr) { if (d.corta) c.gr = null; else { c.gr.solta ||= J.t; c.gr.foi = true; c.gr.fim = J.t + c.gr.volta; } } });
E.on('granada', d => { const c = cs.get(d.g?.por); if (c && !c.gr && d.g.por.tipo === 'remoto') c.gr = { t0: J.t - .5, pino: J.t - .2, tipo: d.g.tipo, solta: J.t + .03, fim: J.t + .5, volta: .45, arma0: 1, vai: 0, foi: true }; });
E.on('facada', d => { const c = de(d); if (c) c.faca = J.t; }); E.on('pouso', d => { const c = de(d); if (c) c.m.baixo.bate(-.075 * lim(d.forca, .3, 1)); });
E.on('dano', d => { const c = de(d); if (!c || !d.a.vivo) return; const f = lim((d.dano || 20) / 34, .35, 1.4), m = c.m, dx = d.dir?.x || 0, dz = d.dir?.z || 0, s = sin(d.a.yaw), k = cos(d.a.yaw), fr = -dx * s - dz * k, la = dx * k - dz * s; // fr > 0: bala indo para a frente do corpo
  if (d.parte === 'cabeca') { m.cab.bate(-fr * .34 * f); m.cabY.bate(-la * .4 * f); m.peito.bate(-fr * .06 * f); } else if (d.parte === 'perna') { m.baixo.bate(-.045 * f); m.rola.bate(-la * .10 * f); m.peito.bate(-.10 * f); } else { m.peito.bate(-fr * .16 * f); m.giro.bate((Math.random() - .5) * .22 * f); m.rola.bate(-la * .10 * f); m.cab.bate(fr * .10 * f); } });
E.on('renasce', d => { const c = de(d); if (c) { if (c.queda) Queda.solta(c); c.queda = null; c.some = 0; c.nasceu = true; c.regime = ''; c.rec = c.gr = c.ferr = c.tr = null; c.faca = c.tAt = -9; c.porte = c.cego = c.ocup = c.baixa = c.salto = 0; c.lean = undefined; c.ay = undefined; for (const m of Object.values(c.m)) m.zera(); c.quadros = 99; } });
E.on('morte', d => { const c = de(d); if (c) c.morte = { dir: d.dir?.clone?.() || null, parte: d.parte, arma: d.arma }; }); E.on('nivel', () => { for (const c of cs.values()) c.quadros = 99; });
/* ===== sem os dados do esqueleto: capsulas de `partes`, so para o jogo continuar jogavel ===== */
let simples = null; const lp = [], CAPS = new THREE.CapsuleGeometry(1, 1, 3, 8), corTime = [new THREE.MeshBasicMaterial({ color: 0x3a4654 }), new THREE.MeshBasicMaterial({ color: 0xa08a68 })];
function semDados() {
  for (const [a, g] of simples) if (J.atores.get(a.id) !== a || J.fase !== 'jogo') { g.removeFromParent(); simples.delete(a); } if (J.fase !== 'jogo') return;
  for (const a of J.atores.values()) { let g = simples.get(a); if (!g) { g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(CAPS, corTime[a.time === 1 ? 1 : 0])); simples.set(a, g); J.cena.add(g); } g.visible = a !== J.eu && a.vivo; if (!g.visible) continue; partes(a, lp); lp.forEach((c, i) => { const m = g.children[i]; m.position.addVectors(c.a, c.b).multiplyScalar(.5); T.a.subVectors(c.b, c.a); const l = T.a.length() || .001; m.quaternion.setFromUnitVectors(CIMA, T.a.divideScalar(l)); m.scale.set(c.r, (l + 2 * c.r) / 3, c.r); }); }
}
/* ===== por quadro ===== */
const vivo = (c, a, dt) => a !== J.eu || !a.vivo;
export const Corpo = {
  cs, dt: 0, ms: 0,
  async inicia() {
    try { prepara(await (await fetch(D + 'anim.json')).json()); } catch (e) { console.warn('soldados: sem dados/soldados/anim.json, usando capsulas'); simples = new Map(); return; } preparaPegas(); texD = new Float32Array(NO * 12 * MAXA); tex = new THREE.DataTexture(texD, NO * 3, MAXA, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true; for (let i = MAXA; i--;) livres.push(i); molde = boneco(); mats.liso = material(cor1(150, 150, 145, 255), cor1(128, 128, 210, 255)); mats.sombra = new THREE.ShaderMaterial({ vertexShader: VSOMBRA, fragmentShader: FSOMBRA, uniforms: { tOssos: { value: tex }, uLinha: { value: 0 } } }); criaBolhas(); if (!Sonda.d) await Sonda.carrega(); det = await pegaDet();
    await Promise.all(OPS.map(async n => { try { const r = await gltf(D + n + '.glb'), g = []; let mt; r.scene.traverse(o => { if (o.isMesh) { g[+(o.name.match(/\d/) || [0])[0]] = metros(o); mt = o.material; } }); const c = mt.map, k = mt.normalMap; k.colorSpace = THREE.NoColorSpace; c.anisotropy = Q.aniso; k.anisotropy = min(2, Q.aniso); geos[n] = g; mats[n] = material(c, k); mats[n + 's'] = material(c, k, true); mt.dispose(); } catch (e) { geos[n] = null; } }));
    OPS.forEach((n, i) => { if (!geos[n]) { const t = OPS.slice(i < 3 ? 0 : 3, i < 3 ? 3 : 6).find(x => geos[x]); if (t) { geos[n] = geos[t]; mats[n] = mats[t]; mats[n + 's'] = mats[t + 's']; } } });
    { const a = { id: 'x', time: 0, yaw: 0, pitch: 0, recP: 0, recY: 0, ag: 0, ads: 0, vel: V(), vis: V(), pos: V(), chao: true, arma: 'serra4', estado: 'pronta', skins: {}, cegoD: 0 }, c = novo(a); pose(c, a, .016); Queda.grava(c, a, ESQ()); solta(c); }
    await this.aquece();
  },
  /* pre-aquece: compila cor, sumico e sombra antes do primeiro inimigo (a cor junto com a cena, em main.js) */
  async aquece() {
    const c = new THREE.Scene(), s = new THREE.DirectionalLight(), cam = J.camera, rt = new THREE.WebGLRenderTarget(8, 8), fim = []; s.castShadow = true; s.shadow.mapSize.set(16, 16); s.position.set(2, 3, 2); c.add(s); const o = new THREE.Mesh(molde, new THREE.MeshBasicMaterial()); o.castShadow = true; o.frustumCulled = false; o.customDepthMaterial = mats.sombra; c.add(o); const r = J.render; r.setRenderTarget(rt); r.render(c, cam); r.setRenderTarget(null); rt.dispose(); s.shadow.map?.dispose(); o.material.dispose();
    for (const n of new Set(OPS.flatMap(n => [mats[n] || mats.liso, mats[n + 's']]).filter(Boolean))) { const m = new THREE.Mesh(molde, n); m.visible = false; m.receiveShadow = true; J.cena.add(m); fim.push(m); r.initTexture(n.uniforms.tCor.value); r.initTexture(n.uniforms.tNor.value); } const g = modeloMundo('serra4'); g.visible = false; J.cena.add(g); E.on('partida', () => { for (const m of fim.splice(0)) m.removeFromParent(); g.removeFromParent(); });
  },
  osso: O, get repouso() { return REP; }, operador: opDe, boca: (a, v) => pino(a, 'boca', v), janela: (a, v) => pino(a, 'janela', v),
  mao(a, l, v) { const c = cs.get(a); return c ? v.copy(c.P[O['mao' + l]]).applyQuaternion(tq.setFromAxisAngle(CIMA, a.yaw)).add(a.vis) : v.copy(a.vis); },
  vitrine(time = 0, n = 0, arma = 'serra4', skin = '') {
    if (!NO) return null; const a = { id: 'vitrine', time, tipo: 'vitrine', yaw: 0, pitch: -.06, recP: 0, recY: 0, ag: 0, ads: 0, vel: V(), vis: V(), pos: V(), chao: true, arma, estado: 'pronta', skins: {}, cegoD: 0 }, c = novo(a, (time > 0 ? 3 : 0) + (n % 3 + 3) % 3), g = new THREE.Group(), u = g.userData, w = modeloMundo(arma, skin), tipo = ARMAS[arma]?.tipo, sol = { v: 1 };
    cs.delete(a); c.nivel = 2; c.posa = c.porte = tipo === 'faca' ? 0 : tipo === 'pistola' ? .75 : .62; w.rotation.order = 'YXZ'; c.arma = w; g.add(w); if (c.obj) { const q = geos[OPS[c.op]]; c.obj.geometry = q ? q[0] : molde; c.obj.matrixAutoUpdate = true; c.obj.frustumCulled = false; g.add(c.obj); }
    const m = w.children[0], luz = m.onBeforeRender; m.onBeforeRender = (r, s, cam) => { luz(r, s, cam); const U = m.material.uniforms, q = c.amb.amb; for (let i = 0; i < 6; i++) U.uAmb.value[i].setRGB(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); U.uSolV.value.setScalar(sol.v); m.material.uniformsNeedUpdate = true; };
    u.op = c.op; u.estudio = ({ amb, sol: s = 1 } = {}) => { (amb || [[.24, .27, .31], [.14, .15, .18], [.52, .55, .60], [.07, .07, .08], [.26, .27, .29], [.20, .22, .26]]).forEach((v, i) => c.amb.amb.set(v, i * 3)); sol.v = s; c.sol.fill(s); }; u.estudio();
    u.pose = o => { if (o.porte !== undefined) c.posa = o.porte; for (const k of ['pitch', 'yaw', 'ag', 'ads']) if (o[k] !== undefined) a[k] = o[k]; }; u.passo = dt => { if (u.fim) return; pose(c, a, min(dt || .016, .1)); escreve(c); poeArma(c, a, true); }; u.solta = () => { if (u.fim) return; u.fim = true; g.removeFromParent(); w.userData.solta?.(); if (c.obj) { c.obj.removeFromParent(); livres.push(c.linha); } }; u.passo(.016); return g;
  },
  passo(dt) {
    if (simples) return semDados(); if (!NO) return; const t0 = performance.now(), cam = J.camera, tg = Math.tan(cam.fov * PI / 360) / .52; pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv); nB = 0; let n = 0; const l1 = Q.fps <= 30 ? 7 : 10, l2 = Q.fps <= 30 ? 17 : 26;
    for (const c of cs.values()) if (J.atores.get(c.a.id) !== c.a || J.fase !== 'jogo') solta(c); if (J.fase !== 'jogo') { bolhas.count = 0; return; }
    for (const a of J.atores.values()) {
      let c = cs.get(a) || novo(a); const ver = a !== J.eu || !a.vivo, o = c.obj; if (!ver || (!a.vivo && !c.morte && !c.queda)) { if (o) o.visible = false; if (c.arma) c.arma.visible = false; if (c.gran) c.gran.visible = false; c.quadros = 99; if (a === J.eu && a.vivo) c.nasceu = true; continue; }
      const d = cam.position.distanceTo(a.vis), de2 = d * tg; esfera.center.set(a.vis.x, a.vis.y + .95, a.vis.z); const vista = frus.intersectsSphere(esfera), nv = de2 < l1 ? 0 : de2 < l2 ? 1 : 2; c.nivel = nv; if (o) { const g = geos[OPS[c.op]]; o.geometry = g ? g[nv] || g[0] : molde; o.castShadow = d < Q.distS + 4; }
      /* luz do lugar */
      if (vista || c.quadros > 90) { T.a.set(a.vis.x, a.vis.y + 1, a.vis.z); Sonda.em(T.a, c.amb); if (Mundo.pronto) { const i = c.iSol = (c.iSol + 1) % 3; for (let q = c.quadros > 90 ? 0 : i; q <= (c.quadros > 90 ? 2 : i); q++) { T.a.y = a.vis.y + [.25, .95, 1.55][q] * (1 - .28 * a.ag); c.solA[q] = Mundo.solEm(T.a); if (c.quadros > 90) c.sol[q] = c.solA[q]; } } for (let i = 0; i < 3; i++) c.sol[i] = suave(c.sol[i], c.solA[i], 12, dt); }
      if (a.vivo) {
        c.acum = (c.acum || 0) + dt; const cada = !vista ? (d < Q.distS ? 3 : 8) : de2 > 42 ? 3 : de2 > 24 ? 2 : 1; pegaArma(c, a); if (++c.quadros >= cada) { c.quadros = 0; const x = min(c.acum, .1); c.acum = 0; pose(c, a, x); escreve(c); n++; }
        if (o) { o.matrix.makeRotationY(a.yaw).setPosition(a.vis); o.matrixWorldNeedsUpdate = true; o.visible = true; o.boundingSphere.center.set(0, .95, 0); o.boundingSphere.radius = 1.25; } poeArma(c, a, true);
        if (vista && a.chao) for (const l of 'ED') { const p = c.pe[l], h = p.y - a.vis.y - p.ch; bolha(p.x + sin(a.yaw) * .06, a.vis.y + p.ch, p.z + cos(a.yaw) * .06, .15, .25, ang(p.yw - a.yaw) * .5 + a.yaw, .72 * lim(1 - h * 5, 0, 1)); } if (vista && a.chao) bolha(a.vis.x, a.vis.y, a.vis.z, .62, .62, a.yaw, .42);
      } else {
        if (!c.queda) { if (c.nasceu) { pegaArma(c, a); pose(c, a, .016); } c.queda = Queda.nova(c, a, c.morte || {}, ESQ(), de2 > 45); c.morte = null; }
        const some = Queda.passo(c, a, dt); if (some >= 1) { if (o) o.visible = false; if (c.arma) c.arma.visible = false; } else { if (c.queda.mudou) { escreve(c); n++; } if (o) { o.visible = true; o.matrix.copy(c.queda.m); o.matrixWorldNeedsUpdate = true; o.boundingSphere.center.copy(c.queda.centro); o.boundingSphere.radius = 1.4; const s = some > 0; c.some = some; o.material = s ? mats[OPS[c.op] + 's'] || matDe(c.op) : matDe(c.op); if (c.arma) c.arma.visible = some < .5; } if (c.gran) c.gran.visible = false; if (vista) { const q = c.queda.chao; bolha(q.x, q.y, q.z, .85, .85, 0, .5 * (1 - some)); } }
      }
      if (a.vivo && o) { o.material = matDe(c.op); c.some = 0; }
    }
    bolhas.count = nB; bolhas.instanceMatrix.needsUpdate = true; this.ms += (performance.now() - t0 - this.ms) * .05; this.ultimo = performance.now() - t0; this.poses = n;
  }
};
const esfera = new THREE.Sphere(V(), 1.25);
E.on('nivel', () => { for (const n of OPS) if (mats[n]) { mats[n].uniforms.tCor.value.anisotropy = Q.aniso; for (const m of [mats[n], mats[n + 's']]) if (m && det && !leve() !== !!m.defines.TRAMA) { if (leve()) delete m.defines.TRAMA; else m.defines.TRAMA = 1; m.needsUpdate = true; } } });
