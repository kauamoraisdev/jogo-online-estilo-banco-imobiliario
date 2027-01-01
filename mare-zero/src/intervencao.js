/* Modo Intervencao: regras puras. Sem tela, sem rede, sem 3D: recebe o tempo e a lista de atores, por isso da para testar no Node (testes/rodada.mjs).
   Quem manda e o dono da sala; os outros recebem foto()/aplica().
   lado 0 = ataque, lado 1 = defesa. atq = time que ataca nesta rodada. Tempos em segundos do relogio do jogo.
   fase: compra -> acao -> transmissao -> intervalo -> (proxima rodada) ... -> fim
   Empate no mesmo instante: antes de ativar vale a defesa; depois de ativar vale o ataque. Cada rodada so e decidida uma vez (dec). */
export const ECON = {
  inicio: 800, max: 12000, vitoria: 3000, derrota: [1400, 1900, 2400, 2900], ativou: 300, interrompeu: 300, extra: 10000,
  abate: { pistola: 300, smg: 450, escopeta: 500, fuzil: 300, precisao: 150, apoio: 250, faca: 800, granada: 300 },
  itens: { colete: { nome: 'Colete', custo: 650 }, capacete: { nome: 'Colete e capacete', custo: 1000 }, frag: { nome: 'Granada', custo: 300, max: 1 }, fumaca: { nome: 'Fumaça', custo: 300, max: 1 }, luz: { nome: 'Clarão', custo: 200, max: 2 } }
};
export const MOTIVOS = { eliminados: 'Time eliminado', tempo: 'Tempo esgotado', transmitida: 'Transmissão concluída', interrompida: 'Transmissão interrompida' };
const base = a => { a.kit = [null, 'cais9', 'faca']; a.colete = 0; a.capacete = false; a.granadas = { frag: 0, fumaca: 0, luz: 0 }; };
export class Intervencao {
  /* regra = MODOS.intervencao; armas = ARMAS; amb = {atores() -> lista, objetivos {A:{p:[x,y,z],r},B}, emite(nome, dados), prepara(ator, lado)} */
  constructor(regra, armas, amb) { Object.assign(this, { regra, armas, amb, placar: [0, 0], rodada: 0, atq: 0, atq0: 0, fase: 'compra', t0: 0, tFim: 0, obj: null, acao: null, dec: null, par: 0, vPar: [0, 0], perdas: [0, 0], historico: [], vence: null }); }
  lado(a) { return a.time === this.atq ? 0 : 1; }
  comeca(t) { for (const a of this.amb.atores()) this.zera(a); this.proxima(t); }
  zera(a) { a.grana = this.par ? ECON.extra : ECON.inicio; a.compras = []; base(a); }
  /* quem entra no meio espera a proxima rodada */
  entrou(a) { this.zera(a); a.vivo = false; a.vida = 0; a.tMorte = -1; a.novato = true; }
  proxima(t) {
    this.rodada++; const r = this.regra, seis = r.troca; let zera = false;
    if (!this.par && this.placar[0] === r.meta - 1 && this.placar[1] === r.meta - 1) { this.par = 1; this.vPar = [0, 0]; }
    if (this.par) { this.atq = 1 - this.atq; zera = true; } else if (this.rodada === seis + 1) { this.atq = 1 - this.atq; this.perdas = [0, 0]; zera = true; }
    this.fase = 'compra'; this.t0 = t; this.tFim = t + r.compra; this.obj = this.acao = this.dec = null;
    for (const a of this.amb.atores()) { if (zera) this.zera(a); else if (!a.vivo && this.rodada > 1) base(a); a.compras = []; a.novato = false; this.amb.prepara(a, this.lado(a)); }
    this.amb.emite('rodada', { fase: 'compra', n: this.rodada, trocou: zera && !this.par, extra: this.par });
  }
  /* ---- compra ---- */
  /* quem ja tem o colete cheio de outra rodada paga so o capacete */
  preco(i, a) { return i === 'capacete' && a && a.colete >= 100 && !a.capacete && !a.compras?.some(c => c.i === 'colete') ? ECON.itens.capacete.custo - ECON.itens.colete.custo : ECON.itens[i]?.custo ?? this.armas[i]?.custo; }
  pode(a, i) { // null = pode; texto = motivo para mostrar
    const c = this.preco(i, a), it = ECON.itens[i], w = this.armas[i]; if (c === undefined) return 'Item inválido'; if (this.fase !== 'compra') return 'A compra acabou'; if (!a.vivo) return 'Espere a próxima rodada';
    if (w && a.kit.includes(i)) return 'Você já tem'; if (i === 'colete' && a.colete >= 100) return 'Você já tem'; if (i === 'capacete' && a.colete >= 100 && a.capacete) return 'Você já tem'; if (it?.max && a.granadas[i] >= it.max) return 'Limite atingido'; if (a.grana + this.volta(a, i) < c) return 'Dinheiro insuficiente'; return null;
  }
  vaga(i) { return this.armas[i] ? (this.armas[i].classe === 'pistola' ? 1 : 0) : null; }
  /* arma comprada nesta rodada volta inteira quando e trocada por outra da mesma vaga */
  volta(a, i) { const v = this.vaga(i); if (v === null) return i === 'capacete' && a.compras.some(c => c.i === 'colete') ? ECON.itens.colete.custo : 0; return a.compras.find(c => c.v === v)?.custo || 0; }
  compra(a, i) {
    const n = this.pode(a, i); if (n) return n; const v = this.vaga(i), custo = this.preco(i, a);
    if (v !== null) { const k = a.compras.findIndex(c => c.v === v); let antes = a.kit[v]; if (k >= 0) { a.grana += a.compras[k].custo; antes = a.compras[k].antes; a.compras.splice(k, 1); } a.compras.push({ i, v, custo, antes }); a.kit[v] = i; if (a.mun) delete a.mun[i]; }
    else { if (i === 'capacete') { const k = a.compras.findIndex(c => c.i === 'colete'); if (k >= 0) { a.grana += a.compras[k].custo; a.colete = a.compras[k].antes[0]; a.compras.splice(k, 1); } } a.compras.push({ i, v, custo, antes: [a.colete, a.capacete] }); if (i === 'colete' || i === 'capacete') { a.colete = 100; if (i === 'capacete') a.capacete = true; } else a.granadas[i]++; }
    a.grana -= custo; this.amb.emite('compra', { a, i, v }); return null;
  }
  devolve(a, i) { if (this.fase !== 'compra') return 'A compra acabou'; let k = -1; a.compras.forEach((c, n) => { if (c.i === i) k = n; }); if (k < 0) return 'Só dá para devolver o que comprou agora'; const c = a.compras.splice(k, 1)[0]; a.grana += c.custo; if (c.v !== null) a.kit[c.v] = c.antes; else if (i === 'colete' || i === 'capacete') [a.colete, a.capacete] = c.antes; else a.granadas[i]--; this.amb.emite('compra', { a, i, v: c.v, devolveu: true }); return null; }
  /* ---- objetivo ---- */
  onde(a) { for (const [k, o] of Object.entries(this.amb.objetivos)) if (Math.hypot(a.pos.x - o.p[0], a.pos.z - o.p[2]) <= o.r && Math.abs(a.pos.y - o.p[1]) < 1.2) return k; return null; }
  /* o que o botao de interagir faria agora: {tipo, obj} ou null */
  opcao(a) { if (!a.vivo) return null; const l = this.lado(a), k = this.onde(a); if (!k) return null; if (l === 0 && this.fase === 'acao') return { tipo: 'ativa', obj: k }; if (l === 1 && this.fase === 'transmissao' && this.obj.k === k) return { tipo: 'interrompe', obj: k }; return null; }
  /* chamado a cada passo por quem segura (quer = true) ou soltou (false) */
  interage(a, quer, t) {
    const c = this.acao; if (c && c.id === a.id) { if (!quer || !this.livre(a, c)) this.para(t); return !!this.acao; } if (!quer || c || a.chao === false) return false; const o = this.opcao(a); if (!o) return false;
    this.acao = { id: a.id, ...o, x: a.pos.x, z: a.pos.z, t0: t, t1: t + (o.tipo === 'ativa' ? this.regra.ativa : this.regra.interrompe) }; this.amb.emite('objetivo', { ...this.acao, passo: 'comeca' }); return true;
  }
  livre(a, c) { return this.onde(a) === c.obj && Math.hypot(a.pos.x - c.x, a.pos.z - c.z) < .5; }
  para(t) { const c = this.acao; if (!c) return; this.acao = null; this.amb.emite('objetivo', { ...c, passo: 'para', t }); }
  abate(por, b, arma) { if (por && por !== b && por.time !== b.time) this.paga(por, ECON.abate[this.armas[arma]?.classe] ?? 300); }
  paga(a, n) { a.grana = Math.min(ECON.max, (a.grana || 0) + n); }
  passo(t) {
    if (this.fase === 'fim') return; if (this.fase === 'compra') { if (t < this.tFim) return; this.fase = 'acao'; this.t0 = this.tFim; this.tFim += this.regra.acao; this.amb.emite('rodada', { fase: 'acao', n: this.rodada }); }
    if (this.fase === 'intervalo') { if (t >= this.tFim) this.vence !== null ? this.termina() : this.proxima(t); return; }
    const l = this.amb.atores(), c = this.acao; if (c) { const a = l.find(x => x.id === c.id), morreu = !a ? t : a.vivo ? Infinity : a.tMorte; if (morreu < c.t1 || (!a && t < c.t1)) this.para(t); }
    const cand = []; if (this.acao && t >= c.t1) { this.acao = null; if (c.t1 < this.tFim) { const a = l.find(x => x.id === c.id); if (c.tipo === 'ativa') { this.fase = 'transmissao'; this.obj = { k: c.obj, t0: c.t1, t1: c.t1 + this.regra.transmite, por: c.id }; this.t0 = c.t1; this.tFim = this.obj.t1; if (a) { this.paga(a, ECON.ativou); a.ativou = (a.ativou || 0) + 1; } this.amb.emite('objetivo', { ...c, passo: 'ativou' }); } else { if (a) { this.paga(a, ECON.interrompeu); a.interrompeu = (a.interrompeu || 0) + 1; } cand.push([c.t1, 1, 'interrompida']); } } }
    if (t >= this.tFim) cand.push([this.tFim, this.fase === 'acao' ? 1 : 0, this.fase === 'acao' ? 'tempo' : 'transmitida']);
    const ult = [-1e9, -1e9], viv = [0, 0]; for (const a of l) { const d = this.lado(a); if (a.vivo) viv[d]++; else ult[d] = Math.max(ult[d], a.tMorte); } for (const d of [0, 1]) if (ult[d] < this.t0 - this.regra.acao) ult[d] = t;
    if (!viv[0] && this.fase === 'acao') cand.push([ult[0], 1, 'eliminados']); if (!viv[1]) cand.push([ult[1], 0, 'eliminados']);
    if (cand.length) { const dep = this.fase === 'transmissao'; cand.sort((a, b) => a[0] - b[0] || (dep ? a[1] - b[1] : b[1] - a[1])); this.decide(t, cand[0][1], cand[0][2]); }
  }
  decide(t, lado, motivo) {
    if (this.dec) return; const w = lado === 0 ? this.atq : 1 - this.atq, r = this.regra; if (this.acao) this.para(t); this.dec = { time: w, lado, motivo }; this.placar[w]++; this.historico.push({ n: this.rodada, time: w, lado, motivo, obj: this.obj?.k || null }); this.fase = 'intervalo'; this.t0 = t; this.tFim = t + r.intervalo;
    this.perdas[w] = Math.max(0, this.perdas[w] - 1); const p = 1 - w, paga = ECON.derrota[Math.min(this.perdas[p], ECON.derrota.length - 1)]; this.perdas[p]++; for (const a of this.amb.atores()) if (!a.novato) this.paga(a, a.time === w ? ECON.vitoria : paga);
    if (!this.par) { if (this.placar[w] >= r.meta) this.vence = w; } else { this.vPar[w]++; if (this.vPar[w] === 2) this.vence = w; else if (this.vPar[0] + this.vPar[1] === 2) { if (this.par >= r.extras) this.vence = -1; else { this.par++; this.vPar = [0, 0]; } } }
    this.amb.emite('rodada', { fase: 'intervalo', n: this.rodada, ...this.dec, acabou: this.vence !== null });
  }
  termina() { this.fase = 'fim'; this.amb.emite('rodada', { fase: 'fim', vence: this.vence }); }
  resta(t) { return Math.max(0, this.tFim - t); }
  /* ---- rede: tempos viram "quanto falta" porque cada celular tem o seu relogio ---- */
  foto(t) { const c = this.acao, o = this.obj; return { n: this.rodada, a: this.atq, f: this.fase, r: +(this.tFim - t).toFixed(3), i: +(t - this.t0).toFixed(3), pl: this.placar, p: this.par, d: this.dec, v: this.vence, o: o && { k: o.k, r: +(o.t1 - t).toFixed(3) }, c: c && { id: c.id, tipo: c.tipo, obj: c.obj, i: +(t - c.t0).toFixed(3), r: +(c.t1 - t).toFixed(3) } }; }
  aplica(f, t) {
    const fase = this.fase, n = this.rodada, tinha = this.acao, obj = this.obj; Object.assign(this, { rodada: f.n, atq: f.a, fase: f.f, tFim: t + f.r, t0: t - f.i, placar: f.pl, par: f.p, dec: f.d, vence: f.v, obj: f.o && { k: f.o.k, t1: t + f.o.r, t0: t + f.o.r - this.regra.transmite }, acao: f.c && { ...f.c, t0: t - f.c.i, t1: t + f.c.r } });
    if (obj === null && this.obj) this.amb.emite('objetivo', { ...tinha, obj: this.obj.k, passo: 'ativou' }); else if (tinha && !this.acao) this.amb.emite('objetivo', { ...tinha, passo: 'para' }); if (this.acao && tinha?.id !== this.acao.id) this.amb.emite('objetivo', { ...this.acao, passo: 'comeca' });
    if (fase !== f.f || n !== f.n) { if (f.f === 'intervalo') this.historico.push({ n: f.n, ...f.d, obj: this.obj?.k || null }); this.amb.emite('rodada', { fase: f.f, n: f.n, ...(f.d || {}), extra: f.p, vence: f.v }); }
  }
}
