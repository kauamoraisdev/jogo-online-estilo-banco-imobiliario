/* Ajustes: tudo muda na hora e fica salvo. Dono: mz-menus. */
import { E, J, salvaOp } from '../base.js';
import { el } from '../util.js';
import { NOMES } from '../render.js';
import { Giro } from '../giro.js';
import { Som } from '../som.js';
import { abreEditor } from '../hud.js';
import { Perfis } from '../hud-perfis.js';
import { Nav, registra, rolavel, pergunta, avisa } from './nav.js';
import { bt, seg, cela, regua, chave, item, col, moldura, toca, mudaNome, virg } from './pecas.js';
import { podeInstalar, textoInstalar, instala } from './inicio.js';
/* os mesmos padroes de base.js */
const PAD = { controles: { segura: { mira: false, agacha: false }, canhoto: false, vibra: true }, mira: { sens: 1, sensY: 1, sensMira: .75, sensLuneta: .75, acelera: true, inverte: false, ajuda: true, giro: 0, sensGiro: 1 }, graficos: { qualidade: 'auto', fpsMax: 0, fov: 74, brilho: 1 }, som: { som: 1, volAmb: .8, volInt: .7, musica: .5 }, acesso: { contraste: false, reduz: false, tremor: false }, jogo: { floreio: true } };
export const ABAS = [['controles', 'Controles'], ['mira', 'Mira e olhar'], ['graficos', 'Gráficos'], ['som', 'Som'], ['acesso', 'Acessibilidade'], ['jogo', 'Jogo']];
const temSom = () => Som.toca.length > 0; // enquanto o motor de som for so o esqueleto (toca() vazio) a aba Som nao aparece: seria um botao que nao faz nada. Quando toca(nome, ...) existir ela volta sozinha
const PERFIS = { auto: 'O jogo escolhe pelo seu celular.', economico: '30 FPS. Gasta menos bateria.', equilibrado: '60 FPS com imagem limpa.', alto: '60 FPS com sombra e luz melhores.', competitivo: 'Até 120 FPS, com menos efeitos.', maximo: 'A melhor imagem. Esquenta e gasta mais.' };
const poe = (k, v) => { J.op[k] = v; salvaOp(); }, n100 = x => String(Math.round(x * 100)), pc = x => Math.round(x * 100) + '%', rg = (t, k, a, b, p, txt = n100) => regua({ t, v: J.op[k], a, b, p, txt, f: v => poe(k, v) }), ch = (t, k, sub) => chave({ t, sub, v: J.op[k], f: v => poe(k, v) });
export const poeCanhoto = v => { const p = Perfis.atual; if (p.canhoto === v) return; p.canhoto = v; p.rev++; p.alt = Date.now(); Perfis.guarda(); Perfis.liga(); };
const SN = [[false, 'Tocar'], [true, 'Segurar']], seguraDe = k => seg(SN, !!J.op.segura?.[k], v => { J.op.segura = { ...J.op.segura, [k]: v }; salvaOp(); });
const MONTA = {
  controles: () => [cela('lg bot', 'Botões da tela', 'Perfil em uso: ' + Perfis.atual.nome, bt('Personalizar botões', () => abreEditor(() => { Nav.mostra(); Nav.refaz(); }), '')), cela('v', 'Botão de mirar', '', seguraDe('mira')), cela('v', 'Botão de agachar', '', seguraDe('agacha')), chave({ t: 'Canhoto', sub: 'Espelha todos os botões', v: J.op.canhoto, f: poeCanhoto }), ...(navigator.vibrate ? [ch('Vibração', 'vibra', 'Nos botões, ao levar tiro e ao abater')] : [])],
  mira: () => {
    const l = [rg('Velocidade do olhar', 'sens', .3, 2.5, .05), rg('Olhar para cima e para baixo', 'sensY', .4, 1.6, .05), rg('Velocidade mirando', 'sensMira', .3, 1.6, .05), rg('Velocidade na luneta', 'sensLuneta', .2, 1.6, .05), ch('Ajuda na mira', 'ajuda', 'A mira desacelera perto do alvo'), ch('Aceleração', 'acelera', 'Dedo rápido gira mais'), ch('Inverter cima e baixo', 'inverte')];
    if (Giro.estado !== 'sem-sensor') { const s = seg([[0, 'Desligado'], [1, 'Sempre'], [2, 'Só mirando']], J.op.giro, async v => { poe('giro', v); if (!v) return Nav.refaz(); const r = await Giro.pede(); if (r === 'ok') return Nav.refaz(); poe('giro', 0); avisa(Giro.texto(r)); Nav.refaz(); }, 'Giroscópio', true); l.push(cela('v', 'Mirar inclinando o celular', '', s)); if (J.op.giro) l.push(rg('Velocidade ao inclinar', 'sensGiro', .3, 3, .05)); } return l;
  },
  graficos: () => { const g = el('div', 'g-q'); for (const k in PERFIS) g.append(item({ t: k === 'auto' ? 'Automático' : NOMES[k], sub: PERFIS[k], on: J.op.qualidade === k, f: () => { poe('qualidade', k); E.emit('qualidade'); Nav.refaz(); } })); return [g, cela('v lg', 'Limite de FPS', '', seg([[0, 'Sem limite'], [30, '30'], [60, '60'], [90, '90'], [120, '120']], J.op.fpsMax, v => poe('fpsMax', v))), rg('Campo de visão', 'fov', 62, 92, 1, x => x + '°'), rg('Brilho', 'brilho', .7, 1.4, .05, pc)]; },
  som: () => [rg('Volume geral', 'som', 0, 1, .05, pc), rg('Som do lugar', 'volAmb', 0, 1, .05, pc), rg('Toques e avisos', 'volInt', 0, 1, .05, pc), rg('Música', 'musica', 0, 1, .05, pc)],
  acesso: () => [ch('Contraste alto', 'contraste', 'Fundos mais escuros atrás dos números'), ch('Menos movimento', 'reduz', 'Tira balanço de câmera, tranco e animações do menu'), ch('Tremor forte', 'tremor', 'Explosões balançam mais a câmera')],
  jogo: () => { const l = [cela('bot', 'Seu nome', J.op.nome || 'Ainda sem nome', bt('Mudar', () => mudaNome(() => Nav.refaz()), '', { perm: true })), ch('Floreio na inspeção', 'floreio', 'A mão gira a arma ao inspecionar')]; if (podeInstalar()) l.push(cela('bot', textoInstalar(), 'Abre pelo ícone, sem a barra do navegador', bt('Ver como', instala, '', { perm: true }))); return l; }
};
function restaura(ids, txt) { for (const id of ids) for (const [k, v] of Object.entries(PAD[id])) J.op[k] = v && typeof v === 'object' ? { ...v } : v; if (ids.includes('controles')) poeCanhoto(false); salvaOp(); if (ids.includes('graficos')) E.emit('qualidade'); Nav.refaz(); avisa(txt); }
registra('ajustes', (arg, est) => {
  const id = est.aba ||= J.q.get('aba') || 'controles', { s, h, c } = moldura('', { cls: 'aju' }), ab = el('div', 'abm'), g = rolavel(el('div', 'g-aj')), nome = ABAS.find(a => a[0] === id)[1]; ab.setAttribute('role', 'tablist'); s.setAttribute('aria-label', 'Ajustes');
  for (const [k, t] of ABAS) { if (k === 'som' && !temSom() && id !== 'som') continue; const b = el('button', k === id ? 'on' : '', t); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === id); ab.append(toca(b, () => { if (est.aba === k) return; E.emit('clique'); est.aba = k; g.scrollTop = 0; Nav.refaz(); })); } h.append(ab);
  const r = col('rest', bt('Restaurar esta aba', () => pergunta('Restaurar ' + nome + '?', 'Só esta aba volta ao padrão. Seus botões ficam onde estão.', [['Cancelar', null], ['Restaurar', () => { restaura([id], nome + ': tudo no padrão'); }, 'pri']]), 'fino')); if (id === 'jogo') r.append(bt('Restaurar todos os ajustes', () => pergunta('Restaurar todos os ajustes?', 'Todas as abas voltam ao padrão. Seu nome, suas marcas e a posição dos botões ficam.', [['Cancelar', null], ['Restaurar', () => { restaura(Object.keys(PAD), 'Todos os ajustes no padrão'); }, 'pri']]), 'fino'));
  g.append(...MONTA[id](), r); c.append(g); return { el: s };
});
