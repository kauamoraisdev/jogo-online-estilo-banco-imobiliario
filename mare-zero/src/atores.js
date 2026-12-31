/* Atores (jogador local, bots e remotos): criacao, movimento, estado da arma, recuo, espalhamento, colete e areas de acerto. A mesma conta vale para todos. */
import { E, J, V, lim, suave } from './base.js';
import { FIS, ARMAS, GRANADAS, PADRAO_GRANADAS, FILA, INSPECAO } from './config.js';
import { Mundo } from './mundo.js';
/* sorteio proprio do ator: mesma semente e mesmos comandos = mesmo resultado, em qualquer fps */
const semente = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 || 1; };
export const sorteio = a => { let x = a.rs; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; a.rs = x >>> 0 || 1; return a.rs / 4294967296; };
/* o instante t ja chegou? J.t e soma de passos: a folga evita que o arredondamento atrase um evento em um passo */
const passou = t => J.t >= t - 1e-6, vale = t => t >= J.t - 1e-6;
/* granadas = {frag, fumaca, luz}. valueOf/toString (= explosivas) so para codigo antigo que compara `a.granadas > 0` ou escreve na tela */
class Granadas { constructor(o) { Object.assign(this, o); } valueOf() { return this.frag; } toString() { return String(this.frag); } }
export const munDe = (a, k = a.arma) => a.mun[k] || (a.mun[k] = { pente: ARMAS[k].pente, reserva: ARMAS[k].reserva });
/* tipo: 'eu' | 'bot' | 'remoto' */
export function novoAtor(id, nome, time, tipo) {
  const a = {
    id, nome, time, tipo, pos: V(), vel: V(), vis: V(), ant0: V(), dir: V(), yaw: 0, pitch: 0, recP: 0, recY: 0, agachado: false, ag: 0, chao: true, tAr: 0, mirando: false, ads: 0, corre: false, silencio: false,
    vida: 100, colete: 0, capacete: false, vivo: false, tDano: -99, tMorte: 0, tNasce: 0, prote: 0, arma: 'serra4', kit: ['serra4', 'cais9', 'faca'], skins: {}, mun: {}, granadas: new Granadas(PADRAO_GRANADAS), granTipo: 'frag',
    kills: 0, mortes: 0, assist: 0, danos: new Map(), passoD: 0, rs: semente(id), acao: 0
  };
  limpaArma(a); J.atores.set(id, a); if (tipo === 'eu') J.eu = a; E.emit('ator', { a }); return a;
}
/* estado: pronta | sacando | recarregando | granada. pronto = quando pode atirar; prox = cadencia; fila* = pedidos guardados (ate quando valem) */
function limpaArma(a) { Object.assign(a, { estado: 'pronta', t0: 0, t1: 0, pronto: 0, prox: 0, conf: true, seca: false, seq: 0, idRec: 0, insp: null, ferrolho: null, gran: null, filaTiro: -1, filaRec: -1, filaGran: -1, filaTroca: null, rajada: 0, calor: 0, solto: 0, aereo: 0, tTiro: -9, recP: 0, recY: 0, cegoT: -99, cegoD: 0, cegoF: 0 }); }
export function tiraAtor(id) { const a = J.atores.get(id); if (!a) return; J.atores.delete(id); if (J.eu === a) J.eu = null; E.emit('ator-sai', { a }); }
export function nasce(a, s) {
  larga(a, true); limpaArma(a); a.pos.set(s[0], s[1] + .02, s[2]); a.vis.copy(a.pos); a.ant0.copy(a.pos); a.vel.set(0, 0, 0); a.yaw = s[3] || 0; a.pitch = 0; a.agachado = false; a.ag = 0; a.chao = true; a.tAr = 0; a.mirando = false; a.ads = 0; a.corre = a.silencio = false;
  a.vida = 100; a.colete = 0; a.capacete = false; a.vivo = true; a.caiu = false; a.tNasce = J.t; a.prote = J.t + 1.6; a.danos.clear(); a.granadas = new Granadas(PADRAO_GRANADAS); a.granTipo = 'frag';
  for (const k of a.kit) if (ARMAS[k]) a.mun[k] = { pente: ARMAS[k].pente, reserva: ARMAS[k].reserva };
  troca(a, a.kit.find(k => ARMAS[k]) || 'faca', true); E.emit('renasce', { a });
}
/* posicao para desenhar (entre dois passos do relogio fixo) */
export const olhoVis = (a, v = V()) => v.set(a.vis.x, a.vis.y + FIS.olho + (FIS.olhoAg - FIS.olho) * a.ag, a.vis.z);
export const olho = (a, v = V()) => v.set(a.pos.x, a.pos.y + FIS.olho + (FIS.olhoAg - FIS.olho) * a.ag, a.pos.z);
export const miraDir = (a, v = V()) => { const y = a.yaw + a.recY, p = lim(a.pitch + a.recP, -1.54, 1.54); return v.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); };
export const inimigo = (a, b) => a !== b && (a.time < 0 || a.time !== b.time);
/* ===== movimento. c = comandos: {x,z} de -1 a 1 no referencial do ator (z<0 = frente), pula, agacha, mira, silencio ===== */
export function move(a, c, dt) {
  const w = ARMAS[a.arma], f = a.ferrolho; a.agachado = !!c.agacha || (a.agachado && !podeLevantar(a)); a.ag = suave(a.ag, a.agachado ? 1 : 0, 13, dt);
  /* a luneta sai do olho enquanto a mao trabalha o ferrolho e volta sozinha */
  a.mirando = !!c.mira && !!w.miraFov && a.estado === 'pronta' && !(f && w.luneta && passou(f.tIni)); a.ads = lim(a.ads + (a.mirando ? dt : -dt) / (w.miraT || .15), 0, 1);
  let x = c.x || 0, z = c.z || 0; const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const mag = Math.min(1, m), quieto = !!c.silencio && !a.agachado && !a.mirando; a.corre = !quieto && !a.agachado && !a.mirando && z < -.55 && mag > .85;
  const max = (a.agachado ? FIS.agacha : a.mirando ? FIS.mira : quieto ? FIS.silencio : a.corre ? FIS.corre : FIS.anda + (FIS.corre - FIS.anda) * .55) * w.vel, s = Math.sin(a.yaw), k = Math.cos(a.yaw), dx = (x * k + z * s) * max, dz = (z * k - x * s) * max;
  a.silencio = !a.agachado && mag > .05 && (quieto || mag * max <= FIS.silencio * w.vel + .01);
  if (a.chao) { const v = Math.hypot(a.vel.x, a.vel.z); if (v > .01) { const q = Math.max(0, v - Math.max(v, 1.5) * FIS.atrito * dt * (mag < .1 ? 1 : .35)) / v; a.vel.x *= q; a.vel.z *= q; } }
  const ax = dx - a.vel.x, az = dz - a.vel.z, al = Math.hypot(ax, az), ac = (a.chao ? FIS.acel : FIS.acelAr) * dt; if (al > .001 && (mag > .05 || a.chao)) { const q = Math.min(1, ac / al); a.vel.x += ax * q; a.vel.z += az * q; }
  let pulou = false; if (c.pula && a.chao && !a.agachado && J.t - (a.tPulo ?? -9) > .35 + 1e-6) { a.vel.y = FIS.pulo; a.chao = false; a.tPulo = J.t; pulou = true; E.emit('pulo', { a }); }
  const ar = a.tAr, vy = -a.vel.y; Mundo.anda(a, dt); a.tAr = a.chao ? 0 : a.tAr + dt; if (a.chao && ar > .22) E.emit('pouso', { a, forca: lim(vy / 9, .15, 1), mat: Mundo.piso(a.pos) }); passos(a, dt);
  /* firmeza: abre na hora, fecha rapido. Degrau ou rampa que solta o pe por um instante nao conta como pulo */
  const v = lim((Math.hypot(a.vel.x, a.vel.z) / FIS.corre - .12) / .88, 0, 1), no = a.chao ? 0 : pulou || J.t - (a.tPulo ?? -9) < .9 - 1e-6 ? 1 : lim((a.tAr - .07) / .1, 0, 1);
  a.solto = v > a.solto ? v : Math.max(v, a.solto - dt * 6); a.aereo = no > a.aereo ? no : Math.max(no, a.aereo - dt * 5);
}
/* metros por passo, pela velocidade (medido em captura de movimento): desenho, balanco da camera e som usam a mesma conta */
export const passada = (a, v) => a.agachado ? .55 + .2 * v : .45 + .22 * v;
export function passos(a, dt) { const v = Math.hypot(a.vel.x, a.vel.z); if (!a.chao || v < .6) { a.passoD = Math.min(a.passoD, .6); return; } a.passoD += v * dt / passada(a, v); if (a.passoD >= 1) { a.passoD -= 1; a.pe = !a.pe; E.emit('passo', { a, pe: a.pe, mat: Mundo.piso(a.pos), forca: a.silencio ? .15 : a.agachado ? .22 : a.mirando ? .35 : a.corre ? 1 : .6 }); } }
const pL = V(), CIMA = V(0, 1, 0);
function podeLevantar(a) { return !Mundo.raio(pL.set(a.pos.x, a.pos.y + FIS.altAg - .1, a.pos.z), CIMA, FIS.alt - FIS.altAg + .1); }
/* ===== acoes da arma. Cada acao tem numero (a.acao) para animacao, som e rede nao tocarem duas vezes.
   a.pronto = instante em que pode atirar (separado da municao). a.conf = a municao desta recarga ja entrou. ===== */
