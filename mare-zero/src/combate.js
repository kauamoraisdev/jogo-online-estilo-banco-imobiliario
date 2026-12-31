/* Tiros, faca, granadas e dano. Emite: 'tiro' {a,arma,de,dirs,hits:[{p,n,mat,alvo,parte,dist,dir,saida}]}, 'facada', 'granada' {g}, 'quica' {g,forca,mat}, 'explosao' {p,por,n}, 'acertei' {alvo,parte,dano,matou}. */
import { E, J, V, lim } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { olho, miraDir, espalha, partes, raioCapsula, inimigo, troca, sorteio } from './atores.js';
import { Partida } from './partida.js';
let rede = null; export const ligaRede = r => { rede = r; };
const sem = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function espalhaDir(d, graus, r) { const g = graus * Math.PI / 180 * Math.sqrt(r()), f = r() * Math.PI * 2, cima = Math.abs(d.y) > .99 ? V(1, 0, 0) : V(0, 1, 0), x = V().crossVectors(d, cima).normalize(), y = V().crossVectors(x, d); return d.clone().addScaledVector(x, Math.cos(f) * Math.tan(g)).addScaledVector(y, Math.sin(f) * Math.tan(g)).normalize(); }
const ls = [];
/* o caminho de uma bala: acertos em ordem (atravessa madeira, vidro e tecido finos) */
export function bala(a, de, dir, w, conta) {
  const hits = []; let o = de.clone(), f = 1, andou = 0;
  for (let k = 0; k < 3; k++) {
    const m = Mundo.raio(o, dir, 180 - andou), max = m ? m.dist : 180 - andou; let alvo = null, parte, dist = max;
    for (const b of J.atores.values()) { if (b === a || !b.vivo) continue; const dx = b.pos.x - o.x, dz = b.pos.z - o.z, t = dx * dir.x + dz * dir.z + (b.pos.y + .9 - o.y) * dir.y; if (t < -1 || t > max + 1) continue; for (const c of partes(b, ls)) { const d = raioCapsula(o, dir, c); if (d >= 0 && d < dist) { dist = d; alvo = b; parte = c.parte; } } }
    if (alvo) { const p = o.clone().addScaledVector(dir, dist), D = andou + dist, q = w.queda, dano = w.dano * f * (1 - (1 - q[2]) * lim((D - q[0]) / (q[1] - q[0]), 0, 1)) * (parte === 'cabeca' ? w.cab : parte === 'perna' ? w.perna : 1); hits.push({ p, n: dir.clone().negate(), mat: 'carne', alvo, parte, dist: D, dir }); if (conta && inimigo(a, alvo)) conta(alvo, dano, parte, dir, p); f *= .5; o = p.clone().addScaledVector(dir, .5); andou = D + .5; if (w.tipo !== 'sniper' && w.tipo !== 'fuzil') break; continue; }
    if (!m) { hits.push({ p: o.clone().addScaledVector(dir, max), n: null, mat: null, dist: andou + max, dir }); break; }
    hits.push({ p: m.p.clone(), n: m.n.clone(), mat: m.mat, dist: andou + m.dist, dir }); if (!FURA[m.mat] || w.tipo === 'escopeta') break;
    const v = Mundo.raio(m.p.clone().addScaledVector(dir, .32), dir.clone().negate(), .31); if (!v) break; hits.push({ p: v.p.clone(), n: v.n.clone(), mat: m.mat, dist: andou + m.dist + .3, dir, saida: true }); f *= FURA[m.mat]; o = v.p.clone().addScaledVector(dir, .02); andou += m.dist + .3;
  } return hits;
}
const FURA = { madeira: .62, vidro: .9, tecido: .9 };
export function atira(a, s = 1 + Math.floor(sorteio(a) * 1e6), dirRemota) {
  const w = ARMAS[a.arma]; if (w.tipo === 'granada') return lanca(a); if (w.tipo === 'faca') return facada(a);
  const de = olho(a), r = sem(s), base = dirRemota || (w.chumbos > 1 ? miraDir(a) : espalhaDir(miraDir(a), espalha(a), r)), dirs = [], hits = [], meu = a.tipo !== 'remoto', som = new Map(), rr = sem(s + 7);
  for (let i = 0; i < w.chumbos; i++) { const d = w.chumbos > 1 ? espalhaDir(base, w.espMira + 1.6 * (1 - a.ads) + .8, rr) : base; dirs.push(d); hits.push(...bala(a, de, d, w, meu ? (b, dano, parte, dir, p) => { const q = som.get(b) || som.set(b, { dano: 0, parte, dir, p }).get(b); q.dano += dano; if (parte === 'cabeca') q.parte = parte; } : null)); }
  E.emit('tiro', { a, arma: a.arma, de, dirs, hits }); if (meu) { rede?.tiro(a, s, base); for (const [b, q] of som) acerta(a, b, q.dano, a.arma, q.parte, q.dir, q.p); }
}
/* quem atira decide o acerto; quem manda na sala (J.dono) desconta a vida */
export function acerta(a, b, dano, arma, parte, dir, p) { if (J.t < b.prote || !b.vivo) return; if (a === J.eu) E.emit('acertei', { alvo: b, parte, dano, matou: b.vida - dano <= 0, p }); if (J.dono) Partida.fere(b, dano, a, arma, parte, dir); else rede?.acerto(a, b, dano, arma, parte, dir); }
export function facada(a) {
  const w = ARMAS.faca, o = olho(a), d = miraDir(a); let alvo = null, md = w.alcance; for (const b of J.atores.values()) if (b.vivo && inimigo(a, b)) for (const c of partes(b, ls)) { const q = raioCapsula(o, d, { ...c, r: c.r + .16 }); if (q >= 0 && q < md) { md = q; alvo = b; } }
  const m = Mundo.raio(o, d, w.alcance), pega = alvo && !(m && m.dist < md - .3); E.emit('facada', { a, alvo: pega ? alvo : null, hit: pega ? null : m }); rede?.evento('f', a);
  if (pega && a.tipo !== 'remoto') { const costas = Math.sin(alvo.yaw) * d.x + Math.cos(alvo.yaw) * d.z < -.5; acerta(a, alvo, costas ? w.costas : w.dano, 'faca', costas ? 'costas' : 'tronco', d, o.addScaledVector(d, md)); }
}
/* ===== granadas ===== */
export const granadas = [];
export function lanca(a, rem) { if (!rem) { if (a.granadas <= 0) return; a.granadas--; } const w = ARMAS.granada, d = rem?.d || miraDir(a), p = rem?.p || olho(a).addScaledVector(d, .35), v = rem?.v || d.clone().multiplyScalar(w.forca).add(V(0, 2.6, 0)).addScaledVector(a.vel, .6); const g = { p, v, t: J.t + w.pavio, por: a, giro: V(Math.random() * 9, Math.random() * 9, 4) }; granadas.push(g); E.emit('granada', { g }); if (!rem) { rede?.evento('g', a, { p, v }); if (a.arma === 'granada') troca(a, a.ant && a.ant !== 'granada' ? a.ant : a.kit[0]); } }
export function passoCombate(dt) {
  for (let i = granadas.length - 1; i >= 0; i--) { const g = granadas[i]; g.v.y -= 11 * dt; const l = g.v.length(), d = g.v.clone().divideScalar(l || 1), m = l > .02 && Mundo.raio(g.p, d, l * dt + .06); if (m) { const vn = g.v.dot(m.n); g.p.copy(m.p).addScaledVector(m.n, .065); g.v.addScaledVector(m.n, -vn * 1.42).multiplyScalar(m.n.y > .7 ? .72 : .8); if (vn < -.8) E.emit('quica', { g, forca: Math.min(1, -vn / 9), mat: m.mat }); g.giro.multiplyScalar(.7); if (g.v.length() < .5) g.v.set(0, 0, 0); } else g.p.addScaledVector(g.v, dt); if (J.t >= g.t) { granadas.splice(i, 1); explode(g); } }
}
function explode(g) { const w = ARMAS.granada, c = g.p.clone().add(V(0, .25, 0)); const m = Mundo.raio(c, V(0, -1, 0), 1.5); E.emit('explosao', { p: g.p.clone(), por: g.por, n: m?.n || null, mat: m?.mat }); if (!J.dono) return; for (const b of J.atores.values()) { if (!b.vivo || (b !== g.por && !inimigo(g.por, b))) continue; const q = V(b.pos.x, b.pos.y + 1 - .4 * b.ag, b.pos.z), d = q.distanceTo(c); if (d > w.raio || J.t < b.prote || !(Mundo.visivel(c, q) || Mundo.visivel(c, olho(b)))) continue; const dano = w.dano * (1 - (d / w.raio) ** 1.5); Partida.fere(b, dano, g.por, 'granada', 'tronco', q.sub(c).normalize()); if (g.por === J.eu && b !== J.eu) E.emit('acertei', { alvo: b, parte: 'tronco', dano, matou: !b.vivo }); } }
