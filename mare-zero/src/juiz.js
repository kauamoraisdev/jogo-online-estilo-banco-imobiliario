/* Confere o que chega dos outros celulares antes de valer, para ninguem trapacear na sala. So o dono da sala julga. Dono: diretor.
   tiroVale(a, b, o): quem atirou esta vivo, tem a arma, nao passou do dano nem da cadencia dela e via (ou atravessava) o alvo ha pouco. Ha folga para a demora da internet: na duvida, vale.
   lembra(): guarda onde cada um estava (15 x por segundo), para julgar o tiro pelo que o atirador via. */
import { J, V } from './base.js';
import { ARMAS, GRANADAS, MATERIAL } from './config.js';
import { Mundo } from './mundo.js';
import { danoEm } from './combate.js';
import { Partida } from './partida.js';
const fin = Number.isFinite, KA = Object.keys(ARMAS), N = 12, o1 = V(), o2 = V(), d = V(), lado = V();
export const tem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
export const vet = (v, m) => Array.isArray(v) && v.length === 3 && v.every(x => fin(x) && Math.abs(x) <= m);
/* [id, x, y, z (cm), giro, altura do olhar, marcas, arma, vida] */
export const estadoBom = (e, id) => Array.isArray(e) && e.length >= 9 && e[0] === id && e.slice(1, 9).every(fin) && Math.abs(e[1]) < 6000 && Math.abs(e[3]) < 6000 && e[2] > -1500 && e[2] < 3000 && e[7] >= -1 && e[7] < KA.length;
/* ninguem anda mais rapido que o possivel. Quem acabou de nascer pode pular; salto estranho so vale depois de 2,5 s (para nunca prender quem ficou sem rede) */
export function anda(a, e, t) { const u = a.nb?.l[a.nb.l.length - 1]; if (!u || !a.vivo || J.t - (a.tNasce ?? -99) < 3 || t <= u.t || Math.hypot(e[1] / 100 - u.x, e[3] / 100 - u.z) < (t - u.t) * 7.5 + 2) { a.salta = 0; return true; } if (!a.salta) a.salta = J.t; if (J.t - a.salta < 2.5) return false; a.salta = 0; return true; }
export const tiroBom = o => fin(o.s) && fin(o.a) && !!KA[o.a] && vet(o.d, 10500);
export const comprou = i => tem(ARMAS, i) || tem(GRANADAS, i) || i === 'colete' || i === 'capacete';
export function lembra() { for (const a of J.atores.values()) { const h = a.onde || (a.onde = { l: [], i: 0 }), q = h.l[h.i] || (h.l[h.i] = { x: 0, y: 0, z: 0, ag: 0, t: 0 }); q.x = a.pos.x; q.y = a.pos.y; q.z = a.pos.z; q.ag = a.ag > .5 ? 1 : 0; q.t = J.t; h.i = (h.i + 1) % N; } }
/* lugares recentes, do mais novo ao mais antigo; os que o proprio celular mandou vem antes */
function lugares(a, n, cru) { const r = [{ x: a.pos.x, y: a.pos.y, z: a.pos.z, ag: a.ag > .5 ? 1 : 0 }]; if (cru && a.nb) for (let i = a.nb.l.length - 1; i >= 0 && r.length < 4; i--) { const q = a.nb.l[i]; r.push({ x: q.x, y: q.y, z: q.z, ag: q.f & 2 ? 1 : 0 }); } const h = a.onde; if (h) for (let k = 1; k <= N && r.length < n; k += 2) { const q = h.l[(h.i - k + N * 2) % N]; if (q && J.t - q.t < 1.1) r.push(q); } return r; }
function passa(w) { // de o1 ate o2: livre, ou so madeira, vidro e pano que esta arma atravessa
  const L = o1.distanceTo(o2); if (L < .3) return true; d.subVectors(o2, o1).divideScalar(L); let t = 0; for (let k = 0; k < 7; k++) { const m = Mundo.raio(lado.copy(o1).addScaledVector(d, t), d, L - t); if (!m) return true; if (!w.fura || !MATERIAL[m.mat]?.fura) return false; t += m.dist + .012; if (t >= L) return true; } return false;
}
function via(a, b, w) { const de = lugares(a, 7, true), la = lugares(b, 7, false); for (const q of la) for (const p of de) { o1.set(p.x, p.y + (p.ag ? 1.14 : 1.66), p.z); const nx = q.z - p.z, nz = p.x - q.x, n = Math.hypot(nx, nz) || 1, al = q.ag ? 1.28 : 1.8; for (const [h, s] of [[.72, 0], [.93, 0], [.72, .26], [.72, -.26], [.25, 0]]) { o2.set(q.x + nx / n * s, q.y + al * h, q.z + nz / n * s); if (passa(w)) return true; } } return false; }
const perto = (a, b) => { let m = 1e9; for (const p of lugares(a, 7, true)) for (const q of lugares(b, 7, false)) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)); return m; };
/* devolve '' se vale, ou o motivo */
export function tiroVale(a, b, o) {
  if (!a || !b || a === b || !b.vivo) return 'alvo'; if (!a.vivo && J.t - a.tMorte > .4) return 'morto'; if (Partida.times() && a.time === b.time) return 'colega';
  if (!fin(o.d) || o.d <= 0 || !tem(ARMAS, o.arma) || !vet(o.dir, 1.2)) return 'formato'; const w = ARMAS[o.arma]; if (w.tipo === 'granada' || !(w.tipo === 'faca' || a.kit?.includes(o.arma))) return 'arma'; const dist = perto(a, b);
  if (w.tipo === 'faca') { if (dist > w.alcance + 1.6) return 'longe'; if (o.d > w.costas) return 'dano'; } else if (o.d > danoEm(w, Math.max(0, dist - 2)) * (w.chumbos || 1) * (o.parte === 'cabeca' ? w.cab : 1) + 1) return 'dano';
  const c = w.cad / 60, max = 2 + c * .6, j = a.juiz || (a.juiz = {}); let s = j[o.arma]; if (!s) s = j[o.arma] = { v: max, t: J.t }; s.v = Math.min(max, s.v + (J.t - s.t) * c * 1.12); s.t = J.t; if (s.v < 1) return 'cadencia'; if (!via(a, b, w)) return 'parede'; s.v--; return '';
}
/* granada de outro celular: sai de perto de quem jogou e com forca possivel. Devolve a carta limpa ou null */
export function granadaBoa(a, o) { const tp = o.tp || 'frag'; if (!a?.vivo || !tem(GRANADAS, tp) || !vet(o.p, 70) || !vet(o.v, 40)) return null; const g = GRANADAS[tp]; if (Math.hypot(...o.v) > g.forca + 9 || !lugares(a, 7, true).some(q => Math.hypot(o.p[0] - q.x, o.p[1] - q.y - 1.4, o.p[2] - q.z) < 3)) return null; return { k: 'g', p: o.p, v: o.v, tp, tt: fin(o.tt) ? Math.max(0, Math.min(g.pavio, o.tt)) : g.pavio }; }
