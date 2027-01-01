/* O que cada acontecimento do jogo toca. Dono: mz-som. So ouve eventos: nao muda nada da partida.
   Regra de justica: som de outra pessoa so toca dentro do alcance em que os bots escutariam o mesmo som (ouve() em bots.js) e parede encurta igual. Nada aqui conta algo que as regras escondem.
   Recarga, ferrolho e granada sao marcados no relogio do jogo com as mesmas marcas da animacao (fases/conf/ciclo), entao a batida do som cai no contato que se ve. */
import { E, J, V, lim, mix, rnd } from './base.js';
import { ARMAS } from './config.js';
import { munDe, olhoVis } from './atores.js';
import { Mundo, SOM_PISO } from './mundo.js';
import { Partida } from './partida.js';
import { Som, pede } from './som.js';
import { lugarDe } from './ambiente.js';
const meu = a => a === J.eu, CLASSE = { pistola: 'pist', smg: 'pist', fuzil: 'fuz', escopeta: 'pes', precisao: 'pes', apoio: 'pes' }, TECLA = .34;
/* material do mapa -> gravacao que existe */
const PISO = { concreto: 'concreto', tijolo: 'concreto', metal: 'metal', madeira: 'madeira', terra: 'terra', areia: 'terra', agua: 'agua', vidro: 'vidro', tecido: 'madeira' }, BATE = { ...PISO, tecido: 'tecido' }, ESTOJO = { ...PISO, vidro: 'concreto' }, QUICA = { ...PISO, vidro: 'concreto', tecido: 'terra' };
const p1 = V(), p2 = V(), p3 = V();
/* toca em alguem: eu = na cabeca (pan leve para a direita, onde a arma esta); outro = no lugar dele, com o alcance da regra e 4,6 dB mais forte: o que conta para mim e o que o outro faz */
const em = (a, n, o = {}, alc, alt = 1.15) => Som.toca(n, meu(a) ? { pan: .12, ...o } : { seg: a, alt, dist: alc, perto: 1.8, ...o, vol: (o.vol ?? 1) * 1.7 });
const marca = (a, t, n, o = {}, alc, alt = 1.15) => Som.em(t, n, meu(a) ? { pan: .12, ...o } : { seg: a, alt, dist: alc, perto: 1.8, prio: 8, ...o, vol: (o.vol ?? 1) * 1.7 });
/* ===== tiro ===== */
const corpos = new Map(), caudas = new Map(); let tImp = 0, nImp = 0, tEst = 0;
/* camadas: corpo (perto) + mecanica + cauda do lugar; de longe troca o corpo pela gravacao de longe. Uma cauda por pessoa: a nova apaga a velha, entao a rajada nao empilha */
E.on('tiro', d => {
  const { a, arma: k } = d, w = ARMAS[k], c = CLASSE[w.classe] || 'fuz'; if (!w.pente) return; let l = corpos.get(a.id); if (!l) corpos.set(a.id, l = []); while (l.length > 1) l.shift().para(.025);
  const onde = lugarDe(a.vis), cauda = `cauda-${c}-${onde}`; caudas.get(a.id)?.para(.16); caudas.delete(a.id);
  if (meu(a)) {
    /* ultimas balas: menos massa no pente, o ferrolho aparece mais e o corpo fica mais seco */
    const n = munDe(a, k).pente, s = w.pente > 6 ? lim((5 - n) / 5, 0, 1) : 0; l.push(Som.toca(k + '-corpo', { prio: 10, vol: 1 - .14 * s, tom: 1 + .025 * s, eco: w.sup ? .12 : .05 }));
    if (!w.ciclo) Som.toca(k + '-mec', { prio: 6, vol: (w.sup ? 1 : .8) * (1 + 1.5 * s), pan: .12, t: .004 }); if (!w.sup) { caudas.set(a.id, Som.toca(cauda, { prio: 5, vol: 1 - .35 * s, eco: .16 })); Som.abaixa(.45, .7); } estojo(a, k, w.ciclo ? w.ciclo.ejeta : .03);
  } else {
    olhoVis(a, p1); const o = Som.orelha, r = p1.distanceTo(o), alc = w.sup ? 15 : 70, x = lim((r - 12) / 26, 0, 1), dist = alc, pr = r < 25 ? 8 : 6;
    if (x < .95) l.push(Som.toca(k + '-corpo', { seg: a, alt: 1.35, dist, perto: w.sup ? 3 : 5, vol: Math.sqrt(1 - x) * (w.sup ? 2 : 1), prio: pr, viaja: true })); if (x > .05) Som.toca(k + '-longe', { seg: a, alt: 1.35, dist, perto: w.sup ? 3 : 10, vol: Math.sqrt(x) * (w.sup ? 2 : 1), prio: pr, viaja: true });
    if (!w.sup && r < 45) caudas.set(a.id, Som.toca(cauda, { seg: a, alt: 1.35, dist, perto: 6, vol: .8, prio: 3, viaja: true, chave: 'a' + a.id })); if (w.sup && r < 12) Som.toca(k + '-mec', { seg: a, alt: 1.3, dist: 12, perto: 2, vol: 2, prio: 5 }); if (r < 7) estojo(a, k, w.ciclo ? w.ciclo.ejeta : .03); passa(d, w, o, r);
  }
  bate(d, w);
});
/* bala passando perto da cabeca: estalo do ar (supersonica) ou so o zunido (silenciada). So se ja ouviria o tiro */
function passa(d, w, o, r) {
  if (r < 5 || !J.eu?.vivo) return; let m = 3.5, tm = 0; for (let i = 0; i < Math.min(3, d.dirs.length); i++) { const u = d.dirs[i], t = p2.subVectors(o, d.de).dot(u); if (t < 2) continue; let fim = 180; for (const h of d.hits) if (h.dir === u && !h.saida && !h.alvo) { fim = h.dist; break; } const q = Math.min(t, fim), e = p2.copy(d.de).addScaledVector(u, q).distanceTo(o); if (q >= t - 1.5 && e < m) { m = e; tm = q; p3.copy(p2); } }
  if (m >= 3.5) return; const v = 1 - m / 3.5; if (!w.sup) Som.toca('bala-perto', { p: p3, vol: .35 + .65 * v, t: tm / 820, livre: true }); if (w.sup || m < 1.4) Som.toca('zuni', { p: p3, vol: (w.sup ? .8 : .5) * v, t: tm / (w.sup ? 320 : 820), contato: true, livre: true });
}
/* impacto: os 2 mais perto de mim por tiro, no maximo 14 por decimo de segundo na partida toda */
function bate(d, w) {
  const o = Som.orelha; if (!o) return; if (J.t - tImp > .1) { tImp = J.t; nImp = 0; } let a = null, b = null, da = 28, db = 28; for (const h of d.hits) { if (h.saida || !h.mat || h.alvo) continue; const q = h.p.distanceTo(o); if (q < da) { b = a; db = da; a = h; da = q; } else if (q < db) { b = h; db = q; } }
  for (const h of [a, b]) { if (!h || nImp >= 14) continue; nImp++; Som.toca('impacto-' + (BATE[h.mat] || 'concreto'), { p: h.p, chave: '', vol: w.chumbos > 1 ? .7 : 1, t: h.dist / 820 + h.p.distanceTo(o) / 343, livre: h.p.distanceTo(o) < 9, eco: .22 }); }
}
function estojo(a, k, t) { if (J.t - tEst < .06) return; tEst = J.t; const m = ESTOJO[Mundo.piso(a.pos)] || 'concreto', y = a.yaw, f = rnd(.35, .7); p1.set(a.vis.x + Math.cos(y) * f - Math.sin(y) * .25, a.vis.y + .05, a.vis.z - Math.sin(y) * f - Math.cos(y) * .25); Som.em(J.t + t + rnd(.42, .56), k === 'duna' ? 'estojo-plastico' : 'estojo-' + m, { p: p1.clone(), livre: true, tom: k === 'arco' || k === 'vigia' || k === 'mastro' ? .82 : k === 'lume12' ? .92 : ARMAS[k].classe === 'pistola' ? 1.1 : 1, varia: .06 }); }
E.on('seco', d => em(d.a, 'seco', { prio: 7 }, 5));
/* ===== recarga ===== */
E.on('recarga', d => {
  const a = d.a, k = d.arma, w = ARMAS[k], g = 'rec' + a.id, T = J.t, f = w.fases, c = w.conf, m = (t, n, v = 1, o) => marca(a, T + t, n, { grupo: g, vol: v, ...o }, 9); Som.cala(g);
  if (w.umPorUm) { m(.06, 'manuseia', .9); if (!meu(a) && d.id === undefined) for (let i = 0, t = w.entra; t < d.dur + .01 && i < 7; i++, t += w.cartucho) m(t + w.conf, 'duna-cartucho'); return; }
  const D = d.dur - c, apoio = w.tipo === 'apoio', pist = w.classe === 'pistola'; m(.02, 'mira', 1.2);
  if (apoio) { m(f.inclina + .04, k + '-tampa', .8, { qual: 0 }); m(f.inclina + .42, k + '-sai'); m(f.troca + .12, k + '-fita', .9, { qual: 0 }); } else m(f.inclina + (pist ? 0 : .06), k + '-sai');
  m(f.tira, k + '-fora'); m(f.troca, k + '-boca'); m(c, k + '-entra'); if (apoio) { m(c + .1, k + '-fita', .7, { qual: 1 }); m(c + .24, k + '-tampa', 1, { qual: 1 }); }
  if (!d.seca) { m(c + D * .45, 'manuseia', .8); return; }
  if (w.ferrolho) { m(c + .26, k + '-levanta'); m(c + D * .5, k + '-atras'); m(c + D * .5 + .035, k + '-frente'); m(c + D * .5 + .11, k + '-abaixa'); } else { m(c + D * .34, k + '-puxa'); m(c + D * .5 + .035, k + '-bate'); }
});
E.on('cartucho', d => marca(d.a, J.t + d.conf, 'duna-cartucho', { grupo: 'rec' + d.a.id }, 9));
E.on('recarga-fim', d => { if (d.corta) Som.cala('rec' + d.a.id); });
E.on('ferrolho', d => {
  const a = d.a, g = 'fer' + a.id, T = J.t, m = (t, n) => marca(a, T + t, n, { grupo: g }, 8); if (d.bomba) { m(d.abre, 'duna-tras'); m(d.fecha, 'duna-frente'); } else { m(d.ini + .02, 'arco-levanta'); m(d.abre + .08, 'arco-atras'); m(d.fecha - .04, 'arco-frente'); m(d.fecha + .02, 'arco-abaixa'); }
});
E.on('ferrolho-fim', d => { if (d.corta) Som.cala('fer' + d.a.id); });
E.on('troca', d => { const a = d.a; for (const g of ['rec', 'fer', 'insp']) Som.cala(g + a.id); pede(d.arma); if (d.ja) return; const n = d.arma === 'faca' ? 'faca-saca' : 'saca'; em(a, n, { prio: 6, tom: d.arma === 'faca' ? 1 : ARMAS[d.arma].classe === 'pistola' ? 1.12 : ARMAS[d.arma].classe === 'apoio' ? .84 : 1 }, 5); });
E.on('inspeciona', d => { if (!meu(d.a)) return; const f = d.arma === 'faca', g = 'insp' + d.a.id, T = J.t; if (f) { marca(d.a, T + .3, 'faca-ar', { grupo: g, vol: .35, tom: 1.2 }); marca(d.a, T + 1.25, 'faca-ar', { grupo: g, vol: .25, tom: 1.3 }); } else { marca(d.a, T + .06, 'manuseia', { grupo: g }); marca(d.a, T + .5, 'manuseia', { grupo: g, vol: .7 }); marca(d.a, T + 1.25, 'manuseia', { grupo: g, vol: .9 }); } });
E.on('inspeciona-fim', d => { if (d.corta) Som.cala('insp' + d.a.id); });
E.on('facada', d => { em(d.a, 'faca-ar', { prio: 6 }, 7); if (d.alvo) Som.em(J.t + .06, 'faca-carne', meu(d.a) ? { prio: 8 } : { seg: d.alvo, alt: 1.2, dist: 7, prio: 8 }); else if (d.hit) Som.em(J.t + .06, 'faca-parede', { p: d.hit.p.clone(), dist: 9, livre: meu(d.a), tom: d.hit.mat === 'madeira' ? .7 : 1, fraco: d.hit.mat === 'madeira' || d.hit.mat === 'terra' ? 2600 : 0 }); });
/* ===== granadas ===== */
E.on('granada-pino', d => { const g = 'gran' + d.a.id, T = J.t; marca(d.a, T + .01, 'gran-pega', { grupo: g }, 5); marca(d.a, T + d.pino, 'gran-pino', { grupo: g }, 8); if (d.pavio) marca(d.a, T + d.pino + .07, 'gran-alavanca', { grupo: g }, 8); });
E.on('granada-solta', d => { const T = J.t; marca(d.a, T + d.dur, 'gran-joga', {}, 7); if (d.tipo !== 'frag') marca(d.a, T + d.dur + .05, 'gran-alavanca', { vol: .8 }, 8); });
E.on('granada-fim', d => { if (d.corta) Som.cala('gran' + d.a.id); });
E.on('quica', d => { if (d.forca > .08) Som.toca('quica-' + (QUICA[d.mat] || 'concreto'), { p: d.g.p, chave: '', dist: 9 * (.6 + .4 * d.forca), vol: .25 + .75 * d.forca, tom: d.g.tipo === 'frag' ? 1 : 1.12, prio: 7 }); });
E.on('explosao', d => {
  const o = Som.orelha, p = p1.copy(d.p); p.y += .4; const r = p.distanceTo(o), x = lim((r - 14) / 24, 0, 1); if (x < 1) Som.toca('explosao', { p, chave: 'ex', perto: 5, vol: Math.sqrt(1 - x), prio: 10, viaja: true }); if (x > 0 || r > 8) Som.toca('explosao-longe', { p, chave: 'ex', vol: Math.max(.35, Math.sqrt(x)), prio: 8, viaja: true });
  if (r < 26) Som.toca('detritos', { p, chave: 'ex', t: .15 }); if (J.eu?.vivo && r < 9) { const f = 1 - r / 9; Som.surdez(.3 + .5 * f, .8 + 1.8 * f); if (!J.op.reduz && r < 5) Som.toca('zumbido', { vol: .55 * f, ataque: .1 }); }
});
E.on('estouro', d => { const p = p1.copy(d.p); p.y += .3; Som.toca('clarao', { p, chave: 'ex', prio: 9, viaja: true }); });
E.on('clarao', d => { if (!meu(d.a)) return; const f = lim(d.forca, 0, 1); Som.surdez(J.op.reduz ? .55 * f : .35 + .6 * f, Math.max(.8, d.dur * (J.op.reduz ? .6 : 1))); if (!J.op.reduz) Som.toca('zumbido', { vol: .4 + .6 * f, ataque: .06 }); });
const chia = new Map(); E.on('fumaca', d => { const p = d.f.p.clone(); p.y += .3; Som.toca('fumaca-abre', { p, chave: 'fu' + d.f.id }); chia.set(d.f, { v: null, p }); }); E.on('fumaca-fim', d => { chia.get(d.f)?.v?.para(.8); chia.delete(d.f); });
/* ===== corpo ===== */
E.on('passo', d => {
  const a = d.a, f = d.forca, n = 'passo-' + (PISO[d.mat] || 'concreto'), v = f >= .9 ? 1 : f >= .5 ? .7 : f >= .3 ? .42 : f >= .2 ? .27 : .17, fraco = f >= .5 ? 0 : f >= .3 ? 4200 : 2400, tec = d.mat === 'tecido' ? .5 : 1;
  if (meu(a)) { Som.toca(n, { vol: v * .22 * tec, fraco, pan: a.pe ? .1 : -.1, prio: 5, eco: .12 }); if (f >= .3) Som.toca('roupa', { vol: f, prio: 1 }); if (f >= .5 && a.pe) Som.toca('equip', { vol: f * .9, prio: 1, t: .03, pan: .15 }); return; }
  const alc = (f >= .9 ? 15 : f >= .5 ? 9.5 : f >= .3 ? 5.5 : f >= .2 ? 3 : 2.2) * (SOM_PISO[d.mat] || 1), ini = J.eu && a.time >= 0 && a.time === J.eu.time ? .5 : 1; // colega mais baixo: o ouvido fica para o inimigo
  const r = p1.copy(a.vis).distanceTo(Som.orelha || p1); Som.toca(n, { seg: a, alt: .08, dist: alc, perto: Math.max(.9, alc * .3), vol: (ini === 1 ? Math.sqrt(v) * .9 + v * .1 : v * ini) * tec, fraco, prio: ini === 1 ? (r < 12 ? 9 : 7) : 4 }); if (f >= .5 && r < 5) Som.toca('equip', { seg: a, alt: 1, dist: 5, vol: ini * f, prio: 2, t: .03 });
});
E.on('pulo', d => em(d.a, 'pulo', { vol: meu(d.a) ? .7 : 1 }, 4, .3));
E.on('pouso', d => { const a = d.a, f = d.forca, n = 'passo-' + (PISO[d.mat] || 'concreto'), o = { vol: (.3 + .7 * f) * (meu(a) ? .6 : .45) }; em(a, 'pouso', o, 5 + 8 * f, .1); em(a, n, { ...o, tom: .88 }, 5 + 8 * f, .1); });
let tGeme = -9, tDano = -9;
E.on('dano', d => {
  const a = d.a, col = (a.colete > 0 && (d.parte === 'tronco' || d.parte === 'costas')) || (a.capacete && d.parte === 'cabeca'); if (d.arma === 'faca' && !meu(a)) return; // a faca ja tocou o contato
  if (meu(a)) { if (J.t - tDano > .05) { tDano = J.t; Som.toca('dano', { vol: lim(.55 + d.dano / 70, .55, 1), prio: 10 }); if (col) Som.toca('colete', { vol: .8, prio: 9 }); } if (d.dano >= 14 && a.vida > 0 && J.t - tGeme > 1.3) { tGeme = J.t; Som.toca('gemido', { t: .07, prio: 7 }); } return; }
  Som.toca(col ? 'colete' : 'atingido', { seg: a, alt: d.parte === 'cabeca' ? 1.6 : d.parte === 'perna' ? .5 : 1.2, dist: 16, vol: .8 });
});
E.on('morte', d => {
  const a = d.a, eu = meu(a), g = 'cai' + a.id; for (const x of ['rec', 'fer', 'insp', 'gran']) Som.para(x + a.id); caudas.delete(a.id); if (d.parte !== 'cabeca' && Math.random() < .75) em(a, 'morte', { t: .03, vol: eu ? .8 : .9 }, 18, 1.4); const t = d.dir && d.arma === 'arco' ? .5 : .58;
  marca(a, J.t + t, 'queda-corpo', { grupo: g, vol: eu ? .8 : 1 }, 18, .15); marca(a, J.t + t + .12, 'arma-cai', { grupo: g, vol: .7 }, 16, .1); if (d.por && meu(d.por) && !eu) { Som.toca('abate', { t: .05 }); if (d.parte === 'cabeca') Som.toca('cabeca', { t: .05 }); }
});
let tAc = -9; E.on('acertei', d => { if (J.t - tAc < .03) return; tAc = J.t; if (d.parte === 'cabeca') { if (!d.matou || d.treino) Som.toca('cabeca'); } else Som.toca('acerto'); if (d.matou && d.treino) Som.toca('abate', { t: .04 }); });
E.on('renasce', d => { Som.para('cai' + d.a.id, .1); for (const g of ['rec', 'fer', 'insp', 'gran']) Som.cala(g + d.a.id); if (meu(d.a)) { Som.ouveBem(); em(d.a, 'saca', { vol: .8 }); } });
E.on('ator', d => { for (const k of d.a.kit) if (k && ARMAS[k]) pede(k); }); E.on('ator-sai', d => { corpos.delete(d.a.id); caudas.delete(d.a.id); for (const g of ['rec', 'fer', 'insp', 'gran', 'cai']) Som.para(g + d.a.id); });
/* ===== partida ===== */
const objP = (k, v) => { const o = Mundo.dados?.objetivos?.[k]; return o ? v.set(o.p[0], o.p[1] + 1.1, o.p[2]) : v.set(0, 1, 0); }; let tBip = -1;
E.on('partida', d => { if (d.fase === 'contagem' || d.fase === 'parada' || d.fase === 'compra') { Som.limpa(); chia.clear(); Som.ouveBem(); tBip = -1; } if (d.fase === 'jogando' && !Partida.int) Som.toca('rodada-comeca'); });
E.on('conta', n => { if (n > 0) Som.toca('conta', { tom: n === 1 ? 1.12 : 1 }); });
E.on('rodada', d => { if (d.fase === 'compra') Som.toca('rodada-compra'); else if (d.fase === 'acao') Som.toca('rodada-comeca'); else if (d.fase === 'intervalo') { Som.cala('obj'); tBip = -1; const o = Partida.int?.obj; if (o && (d.motivo === 'transmitida' || d.motivo === 'interrompida')) Som.toca(d.motivo === 'transmitida' ? 'tx-fim' : 'tx-corta', { p: objP(o.k, p1).clone(), chave: 'obj' }); if (J.eu) Som.toca(d.time === J.eu.time ? 'rodada-ganha' : 'rodada-perde', { t: d.motivo === 'transmitida' ? .9 : .45 }); } });
E.on('objetivo', d => { if (d.passo === 'comeca') { const p = objP(d.obj, V()); for (let t = d.t0 + .12, i = 0; t < d.t1 - .1 && i < 30; t += TECLA * (.8 + .4 * Math.sin(i * 2.4) ** 2), i++) if (t > J.t - .05) Som.em(t, 'tx-tecla', { p, chave: 'obj', grupo: 'obj', dist: 26 }); return; } Som.cala('obj'); if (d.passo === 'ativou') { Som.toca('tx-liga', { p: objP(d.obj, p1).clone(), chave: 'obj' }); Som.toca('radio', { t: .5 }); } });
/* bipe da transmissao: 1 por segundo no comeco e cada vez mais junto ate o fim. Sai do proprio aparelho */
function bipa() { const I = Partida.int, o = I?.fase === 'transmissao' && I.obj; if (!o) { tBip = -1; return; } const falta = o.t1 - J.t; if (falta <= 0) return; if (tBip < 0) tBip = Math.max(o.t0 + .9, J.t); while (tBip <= J.t + .1) { const f = o.t1 - tBip; if (f <= .05) { tBip = 1e9; break; } if (tBip > J.t - .1) Som.toca(f < 3 ? 'bipe-fim' : 'bipe', { p: objP(o.k, p1).clone(), chave: 'obj', t: Math.max(0, tBip - J.t) }); tBip += f > 20 ? 1 : f > 10 ? .7 : f > 5 ? .45 : f > 2 ? .28 : .16; } }
E.on('compra', d => { if (meu(d.a)) Som.toca(d.devolveu ? 'devolve' : 'compra'); });
/* compra recusada nao tem evento: olha a resposta de Partida.compra */
let tNeg = -9; const compra = Partida.compra; Partida.compra = function (...x) { const r = compra.apply(this, x), t = performance.now(); if (typeof r === 'string' && t - tNeg > 250) { tNeg = t; Som.toca('negado'); } return r; };
E.on('aviso-sala', () => Som.toca('ui-erro')); E.on('removido', () => Som.toca('ui-erro'));
/* ===== tela: o evento 'clique' nao diz qual botao foi; o ultimo toque diz ===== */
let bot = null, tAj = 0; addEventListener('pointerdown', e => { bot = e.target?.closest?.('button,[role=button],[role=tab],[role=switch],[role=radio]') || null; }, { capture: true, passive: true });
addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') bot = document.activeElement; }, { capture: true, passive: true });
E.on('clique', () => { const c = bot?.classList; Som.toca(!c ? 'ui-toque' : c.contains('vol') || c.contains('fe') || /^(voltar|fechar|cancelar|sair)/i.test(bot.getAttribute('aria-label') || bot.textContent || '') ? 'ui-volta' : c.contains('pri') || /^(jogar|começar|entrar|confirmar|salvar|pronto|criar)/i.test(bot.textContent || '') ? 'ui-confirma' : 'ui-toque'); });
E.on('opcoes', () => { const t = performance.now(); if (document.querySelector('.ap[role=slider], [role=slider].ap') && t - tAj > 70) { tAj = t; Som.toca('ui-ajuste'); } });
/* ===== a cada quadro ===== */
const est = { mira: false, ag: false, cor: 0 };
export const Acoes = { passo() {
  if (J.fase !== 'jogo' || Som.pausado) return; const a = J.eu; bipa();
  for (const [f, c] of chia) { const some = f.t1 - J.t; if (!c.v?.viva && some > 3) c.v = Som.toca('fumaca-laco', { p: c.p, chave: 'fu' + f.id, laco: true, ataque: 1.2, t: J.t - f.t0 < .5 ? .5 : 0 }); else if (c.v?.viva && some < 3) { c.v.para(2.5); c.v = null; c.p.y += 0; } }
  if (!a?.vivo) { est.mira = est.ag = false; return; } if (a.mirando !== est.mira) { est.mira = a.mirando; Som.toca('mira', { vol: a.mirando ? 1 : .7, pan: .1 }); } if (a.agachado !== est.ag) { est.ag = a.agachado; Som.toca(a.agachado ? 'agacha' : 'levanta'); }
  if (a.vida <= 30 && (Partida.fase === 'jogando' || Partida.fase === 'transmissao')) { if (J.t >= est.cor) { const f = 1 - a.vida / 30; est.cor = J.t + mix(1, .68, f); Som.toca('coracao', { vol: .5 + .5 * f }); } } else est.cor = 0;
} };
E.on('assiste', () => { est.mira = est.ag = false; });

