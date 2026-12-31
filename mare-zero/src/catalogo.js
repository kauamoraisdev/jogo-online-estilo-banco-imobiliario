/* Colecoes (Producao/Catalogo.json). Visual apenas: nenhum item guarda dano, mira ou velocidade.
   estado de cada item: 'conceito' | 'provisorio' | 'integrado' | 'aprovado'. So 'integrado' e 'aprovado' podem ser equipados. */
import dados from '../Producao/Catalogo.json';
import { ARMAS } from './config.js';
const porNome = Object.fromEntries(Object.entries(ARMAS).map(([k, w]) => [w.nome, k])); porNome.Faca = 'faca';
export const ESTADO = { 'MZ01-F': 'provisorio', 'MZ01-A1': 'provisorio', 'MZ01-A3': 'provisorio', 'MZ02-F': 'provisorio' }; // mz-arte atualiza
export const COLECOES = dados.colecoes, ITENS = COLECOES.flatMap(c => c.itens.map(i => ({ ...i, arma: porNome[i.base], colecao: c.id, nomeColecao: c.nome, paletas: c.paletas, estado: ESTADO[i.id] || 'conceito' })));
export const item = id => ITENS.find(i => i.id === id), daArma = k => ITENS.filter(i => i.arma === k), podeUsar = i => !!i && (i.estado === 'integrado' || i.estado === 'aprovado');