let lancaGran = null; export const ligaGranada = f => { lancaGran = f; }; // combate.js: (a, tipo, resta, fraca)
export function paraInspecao(a) { if (a.insp) { const i = a.insp; a.insp = null; E.emit('inspeciona-fim', { a, id: i.id, corta: !passou(i.t1) }); } }
export function inspeciona(a) { if (a.estado !== 'pronta' || a.insp || a.ferrolho || a.ads > .1 || !passou(a.pronto)) return false; a.insp = { id: ++a.acao, t0: J.t, t1: J.t + INSPECAO }; E.emit('inspeciona', { a, arma: a.arma, id: a.insp.id, dur: INSPECAO }); return true; }
/* cancela a recarga: antes de conf volta ao estado anterior; depois de conf a municao fica e a prontidao nao adianta */
export function cancelaRecarga(a) {
  if (a.estado !== 'recarregando') return false; const antes = !a.conf; a.estado = 'pronta'; a.pronto = antes ? J.t + .16 : Math.max(J.t, a.t1); a.seq = 0;
  E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, seca: a.seca, corta: true, valeu: !antes }); return true;
}
export function recarrega(a) {
  const w = ARMAS[a.arma], m = munDe(a); if (!w.conf || a.estado !== 'pronta' || a.ferrolho || !passou(a.pronto) || m.pente >= w.pente || m.reserva <= 0) return false;
  paraInspecao(a); const seca = m.pente === 0; if (seca) m.falta = !!w.umPorUm; // vazia: a escopeta precisa bombear no fim; no ferrolho a folha da recarga vazia ja inclui
  a.estado = 'recarregando'; a.t0 = J.t; a.seca = seca; a.conf = false; a.seq = 0; a.idRec = ++a.acao; a.filaRec = -1; const dur = w.umPorUm ? w.entra : seca ? w.rec2 : w.rec1; a.t1 = J.t + dur;
  E.emit('recarga', { a, arma: a.arma, id: a.idRec, dur, conf: w.conf, fases: w.fases, seca, umPorUm: !!w.umPorUm }); return true;
}
/* Ferrolho/bomba. m.falta = a proxima bala ainda nao esta na camara; so some quando a mao fecha. Trocar de arma no meio nao pula a etapa: ela recomeca ao sacar de novo.
   As marcas do evento sao segundos a partir de agora. */
