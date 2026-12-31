/* Arsenal: lista por classe, arma girando no dedo, numeros de verdade, escolher principal e secundaria. Dono: mz-menus.
   A arma 3D vem de Arma1p.vitrine(arma, skin) (mz-arte-armas) e e desenhada pelo UNICO renderizador do jogo: enquanto a tela esta aberta, J.palco troca o desenho do mapa pelo da arma. Sem modelo, fica a silhueta. */
import * as THREE from 'three';
import { E, J, lim, salvaOp } from './base.js';
import { ARMAS, CLASSES, PRIMARIAS, SECUNDARIAS } from './config.js';
import { daArma, podeUsar } from './catalogo.js';
import { T, ponto } from './tela.js';
import { Partida } from './partida.js';
import { Treino } from './treino.js';
import { Arma1p } from './arma1p.js';
import { el } from './util.js';
import { Nav, registra, rolavel } from './telas/nav.js';
import { bt, moldura, col, sil, toca, virg } from './telas/pecas.js';
import { arma1, arma2, equipa, Volta } from './telas/fluxo.js';
const UM = { fuzil: 'Fuzil', smg: 'SMG', escopeta: 'Escopeta', precisao: 'Precisão', apoio: 'Apoio', pistola: 'Pistola', faca: 'Faca' };
const TODAS = CLASSES.flatMap(([c]) => Object.keys(ARMAS).filter(k => ARMAS[k].classe === c)), max = f => Math.max(...TODAS.map(k => f(ARMAS[k]) || 0));
/* ===== numeros ===== todos saem de config.js, os mesmos que a partida usa. b = tamanho da barra (0 a 1), sempre maior = mais */
const D = w => w.dano * (w.chumbos || 1), MD = 115, MC = max(w => w.cad), MP = max(w => w.pente), MQ = max(w => w.queda?.[0]);
export function numeros(k) {
  const w = ARMAS[k]; if (w.tipo === 'faca') return [['Dano', w.dano, w.dano / MD], ['Pelas costas', w.costas, 1], ['Alcance', virg(w.alcance) + ' m', w.alcance / MQ], ['Golpes por minuto', w.cad, w.cad / MC]];
  const rec = w.umPorUm ? virg(w.cartucho) + ' s cada' : virg(w.rec1) + ' s', t = w.umPorUm ? w.cartucho * w.pente : w.rec1; return [['Dano no corpo', w.chumbos > 1 ? w.chumbos + ' x ' + w.dano : w.dano, Math.min(1, D(w) / MD)], ['Dano na cabeça', w.chumbos > 1 ? w.chumbos + ' x ' + Math.round(w.dano * w.cab) : Math.round(w.dano * w.cab), Math.min(1, D(w) * w.cab / 345)], ['Tiros por minuto', w.cad, w.cad / MC], ['Dano cheio até', w.queda[0] + ' m', w.queda[0] / MQ], ['Recarga', rec, lim(1.4 / t, .08, 1)], ['Pente', w.pente, w.pente / MP]];
}
/* ===== palco 3D ===== */
let cena = null, fundo, cam, luz, giro, obj = null, pedido = 0, caixa = null, yaw = 0, pit = 0, vy = 0, dedo = null, alt = 0;
function monta() { cena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 2, .05, 20); luz = new THREE.DirectionalLight('#fff4e2', 2.8); luz.position.set(-.8, 3, .8); cena.add(luz, luz.target, new THREE.HemisphereLight('#cfe3ea', '#3a4a50', 1.6)); giro = new THREE.Group(); cena.add(giro);
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, '#3f6470'); d.addColorStop(.4, '#264650'); d.addColorStop(.72, '#132932'); d.addColorStop(1, '#0c1c23'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  fundo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, depthWrite: false, depthTest: false, toneMapped: false })); fundo.renderOrder = -1; cena.add(fundo); } // luz de estudio atras da arma: opaca, para ser desenhada antes dela
function larga() { pedido++; if (obj) { giro.remove(obj); (Arma1p.vitrineFim || (o => o.userData.solta?.()))(obj); obj = null; } }
async function poe(k, cx) {
  larga(); const n = pedido; cx.classList.remove('viva'); if (!Arma1p.vitrine) return; try { const o = await Arma1p.vitrine(k, J.op.skins?.[k] || null); if (n !== pedido) return (Arma1p.vitrineFim || (x => x.userData?.solta?.()))(o); if (!o) return;
    if (!cena) monta(); o.traverse(m => m.geometry?.computeBoundingBox()); /* a caixa que vem do arquivo esta na escala comprimida */ const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()); o.position.sub(c); o.userData.estudio?.({ sol: 1, amb: [[.28, .33, .37], [.15, .19, .23], [1.25, 1.29, 1.35], [.04, .05, .06], [.25, .27, .29], [.32, .44, .54]] }); obj = o; giro.add(o); caixa = t; yaw = -Math.PI / 2 - .35; pit = .1; vy = 0; cx.classList.add('viva'); } catch (e) { console.warn('vitrine', k, e.message); }
}
function palco(dt) {
  const r = J.render; if (!cena) monta(); if (!dedo && obj) { yaw += vy * dt; vy *= Math.exp(-dt * 3); if (!J.op.reduz && Math.abs(vy) < .05) { alt += dt; yaw += Math.cos(alt * .5) * .12 * dt; } } r.info.reset(); r.setRenderTarget(null); r.setClearColor('#0c1c23', 1); r.setScissorTest(false); r.setViewport(0, 0, T.w, T.h); r.clear(); const q = zona; if (!obj || !q || q.w < 10) return;
  giro.rotation.set(pit, yaw, 0, 'XYZ'); cam.aspect = q.w / q.h; const f = Math.tan(cam.fov * Math.PI / 360), larg = Math.hypot(caixa.z, caixa.x), a = Math.max(caixa.y * 1.25 / 2 / f, larg * 1.1 / 2 / (f * cam.aspect)) + .15; cam.position.set(0, 0, a); cam.lookAt(0, 0, 0); fundo.scale.set(a * 2 * f * cam.aspect, a * 2 * f, 1); cam.updateProjectionMatrix(); r.setViewport(q.x, T.h - q.y - q.h, q.w, q.h); r.render(cena, cam); r.setViewport(0, 0, T.w, T.h);
}
let zona = null; const mede = e => { let x = 0, y = 0; for (let p = e; p && p !== T.app; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; } zona = { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
registra('arsenal', (arg, est) => {
  const k = est.k ||= arma1(), w = ARMAS[k], v = SECUNDARIAS.includes(k) ? 1 : 0, faca = w.classe === 'faca', uso = faca || k === (v ? arma2() : arma1()), jogo = J.fase === 'jogo', { s, c } = moldura('Arsenal', { cls: 'ars' }), l = rolavel(el('div', 'lst'));
  for (const [cl, n] of CLASSES) { l.append(el('h4', '', n)); for (const x of TODAS) if (ARMAS[x].classe === cl) { const b = el('button', 'arm' + (x === k ? ' on' : '')), u = x === arma1() ? 'Principal' : x === arma2() ? 'Secundária' : ''; b.innerHTML = sil(x); b.append(el('b', '', ARMAS[x].nome)); if (u) { b.append(el('small', '', u)); b.classList.add('c-uso'); } b.setAttribute('aria-pressed', x === k); l.append(toca(b, () => { if (est.k === x) return; E.emit('clique'); est.k = x; Nav.refaz(); })); } }
  const vt = el('div', 'vit'); vt.innerHTML = sil(k); vt.setAttribute('role', 'img'); vt.setAttribute('aria-label', w.nome); vt.addEventListener('pointerdown', e => { const p = ponto(e); dedo = { id: e.pointerId, x: p.x, y: p.y, t: e.timeStamp }; vy = 0; try { vt.setPointerCapture(e.pointerId); } catch {} }); vt.addEventListener('pointermove', e => { if (dedo?.id !== e.pointerId) return; const p = ponto(e), dx = (p.x - dedo.x) * .009, dt = Math.max(1, e.timeStamp - dedo.t) / 1000; yaw += dx; pit = lim(pit + (p.y - dedo.y) * .006, -.7, .7); vy = vy * .5 + dx / dt * .5; dedo = { id: dedo.id, x: p.x, y: p.y, t: e.timeStamp }; }); for (const n of ['pointerup', 'pointercancel']) vt.addEventListener(n, e => { if (dedo?.id === e.pointerId) { if (e.timeStamp - dedo.t > 90) vy = 0; dedo = null; } });
  const nm = el('div', 'nums'); for (const [a, b, z] of numeros(k)) { const d = el('div'), i = el('i'), m = el('u'); m.style.width = Math.round(z * 100) + '%'; i.append(m); d.append(el('small', '', a), el('b', '', b), i); nm.append(d); }
  /* colecoes: so o que ja existe pintado. Nao muda nenhum numero */
  const pin = daArma(k).filter(podeUsar), sk = J.op.skins?.[k] || '', cs = pin.length ? el('div', 'cols') : null; if (cs) for (const [id, t] of [['', 'Original'], ...pin.map(i => [i.id, faca ? i.modelo : i.nomeColecao])]) { const b = el('button', id === sk ? 'on' : '', t); b.setAttribute('aria-pressed', id === sk); cs.append(toca(b, () => { E.emit('clique'); J.op.skins = { ...J.op.skins, [k]: id }; if (!id) delete J.op.skins[k]; salvaOp(); Nav.refaz(); })); }
  const pe = el('footer', 'pe'), nota = jogo && !faca && Partida.int ? 'Na Intervenção você compra a arma a cada rodada.' : jogo && !faca && Partida.modo !== 'treino' ? 'A troca vale quando você voltar.' : faca ? 'A faca está sempre com você.' : ''; if (nota) pe.append(el('p', 'nota', nota)); pe.append(el('i', 'vao')); if (!jogo && !J.online) pe.append(bt('Testar no treino', () => { Volta.pilha = Nav.pilha.slice(); Treino.exercicio('fixos', { nivel: 'medio', arma: k }); }, '', { cheia: true }));
  if (!faca) { const b = bt(uso ? 'Em uso' : v ? 'Usar como secundária' : 'Usar como principal', () => { equipa(k); salvaOp(); Nav.refaz(); }, uso ? 'uso' : 'pri'); b.disabled = uso; pe.append(b); }
  c.append(l, col('lado', col('cab-a', el('h3', '', w.nome), el('span', '', UM[w.classe] + (w.sup ? ', com silenciador' : '') + (w.luneta ? ', com luneta' : ''))), vt, cs, nm, pe)); const re = () => mede(vt); let ro = null;
  return { el: s, classe: 'palco', pronto() { re(); ro = window.ResizeObserver && new ResizeObserver(re); ro?.observe(vt); J.palco = palco; if (!est.novo) { est.novo = true; l.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); } poe(k, vt); }, sai() { ro?.disconnect(); J.palco = null; dedo = null; larga(); } };
});
