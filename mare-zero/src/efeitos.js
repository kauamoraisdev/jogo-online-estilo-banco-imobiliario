/* Clarao de tiro, traco, impacto por material, estojo, fumaca, explosao, granada no ar. Dono: mz-efeitos (diretor). SO VISUAL: nada aqui muda regra.
   Todas as particulas saem em UM desenho (Efeitos.n = quantas). Efeitos.nasce(o) cria uma; Efeitos.impacto(h, forca) = po, caco e marca no ponto do acerto. A fumaca da granada segue exatamente
   combate.fumacas[].bolas com cresce() e densidade(), e o que tapa a vista usa a mesma conta da regra (espessura()), igual em todos os perfis. Uma luz de ponto so, reaproveitada (nao cria luz nova: evita recompilar). */
import * as THREE from 'three';
import { E, J, V, lim, rnd, um } from './base.js';
import { ARMAS } from './config.js';
import { Q } from './render.js';
import { Mundo } from './mundo.js';
import { granadas, fumacas, cresce, densidade, espessura } from './combate.js';
import { Arma1p } from './arma1p.js';
import { Corpo } from './corpo.js';
import { Sonda, modeloMundo } from './skins.js';
import { textura } from './carrega.js';
import { Marcas } from './marcas.js';
const MAX = 900, NV = 20, RESERVA = 180; // RESERVA = lugar que a fumaca da granada sempre tem
/* quadros da textura: 0-3 fumaca 4-5 poeira 6-7 fogo 8-11 clarao 12 clarao de lado 13 risco 14 brilho 15 pedra 16 lasca 17 vidro 18 anel */
const VERT = /* glsl */`
attribute vec4 iP, iD, iC, iE, iL; uniform vec3 uSol; uniform float uPix; varying vec2 vU; varying vec4 vC; varying vec3 vW, vS; varying float vY; flat varying vec4 vE; varying vec4 vB;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec3 c = iP.xyz, w, X, Y; float fr = iE.y, esc = 1.; vec3 vista = normalize(cameraPosition - c); float dist = distance(cameraPosition, c);
  if (iD.w > 0.) { X = iD.xyz; Y = cross(vista, X); float l = length(Y); Y = l > 1e-3 ? Y / l : vec3(0., 1., 0.); float s = max(iP.w, dist * uPix * 1.4); esc = iP.w / s; w = c + X * (position.x - 1.) * .5 * iD.w + Y * position.y * s * .5; }
  else { float a = iE.x, k = cos(a), s = sin(a); vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); X = R * k + U * s; Y = U * k - R * s; if (fr > 17.5) { X = vec3(k, 0., s); Y = vec3(-s, 0., k); } w = c + (X * position.x + Y * position.y) * iP.w * .5; }
  vec3 F = cross(X, Y); vS = vec3(dot(uSol, Y), dot(uSol, X), dot(uSol, F)); vW = w; vY = w.y - iL.y; vE = iE; vC = iC; vC.a *= esc; float perto = iL.z > 0. ? smoothstep(.12, .75, dist - iP.w * .12) : 1.; vC.a *= perto; vB = vec4(position.xy * iP.w * .5, iL.w, iL.x * perto);
  vec2 q = vec2(position.x, -position.y) * .485 + .5; if (fr < 14.5) vU = (vec2(mod(fr, 4.), floor(fr / 4. + .01)) + q) / 4.; else { float j = fr - 15.; vU = (vec2(3., 3.) + (vec2(mod(j, 2.), floor(j / 2. + .01)) + q) * .5) / 4.; }
  vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition; if (iC.a <= 0.) gl_Position = vec4(0.);
#include <fog_vertex>
}`, FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform sampler2D tP; uniform vec3 uCorSol; varying vec2 vU; varying vec4 vC; varying vec3 vW, vS; varying float vY; flat varying vec4 vE; varying vec4 vB;
void main() {
  vec4 t = texture2D(tP, vU); float modo = vE.z, a = t.a * vC.a; vec3 c;
  /* nuvem da granada: metros de fumaca que o olhar atravessa nesta bola (a conta da regra, com 12% de folga). Onde a regra tapa, tapa de verdade */
  bool nuvem = vB.w > 0.; if (nuvem) { vec4 m = texture2D(tP, vU, 3.6), f = texture2D(tP, vU, 1.); t = vec4(m.rgb + (t.rgb - f.rgb) * 2.2 + (f.rgb - m.rgb) * .5, m.a); a = smoothstep(.04, .9, m.a) * vC.a; } // borda macia, detalhe fino so na luz
  if (vB.z > 0.) a = max(a, .97 * smoothstep(.4, 1.7, 2. * sqrt(max(0., vB.z * vB.z * 1.2544 - dot(vB.xy, vB.xy))) * vB.w));
  if (modo < .5) { vec3 q = vS * vS; float s = q.x * (vS.x > 0. ? t.r : .75 - .75 * t.r) + q.y * (vS.y > 0. ? t.g : .75 - .75 * t.g) + q.z * (vS.z > 0. ? t.b : .45); float v = .62 * t.r + .38 * t.b; if (nuvem) { v = mix(.60, v, .75); s = mix(.40, s, .75); } c = vC.rgb * (.26 + 1.02 * v * v + .22 * v); c += vE.w * uCorSol * s * s * 1.15 * vC.rgb; }
  else if (modo < 1.5) { c = vC.rgb * vec3(t.r, pow(t.r, vE.y < 7.5 ? 2.15 : 1.75), pow(t.r, vE.y < 7.5 ? 5. : 3.4)); }
  else if (modo < 2.5) { c = vC.rgb * (.45 + .8 * t.r); }
  else { c = vC.rgb; a = vC.a; }
  if (modo < .5) a *= smoothstep(0., .22, vY); if (a < .004) discard;
  float soma = modo > .5 && modo < 1.5 ? vE.w : 0.; gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float nev = smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, nev * (1. - soma)); gl_FragColor = vec4(gl_FragColor.rgb * a * (1. - nev * soma), a * (1. - soma));
}`;
/* ===== particulas (numeros soltos em vetores: nada e criado por quadro) ===== */
const C = 'x y z vx vy vz t0 vida ta tb rot vr r g b a freio grav fr modo soma len sol chao ent quica preso'.split(' '), P = {}; for (const k of C) P[k] = new Float32Array(MAX); let n = 0;
const PADRAO = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t0: 0, vida: 1, ta: .1, tb: .1, rot: 0, vr: 0, r: 1, g: 1, b: 1, a: 1, freio: 0, grav: 0, fr: 0, modo: 0, soma: 0, len: 0, sol: 0, chao: -99, ent: 0, quica: 0, preso: 0 }, s = { ...PADRAO }; // s = ficha reaproveitada
const ficha = (p, o) => { Object.assign(s, PADRAO, o); s.x += p.x; s.y += p.y; s.z += p.z; s.t0 += J.t; return s; };
function nasce(o) { if (n >= MAX - RESERVA) { let v = 0, m = 1e9; for (let i = 0; i < n; i += 3) { const f = P.t0[i] + P.vida[i]; if (f < m) { m = f; v = i; } } for (const k of C) P[k][v] = o[k]; return v; } for (const k of C) P[k][n] = o[k]; return n++; }
const tira = i => { n--; if (i !== n) for (const k of C) P[k][i] = P[k][n]; };
/* ===== luz do lugar, cor pronta para a fumaca ===== */
const lz = Sonda.novo(), amb = [0, 0, 0]; let solAqui = 0;
function claro(p) { Sonda.em(p, lz); for (let c = 0; c < 3; c++) amb[c] = (lz.amb[c] + lz.amb[3 + c] + lz.amb[6 + c] * 2.2 + lz.amb[9 + c] * .8 + lz.amb[12 + c] + lz.amb[15 + c]) / 7 * 1.8; solAqui = lz.sol; }
const chaoDe = p => { const r = Mundo.raio(q0.set(p.x, p.y + .05, p.z), BAIXO, 6); return r ? r.p.y : p.y - 6; };
const q0 = V(), q1 = V(), q2 = V(), q3 = V(), BAIXO = V(0, -1, 0), CIMA = V(0, 1, 0), nula = V();
/* ===== luz de ponto unica: fica o pedido mais forte ===== */
let luz, lI = 0, lT = 0, lD = .05; const acende = (p, cor, i, dur, dist) => { if (i < lI * (1 - (J.t - lT) / lD)) return; luz.position.copy(p); luz.color.set(cor); luz.distance = dist; lI = i * (J.op.reduz ? .4 : 1); lT = J.t; lD = dur; };
/* ===== receitas de impacto: po [cor, quanto], caco [cor, quadro, quantos], fagulha ===== */
const IMP = {
  concreto: { po: [.60, .575, .535], k: 1, caco: [.44, .43, .41], cq: 15, cn: 7, tam: .23 }, tijolo: { po: [.62, .40, .31], k: 1, caco: [.46, .22, .16], cq: 15, cn: 7, tam: .22 }, metal: { po: [.5, .5, .5], k: .35, caco: null, cn: 0, fag: 11, tam: .14 }, madeira: { po: [.56, .45, .32], k: .6, caco: [.52, .38, .22], cq: 16, cn: 7, tam: .15 },
  vidro: { po: [.85, .9, .9], k: .3, caco: [.8, .9, .9], cq: 17, cn: 9, tam: .46 }, terra: { po: [.42, .33, .24], k: 1.3, caco: [.24, .18, .13], cq: 15, cn: 7, tam: .2 }, areia: { po: [.66, .56, .42], k: 1.4, caco: null, cn: 0, tam: .2 }, agua: { agua: true, tam: 0 }, tecido: { po: [.5, .5, .48], k: .5, caco: null, cn: 0, tam: .1 }, carne: { carne: true, tam: 0 }
};
const CALIBRE = { pistola: .85, smg: .8, fuzil: 1, escopeta: .55, precisao: 1.5, apoio: 1.1 }, fora = V();
function impacto(h, F, sozinho = true) {
  const m = IMP[h.mat]; if (!m) return; const k = Q.part, p = q1.copy(h.p).addScaledVector(h.n, .02), N = h.n, meio = h.saida ? .6 : 1; claro(q2.copy(p).addScaledVector(N, .12)); const am = amb, dist = J.camera.position.distanceTo(p), longe = dist > 28, chao = longe ? -99 : chaoDe(p); fora.copy(N).multiplyScalar(1.2); if (h.dir) fora.addScaledVector(h.dir, h.saida ? .8 : -.35).normalize(); else fora.normalize();
  if (m.carne) { for (let i = 0; i < 2; i++) nasce(ficha(p, { vx: h.dir.x * rnd(.5, 1.6) + rnd(-.4, .4), vy: rnd(.1, .7), vz: h.dir.z * rnd(.5, 1.6) + rnd(-.4, .4), vida: rnd(.22, .38), ta: .05, tb: .34 * F, rot: rnd(6.28), r: am[0] * .26, g: am[1] * .018, b: am[2] * .014, a: .62, freio: 4, fr: 4 + um(2), sol: solAqui * .3, ent: .05 }));
    for (let i = 0; i < 5 * k; i++) nasce(ficha(p, { vx: h.dir.x * rnd(1, 3) + rnd(-1, 1), vy: rnd(.4, 2), vz: h.dir.z * rnd(1, 3) + rnd(-1, 1), vida: rnd(.25, .5), ta: .014, tb: .008, len: .05, r: am[0] * .2, g: am[1] * .01, b: am[2] * .01, a: .9, grav: 9, fr: 14, modo: 2 })); return; }
  if (m.agua) { for (let i = 0; i < 12 * k; i++) nasce(ficha(p, { vx: rnd(-1, 1), vy: rnd(1.6, 4.2) * F, vz: rnd(-1, 1), vida: rnd(.3, .6), ta: .022, tb: .012, len: .09, r: am[0] * .9 + solAqui * .5, g: am[1] * .95 + solAqui * .5, b: am[2] + solAqui * .5, a: .6, grav: 9.8, fr: 14, modo: 2 })); nasce(ficha(p, { vy: .9, vida: .42, ta: .06, tb: .42 * F, rot: rnd(6.28), r: am[0] * .8, g: am[1] * .85, b: am[2] * .9, a: .5, freio: 3, fr: 4, sol: solAqui, ent: .05 })); nasce(ficha(p, { y: .015, vida: .7, ta: .08, tb: .75 * F, r: am[0], g: am[1], b: am[2], a: .4, fr: 18, modo: 2 })); return; }
  /* po: um jato na direcao de saida e uma nuvem que fica e abre */
  if (m.k > 0) for (let i = 0, q = longe ? 1 : Math.max(1, Math.round((h.saida ? 1 : 3) * k * (sozinho ? 1 : .5))); i < q; i++) { const v = i ? rnd(1.6, 3.4) : .55; nasce(ficha(p, { vx: fora.x * v + rnd(-.35, .35), vy: fora.y * v + rnd(-.1, .45), vz: fora.z * v + rnd(-.35, .35), vida: (i ? rnd(.35, .6) : rnd(.7, 1.15)) * (.6 + .4 * m.k), ta: .07 * F, tb: (i ? rnd(.34, .52) : rnd(.6, .85)) * F * (.55 + .45 * m.k) * meio, rot: rnd(6.28), vr: rnd(-1, 1), r: am[0] * m.po[0], g: am[1] * m.po[1], b: am[2] * m.po[2], a: (i ? .85 : .6) * Math.min(1, .45 + .55 * m.k), freio: 5.5, grav: -.12, fr: i ? 4 + um(2) : um(4), sol: solAqui, chao, ent: .06 })); }
  if (longe) { if (m.fag) nasce(ficha(p, { vida: .06, ta: .3, tb: .2, r: 5, g: 3.6, b: 2, fr: 14, modo: 1, soma: 1 })); }
  else {
    if (m.caco && !h.saida) for (let i = 0, q = m.cn * k * (sozinho ? 1 : .4); i < q; i++) { const v = rnd(1.4, 4.2), l = .7 + solAqui * .8; nasce(ficha(p, { vx: fora.x * v + rnd(-1.3, 1.3), vy: fora.y * v + rnd(-.3, 2), vz: fora.z * v + rnd(-1.3, 1.3), vida: rnd(.5, 1.1), ta: rnd(.010, .03) * F * (m.cq === 16 ? 2.2 : 1), tb: .01, rot: rnd(6.28), vr: rnd(-18, 18), r: am[0] * m.caco[0] * l * 1.3, g: am[1] * m.caco[1] * l * 1.3, b: am[2] * m.caco[2] * l * 1.3, a: 1, grav: 9.8, fr: m.cq, modo: 2, chao, quica: .28 })); }
    if (m.fag) { for (let i = 0, q = m.fag * k * (h.saida ? .4 : 1) * (sozinho ? 1 : .4); i < q; i++) { const v = rnd(3, 10); nasce(ficha(p, { vx: fora.x * v + rnd(-2.6, 2.6), vy: fora.y * v + rnd(-1.4, 3), vz: fora.z * v + rnd(-2.6, 2.6), vida: rnd(.1, .42), ta: rnd(.008, .015), tb: .003, len: -.028, r: 9, g: 5.4, b: 2.1, a: 1, freio: 1.6, grav: 9.8, fr: 13, modo: 1, soma: 1, chao, quica: .4 })); } nasce(ficha(p, { vida: .05, ta: .16 * F, tb: .1, r: 6, g: 4.4, b: 2.6, a: .9, fr: 14, modo: 1, soma: 1 })); }
  }
  if (m.tam && !h.placa && dist < 60) Marcas.poe(h.p, N, h.mat, m.tam * F * rnd(.88, 1.14) * (h.saida ? 1.15 : 1));
}
/* ===== tiro ===== [frente, lado, luz] por classe */
const BOCA = { pistola: [.24, .20, 7], smg: [.24, .22, 7], fuzil: [.34, .38, 10], escopeta: [.52, .6, 15], precisao: [.5, .75, 15], apoio: [.4, .5, 12] }, bo = V(), di = V(), rt = new Map();
function tiro(d) {
  const w = ARMAS[d.arma]; if (!w || !BOCA[w.classe]) return; const eu = d.a === J.eu, cl = BOCA[w.classe], sup = !!w.sup, F = CALIBRE[w.classe], cam = J.camera.position; (eu ? Arma1p : Corpo).boca(eu ? bo : d.a, eu ? undefined : bo); di.copy(d.dirs[0]); const dist = cam.distanceTo(bo), red = J.op.reduz ? .45 : 1, pr = eu ? 1 : 0;
  if (dist < 70) {
    if (!sup) { const f = rnd(.85, 1.15) * (eu ? .8 : 1.15); nasce(ficha(bo, { vida: .045, ta: cl[0] * f, tb: cl[0] * f * 1.15, rot: rnd(6.28), r: 9 * red, g: 7.4 * red, b: 5.2 * red, a: 1, fr: 8 + um(4), modo: 1, soma: 1, preso: pr })); nasce(ficha(bo, { vida: .05, ta: cl[0] * f * 1.9, tb: cl[0] * f * 1.5, r: 1.5 * red, g: 1.0 * red, b: .55 * red, a: .55, fr: 14, modo: 1, soma: 1, preso: pr }));
      if (!eu || w.classe !== 'pistola') { const L = cl[1] * f * (eu ? .7 : 1); const i = nasce(ficha(bo, { x: di.x * L, y: di.y * L, z: di.z * L, vx: di.x * .01, vy: di.y * .01, vz: di.z * .01, vida: .04, ta: cl[1] * .55 * f, tb: cl[1] * .5 * f, r: 8 * red, g: 6.2 * red, b: 4.2 * red, a: .9, fr: 12, modo: 1, soma: 1, len: L })); if (eu) P.preso[i] = 2; }
      acende(q3.copy(bo).addScaledVector(di, .12), '#ffc27a', cl[2] * rnd(.85, 1.1), .06, 9); }
    else nasce(ficha(bo, { vida: .035, ta: .1, tb: .08, r: 1.6, g: 1.1, b: .6, a: .5, fr: 14, modo: 1, soma: 1, preso: pr }));
    if (dist < 25) { claro(bo); const k = sup ? .6 : 1, q = Q.part > .6 && !(w.auto && um(2)) ? 2 : 1; for (let i = 0; i < q; i++) { const v = rnd(.7, 2.2); nasce(ficha(bo, { vx: di.x * v + rnd(-.12, .12), vy: di.y * v + rnd(.05, .3), vz: di.z * v + rnd(-.12, .12), vida: rnd(.45, .9), ta: .05, tb: rnd(.28, .5) * F, rot: rnd(6.28), vr: rnd(-1, 1), r: amb[0] * .72, g: amb[1] * .72, b: amb[2] * .73, a: (eu ? .10 : .2) * k, freio: 4.5, grav: -.35, fr: um(4), sol: solAqui, ent: .12 })); } }
  }
  /* traco da bala: corre da boca ao fim. Meus tiros: 1 a cada 3; silenciada nao tem */
  const c = (rt.get(d.a.id) || 0) + 1; rt.set(d.a.id, c); if (!sup && w.chumbos === undefined && (w.classe === 'precisao' || c % (eu ? 3 : 2) === 0)) { let u = null; for (const h of d.hits) if (!h.saida) u = h; if (u) { const L = q3.subVectors(u.p, bo).length(), vel = 240, t = 2.5; if (L > 6) { q3.divideScalar(L); nasce(ficha(bo, { x: q3.x * t, y: q3.y * t, z: q3.z * t, vx: q3.x * vel, vy: q3.y * vel, vz: q3.z * vel, vida: Math.max(.02, (L - t) / vel), ta: .022, tb: .022, len: Math.min(5, L * .35), r: 5, g: 3.5, b: 1.9, a: eu ? .5 : .75, fr: 13, modo: 1, soma: 1 })); } } }
  let nh = 0, c1 = 0; for (const h of d.hits) if (h.n) nh++; for (const h of d.hits) if (h.n && (h.mat !== 'carne' || c1++ < 3)) impacto(h, F, nh < 5);
  for (const h of d.hits) if (h.alvo && um(3) === 0) { const r = Mundo.raio(h.p, h.dir, 2.2); if (r && r.mat !== 'agua') Marcas.poe(r.p, r.n, 'sangue', rnd(.28, .5)); break; }
  if (w.ciclo ? false : w.classe) estojo(d.a, w, .012);
}
/* ===== estojos: caem, quicam no chao e somem ===== */
const NE = 26, est = []; let gE, iEst = 0; const mE = new THREE.Matrix4(), qE = new THREE.Quaternion(), eE = new THREE.Euler(), sE = V(), cE = new THREE.Color(), TE = { pistola: [.0095, .019], smg: [.0095, .019], fuzil: [.0098, .043], escopeta: [.02, .062], precisao: [.0125, .062], apoio: [.0105, .05] };
function estojo(a, w, atraso) { const eu = a === J.eu; if (J.camera.position.distanceToSquared(a.vis) > 196) return; est[iEst++ % NE] = { a, w, eu, t: J.t + atraso, p: V(), v: V(), gi: V(), ro: V(), c: 0, on: false, chao: 0, k: 0 }; }
function passoEst(dt) {
  let vis = 0; for (let i = 0; i < NE; i++) {
    const e = est[i]; if (!e || J.t < e.t) continue; if (!e.on) { if (!e.a.vivo) { est[i] = null; continue; } (e.eu ? Arma1p : Corpo).janela(e.eu ? e.p : e.a, e.eu ? undefined : e.p); const y = e.a.yaw, fx = Math.cos(y), fz = -Math.sin(y), l = rnd(1.5, 2.5) * (e.w.classe === 'escopeta' ? .8 : 1); e.v.set(fx * l + rnd(-.3, .3) + e.a.vel.x, rnd(1.1, 2), fz * l + rnd(-.3, .3) + e.a.vel.z); e.gi.set(rnd(-24, 24), rnd(-24, 24), rnd(-10, 10)); e.ro.set(rnd(6), y, 0); e.on = true; e.chao = chaoDe(e.p); claro(e.p); e.l = [amb[0], amb[1], amb[2], solAqui]; }
    const id = J.t - e.t; if (id > 5) { est[i] = null; continue; } if (e.k < 4) { e.v.y -= 9.8 * dt; e.p.addScaledVector(e.v, dt); e.ro.addScaledVector(e.gi, dt); if (e.p.y < e.chao + .006) { e.p.y = e.chao + .006; e.k++; if (e.v.y < -.7 && e.k < 4) { e.v.y *= -rnd(.22, .4); e.v.x *= .55; e.v.z *= .55; e.gi.multiplyScalar(.5); } else { e.k = 4; e.ro.x = 0; e.ro.z = 0; } } }
    const f = TE[e.w.classe], q = e.w.classe === 'escopeta', z = lim((5 - id) * 2, 0, 1), g = e.eu ? .8 : 1; mE.compose(e.p, qE.setFromEuler(eE.set(e.ro.x, e.ro.y, e.ro.z)), sE.set(f[0] * z * g, f[0] * z * g, f[1] * z * g)); gE.setMatrixAt(vis, mE); const l = .55 + e.l[3] * 1.1; gE.setColorAt(vis, q ? cE.setRGB(.5 * e.l[0] * l, .045 * e.l[1] * l, .03 * e.l[2] * l) : cE.setRGB(.86 * e.l[0] * l, .58 * e.l[1] * l, .2 * e.l[2] * l)); vis++;
  } gE.count = vis; gE.visible = vis > 0; if (vis) { gE.instanceMatrix.needsUpdate = true; gE.instanceColor.needsUpdate = true; }
}
/* ===== explosao e clarao ===== */
function explosao(d) {
  const p = q1.copy(d.p); p.y += .15; claro(p); const k = Q.part, r = amb[0], g = amb[1], b = amb[2], so = solAqui, chao = chaoDe(p), red = J.op.reduz ? .5 : 1; acende(q3.copy(p).setY(p.y + .5), '#ffb066', 90, .22, 18);
  nasce(ficha(p, { y: .4, vida: .08, ta: 5, tb: 7, r: 4.5 * red, g: 3.3 * red, b: 2 * red, fr: 14, modo: 1, soma: 1 })); nasce(ficha(p, { y: .3, vida: .05, ta: 2.2, tb: 3, rot: rnd(6.28), r: 9 * red, g: 7.6 * red, b: 5.4 * red, fr: 8 + um(4), modo: 1, soma: 1 }));
  /* bola de fogo que rola para cima e apaga por dentro da fumaca */
  for (let i = 0; i < 9 * k + 3; i++) { const a = rnd(6.28), v = rnd(1.5, 6.5); nasce(ficha(p, { x: Math.cos(a) * .2, y: rnd(.1, .7), z: Math.sin(a) * .2, vx: Math.cos(a) * v, vy: rnd(1.5, 6), vz: Math.sin(a) * v, vida: rnd(.24, .5), ta: rnd(.7, 1.1), tb: rnd(1.9, 3.1), rot: rnd(6.28), vr: rnd(-2.4, 2.4), r: 6 * red, g: 3.7 * red, b: 2.2 * red, a: 1, freio: 6, grav: -1.4, fr: 6 + um(2), modo: 1, soma: .3 })); }
  /* fumaca escura do explosivo: sobe junto com a poeira */
  for (let i = 0; i < 10 * k + 5; i++) { const a = rnd(6.28), v = rnd(1, 5.5), e = rnd(.16, .36); nasce(ficha(p, { x: Math.cos(a) * .4, y: rnd(.1, .9), z: Math.sin(a) * .4, t0: rnd(.02, .09), vx: Math.cos(a) * v, vy: rnd(1.2, 5.5), vz: Math.sin(a) * v, vida: rnd(1.6, 2.9), ta: rnd(.8, 1.2), tb: rnd(2.6, 4.2), rot: rnd(6.28), vr: rnd(-.6, .6), r: r * e, g: g * e * .97, b: b * e * .93, a: rnd(.62, .85), freio: 3.4, grav: -.45, fr: um(4), sol: so, chao, ent: .06 })); }
  /* anel de poeira rente ao chao e jato de terra em leque */
  for (let i = 0, q = Math.round(16 * k + 6); i < q; i++) { const a = i / q * 6.283 + rnd(-.2, .2), v = rnd(6, 12); nasce(ficha(p, { y: .02, vx: Math.cos(a) * v, vy: rnd(.2, .9), vz: Math.sin(a) * v, vida: rnd(1, 2), ta: .4, tb: rnd(1.5, 2.5), rot: rnd(6.28), r: r * .58, g: g * .54, b: b * .48, a: .6, freio: 4.4, fr: um(6), sol: so, chao, ent: .04 })); }
  for (let i = 0; i < 9 * k + 2; i++) { const a = rnd(6.28), e = rnd(.5, 1.35), v = rnd(7, 14); nasce(ficha(p, { vx: Math.cos(a) * v * Math.cos(e), vy: v * Math.sin(e), vz: Math.sin(a) * v * Math.cos(e), vida: rnd(.5, .95), ta: .22, tb: rnd(.7, 1.2), rot: rnd(6.28), r: r * .3, g: g * .27, b: b * .23, a: .8, freio: 3.2, grav: 7, fr: 4 + um(2), sol: so, chao, ent: .03 })); }
  for (let i = 0; i < 26 * k; i++) { const a = rnd(6.28), v = rnd(4, 15), e = rnd(.2, 1.3); nasce(ficha(p, { vx: Math.cos(a) * v * Math.cos(e), vy: v * Math.sin(e), vz: Math.sin(a) * v * Math.cos(e), vida: rnd(.3, .9), ta: rnd(.012, .026), tb: .004, len: -.03, r: 9, g: 5, b: 1.8, freio: .9, grav: 9.8, fr: 13, modo: 1, soma: 1, chao, quica: .4 })); }
  for (let i = 0; i < 18 * k; i++) { const a = rnd(6.28), v = rnd(3, 9); nasce(ficha(p, { vx: Math.cos(a) * v, vy: rnd(2, 8), vz: Math.sin(a) * v, vida: rnd(.8, 1.7), ta: rnd(.02, .07), tb: .02, rot: rnd(6.28), vr: rnd(-16, 16), r: r * .25, g: g * .24, b: b * .22, freio: .4, grav: 9.8, fr: 15, modo: 2, chao, quica: .3 })); }
  if (d.n) Marcas.poe(q2.copy(d.p).setY(chao), CIMA, 'queimado', 2.7);
}
function estouro(d) { const p = q1.copy(d.p), red = J.op.reduz ? .4 : 1; claro(p); acende(p, '#eaf3ff', 120 * red, .16, 20); nasce(ficha(p, { vida: .09, ta: 2.6, tb: 3.8, r: 7 * red, g: 7.4 * red, b: 8 * red, fr: 14, modo: 1, soma: 1 })); nasce(ficha(p, { vida: .06, ta: 1, tb: 1.3, rot: rnd(6), r: 9 * red, g: 9 * red, b: 9 * red, fr: 8, modo: 1, soma: 1 })); const chao = chaoDe(p); for (let i = 0; i < 16 * Q.part; i++) nasce(ficha(p, { vx: rnd(-6, 6), vy: rnd(-1, 6), vz: rnd(-6, 6), vida: rnd(.15, .5), ta: .012, tb: .003, len: -.03, r: 8, g: 7.6, b: 7, grav: 9.8, fr: 13, modo: 1, soma: 1, chao, quica: .4 })); for (let i = 0; i < 5; i++) nasce(ficha(p, { vx: rnd(-1, 1), vy: rnd(.1, 1), vz: rnd(-1, 1), vida: rnd(.9, 1.7), ta: .2, tb: rnd(.7, 1.2), rot: rnd(6.28), r: amb[0] * .8, g: amb[1] * .8, b: amb[2] * .8, a: .4, freio: 3, grav: -.4, fr: um(4), sol: solAqui, chao, ent: .1 })); }
/* ===== fumaca da granada: por bola, algumas nuvens que giram devagar. Cada nuvem cobre a bola inteira, entao menos nuvens = mais opacas, nunca mais transparentes ===== */
const nuv = new Map(); let buf, geo, mat, malha, tela0 = 0;
function escreve(i, x, y, z, t, dx, dy, dz, l, r, g, b, a, ro, fr, mo, so, dn, ch, pe, ra) { const B = buf.array; i *= NV; B[i] = x; B[i + 1] = y; B[i + 2] = z; B[i + 3] = t; B[i + 4] = dx; B[i + 5] = dy; B[i + 6] = dz; B[i + 7] = l; B[i + 8] = r; B[i + 9] = g; B[i + 10] = b; B[i + 11] = a; B[i + 12] = ro; B[i + 13] = fr; B[i + 14] = mo; B[i + 15] = so; B[i + 16] = dn; B[i + 17] = ch; B[i + 18] = pe; B[i + 19] = ra; }
const X = {}; 'x y z t dx dy dz l r g b a ro fr mo so sol ch pe dn ra'.split(' ').forEach(k => { X[k] = new Float32Array(MAX); }); const ordem = new Uint16Array(MAX), chave = new Float32Array(MAX), maior = (a, b) => chave[b] - chave[a];
const caos = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function poeX(i, x, y, z, t, r, g, b, a, ro, fr, mo, so, sol, ch, pe, dx = 0, dy = 0, dz = 0, l = 0, dn = 0, ra = 0) { X.dn[i] = dn; X.ra[i] = ra; X.x[i] = x; X.y[i] = y; X.z[i] = z; X.t[i] = t; X.dx[i] = dx; X.dy[i] = dy; X.dz[i] = dz; X.l[i] = l; X.r[i] = r; X.g[i] = g; X.b[i] = b; X.a[i] = a; X.ro[i] = ro; X.fr[i] = fr; X.mo[i] = mo; X.so[i] = so; X.sol[i] = sol; X.ch[i] = ch; X.pe[i] = pe; }
function nuvens(k) {
  const cam = J.camera.position, por = 2; for (const f of fumacas) {
    const dn = densidade(f), cr = cresce(f); if (dn <= 0) continue; let q = nuv.get(f); if (!q) { claro(q0.copy(f.p).setY(f.p.y + 1.4)); nuv.set(f, q = { c: [amb[0] * .86, amb[1] * .87, amb[2] * .88], sol: solAqui, chao: chaoDe(f.p) }); }
    for (let i = 0; i < f.bolas.length; i++) { const b = f.bolas[i], r = b.r * cr; for (let j = 0; j < por && k < MAX - 1; j++) { const h = f.id * 97 + i * 11 + j * 5, a = caos(h) * 6.283 + (J.t - f.t0) * (.10 + .12 * caos(h + 1)) * (caos(h + 2) > .5 ? 1 : -1), d = j ? r * .34 : 0, op = 1 - .015 ** (1 / por), tom = .86 + .24 * caos(h + 4); poeX(k++, f.p.x + b.x * cr + Math.cos(a) * d, f.p.y + b.y * cr + (caos(h + 3) - .5) * d, f.p.z + b.z * cr + Math.sin(a) * d, r * 2 * (j ? 1.26 : 1.4), q.c[0] * tom, q.c[1] * tom, q.c[2] * tom, Math.min(1, op * 1.08) * dn, a * .8 + i, (i + j) % 4, 0, 0, q.sol, q.chao, 1, 0, 0, 0, 0, dn, j ? 0 : r); } }
  }
  /* dentro da nuvem: a mesma conta da regra decide quanto tapa na direcao em que olho */
  if (fumacas.length) { J.camera.getWorldDirection(q2); const e = espessura(cam, q3.copy(cam).addScaledVector(q2, 2.6)), e0 = espessura(cam, q3.copy(cam).addScaledVector(q2, .7)); const alvo = e0 > .02 ? lim(1 - Math.exp(-e * 2.6), 0, .985) : 0; tela0 += (alvo - tela0) * (1 - Math.exp(-(J.dt || .016) * 14)); } else tela0 = 0;
  if (tela0 > .01 && k < MAX) { let q = null; for (const v of nuv.values()) q = v; const z = q || { c: [.5, .5, .5], sol: 0 }, l = .85 + z.sol * .5; poeX(k++, cam.x + q2.x * .3, cam.y + q2.y * .3, cam.z + q2.z * .3, 3, z.c[0] * l, z.c[1] * l, z.c[2] * l, tela0, 0, 0, 3, 0, 0, -99, 0); } return k;
}
/* ===== por quadro ===== */
const noAr = new Map(), latas = new Map();
function monta(dt) {
  let k = 0; const t = J.t; for (let i = 0; i < n; i++) {
    const id = t - P.t0[i]; if (id < 0) continue; if (id >= P.vida[i] && !(id < dt * 1.01 && P.vida[i] > 0)) { tira(i--); continue; } const f = Math.min(1, id / P.vida[i]), pr = P.preso[i];
    if (P.freio[i] || P.grav[i] || P.vx[i] || P.vy[i] || P.vz[i]) { const fr = Math.exp(-P.freio[i] * dt); P.vx[i] *= fr; P.vy[i] = P.vy[i] * fr - P.grav[i] * dt; P.vz[i] *= fr; P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; if (P.quica[i] && P.y[i] < P.chao[i] + .01) { P.y[i] = P.chao[i] + .01; if (P.vy[i] < -.5) { P.vy[i] *= -P.quica[i]; P.vx[i] *= .6; P.vz[i] *= .6; P.vr[i] *= .5; } else { P.vy[i] = P.vx[i] = P.vz[i] = P.vr[i] = P.grav[i] = 0; } } }
    P.rot[i] += P.vr[i] * dt; let x = P.x[i], y = P.y[i], z = P.z[i], l = P.len[i], dx = 0, dy = 0, dz = 0; if (l) { const v = Math.hypot(P.vx[i], P.vy[i], P.vz[i]) || 1e-6; dx = P.vx[i] / v; dy = P.vy[i] / v; dz = P.vz[i] / v; if (l < 0) { l = Math.max(.015, -l * v); if (v < .05) l = 0; } }
    if (pr && J.eu) { Arma1p.boca(q0); x = q0.x; y = q0.y; z = q0.z; if (pr > 1) { x += dx * l; y += dy * l; z += dz * l; } }
    const mo = P.modo[i], ent = P.ent[i], cres = mo === 1 ? f : 1 - (1 - f) ** 2.2, al = P.a[i] * (ent ? Math.min(1, f / ent) : 1) * (mo === 0 ? (1 - f) ** 1.35 : mo === 1 ? (P.fr[i] === 13 ? 1 - f * f : P.fr[i] < 8 && P.fr[i] > 5 ? 1 - f * f : 1 - f * .6) : Math.min(1, (1 - f) * 4)), fogo = mo === 1 && P.fr[i] < 8, q = fogo ? (1 - f) ** 1.6 : 1, fg = fogo ? 1 - .5 * f : 1; // fogo que esfria vai para o vermelho
    poeX(k++, x, y, z, P.ta[i] + (P.tb[i] - P.ta[i]) * cres, P.r[i] * q, P.g[i] * q * fg, P.b[i] * q * fg * fg, al, P.rot[i], P.fr[i], mo, P.soma[i], P.sol[i], P.chao[i], mo === 0 ? 1 : 0, dx, dy, dz, l); if (k >= MAX - 1) break;
  }
  k = nuvens(k); const c = J.camera.position; for (let i = 0; i < k; i++) { ordem[i] = i; chave[i] = X.mo[i] === 3 ? 0 : (X.x[i] - c.x) ** 2 + (X.y[i] - c.y) ** 2 + (X.z[i] - c.z) ** 2; } if (k > 1) ordem.subarray(0, k).sort(maior);
  for (let j = 0; j < k; j++) { const i = ordem[j]; escreve(j, X.x[i], X.y[i], X.z[i], X.t[i], X.dx[i], X.dy[i], X.dz[i], X.l[i], X.r[i], X.g[i], X.b[i], X.a[i], X.ro[i], X.fr[i], X.mo[i], X.mo[i] === 0 ? X.sol[i] : X.so[i], X.dn[i], X.ch[i], X.pe[i], X.ra[i]); }
  if (!k) { escreve(0, 0, -50, 0, .01, 0, 0, 0, 0, 0, 0, 0, .001, 0, 0, 0, 0, 0, -99, 0, 0); } Efeitos.n = k; geo.instanceCount = Math.max(1, k); buf.clearUpdateRanges(); buf.addUpdateRange(0, Math.max(1, k) * NV); buf.needsUpdate = true;
}
export const Efeitos = {
  n: 0, nasce: (p, o) => nasce(ficha(p, o)), impacto,
  async inicia() {
    const [tp] = await Promise.all([textura('dados/efeitos/particulas.ktx2'), Marcas.inicia()]); geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * NV), NV, 1).setUsage(THREE.DynamicDrawUsage); ['iP', 'iD', 'iC', 'iE', 'iL'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
    mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tP: { value: tp }, uSol: { value: Mundo.sol }, uCorSol: { value: new THREE.Color(1, .92, .8).multiplyScalar(1.15) }, uPix: { value: .001 } } });
    malha = new THREE.Mesh(geo, mat); malha.frustumCulled = false; malha.renderOrder = 6; J.cena.add(malha); luz = new THREE.PointLight('#ffc27a', 0, 9, 2); J.cena.add(luz);
    const ge = new THREE.CylinderGeometry(.5, .5, 1, 7, 1).rotateX(Math.PI / 2), mE1 = new THREE.MeshBasicMaterial(); const nz = ge.attributes.normal, co = new Float32Array(nz.count * 3); for (let i = 0; i < nz.count; i++) { const v = .55 + .45 * nz.getY(i) + (Math.abs(nz.getY(i) - .7) < .25 ? .5 : 0); co[i * 3] = co[i * 3 + 1] = co[i * 3 + 2] = v; } ge.setAttribute('color', new THREE.BufferAttribute(co, 3)); mE1.vertexColors = true; gE = new THREE.InstancedMesh(ge, mE1, NE); gE.setColorAt(0, cE.set('#fff')); gE.count = 0; gE.frustumCulled = false; J.cena.add(gE);
    monta(.016);
  },
  passo(dt) {
    if (!malha) return; Marcas.passo(); mat.uniforms.uPix.value = 2 * Math.tan(J.camera.fov * Math.PI / 360) / Math.max(200, J.render.domElement.height); monta(dt); passoEst(dt); luz.intensity = lI * lim(1 - (J.t - lT) / lD, 0, 1) ** 1.5;
    for (const [g, m] of noAr) if (!granadas.includes(g)) { m.userData.solta(); noAr.delete(g); } for (const g of granadas) { let m = noAr.get(g); if (!m) { m = modeloMundo(g.tipo === 'frag' ? 'frag' : g.tipo); J.cena.add(m); noAr.set(g, m); m.rotation.set(rnd(6), rnd(6), 0); } m.position.copy(g.p); if (!g.parada) { m.rotation.x += g.giro.x * dt; m.rotation.y += g.giro.y * dt; m.rotation.z += g.giro.z * dt; } }
    for (const [f, m] of latas) if (!fumacas.includes(f)) { m?.userData.solta(); latas.delete(f); nuv.delete(f); } for (const f of fumacas) if (!latas.has(f)) { const m = modeloMundo('fumaca'); m.position.copy(f.p); m.position.y -= .02; m.rotation.set(Math.PI / 2, rnd(6), 0); J.cena.add(m); latas.set(f, m); }
  },
  limpa() { n = 0; est.length = 0; lI = 0; tela0 = 0; rt.clear(); Marcas.limpa(); }
};
E.on('tiro', d => { if (malha) tiro(d); }); E.on('explosao', d => { if (malha) explosao(d); }); E.on('estouro', d => { if (malha) estouro(d); });
E.on('ferrolho', d => { const w = ARMAS[d.arma]; if (malha && w) estojo(d.a, w, d.ejeta); }); E.on('ferrolho-fim', d => { if (d.corta) for (let i = 0; i < NE; i++) if (est[i] && !est[i].on && est[i].a === d.a) est[i] = null; });
E.on('facada', d => { if (!malha) return; if (d.alvo) { J.camera.getWorldDirection(q3); q2.copy(d.alvo.pos).setY(d.alvo.pos.y + 1.25); impacto({ p: q2.clone(), n: q3.clone().negate(), mat: 'carne', dir: q3.clone() }, .8); } else if (d.hit) impacto({ ...d.hit, dir: null }, .55); });
E.on('quica', d => { if (!malha || d.forca < .15) return; const m = IMP[d.mat]; if (!m?.po) return; claro(d.g.p); nasce(ficha(d.g.p, { vy: .3, vida: .45, ta: .05, tb: .3 * d.forca + .1, rot: rnd(6.28), r: amb[0] * m.po[0], g: amb[1] * m.po[1], b: amb[2] * m.po[2], a: .35, freio: 4, fr: 4 + um(2), sol: solAqui, chao: d.g.p.y - .06, ent: .1 })); });
/* passo na poca e corrida em terra ou areia */
E.on('passo', d => { if (!malha || (d.mat !== 'agua' && d.mat !== 'terra' && d.mat !== 'areia') || d.forca < .5 || J.camera.position.distanceToSquared(d.a.pos) > 400) return; claro(d.a.pos); if (d.mat === 'agua') impacto({ p: q2.copy(d.a.pos).clone(), n: CIMA, mat: 'agua', dir: BAIXO }, .4); else nasce(ficha(d.a.pos, { y: .05, vy: .25, vida: .7, ta: .1, tb: .5, rot: rnd(6.28), r: amb[0] * .5, g: amb[1] * .42, b: amb[2] * .33, a: .3, freio: 3, fr: 4 + um(2), sol: solAqui, chao: d.a.pos.y, ent: .1 })); });
E.on('partida', d => { if (malha && (d.fase === 'contagem' || d.fase === 'parada' || d.fase === 'compra')) Efeitos.limpa(); });