function trabalha(a, w, m, espera) {
  const c = w.ciclo, d = espera ? c.ini : 0; m.falta = true; a.ferrolho = { id: ++a.acao, t0: J.t, tIni: J.t + c.ini - d, tFecha: J.t + c.fecha - d, t1: J.t + c.fim - d }; a.pronto = Math.max(a.pronto, a.ferrolho.t1);
  E.emit('ferrolho', { a, arma: a.arma, id: a.ferrolho.id, bomba: !!w.bomba, ini: c.ini - d, abre: c.abre - d, ejeta: c.ejeta - d, fecha: c.fecha - d, fim: c.fim - d });
}
function paraFerrolho(a) { const f = a.ferrolho; if (!f) return; a.ferrolho = null; if (passou(f.tFecha)) munDe(a).falta = false; E.emit('ferrolho-fim', { a, arma: a.arma, id: f.id, corta: !passou(f.t1) }); }
export function troca(a, k, ja) {
  if (!ARMAS[k] || (k === a.arma && !ja)) return false;
  if (a.estado === 'granada' && !ja) { if (a.gran.fora) { a.filaTroca = k; return true; } desisteGranada(a); } // pino ja saiu: joga primeiro, troca depois
  paraInspecao(a); cancelaRecarga(a); paraFerrolho(a); const velha = a.mun[a.arma]; if (velha && !ja) { velha.prox = a.prox; velha.pronto = a.pronto; }
  const m = munDe(a, k); a.ant = a.arma; a.arma = k; a.estado = 'sacando'; a.t0 = J.t; a.t1 = J.t + ARMAS[k].saca; a.prox = m.prox || 0; a.pronto = Math.max(a.t1, m.pronto || 0); a.rajada = 0; a.calor = 0; a.filaTiro = a.filaRec = -1; a.filaTroca = null;
  E.emit('troca', { a, arma: k, ja, id: ++a.acao }); return true;
}
/* ===== granada na mao: pino (da para desistir) -> segura (a explosiva cozinha) -> solta -> a arma volta ===== */
export const temGranada = (a, tipo = a.granTipo) => a.granadas?.[tipo] > 0;
export function pedeGranada(a, tipo) {
  tipo = GRANADAS[tipo] ? tipo : temGranada(a) ? a.granTipo : Object.keys(GRANADAS).find(k => temGranada(a, k)); if (!tipo || !temGranada(a, tipo) || a.estado === 'granada') return false;
  a.granTipo = tipo; if (a.estado === 'sacando') { a.filaGran = J.t + FILA.granada; return false; }
  paraInspecao(a); cancelaRecarga(a); paraFerrolho(a); const g = GRANADAS[tipo]; a.estado = 'granada'; a.t0 = J.t; a.t1 = J.t + g.pino; a.filaGran = -1; a.gran = { id: ++a.acao, tipo, t0: J.t, tPino: a.t1, tSolta: 0, tFim: 0, fora: false };
  E.emit('granada-pino', { a, id: a.gran.id, tipo, pino: g.pino, solta: g.solta, volta: g.volta, pavio: g.cozinha ? g.pavio : 0 }); return true;
}
function desisteGranada(a) { const g = a.gran; a.gran = null; a.estado = 'pronta'; a.pronto = Math.max(a.pronto, J.t + .16); E.emit('granada-fim', { a, id: g.id, tipo: g.tipo, corta: true }); }
function passoGranada(a, c) {
  const g = a.gran, w = GRANADAS[g.tipo]; if (!g.fora) { if (!passou(g.tPino)) return; g.fora = true; if (w.cozinha) g.tFim = g.tPino + w.pavio; }
  if (!g.tSolta && (!c.seguraGranada || a.filaTroca)) { g.tSolta = J.t + w.solta; a.t1 = g.tSolta; E.emit('granada-solta', { a, id: g.id, tipo: g.tipo, dur: w.solta }); }
  const estoura = g.tFim && passou(g.tFim); if (!estoura && !(g.tSolta && passou(g.tSolta))) return;
  a.gran = null; lancaGran(a, g.tipo, g.tFim ? Math.max(0, g.tFim - J.t) : w.pavio, estoura); E.emit('granada-fim', { a, id: g.id, tipo: g.tipo, corta: false }); if (!a.vivo) return;
  a.estado = 'sacando'; a.t0 = J.t; a.t1 = J.t + w.volta; a.pronto = Math.max(a.pronto, a.t1); if (a.filaTroca) { const k = a.filaTroca; a.filaTroca = null; troca(a, k); }
}
/* morreu ou renasceu no meio de alguma acao: solta tudo. Quem morre com a granada sem pino deixa ela cair com o pavio que restava (some = rodada nova, ninguem joga nada) */
export function larga(a, some) {
  const g = a.gran; a.gran = null; if (g) { a.estado = 'pronta'; if (g.fora && !some) lancaGran(a, g.tipo, g.tFim ? Math.max(0, g.tFim - J.t) : GRANADAS[g.tipo].pavio, true); E.emit('granada-fim', { a, id: g.id, tipo: g.tipo, corta: true }); }
  paraInspecao(a); cancelaRecarga(a); paraFerrolho(a); if (a.estado !== 'pronta') a.estado = 'pronta'; a.filaTiro = a.filaRec = a.filaGran = -1; a.filaTroca = null; a.mirando = false;
}
E.on('morte', d => larga(d.a));
/* anda o estado da arma 1 passo; atira(a) vem de combate.js.
   c = {atira (segurando), atirou (acabou de apertar), recarrega, inspeciona, mira, granada (true ou 'frag'|'fumaca'|'luz', acabou de apertar), seguraGranada} */
