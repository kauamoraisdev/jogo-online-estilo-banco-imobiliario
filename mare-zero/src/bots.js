/* Bots: adversarios e parceiros da maquina. Dono: mz-bots.
   REGRA DE OURO: um bot so le a posicao de um inimigo que ele esta VENDO agora (ve: cone de visao, parede, fumaca, clarao). Fora isso usa a memoria: o ultimo lugar visto, um som (com erro) ou o aviso de um parceiro (atrasado e impreciso).
   Cada bot guarda tudo em a.ia (pode ser zerado a qualquer hora: a.ia = null; ele recomeca). Sorteios: sorteio(ia) e sorteio(equipe), nunca Math.random, entao o mesmo comeco da o mesmo jogo em qualquer fps.
   Camadas, de cima para baixo: perigo (granada) > luta (alvo a vista) > cobertura > caca/espera (memoria) > ordem (plano da equipe na Intervencao, ronda nos outros modos). */
import { E, J, V, lim, ang } from './base.js';
import { ARMAS, GRANADAS } from './config.js';
import { Mundo, SOM_PISO, DX, DZ } from './mundo.js';
import { move, arma, olho, inimigo, troca, temGranada, sorteio } from './atores.js';
import { atira, enxerga, bloqueia, cegueira, granadas } from './combate.js';
import { Partida } from './partida.js';
import { Treino } from './treino.js';
import { Eco } from './eco.js';
export { Treino, Eco };
/* vista = ate onde nota (m); percebe = rapidez para notar (1/s); ouve = quanto escuta; reage = s entre notar e atirar; gira = giro maximo (rad/s); erro = erro da mira ao achar o alvo (graus), assenta = tempo para corrigir (s),
   mao = tremor (graus), atraso = quanto a mira anda atras do alvo (s), antecipa = parte do movimento do alvo que ele acompanha; recuo = parte do coice que compensa; pressa = quanto aceita atirar torto (1 = so em cima do corpo); cab = chance de mirar na cabeca; raj = tamanho das rajadas (1 = certo para a distancia);
   pausa entre rajadas (s); cobre = quanto usa cobertura; gran = quanto usa granada; esperto = chance de tomar a decisao certa; pensa = s entre decisoes */
export const NIVEIS = {
  facil: { vista: 34, percebe: 1.7, ouve: .65, reage: .62, gira: 3.1, erro: 9, assenta: .4, mao: .8, atraso: .14, antecipa: .65, recuo: .45, pressa: 1.7, cab: .03, raj: 1.7, pausa: [.4, .85], cobre: .35, gran: .3, esperto: .35, pensa: .27 },
  medio: { vista: 48, percebe: 4, ouve: .9, reage: .37, gira: 5, erro: 7, assenta: .25, mao: .52, atraso: .09, antecipa: .8, recuo: .6, pressa: 1.35, cab: .13, raj: 1.15, pausa: [.24, .5], cobre: .75, gran: .65, esperto: .7, pensa: .19 },
  dificil: { vista: 64, percebe: 8, ouve: 1.05, reage: .25, gira: 7, erro: 5.5, assenta: .18, mao: .42, atraso: .07, antecipa: .9, recuo: .78, pressa: 1.1, cab: .22, raj: 1, pausa: [.17, .34], cobre: 1, gran: .95, esperto: .95, pensa: .14 }
};
const G = Math.PI / 180, dA = V(), dB = V(), dC = V(), vivos = []; let nV = 0, tique = 0, buscas = 0;
const R = o => sorteio(o), entre = (o, a, b) => a + sorteio(o) * (b - a), N = () => Mundo.N;
/* ===== memoria de cada bot ===== */
const novoSaber = b => ({ b, per: 0, vis: 0, tronco: false, tVe: -99, tPrim: -99, t: -99, x: 0, y: 0, z: 0, vx: 0, vz: 0, err: 0, fonte: 0, tRec: -99 }); // fonte: 3 viu, 2 ouviu, 1 avisaram
function cria(a) {
  const nv = NIVEIS[a.nivel] || NIVEIS[Partida.nivel] || NIVEIS.medio;
  return a.ia = {
    rs: ((sorteio(a) * 4294967296) ^ SEM) >>> 0 || 1, nv, mem: [], alvo: null, est: 'ordem', tEst: J.t, prox: 0, tFerido: -99, feridoPor: null,
    mx: 0, my: 0, mz: 0, mg: 0, fx: 0, fz: 0, ex: 0, ey: 0, e0x: 0, e0y: 0, tGira: 0, tFogo: 0, wy: 0, wp: 0, cr: 0, cy: 0, cab: false, raj: 0, tRaj: 0, tiro0: 0, lado: 1, tLado: 0, agacha: false, para: false, tTat: 0, tat: 'duela', firme: 0,
    job: Mundo.novoPedido(), dest: -1, ci: 0, tPed: -99, anda: 0, wx: 0, wz: 0, passo: 1, quieto: false, px: a.pos.x, pz: a.pos.z, tp: J.t, preso: 0, presoT: 0, dx: 0, dz: 0, tDes: -1, pula: false,
    cob: -1, cobT: 0, pk: -1, sub: '', tSub: 0, oc: -1, ol: -1, ot: '', via: -1, tOrd: 0, tFica: 0, vl: 0, tVl: 0, ox: 0, oy: 0, oz: 0, lk: false, tViraAte: -1, vx: 0, vz: 0, fg: null, tFoge: 0, jog: null, tGran: J.t + 3 + (a.rs % 7), papel: 0, rota: 0, compra: -1, tCompra: 0, base: a.base || null, tSom: -99, olhou: -1, tOlhou: 0, varreT: -1
  };
}
const cer = a => a.ia || cria(a);
function saber(i, b) { const l = i.mem; for (let k = 0; k < l.length; k++) if (l[k].b === b) return l[k]; const s = novoSaber(b); l.push(s); return s; }
const idade = s => J.t - s.t, reta = (a, s) => Math.hypot(s.x - a.pos.x, s.z - a.pos.z), rumo = (a, x, z) => Math.atan2(a.pos.x - x, a.pos.z - z);
/* ===== equipes ===== */
const AV = 12, novaEq = t => ({ time: t, rs: 1 + t, chave: '', lado: 0, k: 'A', fase: '', t0: 0, prox: 0, ritmo: 1, tEntra: 0, atv: null, tAtv: 0, usou: '', hist: { A: 0, B: 0 }, seguidas: 0, eco: '', tGran: 0, av: Array.from({ length: AV }, () => ({ t: 1e9, b: null, x: 0, y: 0, z: 0 })), nAv: 0, visita: new Float32Array(64), alerta: { A: -99, B: -99 }, amea: { A: 0, B: 0 }, rodou: false, espera: 0, chama: 0, bots: [], fum: 0, luz: 0 });
let eq = [novaEq(0), novaEq(1), novaEq(2)], SEM = 1; const daEq = a => eq[a.time < 0 ? 2 : a.time];
function zera() { SEM = (Math.random() * 4294967296) >>> 0 || 1; eq = [novaEq(0), novaEq(1), novaEq(2)]; for (const e of eq) e.rs = (Math.imul(SEM ^ (e.time * 77 + 13), 2654435761) >>> 0) || 1; tique = 0; Mundo.limpaNav?.(); }
E.on('partida', d => { if (d.fase === 'contagem' || d.fase === 'parada') { zera(); for (const a of J.atores.values()) a.ia = null; } });
E.on('renasce', d => { if (d.a.ia) Mundo.cancela(d.a.ia.job); d.a.ia = null; esquece(d.a); d.a.quer = false; });
E.on('morte', d => { esquece(d.a); if (d.a.ia) Mundo.cancela(d.a.ia.job); d.a.quer = d.a.tipo === 'bot' ? false : d.a.quer; const I = Partida.int; if (I && J.dono) for (const k in Mundo.tat) if (!d.a.caiu && Mundo.tat[k].c >= 0 && dist2(d.a.pos, Mundo.tat[k].c) < 14 * 14) eq[d.a.time < 0 ? 2 : d.a.time].alerta[k] = J.t; });
E.on('ator-sai', d => esquece(d.a, true));
function esquece(b, tira) { for (const a of J.atores.values()) { const i = a.ia; if (!i) continue; if (i.alvo?.b === b) i.alvo = null; for (let k = 0; k < i.mem.length; k++) if (i.mem[k].b === b) { if (tira) i.mem.splice(k, 1); else { const s = i.mem[k]; s.per = s.vis = 0; s.t = s.tVe = -99; s.fonte = 0; } break; } } }
const dist2 = (p, c) => { const n = N(); return (p.x - n.x[c]) ** 2 + (p.z - n.z[c]) ** 2; };
/* ===== audicao: cada som tem um alcance (m); parede no meio corta quase metade; quanto mais longe, mais erra o lugar ===== */
function som(por, p, alc, certo) {
  if (!J.dono || !por || Partida.fase !== 'jogando') return; for (const b of J.atores.values()) {
    if (b.tipo !== 'bot' || !b.vivo || !inimigo(b, por)) continue; const x = p.x - b.pos.x, z = p.z - b.pos.z, d = Math.hypot(x, z); const i = cer(b), r = alc * i.nv.ouve; if (d > r) continue; if (d > r * .58 && alc < 45 && !Mundo.visivel(olho(b, dA), dB.set(p.x, p.y + 1, p.z))) continue;
    const s = saber(i, por); if (s.vis || (s.fonte === 3 && idade(s) < .5)) continue; const e = .4 + d * (certo ? .05 : .085) * (1.5 - .5 * i.nv.esperto); if (s.fonte >= 2 && idade(s) < .7 && s.err < e) continue;
    const g = R(i) * 6.283, q = Math.sqrt(R(i)) * e; s.x = p.x + Math.cos(g) * q; s.z = p.z + Math.sin(g) * q; s.y = p.y; s.vx = s.vz = 0; s.err = e; s.t = J.t; s.fonte = 2; if (J.t - i.tSom > .5) { i.tSom = J.t; i.prox = Math.min(i.prox, J.t + i.nv.reage * (.4 + .5 * R(i))); }
  }
}
E.on('passo', d => som(d.a, d.a.pos, (d.forca >= .9 ? 15 : d.forca >= .5 ? 9.5 : d.forca >= .3 ? 5.5 : d.forca >= .2 ? 3 : 2.2) * (SOM_PISO[d.mat] || 1)));
E.on('tiro', d => som(d.a, d.a.pos, ARMAS[d.arma].sup ? 15 : 70, true)); E.on('recarga', d => som(d.a, d.a.pos, 9)); E.on('pouso', d => som(d.a, d.a.pos, 5 + 8 * d.forca)); E.on('pulo', d => som(d.a, d.a.pos, 4)); E.on('facada', d => som(d.a, d.a.pos, 7)); E.on('granada-pino', d => som(d.a, d.a.pos, 8)); E.on('ferrolho', d => d.id && som(d.a, d.a.pos, 8)); E.on('troca', d => !d.ja && som(d.a, d.a.pos, 5));
E.on('objetivo', d => { const a = J.atores.get(d.id); if (a && d.passo === 'comeca') som(a, a.pos, 26, true); });
/* granada quicando perto: quem escuta foge (ou vira o rosto) */
E.on('quica', d => nota(d.g, 9)); E.on('granada', d => nota(d.g, 0));
function nota(g, r) { if (!J.dono || g.tipo === 'fumaca') return; for (const b of J.atores.values()) if (b.tipo === 'bot' && b.vivo) { const i = cer(b); if (i.fg === g || g.por === b) continue; const amigo = !inimigo(b, g.por), d = g.p.distanceTo(b.pos); if (!(d < r || (amigo && d < 14) || (d < 16 && vePonto(b, g.p)))) continue; if (R(i) < (amigo ? .5 : 0) + i.nv.esperto * (r ? .8 : .55)) { i.fg = g; i.tFoge = J.t + i.nv.reage * entre(i, .6, 1); } } }
const vePonto = (a, p) => Math.abs(ang(rumo(a, p.x, p.z) - a.yaw)) < 1 && cegueira(a) < .35 && enxerga(olho(a, dA), dB.copy(p));
E.on('dano', d => { const b = d.a; if (b.tipo !== 'bot' || !b.vivo || !d.por || d.por === b || !J.dono) return; const i = cer(b); i.tFerido = J.t; i.prox = Math.min(i.prox, J.t + .08 + i.nv.reage * .3); const s = saber(i, d.por); if (s.vis || (s.fonte === 3 && idade(s) < 1)) return; /* sente de que lado veio, nao o lugar exato */
  const l = d.dir ? Math.hypot(d.dir.x, d.dir.z) : 0, dd = Math.min(24, d.por.pos.distanceTo(b.pos)), k = dd * entre(i, .6, 1.3), g = (R(i) - .5) * .5; if (l < .1) return; const ux = -d.dir.x / l, uz = -d.dir.z / l; s.x = b.pos.x + (ux * Math.cos(g) - uz * Math.sin(g)) * k; s.z = b.pos.z + (ux * Math.sin(g) + uz * Math.cos(g)) * k; s.y = b.pos.y; s.vx = s.vz = 0; s.err = 2 + dd * .2; s.t = J.t; s.fonte = 2; });
