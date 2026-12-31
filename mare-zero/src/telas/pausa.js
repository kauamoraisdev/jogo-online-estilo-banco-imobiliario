/* Pausa: partida, treino e sala. Dono: mz-menus. */
import { J } from '../base.js';
import { ARMAS, PRIMARIAS, SECUNDARIAS } from '../config.js';
import { Partida } from '../partida.js';
import { Treino } from '../treino.js';
import { Eco } from '../eco.js';
import { Rede } from '../rede.js';
import { tabela } from '../hud.js';
import { el } from '../util.js';
import { Nav, registra, rolavel, pergunta } from './nav.js';
import { bt, col, escolheArma, nomeNivel } from './pecas.js';
import { nomePartida, saiPartida, cfg, guardaCfg, poeEndereco } from './fluxo.js';

/* pergunta antes de sair de uma partida. No treino nao ha o que perder: sai direto */
export function querSair() { const sai = () => { if (J.online) poeEndereco(null); saiPartida(); }; if (Partida.modo === 'treino') return sai(); J.online ? pergunta('Sair da partida e da sala?', Rede.papel === 'dono' ? 'O jogo continua para os outros, com outra pessoa no comando.' : 'Dá para voltar com o mesmo código.', [['Ficar', null], ['Sair', sai, 'mal']]) : pergunta('Sair da partida?', 'O placar desta partida se perde.', [['Ficar', null], ['Sair', sai, 'mal']]); }
registra('pausa', () => {
  const tr = Partida.modo === 'treino', s = el('section', 'tl pau'), e = el('div', 'esq'), g = el('div', 'g-p'), eco = tr && Treino.ex === 'eco', ex = Treino.lista.find(x => x.id === Treino.ex); const h = el('div', 'tit'); h.append(el('h2', '', 'Pausa'), el('p', '', tr ? (eco ? 'Repetindo a situação' : (ex?.nome || 'Treino') + ', nível ' + nomeNivel(Treino.nivel).toLowerCase()) : J.online ? nomePartida() + '. A partida continua.' : nomePartida() + ', nível ' + nomeNivel(Partida.nivel).toLowerCase()));
  if (tr) g.append(bt('Reiniciar', () => { Treino.reinicia(); Nav.fecha(); }), bt('Trocar exercício', () => Nav.vai('treino', { dentro: true })), bt('Trocar arma', () => escolheArma(J.eu?.arma, k => { cfg.treino.arma = ARMAS[k].pente ? k : cfg.treino.arma; guardaCfg(); Treino.arma(k); Nav.fecha(); }, [...PRIMARIAS, ...SECUNDARIAS, 'faca']))); if (tr && Eco.livre && Eco.lista.length) g.append(bt('Rever duelos', () => Nav.vai('eco'))); if (!tr && !Partida.int) g.append(bt('Arsenal', () => Nav.vai('arsenal')));
  g.append(bt('Ajustes', () => Nav.vai('ajustes')), bt(tr ? 'Sair do treino' : J.online ? 'Sair da sala' : 'Sair da partida', querSair)); e.append(h, bt('Continuar', () => Nav.fecha(), 'pri gd', { cheia: true }), rolavel(g)); const d = rolavel(el('div', 'dir')); if (tr) { const l = el('dl', 'res'); for (const [a, b] of Treino.resumo()) l.append(col('', el('dt', '', a), el('dd', '', b))); d.append(l); } else d.append(tabela()); s.append(e, d); return { el: s };
});
