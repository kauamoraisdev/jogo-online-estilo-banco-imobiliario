/* Mede o fps e ajusta a resolucao sozinho; mostra numeros com ?fps; guarda o jogo no aparelho (sw.js). Dono: mz-desempenho. */
import { J } from './base.js';
/* ===== jogo guardado no aparelho =====
   Liga sw.js depois que o jogo abriu (para nao disputar a internet com ele) e so no menu. Versao nova: entra ao abrir (script pequeno em index.html) ou aqui, quando a pessoa volta ao jogo parado no menu. Nunca no meio da partida nem dentro de uma sala. Em localhost so com ?sw. */
const SW = navigator.serviceWorker, LOCAL = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname); let reg = null, tVe = 0, tSaiu = 0;
const noMenu = () => J.fase === 'menu' && !J.online;
function entraNova() { if (!reg?.waiting || !SW.controller || !noMenu()) return false; SW.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting.postMessage('entra'); return true; }
function guardaJogo(n = 0) {
  if (!SW || (LOCAL && !J.q.has('sw'))) return; if (!noMenu() && n < 60) return void setTimeout(guardaJogo, 3000, n + 1);
  SW.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; tVe = performance.now(); navigator.storage?.persist?.().catch(() => {}); }).catch(e => console.info('jogo nao guardado:', e.message));
}
if (SW) document.addEventListener('visibilitychange', () => { const t = performance.now(); if (document.hidden) { tSaiu = t; return; } if (!reg || (t - tSaiu > 20000 && entraNova())) return; if (t - tVe > 9e5) { tVe = t; reg.update().catch(() => {}); } });
export const Desempenho = { fps: 60, entraNova, get guardado() { return reg; }, inicia() { setTimeout(guardaJogo, 4000); }, passo(dt) { this.fps += (1 / Math.max(dt, .001) - this.fps) * .05; } };