/* ===== visao. 0 = nao ve, 1 = ve so o corpo, 2 = ve a cabeca ===== */
export function ve(a, b, n) {
  if (cegueira(a) > .35) return 0; const o = olho(a, dA), d = o.distanceTo(b.pos); if (d > n.vista) return 0; const q = Math.abs(ang(rumo(a, b.pos.x, b.pos.z) - a.yaw)); if (q > (a.ia?.alvo?.b === b ? 1.7 : 1.12) && !(d < 1.3 && q < 2.2)) return 0;
  olho(b, dB); if (enxerga(o, dB)) return 2; dB.y -= .48; return enxerga(o, dB) ? 1 : 0;
}
function percebe(a, i, dt, ia) {
  for (let k = 0; k < nV; k++) {
    const b = vivos[k]; if (!b.vivo || !inimigo(a, b)) continue; const s = saber(i, b), alvo = s === i.alvo, per = alvo || s.vis ? 3 : 6; if ((tique + k * 2 + ia) % per) continue; const h = dt * per, v = J.t < b.prote - .4 ? 0 : ve(a, b, i.nv);
    if (!v) { s.vis = 0; s.per = Math.max(0, s.per - h * (alvo ? .6 : 1.4)); continue; }
    if (s.per < 1) { const d = a.pos.distanceTo(b.pos), q = Math.abs(ang(rumo(a, b.pos.x, b.pos.z) - a.yaw)), espera = (idade(s) < 5 && (s.x - b.pos.x) ** 2 + (s.z - b.pos.z) ** 2 < 30) || (q < .45 && i.ol >= 0 && i.chegou && i.est === 'ordem'); /* ja estava de olho nessa linha */ s.per += h * i.nv.percebe * lim(13 / d, .3, 2.2) * (q < .35 ? 1 : lim(1.25 - q * .8, .3, 1)) * (.75 + .1 * b.vel.length()) * (v === 1 ? .7 : 1) * (1 - .3 * b.ag) * (espera ? 3 : 1) * (J.t - b.tTiro < .25 ? 3 : 1); if (s.per < 1) { s.vis = 0; continue; } if (J.t - s.tVe > 1.6) { s.tPrim = J.t; s.esperava = espera; s.lateral = q; i.prox = Math.min(i.prox, J.t); avisa(a, i, s, b); } }
    s.per = 1.3; s.vis = v; s.tVe = s.t = J.t; s.fonte = 3; s.err = 0; s.x = b.pos.x; s.y = b.pos.y; s.z = b.pos.z; s.vx = b.vel.x; s.vz = b.vel.z; if (alvo) s.tronco = v === 1 || Mundo.visivel(dA, dB.set(b.pos.x, b.pos.y + 1.15 - .45 * b.ag, b.pos.z)); else s.tronco = true;
    if (alvo && J.t - s.tAv > 2.5) avisa(a, i, s, b);
  }
}
/* aviso para os parceiros da maquina: chega depois e com erro de uns metros, como quem fala "um perto do guindaste" */
function avisa(a, i, s, b) { s.tAv = J.t; if (a.time < 0) return; const e = daEq(a), q = e.av[e.nAv++ % AV]; q.t = J.t + entre(i, .7, 1.4) * (1.6 - .6 * i.nv.esperto); q.b = b; q.x = b.pos.x + (R(i) - .5) * 5; q.y = b.pos.y; q.z = b.pos.z + (R(i) - .5) * 5; q.de = a; }
function ouveAvisos(e) { for (const q of e.av) { if (J.t < q.t) continue; q.t = 1e9; if (!q.b.vivo) continue; for (let k = 0; k < nV; k++) { const a = vivos[k]; if (a.tipo !== 'bot' || a.time !== e.time || a === q.de) continue; const s = saber(cer(a), q.b); if (idade(s) < 2) continue; s.x = q.x; s.y = q.y; s.z = q.z; s.vx = s.vz = 0; s.t = J.t - .6; s.err = 3.5; s.fonte = 1; } } }
/* ===== andar ===== */
function vai(a, i, c, op) { // op = opcoes do caminho
  if (c < 0) return; const j = i.job; if (i.dest === c && j.est && j.est !== 4) return; if (i.dest === c && J.t - i.tPed < 1) return; i.dest = c; i.tPed = J.t; i.ci = 1; i.chegou = false; Mundo.pede(j, Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z), c, op);
}
function para(i) { if (i.dest >= 0) { Mundo.cancela(i.job); i.dest = -1; } }
/* segue o caminho: devolve true enquanto falta andar; poe a direcao em i.wx, i.wz */
function segue(a, i, vel) {
  const j = i.job; if (i.dest < 0) return false; if (j.est === 4) { i.dest = -1; return false; } if (j.est !== 3) return true; if (i.ci >= j.n) { i.chegou = true; return false; }
  let k = i.ci * 3, x = j.p[k] - a.pos.x, z = j.p[k + 2] - a.pos.z, l = Math.hypot(x, z); while (l < (i.ci === j.n - 1 ? .22 : .38)) { if (++i.ci >= j.n) { i.chegou = true; return false; } k += 3; x = j.p[k] - a.pos.x; z = j.p[k + 2] - a.pos.z; l = Math.hypot(x, z); }
  /* empurrado para longe da linha: pede outro */
  if (J.t - i.tPed > .8 && i.ci > 0) { const ax = j.p[k - 3], az = j.p[k - 1], bx = j.p[k] - ax, bz = j.p[k + 2] - az, L = Math.hypot(bx, bz) || 1, f = Math.abs((a.pos.x - ax) * bz - (a.pos.z - az) * bx) / L; if (f > 1.1 || Math.abs(j.p[k + 1] - a.pos.y) > 2.4) { const c = i.dest; i.dest = -1; vai(a, i, c, OP_LUTA); return true; } }
  if (j.pulo[i.ci] && l < .9) i.pula = true; i.wx = x / l * vel; i.wz = z / l * vel; return true;
}
const falta = (a, i) => { const j = i.job; if (i.dest < 0 || j.est !== 3) return i.dest < 0 ? 0 : 99; let s = 0, x = a.pos.x, z = a.pos.z; for (let k = i.ci; k < j.n; k++) { s += Math.hypot(j.p[k * 3] - x, j.p[k * 3 + 2] - z); x = j.p[k * 3]; z = j.p[k * 3 + 2]; } return s; };
const livre = (a, x, z) => Mundo.casa(a.pos.x + x, a.pos.y, a.pos.z + z) >= 0;
function direto(a, i, c, vel) { const n = N(), x = n.x[c] - a.pos.x, z = n.z[c] - a.pos.z, l = Math.hypot(x, z); if (l < .16) return true; const v = Math.min(vel, .25 + l * 1.6); i.wx = x / l * v; i.wz = z / l * v; return false; }
const OP_LUTA = { expo: 0, som: 0, varia: 0, sem: 0, medo: null };
const opAnda = { expo: .5, som: 0, varia: .35, sem: 0, medo: null }, opQuieto = { expo: .7, som: .6, varia: .35, sem: 0, medo: null };
/* ===== cobertura ===== */
const K = { a: null, i: null, x: 0, y: 0, z: 0, ideal: 14, f: null };
function ocupada(a, c, r) { const n = N(), x = n.x[c], z = n.z[c]; for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b === a || b.time !== a.time || a.time < 0) continue; if ((b.pos.x - x) ** 2 + (b.pos.z - z) ** 2 < r * r) return true; const q = b.ia; if (!q) continue; const d = q.cob >= 0 ? q.cob : q.oc >= 0 ? q.oc : q.dest; if (d >= 0 && (n.x[d] - x) ** 2 + (n.z[d] - z) ** 2 < r * r) return true; } return false; }
function notaCobre(c, d) { const n = N(); if (n.porta[c]) return -1e9; const p = Mundo.protegeDe(c, K.x, K.z); if (!p) return -1e9; const e = Math.hypot(n.x[c] - K.x, n.z[c] - K.z); if (e < 3.2) return -1e9; if (ocupada(K.a, c, 1.5)) return -1e9; return p * .7 - d * .33 - Math.abs(e - K.ideal) * .05 - n.expo[c] * .6 - (e < K.d0 - 1 ? .5 : 0); }
/* acha um lugar que tapa a linha do inimigo lembrado em s e de onde da para espiar. Usa no maximo ~30 raios; so uma busca por passo entre todos os bots */
function achaCobre(a, i, s, alc) {
  if (buscas <= 0) return false; buscas--; const n = N(); K.a = a; K.x = s.x; K.z = s.z; K.d0 = reta(a, s); K.ideal = lim(K.d0, 7, 22); const q = Mundo.procura(Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z), alc, notaCobre); let r = 0;
  dC.set(s.x, s.y + 1.6, s.z); for (let k = 0; k < q && r < 26; k++) {
    const c = Mundo.achados[k], p = Mundo.protegeDe(c, s.x, s.z); r++; if (Mundo.visivel(dC, dB.set(n.x[c], n.y[c] + (p === 2 ? 1.62 : 1.12), n.z[c]))) continue; let pk = -1;
    if (p === 1 && (r++, Mundo.visivel(dC, dB.set(n.x[c], n.y[c] + 1.62, n.z[c])))) pk = c; // mureta: levanta para atirar
    else { let md = 9; const u = Mundo.dir8(s.x - n.x[c], s.z - n.z[c]); for (let g = 0; g < 8 && r < 26; g++) { const w = (u + [1, 7, 2, 6, 0, 3, 5, 4][g]) % 8; let e = n.viz[c * 8 + w]; if (e < 0) continue; for (let v = 0; v < 2 && e >= 0; v++) { r++; if (Mundo.visivel(dC, dB.set(n.x[e], n.y[e] + 1.62, n.z[e]))) { const dd = (v + 1) * n.dist[c * 8 + w] + g * .05; if (dd < md) { md = dd; pk = e; } break; } e = n.viz[e * 8 + w]; } if (pk >= 0 && g > 2) break; } }
    if (pk < 0 && a.vida > 45) continue; i.cob = c; i.cobT = p; i.pk = pk; i.sub = 'indo'; i.tSub = J.t; return true;
  } return false;
}
/* sair da passagem: casa perto que nao seja porta nem lugar de outro */
const notaFora = (c, d) => { const n = N(); return n.porta[c] || ocupada(K.a, c, 1.3) ? -1e9 : -d - n.expo[c] * 1.5; };
function lugarPerto(a, c, r, raio) { K.a = a; const q = Mundo.procura(c, r, notaFora); return q ? Mundo.achados[Math.min(q - 1, Math.floor(R(cer(a)) * Math.min(q, raio || 3)))] : c; }
const notaFuga = (c, d) => { const n = N(); return Math.min(9, Math.hypot(n.x[c] - K.x, n.z[c] - K.z)) - d * .3 + (Mundo.protegeDe(c, K.x, K.z) ? 3 : 0); };
/* ===== granadas: acha o angulo que cai no ponto (x,y,z) e confere se o arco esta livre ===== */
const arcoR = { yaw: 0, pitch: 0 };
function arco(a, tipo, x, y, z) {
  const F = GRANADAS[tipo].forca, o = olho(a, dC), yaw = rumo(a, x, z), D0 = Math.hypot(x - o.x, z - o.z), D = Math.max(1, D0 - (D0 > 7 ? 1.3 : .3)), pav = GRANADAS[tipo].pavio; let f0 = 0, t0 = -.35; const cai = t => { const vh = F * Math.cos(t), T = (D - .35 * Math.cos(t)) / vh; return o.y + .35 * Math.sin(t) + (F * Math.sin(t) + 2.6) * T - 5.5 * T * T - y - .1; };
  f0 = cai(t0); for (let k = 1; k <= 22; k++) {
    const t1 = -.35 + k * .072, f1 = cai(t1); if (f0 < 0 !== f1 < 0) { const t = t0 + (t1 - t0) * f0 / (f0 - f1), vh = F * Math.cos(t), T = (D - .35 * Math.cos(t)) / vh, vy = F * Math.sin(t) + 2.6; if (T < pav + .4 || tipo === 'fumaca') { let ok = true; const ux = -Math.sin(yaw), uz = -Math.cos(yaw), y0 = o.y + .35 * Math.sin(t); dA.copy(o); for (let q = 1; q <= 6 && ok; q++) { const s = T * q / 6, h = .35 * Math.cos(t) + vh * s; dB.set(o.x + ux * h, y0 + vy * s - 5.5 * s * s + (q === 6 ? .25 : 0), o.z + uz * h); ok = Mundo.visivel(dA, dB); dA.copy(dB); } if (ok) { arcoR.yaw = yaw; arcoR.pitch = t; return true; } } } t0 = t1; f0 = f1;
  } return false;
}
function podeJogar(a, i, tipo) { return !i.jog && a.estado === 'pronta' && temGranada(a, tipo) && J.t > i.tGran && J.t > daEq(a).tGran; }
/* pede o arremesso. seguro = confere parceiros e a si mesmo */
function joga(a, i, tipo, x, y, z) {
  const d = Math.hypot(x - a.pos.x, z - a.pos.z); if (d > 27 || d < (tipo === 'frag' ? 8 : 4.5)) return false;
  if (tipo === 'luz') for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b === a || inimigo(a, b)) continue; if (Math.hypot(b.pos.x - x, b.pos.z - z) < (b.tipo === 'bot' ? 14 : 18) && Math.abs(ang(rumo(b, x, z) - b.yaw)) < (b.tipo === 'bot' ? 2.2 - i.nv.esperto : 2) && Mundo.visivel(olho(b, dA), dB.set(x, y + .4, z))) return false; }
  if (!arco(a, tipo, x, y, z)) return false; i.jog = { tipo, yaw: arcoR.yaw, pitch: arcoR.pitch, t: J.t, foi: false, x, y, z }; i.tGran = J.t + entre(i, 6, 12); daEq(a).tGran = J.t + entre(i, 1.2, 2.5); return true;
}
/* ===== decisoes (algumas vezes por segundo) ===== */
function melhorAlvo(a, i) { let m = null, mn = -1e9; const l = i.mem; for (let k = 0; k < l.length; k++) { const s = l[k]; if (!s.vis || !s.b.vivo) continue; const d = reta(a, s), olhaMe = Math.abs(ang(rumo(s.b, a.pos.x, a.pos.z) - s.b.yaw)) < .25; const n = -d * .06 + (s === i.alvo ? 1.1 : 0) + (olhaMe ? .6 : 0) + (s.tronco ? .3 : 0) - s.b.vida * .003; if (n > mn) { mn = n; m = s; } } return m; }
/* melhor lembranca de alguem que nao esta a vista */
function lembranca(a, i, max) { let m = null, mn = -1e9; const l = i.mem; for (let k = 0; k < l.length; k++) { const s = l[k]; if (s.vis || idade(s) > max || !s.b.vivo) continue; const n = -idade(s) * .7 - reta(a, s) * .08 + s.fonte * .8; if (n > mn) { mn = n; m = s; } } return m; }
function poeEst(i, e) { if (i.est !== e) { i.est = e; i.tEst = J.t; if (e !== 'cobre') { i.cob = -1; } } }
function novoAlvo(a, i, s) {
  const n = i.nv, d = reta(a, s), q = Math.abs(ang(rumo(a, s.x, s.z) - a.yaw)), volta = J.t - s.tPrim > 1.2 && i.alvo === null && J.t - (s.tLuta ?? -99) < 2; i.alvo = s; const sit = (s.esperava ? .58 : 1) * (s.lateral > .9 ? 1.35 : 1) * (J.t - i.tFerido < 1 ? .85 : 1) * (volta ? .45 : 1) * (a.agachado && i.para ? .9 : 1), r = n.reage * entre(i, .72, 1.32) * sit;
  /* estava esperando ou o outro nao me viu: vantagem, atira parado antes de se mexer */
  i.firme = J.t < i.tFerido + .4 || a.vida < 35 ? 0 : (s.esperava && !i.anda) || Math.abs(ang(rumo(s.b, a.pos.x, a.pos.z) - s.b.yaw)) > .8 ? J.t + r + entre(i, .5, 1.1) + n.esperto * .5 : 0;
  i.tGira = J.t + r * .4; i.tFogo = J.t + r; i.mx = s.x; i.my = s.y; i.mz = s.z; i.mg = s.b.ag; i.fx = i.fz = 0; const e = n.erro * entre(i, .5, 1.25) * (volta ? .4 : 1) * lim(.55 + q * .7, .55, 1.5) * lim(9 / d, .35, 1.2), g = R(i) * 6.283; i.e0x = Math.cos(g) * e; i.e0y = Math.sin(g) * e * .55; i.cab = R(i) < n.cab; i.raj = 0; i.tRaj = 0; i.tTat = 0; i.tLado = 0; s.tLuta = J.t; i.olhou = -1;
}
function pertoAmigos(a, r) { let n = 0; for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b !== a && a.time >= 0 && b.time === a.time && (b.pos.x - a.pos.x) ** 2 + (b.pos.z - a.pos.z) ** 2 < r * r) n++; } return n; }
const aVista = i => { let n = 0; for (let k = 0; k < i.mem.length; k++) if (i.mem[k].vis) n++; return n; };
function pensa(a, i) {
  const n = i.nv, w = ARMAS[a.arma], m = a.mun[a.arma]; i.prox = J.t + n.pensa * entre(i, .8, 1.25); if (i.jog) return;
  const s = melhorAlvo(a, i); if (s) { if (s !== i.alvo) novoAlvo(a, i, s); }
  else if (i.alvo && (J.t - i.alvo.tVe > .55 || !i.alvo.b.vivo)) { i.ultimo = i.alvo; i.alvo = null; i.tPerdeu = J.t; i.raj = 0; }
  const t = i.alvo; if (t) { if (Partida.ocupado(a) && Partida.int.acao.t1 - J.t < .5 + .5 * n.esperto) return; a.quer = false; if (i.est !== 'luta' && i.est !== 'cobre') { poeEst(i, 'luta'); i.tTat = 0; } return tatica(a, i, t, w, m); }
  /* ninguem a vista */
  if (i.est === 'cobre') { const l = lembranca(a, i, 6); if (!l && J.t - i.tEst > 1.5) poeEst(i, 'ordem'); else if (l && i.sub === 'espia' && J.t - i.tSub > 2.4) { i.sub = 'atras'; i.tSub = J.t; } if (i.est === 'cobre' && J.t - (i.tPerdeu || -99) > 3.5 && a.vida > 40 && a.estado !== 'recarregando') poeEst(i, 'ordem'); if (i.est === 'cobre') { usaGranada(a, i, l); return; } }
  if (Partida.ocupado(a)) return;
  const l = lembranca(a, i, i.ot === 'segura' ? 7 : 6), urg = i.ot === 'ativa' || i.ot === 'interrompe' || i.ot === 'corre';
  if (l && !urg) {
    const d = reta(a, l), pr = l.fonte === 3 ? 1 : l.fonte === 2 ? .7 : .25; if (usaGranada(a, i, l)) return;
    if (i.est === 'luta' || (i.est === 'ordem' && d < 26 * pr + 4 && l.t !== i.tDecidiu)) { i.tDecidiu = l.t; const recarrega = m && w.pente && m.pente < w.pente * .4, fraco = a.vida < 45 || recarrega, bom = R(i) < n.cobre;
      if (fraco && l.fonte >= 2 && d < 22 && bom && achaCobre(a, i, l, 9)) { poeEst(i, 'cobre'); return; }
      const segura = i.ot === 'segura' || i.ot === 'junta', quer = segura ? (pertoAmigos(a, 10) > 1 ? .22 : .08) : Partida.int ? .32 : .72; if (l.fonte >= 2 && !fraco && R(i) < quer) { poeEst(i, 'caca'); i.cacaDe = l; para(i); } else { if (l.fonte >= 2 && d < 16 && bom && i.ot !== 'segura' && achaCobre(a, i, l, 5)) { poeEst(i, 'cobre'); return; } poeEst(i, 'espera'); i.tFica = J.t + entre(i, 1.2, 3.2) * (segura ? 1.4 : .8) * (l.fonte === 1 ? .4 : 1); para(i); } }
  } else if (i.est === 'luta') poeEst(i, 'ordem');
  if (i.est === 'caca') { const q = i.cacaDe; if (!q || idade(q) > 9 || J.t - i.tEst > 14 || !q.b.vivo) { poeEst(i, 'ordem'); para(i); } else { const c = Mundo.pertoI(q.x, q.y, q.z); if (i.dest < 0 && !i.chegou || (i.dest >= 0 && dist2({ x: N().x[i.dest], z: N().z[i.dest] }, c) > 9)) { opQuieto.sem = i.rs & 255; vai(a, i, c, opQuieto); } if (i.chegou || (reta(a, q) < 5 && Mundo.visivel(olho(a, dA), dB.set(q.x, q.y + 1.2, q.z)))) { if (i.varreT < 0) i.varreT = J.t + entre(i, .8, 1.6); else if (J.t > i.varreT) { q.t = -99; i.varreT = -1; poeEst(i, 'ordem'); i.chegou = false; para(i); } } } }
  if (i.est === 'espera' && J.t > i.tFica) poeEst(i, 'ordem');
  if (i.est === 'ordem') { if (!Partida.int) ronda(a, i); else if (!i.ot) ordemPadrao(a, i); }
}
/* luta: escolhe entre duelar, ir para a cobertura, avancar ou recuar. Reavalia de tempos em tempos e quando leva tiro */
function tatica(a, i, s, w, m) {
  if (J.t < i.tTat && !(J.t - i.tFerido < .15 && J.t - i.tMud > .8)) return; i.tTat = J.t + entre(i, .9, 2); i.tMud = J.t; const n = i.nv, d = reta(a, s), pente = w.pente ? m.pente / w.pente : 1, fraco = a.vida < 42, vazio = w.pente && (m.pente === 0 || a.estado === 'recarregando'), muitos = aVista(i) - pertoAmigos(a, 9), perto = w.tipo === 'escopeta' ? 6 : w.tipo === 'smg' ? 10 : 0;
  if (i.est === 'cobre') { if (Mundo.protegeDe(i.cob, s.x, s.z)) return; poeEst(i, 'luta'); }
  if (J.t < i.firme && !vazio && J.t - i.tFerido > .3) { i.tat = 'duela'; i.tTat = Math.min(i.tTat, i.firme); return; }
  if ((fraco || vazio || muitos > 0 || d > 7) && !(i.ot === 'corre') && R(i) < n.cobre * (fraco || vazio || muitos > 0 ? 1 : .6) && achaCobre(a, i, s, fraco || vazio ? 9 : 5)) { poeEst(i, 'cobre'); return; }
  i.tat = fraco && d < 10 ? 'recua' : perto && d > perto && pente > .3 ? 'avanca' : w.tipo === 'escopeta' && d > 14 ? 'recua' : 'duela';
}
/* granada com motivo: tirar da cobertura quem acabou de sumir (frag) ou cegar antes de abrir o canto (luz) */
function usaGranada(a, i, l) {
  if (!l || l.fonte < 2 || l.err > 3 || i.jog || R(i) > i.nv.gran * .35) return false; const d = reta(a, l), t = idade(l); if (t < .35 || t > 4.5) return false;
  for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b !== a && !inimigo(a, b) && (b.pos.x - l.x) ** 2 + (b.pos.z - l.z) ** 2 < 36) return false; }
  if (d > 8.5 && d < 25 && podeJogar(a, i, 'frag') && joga(a, i, 'frag', l.x, l.y, l.z)) return true; if (d > 5 && d < 18 && l.fonte === 3 && podeJogar(a, i, 'luz') && joga(a, i, 'luz', l.x, l.y, l.z)) return true; return false;
}
/* ===== ronda (modos sem objetivo): passeia por lugares que a equipe nao visita ha mais tempo, para pouco, olha as linhas longas ===== */
function ronda(a, i) {
  const e = daEq(a), tr = N().zona[Math.max(0, Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z))], l = tr ? Mundo.interesseTreino : Mundo.interesse; if (!l.length) return; if (i.dest >= 0 && !i.chegou && i.job.est !== 4) return; if (i.chegou && J.t < i.tFica) return;
  if (i.chegou && i.tFica < i.tOrd) { i.tFica = J.t + entre(i, .5, 3) * (R(i) < .35 ? 1.6 : 1); i.agacha = R(i) < .25; return; }
  let m = -1, mn = -1e9; for (let k = 0; k < l.length; k++) { const c = l[k], d = Math.sqrt(dist2(a.pos, c)); if (d < 4 || (i.base && Math.hypot(N().x[c] - i.base.x, N().z[c] - i.base.z) > i.base.r)) continue; const n = Math.min(40, J.t - (e.visita[k] || 0)) * .09 - Math.abs(d - 15) * .05 + R(i) * 2.4; if (n > mn) { mn = n; m = k; } } if (m < 0) m = Math.floor(R(i) * l.length); e.visita[m] = J.t; i.tOrd = J.t; i.chegou = false; i.agacha = false; opAnda.sem = (i.rs >>> 8) & 1023; i.dest = -1; i.oc = -1; vai(a, i, lugarPerto(a, l[m], 3, 4), opAnda);
}
/* ===== Intervencao: plano da equipe ===== */
const T = k => Mundo.tat[k];
function pensaEquipe(e) {
  const I = Partida.int; e.bots.length = 0; let hum = 0; for (let k = 0; k < nV; k++) { const a = vivos[k]; if (a.time === e.time) { if (a.tipo === 'bot') e.bots.push(a); else hum++; } } e.hum = hum; const chave = I.rodada + '/' + I.atq; if (e.chave !== chave) comecaRodada(e, I, chave); if (!e.bots.length || Partida.fase !== 'jogando' || (I.fase !== 'acao' && I.fase !== 'transmissao')) return; const ini = eq[1 - e.time];
  /* o que se sabe dos adversarios perto de cada objetivo (so com o que os bots viram ou ouviram) */
  for (const k in Mundo.tat) { const c = T(k).c; let q = 0; for (let v = 0; v < nV; v++) { const b = vivos[v]; if (b.time === e.time) continue; for (const a of e.bots) { const s = a.ia && saber(a.ia, b); if (s && idade(s) < 6 && s.fonte >= 1 && Math.hypot(s.x - N().x[c], s.z - N().z[c]) < 15) { q++; break; } } } e.amea[k] = q; } let nIni = 0; for (let k = 0; k < nV; k++) if (vivos[k].time !== e.time) nIni++; e.nIni = nIni;
  e.lado === 0 ? ataque(e, I) : defesa(e, I);
}
function comecaRodada(e, I, chave) {
  const nova = e.chave !== '', h = I.historico[I.historico.length - 1]; e.chave = chave; e.lado = I.atq === e.time ? 0 : 1; e.fase = e.lado ? 'guarda' : 'junta'; e.t0 = J.t; e.atv = null; e.rodou = false; e.alerta.A = e.alerta.B = -99; e.eco = ''; e.espera = e.chama = 0; e.trocou = 0; e.fum = e.luz = 0; for (const q of e.av) q.t = 1e9;
  if (e.lado === 0) { if (nova && h && h.lado === 0 && h.time === e.time) e.hist[e.k] = Math.min(2, e.hist[e.k] + 1); else if (nova) e.hist[e.k] = Math.max(-2, e.hist[e.k] - 1); const p = lim(.5 + (e.hist.A - e.hist.B) * .07 + (e.k === 'A' ? -1 : 1) * (e.seguidas > 1 ? .3 : .08), .15, .85), k = R(e) < p ? 'A' : 'B'; e.seguidas = k === e.k ? e.seguidas + 1 : 1; e.k = k; const r = R(e); e.ritmo = r < .28 ? 0 : r < .82 ? 1 : 2; }
  const ks = Object.keys(Mundo.tat); let n = 0; const na = e.lado ? (R(e) < .5 ? 0 : 1) : 0, r1 = Math.floor(R(e) * 4); for (const a of e.bots) { const i = cer(a); i.papel = n; i.ot = ''; i.oc = -1; i.via = -1; if (e.lado) { i.site = ks[(n + na) % ks.length]; i.meio = n === 4 && ks.length > 1 ? ks[(n + na + 1) % ks.length] : ''; /* o quinto fica no meio do caminho entre os dois */ } else { const rt = T(e.k).rotas[0]; i.rota = rt.length ? (n < 3 || e.bots.length < 4 ? r1 : r1 + 1 + Math.floor(R(e) * 2)) % rt.length : 0; } n++; }
  /* rodada ja em andamento (dono da sala trocou): vai direto ao que importa */
  if (I.fase === 'transmissao') { e.k = I.obj.k; e.fase = e.lado ? 'retoma' : 'segura'; } else if (I.fase === 'acao' && I.resta(J.t) < 70 && !e.lado) e.fase = 'entra';
}
function manda(a, tipo, c, olha, via) { const i = cer(a); if (i.ot !== tipo || i.oc !== c) { i.baixo = false; i.ot = tipo; i.oc = c; i.via = via ?? -1; i.tOrd = J.t; i.chegou = false; if (i.est === 'ordem') para(i); } i.ol = olha ?? -1; }
const lutando = a => { const i = a.ia; return !!i && (!!i.alvo || (i.est === 'cobre' && J.t - i.tFerido < 2)); }, longe = (a, c) => Math.sqrt(dist2(a.pos, c));
/* quem ativa ou interrompe: o mais perto que nao esta trocando tiro. Se ha uma pessoa ali, ela tem a vez por alguns segundos */
function escolheMao(e, k, folga) {
  const c = T(k).c; if (e.hum && folga > 0) { for (let v = 0; v < nV; v++) { const b = vivos[v]; if (b.time === e.time && b.tipo !== 'bot' && longe(b, c) < 7) { if (!e.chama) e.chama = J.t; /* o prazo da pessoa so corre depois que o time chegou para cobrir */ if (!e.espera && (J.t - e.chama > 9 || e.bots.some(a => longe(a, c) < 9))) e.espera = J.t; if (!e.espera || J.t - e.espera < folga) return null; } } }
  if (e.atv && e.atv.vivo && !lutando(e.atv) && J.t - e.tAtv < 9) return e.atv; let m = null, md = 1e9; for (const a of e.bots) { const d = longe(a, c) + (lutando(a) ? 14 : 0) + a.ia.papel * .3; if (d < md) { md = d; m = a; } } if (m !== e.atv) { e.atv = m; e.tAtv = J.t; } return m;
}
/* posto (casa dentro do raio) mais escondido dos lados de onde o inimigo vem */
function posto(a, k) { const t = T(k), n = N(), i = cer(a); if (i.posto >= 0 && i.pk0 === k) return i.posto; let m = t.postos[0], mn = -1e9; const v = t.vigia[i.lado0 ?? 1]; for (let q = 0; q < t.postos.length; q += 1) { const c = t.postos[q]; let f = 0; for (let g = 0; g < Math.min(5, v.length); g++) f += Mundo.protegeDe(c, n.x[v[g].olha], n.z[v[g].olha]) ? 1 : 0; const nt = f * .6 - Math.sqrt(dist2(a.pos, c)) * .12 + R(i) * .5; if (nt > mn) { mn = nt; m = c; } } i.posto = m; i.pk0 = k; return m; }
/* distribui os bots pelas vigias de um objetivo contra quem vem do lado l */
function distribui(e, lista, k, l, tipo, max) {
  const v = T(k).vigia[l]; if (!v.length) { for (const a of lista) if (a.ia.ot !== tipo) manda(a, tipo, lugarPerto(a, T(k).c, 7, 6)); return; }
  for (const a of lista) { const i = a.ia; if (i.ot === tipo && i.vgk === k && i.oc >= 0 && !(tipo === 'segura' && J.t - i.tVg > i.dVg && !lutando(a) && !lembranca(a, i, 8))) continue; let m = null, mn = -1e9; for (let q = 0; q < v.length; q++) { const g = v[q], dl = Math.sqrt(dist2(a.pos, g.i)); if (max && Math.hypot(N().x[g.i] - N().x[T(k).c], N().z[g.i] - N().z[T(k).c]) > max) continue; let jaOlha = 0, tem = false; for (const b of e.bots) if (b !== a && b.ia?.vgk === k && b.ia.oc >= 0) { if (b.ia.oc === g.i || Math.hypot(N().x[b.ia.oc] - N().x[g.i], N().z[b.ia.oc] - N().z[g.i]) < 2) tem = true; if (b.ia.ol === g.olha) jaOlha++; } if (tem) continue; const sn = ARMAS[a.arma].tipo, nt = (i.meio && e.fase === 'guarda' && T(i.meio) ? -Math.hypot(N().x[g.i] - N().x[T(i.meio).c], N().z[g.i] - N().z[T(i.meio).c]) * .22 : 0) + g.nota - dl * .05 - jaOlha * 1.3 + R(i) * 1.5 - (i.oc === g.i ? 2 : 0) + (sn === 'sniper' ? g.d * .09 : sn === 'escopeta' || sn === 'smg' ? -g.d * .07 : 0); if (nt > mn) { mn = nt; m = g; } } if (!m) { if (i.ot !== tipo) { manda(a, tipo, lugarPerto(a, T(k).c, 8, 6)); i.vgk = k; i.tVg = J.t; i.dVg = 20; } continue; } manda(a, tipo, m.i, m.olha); i.baixo = m.baixo && R(i) < .5; i.vgk = k; i.tVg = J.t; i.dVg = entre(i, 11, 26); }
}
/* clarao no objetivo pouco antes de abrir o canto: um por vez, de 8 a 21 m, e so se ha motivo (alguem lembrado ali ou ninguem do time entrou ainda) */
function clareia(e, k, max) { if (e.luz >= max) return; const c = T(k).c, n = N(); for (const b of e.bots) if (longe(b, c) < 6) return; for (const a of e.bots) { const i = a.ia, d = longe(a, c); if (d < 8 || d > 21 || lutando(a) || !podeJogar(a, i, 'luz') || R(i) > i.nv.gran * .45) continue; if (joga(a, i, 'luz', n.x[c], n.y[c], n.z[c])) { e.luz++; return; } } }
function ataque(e, I) {
  const resta = I.resta(J.t), t = J.t - e.t0, bots = e.bots, k = e.k, tt = T(k); for (const a of bots) a.ia.lado0 = 1;
  if (I.fase === 'transmissao') {
    const o = I.obj.k; if (e.fase !== 'segura') { e.fase = 'segura'; e.k = o; e.atv = null; for (const a of bots) a.ia.ot = ''; } const c = I.acao; if (c && c.tipo === 'interrompe') { let n = 0; for (const a of bots) if (n < 3 && !lutando(a)) { manda(a, 'corre', T(o).c); n++; } } else distribui(e, bots, o, 1, 'segura', 13); return;
  }
  /* sem adversario nenhum ou tempo no fim: todo mundo no objetivo */
  const corre = resta < 26 || (e.nIni === 0);
  if (e.fase === 'junta') {
    /* acompanha a pessoa: se ela foi para o outro objetivo, o plano muda */
    if (e.hum && !e.trocou && t > 14) for (const q in Mundo.tat) if (q !== k) for (let v = 0; v < nV; v++) { const b = vivos[v]; if (b.time === e.time && b.tipo !== 'bot' && longe(b, T(q).c) < 13) { e.k = q; e.trocou = 1; for (const a of bots) { a.ia.ot = ''; a.ia.rota %= T(q).rotas[0].length || 1; } return; } }
    let pront = 0; for (const a of bots) { const i = a.ia, r = tt.rotas[0][i.rota]; if (!r) { e.fase = 'entra'; return; } if (i.ot !== 'junta') { manda(a, 'junta', lugarPerto(a, r.reune, 5, 8), r.entra, r.meio); i.posto = -1; } if (i.chegou || longe(a, r.reune) < 6) pront++; }
    const lim0 = e.ritmo === 0 ? 0 : e.ritmo === 1 ? 26 : 40; if (corre || (pront >= bots.length - (e.ritmo === 0 ? 2 : 0) && t > (e.ritmo === 2 ? 34 : 0)) || t > lim0 + 13) { e.fase = 'abre'; e.tEntra = J.t; } return;
  }
  if (e.fase === 'abre') { // utilitarios antes de entrar: fumaca na linha de quem defende, clarao no objetivo
    let ocup = false; for (const a of bots) if (a.ia.jog) ocup = true; if (!corre && J.t - e.tEntra < 2.6) { if (e.fum < 2) for (const a of bots) { const i = a.ia; if (lutando(a) || i.jog) continue; if (e.fum < 2 && podeJogar(a, i, 'fumaca') && R(i) < i.nv.gran) { const r = tt.rotas[0][i.rota], v = r?.de, x = r?.expoe ?? tt.c, n = N(), f = entre(i, .35, .6); if (v && joga(a, i, 'fumaca', n.x[x] * (1 - f) + n.x[v.i] * f, n.y[x], n.z[x] * (1 - f) + n.z[v.i] * f)) { e.fum++; break; } } if (podeJogar(a, i, 'luz') && R(i) < i.nv.gran * .5) { const n = N(); if (joga(a, i, 'luz', n.x[tt.c], n.y[tt.c], n.z[tt.c])) { e.fum++; break; } } } return; } if (ocup && J.t - e.tEntra < 4) return; e.fase = 'entra'; e.tEntra = J.t; for (const a of bots) a.ia.ot = '';
  }
  /* entrar: um vai ativar, os outros tomam lugares que olham para as entradas da defesa */
  const mao = escolheMao(e, k, corre ? 0 : 5), outros = e.tmp || (e.tmp = []); outros.length = 0; for (const a of bots) if (a !== mao) outros.push(a); if (mao) { mao.ia.vgk = ''; manda(mao, 'ativa', posto(mao, k)); } if (resta < 9) for (const a of outros) manda(a, 'ativa', posto(a, k)); else distribui(e, outros, k, 1, 'cobre', 11);
  /* travou nesse lado e ainda ha tempo: tenta o outro */
  if (!e.trocou && J.t - e.tEntra > 20 && resta > 44 && bots.length > 1 && e.amea[k] >= 2) { e.trocou = 1; e.k = k === 'A' ? 'B' : 'A'; if (!T(e.k)) e.k = k; e.fase = 'junta'; e.t0 = J.t - 20; e.ritmo = 0; for (const a of bots) { a.ia.ot = ''; a.ia.rota = Math.floor(R(e) * (T(e.k).rotas[0].length || 1)); } }
}
function defesa(e, I) {
  const resta = I.resta(J.t), bots = e.bots; for (const a of bots) a.ia.lado0 = 0;
  if (I.fase === 'transmissao') {
    const k = I.obj.k, c = T(k).c; if (e.fase !== 'retoma' && e.fase !== 'salva') { e.fase = 'retoma'; e.tEntra = J.t; e.atv = null; e.k = k; for (const a of bots) { a.ia.ot = ''; a.ia.posto = -1; } } let dmin = 1e9, perto = 0; for (const a of bots) { const d = longe(a, c); dmin = Math.min(dmin, d); if (d < 17) perto++; }
    const agindo = I.acao && I.acao.tipo === 'interrompe'; if (!agindo && resta < 5.2 + Math.max(0, dmin - 2) / 5 && !(e.hum && resta > 5.2)) { if (e.fase !== 'salva') { e.fase = 'salva'; for (const a of bots) { const o = Object.keys(Mundo.tat).find(q => q !== k) || k; manda(a, 'corre', lugarPerto(a, T(o).vigia[0][a.ia.papel % (T(o).vigia[0].length || 1)]?.i ?? T(o).c, 4, 4)); } } return; }
    /* junta quem esta vivo a uns 15 m e entra junto; nao espera se o tempo apertar */
    const pressa = resta < 17 || e.nIni === 0 || J.t - e.tEntra > 11; if (!pressa && perto < Math.min(bots.length, 3) && dmin > 9) { for (const a of bots) { const r = T(k).rotas[1]; if (a.ia.ot !== 'junta') { const q = r[a.ia.papel % (r.length || 1)]; manda(a, 'junta', lugarPerto(a, q ? q.entra : c, 5, 5), c); } } return; }
    if (e.fum < 1) for (const a of bots) if (!lutando(a) && podeJogar(a, a.ia, 'fumaca') && longe(a, c) < 20 && longe(a, c) > 6 && R(a.ia) < a.ia.nv.gran * .6) { if (joga(a, a.ia, 'fumaca', N().x[c], N().y[c], N().z[c])) { e.fum = 1; break; } }
    if (resta > 11) clareia(e, k, 2); const mao = escolheMao(e, k, resta > 14 ? 4 : 0), outros = e.tmp || (e.tmp = []); outros.length = 0; for (const a of bots) if (a !== mao) outros.push(a); if (mao) { mao.ia.vgk = ''; manda(mao, 'interrompe', posto(mao, k)); } distribui(e, outros, k, 0, 'cobre', 11); return;
  }
  /* guarda dividida; roda para onde houver sinal forte */
  for (const k in Mundo.tat) { const outro = k === 'A' ? 'B' : 'A'; if (!T(outro)) continue; const forte = e.amea[k] >= 2 || J.t - e.alerta[k] < 6 || (e.amea[k] >= 1 && (e.nIni <= 3 || J.t - e.t0 > 20)); if (forte && e.amea[outro] === 0) { let ficam = 0; for (const a of bots) { const i = a.ia; if (i.site !== k && !lutando(a)) { if (ficam < 1 && !i.meio && e.nIni > 1 && bots.length > 2) { ficam++; continue; } if (!i.tRoda) i.tRoda = J.t + entre(i, .3, 1.5) * (i.meio ? .4 : 1); if (J.t > i.tRoda) { i.site = k; i.ot = ''; i.tRoda = 0; } } } } }
  /* lado ficou vazio ha tempo: alguem volta */
  const nA = bots.filter(a => a.ia.site === 'A').length; if (T('A') && T('B') && bots.length > 1 && (nA === 0 || nA === bots.length) && Math.max(e.alerta.A, e.alerta.B) < J.t - 12 && e.amea.A + e.amea.B === 0) { const a = bots[Math.floor(R(e) * bots.length)]; a.ia.site = nA ? 'B' : 'A'; a.ia.ot = ''; }
  for (const k in Mundo.tat) { const l = e.tmp || (e.tmp = []); l.length = 0; for (const a of bots) if (a.ia.site === k) l.push(a); if (l.length) distribui(e, l, k, 0, 'segura', 0); }
}
/* bot sem ordem (entrou agora, dono trocou): vai para o objetivo mais perto */
function ordemPadrao(a, i) { const e = daEq(a), k = e.lado ? (i.site || 'A') : e.k; if (T(k)) { i.site ??= k; i.papel ||= 0; manda(a, 'segura', lugarPerto(a, T(k).c, 8, 6)); i.vgk = ''; i.tVg = J.t; i.dVg = 5; } }
/* anda conforme a ordem */
function cumpre(a, i) {
  if (i.oc < 0) return; const d = longe(a, i.oc); if (i.via >= 0) { if (longe(a, i.via) < 4 || longe(a, i.oc) < 6) { i.via = -1; para(i); } }
  const c = i.via >= 0 ? i.via : i.oc; if (i.via < 0 && d < .3) { i.chegou = true; para(i); return; } if (i.dest !== c) { if (i.via < 0 && i.chegou && d < .9) return; const op = i.ot === 'corre' || i.ot === 'ativa' || i.ot === 'interrompe' ? OP_LUTA : i.quieto ? opQuieto : opAnda; op.sem = op === OP_LUTA ? 0 : (i.papel < 3 ? daEq(a).t0 * 8 | 0 : i.rs >>> 9) & 1023; vai(a, i, c, op); }
}
/* ===== compra ===== */
const FUZIS = ['serra4', 'vetor6', 'farol8'];
function compras(a, i, e, I) {
  if (i.compra === I.rodada) return; if (i.tCompra === 0) { i.tCompra = J.t + entre(i, .8, 6.5); return; } if (J.t < i.tCompra) return; i.compra = I.rodada; i.tCompra = 0;
  if (!e.eco) { let s = 0, q = 0; for (const b of e.bots) { s += b.grana; q++; } const med = s / Math.max(1, q), r = I.regra, ult = I.par || I.rodada === r.troca || I.placar[1 - e.time] >= r.meta - 1 || I.rodada === r.troca * 2; e.eco = I.rodada === 1 || I.rodada === r.troca + 1 ? 'pistola' : med >= 3800 ? 'cheia' : ult ? 'forca' : med < 2700 ? (R(e) < .75 ? 'poupa' : 'forca') : R(e) < .55 ? 'meia' : 'poupa'; }
  const g = () => a.grana, tem = !!a.kit[0], quer = x => I.compra(a, x) === null, util = l => { for (const x of l) if (g() >= I.preco(x)) quer(x); }, p = i.papel % 5, U = p === 0 ? ['luz', 'fumaca', 'luz', 'frag'] : p === 1 ? ['fumaca', 'luz', 'frag'] : p === 2 ? ['frag', 'fumaca', 'luz'] : p === 3 ? ['fumaca', 'frag'] : ['luz', 'frag', 'fumaca'];
  const colete = () => { if (a.colete >= 60 && a.capacete) return; if (g() >= 1000 + (e.eco === 'cheia' ? 0 : 400)) quer('capacete') || quer('colete'); else if (g() >= 650 && a.colete < 60) quer('colete'); };
  if (e.eco === 'pistola') { const r = R(i); if (r < .5) quer('colete'); else if (r < .7) quer('lume12'); else if (r < .82) { quer('orla5'); util(U.slice(0, 1)); } else util(U); return; }
  if (e.eco === 'poupa') { const sobra = g() + 1900 - 3900; if (sobra > 700 && !tem) quer(R(i) < .5 ? 'lume12' : 'orla5'); if (sobra > 300) util(U.slice(0, 1)); return; }
  if (!tem) {
    const m = g(); if (e.eco === 'cheia') { if (p === 3 && m >= 5200 && R(i) < .55) quer('arco'); else if (p === 3 && m >= 4500 && R(i) < .35) quer('vigia'); else if (p === 4 && m >= 5200 && R(i) < .2) quer('mastro'); if (!a.kit[0]) { const f = FUZIS[Math.floor(R(i) * 3)]; if (m >= I.preco(f) + 650) quer(f); else if (m >= 2700 + 650) quer('vetor6'); } if (!a.kit[0]) quer(R(i) < .6 ? 'riacho' : 'giro') || quer('duna'); }
    else { const r = R(i); if (m >= 3350 && r < .5) quer('vetor6'); else if (m >= 1700) quer(r < .5 ? 'riacho' : r < .8 ? 'giro' : 'duna'); else if (m >= 1400 && e.eco === 'forca') quer('duna'); else if (m >= 700 && e.eco === 'forca') quer('lume12'); }
  } else if (e.eco === 'cheia' && ['giro', 'riacho', 'duna'].includes(a.kit[0]) && g() >= 4600) quer(FUZIS[Math.floor(R(i) * 3)]);
  colete(); util(U); if (e.eco === 'cheia' && g() > 2500 && a.kit[1] === 'cais9') quer(R(i) < .5 ? 'orla5' : 'lume12');
}
/* ===== por passo: mira ===== */
function gira(a, i, ty, tp, dt, k, max) {
  const n = i.nv, m = max || n.gira, ac = m * 15 * dt, vy = lim(ang(ty - a.yaw) * k, -m, m), vp = lim((tp - a.pitch) * k, -m * .7, m * .7); i.wy += lim(vy - i.wy, -ac, ac); i.wp += lim(vp - i.wp, -ac, ac); a.yaw = ang(a.yaw + i.wy * dt); a.pitch = lim(a.pitch + i.wp * dt, -1.4, 1.4);
}
const gauss = o => (R(o) + R(o) + R(o) - 1.5) * 2;
/* segue o alvo com atraso e erro; devolve quanto a mira esta fora do corpo (em larguras de corpo) */
function mira(a, i, s, dt, w) {
  const n = i.nv, b = s.b, k = 1 - Math.exp(-dt / n.atraso); if (s.vis && J.t - s.tVe < .12) { const kv = 1 - Math.exp(-dt / (n.atraso * 1.4)), g = (n.atraso + .077) * n.antecipa; i.fx += (b.vel.x - a.vel.x * .5 - i.fx) * kv; i.fz += (b.vel.z - a.vel.z * .5 - i.fz) * kv; i.mx += (b.pos.x + i.fx * g - i.mx) * k; i.my += (b.pos.y - i.my) * k; i.mz += (b.pos.z + i.fz * g - i.mz) * k; i.mg += (b.ag - i.mg) * k; } else if (J.t - s.tVe < .3) { i.mx += s.vx * dt * .6; i.mz += s.vz * dt * .6; }
  const d = Math.max(.6, Math.hypot(i.mx - a.pos.x, i.mz - a.pos.z)), h = (i.cab || !s.tronco ? 1.66 : 1.2) - (i.cab || !s.tronco ? .5 : .44) * i.mg, ty0 = rumo(a, i.mx, i.mz), tp0 = Math.atan2(i.my + h - a.pos.y - 1.66 + .52 * a.ag, d); if (J.t < i.tGira) { gira(a, i, a.yaw, a.pitch, dt, 8); return 99; }
  const q = Math.sqrt(2 * dt / .22) * n.mao * (1.15 - .4 * a.ads) * (1 + .5 * a.solto), f = Math.exp(-dt / n.assenta), z = 1 - dt / .22; i.ex = i.ex * z + gauss(i) * q; i.ey = i.ey * z + gauss(i) * q * .7; i.e0x *= f; i.e0y *= f; const c = 1 - Math.exp(-dt / .075); i.cr += (a.recP * n.recuo - i.cr) * c; i.cy += (a.recY * n.recuo * .8 - i.cy) * c;
  gira(a, i, ty0 + (i.ex + i.e0x) * G - i.cy, tp0 + (i.ey + i.e0y) * G - i.cr, dt, 13); const L = Math.atan2(i.cab || !s.tronco ? .15 : .24, d), ey = ang(ty0 - a.yaw - a.recY) / L, ep = (tp0 - a.pitch - a.recP) / (L * (i.cab || !s.tronco ? 1 : 1.7)); return Math.hypot(ey, ep);
}
/* parceiro na frente do cano? */
function amigoNaLinha(a, d) { if (a.time < 0) return 0; const ux = -Math.sin(a.yaw), uz = -Math.cos(a.yaw); for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b === a || b.time !== a.time) continue; const x = b.pos.x - a.pos.x, z = b.pos.z - a.pos.z, t = x * ux + z * uz; if (t < .1 || t > d || Math.abs(b.pos.y - a.pos.y) > 1.5) continue; const l = x * uz - z * ux; if (Math.abs(l) < .5) return l >= 0 ? 1 : -1; } return 0; }
const RAJ = d => d < 9 ? 14 : d < 17 ? 7 : d < 28 ? 4 : 3;
function atiraEm(a, i, s, c, fora, w, d) {
  const n = i.nv, m = a.mun[a.arma]; if (!w.pente) { if (w.tipo === 'faca' && d < 1.9 && fora < 2.5) c.atirou = J.t >= a.prox; return; } const lado = amigoNaLinha(a, d); i.amigo = lado; if (lado || J.t < i.tFogo || J.t - s.tVe > (i.raj > 0 ? .3 : .16) || a.estado === 'granada') { i.raj = 0; return; }
  if (w.tipo === 'escopeta' && d > 17) return; const tol = n.pressa + (w.chumbos > 1 ? .8 : 0) + (d < 5 ? .6 : 0);
  if (w.auto) { if (i.raj > 0) { if (fora < tol * 3) c.atira = true; else i.raj = 0; } else if (J.t > i.tRaj && fora < tol && (!c.mira || a.ads > .55)) { i.raj = Math.max(2, Math.round(RAJ(d) * n.raj * entre(i, .7, 1.35))); i.tiro0 = a.tTiro; c.atira = c.atirou = true; } }
  else if (J.t > i.tRaj && J.t >= a.prox && J.t >= a.pronto && !a.ferrolho && fora < tol && (!c.mira || a.ads > (w.luneta ? .97 : .5))) { c.atirou = true; i.tRaj = J.t + (w.luneta ? entre(i, .25, .6) : entre(i, .15, .27) * (d > 18 ? 1.7 : 1) * (1.6 - .6 * n.esperto)); }
}
/* ===== por passo: para onde olhar quando nao ha alvo ===== */
function olhaEm(a, i, x, y, z, dt, k) { const d = Math.max(.8, Math.hypot(x - a.pos.x, z - a.pos.z)); gira(a, i, rumo(a, x, z), lim(Math.atan2(y - a.pos.y - 1.66 + .52 * a.ag, d), -.6, .6), dt, k || 7, i.nv.gira * .8); }
function vagueia(a, i, dt, parado) {
  const n = N(); if (J.t < i.tViraAte) { gira(a, i, Math.atan2(-i.vx, -i.vz), -.1, dt, 10); return; } const l = i.est === 'caca' ? i.cacaDe : lembranca(a, i, i.est === 'ordem' ? 3.5 : 7);
  if (l && J.t - i.tSom > .12) { const g = Math.abs(ang(rumo(a, l.x, l.z) - Math.atan2(-i.wx, -i.wz))); if ((parado || g < 1.9 || reta(a, l) < 9) && (l.fonte > 1 || parado)) { if (i.varreT > 0) { gira(a, i, rumo(a, l.x, l.z) + Math.sin(J.t * 4.2) * .9, 0, dt, 8); return; } olhaEm(a, i, l.x, l.y + 1.45, l.z, dt, 9); return; } }
  if (parado) { // vigia: a linha combinada e, de vez em quando, a outra linha longa
    const c = Mundo.casa(a.pos.x, a.pos.y, a.pos.z); if (J.t > i.tVl) { i.tVl = J.t + entre(i, 1.6, 4.2); i.vl = i.ol >= 0 && R(i) < .68 ? -1 : -2; if (i.vl === -2 && c >= 0) { let m = -1, mn = -1; const base = i.ol >= 0 ? rumo(a, n.x[i.ol], n.z[i.ol]) : a.yaw; for (let k = 0; k < 8; k++) { if (Math.abs(ang(Math.atan2(-DX[k], -DZ[k]) - base)) > (i.ol >= 0 ? 1.4 : 2.9)) continue; const v = Math.min(80, n.ab[c * 8 + k]) * (.4 + R(i)); if (v > mn) { mn = v; m = k; } } i.vl = m; } }
    if (i.vl >= 0) { gira(a, i, Math.atan2(-DX[i.vl], -DZ[i.vl]) + Math.sin(J.t * .7 + i.papel) * .12, 0, dt, 5, i.nv.gira * .5); return; } if (i.ol >= 0) { olhaEm(a, i, n.x[i.ol], n.y[i.ol] + 1.4, n.z[i.ol], dt, 5); return; } gira(a, i, a.yaw + Math.sin(J.t * .6 + a.pos.x) * .02, 0, dt, 4); return;
  }
  /* andando: olha uns metros a frente no caminho e da espiadas nas aberturas dos lados */
  const j = i.job, he = Math.atan2(-i.wx, -i.wz); let ty = he, tp = 0; if (j.est === 3 && i.ci < j.n) { let k = i.ci, x = j.p[k * 3], y = j.p[k * 3 + 1], z = j.p[k * 3 + 2], d = Math.hypot(x - a.pos.x, z - a.pos.z); while (d < 2.6 && k + 1 < j.n) { k++; x = j.p[k * 3]; y = j.p[k * 3 + 1]; z = j.p[k * 3 + 2]; d = Math.hypot(x - a.pos.x, z - a.pos.z); } if (d > .8) { ty = rumo(a, x, z); if (Math.abs(ang(ty - he)) > 1.1) ty = he + lim(ang(ty - he), -1.1, 1.1); tp = lim(Math.atan2(y - a.pos.y, d), -.5, .5); } }
  if (J.t > i.tOlhou) { if (i.olhou >= 0) { i.olhou = -1; i.tOlhou = J.t + entre(i, .9, 2.4) * (2 - i.nv.esperto); } else { const c = Mundo.casa(a.pos.x, a.pos.y, a.pos.z); let m = -1, mv = 34; if (c >= 0) for (let k = 0; k < 8; k++) { const g = Math.abs(ang(Math.atan2(-DX[k], -DZ[k]) - he)); if (g < .7 || g > 1.75) continue; const v = n.ab[c * 8 + k] * (.6 + .4 * R(i)); if (v > mv) { mv = v; m = k; } } i.olhou = m; i.tOlhou = J.t + (m >= 0 ? entre(i, .35, .6) : .4); } }
  if (i.olhou >= 0) { ty = Math.atan2(-DX[i.olhou], -DZ[i.olhou]); tp = 0; } gira(a, i, ty, tp, dt, 7, i.nv.gira * .75);
}
/* ===== por passo: um bot ===== */
const c = { x: 0, z: 0, pula: false, agacha: false, mira: false, silencio: false, atira: false, atirou: false, recarrega: false, inspeciona: false, granada: false, seguraGranada: false };
function limpaC() { c.x = c.z = 0; c.pula = c.agacha = c.mira = c.silencio = c.atira = c.atirou = c.recarrega = c.granada = c.seguraGranada = false; }
function passoBot(a, i, dt) {
  limpaC(); i.wx = i.wz = 0; i.pula = false; const n = i.nv; let w = ARMAS[a.arma], m = a.mun[a.arma]; const s = i.alvo, oc = Partida.ocupado(a); let livreOlhar = true, sep = true;
  if (oc) { i.preso = 0; if (a.quer) { c.agacha = n.esperto > .5; const l = lembranca(a, i, 8); if (l) olhaEm(a, i, l.x, l.y + 1.4, l.z, dt, 5); else { i.ol = T(Partida.int.acao.obj)?.vigia[i.lado0 ?? 1][0]?.olha ?? -1; vagueia(a, i, dt, true); } } move(a, c, dt); arma(a, c, dt, atira); return; }
  a.quer = false;
  /* perigo: granada por perto */
  if (i.fg) { const g = i.fg; if (!granadas.includes(g)) i.fg = null; else if (J.t > i.tFoge) { const d = Math.hypot(g.p.x - a.pos.x, g.p.z - a.pos.z); if (g.tipo === 'luz') { if (g.t - J.t < .8 && !s) { i.vx = a.pos.x - g.p.x; i.vz = a.pos.z - g.p.z; i.tViraAte = g.t + .12; } } else if (d < 7.5 && Mundo.visivel(dA.set(g.p.x, g.p.y + .25, g.p.z), olho(a, dB))) { if (i.est !== 'foge' && buscas > 0) { buscas--; K.x = g.p.x; K.z = g.p.z; if (Mundo.procura(Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z), 8, notaFuga)) { poeEst(i, 'foge'); i.dest = -1; vai(a, i, Mundo.achados[0], OP_LUTA); } } } } }
  if (i.est === 'foge') { if (!i.fg || !segue(a, i, 1)) { if (!i.fg || J.t - i.tEst > 2.5) { poeEst(i, 'ordem'); para(i); } } if (s) mira(a, i, s, dt, w); else gira(a, i, Math.atan2(-i.wx, -i.wz), 0, dt, 9); return fecha(a, i, dt, false); }
  /* arremesso em andamento */
  if (i.jog) { const g = i.jog; gira(a, i, g.yaw, g.pitch, dt, 11); if (g.foi) { if (a.estado !== 'granada') { i.jog = null; if (g.tipo === 'luz') { i.vx = a.pos.x - g.x; i.vz = a.pos.z - g.z; i.tViraAte = J.t + 1.45; } } } else if (Math.abs(ang(g.yaw - a.yaw)) < .035 && Math.abs(g.pitch - a.pitch) < .03 && a.estado === 'pronta' && Math.hypot(a.vel.x, a.vel.z) < .8) { c.granada = g.tipo; g.foi = true; } else if (J.t - g.t > 1.6 || (s && reta(a, s) < 9)) i.jog = null; if (i.jog || g.foi) return fecha(a, i, dt, false); }
  /* pistola quando o pente acaba perto do inimigo; volta para a principal depois */
  if (w.pente && m.pente + m.reserva === 0) { const k = a.kit.find(x => x && x !== a.arma && (ARMAS[x].pente === 0 || (a.mun[x]?.pente || 0) + (a.mun[x]?.reserva || 0) > 0)); if (k) troca(a, k); }
  else if (s && w.classe !== 'pistola' && w.pente && m.pente === 0 && a.kit[1] && a.mun[a.kit[1]]?.pente > 0 && a.estado !== 'sacando' && reta(a, s) < 15 && (a.estado !== 'recarregando' || a.t1 - J.t > .9) && n.esperto > .5) troca(a, a.kit[1]);
  else if (!s && a.kit[0] && a.arma !== a.kit[0] && a.estado === 'pronta' && J.t - (i.tPerdeu || -99) > .8 && (a.mun[a.kit[0]]?.pente || 0) + (a.mun[a.kit[0]]?.reserva || 0) > 0) troca(a, a.kit[0]);
  w = ARMAS[a.arma]; m = a.mun[a.arma];
  if (s) {
    livreOlhar = false; const d = Math.max(.5, reta(a, s)), escopeta = w.tipo === 'escopeta', curta = escopeta || w.tipo === 'smg', visto = J.t - s.tVe < .2; if (i.est === 'cobre') cobre(a, i, s, d, dt); else {
      /* duelo: anda de lado entre rajadas, para um instante para atirar de longe, agacha as vezes */
      if (J.t > i.tLado) { i.tLado = J.t + entre(i, .35, 1.1) * (d > 18 ? 1.3 : 1); const r = R(i); i.lado = i.amigo ? -i.amigo : r < .43 ? -1 : r < .86 ? 1 : 0; i.agacha = d > 11 && R(i) < .1 + .22 * n.esperto; } const ux = (s.x - a.pos.x) / d, uz = (s.z - a.pos.z) / d; let lat = i.lado, fr = i.tat === 'avanca' ? .9 : i.tat === 'recua' ? -.9 : d < 3.5 && !escopeta ? -.5 : 0; const prontoAtirar = J.t > i.tFogo - .08 && (i.raj > 0 || J.t > i.tRaj); if (d > 12 && prontoAtirar && !curta) { lat = 0; fr *= .2; } else if (d > 7) lat *= .75; if (w.tipo === 'sniper') { fr = 0; if (prontoAtirar && !a.ferrolho) lat = 0; } if (J.t < i.tGira || (J.t < i.firme && J.t - i.tFerido > .3)) { lat *= .15; fr = 0; }
      if (lat && !livre(a, -uz * lat * .75, ux * lat * .75)) { i.lado = lat = -lat; if (!livre(a, -uz * lat * .75, ux * lat * .75)) lat = 0; } if (fr && !livre(a, ux * fr, uz * fr)) fr = 0; i.wx = -uz * lat + ux * fr; i.wz = ux * lat + uz * fr; c.agacha = i.agacha && !fr;
    }
    c.mira = !!w.miraFov && !escopeta && d > (curta ? 9 : 6.5) && a.estado === 'pronta' && J.t > i.tGira; const fora = mira(a, i, s, dt, w); if (visto || i.raj > 0) atiraEm(a, i, s, c, fora, w, d); if (w.pente && m.pente === 0 && a.estado === 'pronta') c.recarrega = true;
  } else if (i.est === 'cobre') { livreOlhar = false; const l = i.ultimo && idade(i.ultimo) < 8 ? i.ultimo : lembranca(a, i, 8); if (l) { cobre(a, i, l, reta(a, l), dt); if (i.sub === 'indo' && a.vida < 45) gira(a, i, Math.atan2(-i.wx, -i.wz), 0, dt, 9); else olhaEm(a, i, l.x, l.y + 1.45, l.z, dt, 9); c.mira = i.sub === 'espia' && !!w.miraFov && w.tipo !== 'escopeta'; } else { cobre(a, i, null, 0, dt); vagueia(a, i, dt, true); } }
  else if (i.est === 'caca') { const v = i.varreT > 0 ? 0 : reta(a, i.cacaDe) < 9 ? .55 : .8; if (v) segue(a, i, v); if (n.esperto > .5 && reta(a, i.cacaDe) < 13 && idade(i.cacaDe) > 1) c.silencio = true; c.mira = !!w.miraFov && w.tipo !== 'escopeta' && reta(a, i.cacaDe) < 12 && idade(i.cacaDe) < 4; }
  else if (i.est === 'espera') { const h = Mundo.casa(a.pos.x, a.pos.y, a.pos.z); if (h >= 0 && N().porta[h] && J.t - i.tEst > .5 && i.dest < 0 && buscas > 0) { buscas--; vai(a, i, lugarPerto(a, h, 4, 2), OP_LUTA); } if (i.dest >= 0) segue(a, i, .6); c.agacha = i.agacha && i.dest < 0; c.mira = !!w.miraFov && w.tipo !== 'escopeta'; }
  else { // ordem
    if (i.oc >= 0) cumpre(a, i); const perto = lembranca(a, i, 5), av = perto && reta(a, perto) < 14 && i.ot !== 'corre'; i.quieto = n.esperto > .5 && !!av; const chegou = !segue(a, i, av ? .7 : 1); if (chegou || i.chegou) { i.wx = i.wz = 0; sep = i.oc < 0; if (i.ot === 'ativa' || i.ot === 'interrompe') interage(a, i); else { c.agacha = i.oc >= 0 && i.baixo; if (i.oc < 0) c.agacha = i.agacha; } } if (i.quieto && falta(a, i) < 30) c.silencio = true;
  }
  /* recarrega quando ninguem esta a vista */
  if (!s && w.pente && m.reserva > 0 && a.estado === 'pronta' && !a.quer) { const f = m.pente / w.pente, l = lembranca(a, i, 3); if (f < (l ? .3 : .62) && J.t - (i.tPerdeu ?? -99) > (l ? .5 : 1.1)) c.recarrega = true; }
  if (livreOlhar) vagueia(a, i, dt, !i.wx && !i.wz); fecha(a, i, dt, sep);
}
/* vai para tras da cobertura, espera, espia, atira, volta */
function cobre(a, i, s, d, dt) {
  const n = i.nv, w = ARMAS[a.arma], m = a.mun[a.arma], rec = a.estado === 'recarregando' || (w.pente && m.pente < Math.max(1, w.pente * .2)), h = J.t - i.tSub; if (i.cob < 0) { poeEst(i, 'luta'); return; } const dc = longe(a, i.cob);
  if (i.sub === 'indo') { if (dc < .3) { i.sub = 'atras'; i.tSub = J.t; i.dSub = entre(i, .35, .9); para(i); } else if (dc < 1.6 && Mundo.reta(Math.max(0, Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z)), i.cob)) direto(a, i, i.cob, 1); else { vai(a, i, i.cob, OP_LUTA); segue(a, i, 1); } if (h > 4) poeEst(i, 'luta'); return; }
  if (i.sub === 'atras') { direto(a, i, i.cob, .8); c.agacha = i.cobT === 1 || (dc < .4 && i.papel % 2 === 0); if (rec && a.estado === 'pronta') c.recarrega = true; const cura = a.vida < 45 && !Partida.int && J.t - a.tDano < 9; if (!rec && !cura && h > i.dSub && i.pk >= 0) { i.sub = 'espia'; i.tSub = J.t; i.dSub = entre(i, .9, 2.1); } else if (i.pk < 0 && h > 3) poeEst(i, 'ordem'); return; }
  if (i.pk !== i.cob) { if (longe(a, i.pk) > .2) direto(a, i, i.pk, .75); } else direto(a, i, i.cob, .6); if (i.pk !== i.cob) c.agacha = false; const ferido = J.t - i.tFerido < .12 && R(i) < n.cobre * .3; if (rec || h > i.dSub + (i.raj > 0 ? .5 : 0) || ferido) { i.sub = 'atras'; i.tSub = J.t; i.dSub = entre(i, .4, 1.3); }
}
function interage(a, i) {
  const I = Partida.int; if (!I) return; const o = I.opcao(a); if (!o) return; if (o.tipo === 'interrompe' && I.resta(J.t) < I.regra.interrompe + .05) return; if (I.acao && I.acao.id !== a.id) return; if (Math.hypot(a.vel.x, a.vel.z) > .25) return; const m = a.estado === 'recarregando'; if (m && a.t1 - J.t < .8 && I.resta(J.t) > 12) return; a.quer = true;
}
/* junta tudo: afasta dos parceiros, transforma a direcao do mundo em comando, percebe se travou, anda e trabalha a arma */
function fecha(a, i, dt, sep) {
  let x = i.wx, z = i.wz; if (a.time >= 0 && sep) for (let k = 0; k < nV; k++) { const b = vivos[k]; if (b === a || b.time !== a.time) continue; const ux = a.pos.x - b.pos.x, uz = a.pos.z - b.pos.z, d = Math.hypot(ux, uz), r = b.tipo === 'bot' ? .95 : 1.35; if (d > r || Math.abs(a.pos.y - b.pos.y) > 1.2) continue; const f = (r - d) / r * .8, px = d > .05 ? ux / d : Math.cos(i.papel * 2.1), pz = d > .05 ? uz / d : Math.sin(i.papel * 2.1); if (livre(a, px * .5, pz * .5)) { x += px * f; z += pz * f; } }
  if (J.t < i.tDes) { x = i.dx; z = i.dz; } const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const q = Math.min(1, l); i.anda = q;
  /* travou? desvia, pula, troca de caminho, muda de destino */
  if (J.t - i.tp > .45) { const f = Math.hypot(a.pos.x - i.px, a.pos.z - i.pz); if (i.somaA > .3 * i.somaN && f < .16) { i.preso++; const g = R(i) * 6.283, h = Mundo.pertoI(a.pos.x, a.pos.y, a.pos.z), n = N(); if (i.preso === 1) { const sg = R(i) < .5 ? 1 : -1; i.dx = -z * sg; i.dz = x * sg; i.tDes = J.t + .22; } else if (h >= 0) { const ux = n.x[h] - a.pos.x, uz = n.z[h] - a.pos.z, e = Math.hypot(ux, uz); if (e > .2) { i.dx = ux / e; i.dz = uz / e; } else { i.dx = Math.cos(g); i.dz = Math.sin(g); } i.tDes = J.t + .3; i.dest = -1; Mundo.cancela(i.job); if (i.preso > 2) c.pula = true; if (i.preso > 4) { i.oc = -1; i.ot = ''; i.cob = -1; i.preso = 0; i.vgk = ''; poeEst(i, 'ordem'); i.chegou = false; } } } else i.preso = 0; i.px = a.pos.x; i.pz = a.pos.z; i.tp = J.t; i.somaA = i.somaN = 0; } i.somaA = (i.somaA || 0) + (q > .3 ? 1 : 0); i.somaN = (i.somaN || 0) + 1;
  const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw); c.x = x * cs - z * sn; c.z = x * sn + z * cs; if (i.pula) c.pula = true; const t0 = a.tTiro; move(a, c, dt); arma(a, c, dt, atira); if (a.tTiro !== t0 && i.raj > 0 && --i.raj <= 0) i.tRaj = J.t + entre(i, i.nv.pausa[0], i.nv.pausa[1]);
}
/* fases em que ninguem anda nem atira: termina de sacar a arma, olha em volta, compra */
function parado(a, i, dt) { limpaC(); i.alvo = null; a.quer = false; const I = Partida.int; if (I && Partida.fase === 'compra') compras(a, i, daEq(a), I); if (Partida.fase !== 'contagem') gira(a, i, a.yaw + Math.sin(J.t * .5 + (a.rs % 9)) * .03, 0, dt, 3); move(a, c, dt); arma(a, c, dt, atira); i.px = a.pos.x; i.pz = a.pos.z; i.tp = J.t; }
export function passoBots(dt) {
  Treino.passo?.(dt); Eco.passo?.(dt); const f = Partida.fase; if (!J.dono || f === 'parada' || f === 'fim' || !Mundo.N) return; tique++; nV = 0; for (const a of J.atores.values()) if (a.vivo) vivos[nV++] = a; vivos.length = nV; buscas = 1; const luta = f === 'jogando';
  Mundo.passoNav(420); const I = Partida.int; if (I && f !== 'contagem') for (let t = 0; t < 2; t++) { const e = eq[t]; if (J.t >= e.prox) { e.prox = J.t + .24; for (const a of vivos) if (a.tipo === 'bot') cer(a); pensaEquipe(e); break; } } if (luta) for (let t = 0; t < 2; t++) ouveAvisos(eq[t]);
  let n = 0; for (let k = 0; k < nV; k++) { const a = vivos[k]; if (a.tipo !== 'bot' || !a.vivo) continue; const i = cer(a); if (!luta) { parado(a, i, dt); continue; } percebe(a, i, dt, k * 3); if (J.t >= i.prox && n < 2) { n++; pensa(a, i); } passoBot(a, i, dt); }
}
