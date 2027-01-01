/* Camera: primeira pessoa, morte, assistir companheiro (Intervencao) e passeio do menu. Dono: mz-controles.
   REGRA: o centro da tela e SEMPRE a mira real (yaw+recY, pitch+recP). Balanco, pouso, tremor e coice visual so mexem em posicao e inclinacao (giro em torno do eixo da mira), nunca em para onde se olha.
   J.op.reduz desliga balanco, pouso, tremor, inclinacao e coice visual, sem tocar nas regras. J.op.tremor = true liga o tremor forte (padrao desligado).
   Camera.alvo = companheiro que estou assistindo (ou null) · Camera.proximoAlvo() troca · evento 'assiste' {a} quando muda. */
import { Quaternion } from 'three';
import { E, J, V, suave, lim, ang } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { olhoVis, passada } from './atores.js';
import { Partida } from './partida.js';
const VERT = .72, G2 = Math.PI / 360; // J.op.fov -> campo vertical; meio grau em radianos
const facil = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
/* mola criticamente amortecida, conta exata: igual em qualquer fps. T = instante do pico */
const mola = T => ({ x: 0, v: 0, w: 1 / T, bate(p) { this.v += p * Math.E * this.w; }, anda(dt) { const c = this.v + this.w * this.x, e = Math.exp(-this.w * dt); this.x = (this.x + c * dt) * e; this.v = (this.v - this.w * c * dt) * e; return this.x; }, zera() { this.x = this.v = 0; } });
export const Camera = {
  fov: 60, recP: 0, recY: 0, treme: 0, fase: 0, balanco: 0, inclina: 0, queda: mola(.085), rola: mola(.05), coice: mola(.03), morte: null, alvo: null,
  /* companheiros vivos, na ordem da lista. Nunca um adversario */
  vivos() { const e = J.eu, l = []; if (e && e.time >= 0) for (const b of J.atores.values()) if (b !== e && b.vivo && b.time === e.time) l.push(b); return l; },
  proximoAlvo() { const l = this.vivos(), i = l.indexOf(this.alvo); return poeAlvo(l.length ? l[(i + 1) % l.length] : null); },
  zera() { this.recP = this.recY = this.treme = this.balanco = this.inclina = 0; this.queda.zera(); this.rola.zera(); this.coice.zera(); this.morte = null; poeAlvo(null); }
};
function poeAlvo(b) { if (Camera.alvo !== b) { Camera.alvo = b; Camera.novo = true; Camera.tAlvo = J.t; E.emit('assiste', { a: b }); } return b; }
/* campo de visao e zoom que a mira pede agora; a sensibilidade usa a mesma conta, entao o alvo anda junto com o dedo em qualquer zoom */
const fovMira = a => J.op.fov + ((ARMAS[a.arma].miraFov || J.op.fov) - J.op.fov) * facil(a.ads);
export const zoomMira = a => a.ads > 0 ? Math.tan(fovMira(a) * VERT * G2) / Math.tan(J.op.fov * VERT * G2) : 1;
/* ===== impulsos ===== */
E.on('pouso', d => { if (d.a === J.eu && !J.op.reduz) { const q = Camera.queda; q.bate(-(.02 + .1 * d.forca)); q.v = Math.max(q.v, -.14 * Math.E * q.w); } });
E.on('dano', d => { if (d.a === J.eu) { Camera.treme = Math.max(Camera.treme, .35); if (!J.op.reduz) Camera.rola.bate((Math.random() < .5 ? -1 : 1) * .014); } });
E.on('explosao', d => { const l = J.camera.position.distanceTo(d.p); Camera.treme = Math.max(Camera.treme, lim(1.4 - l / 14, 0, 1.2)); });
E.on('tiro', d => { if (d.a !== J.eu || J.op.reduz) return; const w = ARMAS[d.arma], f = lim((w?.rec?.[0] || .5) / 1.6, .3, 1.5) * (1 - .55 * d.a.ads); Camera.coice.bate(.011 * f); Camera.rola.bate((Math.random() - .5) * .007 * f); });
E.on('morte', d => { if (d.a === J.eu) { Camera.morte = { t: J.t, p: J.camera.position.clone(), q: J.camera.quaternion.clone(), y: null, d: 0 }; } });
E.on('renasce', d => { if (d.a === J.eu) Camera.zera(); }); E.on('partida', d => { if (d.fase === 'contagem' || d.fase === 'parada') Camera.zera(); });
const assistindo = () => !!J.eu && !J.eu.vivo && !!Camera.alvo; E.on('toque-curto', () => assistindo() && Camera.proximoAlvo()); E.on('acao', d => { if (d.on && ['atira', 'pula', 'troca'].includes(d.b) && assistindo()) Camera.proximoAlvo(); });
/* ===== camera por fora sem atravessar parede ===== */
const p = V(), dir = V(), lado = V(), cima = V(), t = V(), t2 = new Quaternion(), LADOS = [[0, 0], [.17, 0], [-.17, 0], [0, .15], [0, -.15]];
/* quanto da para recuar de p na direcao dir (cinco raios: a camera tem largura) */
function folga(p, dir, max) { lado.set(dir.z, 0, -dir.x).normalize(); cima.crossVectors(dir, lado); let m = max; for (const [a, b] of LADOS) { const h = Mundo.raio(t.copy(p).addScaledVector(lado, a).addScaledVector(cima, b), dir, max + .25); if (h) m = Math.min(m, h.dist - .25); } return Math.max(0, m); }
const atras = (y, sobe) => dir.set(Math.sin(y) * Math.cos(sobe), Math.sin(sobe), Math.cos(y) * Math.cos(sobe));
function camMorte(c, a, dt) {
  const m = Camera.morte, k = J.t - m.t, s = J.op.reduz ? 1 : facil(k / .75); p.set(a.vis.x, a.vis.y + 1.1, a.vis.z);
  if (m.y === null) { let v = -9; for (const g of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) { const n = folga(p, atras(a.yaw + g, .36), 3.6) - Math.abs(g) * .35; if (n > v) { v = n; m.y = a.yaw + g; } } } // o lado com mais espaco
  atras(m.y + (J.op.reduz ? 0 : k * .1), .36); p.y = m.p.y + (p.y - m.p.y) * s; const f = folga(p, dir, 3.6); m.d = Math.min(f, J.op.reduz ? 3.6 : suave(m.d, 3.6, 3.4, dt)); c.position.copy(p).addScaledVector(dir, m.d); c.lookAt(a.vis.x, a.vis.y + .25, a.vis.z); if (s < 1) c.quaternion.slerpQuaternions(m.q, t2.copy(c.quaternion), s);
}
function camAlvo(c, b, dt) {
  const A = Camera; if (A.novo) { A.novo = false; A.ay = b.yaw; A.ap = b.pitch; A.ad = 9; } A.ay += ang(b.yaw - A.ay) * (1 - Math.exp(-9 * dt)); A.ap = suave(A.ap, b.pitch, 9, dt);
  olhoVis(b, p); p.y += .12; dir.set(Math.sin(A.ay) * .97 + Math.cos(A.ay) * .24, 0, Math.cos(A.ay) * .97 - Math.sin(A.ay) * .24).multiplyScalar(Math.cos(A.ap)); dir.y = -Math.sin(A.ap) + .12; dir.normalize(); const f = folga(p, dir, 2.3); A.ad = f < A.ad ? f : suave(A.ad, f, 5, dt); c.position.copy(p).addScaledVector(dir, A.ad); c.rotation.set(lim(A.ap, -1.4, 1.4), A.ay, 0, 'YXZ');
}
/* ===== por quadro ===== */
export function passoCamera(dt) {
  const c = J.camera, a = J.eu, A = Camera; if (!a || J.fase !== 'jogo') return;
  if (!a.vivo) {
    if (Partida.int && J.t - (A.morte ? A.morte.t : -9) > 2) { if (!A.alvo) A.proximoAlvo(); else if (A.alvo.vivo) A.tAlvo = J.t; else if (!J.atores.has(A.alvo.id) || J.t - A.tAlvo > 1) A.proximoAlvo(); } // 1 s no companheiro que caiu e passa para outro
    if (A.alvo) camAlvo(c, A.alvo, dt); else if (A.morte) camMorte(c, a, dt); A.fov = suave(A.fov, J.op.fov, 6, dt);
  } else {
    const parado = J.op.reduz, v = Math.hypot(a.vel.x, a.vel.z), and = a.chao ? lim(v / 5.3, 0, 1) : 0, solto = 1 - .9 * facil(a.ads);
    /* balanco preso ao passo de verdade: o mesmo contador que toca o som (a.passoD, a.pe). Embaixo logo depois do pe tocar, em cima no meio da passada */
    const certa = (a.pe ? 1 : 0) + a.passoD; A.fase += v * dt / passada(a, v) * (a.chao ? 1 : 0); let e = (certa - A.fase) % 2; if (e > 1) e -= 2; else if (e < -1) e += 2; A.fase += e * (1 - Math.exp(-14 * dt));
    A.balanco = suave(A.balanco, parado ? 0 : and, 8, dt); A.treme = suave(A.treme, 0, 5, dt); const vl = (a.vel.x * Math.cos(a.yaw) - a.vel.z * Math.sin(a.yaw)) / 5.3; A.inclina = suave(A.inclina, parado ? 0 : -vl * .012, 8, dt);
    const b = A.balanco * solto, s = Math.sin(Math.PI * A.fase), x = s * .014 * b, y = -Math.cos(Math.PI * 2 * (A.fase - .06)) * .015 * b + A.queda.anda(dt), z = A.coice.anda(dt), tr = parado ? 0 : A.treme * (J.op.tremor ? 2.6 : 1), n = J.t * 6.283, rola = A.rola.anda(dt);
    olhoVis(a, c.position); c.position.y += y + tr * .005 * Math.sin(n * 11.3); const cy = Math.cos(a.yaw), sy = Math.sin(a.yaw), xt = x + tr * .005 * Math.sin(n * 8.7 + 1); c.position.x += cy * xt; c.position.z -= sy * xt;
    /* o coice de regra (recP/recY) sobe de uma vez; aqui ele chega em ~40 ms e a volta parte de onde o tiro deixou. Recuo so ao longo do eixo da mira */
    A.recP = suave(A.recP, a.recP, 55, dt); A.recY = suave(A.recY, a.recY, 55, dt); const P = lim(a.pitch + A.recP, -1.54, 1.54), Y = a.yaw + A.recY; if (z > 1e-5) { c.position.x += Math.sin(Y) * Math.cos(P) * z; c.position.y -= Math.sin(P) * z; c.position.z += Math.cos(Y) * Math.cos(P) * z; }
    c.rotation.set(P, Y, parado ? 0 : A.inclina + s * .0022 * b + rola + tr * .006 * Math.sin(n * 9.6 + 2), 'YXZ'); A.fov = suave(A.fov, fovMira(a) * (a.corre && !parado ? 1.03 : 1), ARMAS[a.arma].luneta && a.ads > .9 ? 45 : 32, dt);
  }
  const f = A.fov * VERT; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); }
}
/* menu: o Patio ao amanhecer, com lugar para um soldado (telas/capa.js) no meio do espaco livre a direita dos botoes, em qualquer formato de tela */
export const CAPA = { x: -27.75, y: 0, z: 12.25, yaw: 0, fov: 34, dist: 2.45, alto: 1.3, lado: .36 };
let tCapa = -9, iCapa = 0; // a camera chega e se acomoda em ~1 s, sem segurar nenhum botao
export function camMenu(t) {
  const c = J.camera, q = CAPA, v = J.op.reduz ? 0 : 1; if (t - tCapa > .5) iCapa = t; tCapa = t; const chega = v * Math.exp(-(t - iCapa) * 3.2), a = v * Math.sin(t * .17) * .035, d = q.dist + v * Math.sin(t * .11) * .05 + chega * .55, l = q.lado * Math.tan(q.fov * Math.PI / 360) * c.aspect * d, y = q.yaw + a, s = Math.sin(y), k = Math.cos(y);
  c.position.set(q.x + s * d - k * l, q.y + q.alto + v * Math.sin(t * .23) * .012 + chega * .12, q.z + k * d + s * l); c.rotation.set(.015, y, 0, 'YXZ'); if (c.fov !== q.fov) { c.fov = q.fov; c.updateProjectionMatrix(); } J.capa?.(J.dt || .016);
}
(J.mod ??= {}).Camera = Camera; J.mod.passoCamera = passoCamera; // para os testes
