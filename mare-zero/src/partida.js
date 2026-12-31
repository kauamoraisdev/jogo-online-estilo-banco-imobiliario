/* Regras da partida. So o dono da sala (J.dono) decide vida, placar e renascimento; os outros recebem pela rede. */
import { E, J, um, sorte } from './base.js';
import { ARMAS, MODOS, RENASCE, REGENERA, PRIMARIAS, SECUNDARIAS } from './config.js';
import { Intervencao } from './intervencao.js';
import { Mundo } from './mundo.js';
import { novoAtor, tiraAtor, nasce, troca, protege } from './atores.js';
const NOMES = ['Falcão', 'Sombra', 'Jaguar', 'Cobra', 'Trovão', 'Lince', 'Corvo', 'Raio', 'Brasa', 'Gavião', 'Tigre', 'Vulto', 'Aço', 'Norte', 'Onça', 'Pólvora'];
/* fase: parada | contagem | compra | jogando | intervalo | fim. So em 'jogando' alguem leva dano.
   Modo intervencao: this.int guarda a rodada (ver intervencao.js). Modo treino: sem fim, sem relogio; os alvos sao do treino.js (E 'treino'). */
export const Partida = {
  fase: 'parada', modo: 'equipes', meta: 40, resta: 480, placar: [0, 0], nivel: 'medio', total: 8, conta: 0, int: null,
  /* humanos: [{id,nome,time?,eu,kit}] */
  comeca(o, humanos) {
    for (const id of [...J.atores.keys()]) tiraAtor(id); Object.assign(this, { modo: o.modo, meta: o.meta || MODOS[o.modo].meta, resta: (o.min || MODOS[o.modo].min) * 60, placar: [0, 0], nivel: o.nivel || 'medio', total: Math.max(humanos.length, o.total ?? { intervencao: 10, treino: 1 }[o.modo] ?? 8), fase: 'contagem', conta: o.modo === 'treino' ? .6 : o.modo === 'intervencao' ? 1.6 : 3.4, vence: null, opcoes: o }); this.int = this.novaInt();
    humanos.forEach((h, i) => { const a = novoAtor(h.id, h.nome, this.times() ? h.time ?? i % 2 : -1, h.eu ? 'eu' : 'remoto'); if (h.kit) a.kit = h.kit; }); this.completa(); for (const a of J.atores.values()) this.int ? this.preparaInt(a, this.int.lado(a)) : this.poe(a); E.emit('partida', { fase: this.fase });
  },
  reinicia() { const h = [...J.atores.values()].filter(a => a.tipo !== 'bot').map(a => ({ id: a.id, nome: a.nome, time: a.time, eu: a.tipo === 'eu', kit: this.int ? null : a.kit })); if (J.dono) this.comeca(this.opcoes || { modo: this.modo, nivel: this.nivel, total: this.total }, h); },
  vai(f) { if (this.fase === f) return; this.fase = f; E.emit('partida', { fase: f }); },
  /* ---- intervencao ---- */
  novaInt() { if (this.modo !== 'intervencao') return null; const r = { intervalo: 6, ...MODOS.intervencao }; return new Intervencao(r, ARMAS, { atores: () => [...J.atores.values()], objetivos: this.objetivos(), emite: (n, d) => this.soubeInt(n, d), prepara: (a, l) => this.preparaInt(a, l) }); },
  objetivos() { const o = Mundo.dados?.objetivos; return o || { A: { p: [-8, 0, 0], r: 2.4 }, B: { p: [8, 0, 0], r: 2.4 } }; },
  preparaInt(a, lado) { if (!J.dono) return; const l = Mundo.dados.spawns[lado] || Mundo.dados.spawns[0], i = [...J.atores.values()].filter(b => b.time === a.time).indexOf(a), k = a.kit, g = a.granadas, c = a.colete, cp = a.capacete; a.kit = k.filter(Boolean); nasce(a, l[i % l.length]); a.kit = k; a.quer = false; if (this.int?.rodada) { a.granadas = g; a.colete = c; a.capacete = cp; } },
  soubeInt(n, d) {
    const I = this.int; if (n === 'rodada') { this.placar = I.placar; if (d.fase === 'compra' || d.fase === 'intervalo') this.vai(d.fase); else if (d.fase === 'acao') this.vai('jogando'); if (d.fase === 'fim' && J.dono) { this.vence = I.vence; this.fim(); } E.emit('placar', this); }
    if (n === 'compra' && J.dono) { const { a, v } = d; if (v !== null) { const k = a.kit[v] || a.kit.find(Boolean); if (k && k !== a.arma) troca(a, k); } } E.emit(n, d);
  },
  compra(i, devolve) { const a = J.eu; if (!this.int || !a) return 'Sem compra neste modo'; if (J.dono) return devolve ? this.int.devolve(a, i) : this.int.compra(a, i); const n = devolve ? null : this.int.pode(a, i); if (!n) E.emit('pede-compra', { i, devolve }); return n; },
  ocupado(a) { return !!a && this.int?.acao?.id === a.id; },
  times() { return MODOS[this.modo].times === 2; },
  lado() { const n = [0, 0]; for (const a of J.atores.values()) n[a.time]++; return n[0] <= n[1] ? 0 : 1; },
  completa() { // bots para fechar o total
    let bots = [...J.atores.values()].filter(a => a.tipo === 'bot'); const falta = this.total - J.atores.size; for (let i = 0; i < falta; i++) { let k = 0; while (J.atores.has('b' + k)) k++; const usados = new Set([...J.atores.values()].map(a => a.nome)), livre = NOMES.filter(n => !usados.has(n)); const b = novoAtor('b' + k, sorte(livre.length ? livre : NOMES), this.times() ? this.lado() : -1, 'bot'); b.kit = [sorte(PRIMARIAS.slice(0, 6).concat(um(3) ? [] : ['arco', 'vigia', 'mastro'])), sorte(SECUNDARIAS), 'faca']; if (this.int) { b.kit = [null, 'cais9', 'faca']; if (this.fase !== 'contagem') this.int.entrou(b); } else if (this.fase !== 'contagem') b.tMorte = J.t; }
    for (let i = 0; i < -falta && i < bots.length; i++) tiraAtor(bots[i].id);
  },
  poe(a) { nasce(a, Mundo.spawn(this.times() ? a.time : -1, [...J.atores.values()].filter(b => b !== a))); },
  fere(b, dano, por, arma, parte, dir) {
    if (!b.vivo || this.fase !== 'jogando') return; const d = Math.min(b.vida, Math.round(protege(b, dano, arma, parte))); b.vida -= d; b.tDano = J.t; if (por && por !== b) b.danos.set(por.id, (b.danos.get(por.id) || 0) + d); E.emit('dano', { a: b, por, dano: d, arma, parte, dir }); if (b.vida <= 0) this.mata(b, por, arma, parte, dir);
  },
  mata(b, por, arma, parte, dir) {
    b.vivo = false; b.vida = 0; b.tMorte = J.t; b.mortes++; const suic = !por || por === b; let ass = null; if (!suic) { por.kills++; por.serie = (por.serie || 0) + 1; if (this.times() && !this.int) this.placar[por.time]++; for (const [id, d] of b.danos) if (id !== por.id && d >= 40 && J.atores.get(id)) { ass = J.atores.get(id); ass.assist++; } } b.serie = 0;
    E.emit('morte', { a: b, por: suic ? null : por, arma, parte, dir, ass }); E.emit('placar', this); if (this.int) return this.int.abate(por, b, arma); if (!this.meta) return; const topo = this.times() ? Math.max(...this.placar) : Math.max(...[...J.atores.values()].map(a => a.kills)); if (topo >= this.meta) this.acaba();
  },
  fim() { this.fase = 'fim'; this.conta = 12; E.emit('partida', { fase: 'fim' }); },
  acaba() { if (this.fase === 'fim') return; const l = [...J.atores.values()].sort((a, b) => b.kills - a.kills || a.mortes - b.mortes); this.vence = this.times() ? (this.placar[0] === this.placar[1] ? -1 : +(this.placar[1] > this.placar[0])) : l[0]?.id; this.fim(); },
  passo(dt) {
    if (this.fase === 'parada') return; if (this.fase === 'contagem') { this.conta -= dt; if (this.conta <= 0 && J.dono) { if (this.int) return this.int.comeca(J.t); this.fase = 'jogando'; E.emit('partida', { fase: 'jogando' }); } return; } if (this.fase === 'fim') { this.conta -= dt; return; }
    if (this.int) return this.passoInt(); if (this.modo !== 'treino') this.resta = Math.max(0, this.resta - dt); if (!J.dono) return; if (this.resta <= 0 && this.modo !== 'treino') return this.acaba();
    for (const a of J.atores.values()) { if (!a.vivo) { if (J.t - a.tMorte > RENASCE) this.poe(a); } else if (a.caiu) this.mata(a, null, 'queda', 'tronco'); else if (a.vida < 100 && J.t - a.tDano > REGENERA.espera) a.vida = Math.min(100, a.vida + REGENERA.porSeg * dt); }
  },
  passoInt() { const I = this.int; this.resta = I.resta(J.t); if (!J.dono) return; for (const a of J.atores.values()) { if (a.vivo && a.caiu) this.mata(a, null, 'queda', 'tronco'); I.interage(a, !!a.quer && a.vivo, J.t); } I.passo(J.t); },
  encerra() { this.fase = 'parada'; this.int = null; for (const id of [...J.atores.keys()]) tiraAtor(id); E.emit('partida', { fase: 'parada' }); }
};
