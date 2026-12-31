/* Motor de som 3D e armas. Dono: som 1. toca(nome,{p,vol,tom,dist}) toca uma amostra; p = posicao no mundo (sem p = na minha cabeca).
   sai = no de saida do canal de efeitos (ambiente.js liga nele o eco); ctx = AudioContext, criado no primeiro toque. */
import { E, J } from './base.js';
export const Som = {
  ctx: null, sai: null, buf: new Map(),
  async inicia() { const f = () => { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C({ latencyHint: 'interactive' }); this.mestre = this.ctx.createDynamicsCompressor(); this.sai = this.ctx.createGain(); this.sai.gain.value = J.op.som; this.sai.connect(this.mestre); this.mestre.connect(this.ctx.destination); E.emit('som', this); } if (this.ctx.state !== 'running') this.ctx.resume(); }; for (const n of ['pointerdown', 'touchend', 'keydown']) addEventListener(n, f, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!this.ctx) return; document.hidden ? this.ctx.suspend() : this.ctx.resume(); }); },
  toca() {}, passo() {}
};
E.on('opcoes', o => { if (Som.sai) Som.sai.gain.setTargetAtTime(o.som, Som.ctx.currentTime, .05); });
