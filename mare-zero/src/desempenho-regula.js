/* Regulador da nitidez 3D e do limite de quadros. So conta: nao toca em tela, entao roda igual no Node (testes/desempenho.mjs) e no jogo. Dono: mz-desempenho.
   Regras (especificacao, capitulo de desempenho):
   . Janelas de 3 s. Ruim = os 5% piores quadros passam de 115% do tempo que cada quadro pode gastar. Duas janelas ruins seguidas: desce 5 pontos de nitidez (10 se estiver muito ruim), ate o piso do perfil.
   . No meio do tiroteio a troca espera ate 6 s por um momento calmo. Nunca troca duas vezes em menos de 6 s.
   . Sobe 5 pontos so numa pausa (entre rodadas, morto, menu), depois de 30 s lisos. Se a subida der errado, desce e so tenta de novo depois do triplo do tempo (ate 15 min): por isso nao oscila.
   . Chegou ao piso e continua ruim: se baixar a nitidez nao ajudou nada (ganho < 8%), o gargalo nao e a placa de video (processador, economia de bateria do iPhone travando em 30): devolve a nitidez e usa um limite de quadros menor, que da para segurar.
   . Limite de quadros sempre divide a taxa da tela: 60 em tela de 120, 90 em tela de 90 (60 ali viraria 45). */
const ordena = (a, n) => a.subarray(0, n).sort();
export const tetoDe = (hz, alvo) => hz / Math.max(1, Math.floor(hz / (alvo * .95) + 1e-6));
export const arrumaHz = ms => { const h = 1000 / ms; for (const v of [30, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165]) if (Math.abs(h - v) < v * .045) return v; return Math.max(24, Math.min(165, Math.round(h))); };
export class Regula {
  constructor() { this.a = new Float32Array(1024); this.b = new Float32Array(1024); this.hz = 60; this.reg = []; this.novo(1, .7, 60); }
  /* perfil novo (ou alvo de quadros novo): comeca do topo */
  novo(topo, piso, alvo) { this.topo = topo; this.piso = Math.min(piso, topo); this.alvo = alvo; this.esc = topo; this.teto = tetoDe(this.hz, alvo); this.espera = 30; this.medTopo = 0; this.quedas = 0; this.externo = false; this.zera(); this.tMuda = -99; this.tLiso = 0; this.tRuim = 0; this.ruins = 0; this.subiu = -99; }
  /* joga fora a janela em andamento (voltou de aba escondida, abriu menu, comecou partida) */
  zera() { this.n = 0; this.soma = 0; }
  get orc() { return 1000 / this.teto; }
  anota(t, motivo, de, para) { this.reg.push({ t: +t.toFixed(1), motivo, de: +de.toFixed(2), para: +para.toFixed(2), med: +this.med.toFixed(1), p95: +this.p95.toFixed(1) }); if (this.reg.length > 60) this.reg.shift(); }
  /* um quadro: ms desde o anterior, t = segundos, calmo = ninguem atirando por perto, pausa = entre rodadas / morto / menu. Devolve '' ou o que mudou: 'esc' | 'teto' */
  quadro(ms, t, calmo, pausa) {
    if (ms > 250) { this.zera(); return ''; } if (this.n < 1024) this.a[this.n++] = ms; this.soma += ms; if (this.soma < 3000) return ''; const n = this.n; if (n < 20) { this.zera(); return ''; }
    this.b.set(this.a); ordena(this.b, n); this.med = this.b[n >> 1]; this.p95 = this.b[Math.min(n - 1, Math.floor(n * .95))]; this.p10 = this.b[Math.floor(n * .1)]; const dur = this.soma / 1000; this.zera(); this.janelas = (this.janelas || 0) + 1;
    if (this.p10 < 1000 / this.hz * .8) { this.hz = arrumaHz(this.p10); const v = tetoDe(this.hz, this.alvo); if (!this.externo && v !== this.teto) { this.teto = v; return 'teto'; } }
    const ruim = this.p95 > this.orc * 1.15, pessimo = this.p95 > this.orc * 1.7; if (this.esc >= this.topo - 1e-6) this.medTopo = this.med;
    if (!ruim) { this.ruins = 0; this.tRuim = 0; this.tLiso += dur; if (this.tLiso >= this.espera && pausa && this.esc < this.topo - 1e-6 && t - this.tMuda > 6) { const d = this.esc; this.esc = Math.min(this.topo, this.esc + .05); this.tMuda = this.subiu = t; this.tLiso = 0; this.anota(t, 'folga', d, this.esc); return 'esc'; } return ''; }
    this.tLiso = 0; this.tRuim += dur; if (++this.ruins < 2 || t - this.tMuda < 6 || (!calmo && this.tRuim < 12)) return '';
    this.ruins = 0; this.tRuim = 0; if (t - this.subiu < 40) { this.espera = Math.min(900, this.espera * 3); this.subiu = -99; }
    if (this.esc > this.piso + 1e-6) { const d = this.esc; this.esc = Math.max(this.piso, this.esc - (pessimo ? .1 : .05)); this.tMuda = t; this.quedas++; this.anota(t, 'lento', d, this.esc); return 'esc'; }
    /* ja esta no piso */
    const ajudou = this.medTopo && this.med < this.medTopo * .92; if (this.med > this.orc * 1.3) { const d = this.teto, alvo = this.med > 40 ? 24 : 30; if (this.teto > alvo * 1.1) { this.teto = this.teto > 70 ? tetoDe(this.hz, 60) : tetoDe(this.hz, alvo); if (this.teto >= d) this.teto = alvo; this.externo = true; this.tMuda = t; this.anota(t, ajudou ? 'limite menor' : 'limite menor: nitidez nao ajudava', d, this.teto); if (!ajudou) { this.esc = this.topo; this.medTopo = 0; } return 'teto'; } }
    return '';
  }
  /* partida nova: vale a pena tentar de novo o limite cheio (o celular pode ter esfriado) */
  tentaTeto(t) { if (!this.externo || t - this.tMuda < 300) return false; this.externo = false; this.teto = tetoDe(this.hz, this.alvo); this.medTopo = 0; this.tMuda = t; this.zera(); return true; }
}
