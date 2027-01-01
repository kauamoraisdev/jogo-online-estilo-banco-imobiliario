/* Tela inicial, primeira vez e instalar na tela de inicio. Dono: mz-menus. */
import { E, J, pega, guarda } from '../base.js';
import { ARMAS } from '../config.js';
import { telaCheia } from '../tela.js';
import { el } from '../util.js';
import { Perfis, doModelo, copia, ITENS, MODELOS } from '../hud-perfis.js';
import { Nav, registra, janela, iphone } from './nav.js';
import { bt, des, toca, fichaNome, MARCA, col } from './pecas.js';
import { resumoCfg, arma1 } from './fluxo.js';
import { Capa } from './capa.js';
/* ===== instalar ===== index.html guarda o convite do Android em window.mzInstala */
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || (matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement);
export const podeInstalar = () => instalado() ? null : iphone ? 'iphone' : window.mzInstala ? 'android' : null, textoInstalar = () => podeInstalar() === 'iphone' ? 'Jogar em tela cheia' : 'Instalar o jogo';
export async function instala() {
  if (podeInstalar() === 'android') { const p = window.mzInstala; window.mzInstala = null; try { await p.prompt(); } catch {} return Nav.refaz(); }
  const l = el('ol', 'passos'); for (const [i, t] of [['convida', 'Toque em Compartilhar, no navegador'], ['mais', 'Escolha Adicionar à Tela de Início'], ['testa', 'Abra pelo ícone novo: o jogo ocupa a tela toda']]) { const x = el('li'); x.innerHTML = des(i); x.append(el('span', '', t)); l.append(x); } janela({ tit: 'Jogar em tela cheia', dentro: l, ops: [['Entendi', null, 'pri']] });
}
addEventListener('mz-instala', () => { if (Nav.id === 'inicio' || Nav.id === 'ajustes') Nav.refaz(); });
function dica() { if (!podeInstalar() || pega('sem-dica', false)) return null; const d = el('div', 'inst'), x = el('button', 'x'); x.innerHTML = des('x'); x.setAttribute('aria-label', 'Dispensar'); d.append(bt(textoInstalar(), instala, 'lv', { ic: 'baixa', perm: true }), toca(x, () => { E.emit('clique'); guarda('sem-dica', true); d.remove(); })); return d; }
/* ===== modelo de dedos ===== desenho pequeno dos controles: amarelo = atirar */
const FORA = ['mortes', 'compra', 'granadas', 'interage', 'reinicia', 'topo', 'marca', 'placar', 'pausa', 'silencio', 'vida', 'municao', 'radar'];
export function previa(q) { const d = el('div', 'pv-m'); for (const id in q.itens) { const i = q.itens[id], t = ITENS[id]; if (!i.v || (t.so && !t.so()) || FORA.includes(id)) continue; let x = i.a[0] === 'e' ? i.x * 390 : i.a[0] === 'd' ? 780 - i.x * 390 : 390 + i.x * 390; if (q.canhoto) x = 780 - x; const y = i.a[1] === 'a' ? i.y * 390 : 390 - i.y * 390, e = el('i', (t.r ? 'r' : '') + (id.startsWith('atira') ? ' f' : t.t ? '' : ' m')); e.style.cssText = `left:${(x - t.w * i.t / 2) / 7.8}%;top:${(y - t.h * i.t / 2) / 3.9}%;width:${t.w * i.t / 7.8}%;height:${t.h * i.t / 3.9}%`; d.append(e); } return d; }
/* usa o perfil que ja tem esse modelo; se nao houver, troca o modelo do perfil em uso */
export function usaModelo(k) { if (Perfis.atual.base === k) return; const j = Perfis.d.perfis.findIndex(p => p.base === k); if (j >= 0) return Perfis.usa(j); const p = Perfis.atual, q = doModelo(k); Object.assign(p, { nome: q.nome, base: k, itens: copia(q.itens), zonas: q.zonas, canhoto: q.canhoto, esc: 1, area: null, rev: p.rev + 1, alt: Date.now() }); Perfis.guarda(); Perfis.liga(); }
/* nao cobre os botoes: quem quiser jogar direto joga */
function primeira() {
  const p = el('div', 'prim'), g = el('div', 'g-ded'), fim = () => { guarda('visto', true); p.classList.add('foi'); setTimeout(() => { p.remove(); if (Nav.id === 'inicio' && !Nav.dlg.length) Nav.refaz(); }, J.op.reduz ? 0 : 180); }, marca = () => { for (const b of g.children) { const on = b.k === Perfis.atual.base; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
  for (const [k, t] of MODELOS.slice(0, 3)) { const b = el('button', 'ded'); b.k = k; b.append(previa(doModelo(k)), el('b', '', t)); g.append(toca(b, () => { E.emit('clique'); usaModelo(k); marca(); })); } marca();
  p.append(col('pr-n', el('h3', '', 'Primeira vez aqui?'), fichaNome()), el('p', '', 'Com quantos dedos você joga? Dá para mudar depois.'), g, col('d-ops', bt('Pular', fim), bt('Pronto', fim, 'pri'))); return p;
}
registra('inicio', () => {
  const s = el('section', 'casa'), e = el('div', 'esq'), l = el('nav', 'nav'), lg = el('div', 'logo'), novo = !pega('visto', false); lg.innerHTML = MARCA; lg.append(el('h1', '', 'Maré Zero'));
  for (const [id, t, sub] of [['jogar', 'Jogar', resumoCfg()], ['treino', 'Treino'], ['amigos', 'Amigos'], ['arsenal', 'Arsenal', ARMAS[arma1()].nome], ['ajustes', 'Ajustes']]) { const b = el('button', 'nv' + (id === 'jogar' ? ' pri' : '')); b.append(el('b', '', t)); if (sub) b.append(el('small', '', sub)); l.append(toca(b, () => { E.emit('clique'); telaCheia(); Nav.vai(id); })); }
  e.append(lg, l); const d = novo ? primeira() : dica(); s.append(e); if (!novo) s.append(col('alto-d', fichaNome())); if (d) s.append(d); return { el: s, classe: 'mapa', pronto() { if (novo) Capa.sai(); else Capa.entra(); }, sai() { Capa.sai(); } };
});