export function arma(a, c, dt, atira) {
  const w = ARMAS[a.arma], m = munDe(a), per = 60 / (w.cad || 100);
  if (c.recarrega) a.filaRec = J.t + FILA.recarrega; if (c.atirou) { a.filaTiro = J.t + FILA.tiro; a.filaRec = -1; } if (c.granada) pedeGranada(a, c.granada);
  if (a.insp && (c.atira || c.atirou || c.recarrega || c.mira || passou(a.insp.t1))) paraInspecao(a);
  if (a.ferrolho && passou(a.ferrolho.t1)) paraFerrolho(a);
  if (a.estado === 'granada') { passoGranada(a, c); if (!a.vivo) return; }
  if (a.estado === 'sacando' && passou(a.t1)) { a.estado = 'pronta'; if (m.falta && m.pente > 0) trabalha(a, w, m, true); if (vale(a.filaGran)) pedeGranada(a, a.granTipo); }
  if (a.estado === 'recarregando') {
    if (w.umPorUm) { // cartucho por cartucho: entra em conf, pronto no fim de cada um
      if (a.seq && !a.conf && passou(a.t0 + w.conf)) { a.conf = true; m.pente++; m.reserva--; E.emit('recarga-conf', { a, arma: a.arma, id: a.idRec }); }
      if (c.atirou && m.pente > 0) { cancelaRecarga(a); if (m.falta) trabalha(a, w, m, true); a.filaTiro = a.pronto + .05; }
      else if (passou(a.t1)) {
        if (m.pente >= w.pente || m.reserva <= 0) { a.estado = 'pronta'; a.seq = 0; a.conf = true; a.pronto = a.t1; E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, seca: a.seca }); if (m.falta) trabalha(a, w, m, true); }
        else { a.seq++; a.conf = false; a.t0 = a.t1; a.t1 += w.cartucho; E.emit('cartucho', { a, arma: a.arma, id: ++a.acao, dur: w.cartucho, conf: w.conf }); }
      }
    } else {
      if (!a.conf && passou(a.t0 + w.conf)) { a.conf = true; const n = Math.min(w.pente - m.pente, m.reserva); m.pente += n; m.reserva -= n; E.emit('recarga-conf', { a, arma: a.arma, id: a.idRec }); }
      if (!a.conf && c.atirou && m.pente > 0) { cancelaRecarga(a); a.filaTiro = a.pronto + .05; } else if (passou(a.t1)) { a.estado = 'pronta'; a.pronto = a.t1; E.emit('recarga-fim', { a, arma: a.arma, id: a.idRec, seca: a.seca }); }
    }
  }
  const quer = (w.auto && c.atira) || vale(a.filaTiro); if (!c.atira) a.clicou = false;
  if (quer && a.estado === 'pronta' && passou(a.prox) && passou(a.pronto)) {
    a.filaTiro = -1; paraInspecao(a);
    if (w.tipo === 'faca') { a.prox = J.t + per; a.acao++; atira(a); }
    else if (w.tipo === 'granada') { a.prox = J.t + .7; a.acao++; atira(a); }
    else if (m.pente > 0) {
      m.pente--; a.prox = J.t - a.prox < dt - 1e-6 ? a.prox + per : J.t + per; a.acao++; atira(a); a.tTiro = J.t; a.rajada++; a.calor = Math.min(1, a.calor + (w.aquece || 0)); recua(a, w);
      if (w.ciclo && m.pente > 0) trabalha(a, w, m); if (m.pente === 0) E.emit('vazio', { a, arma: a.arma });
    } else { a.prox = J.t + .25; if (!recarrega(a) && !a.clicou) { a.clicou = true; E.emit('seco', { a }); } }
  }
  if (vale(a.filaRec) && a.estado === 'pronta') { if (m.pente >= w.pente || !m.reserva) a.filaRec = -1; else recarrega(a); }
  if (c.inspeciona) inspeciona(a);
  if (a.estado === 'pronta' && w.pente > 1 && m.pente === 0 && m.reserva > 0 && passou(a.tTiro + .3)) recarrega(a);
  /* a mira so comeca a voltar depois de um intervalo maior que a cadencia: no meio da rajada o padrao e sempre o mesmo */
  if (J.t - a.tTiro > Math.min(.13, per * 1.2) + 1e-6) { const v = w.volta || 7; a.recP = Math.abs(a.recP) < 1e-5 ? 0 : suave(a.recP, 0, v, dt); a.recY = Math.abs(a.recY) < 1e-5 ? 0 : suave(a.recY, 0, v, dt); a.calor = Math.max(0, a.calor - dt * 5); if (!a.calor) a.rajada = 0; }
}
/* ===== recuo (muda a mira de verdade) e espalhamento (desvio de cada bala) ===== */
const G = Math.PI / 180, firme = (a, w) => w.apoiado && a.ag > .9 && a.solto < .05 ? w.apoiado : 1;
function recua(a, w) {
  const n = a.rajada, L = w.padrao.length, f = (1 - .22 * a.ag) * (1 - .14 * a.ads) * firme(a, w) * G, sobe = n === 1 ? .7 : n > 9 ? .25 : 1;
  a.recP += w.rec[0] * f * sobe; a.recY += (w.padrao[(n - 1) % L] + (sorteio(a) - .5) * (L > 1 ? .3 : .7)) * w.rec[1] * f;
}
/* espalhamento atual em graus (tambem usado pela mira do HUD). Mirando parado com a arma fria = 0: o primeiro tiro vai no centro */
export function espalha(a) {
  const w = ARMAS[a.arma]; if (!w.esp) return 0; const q = a.ads, base = w.chumbos > 1 ? w.esp + (w.espMira - w.esp) * q : w.esp * (1 - q) + w.espMira * q * a.calor;
  return (base + w.espRaj * a.calor * (1 - .6 * q) + w.espMov * a.solto * (1 - .72 * q) + 4.5 * a.aereo) * (1 - .24 * a.ag) * firme(a, w);
}
/* ===== colete: tira parte do dano do tronco (e da cabeca com capacete) e se gasta. danoFinal so calcula; protege tambem gasta (chamado por Partida.fere) ===== */
const FP = { dano: 0, gasto: 0 };
export function danoFinal(b, dano, arma, parte) {
  FP.dano = dano; FP.gasto = 0; const passa = ARMAS[arma]?.colete; if (!passa || !(b.colete > 0) || !(parte === 'tronco' || (parte === 'cabeca' && b.capacete))) return FP;
  const quer = dano * .5, f = Math.min(1, b.colete / quer); FP.dano = dano * (1 - (1 - passa) * f); FP.gasto = Math.min(b.colete, quer); return FP;
}
export function protege(b, dano, arma, parte) { const r = danoFinal(b, dano, arma, parte); if (r.gasto) { b.colete = Math.max(0, Math.round((b.colete - r.gasto) * 10) / 10); if (!b.colete) b.capacete = false; } return r.dano; }
/* ===== corpo para acerto: capsulas a partir do estado (igual em todos os celulares) =====
   Correndo para a frente o tronco inclina (pela velocidade, nao pela animacao). As pernas descem 10 cm abaixo dos pes para cobrir o pe em rampa; no chao plano isso fica dentro do piso. */
