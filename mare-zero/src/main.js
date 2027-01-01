import './tela.js';
import { E, J } from './base.js';
import { Render } from './render.js';
import { Mundo } from './mundo.js';
import { Partida } from './partida.js';
import * as Combate from './combate.js';
import * as Bots from './bots.js';
const { passoBots } = Bots;
import { passoJogador, olhar } from './jogador.js';
import { PASSO } from './config.js';
import { passoCamera, camMenu } from './camera.js';
import { lePassos, C } from './entrada.js';
import { Luz } from './luz.js';
import { Mapa } from './mapa.js';
import { Corpo } from './corpo.js';
import { Arma1p } from './arma1p.js';
import { Efeitos } from './efeitos.js';
import { Som } from './som.js';
import { Ambiente } from './ambiente.js';
import { Rede } from './rede.js';
import { Desempenho } from './desempenho.js';
import * as Hud from './hud.js';
import { Treino } from './treino.js';
import { Eco } from './eco.js';
const { passoHud } = Hud;
import { inicio, solo, entra, parado } from './menu.js';
const barra = document.querySelector('#carga i'), prog = v => { tProg = performance.now(); barra.style.transform = 'scaleX(' + Math.min(1, v) + ')'; }; let tProg = 0;
let ant = 0, acum = 0, par = 0;
/* um passo do relogio fixo (config PASSO). Bots e granadas andam a cada 2 passos. */
export function simula() {
  J.t += PASSO; J.n = (J.n || 0) + 1; for (const a of J.atores.values()) a.ant0.copy(a.pos); if (J.eu) J.eu.quer = !!C.interage && J.eu.vivo; passoJogador(PASSO); if ((par ^= 1)) { passoBots(PASSO * 2); Combate.passoCombate(PASSO * 2); } Partida.passo(PASSO);
}
function quadro(t) {
  requestAnimationFrame(quadro); t /= 1000; const bruto = t - ant; const mx = J.fase === 'menu' && !J.palco && !J.medindo ? 30 : Desempenho.teto; /* menu parado: 30 por segundo, poupa bateria e calor */ if (bruto <= 0 || (mx && bruto < 1 / mx - .002)) return; ant = t; const dt = J.dt = Math.min(bruto, .1); J.quadro++; if (Render.perdeu) return; const p = parado();
  if (!p) { lePassos(); if (J.fase === 'jogo') { olhar(dt); acum = Math.min(acum + dt, .1); while (acum >= PASSO) { acum -= PASSO; simula(); } const f = acum / PASSO; Rede.passo(dt); for (const a of J.atores.values()) a.tipo === 'remoto' || a.pos.distanceToSquared(a.ant0) > 1 ? a.vis.copy(a.pos) : a.vis.lerpVectors(a.ant0, a.pos, f); passoCamera(dt); } else { J.t += dt; camMenu(J.t); Rede.passo(dt); } Corpo.passo(dt); Arma1p.passo(dt); Efeitos.passo(dt); }
  Som.passo(dt); Ambiente.passo(dt); passoHud(dt); Luz.passo(dt); Mapa.passo(dt); Render.passo(dt); Desempenho.passo(bruto); J.palco ? J.palco(dt) : Render.desenha();
}
/* se a aba ficar escondida o dono da sala continua mandando estado (o navegador deixa 1x por segundo) */
setInterval(() => { if (document.hidden && J.online && J.fase === 'jogo') { const n = performance.now() / 1000; let k = Math.min(20, Math.floor((n - (J.oculto || n)) / .05)); J.oculto = n; k *= 6; while (k-- > 0) simula(); Rede.passo(.05); } else J.oculto = performance.now() / 1000; }, 500);
async function abre() {
  /* internet lenta: avisa, para ninguem achar que travou */
  const lento = setInterval(() => { const p = document.querySelector('#carga p'); if (p && performance.now() - tProg > 15000 && !p.dataset.erro) { p.dataset.erro = 1; p.style.opacity = 1; p.textContent = 'A internet está lenta. Continuo baixando, não precisa fechar.'; } }, 1000);
  try { await Render.inicia(); prog(.05); await Mundo.carrega(v => prog(.05 + v * .55)); J.cena.add(Mundo.grupo); await Render.ambiente(); await Luz.inicia(); prog(.65); await Promise.all([Corpo.inicia(), Arma1p.inicia(), Efeitos.inicia(), Som.inicia(), Ambiente.inicia()].map(p => p.then(() => prog(.65 + (abre.n = (abre.n || 0) + 1) * .06)))); await Desempenho.inicia(); prog(1); }
  catch (e) { console.error(e); const c = document.querySelector('#carga'), av = c.querySelector('p'), b = document.createElement('button'), gl = /webgl|context/i.test(e.message || ''); av.dataset.erro = 1; av.style.opacity = 1;
    av.textContent = e.rede ? 'A internet falhou ao baixar o jogo. O que já baixou fica guardado.' : gl ? 'Este aparelho não conseguiu ligar o 3D. Feche outros apps e abas ou atualize o sistema do celular.' : 'O jogo não abriu. Feche outros apps e tente de novo.'; b.textContent = 'Tentar de novo'; b.onclick = () => location.reload(); av.after(b); return; } finally { clearInterval(lento); }
  inicio(); requestAnimationFrame(t => { ant = t / 1000; quadro(t + 16); }); const c = document.querySelector('#carga'); c.style.opacity = 0; setTimeout(() => c.remove(), 600); if (J.q.has('sala')) entra(J.q.get('sala')); else if (J.q.has('solo')) solo(); window.MZ = { J, E, Partida, Rede, Mundo, Render, Corpo, Arma1p, Efeitos, Som, Ambiente, Desempenho, Luz, Mapa, simula, C, Combate, Bots, Hud, Treino, Eco }; document.documentElement.dataset.pronto = 1;
}
abre();
