/* Motor de som. Dono: mz-som. O que cada acontecimento toca esta em som-acoes.js; o lugar em ambiente.js; a musica em musica.js; as amostras saem de ferramentas/som*.py.
   Som.toca(nome, o) -> controle {viva, para(s), vol(v), tom(v)}. Sem audio liberado, sem amostra ou fora do alcance devolve NADA (mesmos metodos, nao faz nada).
     o.p = lugar no mundo (Vector3) ou o.seg = ator que o som acompanha (o.alt = altura em metros). Sem os dois = na minha cabeca (o.pan de -1 a 1).
     o.vol, o.tom, o.varia (sorteio de afinacao) · o.dist = alcance em metros: a partir dali e SILENCIO, igual a audicao dos bots; parede no meio encurta para 58% · o.perto = ate onde toca cheio
     o.canal armas|passos|mundo|amb|int|musica · o.prio 0 a 10 (9 e 10 nunca sao cortados) · o.t = daqui a quantos segundos · o.contato = o.t vale para a batida do som, nao para o comeco
     o.laco · o.eco = quanto vai para a sala · o.viaja = chega com o atraso do ar (343 m/s) · o.grupo = para calar junto · o.fraco = passa-baixa extra (Hz) · o.ataque = entra em tantos segundos
   Som.em(t, nome, o) = marca no relogio do jogo (J.t): para na pausa, anda junto com a simulacao e a batida cai no instante t. Som.cala(grupo) tira o que ainda nao aconteceu.
   Caminho: voz -> canal -> jogo (pausa) -> surdez (clarao, explosao) -> soma -> compressor -> teto (-2 dBFS, -1 dBTP) -> volume geral -> saida. */
