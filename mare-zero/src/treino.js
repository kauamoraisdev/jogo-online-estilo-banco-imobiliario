/* Treino: estande de tiro e duelo contra bot, sem relogio e sem fim. Dono: mz-bots.
   ===== CONTRATO (menu e HUD) =====
   Treino.lista = [{id, nome, texto, unidade}]  exercicios para o menu: 'fixos' | 'moveis' | 'reacao' | 'duelo'.
   Treino.exercicio(id, {nivel:'facil'|'medio'|'dificil', lugar:'estande'|'mapa', arma})  comeca ou troca de exercicio NA HORA (se nao houver treino aberto, abre um: mesma coisa que
     Partida.comeca({modo:'treino', exercicio:id, nivel, lugar}, [{id:'eu', nome, eu:true, kit}])). lugar so vale para o duelo.
   Treino.reinicia()  zera o placar, enche a arma e volta para o lugar, sem contagem.      Treino.arma('serra4')  troca livre (devolve true/false).
   Treino.marca(id, nivel)  melhor marca salva neste aparelho (ou null).                   Treino.frase(id, valor)  a marca escrita: '12 acertos seguidos', '412 ms', '3 vitórias seguidas'.
   Treino.ativo · Treino.ex (exercicio atual; 'eco' = repetindo uma situacao do Eco do Duelo) · Treino.nivel · Treino.lugar · Treino.alvos (placas: {id, pos, dist, fase})
   Treino.est = { tiros, acertos, precisao (0..1), cabeca, derrubados, perdidos (reacao: placas que desceram sem ser acertadas), reacao (media em ms, 0 = ainda nao ha), ultima (ms do ultimo),
                  seguidos, vitorias, derrotas (duelo), marca (valor desta sessao na unidade do exercicio, ou null), melhor (salva, ou null), nova (true = bateu a marca nesta sessao) }
   Treino.resumo() = [[rotulo, valor], ...] textos prontos para uma coluna do HUD.
   Evento E 'treino' {tipo, ...}: 'comeca' {ex, nivel} · 'reinicia' · 'sobe' {alvo} · 'acerto' {alvo, parte:'cabeca'|'tronco', dist, ms, caiu, p} · 'erro' {seguidos} · 'perdido' {alvo} (reacao)
     · 'vitoria' {ms} · 'derrota' {} · 'marca' {valor, antes} (passou a melhor marca salva; uma vez por sessao, e so se ja havia marca) · 'placar' {est} (depois de qualquer mudanca: basta ouvir este para redesenhar) · 'fim' (saiu do treino).
   A placa acertada tambem emite 'acertei' {alvo, parte, dano, matou, p, treino:true}, entao a marca de acerto do HUD funciona sem mudar nada, e o tiro chega aos efeitos e ao som como metal
     (o acerto em d.hits leva placa: alvo; quem desenha marca de bala deve pular hits com .placa, porque a placa se mexe).
   ===== REGRAS =====
   Placa de aco do tamanho de uma pessoa (cabeca separada do tronco), com dobradica. Nos fixos e moveis ela aguenta 100 de vida e a bala tira o dano de verdade (distancia, cabeca); na reacao cai no primeiro acerto.
   Reserva infinita (pente e recarga continuam reais) e granadas voltam 2 s depois de usadas. Bala que passa ate 0,35 s depois de uma placa cair (o resto da rajada) nao conta como erro.
   reacao = da placa comecar a subir (ou do bot aparecer na sua tela) ate o primeiro acerto; nos fixos e moveis nao se mede (fica 0). Sorteios com semente propria: nada depende do fps. */
