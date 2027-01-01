/* Tiros, faca, granadas, fumaca, clarao e dano. Emite: 'tiro' {a,arma,de,dirs,hits:[{p,n,mat,alvo,parte,dist,dir,saida}]}, 'facada', 'granada' {g}, 'quica' {g,forca,mat}, 'explosao' {p,por,n,mat}, 'acertei' {alvo,parte,dano,matou},
   'fumaca' {f,por}, 'fumaca-fim' {f}, 'estouro' {p,por,n,mat} (granada de luz no mundo), 'clarao' {a,forca,dur,p} (alguem ficou cego). */
import * as THREE from 'three';
import { E, J, V, lim } from './base.js';
import { ARMAS, GRANADAS, MATERIAL } from './config.js';
import { Mundo, MATS } from './mundo.js';
import { olho, miraDir, espalha, capsulas, raioCapsula, inimigo, troca, sorteio, danoFinal, ligaGranada } from './atores.js';
import { Partida } from './partida.js';
let rede = null; export const ligaRede = r => { rede = r; };
const sem = s => () => (s = (s * 16807) % 2147483647) / 2147483647, G = Math.PI / 180;
/* desvia d por (x, y) = tangente do angulo para o lado e para cima */
const ex = V(), ey = V(), CIMA = V(0, 1, 0), LADO = V(1, 0, 0);
function desvia(d, x, y) { ex.crossVectors(d, Math.abs(d.y) > .99 ? LADO : CIMA).normalize(); ey.crossVectors(ex, d); return d.clone().addScaledVector(ex, x).addScaledVector(ey, y).normalize(); }
function espalhaDir(d, graus, r) { if (!(graus > 0)) return d.clone(); const g = Math.tan(graus * G * Math.sqrt(r())), f = r() * Math.PI * 2; return desvia(d, Math.cos(f) * g, Math.sin(f) * g); }
/* desenho do chumbo da Duna: 1 no centro, 3 no meio, 5 na borda, sempre igual (so treme 6%) */
const CHUMBO = [[0, 0]]; for (let i = 0; i < 3; i++) CHUMBO.push([.45 * Math.sin(i * 2.0944), .45 * Math.cos(i * 2.0944)]); for (let i = 0; i < 5; i++) CHUMBO.push([.93 * Math.sin(i * 1.2566 + .6283), .93 * Math.cos(i * 1.2566 + .6283)]);
/* ===== caminho da bala: acertos em ordem. Atravessa pessoa (fuzil, precisao, apoio) e madeira, vidro e tecido, perdendo dano pela grossura ===== */
const ALC = 180, ray = new THREE.Ray(), fila = [], soma = []; let nF = 0, nS = 0;
const raio = (de, dir, perto) => { ray.origin.copy(de); ray.direction.copy(dir); return Mundo.bvh.raycastFirst(ray, THREE.DoubleSide, perto, ALC); };
const matDe = r => MATS[Mundo.mat[r.face.a]];
/* quem esta na linha: a parte mais proxima de cada um, em ordem de distancia (nF, fila) */
function naLinha(a, de, d) {
  nF = 0; for (const b of J.atores.values()) {
    if (b === a || !b.vivo) continue; const x = b.pos.x - de.x, y = b.pos.y + .85 - de.y, z = b.pos.z - de.z, t = x * d.x + y * d.y + z * d.z; if (t < -1.3 || t > ALC + 1.3 || x * x + y * y + z * z - t * t > 1.69) continue;
    let m = 1e9, parte = null; for (const c of capsulas(b)) { const q = raioCapsula(de, d, c); if (q >= 0 && q < m) { m = q; parte = c.parte; } } if (!parte) continue;
    let i = nF++; const n = fila[i] || { b: null, parte: '', d: 0 }; for (; i > 0 && fila[i - 1].d > m; i--) fila[i] = fila[i - 1]; fila[i] = n; n.b = b; n.parte = parte; n.d = m;
  }
}
export const danoEm = (w, dist) => w.dano * (1 - (1 - w.queda[2]) * lim((dist - w.queda[0]) / (w.queda[1] - w.queda[0]), 0, 1));
/* meu = conta o dano em soma[] (um registro por alvo) */
export function bala(a, de, dir, w, meu) {
  const hits = []; let t = 0, f = 1, i = 0; naLinha(a, de, dir);
  for (let k = 0; k < 8; k++) {
    const m = raio(de, dir, t), T = m ? m.distance : ALC;
    for (; i < nF && fila[i].d <= T; i++) {
      const { b, parte, d } = fila[i]; if (d < t && d > 0) continue; const p = de.clone().addScaledVector(dir, d); hits.push({ p, n: dir.clone().negate(), mat: 'carne', alvo: b, parte, dist: d, dir });
      if (meu && inimigo(a, b)) { const dano = danoEm(w, d) * f * (parte === 'cabeca' ? w.cab : parte === 'perna' ? w.perna : 1); let s = 0; while (s < nS && soma[s].b !== b) s++; const q = soma[s] || (soma[s] = {}); if (s === nS) { nS++; q.b = b; q.dano = 0; q.parte = parte; q.dir = dir; q.p = p; } q.dano += dano; if (parte === 'cabeca') q.parte = parte; }
      if (!w.corpo) return hits; f *= w.corpo;
    }
    if (!m) { hits.push({ p: de.clone().addScaledVector(dir, ALC), n: null, mat: null, dist: ALC, dir }); break; }
    const mat = matDe(m), n = m.face.normal; if (n.dot(dir) > 0) n.negate(); hits.push({ p: m.point, n, mat, dist: T, dir }); const c = MATERIAL[mat]?.fura; if (!c || !w.fura) break;
    /* face de saida: a proxima superficie virada para o outro lado. Outra face de frente do mesmo material ali perto = pilha de caixas, conta como macico; senao e uma chapa sem grossura */
    const s = raio(de, dir, T + 1e-4), sai = s && s.face.normal.dot(dir) > 0, cola = s && !sai && matDe(s) === mat && s.distance - T < 2.5, g = sai || cola ? s.distance - T : 0; f *= 1 - (c[0] + c[1] * g) / w.fura; if (f < .12) break;
    t = T + g + 1e-4; if (sai) hits.push({ p: s.point, n: s.face.normal, mat, dist: s.distance, dir, saida: true }); else if (!cola) hits.push({ p: m.point.clone(), n: n.clone().negate(), mat, dist: T, dir, saida: true });
  } return hits;
}
export function atira(a, s = 1 + Math.floor(sorteio(a) * 1e6), dirRemota) {
  const w = ARMAS[a.arma]; if (w.tipo === 'granada') { lanca(a); if (a.arma === 'granada') troca(a, a.ant && a.ant !== 'granada' ? a.ant : a.kit.find(Boolean)); return; } if (w.tipo === 'faca') return facada(a);
  const de = olho(a), r = sem(s), base = dirRemota || (w.chumbos > 1 ? miraDir(a) : espalhaDir(miraDir(a), espalha(a), r)), dirs = [], hits = [], meu = a.tipo !== 'remoto'; nS = 0; a.prote = 0; // atirou: acabou a protecao de quem nasceu
  if (w.chumbos > 1) { const g = Math.tan(espalha(a) * G), rr = sem(s + 7); for (const [x, y] of CHUMBO) { const d = desvia(base, (x + (rr() - .5) * .12) * g, (y + (rr() - .5) * .12) * g); dirs.push(d); for (const h of bala(a, de, d, w, meu)) hits.push(h); } }
  else { dirs.push(base); for (const h of bala(a, de, base, w, meu)) hits.push(h); }
  E.emit('tiro', { a, arma: a.arma, de, dirs, hits }); if (!meu && w.ciclo) { const c = w.ciclo; E.emit('ferrolho', { a, arma: a.arma, id: 0, bomba: !!w.bomba, ini: c.ini, abre: c.abre, ejeta: c.ejeta, fecha: c.fecha, fim: c.fim }); }
  if (meu) { rede?.tiro(a, s, base); for (let i = 0, n = nS; i < n; i++) { const q = soma[i]; acerta(a, q.b, q.dano, a.arma, q.parte, q.dir, q.p); } }
}
/* quem atira decide o acerto; quem manda na sala (J.dono) desconta a vida (Partida.fere aplica o colete) */
export function acerta(a, b, dano, arma, parte, dir, p) { if (J.t < b.prote || !b.vivo) return; if (a === J.eu) E.emit('acertei', { alvo: b, parte, dano, matou: b.vida - Math.round(danoFinal(b, dano, arma, parte).dano) <= 0, p }); if (J.dono) Partida.fere(b, dano, a, arma, parte, dir); else rede?.acerto(a, b, dano, arma, parte, dir); }
export function facada(a) {
  const w = ARMAS.faca, o = olho(a), d = miraDir(a); let alvo = null, md = w.alcance; a.prote = 0; for (const b of J.atores.values()) if (b.vivo && inimigo(a, b) && b.pos.distanceToSquared(a.pos) < 16) for (const c of capsulas(b)) { const q = raioCapsula(o, d, c, .16); if (q >= 0 && q < md) { md = q; alvo = b; } }
  const m = Mundo.raio(o, d, w.alcance), pega = alvo && !(m && m.dist < md); E.emit('facada', { a, alvo: pega ? alvo : null, hit: pega ? null : m }); rede?.evento('f', a);
  if (pega && a.tipo !== 'remoto') { const costas = Math.sin(alvo.yaw) * d.x + Math.cos(alvo.yaw) * d.z < -.5; acerta(a, alvo, costas ? w.costas : w.dano, 'faca', costas ? 'costas' : 'tronco', d, o.addScaledVector(d, md)); }
}
/* ===== granadas: g = {p, v, tipo ('frag'|'fumaca'|'luz'), t (quando estoura), por, giro, parada} ===== */
export const granadas = []; const RG = .06, NOMES = Object.keys(GRANADAS);
/* rem = {p, v, tipo, t} veio pela rede (t = pavio que falta) */
export function lanca(a, rem, tipo = 'frag', resta = GRANADAS[tipo].pavio, fraca) {
  if (rem) { tipo = NOMES.includes(rem.tipo) ? rem.tipo : 'frag'; resta = rem.t >= 0 ? rem.t : GRANADAS[tipo].pavio; } else { if (!(a.granadas?.[tipo] > 0)) return null; a.granadas[tipo]--; a.prote = 0; }
  let p = rem?.p, v = rem?.v; if (!rem) {
    /* sai da mao na frente do olho, mas nunca do outro lado de uma parede encostada */
    const d = miraDir(a), o = olho(a), m = Mundo.raio(o, d, .35 + RG * 2); p = o.clone().addScaledVector(d, m ? Math.max(0, m.dist - RG * 2) : .35); v = fraca ? a.vel.clone().multiplyScalar(.6) : d.multiplyScalar(GRANADAS[tipo].forca).add(CIMA2).addScaledVector(a.vel, .6);
  }
  const g = { p, v, tipo, t: J.t + resta, por: a, giro: V(Math.random() * 9, Math.random() * 9, 4), parada: false }; granadas.push(g); E.emit('granada', { g }); if (!rem) rede?.evento('g', a, { p, v, tipo, t: +resta.toFixed(3) }); return g;
}
const CIMA2 = V(0, 2.6, 0), dg = V();
ligaGranada((a, tipo, resta, fraca) => lanca(a, null, tipo, resta, fraca));
/* anda a granada: varre todo o caminho do passo (ate 4 quiques), entao nunca pula uma parede fina */
function rola(g, dt) {
  g.v.y -= 11 * dt; let r = dt; for (let k = 0; k < 4 && r > 1e-5; k++) {
    const l = g.v.length(); if (l < 1e-3) return; dg.copy(g.v).divideScalar(l); const m = Mundo.raio(g.p, dg, l * r + RG * 4); const cos = m ? Math.max(.25, -dg.dot(m.n)) : 1, ate = m ? Math.max(0, m.dist - RG / cos) : 1e9; if (ate >= l * r) { g.p.addScaledVector(g.v, r); return; }
    g.p.addScaledVector(dg, ate); r -= ate / l; const M = MATERIAL[m.mat] || MATERIAL.concreto, vn = g.v.dot(m.n), chao = m.n.y > .7; g.v.addScaledVector(m.n, -vn);
    if (vn < -.8) { g.v.multiplyScalar(M.raspa).addScaledVector(m.n, -vn * M.quica); g.giro.multiplyScalar(.7); E.emit('quica', { g, forca: Math.min(1, -vn / 9), mat: m.mat }); }
    else if (chao) { const h = g.v.length(), q = Math.max(0, h - (3 + 12 * (1 - M.raspa)) * dt); g.v.multiplyScalar(h > 0 ? q / h : 0); if (q < .15) { g.v.set(0, 0, 0); g.parada = true; return; } }
  }
}
export function passoCombate(dt) {
  for (let i = granadas.length - 1; i >= 0; i--) {
    const g = granadas[i]; if (!g.parada) rola(g, dt); if (g.p.y < -30) { granadas.splice(i, 1); continue; }
    if (J.t < g.t - 1e-6 || (GRANADAS[g.tipo].parada && !g.parada && J.t < g.t + 2)) continue; granadas.splice(i, 1); g.tipo === 'fumaca' ? solta(g) : g.tipo === 'luz' ? clareia(g) : explode(g);
  }
  for (let i = fumacas.length - 1; i >= 0; i--) if (J.t > fumacas[i].t1) E.emit('fumaca-fim', { f: fumacas.splice(i, 1)[0] });
}
/* partida ou rodada nova: nada da anterior fica no ar */
export function limpaCombate() { granadas.length = 0; while (fumacas.length) E.emit('fumaca-fim', { f: fumacas.pop() }); }
E.on('partida', d => { if (d.fase === 'contagem' || d.fase === 'parada' || d.fase === 'compra') limpaCombate(); });
/* parte do corpo exposta a explosao: peito 55%, cabeca 25%, pernas 20% */
const q1 = V(), c1 = V(), BAIXO = V(0, -1, 0);
const exposto = (c, b) => (Mundo.visivel(c, q1.set(b.pos.x, b.pos.y + 1.2 - .45 * b.ag, b.pos.z)) ? .55 : 0) + (Mundo.visivel(c, olho(b, q1)) ? .25 : 0) + (Mundo.visivel(c, q1.set(b.pos.x, b.pos.y + .4, b.pos.z)) ? .2 : 0);
function explode(g) {
  const w = ARMAS.granada, c = c1.copy(g.p); const m = Mundo.raio(c, BAIXO, 1.5), teto = Mundo.raio(c, CIMA, .3); c.y += teto ? teto.dist * .5 : .25; E.emit('explosao', { p: g.p.clone(), por: g.por, n: m?.n || null, mat: m?.mat }); if (!J.dono) return;
  for (const b of [...J.atores.values()]) {
    if (!b.vivo || J.t < b.prote || (b !== g.por && !inimigo(g.por, b))) continue; const d = Math.hypot(b.pos.x - c.x, b.pos.y + 1 - .4 * b.ag - c.y, b.pos.z - c.z); if (d > w.raio) continue; const e = exposto(c, b); if (!e) continue;
    const dano = w.dano * (1 - (d / w.raio) ** 1.5) * e, dir = V(b.pos.x - c.x, b.pos.y + 1 - .4 * b.ag - c.y, b.pos.z - c.z).normalize(); if (Math.round(dano) < 1) continue; Partida.fere(b, dano, g.por, 'granada', 'tronco', dir); if (g.por === J.eu && b !== J.eu) E.emit('acertei', { alvo: b, parte: 'tronco', dano, matou: !b.vivo });
  }
}
/* ===== fumaca: regra comum, igual em todos os perfis graficos. f = {id, p, r, t0, t1, por, bolas:[{x,y,z,r}]}.
   bolas (posicao em relacao a p, ja encurtadas pelas paredes) sao a forma exata da regra: o desenho segue as mesmas bolas, com cresce(f) e densidade(f). ===== */
