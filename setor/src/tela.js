/* Tamanho e giro da tela. Se o celular esta em pe (trava de rotacao ligada), o jogo inteiro gira 90 graus por CSS e o toque e convertido. */
import { E } from './base.js';
export const T = { w: 0, h: 0, girada: false, u: 1, app: document.getElementById('app') };
export function mede() {
  const W = innerWidth, H = innerHeight, g = H > W * 1.02; T.girada = g; T.w = g ? H : W; T.h = g ? W : H; T.u = Math.max(.72, Math.min(T.h / 390, T.w / 780, 2.1)); const s = T.app.style, r = document.documentElement; s.width = T.w + 'px'; s.height = T.h + 'px'; s.transform = g ? `translateX(${W}px) rotate(90deg)` : ''; r.classList.toggle('girada', g); r.style.setProperty('--u', T.u + 'px'); r.style.setProperty('--w', T.w + 'px'); r.style.setProperty('--h', T.h + 'px'); E.emit('tela', T);
}
/* converte ponto da tela fisica para o jogo */
export const ponto = e => T.girada ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
let t; const depois = () => { mede(); clearTimeout(t); t = setTimeout(mede, 350); };
addEventListener('resize', depois); addEventListener('orientationchange', depois); window.visualViewport?.addEventListener('resize', depois); mede();
/* So na horizontal: em pe aparece o aviso. "Ja virei" serve para quem tem a trava de rotacao ligada (o jogo ja esta desenhado deitado). No Android tambem trava a tela deitada. */
const vire = document.getElementById('vire'); let jaVirou = false; const aviso = () => { vire.hidden = !T.girada || jaVirou; }; vire.querySelector('button').addEventListener('click', () => { jaVirou = true; aviso(); }); E.on('tela', aviso); aviso();
export async function telaCheia() { const d = document.documentElement; try { if (!document.fullscreenElement && d.requestFullscreen && matchMedia('(pointer:coarse)').matches) await d.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch {} }
