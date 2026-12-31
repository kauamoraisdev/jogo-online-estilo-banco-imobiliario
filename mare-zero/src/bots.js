/* Inteligencia dos inimigos e parceiros da maquina. Percebe (visao, som), anda pelo mapa, mira com erro humano, atira em rajadas, recua, joga granada. */
import { E, J, V, lim, ang, rnd, sorte, um } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { move, arma, olho, inimigo, troca, recarrega, temGranada } from './atores.js';
import { atira, lanca, enxerga, cegueira } from './combate.js';
import { Partida } from './partida.js';
export const NIVEIS = { facil: { reage: .75, gira: 3.2, erro: 5.2, foca: 1.1, raj: [2, 4], pausa: [.5, 1], cab: .05, vista: 32 }, medio: { reage: .42, gira: 5, erro: 3.2, foca: 1.9, raj: [3, 6], pausa: [.3, .65], cab: .14, vista: 45 }, dificil: { reage: .24, gira: 7.5, erro: 1.9, foca: 3, raj: [4, 9], pausa: [.18, .4], cab: .28, vista: 60 } };
const dA = V(), dB = V(); let vez = 0;
const cer = a => a.ia || (a.ia = { alvo: null, visto: -99, ultima: null, desde: 0, cam: null, ci: 0, est: 'ronda', prox: 0, erro: 5, ex: 0, ey: 0, lado: 1, tLado: 0, raj: 0, tRaj: 0, parado: 0, pp: V(), tpp: 0, alerta: null, tGran: J.t + rnd(5, 14), alt: 1.3 });
const ouve = (p, raio, por) => { for (const b of J.atores.values()) if (b.tipo === 'bot' && b.vivo && por !== b && inimigo(b, por) && b.pos.distanceTo(p) < raio) { const i = cer(b); if (!i.alvo) { i.alerta = p.clone().add(V(rnd(-2, 2), 0, rnd(-2, 2))); i.tAlerta = J.t; i.prox = Math.min(i.prox, J.t + rnd(.1, .4)); } } };
E.on('tiro', d => ouve(d.a.pos, ARMAS[d.arma].tipo === 'smg' ? 22 : 38, d.a)); E.on('passo', d => d.forca > .5 && ouve(d.a.pos, 9 * d.forca, d.a)); E.on('dano', d => { if (d.a.tipo === 'bot' && d.por && d.a.vivo) { const i = cer(d.a); i.alerta = d.por.pos.clone(); i.tAlerta = J.t; i.prox = 0; i.ferido = J.t; } }); E.on('renasce', d => { d.a.ia = null; });
export function ve(a, b, n) { if (cegueira(a) > .35) return 0; const o = olho(a, dA), d = o.distanceTo(b.pos); if (d > n.vista) return 0; const q = Math.abs(ang(Math.atan2(-(b.pos.x - a.pos.x), -(b.pos.z - a.pos.z)) - a.yaw)); if (q > (cer(a).alvo === b ? 1.7 : 1.05) && d > 2.5) return 0; olho(b, dB); if (enxerga(o, dB)) return 2; dB.y -= .45; return enxerga(o, dB) ? 1 : 0; }
function destino(a, i, p) { i.cam = Mundo.caminho(a.pos, p); i.ci = 1; i.dest = p; return !!i.cam; }
function pensa(a, i, n) {
  let m = null, md = 1e9; for (const b of J.atores.values()) if (b.vivo && inimigo(a, b) && J.t >= b.prote - .8) { const d = a.pos.distanceTo(b.pos) * (b === i.alvo ? .7 : 1); if (d < md && ve(a, b, n)) { md = d; m = b; } }
  if (m) { if (i.alvo !== m) { if (J.t - i.visto > 1.2 || !i.alvo) { i.desde = J.t; i.erro = n.erro * rnd(.8, 1.3); i.alt = Math.random() < n.cab ? 1.62 : rnd(1.05, 1.4); } i.alvo = m; } i.visto = J.t; i.ultima = m.pos.clone(); i.est = 'luta'; } else if (i.alvo && (J.t - i.visto > 1.1 || !i.alvo.vivo)) { const morto = !i.alvo.vivo; i.alvo = null; if (!morto && i.ultima && Math.random() < .75) { i.est = 'caca'; destino(a, i, i.ultima); } else { i.est = 'ronda'; i.cam = null; } }
  if (!i.alvo && i.alerta && J.t - i.tAlerta < 6) { i.est = 'caca'; destino(a, i, i.alerta); i.olha = i.alerta; i.alerta = null; }
  if (i.est !== 'luta' && (!i.cam || i.ci >= i.cam.length)) { i.est = 'ronda'; for (let k = 0; k < 4; k++) { const c = sorte(Mundo.cel), ini = [...J.atores.values()].filter(b => b.vivo && inimigo(a, b)), p = ini.length && Math.random() < .55 ? sorte(ini).pos.clone().add(V(rnd(-8, 8), 0, rnd(-8, 8))) : V(c.x, c.y, c.z); if (destino(a, i, p)) break; } }
  i.prox = J.t + rnd(.12, .22);
}
export function passoBots(dt) {
  if (!J.dono || Partida.fase !== 'jogando') return; const n = NIVEIS[Partida.nivel]; let pensou = 0;
  for (const a of J.atores.values()) { if (a.tipo !== 'bot' || !a.vivo) continue; const i = cer(a), w = ARMAS[a.arma]; if (J.t >= i.prox && pensou < 2) { pensou++; pensa(a, i, n); }
    const c = { x: 0, z: 0 }; let ty = a.yaw, tp = 0, gira = n.gira * .7; const b = i.alvo;
    if (b) { const d = a.pos.distanceTo(b.pos), foco = J.t - i.desde; i.erro = Math.max(.35, i.erro - n.foca * dt * (foco > n.reage ? 1 : 0)); const e = i.erro * Math.PI / 180 * Math.min(1, 6 / d + .35), mv = Math.min(1, b.vel.length() / 5); i.ex = Math.sin(J.t * 2.1 + a.pos.x) * e * (1 + mv * .8); i.ey = Math.sin(J.t * 1.7 + a.pos.z) * e * .6; const h = i.alt - .45 * b.ag; ty = Math.atan2(-(b.pos.x - a.pos.x), -(b.pos.z - a.pos.z)) + i.ex; tp = Math.atan2(b.pos.y + h - a.pos.y - 1.66 + .52 * a.ag, Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z)) + i.ey - a.recP * .7; gira = n.gira;
      if (J.t > i.tLado) { i.lado = sorte([-1, 1, 1, -1, 0]); i.tLado = J.t + rnd(.4, 1.3); i.agacha = Math.random() < .22 && d > 9; i.frente = d > (w.tipo === 'escopeta' ? 7 : w.tipo === 'smg' ? 11 : 24) ? -.8 : d < 5 && w.tipo !== 'escopeta' ? .6 : 0; } c.x = i.lado; c.z = a.vida < 35 || a.estado === 'recarregando' ? .9 : i.frente || 0; c.mira = d > 9 && w.tipo !== 'escopeta'; c.agacha = i.agacha; if (w.tipo === 'sniper') { c.x *= .3; c.z *= .3; }
      const certo = Math.abs(ang(ty - a.yaw)) < .09 + .5 / d, ve2 = J.t - i.visto < .35; if (foco > n.reage && certo && ve2) { if (i.raj <= 0 && J.t > i.tRaj) i.raj = um(n.raj[1] - n.raj[0] + 1) + n.raj[0]; }
      if (i.raj > 0 && ve2) { c.atira = c.atirou = J.t >= a.prox; } if (d > 8 && d < 24 && J.t > i.tGran && temGranada(a, 'frag') && Math.random() < dt * .25) { const g = a.pitch; a.pitch = lim(.12 + d * .016, 0, .7); lanca(a); a.pitch = g; i.tGran = J.t + rnd(12, 30); }
    } else {
      if (i.cam && i.ci < i.cam.length) { const p = i.cam[i.ci], dx = p.x - a.pos.x, dz = p.z - a.pos.z, l = Math.hypot(dx, dz); if (l < .45) i.ci++; else { const mundo = Math.atan2(-dx, -dz); const olha = i.est === 'caca' && i.olha && a.pos.distanceTo(i.olha) < 14 ? Math.atan2(-(i.olha.x - a.pos.x), -(i.olha.z - a.pos.z)) : mundo; ty = olha + Math.sin(J.t * .8 + a.pos.x * .2) * .22; const r = ang(mundo - a.yaw), v = i.est === 'caca' ? .75 : 1; c.x = -Math.sin(r) * v; c.z = -Math.cos(r) * v; } if (J.t - i.tpp > .7) { if (a.pos.distanceTo(i.pp) < .25) { i.travou = (i.travou || 0) + 1; c.pula = true; if (i.travou > 2) { i.cam = null; i.travou = 0; i.prox = 0; } } else i.travou = 0; i.pp.copy(a.pos); i.tpp = J.t; } }
      if (w.pente && a.mun[a.arma].pente < w.pente * .5) c.recarrega = true; i.raj = 0;
    }
    const m = a.mun[a.arma]; if (w.pente && m.pente + m.reserva === 0) troca(a, a.arma === a.kit[0] ? a.kit[1] : a.kit[2]);
    const dy = ang(ty - a.yaw), q = gira * dt; a.yaw += lim(dy * Math.min(1, dt * 14), -q, q); a.pitch += lim((tp - a.pitch) * Math.min(1, dt * 12), -q, q); const t0 = a.tTiro; move(a, c, dt); arma(a, c, dt, atira); if (a.tTiro !== t0 && --i.raj <= 0) i.tRaj = J.t + rnd(...n.pausa);
  }
}
