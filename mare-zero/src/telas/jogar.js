/* Escolher modo, nivel e tamanho; e o treino. As duas telas usam o mesmo desenho: lista a esquerda, opcoes e Comecar a direita. Dono: mz-menus. */
import { J, salvaOp } from '../base.js';
import { ARMAS, MODOS, PRIMARIAS, SECUNDARIAS } from '../config.js';
import { Treino } from '../treino.js';
import { el } from '../util.js';
import { Nav, registra, rolavel } from './nav.js';
import { bt, seg, linha, item, moldura, col, btArma, NIVEIS } from './pecas.js';
import { cfg, guardaCfg, LISTA, TAM, comeca, arma1, equipa, Volta } from './fluxo.js';
const muda = (o, k) => v => { o[k] = v; guardaCfg(); }, duo = (tit, itens, ops, vai) => { const { s, c } = moldura(tit, { cls: 'duo' }), l = rolavel(el('div', 'lst')), op = rolavel(el('div', 'ops')); l.append(...itens); op.append(...ops); c.append(l, col('lado', op, bt('Começar', vai, 'pri gd', { cheia: true }))); return { el: s }; };
registra('jogar', () => {
  const m = cfg.modo, op = [linha(m === 'duelo' ? 'Nível do adversário' : 'Nível dos bots', seg(NIVEIS, cfg.nivel, muda(cfg, 'nivel'), 'Nível'))];
  if (m === 'equipes') op.push(linha('Tamanho dos times', seg(TAM.map(n => [n, n / 2 + ' x ' + n / 2]), cfg.total, muda(cfg, 'total'), 'Tamanho dos times'))); if (m === 'todos') op.push(linha('Jogadores', seg(TAM.map(n => [n, String(n)]), cfg.total, muda(cfg, 'total'), 'Jogadores')));
  op.push(m === 'intervencao' ? el('p', 'nota', 'Vence quem ganhar ' + MODOS.intervencao.meta + ' rodadas. Você começa com a pistola e compra o resto.') : linha('Arma principal', btArma(arma1(), k => { equipa(k); salvaOp(); }, PRIMARIAS)));
  return duo('Jogar', LISTA.map(x => item({ t: x.nome, sub: x.texto, on: m === x.id, f: () => { cfg.modo = x.id; guardaCfg(); Nav.refaz(); } })), op, () => comeca());
});
/* arg.dentro = aberta na pausa do treino: troca de exercicio sem sair */
registra('treino', (arg, est) => {
  const o = cfg.treino, dentro = !!arg?.dentro; if (dentro && !est.lido) { est.lido = true; if (Treino.lista.some(x => x.id === Treino.ex)) o.ex = Treino.ex; o.nivel = Treino.nivel; if (ARMAS[J.eu?.arma]?.pente > 1) o.arma = J.eu.arma; }
  const it = Treino.lista.map(x => { const m = Treino.marca(x.id, o.nivel); return item({ t: x.nome, sub: x.texto, dir: m === null ? '' : x.unidade === 'ms' ? Math.round(m) + ' ms' : String(m), on: o.ex === x.id, f: () => { o.ex = x.id; guardaCfg(); Nav.refaz(); } }); }), melhor = Treino.marca(o.ex, o.nivel);
  const op = [linha('Nível', seg(NIVEIS, o.nivel, v => { o.nivel = v; guardaCfg(); Nav.refaz(); }, 'Nível')), linha('Arma', btArma(o.arma || arma1(), k => { o.arma = k; guardaCfg(); }, [...PRIMARIAS, ...SECUNDARIAS]))]; if (o.ex === 'duelo') op.push(linha('Lugar do duelo', seg([['estande', 'Estande'], ['mapa', 'Mapa inteiro']], o.lugar, muda(o, 'lugar'), 'Lugar do duelo')));
  op.push(el('p', 'nota', melhor === null ? 'Ainda sem marca neste exercício.' : 'Sua melhor marca: ' + Treino.frase(o.ex, melhor) + '.'));
  return duo(dentro ? 'Trocar exercício' : 'Treino', it, op, () => { if (!dentro) Volta.pilha = Nav.pilha.slice(); Treino.exercicio(o.ex, { nivel: o.nivel, lugar: o.lugar, arma: o.arma || arma1() }); if (Nav.aberto) Nav.fecha(); });
});