export const fumacas = []; let nFum = 0; const FORMA = [[0, 1.2, 0]]; for (let i = 0; i < 6; i++) FORMA.push([Math.sin(i * 1.0472) * 2.1, 1.1, Math.cos(i * 1.0472) * 2.1]); for (let i = 0; i < 3; i++) FORMA.push([Math.sin(i * 2.0944 + .5) * 1.1, 2.6, Math.cos(i * 2.0944 + .5) * 1.1]);
const LIMIAR = 1.4, sf = V(), iA = new Float64Array(16), iB = new Float64Array(16); // precisa atravessar 1,4 m de fumaca cheia
export const cresce = (f, t = J.t) => { const k = lim((t - f.t0) / GRANADAS.fumaca.abre, 0, 1); return .15 + .85 * (1 - (1 - k) ** 3); };
export const densidade = (f, t = J.t) => t < f.t0 || t > f.t1 ? 0 : Math.min(1, (t - f.t0) / .5) * lim((f.t1 - t) / GRANADAS.fumaca.some, 0, 1);
function solta(g) {
  const w = GRANADAS.fumaca, o = g.p.clone(), bolas = []; const tz = Mundo.raio(o, CIMA, 4), alto = tz ? tz.dist : 4;
  for (const [x, y, z] of FORMA) { const h = Math.min(y, Math.max(.2, alto - .5)); c1.set(o.x, o.y + h, o.z); const l = Math.hypot(x, z); let k = 1, livre = 9; if (l > .01) { const m = Mundo.raio(c1, dg.set(x / l, 0, z / l), l + 1.6); if (m) { livre = m.dist; k = Math.min(l, Math.max(0, livre - .9)) / l; } } bolas.push({ x: x * k, y: h, z: z * k, r: Math.min(1.6, livre - l * k + .35) }); }
  const f = { id: ++nFum, p: o, r: w.raio, t0: J.t, t1: J.t + w.dura, por: g.por, bolas }; fumacas.push(f); E.emit('fumaca', { f, por: g.por });
}
/* ha fumaca bastante entre a e b para nao enxergar? Usado por visao dos bots, ajuda de mira, mira vermelha e radar */
export const bloqueia = (a, b) => espessura(a, b) >= LIMIAR;
/* metros de fumaca cheia entre a e b (para de contar quando ja tapou). O desenho usa a mesma conta */
export function espessura(a, b) {
  if (!fumacas.length) return 0; sf.subVectors(b, a); const L = sf.length(); if (L < .01) return 0; sf.divideScalar(L); let s = 0;
  for (const f of fumacas) {
    const dn = densidade(f); if (dn < .05) continue; let x = f.p.x - a.x, y = f.p.y + 1.4 - a.y, z = f.p.z - a.z, t = lim(x * sf.x + y * sf.y + z * sf.z, 0, L); if ((x - sf.x * t) ** 2 + (y - sf.y * t) ** 2 + (z - sf.z * t) ** 2 > f.r * f.r) continue; const k = cresce(f); let n = 0;
    for (const q of f.bolas) { x = f.p.x + q.x * k - a.x; y = f.p.y + q.y * k - a.y; z = f.p.z + q.z * k - a.z; t = x * sf.x + y * sf.y + z * sf.z; const r = q.r * k, e = r * r - (x * x + y * y + z * z - t * t); if (e <= 0) continue; const h = Math.sqrt(e), i0 = Math.max(0, t - h), i1 = Math.min(L, t + h); if (i1 <= i0 || n > 15) continue; let j = n++; for (; j > 0 && iA[j - 1] > i0; j--) { iA[j] = iA[j - 1]; iB[j] = iB[j - 1]; } iA[j] = i0; iB[j] = i1; }
    let ate = -1; for (let j = 0; j < n; j++) { if (iB[j] <= ate) continue; s += (iB[j] - Math.max(ate, iA[j])) * dn; ate = iB[j]; } if (s >= LIMIAR) return s; // trecho coberto, sem contar duas vezes onde as bolas se cruzam
  } return s;
}
/* parede e fumaca de uma vez */
export const enxerga = (a, b) => Mundo.visivel(a, b) && !bloqueia(a, b);
/* ===== clarao: depende de distancia, para onde a pessoa olha, parede e fumaca no caminho ===== */
function clareia(g) {
  const w = GRANADAS.luz, c = c1.copy(g.p), m = Mundo.raio(c, BAIXO, 1.5), teto = Mundo.raio(c, CIMA, .4); c.y += teto ? teto.dist * .5 : .3; E.emit('estouro', { p: g.p.clone(), por: g.por, n: m?.n || null, mat: m?.mat });
  for (const b of J.atores.values()) {
    if (!b.vivo || J.t < b.prote) continue; const o = olho(b, q1), d = o.distanceTo(c); if (d > w.alcance || !Mundo.visivel(c, o)) continue; const longe = 1 - lim((d - w.perto) / (w.alcance - w.perto), 0, 1), x = dg.subVectors(c, o).divideScalar(d || 1).dot(miraDir(b, sf));
    const olha = x > .7 ? 1 : x > -.2 ? .3 + .7 * (x + .2) / .9 : .3 * lim((x + 1) / .8, .35, 1); let forca = longe * olha; if (bloqueia(c, o)) forca *= .25; if (forca < .12) continue; cega(b, forca, forca * w.cega, g.p);
  }
}
export function cega(a, forca, dur, p) { if (cegueira(a) > forca) return; a.cegoT = J.t; a.cegoD = dur; a.cegoF = forca; E.emit('clarao', { a, forca, dur, p: p?.clone?.() }); }
/* quanto a pessoa esta cega agora, 0..1: cheio no comeco, depois volta aos poucos */
export function cegueira(a) { const k = a.cegoD > 0 ? (J.t - a.cegoT) / a.cegoD : 1; return k >= 1 ? 0 : a.cegoF * (k < .35 ? 1 : (1 - (k - .35) / .65) ** 1.4); }
