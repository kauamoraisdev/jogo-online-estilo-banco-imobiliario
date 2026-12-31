/* Mede o fps e ajusta a resolucao sozinho; mostra numeros com ?fps. Dono: otimizacao 1. */
import { J } from './base.js';
export const Desempenho = { fps: 60, inicia() {}, passo(dt) { this.fps += (1 / Math.max(dt, .001) - this.fps) * .05; } };
