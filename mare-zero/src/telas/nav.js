/* Navegacao dos menus: pilha de telas, janelas por cima, voltar do Android e tecla Esc. Dono: mz-menus.
   registra(id, monta): monta(arg, est) devolve { el, sai?(), pronto?(), classe? }. el = elemento da tela; sai = limpar ao deixar a tela; pronto = depois de entrar na pagina. est = objeto da tela que sobrevive a redesenhos.
   Nav.vai(id, arg) abre por cima · Nav.volta() fecha a de cima · Nav.raiz(id, [id, arg]...) recomeca a pilha · Nav.refaz() redesenha a de cima sem perder rolagem nem toque em andamento · Nav.fecha() esconde tudo e devolve o jogo.
   Nenhum texto de fora vira HTML: sempre textContent. */
import { E, J } from '../base.js';
import { T, ponto } from '../tela.js';
import { ativa } from '../entrada.js';
import { $, el } from '../util.js';
import { toca, ico } from '../hud-icones.js';
const M = $('#menu'), F = {}, liga = v => { M.classList.toggle('ver', v); T.app.classList.toggle('com-menu', v); }; // com-menu esconde a HUD embaixo do menu
let atual = null, dedos = new Set(), pend = false;
export const registra = (id, f) => { F[id] = f; };
export const Nav = {
  pilha: [], dlg: [], tAbriu: 0, oculto: false,
  get aberto() { return this.pilha.length > 0; }, get id() { return this.pilha[this.pilha.length - 1]?.id || null; },
  vai(id, arg) { this.fechaDlg(); this.guardaRol(); this.pilha.push({ id, arg, rol: 0 }); desenha('entra'); },
  raiz(...l) { this.fechaDlg(); this.pilha = l.map(x => Array.isArray(x) ? { id: x[0], arg: x[1], rol: 0 } : x.id ? x : { id: x, rol: 0 }); desenha('entra'); },
  volta() { this.fechaDlg(); if (this.pilha.length < 2) return false; this.pilha.pop(); desenha('volta'); return true; },
  refaz() { if (!this.aberto) return; if (dedos.size) { pend = true; return; } this.guardaRol(); desenha(''); },
  /* some da tela sem perder a pilha (o editor de botoes testando num treino de verdade) */
  esconde() { this.oculto = true; liga(false); ativa(true); }, mostra() { if (!this.oculto) return; this.oculto = false; if (this.aberto) liga(true); },
  fecha() { this.oculto = false; this.fechaDlg(); this.pilha = []; larga(); M.className = ''; liga(false); M.replaceChildren(); ativa(true); },
  guardaRol() { const t = this.pilha[this.pilha.length - 1], r = atual?.el.querySelector('.rola'); if (t && r) t.rol = r.scrollTop; },
  fechaDlg() { while (this.dlg.length) this.dlg[this.dlg.length - 1].fecha(); }
};
const larga = () => { const a = atual; atual = null; a?.sai?.(); };
const classes = () => { M.classList.toggle('est', T.w < 700); M.classList.toggle('calmo', !!J.op.reduz); M.classList.toggle('ctr', !!J.op.contraste); };
function desenha(anim) {
  const t = Nav.pilha[Nav.pilha.length - 1]; if (!t) return; if (document.activeElement && M.contains(document.activeElement)) document.activeElement.blur(); larga(); ativa(false); if (anim) Nav.tAbriu = performance.now(); pend = false;
  const x = F[t.id](t.arg, t.est ||= {}); atual = x; M.replaceChildren(x.el, ...Nav.dlg.map(d => d.el)); Nav.oculto = false; M.className = x.classe || ''; liga(true); classes(); if (anim) x.el.classList.add('an-' + anim); const r = x.el.querySelector('.rola'); if (r && t.rol) r.scrollTop = t.rol; x.pronto?.(); for (const e of x.el.querySelectorAll('.rola')) borda(e);
}
/* nunca troca a tela debaixo de um dedo apertado: espera ele sair */
for (const n of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(n, e => { n === 'pointerdown' ? dedos.add(e.pointerId) : dedos.delete(e.pointerId); if (!dedos.size && pend) setTimeout(() => { if (pend && !dedos.size) { pend = false; Nav.refaz(); } }, 0); });
addEventListener('blur', () => { dedos.clear(); }); E.on('tela', () => { if (!Nav.aberto) return; classes(); for (const e of M.querySelectorAll('.rola')) borda(e); }); E.on('opcoes', () => Nav.aberto && classes());
/* ===== rolagem ===== dedo na tela girada por CSS (o navegador rolaria no eixo errado), com embalo. A borda some aos poucos quando ha mais para ver */
const borda = e => { const a = e.scrollTop > 3, b = e.scrollTop < e.scrollHeight - e.clientHeight - 3; e.classList.toggle('m-a', a && !b); e.classList.toggle('m-b', b && !a); e.classList.toggle('m-ab', a && b); };
export function rolavel(e) {
  e.classList.add('rola'); let y = null, v = 0, t = 0, id = 0; e.addEventListener('scroll', () => borda(e), { passive: true });
  e.addEventListener('pointerdown', p => { cancelAnimationFrame(id); v = 0; y = T.girada ? ponto(p).y : null; t = p.timeStamp; });
  e.addEventListener('pointermove', p => { if (y === null || !p.buttons || e.semRola) return; const n = ponto(p).y, dt = Math.max(1, p.timeStamp - t); v += ((y - n) / dt - v) * .5; e.scrollTop += y - n; y = n; t = p.timeStamp; });
  const fim = p => { if (y === null) return; y = null; if (p.timeStamp - t > 80 || J.op.reduz) return; let a = performance.now(); const anda = n => { const dt = Math.min(40, n - a); a = n; e.scrollTop += v * dt; v *= Math.exp(-dt / 280); if (Math.abs(v) > .02) id = requestAnimationFrame(anda); }; id = requestAnimationFrame(anda); };
  e.addEventListener('pointerup', fim); e.addEventListener('pointercancel', fim); return e;
}
/* ===== janelas ===== ops = [[texto, acao|null, classe]]. Acao que devolve false mantem aberta. alto = presa no alto (janela com teclado). Tocar fora fecha */
export function janela({ tit, txt, dentro, ops = [], alto, cls = '', aoFechar }) {
  const f = el('div', 'dlg' + (alto ? ' alto' : '')), c = el('div', 'cx-d ' + cls), d = { el: f, fecha() { const i = Nav.dlg.indexOf(d); if (i < 0) return; Nav.dlg.splice(i, 1); f.remove(); aoFechar?.(); } };
  c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); if (tit) { const h = el('h3', '', tit); c.setAttribute('aria-label', tit); if (ops.length) c.append(h); else { const l = el('div', 'd-t'), x = el('button'); x.innerHTML = ico('x'); x.setAttribute('aria-label', 'Fechar'); l.append(h, toca(x, () => { E.emit('clique'); d.fecha(); })); c.append(l); } } if (txt) c.append(el('p', '', txt)); if (dentro) c.append(dentro);
  if (ops.length) { const l = el('div', 'd-ops'); for (const [t, g, k] of ops) { const b = el('button', 'bt ' + (k || '')); b.append(el('span', '', t)); toca(b, () => { E.emit('clique'); if (g && g() === false) return; d.fecha(); }); l.append(b); } c.append(l); }
  f.append(c); let fora = false; f.addEventListener('pointerdown', e => { fora = e.target === f; }); f.addEventListener('pointerup', e => { if (fora && e.target === f) d.fecha(); }); f.addEventListener('touchend', e => { if (e.target === f && e.cancelable) e.preventDefault(); }); Nav.dlg.push(d); M.append(f); return d; // aqui nao pode ter toca(): ele seguraria o toque que abre o teclado no campo de dentro
}
export const pergunta = (tit, txt, ops) => janela({ tit, txt, ops });
let tAv = 0; export function avisa(t) { let a = $('.av-m'); if (!a) { a = el('div', 'av-m'); a.setAttribute('role', 'status'); T.app.append(a); } a.textContent = t; a.classList.add('on'); clearTimeout(tAv); tAv = setTimeout(() => a.classList.remove('on'), 2600); }
/* ===== voltar ===== quem() fecha a camada de cima e devolve true; false = nao ha nada para fechar.
   No Android e no computador cada toque guarda uma entrada no historico (ate 4). O botao voltar gasta uma delas e o jogo fecha uma camada; na tela inicial, o segundo voltar sai de verdade.
   O navegador so respeita entrada criada com toque, por isso elas nascem no toque. No iPhone nao existe botao voltar, e o historico ligaria o gesto de arrastar da borda no meio do jogo: nao usa. */
export const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export function ligaVoltar(quem) {
  addEventListener('keydown', e => { if (e.key !== 'Escape' || e.repeat || !Nav.aberto || performance.now() - Nav.tAbriu < 60) return; if (e.target.closest?.('input')) e.target.blur(); quem(); });
  if (iphone) return; let n = history.state?.mz || 0, saindo = false; const poe = () => { if (n < 4 && navigator.userActivation?.isActive !== false) history.pushState({ mz: ++n }, ''); };
  addEventListener('pointerup', poe, { capture: true, passive: true }); // nao serve touchend: se o botao tocado ja saiu da tela, ele nao chega aqui
  addEventListener('popstate', e => { const a = n; n = e.state?.mz || 0; if (saindo) { saindo = n > 0; return; } if (n >= a) return; if (!quem()) { avisa('Volte mais uma vez para sair do jogo'); if (n) { saindo = true; history.go(-n); } } });
}
