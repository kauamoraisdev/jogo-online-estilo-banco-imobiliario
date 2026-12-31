/* Fim de partida e Eco do Duelo. Dono: mz-menus. */
import { E, J } from '../base.js';
import { ARMAS, TIMES } from '../config.js';
import { MOTIVOS } from '../intervencao.js';
import { Partida } from '../partida.js';
import { Eco } from '../eco.js';
import { Rede } from '../rede.js';
import { tabela } from '../hud.js';
import { el } from '../util.js';
import { Nav, registra, rolavel, pergunta } from './nav.js';
import { bt, seg, item, col, moldura, virg } from './pecas.js';
import { Num, deNovo, nomePartida, saiPartida, poeEndereco } from './fluxo.js';
import { comecaSala } from './sala.js';
/* 'v' vitoria, 'd' derrota, 'e' empate. Todos contra todos: vale a posicao */
export function resultado() { const P = Partida, eu = J.eu; if (P.times()) return P.vence === -1 || P.vence === null || P.vence === undefined ? 'e' : P.vence === eu?.time ? 'v' : 'd'; return P.vence === eu?.id ? 'v' : 'd'; }
const posicao = () => [...J.atores.values()].sort((a, b) => b.kills - a.kills || a.mortes - b.mortes).indexOf(J.eu) + 1, saiFim = () => { if (J.online) poeEndereco(null); saiPartida(); };
export function sairFim() { J.online ? pergunta('Sair da sala?', 'Dá para voltar com o mesmo código.', [['Ficar', null], ['Sair', saiFim, 'mal']]) : saiFim(); }
registra('fim', () => {
  const P = Partida, r = resultado(), eu = J.eu, dois = P.times(), meu = eu?.time || 0, s = el('section', 'tl fim r-' + r), h = el('header', 'cab'), I = P.int, ult = I?.historico[I.historico.length - 1]; h.append(el('h2', '', r === 'e' ? (I ? 'Empate técnico' : 'Empate') : !dois ? posicao() + 'º lugar' : r === 'v' ? 'Vitória' : 'Derrota')); if (dois) h.append(el('b', 'plc', P.placar[meu] + ' a ' + P.placar[1 - meu])); h.append(el('p', '', nomePartida() + (ult ? '. Na última rodada: ' + MOTIVOS[ult.motivo].toLowerCase() : '')));
  const l = el('dl', 'res'); for (const [a, b] of [['Precisão', Num.tiros ? Math.round(Num.acertos / Num.tiros * 100) + '%' : '0%'], ['Tiros certos', Num.acertos + ' de ' + Num.tiros], ['Na cabeça', Num.cabeca], ['Dano causado', Math.round(Num.dano)], ['Maior sequência', Num.serie]]) l.append(col('', el('dt', '', a), el('dd', '', b)));
  const t = rolavel(el('div', 'tb')); t.append(tabela()); if (I?.historico.length) { const q = el('div', 'rod'); for (const x of I.historico) q.append(col('t' + x.time, el('b', '', x.n), el('span', '', TIMES[x.time].nome), el('small', '', MOTIVOS[x.motivo]))); t.append(q); }
  const p = el('footer', 'pe'), n = Eco.lista.length; if (n) p.append(bt('Rever duelos (' + n + ')', () => Nav.vai('eco'))); p.append(el('i', 'vao')); if (!J.online) p.append(bt('Sair', sairFim), bt('Jogar de novo', deNovo, 'pri', { cheia: true })); else if (Rede.papel === 'dono') p.append(bt('Voltar à sala', () => Rede.volta()), bt('Jogar de novo', comecaSala, 'pri', { cheia: true })); else p.append(el('p', 'nota', 'Esperando o dono da sala'), bt('Sair', sairFim)); s.append(h, col('cor', l, t), p); return { el: s };
});
/* ===== eco do duelo ===== lista a esquerda, replay da propria mira a direita */
registra('eco', (arg, est) => {
  const ls = Eco.lista, { s, c } = moldura('Eco do duelo', { cls: 'duo eco' }), l = rolavel(el('div', 'lst')); if (!ls.length) { c.append(el('p', 'nota', 'Nenhum duelo gravado ainda.')); return { el: s }; } let u = ls.find(x => x.id === est.id) || ls[0], para = null; est.vel ||= 1;
  for (const x of ls) l.append(item({ t: x.nome, sub: (ARMAS[x.arma]?.nome || '') + (x.dist ? ', a ' + Math.round(x.dist) + ' m' : ''), dir: x.venceu ? 'Venceu' : 'Perdeu', cls: 'ec ' + (x.venceu ? 'v' : 'd'), on: x === u, f: () => { est.id = x.id; Nav.refaz(); } }));
  const cv = el('canvas'), q = u.resumo, tx = [q.acertos + ' de ' + q.tiros + (q.tiros === 1 ? ' tiro certo' : ' tiros certos')]; if (q.reacao !== null && q.reacao !== undefined) tx.push('primeiro tiro em ' + virg(q.reacao.toFixed(2)) + ' s'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', u.dica || 'Replay da sua mira'); const toca = () => { para?.para(); para = Eco.toca(cv, u, { vel: est.vel, repete: true }); };
  const vl = seg([[1, 'Normal'], [.35, 'Devagar']], est.vel, v => { est.vel = v; toca(); }, 'Velocidade'), pe = col('pe', vl); if (Eco.podeRepetir(u)) pe.append(bt('Repetir a situação', () => { if (Eco.repete(u) && Nav.aberto) Nav.fecha(); }, 'pri', { cheia: true })); const tela = col('tv', cv); c.append(l, col('lado', tela, el('p', 'dica-e', u.dica || ''), el('p', 'nota', tx.join(', ')), pe)); return { el: s, pronto: toca, sai: () => { para?.para(); para = null; } };
});