import { E, J, V, lim, mix } from './base.js';
import { Mundo } from './mundo.js';
import { ARMAS } from './config.js';
import { json } from './baixa.js';
const DIR = 'dados/som/', AR = 343, MUTE = .0012;
/* por perfil grafico: vozes ao mesmo tempo, quantas com HRTF (som na orelha certa, frente e tras), eco em tempo real */
const PERFIL = { economico: [24, 0, false], equilibrado: [32, 8, true], alto: [32, 12, true], competitivo: [32, 12, true], maximo: [32, 14, true] };
const CANAIS = ['armas', 'passos', 'mundo', 'amb', 'int', 'musica'], doJogo = c => c !== 'int' && c !== 'musica';
const nada = () => {}; export const NADA = Object.freeze({ viva: false, para: nada, vol: nada, tom: nada });
let tab = null, S = null, parada = false, tVivo = -1, tParou = 0, seq = 0, nHrtf = 0, maxV = 32, comEco = true;
const pac = new Map(), indo = new Map(), vozes = [], agenda = [], ultimo = new Map();
const orelha = V(), inv = { x: 0, y: 0, z: 0, w: 1 }, r = V(), dr = V(), pq = V();
/* ===== curvas ===== */
/* cheio ate perto, cai com a distancia e chega a zero no alcance. Perto do fim ainda da para ouvir: e a regra dos bots, nao um enfeite */
export const queda = (d, perto, alc) => d <= perto ? 1 : d >= alc ? 0 : (1 - (d - perto) / (alc - perto)) ** .7 * Math.sqrt(perto / d);
/* o ar come o agudo: 15 kHz a 10 m, 7,7 a 30, 3,2 a 60. Parede (w = 0..1) leva ate 1,3 kHz */
const brilho = (d, w) => { const f = 900 + 20000 * Math.exp(-d / 28); return w > 0 ? Math.exp(mix(Math.log(f), Math.log(Math.min(f, 1300)), w)) : f; };
const volume = v => lim(v, 0, 1) ** 1.6;
/* ===== parede no meio: 0 livre, 1 fechado. No maximo 36 raios por segundo, com memoria por ator ou por lugar ===== */
const paredes = new Map(); let ficha = 12, tFicha = 0;
function gasta(n) { const t = performance.now() / 1000; ficha = Math.min(12, ficha + (t - tFicha) * 36); tFicha = t; if (ficha < n) return false; ficha -= n; Som.medida.raios += n; return true; }
function parede(p, chave, d) {
  if (!Mundo.pronto || d < .6) return 0; const k = chave || (Math.round(p.x) + ',' + Math.round(p.y) + ',' + Math.round(p.z)), t = performance.now(), m = paredes.get(k); if (m && t - m.t < (chave ? 220 : 500)) return m.w; if (!gasta(3)) return m ? m.w : .35;
  let w = 0; dr.subVectors(p, orelha); const l = dr.length(); dr.divideScalar(l); const a = Mundo.raio(orelha, dr, l - .3);
  if (a) { // da para ouvir por cima? senao, mede a grossura pelo outro lado
    pq.copy(p); pq.y += 1.5; if (Mundo.visivel(orelha, pq) && Mundo.visivel(pq, p)) w = .4; else { dr.negate(); const b = Mundo.raio(p, dr, l - .3), g = b ? l - a.dist - b.dist : 1; w = g < .3 ? .72 : g < 1.2 ? .88 : 1; if (a.mat === 'madeira' || a.mat === 'vidro' || a.mat === 'tecido') w *= .75; }
  }
  if (paredes.size > 160) paredes.clear(); paredes.set(k, { w, t }); return w;
}
/* ===== pistas: nos de audio reaproveitados. dir = na minha cabeca, est = painel simples, hrtf = com direcao de verdade ===== */
function pista(tipo) {
  const l = S.pistas[tipo], m = tipo === 'hrtf' ? Math.min(nHrtf, l.length) : l.length; for (let i = 0; i < m; i++) if (!l[i].v) return l[i]; if (l.length >= (tipo === 'hrtf' ? nHrtf : 40)) return null;
  const c = S.ctx, t = { tipo, v: null, canal: '', g: c.createGain(), s: c.createGain(), f: c.createBiquadFilter(), x: null }; t.f.type = 'lowpass'; t.f.Q.value = .4;
  if (tipo === 'hrtf') { const x = t.x = c.createPanner(); x.panningModel = 'HRTF'; x.distanceModel = 'linear'; x.rolloffFactor = 0; } else t.x = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
  t.f.connect(t.g); t.g.connect(t.x); t.f.connect(t.s); t.s.connect(S.eco); l.push(t); return t;
}
function liga(t, canal) { if (t.canal === canal) return; if (t.canal) t.x.disconnect(); t.x.connect(S.canal[canal]); t.canal = canal; }
/* ===== voz ===== */
class Voz {
  get viva() { return !this.morre && !this.foi; }
  /* cala em s segundos, sem estalo */
  para(s = .02) { if (this.foi || this.morre) return; const c = S.ctx, t = c.currentTime; this.morre = true; this.calou = t; if (this.t0 > t + .005 || !this.src) return this.solta(); const g = this.pi.g.gain, q = this.pi.s.gain; for (const a of [g, q]) { a.cancelScheduledValues(t); a.setValueAtTime(a.value, t); a.linearRampToValueAtTime(0, t + s); } this.fim = t + s + .01; try { this.src.stop(this.fim); } catch {} }
  vol(v) { this.base = v * this.ganho; this.nivel(); }
  tom(v) { this.rate = v; if (this.src) this.src.playbackRate.setTargetAtTime(v, S.ctx.currentTime, .05); }
  solta() { if (this.foi) return; this.foi = true; const s = this.src; this.src = null; if (s) { try { s.stop(); } catch {} s.disconnect(); } this.pi.v = null; }
  /* poe volume, brilho e lado conforme a orelha agora. ja = de uma vez (comeco do som) */
  nivel(ja) {
    const t = S.ctx.currentTime, pi = this.pi; let g = this.base, f = this.fraco || 21000, e = this.eco;
    if (this.seg) { const a = this.seg; this.p.set(a.vis.x, a.vis.y + this.alt, a.vis.z); }
    if (this.p) {
      r.subVectors(this.p, orelha); const d = r.length(); if (!ja && !this.tPar) this.tPar = t; if (ja || t - this.tPar > .2) { this.tPar = t; this.wa = this.livre ? 0 : parede(this.p, this.chave, d); } this.w = ja ? this.wa : this.w + (this.wa - this.w) * .18;
      const de = d * (1 + .724 * this.w), q = queda(de, this.perto, this.alc); g *= q * (1 - .35 * this.w); e *= Math.sqrt(q) * (1 - .3 * this.w); f = Math.min(f, brilho(de, this.w));
      const x = r.x, y = r.y, z = r.z, { x: a, y: b, z: c, w: o } = inv, ix = o * x + b * z - c * y, iy = o * y + c * x - a * z, iz = o * z + a * y - b * x, iw = -a * x - b * y - c * z; r.set(ix * o + iw * -a + iy * -c - iz * -b, iy * o + iw * -b + iz * -a - ix * -c, iz * o + iw * -c + ix * -b - iy * -a);
      const k = 1 - Math.exp(-d / .7), n = d || 1, X = r.x / n * k, Y = r.y / n * k, Z = r.z / n * k - (1 - k); if (pi.tipo === 'hrtf') pi.x.setPosition(X, Y, Z); else if (pi.x.pan) { const p = lim(X * .86, -.95, .95); if (ja || Math.abs(p - this.lado) > .01) { this.lado = p; ja ? pi.x.pan.setValueAtTime(p, t) : pi.x.pan.setTargetAtTime(p, t, .02); } if (Z > .3) f *= 1 - .3 * Z; }
    } else if (ja && pi.x.pan) pi.x.pan.setValueAtTime(this.pan || 0, t);
    e *= g ? 1 : 0; g *= this.meio; this.agora = g; const G = pi.g.gain, F = pi.f.frequency, Q = pi.s.gain; f = lim(f, 60, S.ctx.sampleRate * .49);
    if (ja) { G.cancelScheduledValues(t); Q.cancelScheduledValues(t); F.cancelScheduledValues(t); if (this.ataque) { G.setValueAtTime(0, t); G.setTargetAtTime(g, t, this.ataque / 3); } else G.setValueAtTime(g, t); Q.setValueAtTime(e * this.base, t); F.setValueAtTime(f, t); }
    else { const T = this.ataque && t - this.t0 < this.ataque * 2 ? this.ataque / 3 : .03; if (Math.abs(g - this.ug) > this.ug * .03 + 1e-5) G.setTargetAtTime(g, t, T); else g = this.ug; if (Math.abs(f - this.uf) > this.uf * .05) F.setTargetAtTime(f, t, .04); else f = this.uf; if (Math.abs(e - this.ue) > this.ue * .1 + 1e-5) Q.setTargetAtTime(e * this.base, t, .05); else e = this.ue; }
    this.ug = g; this.uf = f; this.ue = e; return this.agora;
  }
  toca(quando, off) {
    const c = S.ctx, s = this.src = c.createBufferSource(), b = pac.get(this.pac), a = b.m + this.rec[0]; s.buffer = b.b; s.playbackRate.value = this.rate; s.connect(this.pi.f); this.t0 = Math.max(quando, c.currentTime); this.off = off;
    if (this.laco) { s.loop = true; s.loopStart = a; s.loopEnd = a + this.rec[1]; s.start(this.t0, a + off); this.fim = Infinity; } else { const d = Math.max(.001, this.rec[1] - off); s.start(this.t0, a + off, d); this.fim = this.t0 + d / this.rate; }
  }
}
/* quem sai quando passa do limite: a de menor prioridade e, entre iguais, a mais baixa agora */
function cabe(prio, g) {
  let n = 0, m = null, mv = 1e9; for (const v of vozes) { if (!v.viva) continue; n++; if (v.prio >= 9 || v.laco) continue; const q = v.prio + Math.min(.95, v.agora); if (q < mv) { mv = q; m = v; } } Som.medida.maximo = Math.max(Som.medida.maximo, Math.min(n + 1, maxV)); if (n < maxV) return true;
  if (!m || (prio < 9 && mv >= prio + Math.min(.95, g))) { Som.medida.recusadas++; return false; } m.para(.012); Som.medida.cortadas++; return true;
}
const sorteia = (n, t) => { if (t < 2) return 0; const u = ultimo.get(n) ?? -1; let k = Math.floor(Math.random() * (u < 0 ? t : t - 1)); if (u >= 0 && k >= u) k++; ultimo.set(n, k); return k; };
/* ===== pacotes ===== um MP3 com varios recortes. O decodificador de cada aparelho poe um silencio diferente no comeco: a marca (um pulso curto no inicio do arquivo) diz onde o pacote comeca de verdade */
const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
function decodifica(d, taxa) { let c = null; if (taxa || !S) try { c = new Off(1, 1, taxa || 48000); } catch {} c ||= S?.ctx || new Off(1, 1, 44100); return new Promise((ok, no) => { const p = c.decodeAudioData(d, ok, no); p?.catch?.(no); }); }
export function marca(b) { const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * .15)); let k = 0, m = 0; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; k = i; } } return k / b.sampleRate; }
async function busca(n) {
  const q = tab?.pacotes[n]; if (!q || pac.has(n)) return; if (indo.has(n)) return indo.get(n);
  const p = (async () => { for (let k = 0; k < 3; k++) try { const a = await fetch(DIR + q.arq + '?' + tab.v); if (!a.ok) throw new Error(a.status); const b = await decodifica(await a.arrayBuffer(), q.nativo ? 0 : q.taxa); pac.set(n, { b, m: marca(b) }); E.emit('som-pacote', { n }); return; } catch (e) { if (k === 2) console.info('som sem pacote', n, e.message || e); await new Promise(f => setTimeout(f, 1500 * (k + 1))); } })().finally(() => indo.delete(n)); indo.set(n, p); return p;
}
/* memoria: som aberto ocupa 15 a 40 vezes o arquivo. No menu, o que so toca na partida fica baixado mas fechado; abre quando a partida comeca e sai da memoria na volta ao menu. Arma que ninguem leva ha 2 rodadas tambem sai */
const TARDE = ['lugar', 'pontos', 'granadas', 'corpo', 'caudas', 'salas'], baixado = new Set(), uso = new Map(); let faseAnt = 'menu', nRod = 0;
function guarda(n) { if (baixado.has(n)) return; baixado.add(n); fetch(DIR + tab.pacotes[n].arq + '?' + tab.v, { priority: 'low' }).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => baixado.delete(n)); }
function mudaFase() { faseAnt = J.fase; if (!tab) return; uso.clear(); nRod = 0; if (faseAnt !== 'menu') { Som.larga('fecho'); return TARDE.forEach(n => pede(n)); } for (const n of TARDE) Som.larga(n); for (const n in ARMAS) if (pac.has(n) && n !== J.op.arma1 && n !== J.op.arma2) Som.larga(n); }
E.on('rodada', d => { if (d.fase !== 'compra') return; nRod++; for (const n in ARMAS) { if (!pac.has(n)) continue; let leva = false; for (const a of J.atores.values()) if (a.kit?.includes(n)) { leva = true; break; } if (leva || !uso.has(n)) uso.set(n, nRod); else if (nRod - uso.get(n) >= 2) { uso.delete(n); Som.larga(n); } } });
const espera = []; let puxando = 0;
/* pede um pacote. ja = passa na frente. Dois de cada vez, para nao brigar com o mapa e as armas */
export function pede(n, ja) { if (!tab?.pacotes[n] || pac.has(n) || indo.has(n)) return; if (!ja && J.fase === 'menu' && TARDE.includes(n)) return guarda(n); const i = espera.indexOf(n); if (i >= 0) { if (!ja) return; espera.splice(i, 1); } ja ? espera.unshift(n) : espera.push(n); puxa(); }
function puxa() { while (puxando < 2 && espera.length) { puxando++; busca(espera.shift()).finally(() => { puxando--; puxa(); }); } }
/* ===== teto: reto ate -4 dBFS e dai dobra ate -2 (a sobra e para o pico entre amostras: -1 dBTP), em 4x para nao criar chiado. So trabalha no que escapa do compressor. O compressor do navegador aumenta tudo sozinho (LIM_.g dB com estes ajustes, medido): pre desconta ===== */
const LIM_ = { t: -5, g: 1.89 };
function curvaTeto() { const n = 8193, c = new Float32Array(n), a = .62, b = .17; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, m = Math.abs(x); c[i] = Math.sign(x) * (m <= a ? m : a + b * Math.tanh((m - a) / b)); } return c; }
function monta() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} /* iPhone: toca mesmo com a chave de silencioso ligada */ const c = new C({ latencyHint: 'interactive' }), G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  S = { ctx: c, canal: {}, pistas: { dir: [], est: [], hrtf: [] }, jogo: G(1), surdo: c.createBiquadFilter(), surdoG: G(1), soma: G(1), comp: c.createDynamicsCompressor(), pre: G(.25 * 10 ** (-LIM_.g / 20)), teto: c.createWaveShaper(), mestre: G(volume(J.op.som)), eco: G(1), ecoG: G(1), salas: [0, 1].map(() => ({ i: G(0), c: c.createConvolver(), nome: '', t: 0 })), abaixo: G(1) };
  for (const n of CANAIS) S.canal[n] = G(1); S.canal.int.gain.value = volume(J.op.volInt); S.canal.musica.gain.value = volume(J.op.musica); S.canal.amb.gain.value = volume(J.op.volAmb);
  for (const n of ['armas', 'passos', 'mundo']) S.canal[n].connect(S.jogo); S.canal.amb.connect(S.abaixo); S.abaixo.connect(S.jogo); S.ecoG.connect(S.jogo); for (const q of S.salas) { q.c.normalize = false; S.eco.connect(q.i); q.i.connect(q.c); q.c.connect(S.ecoG); }
  S.surdo.type = 'lowpass'; S.surdo.frequency.value = 21000 < c.sampleRate / 2 ? 21000 : c.sampleRate * .49; S.surdo.Q.value = .3; S.jogo.connect(S.surdo); S.surdo.connect(S.surdoG); S.surdoG.connect(S.soma); S.canal.int.connect(S.soma); S.canal.musica.connect(S.soma);
  const k = S.comp; k.threshold.value = LIM_.t; k.knee.value = 5; k.ratio.value = 16; k.attack.value = .002; k.release.value = .12; S.teto.curve = curvaTeto(); S.teto.oversample = '4x'; S.soma.connect(k); k.connect(S.pre); S.pre.connect(S.teto); S.teto.connect(S.mestre); S.mestre.connect(c.destination);
  c.onstatechange = () => { if (c.state === 'interrupted' || c.state === 'suspended') acorda(); }; Som.ctx = c; Som.nos = S; Som.sai = S.jogo; perfil(); return c;
}
function perfil() { [maxV, nHrtf, comEco] = PERFIL[J.qual] || PERFIL.equilibrado; if (S) { S.ecoG.gain.value = comEco ? 1 : 0; if (!comEco) for (const q of S.salas) { q.c.buffer = null; q.nome = ''; q.i.gain.value = 0; } else if (Som.salaAtual) { const n = Som.salaAtual; Som.salaAtual = ''; Som.sala(n); } } }
/* volta sozinho quando da (troca de aba); no iPhone, depois de ligacao, so volta com um toque */
function acorda() { const c = S?.ctx; if (c && c.state !== 'running' && c.state !== 'closed' && !document.hidden) c.resume().catch(nada); }
let tPedi = 0;
function toque() {
  if (!S) { if (!monta()) return; const s = S.ctx.createBufferSource(); s.buffer = S.ctx.createBuffer(1, 1, 22050); s.connect(S.ctx.destination); s.start(0); S.ctx.resume?.(); E.emit('som', Som); return; }
  if (S.ctx.state === 'running' && !Som.travou) { tPedi = 0; return; } const t = performance.now(); if (Som.travou || S.ctx.state === 'closed' || (tPedi && t - tPedi > 1500)) return refaz(); tPedi ||= t; S.ctx.resume().catch(nada);
}
/* contexto que nao volta (defeito conhecido do iPhone depois de bloqueio longo): faz outro e aproveita as amostras ja abertas */
function refaz() { const v = S.ctx; for (const x of vozes) x.foi = true; vozes.length = 0; Som.travou = false; tPedi = 0; tVivo = -1; try { v.onstatechange = null; v.close?.().catch?.(nada); } catch {} const sala = Som.salaAtual; Som.salaAtual = ''; if (!monta()) return; S.ctx.resume?.(); if (sala) Som.sala(sala); Som.medida.refeito++; E.emit('som-refeito', Som); }
export const Som = {
  ctx: null, sai: null, nos: null, buf: pac, vozes, agenda, salaAtual: '', travou: false, atraso: 0, medida: { maximo: 0, cortadas: 0, recusadas: 0, raios: 0, refeito: 0, tocadas: 0 },
  get tabela() { return tab; }, get pausado() { return parada; }, get maxVozes() { return maxV; },
  async inicia() {
    for (const n of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(n, toque, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!S) return; document.hidden ? S.ctx.suspend().catch(nada) : acorda(); }); for (const n of ['pageshow', 'focus']) addEventListener(n, acorda);
    json(DIR + 'tabela.json').then(t => { tab = t; E.emit('som-tabela', t); }).catch(() => console.info('sem tabela de som'));
  },
  pede, busca, tem: n => !!tab?.sons[n] && pac.has(tab.sons[n].p), dura: (n, k = 0) => tab?.sons[n]?.r[k]?.[1] || 0,
  /* tira da memoria um pacote que nao vai ser usado agora (musica durante a partida) */
  larga(n) { for (const v of vozes) if (v.pac === n) v.para(.05); const i = espera.indexOf(n); if (i >= 0) espera.splice(i, 1); pac.delete(n); },
  toca(nome, o = {}) {
    const s = tab?.sons[nome]; if (!s || !S || S.ctx.state !== 'running') return NADA; const canal = o.canal || s.c || 'mundo'; if (parada && doJogo(canal)) return NADA; const b = pac.get(s.p); if (!b) { pede(s.p, true); return NADA; }
    const c = S.ctx, k = o.qual ?? sorteia(nome, s.r.length), rec = s.r[k % s.r.length], v = new Voz(), e3 = !!(o.p || o.seg); v.id = ++seq; v.nome = nome; v.pac = s.p; v.rec = rec; v.canal = canal; v.prio = o.prio ?? s.k ?? 4; v.laco = !!o.laco; v.grupo = o.grupo || ''; v.eco = comEco ? o.eco ?? s.e ?? (e3 ? .22 : .12) : 0; v.fraco = o.fraco || 0; v.pan = o.pan || 0; v.ataque = o.ataque || 0; v.livre = !!o.livre;
    const va = o.varia ?? s.v ?? .03; v.rate = (o.tom || 1) * (1 + (Math.random() * 2 - 1) * va); v.ganho = s.g * (va ? 1 + (Math.random() - .5) * .16 : 1); v.base = (o.vol ?? 1) * v.ganho; v.foi = v.morre = false; v.w = v.wa = 0; v.tPar = 0; v.lado = 0; v.p = null; v.seg = null; v.agora = v.base;
    let atraso = o.t || 0; if (e3) { v.seg = o.seg || null; v.alt = o.alt ?? 1; v.chave = o.chave || (o.seg ? 'a' + o.seg.id : ''); v.p = v.seg ? pq.set(o.seg.vis.x, o.seg.vis.y + v.alt, o.seg.vis.z).clone() : o.p.clone(); v.alc = o.dist ?? s.d ?? 30; v.perto = o.perto ?? s.n ?? 1; const d = v.p.distanceTo(orelha); if (d >= v.alc) return NADA; if (o.viaja) atraso += d / AR; v.d = d; }
    const est = v.p ? queda(v.d, v.perto, v.alc) * v.base : v.base; if (est < MUTE || !cabe(v.prio, est)) return NADA;
    const pi = v.p ? (v.d < 26 || v.prio >= 9 ? pista('hrtf') : null) || pista('est') : pista('dir'); if (!pi) return NADA; pi.v = v; v.pi = pi; v.meio = b.b.numberOfChannels < 2 && pi.x.pan ? Math.SQRT2 : 1; liga(pi, canal); if (v.nivel(true) < MUTE) { v.foi = true; pi.v = null; return NADA; }
    let ini = c.currentTime + atraso, off = 0; if (o.contato) { ini -= (rec[2] || 0) / v.rate; if (ini < c.currentTime) { off = Math.min((c.currentTime - ini) * v.rate, rec[1] * .9); ini = c.currentTime; } } v.bate = ini + ((rec[2] || 0) - off) / v.rate; v.toca(ini, off); vozes.push(v); this.medida.tocadas++; return v;
  },
  em(t, nome, o = {}) { agenda.push({ t, nome, o }); },
  /* tira o que ainda nao aconteceu: marcas futuras e sons que ainda nao chegaram na batida */
  cala(grupo, s = .008) { for (let i = agenda.length - 1; i >= 0; i--) if (agenda[i].o.grupo === grupo) agenda.splice(i, 1); if (S) { const t = S.ctx.currentTime; for (const v of vozes) if (v.grupo === grupo && v.viva && (v.marca === undefined ? v.bate > t : v.marca > J.t + .0005)) v.para(s); } },
  para(grupo, s = .05) { this.cala(grupo, s); for (const v of vozes) if (v.grupo === grupo) v.para(s); },
  limpa() { agenda.length = 0; for (const v of vozes) if (doJogo(v.canal) && v.canal !== 'amb') v.para(.08); paredes.clear(); },
  /* eco do lugar: troca suave, a cauda do lugar antigo termina sozinha */
  sala(nome) {
    if (nome === this.salaAtual || !S) return; const s = tab?.sons['sala-' + nome], b = s && pac.get(s.p); if (!comEco || !b) { if (s && comEco) pede(s.p, true); return; } this.salaAtual = nome; const c = S.ctx, t = c.currentTime; let a = S.salas.find(q => q.nome === nome); if (!a) { a = S.salas[0].t <= S.salas[1].t ? S.salas[0] : S.salas[1]; const [ini, dur] = s.r[0], f = b.b.sampleRate, q = f / c.sampleRate, n = Math.floor(dur * c.sampleRate), x = c.createBuffer(2, n, c.sampleRate), i0 = (b.m + ini) * f; for (let k = 0; k < 2; k++) { const e = b.b.getChannelData(Math.min(k, b.b.numberOfChannels - 1)), y = x.getChannelData(k); for (let i = 0; i < n; i++) { const u = i0 + i * q, j = u | 0; y[i] = (e[j] + ((e[j + 1] || 0) - e[j]) * (u - j)) * s.g * Math.sqrt(q); } } a.c.buffer = x; a.nome = nome; }
    for (const q of S.salas) { q.i.gain.cancelScheduledValues(t); q.i.gain.setTargetAtTime(q === a ? 1 : 0, t, .18); } a.t = t;
  },
  /* ouvido abafado: f = 0..1, dur em segundos. Volta aos poucos */
  surdez(f, dur) { if (!S) return; const t = S.ctx.currentTime, q = S.surdo.frequency, g = S.surdoG.gain, alto = Math.min(20000, S.ctx.sampleRate * .48), baixo = alto * (450 / alto) ** f; if (t < (this.surdoAte || 0) && baixo > (this.surdoF || alto)) return; this.surdoAte = t + dur; this.surdoF = baixo; q.cancelScheduledValues(t); q.setValueAtTime(Math.max(60, q.value), t); q.exponentialRampToValueAtTime(baixo, t + .03); q.setValueAtTime(baixo, t + .03 + dur * .3); q.exponentialRampToValueAtTime(alto, t + Math.max(.1, dur)); const m = 1 - .55 * f; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(m, t + .03); g.setValueAtTime(m, t + .03 + dur * .3); g.linearRampToValueAtTime(1, t + Math.max(.1, dur)); },
  ouveBem() { if (!S) return; const t = S.ctx.currentTime; this.surdoAte = 0; S.surdo.frequency.cancelScheduledValues(t); S.surdo.frequency.setTargetAtTime(Math.min(20000, S.ctx.sampleRate * .48), t, .1); S.surdoG.gain.cancelScheduledValues(t); S.surdoG.gain.setTargetAtTime(1, t, .1); },
  /* o tiro ganha espaco: o lugar abaixa e volta */
  abaixa(q, s = .7) { if (!S) return; const g = S.abaixo.gain, t = S.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(q, t, .012); g.setTargetAtTime(1, t + .12, s / 2.5); },
  passo() {
    if (J.fase !== faseAnt) mudaFase(); if (J.camera) { orelha.copy(J.camera.position); const q = J.camera.quaternion; inv.x = -q.x; inv.y = -q.y; inv.z = -q.z; inv.w = q.w; } this.orelha = orelha; if (!S) { if (agenda.length) agenda.length = 0; return; } const c = S.ctx, t = c.currentTime, n = performance.now();
    /* o jogo parou (menu de pausa)? O relogio J.t so para nesse caso */
    if (J.fase === 'jogo' && !document.hidden) { if (J.t !== tVivo) { tVivo = J.t; tParou = n; if (parada) descongela(); } else if (!parada && n - tParou > 90) congela(); } else { tVivo = -1; tParou = n; if (parada) descongela(); }
    if (c.state !== 'running') { for (let i = agenda.length - 1; i >= 0; i--) if (agenda[i].t < J.t) agenda.splice(i, 1); return; }
    /* contexto que diz que toca mas nao anda */
    if (t !== this.tCtx) { this.tCtx = t; this.nCtx = n; } else if (n - this.nCtx > 2500 && !document.hidden) this.travou = true;
    /* o aparelho demora para soltar o som (fone, alto-falante) e o compressor segura 6 ms: a marca sai adiantada para a batida chegar na hora */
    const lat = this.atraso = Math.min(.12, (c.outputLatency || c.baseLatency || 0) + .006); if (parada) relog.length = 0; const dj = parada ? 0 : folga(t - J.t) - (t - J.t); if (!parada) for (let i = agenda.length - 1; i >= 0; i--) { const a = agenda[i], f = a.t - J.t - lat + dj; if (f > .12) continue; agenda.splice(i, 1); if (f < -.25) continue; if (a.o.se && !a.o.se()) continue; a.o.t = Math.max(0, f); a.o.contato = true; const v = this.toca(a.nome, a.o); if (v !== NADA) v.marca = a.t; a.o.toca?.(v); }
    for (let i = vozes.length - 1; i >= 0; i--) { const v = vozes[i]; if (v.foi || t >= v.fim) { v.solta(); vozes[i] = vozes[vozes.length - 1]; vozes.pop(); } else if (v.p && !v.morre && !parada && (v.laco || v.fim - t > .08) && v.pi.v === v) v.nivel(); }
  }
};
/* diferenca entre o relogio do audio e o do jogo: o do audio anda em blocos e o do jogo em quadros, entao vale a mediana dos ultimos 7 quadros. Salto de verdade (engasgo, pausa) recomeca a conta */
const relog = [], ord = []; function folga(d) { const n = relog.length; if (n) { ord.length = 0; ord.push(...relog); ord.sort((a, b) => a - b); if (Math.abs(d - ord[n >> 1]) > .028) relog.length = 0; } relog.push(d); if (relog.length > 7) relog.shift(); ord.length = 0; ord.push(...relog); ord.sort((a, b) => a - b); return ord[ord.length >> 1]; }
/* pausa: tudo do jogo para no ponto em que estava e continua dali */
function congela() { parada = true; const c = S.ctx, t = c.currentTime; S.jogo.gain.cancelScheduledValues(t); S.jogo.gain.setTargetAtTime(0, t, .012); for (const v of vozes) { if (!doJogo(v.canal) || !v.src) continue; if (v.morre) { continue; } v.gelo = Math.max(0, (t - v.t0) * v.rate + v.off); v.resta = v.t0 - t; if (v.laco) v.gelo %= v.rec[1]; try { v.src.stop(t + .07); } catch {} v.fim = Infinity; } }
function descongela() { parada = false; const c = S.ctx, t = c.currentTime; S.jogo.gain.cancelScheduledValues(t); S.jogo.gain.setTargetAtTime(1, t, .015); for (const v of vozes) { if (v.gelo === undefined || v.foi || v.morre) continue; const g = v.gelo; v.gelo = undefined; const s = v.src; v.src = null; s?.disconnect(); if (!v.laco && g >= v.rec[1] - .005) { v.fim = 0; continue; } const b = v.bate - v.t0; v.toca(t + Math.max(0, v.resta), v.resta > 0 ? v.off : g); v.bate = v.resta > 0 ? v.t0 + b : t; } }
E.on('opcoes', o => { if (!S) return; const t = S.ctx.currentTime, p = (g, v) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(volume(v), t, .03); }; p(S.mestre, o.som); p(S.canal.int, o.volInt); p(S.canal.musica, o.musica); p(S.canal.amb, o.volAmb); });
E.on('nivel', perfil);
