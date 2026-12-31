/* CONTROLES: toque, teclado + mouse e controle Bluetooth. O resultado vai para C (jogador.js le a cada passo). Dono: mz-controles.

   ===== CONTRATO PARA O HUD E O EDITOR =====
   BOTAO = qualquer elemento dentro de #app com data-b="<id>". Os ids sao fixos (tabela ACOES abaixo) e podem ser salvos no perfil. Posicao, tamanho e transparencia sao so CSS.
     - Pode haver VARIOS elementos com o mesmo id (duplicar o tiro = mais um data-b="atira"). "atira2" e apelido antigo de "atira". Cada dedo conta separado: solta o tiro so quando o ultimo dedo sair.
     - data-olha="1" / "0": arrastar a partir deste botao tambem gira a visao, ou nao. Sem o atributo vale ACOES[id].olha.
     - data-tipo="frag|fumaca|luz" num botao de granada escolhe o tipo.
     - A classe "ap" fica no botao enquanto o dedo esta nele. Area de toque maior que o desenho: use um ::before no botao.
     - data-livre num elemento (lista de compra, por exemplo): o toque nele e do navegador (clique normal) e nao mexe no jogo.
   ZONAS = Entrada.zonaMover e Entrada.zonaOlhar, {x,y,w,h} em fracao da tela (0 a 1), escritas SEMPRE como destro; com J.op.canhoto eu espelho sozinho. Padrao: metade esquerda anda, metade direita olha.
     Botao ganha de zona. Dedo fora das duas zonas nao faz nada. Entrada.padrao() volta ao normal.
   DEDO = tem um dono so (botao, andar ou olhar) desde que encosta ate soltar ou cancelar, mesmo que escorregue para cima de outra coisa.
   SEGURAR ou ALTERNAR = mira e agacha seguem J.op.segura.{mira,agacha} (true = segurar). Mouse, L2 e Shift sempre seguram.
   EVENTOS: 'acao' {b, on} a cada aperto e soltura (marca, voz, animacao do botao) · 'toque-curto' {x,y} toque rapido fora de botao · 'controles-soltos' tudo foi solto a forca (pausa, ligacao, troca de aba, morte): desligue microfone e esqueca pedidos guardados.
   Estado para desenhar: C.mira, C.agacha, C.silencio, C.placar, C.voz, C.interage (acesos) e alavanca {on,x,y,dx,dy,r}.
   No editor chame ativa(false): os toques passam direto para a pagina. ativa(true) devolve o jogo.
   Unidade de C.gx/C.gy: fracao da ALTURA da tela arrastada neste quadro (igual em qualquer tamanho e densidade). */