import * as THREE from 'three';
import { E, J, V, lim, ang, pega, guarda } from './base.js';
import { ARMAS, PADRAO_GRANADAS } from './config.js';
import { Mundo } from './mundo.js';
import { nasce, troca, novoAtor, tiraAtor, sorteio, olho } from './atores.js';
import { danoEm, enxerga, cegueira } from './combate.js';
import { Partida } from './partida.js';
import { Luz } from './luz.js';
import { Estande } from './estande.js';
const R = { rs: 1 }, entre = (a, b) => a + sorteio(R) * (b - a), DEITA = 1.5, VOLTA = 1.3, GRACA = .35;
const FICA = { facil: 2, medio: 1.4, dificil: 1 }, VEL = { facil: 1.1, medio: 2, dificil: 3.1 };
const p1 = V(), p2 = V(); let grupo = null, malha = null, trilho = null, tGran = 0, tTiro = -1, mudou = false, tVi = -1, viu = false, tVolta = 0, bot = null, marcas = pega('treino', {});
const chave = (ex, nivel) => ex === 'duelo' ? 'duelo-' + nivel : ex, zero = () => ({ tiros: 0, acertos: 0, precisao: 0, cabeca: 0, derrubados: 0, perdidos: 0, reacao: 0, ultima: 0, seguidos: 0, vitorias: 0, derrotas: 0, marca: null, melhor: null, nova: false });
let somaMs = 0, nMs = 0, serie = [];
const emite = (tipo, d = {}) => E.emit('treino', { tipo, ...d });
const novaPlaca = (id, x, y, z, yaw, dist) => ({ id, pos: V(x, y, z), yaw, dist, vida: 100, ang: 0, v: 0, fase: 'pe', t: 0, tPe: J.t, visto: false, treme: 0, vt: 0, luz: 0, vz: 0, alvoV: 0, tMuda: 0, z0: z, treino: true });
export const Treino = {
  ativo: false, ex: '', nivel: 'medio', lugar: 'estande', alvos: [], est: zero(),
  lista: [
    { id: 'fixos', nome: 'Alvos fixos', texto: 'Placas a 10, 20 e 30 metros. Acerte o máximo sem errar.', unidade: 'seguidos' },
    { id: 'moveis', nome: 'Alvos em movimento', texto: 'Três placas andando de lado, cada uma no seu ritmo.', unidade: 'seguidos' },
    { id: 'reacao', nome: 'Reação', texto: 'A placa sobe onde você não espera. Vale a média de 5 acertos em sequência.', unidade: 'ms' },
    { id: 'duelo', nome: 'Duelo', texto: 'Um contra um com um adversário da máquina, quantas vezes quiser.', unidade: 'vitorias' }],
  exercicio(ex, op = {}) {
    if (!J.eu || Partida.modo !== 'treino' || Partida.fase === 'parada' || Partida.fase === 'fim') { Partida.comeca({ modo: 'treino', total: 1, exercicio: ex, nivel: op.nivel || this.nivel, lugar: op.lugar, arma: op.arma, eco: op.eco }, [{ id: J.eu?.id || 'eu', nome: J.op.nome || 'Você', eu: true, kit: [op.arma && !['pistola', 'faca'].includes(ARMAS[op.arma]?.classe) ? op.arma : J.op.arma1, J.op.arma2, 'faca'] }]); return true; }
    Object.assign(Partida.opcoes, { exercicio: ex, nivel: op.nivel || this.nivel, lugar: op.lugar, eco: op.eco }); Partida.nivel = Partida.opcoes.nivel; monta(); if (op.arma) this.arma(op.arma); this.reinicia(true); return true;
  },
  reinicia(quieto) {
    if (!this.ativo) return false; zeraConta(); for (const p of this.alvos) levanta(p, true); if (this.ex === 'reacao') espera(this.alvos[0]); lugares(); if (!quieto) emite('reinicia'); mudou = true; return true;
  },
  arma(k) { const a = J.eu, w = ARMAS[k]; if (!this.ativo || !a || !w || w.tipo === 'granada') return false; const v = w.classe === 'pistola' ? 1 : w.tipo === 'faca' ? 2 : 0; a.kit[v] = k; a.mun[k] = { pente: w.pente, reserva: w.reserva }; if (a.vivo) troca(a, k); return true; },
  marca(ex, nivel = this.nivel) { return marcas[chave(ex, nivel)] ?? null; },
  frase(ex, v) { if (v === null || v === undefined) return 'Sem marca ainda'; const u = this.lista.find(l => l.id === ex)?.unidade; return u === 'ms' ? Math.round(v) + ' ms' : u === 'vitorias' ? v + (v === 1 ? ' vitória' : ' vitórias seguidas') : v + (v === 1 ? ' acerto' : ' acertos seguidos'); },
  resumo() {
    const e = this.est, l = [], duelo = this.ex === 'duelo' || this.ex === 'eco'; if (duelo) l.push(['Placar', e.vitorias + ' a ' + e.derrotas]); l.push(['Acertos', e.acertos + ' de ' + e.tiros], ['Precisão', e.tiros ? Math.round(e.precisao * 100) + '%' : '–'], ['Na cabeça', String(e.cabeca)]);
    if (e.reacao) l.push(['Reação', Math.round(e.reacao) + ' ms']); if (this.ex === 'reacao') l.push(['Perdidos', String(e.perdidos)]); if (this.ex !== 'eco') l.push(['Melhor marca', this.frase(this.ex, e.melhor)]); return l;
  },
  /* chamado por passoBots a cada 1/60 s do relogio fixo */
  passo(dt) {
    if (!this.ativo) return; const a = J.eu; if (Partida.modo !== 'treino' || !a) return; for (const k in a.mun) if (ARMAS[k]?.reserva) a.mun[k].reserva = ARMAS[k].reserva;
    const g = a.granadas; if (g.frag < PADRAO_GRANADAS.frag || g.fumaca < PADRAO_GRANADAS.fumaca || g.luz < PADRAO_GRANADAS.luz) { if (!tGran) tGran = J.t + 2; else if (J.t >= tGran) { tGran = 0; Object.assign(g, PADRAO_GRANADAS); } }
    for (const p of this.alvos) { if (this.ex === 'moveis') desliza(p, dt); dobra(p, dt); } if (this.ex === 'reacao') reacao(this.alvos[0]); if (bot) duelo(a);
    if (salva && J.t >= salva) gravaMarcas(); if (mudou) { mudou = false; const e = this.est; e.precisao = e.tiros ? e.acertos / e.tiros : 0; e.reacao = nMs ? somaMs / nMs : 0; emite('placar', { est: e }); } desenha();
  }
};
/* ===== contas ===== */
function zeraConta() { gravaMarcas(); const m = Treino.marca(Treino.ex, Treino.nivel); Treino.est = zero(); Treino.est.melhor = m; somaMs = nMs = 0; serie = []; tVi = -1; viu = false; tVolta = 0; tTiro = -1; mudou = true; }
/* menor = true quando a marca boa e a menor (tempo) */
function valeMarca(v, menor) { const e = Treino.est; if (e.marca === null || (menor ? v < e.marca : v > e.marca)) e.marca = v; if (e.melhor !== null && (menor ? v >= e.melhor : v <= e.melhor)) return; const antes = e.melhor, ja = e.nova; e.melhor = v; e.nova = true; marcas[chave(Treino.ex, Treino.nivel)] = v; salva = J.t + .6; if (!ja && antes !== null) emite('marca', { valor: v, antes }); }
/* grava so depois de meio segundo sem recorde novo (nada de escrever no aparelho a cada bala) */
let salva = 0; const gravaMarcas = () => { if (salva) { salva = 0; guarda('treino', { ...pega('treino', {}), ...marcas }); } };
function tempo(ms) { Treino.est.ultima = ms; somaMs += ms; nMs++; }
function errou() { const e = Treino.est; e.seguidos = 0; emite('erro', { seguidos: 0 }); }
/* ===== montar o exercicio ===== */
const area = () => Mundo.dados?.treino;
function monta() {
  const o = Partida.opcoes || {}, T = area(); Treino.ativo = true; Treino.ex = ['fixos', 'moveis', 'reacao', 'duelo', 'eco'].includes(o.exercicio) ? o.exercicio : 'fixos'; if (Treino.ex === 'eco' && !o.eco) Treino.ex = 'duelo'; Treino.nivel = FICA[o.nivel] ? o.nivel : 'medio'; Treino.lugar = Treino.ex === 'eco' || o.lugar === 'mapa' || !T ? 'mapa' : 'estande'; R.rs = (Math.random() * 4294967296) >>> 0 || 1; tGran = 0; Treino.alvos = []; const eu = J.eu;
  const x = Treino.ex, comBot = x === 'duelo' || x === 'eco'; for (const b of [...J.atores.values()]) if (b.tipo === 'bot' && !comBot) tiraAtor(b.id); bot = null;
  if (comBot && eu) { bot = [...J.atores.values()].find(b => b.tipo === 'bot') || novoAtor('b0', 'Adversário', eu.time < 0 ? -1 : 1 - eu.time, 'bot'); for (const b of [...J.atores.values()]) if (b.tipo === 'bot' && b !== bot) tiraAtor(b.id); bot.nivel = Treino.nivel; Partida.total = 2; } else if (Partida.total) Partida.total = 1;
  if (!comBot) {
    const L = T ? T.alvos.map(a => ({ x: a.p[0], y: a.p[1], z: a.p[2], yaw: a.yaw, dist: a.dist })) : soltos(eu), meio = L.length ? L.reduce((s, a) => s + a.z, 0) / L.length : 0;
    if (x === 'fixos') Treino.alvos = L.map((a, i) => novaPlaca(i, a.x, a.y, a.z, a.yaw, a.dist));
    else if (x === 'moveis') Treino.alvos = [10, 20, 30].map((d, i) => { const a = L.find(q => q.dist === d) || L[i % L.length], p = novaPlaca(i, a.x, a.y, T ? [28.4, 30, 31.4][i] : a.z, a.yaw, a.dist); p.alvoV = i % 2 ? -1 : 1; return p; });
    else { const a = L[0], p = novaPlaca(0, a.x, a.y, a.z, a.yaw, a.dist); p.onde = T ? null : L; p.meio = meio; Treino.alvos = [p]; }
  } zeraConta(); if (x === 'reacao') espera(Treino.alvos[0]); montaDesenho(); Estande.mostra(Treino.lugar === 'estande'); emite('comeca', { ex: x, nivel: Treino.nivel });
}
/* mapa sem estande (?blocos): placas na frente de quem joga */
function soltos(a) { const y = a ? a.yaw : 0, x = a ? a.pos.x : 0, z = a ? a.pos.z : 0, o = V(x, (a ? a.pos.y : 0) + 1.2, z), l = []; for (const d of [10, 20, 30]) for (const g of [-.12, .12]) { const q = y + g, dx = -Math.sin(q), dz = -Math.cos(q), m = Mundo.raio(o, V(dx, 0, dz), d + 1), r = m ? Math.max(3, m.dist - 1.2) : d; l.push({ x: x + dx * r, y: a ? a.pos.y : 0, z: z + dz * r, yaw: q + Math.PI, dist: d }); } return l; }
/* onde cada um nasce no treino (gancho de Mundo.spawn). atores = todos menos quem esta nascendo */
function lugarDe(ehBot) {
  const o = Partida.opcoes || {}, T = area(), k = ehBot ? 'bot' : 'eu'; if (o.exercicio === 'eco' && o.eco) return o.eco[k]; const mapa = o.exercicio === 'duelo' && (o.lugar === 'mapa' || !T); if (mapa) return pares()[k]; if (!T) return null; if (!ehBot) return T.jogador;
  const l = Mundo.celTreino || [], [jx, , jz] = T.jogador; for (let n = 0; n < 40 && l.length; n++) { const q = l[Math.floor(sorteio(R) * l.length)], d = Math.hypot(q.x - jx, q.z - jz); if (q.x > T.alvos[0].p[0] - 1 && d < 27) return [q.x, q.y, q.z, Math.atan2(q.x - jx, q.z - jz)]; } const a = T.alvos[2]; return [...a.p, a.yaw];
}
/* duelo no mapa: dois lugares de interesse, sem um ver o outro, a uns 25 m */
let par = null;
function pares() { if (par && par.t === J.t) return par; const N = Mundo.N, l = Mundo.interesse || []; let m = null, mn = -1e9; for (let k = 0; k < 40 && l.length > 1; k++) { const a = l[Math.floor(sorteio(R) * l.length)], b = l[Math.floor(sorteio(R) * l.length)], d = Math.hypot(N.x[a] - N.x[b], N.z[a] - N.z[b]); if (a === b) continue; const v = Mundo.visivel(p1.set(N.x[a], N.y[a] + 1.6, N.z[a]), p2.set(N.x[b], N.y[b] + 1.6, N.z[b])), n = -Math.abs(d - 25) - (v ? 14 : 0) - Math.abs(N.y[a] - N.y[b]) * 3; if (n > mn) { mn = n; m = [a, b]; } } if (!m) { const s = Mundo.dados.spawns; return { eu: s[0][0], bot: (s[1] || s[0])[0] }; }
  const [a, b] = m, f = i => [N.x[i], N.y[i], N.z[i], Mundo.rumoAberto(i)]; par = { t: J.t, eu: f(a), bot: f(b), base: { x: (N.x[a] + N.x[b]) / 2, z: (N.z[a] + N.z[b]) / 2, r: 17 } }; return par; }
