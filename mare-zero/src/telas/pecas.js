/* Pecas dos menus: botao, escolha, regua, chave, linha de lista, moldura de tela, campo de nome e desenhos proprios. Dono: mz-menus. */
import { E, J, lim, salvaOp } from '../base.js';
import { T, ponto, telaCheia } from '../tela.js';
import { el, limpaNome } from '../util.js';
import { toca, ico, arma as sil } from '../hud-icones.js';
import { ARMAS, CLASSES } from '../config.js';
import { Nav, janela, rolavel } from './nav.js';
export { ico, sil, toca };
/* desenhos que so o menu usa (24 x 24, mesma familia de hud-icones) */
const D = {
  volta: '<path d="M14.500 5L7.500 12l7 7"/>', vai: '<path d="M9.500 5l7 7-7 7"/>', lapis: '<path d="M4.500 19.500l1-4.200L16 4.800l3.200 3.200L8.700 18.500zM13.800 7l3.200 3.200"/>', convida: '<path d="M12 15V3.500M8 7.200l4-3.700 4 3.700"/><path d="M7.500 11H5v9.500h14V11h-2.500"/>', cola: '<path d="M8.500 5.500H6v15h12v-15h-2.500"/><path d="M8.500 3.500h7v4h-7z"/>',
  baixa: '<path d="M12 3.500V15M8 11.300l4 3.700 4-3.700M5 20.500h14"/>', mais3: '<circle class="ch" cx="5.500" cy="12" r="1.700"/><circle class="ch" cx="12" cy="12" r="1.700"/><circle class="ch" cx="18.500" cy="12" r="1.700"/>',
  sinal: '<path class="s1" d="M5 19v-3.500"/><path class="s2" d="M10 19v-7"/><path class="s3" d="M15 19V8.500"/><path class="s4" d="M20 19V5"/>'
};
export const des = n => D[n] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${D[n]}</svg>` : ico(n);
/* marca do jogo: o zero com a agua pela metade */
export const MARCA = '<svg class="mk" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19"/><path d="M9.300 26.500c3.200-2.600 6.500-2.600 9.800 0s6.500 2.600 9.800 0 6.500-2.600 9.800 0A15 15 0 0 1 9.300 26.500z"/></svg>';
/* toque que abre teclado, compartilha, cola ou pede sensor: o iPhone so deixa dentro do touchend ou do click, nao do pointerup. Mesmas garantias de toca(): qualquer dedo, sem clique fantasma */
export function gesto(e, f) {
  let p = null, vale = false, t = -1e9; const vai = v => { if (e.disabled || performance.now() - t < 500) return; t = performance.now(); f(v); };
  e.addEventListener('pointerdown', v => { if (e.disabled) return; p = { id: v.pointerId, x: v.clientX, y: v.clientY }; vale = false; e.classList.add('ap'); }); e.addEventListener('pointerup', v => { vale = !!p && p.id === v.pointerId && Math.hypot(v.clientX - p.x, v.clientY - p.y) < 14; p = null; e.classList.remove('ap'); });
  for (const n of ['pointercancel', 'pointerleave']) e.addEventListener(n, () => { p = null; e.classList.remove('ap'); }); e.addEventListener('touchend', v => { if (v.cancelable) v.preventDefault(); if (vale) { vale = false; vai(v); } }); e.addEventListener('click', vai); return e;
}
/* f roda no toque. cheia = tambem pede tela cheia (so nos toques que levam ao jogo: o pedido gasta a permissao do toque e atrapalharia compartilhar e colar) */
export function bt(t, f, cls = '', { ic, cheia, rot, perm } = {}) { const b = el('button', 'bt ' + cls); if (ic) b.innerHTML = des(ic); if (t) b.append(el('span', '', t)); if (rot) b.setAttribute('aria-label', rot); return (perm ? gesto : toca)(b, () => { E.emit('clique'); if (cheia) telaCheia(); f(b); }); }
/* escolha entre poucas opcoes: ops = [[valor, texto]] */
export function seg(ops, v, f, rot, perm) { const s = el('div', 'seg'); s.setAttribute('role', 'radiogroup'); if (rot) s.setAttribute('aria-label', rot); s.poe = x => { for (const b of s.children) { const on = b.v === x; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } }; for (const [k, t] of ops) { const b = el('button', '', t); b.v = k; b.setAttribute('role', 'radio'); (perm ? gesto : toca)(b, () => { E.emit('clique'); s.poe(k); f(k); }); s.append(b); } s.poe(v); return s; }
export const linha = (t, ...x) => { const l = el('div', 'lin'); l.append(el('span', 'rot', t), ...x); return l; };
export const cela = (cls, t, sub, ...x) => { const c = el('div', 'cel ' + cls), n = el('div', 'cn'); n.append(el('b', '', t)); if (sub) n.append(el('small', '', sub)); c.append(n, ...x); return c; };
/* regua: a cela inteira recebe o dedo. So anda depois que o dedo vai de lado, para rolar a lista sem mudar nada. Funciona com a tela girada */
export function regua({ t, v, a, b, p, f, txt = x => String(x) }) {
  const c = el('div', 'cel rgm'), n = el('div', 'cn'), vl = el('b', 'vl'), tr = el('div', 'trl'), i = el('i'), q = el('u'); let id = null, x0, y0, foi, cx = 0, cw = 1; n.append(el('b', '', t), vl); tr.append(i, q); c.append(n, tr); c.tabIndex = 0; c.setAttribute('role', 'slider'); c.setAttribute('aria-label', t); c.setAttribute('aria-valuemin', a); c.setAttribute('aria-valuemax', b);
  c.poe = x => { x = +(Math.round((lim(x, a, b) - a) / p) * p + a).toFixed(4); c.v = x; const k = (x - a) / (b - a); i.style.transform = 'scaleX(' + k + ')'; q.style.left = k * 100 + '%'; vl.textContent = txt(x); c.setAttribute('aria-valuenow', x); c.setAttribute('aria-valuetext', txt(x)); }; c.poe(v);
  const muda = x => { const an = c.v; c.poe(x); if (c.v !== an) f(c.v); }, le = e => muda(a + (b - a) * lim((ponto(e).x - cx) / cw, 0, 1)), solta = () => { id = null; c.classList.remove('ap'); const r = c.closest('.rola'); if (r) r.semRola = false; };
  c.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; const m = ponto(e), r = tr.getBoundingClientRect(); x0 = m.x; y0 = m.y; foi = false; cx = T.girada ? r.top : r.left; cw = (T.girada ? r.height : r.width) || 1; });
  c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const m = ponto(e); if (!foi) { const dx = Math.abs(m.x - x0), dy = Math.abs(m.y - y0); if (dy > 8 && dy > dx) return solta(); if (dx < 5) return; foi = true; c.classList.add('ap'); const r = c.closest('.rola'); if (r) r.semRola = true; try { c.setPointerCapture(id); } catch {} } le(e); });
  c.addEventListener('pointerup', e => { if (e.pointerId !== id) return; if (!foi) le(e); solta(); E.emit('clique'); }); c.addEventListener('pointercancel', e => { if (e.pointerId === id) solta(); });
  c.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); muda(c.v + d * p); } }); return c;
}
export function chave({ t, sub, v, f }) { const b = el('button', 'cel chv'), n = el('div', 'cn'), s = el('i'); n.append(el('b', '', t)); if (sub) n.append(el('small', '', sub)); b.append(n, s); b.setAttribute('role', 'switch'); b.poe = x => { b.v = x; b.classList.toggle('on', x); b.setAttribute('aria-checked', x); }; b.poe(!!v); return toca(b, () => { E.emit('clique'); b.poe(!b.v); f(b.v); }); }
/* linha grande de lista (modo, exercicio, duelo) */
export function item({ t, sub, dir, on, f, ic, cls = '' }) { const b = el('button', 'itm ' + cls + (on ? ' on' : '')), n = el('span', 'cn'); if (ic) { const s = el('span', 'si'); s.innerHTML = ic; b.append(s); } n.append(el('b', '', t)); if (sub) n.append(el('small', '', sub)); b.append(n); if (dir) b.append(el('span', 'dr', dir)); if (on !== undefined) b.setAttribute('aria-pressed', !!on); return toca(b, () => { E.emit('clique'); f(b); }); }
/* moldura: cabecalho com voltar e titulo, corpo. dir = elementos no lado direito do cabecalho */
export function moldura(tit, { volta = () => Nav.volta(), dir = [], cls = '' } = {}) { const s = el('section', 'tl ' + cls), h = el('header', 'cab'), c = el('div', 'cor'); if (volta) { const b = el('button', 'vol'); b.innerHTML = des('volta'); b.setAttribute('aria-label', 'Voltar'); h.append(toca(b, () => { E.emit('clique'); volta(); })); } if (tit) h.append(el('h2', '', tit)); if (dir.length) { const d = el('div', 'cab-d'); d.append(...dir); h.append(d); } s.append(h, c); return { s, h, c }; }
export const col = (cls, ...x) => { const d = el('div', cls); d.append(...x.filter(y => y)); return d; };
/* ===== nome do jogador ===== */
export function mudaNome(depois) {
  const i = el('input', 'cp-t'); i.type = 'text'; i.maxLength = 40; i.value = J.op.nome; i.placeholder = 'Seu nome'; i.autocomplete = 'off'; i.setAttribute('autocorrect', 'off'); i.autocapitalize = 'words'; i.spellcheck = false; i.enterKeyHint = 'done'; i.setAttribute('aria-label', 'Seu nome');
  const salva = () => { J.op.nome = limpaNome(i.value); salvaOp(); d.fecha(); depois?.(J.op.nome); }, l = el('div', 'nm-l'); l.append(i, bt('Salvar', salva, 'pri')); const d = janela({ tit: 'Seu nome no jogo', dentro: l, alto: true, cls: 'cx-n' }); i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) salva(); }); i.focus(); if (i.value) i.select(); return d;
}
export const fichaNome = depois => { const b = el('button', 'ficha' + (J.op.nome ? '' : ' vz')), n = el('span', 'nm-f', J.op.nome || 'Escolha seu nome'); b.append(n); b.insertAdjacentHTML('beforeend', des('lapis')); b.setAttribute('aria-label', 'Mudar seu nome'); return gesto(b, () => { E.emit('clique'); mudaNome(v => { n.textContent = v || 'Escolha seu nome'; b.classList.toggle('vz', !v); depois?.(v); }); }); };
/* saiu do campo: o iPhone as vezes deixa a pagina deslocada depois do teclado */
document.addEventListener('focusout', e => { if (e.target.matches?.('input')) setTimeout(() => { if (!document.activeElement?.matches?.('input')) scrollTo(0, 0); }, 60); });
/* ===== escolher arma ===== janela com as silhuetas. lista = quais armas oferecer */
export function escolheArma(v, f, lista) {
  const g = el('div', 'g-arm'); for (const [c] of CLASSES) for (const k in ARMAS) if (ARMAS[k].classe === c && lista.includes(k)) { const b = el('button', k === v ? 'on' : ''); b.innerHTML = sil(k); b.append(el('span', '', ARMAS[k].nome)); g.append(toca(b, () => { E.emit('clique'); d.fecha(); f(k); })); }
  const d = janela({ tit: 'Escolha a arma', dentro: rolavel(g), cls: 'cx-a' }); return d;
}
export const btArma = (k, f, lista) => { const b = el('button', 'b-arm'), poe = () => { b.innerHTML = sil(k); b.append(el('b', '', ARMAS[k].nome)); b.insertAdjacentHTML('beforeend', des('vai')); b.setAttribute('aria-label', 'Trocar a arma: ' + ARMAS[k].nome); }; poe(); return toca(b, () => { E.emit('clique'); escolheArma(k, x => { k = x; poe(); f(x); }, lista); }); };
export const NIVEIS = [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], nomeNivel = k => NIVEIS.find(n => n[0] === k)?.[1] || '';
export const virg = n => String(n).replace('.', ',');