import { E, J, lim } from './base.js';
import { T, ponto } from './tela.js';
/* tipo: segura (vale enquanto apertado) | pulso (vale uma vez) | alterna (liga e desliga). olha: arrastar gira a visao */
export const ACOES = {
  atira: { nome: 'Atirar', tipo: 'segura', olha: true }, mira: { nome: 'Mirar', tipo: 'alterna', olha: true }, pula: { nome: 'Pular', tipo: 'pulso', olha: true }, agacha: { nome: 'Agachar', tipo: 'alterna', olha: false }, silencio: { nome: 'Andar em silêncio', tipo: 'alterna', olha: false },
  recarrega: { nome: 'Recarregar', tipo: 'pulso', olha: false }, granada: { nome: 'Granada', tipo: 'segura', olha: true }, interage: { nome: 'Interagir', tipo: 'segura', olha: true }, inspeciona: { nome: 'Inspecionar', tipo: 'pulso', olha: false },
  arma0: { nome: 'Arma principal', tipo: 'pulso', olha: false }, arma1: { nome: 'Pistola', tipo: 'pulso', olha: false }, arma2: { nome: 'Faca', tipo: 'pulso', olha: false }, troca: { nome: 'Próxima arma', tipo: 'pulso', olha: false },
  voz: { nome: 'Falar', tipo: 'segura', olha: false }, marca: { nome: 'Marcar', tipo: 'pulso', olha: false }, placar: { nome: 'Placar', tipo: 'alterna', olha: false }, pausa: { nome: 'Pausar', tipo: 'pulso', olha: false }
};
const APELIDO = { atira2: 'atira' }, PULSOS = { atirou: false, pula: false, recarrega: false, granada: false, inspeciona: false, troca: null }, SOLTOS = { x: 0, z: 0, gx: 0, gy: 0, atira: false, mira: false, agacha: false, silencio: false, interage: false, granadaSeg: false, voz: false, marca: false, placar: false };
export const C = { ...SOLTOS, ...PULSOS, ativa: false, fonte: 'toque' }; // fonte: ultimo jeito de olhar usado (toque | rato | controle)
export const alavanca = { on: false, x: 0, y: 0, dx: 0, dy: 0, r: 60 };
const ZM = { x: 0, y: 0, w: .5, h: 1 }, ZO = { x: .5, y: 0, w: .5, h: 1 };
export const Entrada = {
  ACOES, C, zonaMover: { ...ZM }, zonaOlhar: { ...ZO }, padrao() { this.zonaMover = { ...ZM }; this.zonaOlhar = { ...ZO }; },
  /* alguem esta segurando esta acao agora? (dedo no modo segurar, mouse, controle ou tecla) */
  segurando: a => { for (const p of pres.values()) if (p.a === a && p.h) return true; return false; },
  olhando: () => { for (const d of ded.values()) if (d.olha) return true; return false; }, dedos: () => ded.size
};
const agora = () => performance.now();
/* ===== acoes ===== pres: quem aperta ('d3' dedo, 'rato0', 'KeyR', 'gp7') -> {a: acao, h: segurar} */
const pres = new Map(), tem = a => { for (const p of pres.values()) if (p.a === a) return true; return false; };
function aperta(q, b, el, forca) {
  if (pres.has(q)) solta(q); const a = APELIDO[b] || b, def = ACOES[a]; if (!def) return; const h = forca || def.tipo === 'segura' || !!J.op.segura?.[a]; pres.set(q, { a, h });
  if (a === 'atira') C.atira = C.atirou = true; else if (a === 'granada') { C.granada = el?.dataset.tipo || true; C.granadaSeg = true; } else if (a === 'pausa') { pausa(); return; } else if (a === 'troca') C.troca = 'prox'; else if (a.startsWith('arma')) C.troca = +a[4]; else if (a === 'marca') C.marca = 'nova'; else if (def.tipo === 'alterna') C[a] = h ? true : !C[a]; else C[a] = true;
  E.emit('acao', { b: a, on: true }); if (J.op.vibra && a !== 'atira' && q[0] === 'd') navigator.vibrate?.(8);
}
function solta(q) {
  const p = pres.get(q); if (!p) return; pres.delete(q); const { a, h } = p;
  if (a === 'granada') C.granadaSeg = tem(a); else if (h && a in SOLTOS) C[a] = Entrada.segurando(a); E.emit('acao', { b: a, on: false });
}
let tPausa = -1e9; const pausa = () => { const t = agora(); if (t - tPausa < 200) return; tPausa = t; E.emit('pausa'); };
/* ===== dedos ===== */
const ded = new Map(), pontas = []; let joy = null, tToque = -1e9;
const dentro = (z, x, y) => { const fx = J.op.canhoto ? 1 - x / T.w : x / T.w, fy = y / T.h; return fx >= z.x && fx <= z.x + z.w && fy >= z.y && fy <= z.y + z.h; };
function desce(t, tempo) {
  const p = ponto(t), el = t.target.closest?.('[data-b]'), b = el && (APELIDO[el.dataset.b] || el.dataset.b), id = t.identifier; if (ded.has(id)) larga(id);
  const d = { x: p.x, y: p.y, x0: p.x, y0: p.y, t: tempo, t0: tempo, v: 0, and: 0, olha: false, livre: true, sus: false, sx: 0, sy: 0, el: null, am: null, pid: null }; ded.set(id, d);
  for (let i = pontas.length - 1; i >= 0; i--) if (Math.abs(pontas[i].x - t.clientX) + Math.abs(pontas[i].y - t.clientY) < 3) { d.pid = pontas[i].id; pontas.splice(i, 1); break; }
  if (b && ACOES[b]) { d.el = el; el.classList.add('ap'); d.olha = el.dataset.olha ? el.dataset.olha === '1' : ACOES[b].olha; d.livre = false; aperta('d' + id, b, el); return; }
  const anda = dentro(Entrada.zonaMover, p.x, p.y);
  if (anda && !joy) { joy = d; alavanca.on = true; alavanca.r = 58 * T.u; alavanca.x = p.x; alavanca.y = p.y; alavanca.dx = alavanca.dy = 0; }
  else if (dentro(Entrada.zonaOlhar, p.x, p.y) || (anda && Math.hypot(p.x - joy.x, p.y - joy.y) > T.h * .3)) d.olha = true; // mao apoiada perto da alavanca nao gira a visao
}
/* andar: o centro nasce no dedo (encostar nunca anda sozinho), segue o dedo se ele for longe e, perto da borda, encolhe o curso para sempre dar para ir no maximo */
function anda(d, x, y) {
  const r = alavanca.r, m0 = 14 * T.u; let dx = x - d.x0, dy = y - d.y0; const l = Math.hypot(dx, dy); if (l > r * 1.35) { const q = (l - r * 1.35) / l; d.x0 += dx * q; d.y0 += dy * q; dx = x - d.x0; dy = y - d.y0; }
  const ex = dx / Math.min(r, Math.max(m0, (dx < 0 ? d.x0 : T.w - d.x0) * .85)), ey = dy / Math.min(r, Math.max(m0, (dy < 0 ? d.y0 : T.h - d.y0) * .85)), n = Math.hypot(ex, ey), f = lim((n - .12) / .7, 0, 1);
  C.x = n ? ex / n * f : 0; C.z = n ? ey / n * f : 0; const k = Math.min(1, r / (Math.hypot(dx, dy) || 1)); alavanca.x = d.x0; alavanca.y = d.y0; alavanca.dx = dx * k; alavanca.dy = dy * k; d.x = x; d.y = y;
}
/* olhar: x,y na tela do jogo, t em ms */
const SALTO = .3, MORTO = .012, RAMPA = .01;
function arrasta(d, x, y, t) {
  const h = T.h, dx = (x - d.x) / h, dy = (y - d.y) / h, l = Math.hypot(dx, dy), dt = lim(t - d.t, 1, 50); if (!l) return;
  /* ponto espurio: salto que mao nenhuma faz em tao pouco tempo. Espera o proximo ponto: se voltar, nunca existiu; se ficar la, so muda a referencia, sem girar */
  const teto = SALTO * Math.max(1, Math.min(dt, Math.max(16, J.dt * 1500)) / 16);
  if (l > teto && l > d.v * dt / 200 + .1) { if (d.sus && Math.hypot(x - d.sx, y - d.sy) / h < teto) { d.x = x; d.y = y; d.t = t; d.v = 0; d.sus = false; } else { d.sus = true; d.sx = x; d.sy = y; } return; }
  d.sus = false; let parte = 1; d.x = x; d.y = y; d.t = t;
  if (!d.livre) { const s = Math.hypot(x - d.x0, y - d.y0) / h; if (s <= MORTO) return; d.livre = true; parte = Math.min(1, (s - MORTO) / l); } // botao: apertar nao treme a mira; so o arraste de verdade gira
  d.v += (l / dt * 1000 - d.v) * (1 - Math.exp(-dt / 22)); d.and += l * parte;
  const r = .5 + .5 * Math.min(1, d.and / RAMPA), a = J.op.acelera ? lim((d.v - .35) / 2.65, 0, 1) : 0, g = parte * r * (1 + .7 * a * a * (3 - 2 * a)); C.gx += dx * g; C.gy += dy * g; C.fonte = 'toque';
}
function larga(id) { const d = ded.get(id); if (!d) return false; ded.delete(id); d.el?.classList.remove('ap'); solta('d' + id); if (d === joy) { joy = null; alavanca.on = false; alavanca.dx = alavanca.dy = C.x = C.z = 0; } return d; }
/* se o navegador esqueceu de avisar que um dedo saiu, a lista completa (e.touches) denuncia */
function concilia(l) { if (!ded.size) return; for (const id of ded.keys()) { let ha = false; for (let i = 0; i < l.length; i++) if (l[i].identifier === id) { ha = true; break; } if (!ha) larga(id); } }
const daPagina = t => !!t.target.closest?.('[data-livre]');
function inicio(e) { tToque = agora(); if (!C.ativa) return; concilia(e.touches); let nosso = false; for (const t of e.changedTouches) if (!daPagina(t)) { nosso = true; desce(t, e.timeStamp); if (!C.ativa) break; } if (nosso && e.cancelable) e.preventDefault(); }
function meio(e) {
  if (!C.ativa) return; let nosso = false; concilia(e.touches);
  for (const t of e.changedTouches) { const d = ded.get(t.identifier); if (!d) { nosso ||= !daPagina(t); continue; } nosso = true; const p = ponto(t); if (d === joy) anda(d, p.x, p.y); else if (d.olha) { const u = d.am?.[d.am.length - 1]; if (u && Math.abs(u.x - p.x) + Math.abs(u.y - p.y) < 1) for (const s of d.am) arrasta(d, s.x, s.y, s.t); else arrasta(d, p.x, p.y, e.timeStamp); d.am = null; } }
  if (nosso && e.cancelable) e.preventDefault();
}
function fim(e) { tToque = agora(); let nosso = false; for (const t of e.changedTouches) { const d = larga(t.identifier); if (!d) continue; nosso = true; if (e.type === 'touchend' && !d.el && e.timeStamp - d.t0 < 260 && Math.hypot(d.x - d.x0, d.y - d.y0) < T.h * .03) E.emit('toque-curto', { x: d.x, y: d.y }); } concilia(e.touches); if (nosso && C.ativa && e.cancelable) e.preventDefault(); }
const op = { passive: false }; T.app.addEventListener('touchstart', inicio, op); T.app.addEventListener('touchmove', meio, op); T.app.addEventListener('touchend', fim, op); T.app.addEventListener('touchcancel', fim, op);
/* pontos agrupados: entre dois quadros o aparelho pode ter lido o dedo 2 a 4 vezes. Os eventos de ponteiro guardam todos; com eles a aceleracao mede a velocidade real em qualquer fps */
if (window.PointerEvent && 'getCoalescedEvents' in PointerEvent.prototype) {
  T.app.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && C.ativa) { if (pontas.length > 9) pontas.shift(); pontas.push({ id: e.pointerId, x: e.clientX, y: e.clientY }); } }, { passive: true });
  T.app.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' || !C.ativa) return; for (const d of ded.values()) if (d.pid === e.pointerId) { if (!d.olha) return; const l = e.getCoalescedEvents(); d.am = l.length > 1 ? l.map(c => { const p = ponto(c); p.t = c.timeStamp; return p; }) : null; return; } }, { passive: true });
}
/* ===== soltar a forca ===== nada pode ficar preso */
function soltaBotoes() { for (const q of [...pres.keys()]) solta(q); for (const d of ded.values()) d.el?.classList.remove('ap'); const { x, z } = C; Object.assign(C, SOLTOS, PULSOS); if (joy) { C.x = x; C.z = z; } E.emit('controles-soltos'); }
export function limpa() { tec.clear(); for (const id of [...ded.keys()]) larga(id); pontas.length = 0; joy = null; alavanca.on = false; soltaBotoes(); }
export function ativa(v) { if (v === C.ativa) return; C.ativa = v; limpa(); if (!v && document.pointerLockElement) document.exitPointerLock(); }
document.addEventListener('visibilitychange', () => document.hidden && limpa()); document.addEventListener('freeze', limpa); addEventListener('blur', limpa); addEventListener('pagehide', limpa);
let ult = { g: T.girada, w: T.w, h: T.h }; E.on('tela', () => { if (T.girada !== ult.g || Math.abs(T.w - ult.w) > ult.w * .12 || Math.abs(T.h - ult.h) > ult.h * .2) limpa(); ult = { g: T.girada, w: T.w, h: T.h }; }); // girou o aparelho: os dedos mudaram de lugar
E.on('morte', d => { if (d.a === J.eu) soltaBotoes(); }); // o dedo da alavanca continua valendo se ainda estiver na tela
for (const n of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(n, e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); });
/* ===== teclado ===== */
const tec = new Set(), ANDA = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
const TECLA = { Space: 'pula', KeyR: 'recarrega', KeyG: 'granada', KeyF: 'inspeciona', KeyE: 'interage', KeyV: 'voz', KeyZ: 'marca', KeyC: 'agacha', KeyQ: 'troca', ShiftLeft: 'silencio', ShiftRight: 'silencio', Tab: 'placar', Digit1: 'arma0', Digit2: 'arma1', Digit3: 'arma2' }, FIRME = { ShiftLeft: 1, ShiftRight: 1, Tab: 1 };
addEventListener('keydown', e => { if (!C.ativa || e.target.closest?.('input,textarea') || e.ctrlKey || e.metaKey) return; const k = e.code; if (k === 'Escape') { if (!e.repeat) pausa(); return; } if (!ANDA[k] && !TECLA[k]) return; e.preventDefault(); if (e.repeat) return; if (ANDA[k]) tec.add(k); else aperta(k, TECLA[k], null, FIRME[k]); });
addEventListener('keyup', e => { if (e.key === 'Meta') { for (const k of [...tec]) tec.delete(k); return; } tec.delete(e.code); solta(e.code); });
/* ===== mouse ===== o primeiro clique so prende o ponteiro */
const cv = document.getElementById('tela'), BOTAO = ['atira', 'marca', 'mira']; let presa = false, semTrava = !cv.requestPointerLock;
T.app.addEventListener('mousedown', e => {
  if (!C.ativa || agora() - tToque < 900 || daPagina(e)) return; const el = e.target.closest?.('[data-b]'), q = 'rato' + e.button; if (el) return aperta(q, el.dataset.b, el);
  if (document.pointerLockElement !== cv && !semTrava) { try { cv.requestPointerLock()?.catch?.(() => { semTrava = true; }); } catch { semTrava = true; } return; } if (BOTAO[e.button]) aperta(q, BOTAO[e.button], null, true);
});
addEventListener('mouseup', e => solta('rato' + e.button)); document.addEventListener('pointerlockerror', () => { semTrava = true; });
addEventListener('mousemove', e => { if (!C.ativa || document.pointerLockElement !== cv || Math.abs(e.movementX) + Math.abs(e.movementY) > 700) return; C.gx += e.movementX * .45 / 390; C.gy += e.movementY * .45 / 390; C.fonte = 'rato'; });
T.app.addEventListener('wheel', e => { if (C.ativa && e.deltaY && !daPagina(e)) C.troca = e.deltaY > 0 ? 'prox' : 'ant'; }, { passive: true });
document.addEventListener('pointerlockchange', () => { const p = document.pointerLockElement === cv; if (presa && !p && C.ativa) pausa(); presa = p; }); // Esc solta o ponteiro sem mandar a tecla
/* ===== controle Bluetooth ===== (desenho padrao do navegador) */
const GP = { 0: 'pula', 1: 'agacha', 2: 'recarrega', 3: 'troca', 4: 'granada', 5: 'interage', 6: 'mira', 7: 'atira', 8: 'placar', 9: 'pausa', 10: 'silencio', 11: 'inspeciona', 12: 'marca', 13: 'voz', 14: 'arma1', 15: 'arma0' }, bt = {}; let haGp = false, movGp = false, movTec = false;
addEventListener('gamepadconnected', () => { haGp = true; }); addEventListener('gamepaddisconnected', () => { for (const i in GP) { bt[i] = false; solta('gp' + i); } if (movGp) { movGp = false; if (!joy) C.x = C.z = 0; } });
const curva = (x, y, zona, exp) => { const m = Math.hypot(x, y); return m < zona ? 0 : Math.pow(Math.min(1, (m - zona) / (.96 - zona)), exp) / m; };
function controle() {
  let g = null; for (const x of navigator.getGamepads?.() || []) if (x && x.connected && x.axes.length >= 4) { g = x; break; } if (!g) return;
  if (!joy) { const k = curva(g.axes[0], g.axes[1], .15, 1); if (k || movGp) { C.x = g.axes[0] * k; C.z = g.axes[1] * k; } movGp = !!k; }
  const k = curva(g.axes[2], g.axes[3], .1, 1.9); if (k) { C.gx += g.axes[2] * k * 2.3 * J.dt; C.gy += g.axes[3] * k * 1.6 * J.dt; C.fonte = 'controle'; }
  for (const i in GP) { const b = g.buttons[i], v = !!b && (b.pressed || b.value > .35); if (v && !bt[i]) aperta('gp' + i, GP[i], null, i === '6'); else if (!v && bt[i]) solta('gp' + i); bt[i] = v; }
}
/* chamado 1x por quadro antes do jogo */
export function lePassos() {
  if (!C.ativa) return; if (C.marca) C.marca = C.marca === 'nova';
  if (tec.size || movTec) { const f = (a, b) => tec.has(a) || tec.has(b) ? 1 : 0; if (!joy) { C.x = f('KeyD', 'ArrowRight') - f('KeyA', 'ArrowLeft'); C.z = f('KeyS', 'ArrowDown') - f('KeyW', 'ArrowUp'); } movTec = tec.size > 0; } if (haGp) controle();
}
export const gastou = () => { C.atirou = C.pula = C.recarrega = C.granada = C.inspeciona = false; C.troca = null; };
(J.mod ??= {}).Entrada = Entrada; // para os testes
