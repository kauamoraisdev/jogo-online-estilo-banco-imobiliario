/* Mapa de navegacao dos bots ja pronto em dados/mapa/nav.bin (feito por ferramentas/nav.mjs), para nao gastar 0,5 a 1,2 s montando na abertura. Dono: mz-desempenho.
   leNav(Mundo, arquivo) deixa Mundo igual ao que Mundo.montaNav() deixaria e devolve true. Devolve false (e o jogo monta na hora, como antes) se faltar o arquivo ou se o mapa mudou: a marca junta a colisao, os lugares de nascer, os objetivos e o tamanho do corpo. */
import { FIS } from './config.js';
import { MATS, SOM_PISO, DX, DZ } from './mundo.js';
export const GR = .5, BL = 24, MAGIA = 0x314e5a4d;
export function marcaNav(M) {
  let h = 2166136261; const n = x => { h = Math.imul(h ^ x, 16777619); }, p = M.geo.attributes.position.array, u = new Uint32Array(p.buffer, p.byteOffset, p.length); for (let i = 0; i < u.length; i++) n(u[i]); n(M.geo.index.count);
  const d = M.dados, s = JSON.stringify([d.spawns, d.objetivos, d.treino, FIS.raio, FIS.alt, FIS.altAg, GR, 1]); for (let i = 0; i < s.length; i++) n(s.charCodeAt(i)); return h >>> 0;
}
export function leNav(M, arq) {
  if (!arq || arq.byteLength < 16) return false; const d = new DataView(arq); if (d.getUint32(0, true) !== MAGIA) return false; const tj = d.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(arq, 8, tj))); if (h.marca !== marcaNav(M)) { console.info('nav.bin e de outro mapa: montando na hora'); return false; }
  let p = 8 + tj; const by = t => { const a = new Uint8Array(arq, p, t); p += t; return a; }, { n, nA, ng, nr, ys } = h, gi = by(n), gj = by(n), lado = by(n), mat = by(n), yi = by(n), tem = by(n), pul = by(n), capA = by(n), capB = by(n), porta = by(n), ab = by(ng * 8), ex = new Float32Array(arq.slice(p, p + ng * 4)); p += ng * 4; const rk = by(nr);
  const c = M.caixa, nx = M.nx = Math.ceil((c.max.x - c.min.x) / GR), nz = M.nz = Math.ceil((c.max.z - c.min.z) / GR), col = M.col = new Int32Array(nx * nz).fill(-1); M.x0 = c.min.x; M.z0 = c.min.z;
  const N = M.N = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), viz: new Int32Array(n * 8).fill(-1), pulo: new Uint8Array(n * 8), dist: new Float32Array(n * 8), base: new Float32Array(n), som: new Float32Array(n), expo: new Float32Array(n), ab: new Uint8Array(n * 8), capA: new Uint8Array(capA), capB: new Uint8Array(capB), porta: new Uint8Array(porta), bloco: new Uint16Array(n), prox: new Int32Array(n).fill(-1), zona: new Uint8Array(n) };
  const nos = M.nos = new Array(n), g = new Map();
  for (let i = 0; i < n; i++) {
    const a = gi[i], b = gj[i], t = lado[i] - 1, x = c.min.x + (a + .5) * GR + (t < 0 ? 0 : DX[t] * .17), z = c.min.z + (b + .5) * GR + (t < 0 ? 0 : DZ[t] * .17), y = ys[yi[i]], m = MATS[mat[i]]; nos[i] = { i, x, y, z, v: [], custo: 1, gi: a, gj: b, mat: m, torta: t >= 0 };
    N.x[i] = x; N.y[i] = y; N.z[i] = z; N.som[i] = SOM_PISO[m] || 1; N.zona[i] = i < nA ? 0 : 1; const q = a * nz + b; N.prox[i] = col[q]; col[q] = i; N.bloco[i] = (a >> 3) * BL + (b >> 3);
    const k = ((a >> 1) * 512 + (b >> 1)) * 16 + Math.round(y / 1.2); let v = g.get(k); if (v === undefined) { v = g.size; g.set(k, v); } for (let e = 0; e < 8; e++) N.ab[i * 8 + e] = ab[v * 8 + e]; N.expo[i] = ex[v];
  }
  let r = 0; for (let i = 0; i < n; i++) { const q = nos[i], m = tem[i]; for (let k = 0; k < 8; k++) if (m >> k & 1) { let s = col[(q.gi + DX[k]) * nz + q.gj + DZ[k]]; if (N.prox[s] >= 0) for (let e = rk[r++]; e > 0; e--) s = N.prox[s]; const o = i * 8 + k, w = nos[s]; N.viz[o] = s; N.pulo[o] = pul[i] >> k & 1; N.dist[o] = Math.hypot(w.x - q.x, w.z - q.z); q.v.push(w); } q.custo = m === 255 ? 1 : 1.6; }
  for (const q of nos) if (q.custo === 1 && q.v.some(s => s.custo === 1.6)) q.custo = 1.2; for (const q of nos) N.base[q.i] = q.custo;
  M.cel = nos.slice(0, nA); M.celTreino = nos.slice(nA); M.G = new Float32Array(n); M.M = new Int32Array(n); M.R = new Int32Array(n); M.id = 0; M.hF = new Float32Array(n * 4 + 64); M.hI = new Int32Array(n * 4 + 64); M.fila = []; M.job = null; M.pesoB = new Float32Array(BL * BL);
  M.saidas = h.saidas; M.cobre = []; for (let i = 0; i < nA; i++) if ((N.capA[i] || N.capB[i]) && !N.porta[i]) M.cobre.push(i); M.interesse = h.interesse; M.interesseTreino = h.interesseTreino; M.tat = {};
  const obj = M.dados.objetivos; for (const k in h.tat) { const t = h.tat[k]; for (const l of [0, 1]) for (const e of t.rotas[l]) { e.c = Int32Array.from(e.c); e.de = e.de < 0 ? null : t.vigia[l][e.de]; } M.tat[k] = { c: t.c, o: obj?.[k] || t.o, postos: t.postos, rotas: t.rotas, vigia: t.vigia }; }
  return true;
}
