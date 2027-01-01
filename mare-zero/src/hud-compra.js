/* LOJA DA RODADA (Intervencao, fase compra): abre sozinha, fecha e reabre. Dono: mz-hud.
   Quem decide a compra e a regra (Partida.compra / Partida.int.pode). A tela so muda no evento 'compra': no convidado a resposta vem pela rede. Tudo aqui tem data-livre: o toque nao mexe no jogo. */
import { E, J, lim, pega, guarda } from './base.js';
import { ARMAS, CLASSES } from './config.js';
import { ECON } from './intervencao.js';
import { Partida } from './partida.js';
import { C, ativa } from './entrada.js';
import { $, el } from './util.js';
import { ico, arma as sil, toca, rola } from './hud-icones.js';
const ABAS = CLASSES.filter(c => c[0] !== 'faca'), DE = k => Object.keys(ARMAS).filter(i => ARMAS[i].classe === k && ARMAS[i].custo !== undefined), EQ = [['colete', 'colete', 'Colete'], ['capacete', 'capacete', 'Colete e capacete'], ['frag', 'frag', 'Granada'], ['fumaca', 'fumaca', 'Fumaça'], ['luz', 'luz', 'Clarão']];
const grana = n => '$ ' + n, barra = (n, v) => { const l = el('span', 'br'); l.append(el('small', '', n)); const u = el('u'), i = el('i'); i.style.transform = 'scaleX(' + lim(v, .06, 1).toFixed(2) + ')'; u.append(i); l.append(u); return l; };
const detalhe = w => w.sup ? 'Silenciada' : w.classe === 'escopeta' ? 'De perto' : w.luneta ? 'Luneta' : w.auto ? 'Automática' : 'Tiro a tiro';
let r = null, n = {}, linhas = new Map(), aba = 'fuzil', soltei = false, tMsg = 0, ultimo = { i: '', t: 0 }, espera = new Map(), seg = -1;
/* uma linha: botao grande que compra + botao de devolver, que so existe se foi comprado agora */
function linha(i, dentro, cls) { const l = el('div', 'item ' + cls), b = el('button', 'vd'), d = el('button', 'dv'); b.append(...dentro); d.innerHTML = ico('desfaz') + '<small>Devolver</small>'; d.setAttribute('aria-label', 'Devolver'); toca(b, () => compra(i)); toca(d, () => compra(i, true)); l.append(b, d); linhas.set(i, { l, b, d, p: b.querySelector('.pr'), q: b.querySelector('.qt') }); return l; }
function cria() {
  r = el('div'); r.id = 'compra'; r.dataset.livre = ''; r.hidden = true; const cx = el('div', 'cx-c'), cab = el('div', 'cb'), tit = el('div', 'tt'), corpo = el('div', 'cp'), e = el('div', 'esqd'), abas = el('div', 'abas'), eq = el('div', 'eq'); n.t = el('b'); n.s = el('small'); tit.append(n.t, n.s); n.g = el('b', 'gr'); n.r = el('b', 'rl'); n.rep = el('button', 'rep'); n.rep.innerHTML = ico('repete') + '<span>Repetir última</span><b></b>'; n.x = el('button', 'x'); n.x.innerHTML = ico('x'); n.x.setAttribute('aria-label', 'Fechar a compra');
  toca(n.rep, repete); toca(n.x, () => { E.emit('clique'); Compra.fecha(); }); cab.append(tit, n.g, n.r, n.rep, n.x); n.ab = {}; for (const [k, t] of ABAS) { const b = el('button', '', t); toca(b, () => { E.emit('clique'); troca(k); }, true); n.ab[k] = b; abas.append(b); }
  n.l = rola(el('div', 'lista')); for (const [k] of ABAS) for (const i of DE(k)) { const w = ARMAS[i], s = el('span', 'si'), t = el('span', 'nm'), bs = el('span', 'bs'); s.innerHTML = sil(i); t.append(el('b', '', w.nome), el('small', '', detalhe(w))); const dn = w.dano * Math.min(w.chumbos || 1, 7); bs.append(barra('Dano', dn / 115), barra('Cadência', w.cad / 880), barra('Alcance', Math.sqrt(w.queda[1] / 200))); const l = linha(i, [s, t, bs, el('span', 'pr')], 'arma'); l.dataset.k = k; n.l.append(l); }
  for (const [i, ic, t] of EQ) { const s = el('span', 'si'), x = el('span', 'nm'); s.innerHTML = ico(ic); const b = el('b', '', t); b.append(el('i', 'qt')); x.append(b, el('span', 'pr')); eq.append(linha(i, [s, x], 'eqp')); }
  e.append(abas, n.l); corpo.append(e, rola(eq)); cx.append(cab, corpo); r.append(cx); $('#hud').append(r);
}
function troca(k) { aba = k; for (const a in n.ab) n.ab[a].classList.toggle('on', a === k); for (const l of n.l.children) l.hidden = l.dataset.k !== k; n.l.scrollTop = 0; }
const msg = (t, mal) => { n.s.textContent = t; n.s.classList.toggle('mal', !!mal); tMsg = mal ? 2.2 : 0; };
function compra(i, devolve) {
  const a = J.eu, I = Partida.int; if (!a || !I) return; const t = performance.now(), k = i + !!devolve; if (ultimo.i === k && t - ultimo.t < 300) return; ultimo = { i: k, t }; const m = Partida.compra(i, devolve); if (m) return msg(m, true); E.emit('clique'); if (!J.dono) { espera.set(i, t); pinta(); }
}
const ordem = i => ARMAS[i] ? (ARMAS[i].classe === 'pistola' ? 3 : 0) : i === 'capacete' || i === 'colete' ? 1 : 2;
/* o que falta comprar do ultimo conjunto: ja tenho = nao entra */
function falta(a) { const l = pega('compra', []), o = [], I = Partida.int, g = { ...a.granadas }; if (!Array.isArray(l)) return o; for (const i of l.filter(x => I.preco(x) !== undefined).slice(0, 8).sort((x, y) => ordem(x) - ordem(y))) { if (ARMAS[i] ? a.kit.includes(i) : i === 'colete' ? a.colete >= 100 : i === 'capacete' ? a.colete >= 100 && a.capacete : (g[i] || 0) >= (ECON.itens[i].max || 1)) continue; if (!ARMAS[i] && ECON.itens[i].max) g[i] = (g[i] || 0) + 1; o.push(i); } return o; }
function repete() { const a = J.eu; if (!a || !Partida.int) return; const l = falta(a); let k = 0, m = null; for (const i of l) { const e = Partida.compra(i); if (e) m = e; else k++; } if (!k) return msg(l.length ? m : 'Você já tem tudo do último conjunto', true); E.emit('clique'); if (m) msg('Faltou dinheiro para o conjunto todo', true); pinta(); }
function pinta() {
  const a = J.eu, I = Partida.int; if (!r || !a || !I) return; a.compras ??= []; /* convidado: a lista so chega com a primeira 'bolsa' do dono, e a regra (I.pode) ja conta com ela */ n.g.textContent = grana(a.grana ?? 0); const f = falta(a), tot = f.reduce((s, i) => s + I.preco(i, a), 0); n.rep.hidden = !f.length; n.rep.lastChild.textContent = grana(tot); n.rep.classList.toggle('caro', tot > a.grana); const agora = performance.now();
  for (const [i, q] of linhas) { const m = I.pode(a, i), nov = (a.compras || []).some(c => c.i === i), tem = ARMAS[i] ? a.kit.includes(i) : i === 'colete' ? a.colete >= 100 && !a.capacete : i === 'capacete' ? a.colete >= 100 && a.capacete : a.granadas[i] >= (ECON.itens[i].max || 1), es = agora - (espera.get(i) ?? -9e9) < 1500; if (!es) espera.delete(i); q.l.classList.toggle('tem', tem); q.l.classList.toggle('novo', nov); q.l.classList.toggle('caro', !tem && m === 'Dinheiro insuficiente'); q.l.classList.toggle('es', es); q.d.hidden = !nov; q.p.textContent = tem ? (nov ? 'Comprado' : 'Você tem') : grana(I.preco(i, a)); if (q.q) { const x = ECON.itens[i].max; q.q.textContent = x > 1 ? ' ' + (a.granadas[i] | 0) + ' de ' + x : ''; } }
}
export const Compra = {
  aberta: false, tit: '', sub: '',
  abre(t, s) { if (t !== undefined) { this.tit = t; this.sub = s; } if (!r) cria(); r.hidden = false; this.aberta = true; $('#hud').classList.add('loja'); n.t.textContent = this.tit; msg(this.sub); espera.clear(); seg = -1; troca(aba); pinta(); if (document.pointerLockElement) { soltei = true; ativa(false); } },
  fecha() { if (!this.aberta) return; this.aberta = false; r.hidden = true; $('#hud').classList.remove('loja'); if (soltei) { soltei = false; if (!$('#menu')?.classList.contains('ver') && J.fase === 'jogo') ativa(true); } },
  /* por quadro, so com a loja aberta */
  passo(I, a) { if (!this.aberta) return; if (I.fase !== 'compra' || !a.vivo) return this.fecha(); const s = Math.ceil(I.resta(J.t)); if (s !== seg) { seg = s; n.r.textContent = s + ' s'; n.r.classList.toggle('mal', s <= 3); if (espera.size) pinta(); } if (tMsg > 0 && (tMsg -= J.dt) <= 0) msg(this.sub); }
};
E.on('compra', d => { if (d.a === J.eu) { if (d.i) espera.delete(d.i); else espera.clear(); if (Compra.aberta) pinta(); } });
E.on('rodada', d => { const a = J.eu; if (d.fase === 'acao' && a?.compras?.length) guarda('compra', a.compras.map(c => c.i)); });
addEventListener('keydown', e => { if (e.code !== 'KeyB' || e.repeat || e.target.closest?.('input,textarea') || Partida.int?.fase !== 'compra' || !(C.ativa || Compra.aberta)) return; Compra.aberta ? Compra.fecha() : J.eu?.vivo && Compra.abre(); });
(J.mod ??= {}).Compra = Compra; // para os testes
