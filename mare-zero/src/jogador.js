/* Liga os controles ao meu soldado: olhar, ajuda de mira no toque, trocar arma, granada. */
import { E, J, V, lim, ang, toque } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { T } from './tela.js';
import { C, gastou } from './entrada.js';
import { move, arma, olho, miraDir, inimigo, troca, paraInspecao, cancelaRecarga } from './atores.js';
import { atira, lanca } from './combate.js';
import { Partida } from './partida.js';
const o = V(), d = V(), q = V();
/* alvo perto do centro da mira: puxa de leve e freia o olhar (so no toque) */
function ajuda(a, dt) { let m = null, mf = 1; olho(a, o); miraDir(a, d); const abre = .07 + .05 * a.ads; for (const b of J.atores.values()) { if (!b.vivo || !inimigo(a, b)) continue; q.set(b.pos.x, b.pos.y + 1.3 - .5 * b.ag, b.pos.z).sub(o); const l = q.length(); if (l > 48) continue; q.divideScalar(l); const e = Math.acos(lim(q.dot(d), -1, 1)), lar = abre + .32 / l; if (e < lar && e / lar < mf && Mundo.visivel(o, olho(b))) { mf = e / lar; m = { b, l, e }; } } return m && { ...m, f: 1 - mf }; }
/* por QUADRO: olhar responde na hora, sem esperar o relogio fixo */
export function olhar(dt) {
  const a = J.eu; if (!a || !a.vivo || Partida.fase === 'fim' || Partida.fase === 'parada') { C.gx = C.gy = 0; return; }
  const w = ARMAS[a.arma], zoom = 1 + ((w.miraFov || J.op.fov) / J.op.fov - 1) * a.ads; let k = .0056 / T.u * J.op.sens * zoom * (1 + (J.op.sensMira / .75 - 1) * a.ads); const aj = toque && J.op.ajuda && w.pente ? ajuda(a, dt) : null; if (aj) { k *= 1 - .42 * aj.f; if ((Math.abs(C.x) + Math.abs(C.z) > .2 || C.gx || C.atira) && aj.f > .15) { const y = ang(Math.atan2(-(aj.b.pos.x - a.pos.x), -(aj.b.pos.z - a.pos.z)) - a.yaw - a.recY), f = Math.min(1, dt * (1.5 + 1.6 * a.ads) * aj.f); a.yaw += lim(y * f, -dt * .55, dt * .55); } }
  a.yaw -= C.gx * k; let dy = -C.gy * k * J.op.sensY * (J.op.inverte ? -1 : 1); if (dy < 0 && a.recP > 0) { const g = Math.min(a.recP, -dy); a.recP -= g; dy += g; } a.pitch = lim(a.pitch + dy, -1.45, 1.45); a.gx = C.gx * k; a.gy = C.gy * k; C.gx = C.gy = 0;
}
/* por PASSO do relogio fixo */
export function passoJogador(dt) {
  const a = J.eu; if (!a) return gastou(); if (!a.vivo || Partida.fase === 'fim' || Partida.fase === 'parada') { C.mira = false; return gastou(); }
  const w = ARMAS[a.arma], jog = Partida.fase === 'jogando', c = { x: jog ? C.x : 0, z: jog ? C.z : 0, pula: jog && C.pula, agacha: C.agacha, mira: C.mira, atira: jog && C.atira, atirou: jog && C.atirou, recarrega: C.recarrega, inspeciona: C.inspeciona }; if (c.pula && a.agachado) { C.agacha = false; c.agacha = false; c.pula = false; }
  if (C.mira && a.estado === 'recarregando') C.mira = c.mira = false;
  if (C.troca !== null) { const n = a.kit.length, i = a.kit.indexOf(a.arma), j = C.troca === 'prox' ? (i + 1) % n : C.troca === 'ant' ? (i + n - 1) % n : C.troca; if (a.kit[j]) troca(a, a.kit[j]); }
  if (C.granada && a.granadas > 0 && jog && J.t >= a.pronto) { paraInspecao(a); cancelaRecarga(a); lanca(a); a.pronto = Math.max(a.pronto, J.t + .75); }
  move(a, c, dt); arma(a, c, dt, atira); if (!w.miraFov) C.mira = false; gastou();
}
E.on('troca', x => { if (x.a === J.eu) C.mira = false; }); E.on('renasce', x => { if (x.a === J.eu) { C.agacha = false; C.mira = false; } });
