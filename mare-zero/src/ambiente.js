/* O lugar: porto ao amanhecer. Dono: mz-som. Lacos por zona (mar e vento no patio, maquina na oficina, encanamento na galeria), pontos do mapa (lampada, ventilador, gerador, goteira) e avulsos raros (gaivota, metal rangendo, cabo batendo, navio longe).
   Tudo baixo: o passo do inimigo tem de sobrar. O eco (Som.sala) acompanha a zona de quem escuta. */
import { E, J, V, lim, rnd, sorte } from './base.js';
import { Mundo } from './mundo.js';
import { Som, NADA, pede } from './som.js';
import { Acoes } from './som-acoes.js';
import { Musica } from './musica.js';
const TIPO = { corredor: 'galeria', galpao: 'oficina', sala: 'sala', rua: 'patio' }, CONT = { x: 17, z: -20.3, a: 3.05, b: 1.25, y: 2.7 };
const dentro = (p, z) => p.x >= z.min[0] && p.x <= z.max[0] && p.y >= z.min[1] - .5 && p.y <= z.max[1] && p.z >= z.min[2] && p.z <= z.max[2];
/* em que tipo de espaco esta o ponto: patio, oficina, galeria, sala ou conteiner */
export function lugarDe(p) { if (Math.abs(p.x - CONT.x) < CONT.a && Math.abs(p.z - CONT.z) < CONT.b && p.y < CONT.y) return 'conteiner'; for (const z of Mundo.dados?.reverb || []) if (dentro(p, z)) return TIPO[z.tipo] || 'patio'; return 'patio'; }
/* volume de cada laco por zona */
const CAMAS = { 'amb-mar': { patio: 1, conteiner: .5, oficina: .22, galeria: .2, sala: .1 }, 'amb-vento': { patio: 1, conteiner: .35, oficina: .3, galeria: .15, sala: .1 }, 'amb-oficina': { oficina: 1, sala: .55, galeria: .15 }, 'amb-galeria': { galeria: 1, oficina: .12, sala: .2, conteiner: .3 } };
const camas = {}, pontos = [], solta = {}; let zona = 'patio', tz = 0, forca = 0, montado = false;
const PONTO = { zumbido: ['p-lampada', 0], ventilacao: ['p-ventilador', 0] }, GERADOR = V(12.6, .8, -18.4), pt = V();
function monta() { montado = true; for (const s of Mundo.dados?.sons || []) { const q = PONTO[s.tipo]; if (q) pontos.push({ n: q[0], p: V(...s.p), v: NADA }); } pontos.push({ n: 'p-gerador', p: GERADOR, v: NADA }); }
const locais = t => (Mundo.dados?.sons || []).filter(s => s.tipo === t);
/* avulso: [segundos min, max, o que toca]. O primeiro nunca vem logo de cara */
const AV = {
  gaivota: [15, 38, () => { const g = rnd(0, 6.283), r = rnd(45, 95); return ['gaivota', pt.set(Math.cos(g) * r, rnd(14, 30), -30 - Math.abs(Math.sin(g)) * r * .6), { vol: zona === 'patio' ? 1 : .5, fraco: zona === 'patio' ? 0 : 1100, livre: true }]; }],
  range: [22, 55, () => { const s = sorte([...locais('metal'), ...locais('guindaste')]); return s && ['range', pt.set(...s.p), {}]; }], cabo: [11, 30, () => { const s = locais('cabo')[0]; return s && ['cabo', pt.set(...s.p), { vol: rnd(.4, 1) }]; }],
  navio: [95, 210, () => ['navio', pt.set(rnd(-140, 140), 5, -190), { livre: true, fraco: zona === 'patio' ? 700 : 380 }]], goteira: [.5, 1.3, () => { const s = sorte(locais('goteira')); return s && ['goteira', pt.set(s.p[0], s.p[1], s.p[2]), {}]; }]
};
export const Ambiente = {
  get zona() { return zona; }, camas, pontos,
  async inicia() { Musica.inicia(); },
  passo(dt) {
    Musica.passo(dt); Acoes.passo(); if (!Som.ctx || !J.camera || !Mundo.pronto) return; if (!montado) monta(); const joga = J.fase === 'jogo'; forca = lim(forca + (joga ? dt / 1.5 : -dt / .8), 0, 1);
    if ((tz -= dt) <= 0) { tz = .14; const z = lugarDe(J.camera.position); zona = z; if (joga) Som.sala(z); } if (Som.pausado) return;
    /* lacos: sobem e descem devagar; em zero saem da memoria de vozes */
    for (const n in CAMAS) { const c = camas[n] ||= { v: NADA, a: 0, u: -1 }, alvo = (CAMAS[n][zona] || 0) * forca * (joga ? 1 : .6); c.a += (alvo - c.a) * (1 - Math.exp(-dt / .7)); if (c.a < .02 && alvo < .02) { if (c.v.viva) c.v.para(.4); c.u = -1; continue; } if (!c.v.viva) { if (alvo < .02) continue; c.v = Som.toca(n, { laco: true, prio: 2, ataque: .5, vol: c.a }); c.u = c.a; } else if (Math.abs(c.a - c.u) > .015) { c.v.vol(c.a); c.u = c.a; } }
    if (!joga) { for (const q of pontos) if (q.v.viva) q.v.para(.4); return; }
    for (const q of pontos) { const d = q.p.distanceTo(J.camera.position), m = Som.tabela?.sons[q.n]?.d || 0; if (!q.v.viva) { if (d < m * .95) q.v = Som.toca(q.n, { p: q.p, laco: true, ataque: .4, prio: 2 }); } else if (d > m * 1.05) q.v.para(.3); }
    for (const n in AV) { const [a, b, f] = AV[n]; if (solta[n] === undefined) solta[n] = J.t + rnd(a * .4, b); if (J.t < solta[n] || solta[n] > J.t + b * 2) { if (solta[n] > J.t + b * 2) solta[n] = J.t + rnd(a, b); continue; } solta[n] = J.t + rnd(a, b); const x = f(); if (x) Som.toca(x[0], { p: x[1], chave: n === 'goteira' ? '' : 'av' + n, prio: 1, ...x[2] }); }
  }
};
/* ordem de carga: tela, depois passos e a arma da mao, depois o resto */
E.on('som-tabela', () => { for (const n of ['ui', 'passos', 'acao', J.op.arma1, J.op.arma2, 'caudas', 'aviso', 'lugar', 'corpo', 'salas', 'granadas', 'pontos', 'partida']) if (n) pede(n); });
