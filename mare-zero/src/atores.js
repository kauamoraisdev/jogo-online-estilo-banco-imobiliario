/* Atores (jogador local, bots e remotos): criacao, movimento e estado da arma. A mesma conta vale para todos. */
import * as THREE from 'three';
import { E, J, V, lim, suave, ang } from './base.js';
import { FIS, ARMAS, INSPECAO } from './config.js';
import { Mundo } from './mundo.js';
/* tipo: 'eu' | 'bot' | 'remoto' */
/* sorteio proprio do ator: mesma semente e mesmos comandos = mesmo resultado, em qualquer fps */
const semente = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 || 1; };
export const sorteio = a => { let x = a.rs; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; a.rs = x >>> 0 || 1; return a.rs / 4294967296; };
export function novoAtor(id, nome, time, tipo) {
  const a = { id, nome, time, tipo, pos: V(), vel: V(), yaw: 0, pitch: 0, recP: 0, recY: 0, agachado: false, ag: 0, chao: true, tAr: 0, mirando: false, ads: 0, corre: false, vida: 100, vivo: false, tDano: -99, tMorte: 0, tNasce: 0, prote: 0, arma: 'serra4', kit: ['serra4', 'cais9', 'faca'], skins: {}, vis: V(), ant0: V(), pronto: 0, acao: 0, conf: true, insp: null, rs: semente(id), granadas: 1, mun: {}, estado: 'pronta', t0: 0, t1: 0, prox: 0, rajada: 0, tTiro: -9, kills: 0, mortes: 0, assist: 0, seq: 0, danos: new Map(), passoD: 0, dir: V() };
  J.atores.set(id, a); if (tipo === 'eu') J.eu = a; E.emit('ator', { a }); return a;
}
export function tiraAtor(id) { const a = J.atores.get(id); if (!a) return; J.atores.delete(id); if (J.eu === a) J.eu = null; E.emit('ator-sai', { a }); }
export function nasce(a, s) {
  a.pos.set(s[0], s[1] + .02, s[2]); a.vis.copy(a.pos); a.ant0.copy(a.pos); a.insp = null; a.vel.set(0, 0, 0); a.yaw = s[3] || 0; a.pitch = a.recP = a.recY = 0; a.agachado = false; a.ag = 0; a.mirando = false; a.ads = 0; a.vida = 100; a.vivo = true; a.caiu = false; a.tNasce = J.t; a.prote = J.t + 1.6; a.seq = 0; a.danos.clear(); a.granadas = 1;
  for (const k of a.kit) a.mun[k] = { pente: ARMAS[k].pente, reserva: ARMAS[k].reserva }; troca(a, a.kit[0], true); E.emit('renasce', { a });
}
/* posicao para desenhar (entre dois passos do relogio fixo) */
export const olhoVis = (a, v = V()) => v.set(a.vis.x, a.vis.y + FIS.olho + (FIS.olhoAg - FIS.olho) * a.ag, a.vis.z);
export const olho = (a, v = V()) => v.set(a.pos.x, a.pos.y + FIS.olho + (FIS.olhoAg - FIS.olho) * a.ag, a.pos.z);
export const miraDir = (a, v = V()) => { const y = a.yaw + a.recY, p = lim(a.pitch + a.recP, -1.54, 1.54); return v.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); };
export const inimigo = (a, b) => a !== b && (a.time < 0 || a.time !== b.time);
/* c = comandos: {x,z} de -1 a 1 no referencial do ator (z<0 = frente), pula, agacha, mira */
export function move(a, c, dt) {
  const w = ARMAS[a.arma]; a.agachado = !!c.agacha || (a.agachado && !podeLevantar(a)); a.ag = suave(a.ag, a.agachado ? 1 : 0, 13, dt); a.mirando = !!c.mira && !!w.miraFov && a.estado === 'pronta'; a.ads = lim(a.ads + (a.mirando ? dt : -dt) / (w.miraT || .15), 0, 1);
  let x = c.x || 0, z = c.z || 0; const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const mag = Math.min(1, m); a.corre = !a.agachado && !a.mirando && z < -.55 && mag > .85;
  const max = (a.agachado ? FIS.agacha : a.mirando ? FIS.mira : a.corre ? FIS.corre : FIS.anda + (FIS.corre - FIS.anda) * .55) * w.vel, s = Math.sin(a.yaw), k = Math.cos(a.yaw), dx = (x * k + z * s) * max, dz = (z * k - x * s) * max;
  if (a.chao) { const v = Math.hypot(a.vel.x, a.vel.z); if (v > .01) { const q = Math.max(0, v - Math.max(v, 1.5) * FIS.atrito * dt * (mag < .1 ? 1 : .35)) / v; a.vel.x *= q; a.vel.z *= q; } }
  const ax = dx - a.vel.x, az = dz - a.vel.z, al = Math.hypot(ax, az), ac = (a.chao ? FIS.acel : FIS.acelAr) * dt; if (al > .001 && (mag > .05 || a.chao)) { const q = Math.min(1, ac / al); a.vel.x += ax * q; a.vel.z += az * q; }
  if (c.pula && a.chao && !a.agachado && J.t - (a.tPulo || -1) > .35) { a.vel.y = FIS.pulo; a.chao = false; a.tPulo = J.t; E.emit('pulo', { a }); }
  const antes = a.chao, ar = a.tAr, vy = -a.vel.y; Mundo.anda(a, dt); a.tAr = a.chao ? 0 : a.tAr + dt; if (a.chao && ar > .22) E.emit('pouso', { a, forca: lim(vy / 9, .15, 1), mat: Mundo.piso(a.pos) }); passos(a, dt);
}
export function passos(a, dt) { const v = Math.hypot(a.vel.x, a.vel.z); if (!a.chao || v < .6) { a.passoD = Math.min(a.passoD, .6); return; } a.passoD += v * dt / (a.agachado ? 1.25 : a.corre ? 1.75 : 1.45); if (a.passoD >= 1) { a.passoD -= 1; a.pe = !a.pe; E.emit('passo', { a, pe: a.pe, mat: Mundo.piso(a.pos), forca: a.agachado ? .22 : a.mirando ? .35 : a.corre ? 1 : .6 }); } }
function podeLevantar(a) { return !Mundo.raio(V(a.pos.x, a.pos.y + FIS.altAg - .1, a.pos.z), V(0, 1, 0), FIS.alt - FIS.altAg + .1); }
/* ===== acoes da arma. Cada acao tem numero (a.acao) para animacao, som e rede nao tocarem duas vezes.
   a.pronto = instante em que pode atirar (separado da municao). a.conf = a municao desta recarga ja entrou. ===== */