const poe = (l, i, parte, r) => l[i] || (l[i] = { parte, a: V(), b: V(), r });
export function partes(a, l = []) {
  const g = a.ag, s = Math.sin(a.yaw), k = Math.cos(a.yaw), X = a.pos.x, Y = a.pos.y, Z = a.pos.z, inc = lim((-(a.vel.x * s + a.vel.z * k) - 3.3) / 1.6, 0, 1) * (1 - g), f = (v, x, y, z) => v.set(X + x * k + z * s, Y + y, Z + z * k - x * s); l.length = Math.min(l.length, 4); let c;
  const cz = -.05 - .09 * g - .13 * inc, cy = 1.64 - .5 * g - .03 * inc;
  c = poe(l, 0, 'cabeca', .115); f(c.a, 0, cy, cz); f(c.b, 0, cy + .08, cz);
  c = poe(l, 1, 'tronco', .205); f(c.a, 0, 1 - .48 * g, 0); f(c.b, 0, 1.42 - .47 * g - .02 * inc, -.08 * g - .09 * inc);
  c = poe(l, 2, 'perna', .1); f(c.a, .11, .92 - .42 * g, 0); f(c.b, .13, 0, .12 * g);
  c = poe(l, 3, 'perna', .1); f(c.a, -.11, .92 - .42 * g, 0); f(c.b, -.13, 0, -.22 * g); return l;
}
/* as mesmas partes, guardadas no ator ate ele se mexer (tiros no mesmo passo nao refazem a conta) */
export function capsulas(a) {
  const q = a.cap || (a.cap = { l: [], x: NaN }), p = a.pos, v = a.vel; if (q.x !== p.x || q.y !== p.y || q.z !== p.z || q.w !== a.yaw || q.g !== a.ag || q.vx !== v.x || q.vz !== v.z) { q.x = p.x; q.y = p.y; q.z = p.z; q.w = a.yaw; q.g = a.ag; q.vx = v.x; q.vz = v.z; partes(a, q.l); } return q.l;
}
/* raio (o, d normalizado) contra capsula: distancia exata ate a superficie, 0 se ja esta dentro, -1 se erra. mais = engorda a capsula (faca) */
export function raioCapsula(o, d, c, mais = 0) {
  const p = c.a, q = c.b, r = c.r + mais, bx = q.x - p.x, by = q.y - p.y, bz = q.z - p.z, ox = o.x - p.x, oy = o.y - p.y, oz = o.z - p.z;
  const bb = bx * bx + by * by + bz * bz, bd = bx * d.x + by * d.y + bz * d.z, bo = bx * ox + by * oy + bz * oz, od = ox * d.x + oy * d.y + oz * d.z, oo = ox * ox + oy * oy + oz * oz, k = lim(bo / bb, 0, 1);
  if (oo - 2 * k * bo + k * k * bb <= r * r) return 0;
  const A = bb - bd * bd; let lado = bd > 0 ? 0 : 1; // de comprido: bate na ponta que esta de frente
  if (A > 1e-9 * bb) { const B = bb * od - bo * bd, D = B * B - A * (bb * oo - bo * bo - r * r * bb); if (D < 0) return -1; const t = (-B - Math.sqrt(D)) / A, y = bo + t * bd; if (y > 0 && y < bb) return t >= 0 ? t : -1; lado = y <= 0 ? 0 : 1; }
  const ed = lado ? od - bd : od, ee = lado ? oo - 2 * bo + bb : oo, D = ed * ed - ee + r * r; if (D < 0) return -1; const t = -ed - Math.sqrt(D); return t >= 0 ? t : -1;
}
