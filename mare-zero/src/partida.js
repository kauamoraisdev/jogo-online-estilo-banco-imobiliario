/* Regras da partida. So o dono da sala (J.dono) decide vida, placar e renascimento; os outros recebem pela rede. */
import { E, J, um, sorte } from './base.js';
import { MODOS, RENASCE, REGENERA, PRIMARIAS, SECUNDARIAS } from './config.js';
import { Mundo } from './mundo.js';
import { novoAtor, tiraAtor, nasce } from './atores.js';
const NOMES = ['Falcão', 'Sombra', 'Jaguar', 'Cobra', 'Trovão', 'Lince', 'Corvo', 'Raio', 'Brasa', 'Gavião', 'Tigre', 'Vulto', 'Aço', 'Norte', 'Onça', 'Pólvora'];
export const Partida = {
  fase: 'parada', modo: 'equipes', meta: 40, resta: 480, placar: [0, 0], nivel: 'medio', total: 8, conta: 0,
  /* humanos: [{id,nome,time?,eu,kit}] */
  comeca(o, humanos) {
    for (const id of [...J.atores.keys()]) tiraAtor(id); Object.assign(this, { modo: o.modo, meta: o.meta || MODOS[o.modo].meta, resta: (o.min || MODOS[o.modo].min) * 60, placar: [0, 0], nivel: o.nivel || 'medio', total: Math.max(humanos.length, o.total ?? 8), fase: 'contagem', conta: 3.4, vence: null });
    humanos.forEach((h, i) => { const a = novoAtor(h.id, h.nome, this.times() ? h.time ?? i % 2 : -1, h.eu ? 'eu' : 'remoto'); if (h.kit) a.kit = h.kit; }); this.completa(); for (const a of J.atores.values()) this.poe(a); E.emit('partida', { fase: this.fase });
  },
  times() { return MODOS[this.modo].times === 2; },
  lado() { const n = [0, 0]; for (const a of J.atores.values()) n[a.time]++; return n[0] <= n[1] ? 0 : 1; },
  completa() { // bots para fechar o total
    let bots = [...J.atores.values()].filter(a => a.tipo === 'bot'); const falta = this.total - J.atores.size; for (let i = 0; i < falta; i++) { let k = 0; while (J.atores.has('b' + k)) k++; const usados = new Set([...J.atores.values()].map(a => a.nome)), livre = NOMES.filter(n => !usados.has(n)); const b = novoAtor('b' + k, sorte(livre.length ? livre : NOMES), this.times() ? this.lado() : -1, 'bot'); b.kit = [sorte(PRIMARIAS.slice(0, 6).concat(um(3) ? [] : ['arco', 'vigia', 'mastro'])), sorte(SECUNDARIAS), 'faca']; if (this.fase !== 'contagem') b.tMorte = J.t; }
    for (let i = 0; i < -falta && i < bots.length; i++) tiraAtor(bots[i].id);
  },
  poe(a) { nasce(a, Mundo.spawn(this.times() ? a.time : -1, [...J.atores.values()].filter(b => b !== a))); },
  fere(b, dano, por, arma, parte, dir) {
    if (!b.vivo || this.fase !== 'jogando') return; const d = Math.min(b.vida, Math.round(dano)); b.vida -= d; b.tDano = J.t; if (por && por !== b) b.danos.set(por.id, (b.danos.get(por.id) || 0) + d); E.emit('dano', { a: b, por, dano: d, arma, parte, dir }); if (b.vida <= 0) this.mata(b, por, arma, parte, dir);
  },
  mata(b, por, arma, parte, dir) {
    b.vivo = false; b.vida = 0; b.tMorte = J.t; b.mortes++; const suic = !por || por === b; let ass = null; if (!suic) { por.kills++; por.serie = (por.serie || 0) + 1; if (this.times()) this.placar[por.time]++; for (const [id, d] of b.danos) if (id !== por.id && d >= 40 && J.atores.get(id)) { ass = J.atores.get(id); ass.assist++; } } b.serie = 0;
    E.emit('morte', { a: b, por: suic ? null : por, arma, parte, dir, ass }); E.emit('placar', this); const topo = this.times() ? Math.max(...this.placar) : Math.max(...[...J.atores.values()].map(a => a.kills)); if (topo >= this.meta) this.acaba();
  },
  acaba() { if (this.fase === 'fim') return; this.fase = 'fim'; this.conta = 12; const l = [...J.atores.values()].sort((a, b) => b.kills - a.kills || a.mortes - b.mortes); this.vence = this.times() ? (this.placar[0] === this.placar[1] ? -1 : +(this.placar[1] > this.placar[0])) : l[0]?.id; E.emit('partida', { fase: 'fim' }); },
  passo(dt) {
    if (this.fase === 'parada') return; if (this.fase === 'contagem') { this.conta -= dt; if (this.conta <= 0 && J.dono) { this.fase = 'jogando'; E.emit('partida', { fase: 'jogando' }); } return; } if (this.fase === 'fim') { this.conta -= dt; return; }
    this.resta = Math.max(0, this.resta - dt); if (!J.dono) return; if (this.resta <= 0) return this.acaba();
    for (const a of J.atores.values()) { if (!a.vivo) { if (J.t - a.tMorte > RENASCE) this.poe(a); } else if (a.caiu) this.mata(a, null, 'queda', 'tronco'); else if (a.vida < 100 && J.t - a.tDano > REGENERA.espera) a.vida = Math.min(100, a.vida + REGENERA.porSeg * dt); }
  },
  encerra() { this.fase = 'parada'; for (const id of [...J.atores.keys()]) tiraAtor(id); E.emit('partida', { fase: 'parada' }); }
};