export function paraInspecao(a) { if (a.insp) { const i = a.insp; a.insp = null; E.emit('inspeciona-fim', { a, id: i.id, corta: J.t < i.t1 }); } }
export function inspeciona(a) { if (a.estado !== 'pronta' || a.insp || a.ads > .1 || J.t < a.pronto) return false; a.insp = { id: ++a.acao, t0: J.t, t1: J.t + INSPECAO }; E.emit('inspeciona', { a, arma: a.arma, id: a.insp.id, dur: INSPECAO }); return true; }
/* cancela a recarga: antes de conf volta ao estado anterior; depois de conf a municao fica e a prontidao nao adianta */
export function cancelaRecarga(a) { if (a.estado !== 'recarregando') return false; const antes = !a.conf; a.estado = 'pronta'; a.pronto = antes ? J.t + .16 : Math.max(J.t, a.t1); a.seq = 0; E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, corta: true, valeu: !antes }); return true; }
export function troca(a, k, ja) { if (!ARMAS[k] || (k === a.arma && !ja)) return false; paraInspecao(a); cancelaRecarga(a); if (!a.mun[k]) a.mun[k] = { pente: ARMAS[k].pente, reserva: ARMAS[k].reserva }; a.ant = a.arma; a.arma = k; a.estado = 'sacando'; a.t0 = J.t; a.t1 = J.t + ARMAS[k].saca; a.pronto = a.t1; a.rajada = 0; a.recP = a.recY = 0; E.emit('troca', { a, arma: k, ja, id: ++a.acao }); return true; }
export function recarrega(a) { const w = ARMAS[a.arma], m = a.mun[a.arma]; if (!w.conf || a.estado !== 'pronta' || J.t < a.pronto || m.pente >= w.pente || m.reserva <= 0) return false; paraInspecao(a); const seca = m.pente === 0; a.estado = 'recarregando'; a.t0 = J.t; a.seca = seca; a.conf = false; a.seq = 0; a.idRec = ++a.acao; const dur = w.umPorUm ? w.entra : seca ? w.rec2 : w.rec1; a.t1 = J.t + dur; E.emit('recarga', { a, arma: a.arma, id: a.idRec, dur, conf: w.conf, fases: w.fases, seca, umPorUm: !!w.umPorUm }); return true; }
/* anda o estado da arma 1 passo; atira(a) vem de combate.js. c = {atira (segurando), atirou (acabou de apertar), recarrega, inspeciona} */
export function arma(a, c, dt, atira) {
  const w = ARMAS[a.arma], m = a.mun[a.arma];
  if (a.insp) { if (c.atira || c.atirou || c.recarrega || c.mira || J.t >= a.insp.t1) paraInspecao(a); }
  if (a.estado === 'sacando' && J.t >= a.t1) a.estado = 'pronta';
  if (a.estado === 'recarregando') {
    if (w.umPorUm) { // cartucho por cartucho: entra em conf, pronto no fim de cada um
      if (a.seq && !a.conf && J.t >= a.t0 + w.conf) { a.conf = true; m.pente++; m.reserva--; E.emit('recarga-conf', { a, arma: a.arma, id: a.idRec }); }
      if (c.atirou && m.pente > 0) cancelaRecarga(a);
      else if (J.t >= a.t1) { if (m.pente >= w.pente || m.reserva <= 0) { a.estado = 'pronta'; a.seq = 0; E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, seca: a.seca }); } else { a.seq++; a.conf = false; a.t0 = a.t1; a.t1 += w.cartucho; E.emit('cartucho', { a, arma: a.arma, id: ++a.acao, dur: w.cartucho, conf: w.conf }); } }
    } else {
      if (!a.conf && J.t >= a.t0 + w.conf) { a.conf = true; const n = Math.min(w.pente - m.pente, m.reserva); m.pente += n; m.reserva -= n; E.emit('recarga-conf', { a, arma: a.arma, id: a.idRec }); }
      if (!a.conf && c.atirou && m.pente > 0) cancelaRecarga(a); else if (J.t >= a.t1) { a.estado = 'pronta'; a.pronto = a.t1; E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, seca: a.seca }); }
    }
  }
  if (c.recarrega) recarrega(a); if (c.inspeciona) inspeciona(a);
  if (a.estado === 'pronta' && J.t >= a.prox && J.t >= a.pronto && (w.auto ? c.atira : c.atirou || c.fila)) {
    if (w.tipo === 'faca') { a.prox = J.t + 60 / w.cad; a.acao++; atira(a); }
    else if (w.tipo === 'granada') { a.prox = J.t + .7; a.acao++; atira(a); }
    else if (m.pente > 0) { if (J.t - a.tTiro > .28) a.rajada = 0; m.pente--; const per = 60 / w.cad; a.prox = J.t - a.prox < dt * 1.5 ? a.prox + per : J.t + per; a.acao++; atira(a); a.tTiro = J.t; a.rajada++; const n = w.padrao.length, f = (a.agachado ? .78 : 1) * (a.ads > .5 ? .86 : 1) * (a.rajada === 1 ? .7 : 1), g = Math.PI / 180; a.recP += w.rec[0] * f * g * (a.rajada > 9 ? .55 : 1); a.recY += (w.padrao[(a.rajada - 1) % n] * .8 + (sorteio(a) - .5) * .7) * w.rec[1] * f * g; if (m.pente === 0) E.emit('vazio', { a, arma: a.arma }); }
    else { a.prox = J.t + .25; if (!recarrega(a)) E.emit('seco', { a }); }
  }
  if (a.estado === 'pronta' && w.pente > 1 && m.pente === 0 && m.reserva > 0 && J.t - a.tTiro > .3) recarrega(a);
  if (J.t - a.tTiro > .09) { a.recP = suave(a.recP, 0, w.volta || 7, dt); a.recY = suave(a.recY, 0, w.volta || 7, dt); }
}
/* espalhamento atual em graus (tambem usado pela mira do HUD) */
export function espalha(a) { const w = ARMAS[a.arma]; if (!w.esp) return 0; const v = Math.min(1, Math.hypot(a.vel.x, a.vel.z) / FIS.corre); return ((w.esp + (w.espMira - w.esp) * a.ads) + w.espMov * v * (1 - a.ads * .72) + (a.chao ? 0 : 4.5) + Math.min(8, a.rajada) * .11 * (J.t - a.tTiro < .25 ? 1 : 0)) * (1 - .24 * a.ag); }
/* ===== corpo para acerto: capsulas a partir do estado (igual em todos os celulares) ===== */
export function partes(a, l = []) {
  const g = a.ag, s = Math.sin(a.yaw), k = Math.cos(a.yaw), f = (x, y, z) => V(a.pos.x + x * k + z * s, a.pos.y + y, a.pos.z + z * k - x * s), m = (p, q) => p + (q - p) * g; l.length = 0;
  l.push({ parte: 'cabeca', a: f(0, m(1.64, 1.14), m(-.05, -.14)), b: f(0, m(1.72, 1.22), m(-.05, -.14)), r: .115 }, { parte: 'tronco', a: f(0, m(1.0, .52), 0), b: f(0, m(1.42, .95), m(0, -.08)), r: .205 }, { parte: 'perna', a: f(.11, m(.92, .5), 0), b: f(.13, .1, m(0, .12)), r: .1 }, { parte: 'perna', a: f(-.11, m(.92, .5), 0), b: f(-.13, .1, m(0, -.22)), r: .1 }); return l;
}
const A = V(), B = V(), C = V();
/* raio (o,d normalizado) contra capsula: distancia ou -1 */
export function raioCapsula(o, d, c) { A.subVectors(c.b, c.a); B.subVectors(o, c.a); const dd = A.dot(A), nd = d.dot(A), md = B.dot(A), mn = B.dot(d), bb = dd - nd * nd, k = B.dot(B) - c.r * c.r; let s = 0, t; if (bb > 1e-9) { s = lim((md - nd * mn) / bb, 0, 1); } t = s * nd - mn; if (t < 0) t = 0; C.copy(c.a).addScaledVector(A, s); const e = C.sub(o).addScaledVector(d, -t).length(); return e > c.r ? -1 : Math.max(0, t - Math.sqrt(c.r * c.r - e * e)); }
