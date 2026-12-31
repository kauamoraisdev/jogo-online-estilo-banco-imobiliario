import './tela.js';
import { E, J } from './base.js';
import { Render } from './render.js';
import { Mundo } from './mundo.js';
import { Partida } from './partida.js';
import { passoCombate } from './combate.js';
import { passoBots } from './bots.js';
import { passoJogador } from './jogador.js';
import { passoCamera, camMenu } from './camera.js';
import { lePassos } from './entrada.js';
import { Luz } from './luz.js';
import { Mapa } from './mapa.js';
import { Corpo } from './corpo.js';
import { Arma1p } from './arma1p.js';
import { Efeitos } from './efeitos.js';
import { Som } from './som.js';
import { Ambiente } from './ambiente.js';
import { Rede } from './rede.js';
import { Desempenho } from './desempenho.js';
import { passoHud } from './hud.js';
import { inicio, solo, entra, parado } from './menu.js';
const barra = document.querySelector('#carga i'), prog = v => barra.style.transform = 'scaleX(' + Math.min(1, v) + ')';
let ant = 0;
function quadro(t) {
  requestAnimationFrame(quadro); t /= 1000; const bruto = t - ant; ant = t; if (bruto <= 0) return; const dt = J.dt = Math.min(bruto, .05); J.quadro++; if (Render.perdeu) return; const p = parado();
  if (!p) { J.t += dt; lePassos(); if (J.fase === 'jogo') { passoJogador(dt); passoBots(dt); passoCombate(dt); Partida.passo(dt); Rede.passo(dt); passoCamera(dt); } else { camMenu(J.t); Rede.passo(dt); } Corpo.passo(dt); Arma1p.passo(dt); Efeitos.passo(dt); }
  Som.passo(dt); Ambiente.passo(dt); passoHud(dt); Luz.passo(dt); Mapa.passo(dt); Render.passo(dt); Desempenho.passo(bruto); Render.desenha();
}
/* se a aba ficar escondida o dono da sala continua mandando estado (o navegador deixa 1x por segundo) */
setInterval(() => { if (document.hidden && J.online && J.fase === 'jogo') { const n = performance.now() / 1000; let k = Math.min(20, Math.floor((n - (J.oculto || n)) / .05)); J.oculto = n; while (k-- > 0) { J.dt = .05; J.t += .05; passoBots(.05); passoCombate(.05); Partida.passo(.05); } Rede.passo(.05); } else J.oculto = performance.now() / 1000; }, 500);
async function abre() {
  try { await Render.inicia(); prog(.05); await Mundo.carrega(v => prog(.05 + v * .55)); J.cena.add(Mundo.grupo); await Render.ambiente(); await Luz.inicia(); prog(.65); await Promise.all([Corpo.inicia(), Arma1p.inicia(), Efeitos.inicia(), Som.inicia(), Ambiente.inicia()].map(p => p.then(() => prog(.65 + (abre.n = (abre.n || 0) + 1) * .06)))); Desempenho.inicia(); await J.render.compileAsync?.(J.cena, J.camera).catch(() => {}); prog(1); }
  catch (e) { console.error(e); document.querySelector('#carga p').textContent = 'Não deu para abrir neste aparelho: ' + e.message; return; }
  inicio(); requestAnimationFrame(t => { ant = t / 1000; quadro(t + 16); }); const c = document.querySelector('#carga'); c.style.opacity = 0; setTimeout(() => c.remove(), 600); if (J.q.has('sala')) entra(J.q.get('sala')); else if (J.q.has('solo')) solo(); window.US = { J, E, Partida, Rede, Mundo, Render, Corpo, Arma1p, Efeitos, Som, Ambiente, Desempenho, Luz, Mapa }; document.documentElement.dataset.pronto = 1;
}
abre();
