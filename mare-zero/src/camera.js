/* Camera em primeira pessoa (balanco, coice, queda, dano) e camera de morte. Dono: animacao 1. */
import { E, J, V, suave, lim, ang } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { olhoVis } from './atores.js';
import { Partida } from './partida.js';
export const Cam = { fov: 60, treme: 0, passo: 0, balanco: 0, queda: 0, rola: 0, coice: 0, morte: null };
E.on('pouso', d => { if (d.a === J.eu) Cam.queda = -.09 * d.forca; }); E.on('dano', d => { if (d.a === J.eu) { Cam.treme = Math.max(Cam.treme, .35); Cam.rola += (Math.random() - .5) * .05; } }); E.on('explosao', d => { const l = J.camera.position.distanceTo(d.p); Cam.treme = Math.max(Cam.treme, lim(1.4 - l / 14, 0, 1.2)); }); E.on('tiro', d => { if (d.a === J.eu) Cam.coice = 1; }); E.on('morte', d => { if (d.a === J.eu) Cam.morte = { t: J.t, por: d.por, p: J.camera.position.clone() }; }); E.on('renasce', d => { if (d.a === J.eu) Cam.morte = null; });
const p = V(), q = V();
export function passoCamera(dt) {
  const c = J.camera, a = J.eu; if (!a || J.fase !== 'jogo') return; if (!a.vivo && Cam.morte) { const m = Cam.morte, k = J.t - m.t; p.set(a.vis.x, a.vis.y + 1.1, a.vis.z); const y = a.yaw + k * .25, h = Mundo.raio(p, q.set(Math.sin(y), .42, Math.cos(y)).normalize(), 3.4); p.addScaledVector(q, (h ? h.dist - .25 : 3.2) * Math.min(1, k * 1.6 + .15)); c.position.lerp(p, 1 - Math.exp(-7 * dt)); c.lookAt(a.pos.x, a.pos.y + .5, a.pos.z); Cam.fov = suave(Cam.fov, J.op.fov, 6, dt); }
  else { const v = Math.hypot(a.vel.x, a.vel.z), and = a.chao ? lim(v / 5.3, 0, 1) : 0; Cam.balanco = suave(Cam.balanco, and, 9, dt); Cam.passo += dt * (a.corre ? 10.4 : 8.2) * (and > .1 ? 1 : 0); Cam.queda = suave(Cam.queda, 0, 8, dt); Cam.treme = suave(Cam.treme, 0, 5, dt); Cam.coice = suave(Cam.coice, 0, 16, dt); const lado = (a.vel.x * Math.cos(a.yaw) - a.vel.z * Math.sin(a.yaw)) / 5.3; Cam.rola = suave(Cam.rola, -lado * .012, 8, dt); const b = Cam.balanco * (1 - .8 * a.ads), tr = Cam.treme; olhoVis(a, c.position); c.position.y += Math.sin(Cam.passo * 2) * .022 * b + Cam.queda; c.position.x += Math.cos(a.yaw) * Math.sin(Cam.passo) * .016 * b; c.position.z -= Math.sin(a.yaw) * Math.sin(Cam.passo) * .016 * b; c.rotation.set(lim(a.pitch + a.recP, -1.54, 1.54) + (Math.random() - .5) * tr * .03, a.yaw + a.recY + (Math.random() - .5) * tr * .03, Cam.rola + (Math.random() - .5) * tr * .02, 'YXZ'); const w = ARMAS[a.arma], alvo = J.op.fov * (a.corre ? 1.04 : 1) + ((w.miraFov || J.op.fov) - J.op.fov) * a.ads; Cam.fov = suave(Cam.fov, alvo, w.luneta && a.ads > .9 ? 40 : 18, dt); }
  const f = Cam.fov * .72; if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); }
}
/* passeio do menu */
export function camMenu(t) { const c = J.camera, m = Mundo.dados?.menu; if (m) { const s = Math.sin(t * .12) * .5; c.position.set(m[0] + Math.cos(m[3]) * s * 2, m[1] + Math.sin(t * .2) * .08, m[2] - Math.sin(m[3]) * s * 2); c.rotation.set(m[4] || 0, m[3] + s * .12, 0, 'YXZ'); } else { c.position.set(Math.sin(t * .05) * 22, 7, Math.cos(t * .05) * 17); c.lookAt(0, 1.4, 0); } if (c.fov !== 46) { c.fov = 46; c.updateProjectionMatrix(); } }
