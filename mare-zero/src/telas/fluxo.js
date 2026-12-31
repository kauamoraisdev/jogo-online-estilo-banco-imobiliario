/* Liga os menus a partida: ultima escolha salva, comecar, jogar de novo, sair, numeros do jogador. Dono: mz-menus. */
import { E, J, pega, guarda } from '../base.js';
import { ARMAS, MODOS, PRIMARIAS, SECUNDARIAS } from '../config.js';
import { Partida } from '../partida.js';
import { Rede } from '../rede.js';
import { inimigo } from '../atores.js';
import { nomeNivel } from './pecas.js';
export const META_DUELO = 10, TAM = [4, 6, 8, 10];
/* texto = a linha que explica o modo. Os numeros saem de config.js */
export const LISTA = [
  { id: 'intervencao', nome: 'Intervenção', texto: '5 contra 5 em rodadas. Um time ativa a transmissão, o outro impede.' },
  { id: 'equipes', nome: 'Mata-mata em equipe', texto: `Quem cai volta logo. Vence o time que fizer ${MODOS.equipes.meta} primeiro.` },
  { id: 'todos', nome: 'Todos contra todos', texto: `Sem time. Vence quem fizer ${MODOS.todos.meta} primeiro.` },
  { id: 'duelo', nome: 'Duelo contra bot', texto: `Só você e um adversário da máquina, até ${META_DUELO}.` }];
const lido = pega('cfg', null), um = (v, l, p) => l.includes(v) ? v : p, nv = ['facil', 'medio', 'dificil'];
const limpo = (o, modos, p) => ({ modo: um(o?.modo, modos, p), nivel: um(o?.nivel, nv, 'medio'), total: um(o?.total, TAM, 8) }), tr = lido?.treino;
export const cfg = { ...limpo(lido, LISTA.map(m => m.id), 'intervencao'), sala: { ...limpo(lido?.sala, ['intervencao', 'equipes', 'todos'], 'equipes'), bots: lido?.sala?.bots !== false }, treino: { ex: um(tr?.ex, ['fixos', 'moveis', 'reacao', 'duelo'], 'fixos'), nivel: um(tr?.nivel, nv, 'medio'), lugar: um(tr?.lugar, ['estande', 'mapa'], 'estande'), arma: ARMAS[tr?.arma]?.pente ? tr.arma : null } };
export const guardaCfg = () => guarda('cfg', cfg), escolheu = !!lido;
export const resumoCfg = () => LISTA.find(m => m.id === cfg.modo).nome + ', nível ' + nomeNivel(cfg.nivel).toLowerCase();
export const arma1 = () => PRIMARIAS.includes(J.op.arma1) ? J.op.arma1 : 'serra4', arma2 = () => SECUNDARIAS.includes(J.op.arma2) ? J.op.arma2 : 'cais9', kit = () => [arma1(), arma2(), 'faca'];
/* troca a arma principal ou secundaria. No meio da partida vale quando voltar; na Intervencao quem manda e a compra */
export function equipa(k) { const v = SECUNDARIAS.includes(k) ? 1 : 0; J.op[v ? 'arma2' : 'arma1'] = k; if (J.eu && J.fase === 'jogo' && !Partida.int && Partida.modo !== 'treino' && !J.online) J.eu.kit[v] = k; if (J.online && !Partida.int) { Rede.kit(k); if (J.eu) J.eu.kit[v] = k; } }
const regra = c => c.modo === 'duelo' ? { modo: 'equipes', nivel: c.nivel, total: 2, meta: META_DUELO } : { modo: c.modo, nivel: c.nivel, total: c.modo === 'intervencao' ? 10 : c.total };
/* regra da sala. Sem bots, joga so quem esta nela */
export const regraSala = c => ({ modo: c.modo, nivel: c.nivel, total: !c.bots ? 0 : c.modo === 'intervencao' ? 10 : c.total });
const roda = o => { J.dono = true; J.online = false; Partida.comeca(o, [{ id: 'eu', nome: J.op.nome || 'Você', eu: true, kit: o.modo === 'intervencao' ? null : kit() }]); };
export const comeca = (c = cfg) => roda(regra(c)), deNovo = () => roda({ ...Partida.opcoes });
export const ehDuelo = () => Partida.modo === 'equipes' && Partida.meta === META_DUELO && Partida.total === 2, nomePartida = () => ehDuelo() ? 'Duelo contra bot' : MODOS[Partida.modo]?.nome || '';
/* de onde o treino foi aberto: ao sair, volta para la */
export const Volta = { pilha: null };
export const saiPartida = () => { if (J.online) Rede.sai(); Partida.encerra(); };
/* ===== numeros do jogador nesta partida ===== */
export const Num = { tiros: 0, acertos: 0, cabeca: 0, dano: 0, serie: 0 }, zeraNum = () => Object.assign(Num, { tiros: 0, acertos: 0, cabeca: 0, dano: 0, serie: 0 });
E.on('tiro', d => { const a = J.eu; if (d.a !== a || !a || !ARMAS[d.arma]?.pente || ARMAS[d.arma].tipo === 'granada') return; Num.tiros++; let c = 0; for (const h of d.hits) if (h.alvo && !h.placa && inimigo(a, h.alvo)) c |= h.parte === 'cabeca' ? 3 : 1; if (c) Num.acertos++; if (c & 2) Num.cabeca++; });
E.on('dano', d => { if (d.por && d.por === J.eu && d.a !== J.eu) Num.dano += d.dano; }); E.on('morte', d => { if (d.por && d.por === J.eu) Num.serie = Math.max(Num.serie, d.por.serie || 0); });
/* endereco com o codigo da sala: quem recarregar a pagina no meio volta para a mesma sala */
export function poeEndereco(c) { const u = new URL(location.href); if ((u.searchParams.get('sala') || null) === (c || null)) return; c ? u.searchParams.set('sala', c) : u.searchParams.delete('sala'); history.replaceState(history.state, '', u); }