Mundo.nasceEm = (time, outros) => { if (Partida.modo !== 'treino' || J.online) return null; const quem = [...J.atores.values()].find(a => !outros.includes(a)); return lugarDe(quem?.tipo === 'bot'); };
const FUZ = ['serra4', 'vetor6', 'farol8', 'giro', 'riacho'];
function lugares() {
  par = null; const a = J.eu; if (!a) return; const o = Partida.opcoes || {}, e = Treino.ex === 'eco' && o.eco; const arma = e ? e.arma : a.arma; if (bot) { bot.kit = e ? kitCom(e.armaBot) : [FUZ[Math.floor(sorteio(R) * FUZ.length)], 'cais9', 'faca']; const q = lugarDe(true); if (q) nasce(bot, q); if (e && bot.arma !== e.armaBot) troca(bot, e.armaBot, true); bot.base = par?.base || null; bot.ia = null; bot.prote = J.t + .3; }
  if (e) { const k = kitCom(e.arma); for (let i = 0; i < 3; i++) if (!a.kit[i] || k[i] === e.arma) a.kit[i] = k[i]; } const q = lugarDe(false); if (q) { nasce(a, q); a.pitch = q[4] || 0; if (arma !== a.arma && a.kit.includes(arma)) troca(a, arma, true); } a.prote = J.t + .3; tVi = -1; viu = false; tVolta = 0;
}
const kitCom = k => { const w = ARMAS[k]; return [w?.classe === 'pistola' || w?.tipo === 'faca' ? 'serra4' : k, w?.classe === 'pistola' ? k : 'cais9', 'faca']; };
/* ===== placas ===== */
function levanta(p, ja) { p.vida = 100; p.fase = ja ? 'pe' : 'sobe'; p.v = p.vt = p.treme = 0; if (ja) p.ang = 0; p.tPe = J.t; p.visto = false; }
let tQueda = -9; function cai(p, volta) { p.fase = 'cai'; p.v = 3.5; tQueda = J.t; p.t = J.t + volta; }
function dobra(p, dt) {
  p.luz = Math.max(0, p.luz - dt * 7); p.vt += (-p.treme * 900 - p.vt * 14) * dt; p.treme += p.vt * dt;
  if (p.fase === 'cai') { p.v += 24 * dt; p.ang += p.v * dt; if (p.ang >= DEITA) { p.ang = DEITA; if (p.v > 2) p.v *= -.28; else { p.v = 0; p.fase = 'deita'; } } } else if (p.fase === 'deita') { if (Treino.ex !== 'reacao' && J.t >= p.t) { levanta(p); emite('sobe', { alvo: p }); } } else if (p.fase === 'sobe') { p.ang -= DEITA * dt / (Treino.ex === 'reacao' ? .13 : .3); if (p.ang <= 0) { p.ang = 0; p.fase = 'pe'; } }
}
/* anda de lado num trilho: acelera, freia, as vezes para e volta */
function desliza(p, dt) { const T = area(), v = VEL[Treino.nivel] * (.75 + p.id * .2), a = T ? T.min[2] + 1.3 : p.z0 - 2, b = T ? T.max[2] - 1.3 : p.z0 + 2; if (J.t >= p.tMuda) { p.tMuda = J.t + entre(.8, 2.4); const r = sorteio(R); p.alvoV = r < .16 && Treino.nivel !== 'facil' ? 0 : (r < .6 ? -Math.sign(p.alvoV || 1) : Math.sign(p.alvoV || 1)) * entre(.7, 1.1); } if (p.pos.z < a + .3 && p.alvoV < 0) p.alvoV = -p.alvoV; if (p.pos.z > b - .3 && p.alvoV > 0) p.alvoV = -p.alvoV; const q = p.fase === 'pe' ? p.alvoV * v : 0; p.vz += lim(q - p.vz, -7 * dt, 7 * dt); p.pos.z = lim(p.pos.z + p.vz * dt, a, b); }
/* reacao: espera sem hora certa, sobe em outro lugar, desce sozinha */
function espera(p) { p.fase = 'deita'; p.ang = DEITA; p.v = 0; p.t = J.t + entre(1, 2.8); }
function reacao(p) {
  if (p.fase === 'deita' && J.t >= p.t) { const T = area(); if (p.onde) { const q = p.onde[Math.floor(sorteio(R) * p.onde.length)]; p.pos.set(q.x, q.y, q.z); p.dist = q.dist; } else { const x = [T.alvos[0].p[0], (T.alvos[0].p[0] + T.alvos[2].p[0]) / 2, T.alvos[2].p[0], T.alvos[4].p[0]][Math.floor(sorteio(R) * 4)], z = entre(T.min[2] + 1.6, T.max[2] - 1.6); p.pos.set(x, T.alvos[0].p[1], z); p.dist = Math.round(Math.hypot(x - T.jogador[0], z - T.jogador[2])); } levanta(p); emite('sobe', { alvo: p }); }
  else if ((p.fase === 'pe' || p.fase === 'sobe') && J.t - p.tPe > FICA[Treino.nivel]) { cai(p, entre(1, 2.8)); tQueda = -9; Treino.est.perdidos++; Treino.est.seguidos = 0; serie.length = 0; emite('perdido', { alvo: p }); mudou = true; }
}
/* raio (o, d) contra a placa: distancia ou -1; parte em toca.parte */
const toca = { parte: '' };
function bate(p, o, d) {
  if (p.ang > .55) return -1; const nx = -Math.sin(p.yaw), nz = -Math.cos(p.yaw), q = d.x * nx + d.z * nz; if (q > -.05) return -1; const t = ((p.pos.x - o.x) * nx + (p.pos.z - o.z) * nz) / q; if (t < 0) return -1; const lx = (o.x + d.x * t - p.pos.x) * nz - (o.z + d.z * t - p.pos.z) * nx, ly = o.y + d.y * t - p.pos.y;
  if ((lx / .125) ** 2 + ((ly - 1.68) / .155) ** 2 <= 1) { toca.parte = 'cabeca'; return t; } if ((Math.abs(lx) <= .215 && ly >= .45 && ly <= 1.5) || (Math.abs(lx) < .06 && ly > 1.4 && ly < 1.6)) { toca.parte = 'tronco'; return t; } return -1;
}
/* o tiro para na placa: corta o caminho de cada bala ali e troca o que vinha depois por aco */
function atirei(d) {
  const w = ARMAS[d.arma], e = Treino.est, saem = []; let qual = null, parte = '', dano = 0, pt = null, dist = 0;
  for (const dir of d.dirs) {
    let ate = 0; for (const h of d.hits) if (h.dir === dir) ate = Math.max(ate, h.dist); let m = null, md = 1e9, mp = ''; for (const p of Treino.alvos) { const t = p.fase === 'cai' || p.fase === 'deita' ? -1 : bate(p, d.de, dir); if (t >= 0 && t < ate && t < md) { md = t; m = p; mp = toca.parte; } }
    for (const h of d.hits) if (h.dir === dir && (!m || h.dist < md)) saem.push(h); if (!m) continue; const p = d.de.clone().addScaledVector(dir, md); saem.push({ p, n: V(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)), mat: 'metal', dist: md, dir, placa: m }); if (!qual || m === qual) { qual = m; dano += danoEm(w, md) * (mp === 'cabeca' ? w.cab : 1); dist = md; pt = p; if (mp === 'cabeca' || !parte) parte = mp; }
  }
  d.hits.length = 0; for (const h of saem) d.hits.push(h); if (!qual) { if (J.t - tQueda < GRACA) return; e.tiros++; mudou = true; return errou(); }
  e.tiros++; e.acertos++; e.seguidos++; if (parte === 'cabeca') e.cabeca++; const p = qual; let ms = 0; if (!p.visto) { p.visto = true; if (Treino.ex === 'reacao') { ms = (J.t - p.tPe) * 1000; tempo(ms); serie.push(ms); if (serie.length > 5) serie.shift(); if (serie.length === 5) valeMarca(Math.round(serie.reduce((a, b) => a + b) / 5), true); } }
  p.vida -= dano; p.luz = 1; const caiu = p.vida <= 0 || Treino.ex === 'reacao'; if (caiu) { cai(p, Treino.ex === 'reacao' ? entre(1, 2.8) : VOLTA); e.derrubados++; } else p.vt += 5 + Math.min(4, dano / 20);
  if (Treino.ex !== 'reacao') valeMarca(e.seguidos); mudou = true; emite('acerto', { alvo: p, parte, dist, ms: Math.round(ms), caiu, p: pt }); E.emit('acertei', { alvo: p, parte, dano, matou: caiu, p: pt, treino: true });
}
/* ===== duelo ===== */
/* o ator b esta na tela de a, sem parede, fumaca ou clarao na frente? 0 nao, 1 sim (Eco usa a mesma conta) */
export const vejo = (a, b) => { if (!b.vivo || cegueira(a) > .4) return false; const f = (J.camera?.fov || 55) * Math.PI / 360, asp = J.camera?.aspect || 2; olho(a, p1); olho(b, p2); if (Math.abs(ang(Math.atan2(a.pos.x - b.pos.x, a.pos.z - b.pos.z) - a.yaw)) > Math.atan(Math.tan(f) * asp)) return false; if (enxerga(p1, p2)) return true; p2.y -= .5; return enxerga(p1, p2); };
function duelo(a) { if (tVolta && J.t >= tVolta) { tVolta = 0; lugares(); return; } if (!viu && a.vivo && bot.vivo && Partida.fase === 'jogando') { if (tVi < 0) { if (vejo(a, bot)) tVi = J.t; } } }
E.on('tiro', d => { if (!Treino.ativo || d.a !== J.eu || !ARMAS[d.arma]?.pente) return; if (Treino.alvos.length) return atirei(d); Treino.est.tiros++; tTiro = J.t; mudou = true; });
E.on('acertei', d => { if (!Treino.ativo || d.treino || d.alvo !== bot || tTiro !== J.t) return; const e = Treino.est; e.acertos++; if (d.parte === 'cabeca') e.cabeca++; if (!viu) { viu = true; if (tVi >= 0) tempo((J.t - tVi) * 1000); } mudou = true; });
E.on('morte', d => { if (!Treino.ativo || !bot) return; const e = Treino.est; tVolta = J.t + 1.6; if (d.a === bot) { e.vitorias++; e.seguidos++; if (Treino.ex === 'duelo') valeMarca(e.seguidos); emite('vitoria', { ms: viu ? e.ultima : 0 }); } else if (d.a === J.eu) { e.derrotas++; e.seguidos = 0; emite('derrota'); } mudou = true; });
/* explosao perto derruba a placa (nao conta no placar) */
E.on('explosao', d => { if (!Treino.ativo) return; for (const p of Treino.alvos) if ((p.fase === 'pe' || p.fase === 'sobe') && Treino.ex !== 'reacao' && p.pos.distanceTo(d.p) < 4.5) cai(p, VOLTA); });
E.on('partida', d => { if (d.fase === 'contagem' && Partida.modo === 'treino' && J.dono && !J.online) { monta(); lugares(); if (Partida.opcoes?.arma) Treino.arma(Partida.opcoes.arma); } else if ((d.fase === 'contagem' || d.fase === 'parada') && Treino.ativo) { gravaMarcas(); Treino.ativo = false; Treino.alvos = []; bot = null; desmonta(); emite('fim'); } });
/* ===== desenho: 2 malhas repetidas (placas e pes), materiais simples ===== */
const mt = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), um = V(1, 1, 1), CIMA = V(0, 1, 0), LADO = V(1, 0, 0), cor = new THREE.Color(); const DOBRA = .42; let pes = null;
function pinta(g, c, borda) { const n = g.attributes.position.count, l = new Float32Array(n * 3), a = new THREE.Color(c), b = new THREE.Color(borda), nz = g.attributes.normal; for (let i = 0; i < n; i++) (Math.abs(nz.getZ(i)) > .9 ? a : b).toArray(l, i * 3); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); g.deleteAttribute('uv'); return g; }
function junta(l) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { let n = 0; for (const x of l) n += x.attributes[k].array.length; const v = new Float32Array(n); n = 0; for (const x of l) { v.set(x.attributes[k].array, n); n += x.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(v, 3)); } return g; }
function geoPlaca() { // origem na dobradica; frente em -Z
  const op = { depth: .025, bevelEnabled: false, curveSegments: 10 }, s = new THREE.Shape(), h = 1.5 - DOBRA; s.moveTo(-.17, 0); s.lineTo(.17, 0); s.lineTo(.215, .3); s.lineTo(.215, h - .13); s.lineTo(.12, h); s.lineTo(.055, h + .02); s.lineTo(.055, h + .06); s.lineTo(-.055, h + .06); s.lineTo(-.055, h + .02); s.lineTo(-.12, h); s.lineTo(-.215, h - .13); s.lineTo(-.215, .3); s.closePath();
  const c = new THREE.Shape(); c.absellipse(0, 1.68 - DOBRA, .125, .155, 0, Math.PI * 2); const f = new THREE.Shape(); f.absarc(0, .72, .085, 0, Math.PI * 2); f.holes.push(new THREE.Path().absarc(0, .72, .062, 0, Math.PI * 2, true)); return junta([pinta(new THREE.ExtrudeGeometry(s, op), '#e8ebe9', '#3b464c'), pinta(new THREE.ExtrudeGeometry(c, op), '#e9ae14', '#3b464c'), pinta(new THREE.ShapeGeometry(f, 14).toNonIndexed().rotateY(Math.PI).translate(0, 0, -.003), '#16323a', '#16323a')]);
}
const caixa = (x, y, z, px, py, pz, c) => pinta(new THREE.BoxGeometry(x, y, z).toNonIndexed().translate(px, py, pz), c, c);
function montaDesenho() {
  desmonta(); if (!J.cena || !Treino.alvos.length) return; grupo = new THREE.Group(); const m = Luz.aplica(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .5 })) || new THREE.MeshStandardMaterial({ vertexColors: true }), n = Treino.alvos.length;
  malha = new THREE.InstancedMesh(geoPlaca(), m, n); pes = new THREE.InstancedMesh(junta([caixa(.5, .05, .34, 0, .025, .04, '#2a3338'), caixa(.07, DOBRA, .07, 0, DOBRA / 2, .055, '#4b565c'), caixa(.36, .045, .045, 0, DOBRA, .03, '#5d686e')]), m, n); malha.castShadow = pes.castShadow = malha.receiveShadow = true; malha.frustumCulled = pes.frustumCulled = false; for (let i = 0; i < n; i++) malha.setColorAt(i, cor.set(1, 1, 1)); grupo.add(malha, pes);
  if (Treino.ex === 'moveis') { const T = area(), L = T ? T.max[2] - T.min[2] - 1.6 : 5; trilho = new THREE.InstancedMesh(caixa(.12, .02, L, 0, .01, 0, '#20282c'), m, n); Treino.alvos.forEach((p, i) => trilho.setMatrixAt(i, mt.makeTranslation(p.pos.x, p.pos.y, T ? (T.min[2] + T.max[2]) / 2 : p.z0))); trilho.frustumCulled = false; grupo.add(trilho); } J.cena.add(grupo);
}
function desmonta() { Estande.mostra(false); if (!grupo) return; grupo.removeFromParent(); for (const m of [malha, pes, trilho]) if (m) { m.geometry.dispose(); m.dispose(); } malha.material.dispose(); grupo = malha = pes = trilho = null; }
function desenha() {
  if (!malha) return; const l = Treino.alvos; for (let i = 0; i < l.length; i++) { const p = l[i]; q0.setFromAxisAngle(CIMA, p.yaw); q1.setFromAxisAngle(LADO, p.ang + p.treme * .5); pes.setMatrixAt(i, mt.compose(p.pos, q0, um)); malha.setMatrixAt(i, mt.compose(p1.set(p.pos.x, p.pos.y + DOBRA, p.pos.z), q0.multiply(q1), um)); const b = 1 + p.luz * 1.6; malha.setColorAt(i, cor.setRGB(b, b, b)); } malha.instanceMatrix.needsUpdate = pes.instanceMatrix.needsUpdate = malha.instanceColor.needsUpdate = true;
}
