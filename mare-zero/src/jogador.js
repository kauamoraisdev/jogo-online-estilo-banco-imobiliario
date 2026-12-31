/* Liga os controles ao meu soldado: olhar (toque, mouse, controle, giroscopio), ajuda de mira no toque, andar, pular, trocar arma. Dono: mz-controles.
   Opcoes usadas (J.op): sens, sensY, sensMira, sensLuneta (.75 = mesma sensacao da visao normal, descontado o zoom), sensGiro, acelera, inverte, segura{mira,agacha}, ajuda, giro. */
import { E, J, V, lim, ang } from './base.js';
import { ARMAS } from './config.js';
import { Mundo } from './mundo.js';
import { C, gastou, Entrada } from './entrada.js';
import { move, arma, olho, miraDir, inimigo, troca } from './atores.js';
import { atira, bloqueia, cegueira } from './combate.js';
import { Partida } from './partida.js';
import { Camera, zoomMira } from './camera.js';
import { Giro } from './giro.js';
const GIRO_TELA = 2.184; // radianos para arrastar o dedo uma altura inteira de tela, com sensibilidade 1
const o = V(), d = V(), q = V(), ob = V();
/* ===== ajuda de mira ===== so no toque; so freia o dedo perto do alvo e acompanha de leve quem ja esta mexendo. Nunca atira, nunca puxa para a cabeca, nunca enxerga por parede ou fumaca */
const AJ = { f: 0, y: 0, b: null, t: 0 };
function ajuda(a, dt) {
  AJ.f = 0; const w = ARMAS[a.arma]; if (C.fonte !== 'toque' || !J.op.ajuda || !w.pente || (w.luneta && a.ads > .4) || Partida.fase !== 'jogando' || cegueira(a) > .5) { AJ.b = null; return; }
  let m = null, mf = 1; olho(a, o); miraDir(a, d); const abre = .055 + .04 * a.ads;
  for (const b of J.atores.values()) { if (!b.vivo || !inimigo(a, b)) continue; q.set(b.pos.x, b.pos.y + 1.3 - .5 * b.ag, b.pos.z).sub(o); const l = q.length(); if (l > 45 || l < .5) continue; const e = Math.acos(lim(q.dot(d) / l, -1, 1)), f = e / (abre + .3 / l); if (f < mf && Mundo.visivel(o, olho(b, ob)) && !bloqueia(o, ob)) { mf = f; m = b; } }
  if (m !== AJ.b) { AJ.b = m; AJ.t = 0; } if (!m) return; AJ.t += dt; AJ.f = (1 - mf) * lim((AJ.t - .1) / .15, 0, 1); /* espera 0,1 s: a ajuda nao pode avisar antes do olho */ AJ.y = ang(Math.atan2(a.pos.x - m.pos.x, a.pos.z - m.pos.z) - a.yaw - a.recY);
}
/* gira a visao. Puxar contra o coice gasta primeiro o coice que ia voltar sozinho, senao a mira passaria do ponto depois da rajada */
function gira(a, y, p) {
  a.gx = -y; a.gy = -p; if (p < 0 && a.recP > 0) { const g = Math.min(a.recP, -p); a.recP -= g; p += g; Camera.recP -= g; } if (y * a.recY < 0) { const g = Math.min(Math.abs(a.recY), Math.abs(y)) * Math.sign(y); a.recY += g; y -= g; Camera.recY += g; }
  a.yaw += y; a.pitch = lim(a.pitch + p, -1.45, 1.45);
}
/* por QUADRO: olhar responde na hora, sem esperar o relogio fixo */
export function olhar(dt) {
  const a = J.eu; if (!a || !a.vivo || Partida.fase === 'fim' || Partida.fase === 'parada') { C.gx = C.gy = 0; return; }
  const w = ARMAS[a.arma], z = zoomMira(a), s = (w.luneta ? J.op.sensLuneta : J.op.sensMira) ?? .75; let k = GIRO_TELA * J.op.sens * z * (1 + (s / .75 - 1) * a.ads); ajuda(a, dt);
  if (AJ.f > 0) { const foge = C.gx * AJ.y > 0; k *= 1 - (foge ? .12 : .34) * AJ.f; if (!foge && AJ.f > .15 && (Math.abs(C.x) + Math.abs(C.z) > .2 || C.gx)) { const m = dt * .35; a.yaw += lim(AJ.y * Math.min(1, dt * (1 + 1.2 * a.ads) * AJ.f), -m, m); } }
  Giro.passo(dt, a); gira(a, -C.gx * k + Giro.y * z, -C.gy * k * J.op.sensY * (J.op.inverte ? -1 : 1) + Giro.p * z); C.gx = C.gy = 0;
}
/* ===== por PASSO do relogio fixo ===== */
const c = { x: 0, z: 0, pula: false, agacha: false, mira: false, silencio: false, atira: false, atirou: false, recarrega: false, inspeciona: false, granada: false, seguraGranada: false };
const PULO = .1, BORDA = .1; let tPula = -9; // memoria do toque de pular e tolerancia depois de sair da borda (s)
/* 'prox' e 'ant' pulam vaga vazia; vaga vazia escolhida nao faz nada */
function escolhe(a) { const n = a.kit.length, p = C.troca === 'prox' ? 1 : C.troca === 'ant' ? n - 1 : 0; if (!p) return a.kit[C.troca]; let i = Math.max(0, a.kit.indexOf(a.arma)); for (let k = 1; k < n; k++) { i = (i + p) % n; if (a.kit[i]) return a.kit[i]; } }
/* ativando ou interrompendo (ou prestes a comecar neste passo): maos ocupadas. O direcional nao cancela, so soltar o botao */
const ocupado = a => Partida.ocupado(a) || (C.interage && a.chao && Partida.int && !Partida.int.acao && !!Partida.int.opcao(a));
export function passoJogador(dt) {
  const a = J.eu, f = Partida.fase; if (!a) return gastou(); if (!a.vivo || f === 'fim' || f === 'parada') { if (!Entrada.segurando('mira')) C.mira = false; tPula = -9; return gastou(); }
  const oc = ocupado(a), anda = !oc && (f === 'jogando' || f === 'intervalo'), fogo = !oc && f === 'jogando';
  if (C.pula && anda) { if (a.agachado) C.agacha = false; else tPula = J.t; } // agachado, o botao de pular levanta
  const quer = anda && J.t - tPula < PULO; if (quer && !a.chao && a.tAr < BORDA && J.t - (a.tPulo ?? -9) > .35) a.chao = true;
  c.x = anda ? C.x : 0; c.z = anda ? C.z : 0; c.pula = quer; c.agacha = C.agacha; c.mira = C.mira && !oc; c.silencio = C.silencio; c.atira = fogo && C.atira; c.atirou = fogo && C.atirou; c.recarrega = !oc && C.recarrega; c.inspeciona = !oc && C.inspeciona; c.granada = fogo && C.granada; c.seguraGranada = fogo && C.granadaSeg;
  if (C.troca !== null && !oc) { const k = escolhe(a); if (k && k !== a.arma) troca(a, k); }
  const t0 = a.tPulo; move(a, c, dt); if (a.tPulo !== t0) tPula = -9; arma(a, c, dt, atira); if (!ARMAS[a.arma].miraFov && !Entrada.segurando('mira')) C.mira = false; gastou();
}
/* recarregar e trocar desligam a mira alternada; quem esta segurando o botao volta a mirar sozinho. Tocar em mirar durante a recarga fica valendo para quando ela acabar */
const desmira = x => { if (x.a === J.eu && !Entrada.segurando('mira')) C.mira = false; }; E.on('troca', desmira); E.on('recarga', desmira);
E.on('renasce', x => { if (x.a === J.eu) { C.agacha = false; C.mira = false; tPula = -9; AJ.b = null; } }); 
/* soltou tudo a forca (pausa, ligacao, troca de aba): o que estava guardado para o proximo passo tambem morre, senao um toque antes da pausa viraria tiro na volta */
E.on('controles-soltos', () => { tPula = -9; const a = J.eu; if (a) a.filaTiro = a.filaRec = a.filaGran = -1; });
(J.mod ??= {}).olhar = olhar; J.mod.AJ = AJ; // para os testes
