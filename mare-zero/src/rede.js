/* Sala online ate 8. Um celular (dono) manda na partida; os outros falam direto com ele por WebRTC. Se a operadora nao deixar ligar direto, vai pelo correio (MQTT), com menos quadros.
   Se o dono sair ou congelar, o proximo da lista assume sozinho. Cada celular decide o proprio movimento e os proprios acertos. */
import { E, J, V, ang, mix, lim, rnd } from './base.js';
import { ARMAS } from './config.js';
import { Correio } from './mqtt.js';
import { Partida } from './partida.js';
import { novoAtor, tiraAtor, nasce, passos, troca } from './atores.js';
import { atira, ligaRede, facada, lanca } from './combate.js';
import { limpaNome } from './util.js';
const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ', KA = Object.keys(ARMAS), cod = n => Array.from({ length: n }, () => LET[Math.floor(Math.random() * LET.length)]).join(''), agora = () => performance.now() / 1000, r2 = v => Math.round(v * 100);
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const estado = a => [a.id, r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), Math.round(ang(a.yaw + a.recY) * 1000), Math.round((a.pitch + a.recP) * 1000), (a.vivo ? 1 : 0) | (a.agachado ? 2 : 0) | (a.mirando ? 4 : 0) | (a.chao ? 8 : 0) | (a.estado === 'recarregando' ? 16 : 0) | (a.corre ? 32 : 0) | (a.quer ? 64 : 0) | (a.silencio ? 128 : 0), KA.indexOf(a.arma), Math.round(a.vida)];
export const Rede = {
  eu: null, sala: null, cod: null, correio: null, pares: new Map(), papel: null, tE: 0, tQ: 0, tS: 0, visto: 0, ping: 0,
  meu() { return { id: this.eu, nome: limpaNome(J.op.nome) || 'Jogador', kit: J.op.arma1 }; },
  liga(c) { this.sai(); this.eu = this.eu || cod(2) + Math.random().toString(36).slice(2, 6); this.cod = c; J.online = true; const co = this.correio = new Correio('marezero/1/' + c + '/', this.eu, (t, o, de) => { if (this.correio === co) this.carta(t, o, de); }, l => { if (this.correio === co) E.emit('rede', { ligado: l }); }); /* carta atrasada de uma sala que ja deixei nao conta */ this.correio.escuta('s'); this.correio.escuta(this.eu); this.visto = agora(); },
  cria(cfg) { this.liga(cod(4)); this.papel = 'dono'; J.dono = true; this.sala = { ep: 1, dono: this.eu, cfg, fase: 'espera', gente: [this.meu()] }; this.publica(); return this.cod; },
  entra(c) { this.liga(c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)); this.papel = 'convidado'; J.dono = false; this.tEntrou = agora(); },
  publica() { if (this.papel === 'dono') { this.sala.t = Date.now(); this.correio.manda('s', this.sala, true); this.tS = agora(); E.emit('sala', this.sala); } },
  /* ---- sala: time, regras e remover. g.time = 0 | 1 | null (sorteado no comeco). So o dono grava; o convidado pede. ---- */
  poeTime(id, t) { const s = this.sala, g = s?.gente.find(x => x.id === id); if (!g || ![0, 1, null].includes(t)) return false; if (this.papel !== 'dono') { if (id === this.eu) this.para(s.dono, { k: 'tm', t }); return id === this.eu; } if (s.fase !== 'espera' || (t !== null && s.gente.filter(x => x.id !== id && x.time === t).length >= 5)) return false; g.time = t; this.publica(); return true; },
  regras(o) { if (this.papel !== 'dono') return false; Object.assign(this.sala.cfg, o); this.publica(); return true; },
  remove(id) { const s = this.sala; if (this.papel !== 'dono' || id === this.eu || !s.gente.some(g => g.id === id)) return false; (s.fora = s.fora || []).push(id); this.para(id, { k: 'fora' }); const p = this.pares.get(id); this.pares.delete(id); setTimeout(() => p?.pc?.close(), 500); this.saiu(id); return true; },
  /* quem nao escolheu time vai para o lado com menos gente */
  times() { const n = [0, 0], l = this.sala.gente; for (const g of l) if (g.time === 0 || g.time === 1) n[g.time]++; return new Map(l.map(g => { let t = g.time; if (t !== 0 && t !== 1) { t = n[0] <= n[1] ? 0 : 1; n[t]++; } return [g.id, t]; })); },
  sai() { if (!this.correio) return; const c = this.correio, d = this.sala; if (this.papel === 'dono' && d) { if (d.gente.length < 2) c.apaga('s'); else this.todos({ k: 'tchau' }); } else if (d) this.para(d.dono, { k: 'tchau' }); for (const p of this.pares.values()) p.pc?.close(); this.pares.clear(); this.correio = null; setTimeout(() => c.fecha(), 400); this.sala = null; this.papel = null; J.online = false; J.dono = true; },
  /* ---- envio ---- */
  para(id, o, rapido) { const p = this.pares.get(id), dc = p && (rapido ? p.r : p.c); if (dc?.readyState === 'open') { if (rapido && dc.bufferedAmount > 4e4) return; try { dc.send(JSON.stringify(o)); return; } catch {} } if (rapido) { const t = agora(); if (p && t - (p.tM || 0) < .115) return; if (p) p.tM = t; } this.correio?.manda(id, o); },
  todos(o, rapido, menos) { for (const g of this.sala?.gente || []) if (g.id !== this.eu && g.id !== menos) this.para(g.id, o, rapido); },
  /* ---- WebRTC ---- */
  par(id, oferece) {
    let p = this.pares.get(id); if (p?.pc && p.pc.connectionState !== 'failed' && p.pc.connectionState !== 'closed' && !oferece) return p; p?.pc?.close(); p = { id, visto: agora(), buf: [], of: 1e9 }; this.pares.set(id, p); if (!window.RTCPeerConnection) return p; let pc; try { pc = new RTCPeerConnection(ICE); } catch { return p; } p.pc = pc; p.fila = [];
    const canal = (d, r) => { p[r ? 'r' : 'c'] = d; d.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch { return; } this.recebe(o, id); }; d.onopen = () => E.emit('rede', { direto: true, id }); };
    pc.ondatachannel = e => canal(e.channel, e.channel.label === 'r'); pc.onicecandidate = e => e.candidate && this.correio?.manda(id, { k: 'ice', c: e.candidate.toJSON() }); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && p.pc === pc && oferece && this.sala?.dono === id) setTimeout(() => this.sala?.dono === id && this.pares.get(id) === p && this.par(id, true), 6000); };
    if (oferece) { canal(pc.createDataChannel('r', { ordered: false, maxRetransmits: 0 }), true); canal(pc.createDataChannel('c'), false); pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => this.correio?.manda(id, { k: 'sdp', d: pc.localDescription })).catch(() => {}); } return p;
  },
  async sinal(o, de) { try { if (o.k === 'sdp') { if (o.d.type === 'offer') { const p = this.par(de, false); if (p.pc?.signalingState !== 'stable' || p.pc?.remoteDescription) { p.pc?.close(); this.pares.delete(de); return this.sinal(o, de); } await p.pc.setRemoteDescription(o.d); await p.pc.setLocalDescription(await p.pc.createAnswer()); this.correio?.manda(de, { k: 'sdp', d: p.pc.localDescription }); for (const c of p.fila.splice(0)) p.pc.addIceCandidate(c).catch(() => {}); } else { const p = this.pares.get(de); if (p?.pc?.signalingState === 'have-local-offer') { await p.pc.setRemoteDescription(o.d); for (const c of p.fila.splice(0)) p.pc.addIceCandidate(c).catch(() => {}); } } } else { const p = this.pares.get(de); if (!p?.pc) return; if (p.pc.remoteDescription) p.pc.addIceCandidate(o.c).catch(() => {}); else p.fila.push(o.c); } } catch (e) { console.warn('sinal', e.message); } },
  /* ---- chegada ---- */
  carta(t, o, de) {
    if (t === 's') { if (!o || !o.gente) return; const s = this.sala; if (this.papel === 'dono') { if (o.ep > s.ep || (o.ep === s.ep && o.dono < this.eu && o.dono !== this.eu)) { this.papel = 'convidado'; J.dono = false; for (const p of this.pares.values()) p.pc?.close(); this.pares.clear(); this.sala = null; } else return; } if (this.sala && o.ep < this.sala.ep) return; const novo = !this.sala || this.sala.dono !== o.dono; this.sala = o; this.visto = agora(); if (novo || !o.gente.some(g => g.id === this.eu)) this.oi(); else if (!this.pares.has(o.dono)) this.par(o.dono, true); E.emit('sala', o); return; }
    if (o.k === 'sdp' || o.k === 'ice') this.sinal(o, de); else this.recebe(o, de);
  },
  oi() { const t = agora(); if (t - (this.tOi || 0) < .8) return; this.tOi = t; this.correio.manda(this.sala.dono, { k: 'oi', g: this.meu() }); },
  recebe(o, de) {
    if (!this.correio) return;
    const p = this.pares.get(de); if (p) p.visto = agora(); if (de === this.sala?.dono) this.visto = agora(); const a = J.atores.get(o.id);
    if (this.papel === 'dono') switch (o.k) {
      case 'oi': { const s = this.sala, i = s.gente.findIndex(g => g.id === de), g = { id: de, nome: limpaNome(o.g.nome) || 'Jogador', kit: o.g.kit in ARMAS ? o.g.kit : 'serra4' }; if (s.fora?.includes(de)) return this.correio.manda(de, { k: 'fora' }); if (i < 0 && s.gente.length >= 10) return this.correio.manda(de, { k: 'cheia' }); if (i < 0) s.gente.push(g); else s.gente[i] = { ...s.gente[i], ...g }; if (!this.pares.has(de)) this.pares.set(de, { id: de, visto: agora(), buf: [], of: 1e9 }); this.publica(); if (s.fase === 'jogo') this.poeNaPartida(g); break; }
      case 'tchau': this.saiu(de); break;
      case 'tm': if (o.t === 0 || o.t === 1 || o.t === null) this.poeTime(de, o.t); break;
      case 'u': { const b = J.atores.get(de); if (b) { this.guarda(b, o.e, o.t); b.quer = !!(o.e[6] & 64) && !!(o.e[6] & 1); } break; }
      case 'co': { const b = J.atores.get(de), I = Partida.int; if (b && I && typeof o.i === 'string') { o.d ? I.devolve(b, o.i) : I.compra(b, o.i); this.bolsa(b); } break; }
      case 'h': { const b = J.atores.get(o.id), at = J.atores.get(de); if (b && at && Partida.fase === 'jogando' && J.t >= b.prote && o.d > 0 && o.d < 400) Partida.fere(b, o.d, at, o.arma, o.parte, V(...o.dir)); break; }
      case 'g': { const b = J.atores.get(de), tp = o.tp || 'frag'; if (!b?.vivo || !(b.granadas?.[tp] > 0)) break; b.granadas[tp]--; this.visual(o, de); this.todos({ ...o, id: de }, false, de); break; }
      case 't': case 'f': case 'w': this.visual(o, de); this.todos({ ...o, id: de }, false, de); break;
      case 'kit': { const b = J.atores.get(de), g = this.sala.gente.find(x => x.id === de); if (o.a in ARMAS) { if (b) b.kit[0] = o.a; if (g) g.kit = o.a; } break; }
      case 'pi': this.para(de, { k: 'po', t: o.t }, true); break;
    } else switch (o.k) {
      case 'fora': if (de === this.sala?.dono || !this.sala) { this.sai(); Partida.fase !== 'parada' && Partida.encerra(); E.emit('removido', {}); } break;
      case 'cheia': E.emit('aviso-sala', 'A sala está cheia.'); break;
      case 'tchau': if (de === this.sala?.dono) { this.sala.gente = this.sala.gente.filter(g => g.id !== de); this.visto = -99; } break;
      case 'ini': Object.assign(Partida, { modo: o.p.modo, meta: o.p.meta, nivel: o.p.nivel, total: o.p.total, placar: [0, 0], resta: o.p.resta, fase: 'contagem', conta: o.p.conta }); for (const id of [...J.atores.keys()]) tiraAtor(id); Partida.int = Partida.novaInt(); this.quadro(o.q); this.sala.fase = 'jogo'; E.emit('partida', { fase: 'contagem' }); for (const [id, s] of o.r) { const b = J.atores.get(id); if (b) nasce(b, s); } break;
      case 'rd': if (Partida.int) { Partida.int.aplica(o.e, J.t); Partida.placar = Partida.int.placar; } break;
      case 'bo': { const a = J.eu; if (a) { Object.assign(a, { grana: o.g, colete: o.c, capacete: o.cp }); if (o.kit) { a.kit = o.kit; a.compras = o.co; if (o.gr) a.granadas = o.gr; } if (!a.kit.includes(a.arma) || (o.m && a.kit[o.m - 1])) { const k = (o.m && a.kit[o.m - 1]) || a.kit.find(Boolean); if (k !== a.arma) troca(a, k); } E.emit('compra', { a }); } break; }
      case 'q': this.quadro(o.q); break;
      case 's': this.foto(o); break;
      case 'd': { const b = J.atores.get(o.id), por = J.atores.get(o.por); if (b) { b.vida = o.v; b.tDano = J.t; E.emit('dano', { a: b, por, dano: o.d, arma: o.arma, parte: o.parte, dir: o.dir && V(...o.dir) }); } break; }
      case 'm': { const b = J.atores.get(o.id), por = J.atores.get(o.por), ass = J.atores.get(o.ass); if (b) { b.vivo = false; b.vida = 0; b.tMorte = J.t; b.mortes++; b.serie = 0; if (por) { por.kills++; por.serie = (por.serie || 0) + 1; } if (ass) ass.assist++; Partida.placar = o.pl; E.emit('morte', { a: b, por, arma: o.arma, parte: o.parte, dir: o.dir && V(...o.dir), ass }); E.emit('placar', Partida); } break; }
      case 'r': { const b = J.atores.get(o.id); if (b) { const k = Array.isArray(o.kit) ? o.kit : [o.kit, b.kit[1], b.kit[2]]; b.kit = k.filter(Boolean); b.nb = null; nasce(b, o.s); b.kit = k; } break; }
      case 'p': if (Partida.int && !['fim', 'parada'].includes(o.f)) break; Partida.fase = o.f; Partida.conta = o.conta; if (o.vence !== undefined) Partida.vence = o.vence; E.emit('partida', { fase: o.f }); break;
      case 't': case 'f': case 'g': case 'w': this.visual(o, o.id); break;
      case 'po': this.ping = Math.round((agora() - o.t) * 1000); break;
    }
  },
  saiu(id) { const s = this.sala; s.gente = s.gente.filter(g => g.id !== id); this.pares.get(id)?.pc?.close(); this.pares.delete(id); if (J.atores.has(id)) { E.emit('saiu', { nome: J.atores.get(id).nome }); tiraAtor(id); Partida.completa(); this.mandaQuadro(); } this.publica(); },
  /* ---- partida ---- */
  comeca() { const s = this.sala, tm = this.times(); s.fase = 'jogo'; J.dono = true; Partida.comeca(s.cfg, s.gente.map(g => ({ id: g.id, nome: g.nome, time: tm.get(g.id), eu: g.id === this.eu, kit: [g.kit || 'serra4', 'cais9', 'faca'] }))); this.publica(); this.mandaIni(); },
  mandaIni(so) { const o = { k: 'ini', p: { modo: Partida.modo, meta: Partida.meta, nivel: Partida.nivel, total: Partida.total, resta: Partida.resta, conta: Partida.conta }, q: this.tabela(), r: [...J.atores.values()].filter(a => a.vivo).map(a => [a.id, [a.pos.x, a.pos.y, a.pos.z, a.yaw]]) }; so ? this.para(so, o) : this.todos(o); if (so) this.para(so, { k: 'p', f: Partida.fase, conta: Partida.conta }); },
  poeNaPartida(g) { if (!J.atores.has(g.id)) { const a = novoAtor(g.id, g.nome, -1, 'remoto'); a.time = -1; if (Partida.times()) { const n = [0, 0]; for (const b of J.atores.values()) if (b !== a && b.tipo !== 'bot') n[b.time]++; a.time = (g.time === 0 || g.time === 1) && n[g.time] < 5 ? g.time : n[0] <= n[1] ? 0 : 1; const bot = [...J.atores.values()].find(b => b.tipo === 'bot' && b.time === a.time); if (bot && J.atores.size > Partida.total) tiraAtor(bot.id); } a.kit = [g.kit, 'cais9', 'faca']; Partida.completa(); Partida.int ? Partida.int.entrou(a) : Partida.poe(a); this.mandaQuadro(); } this.mandaIni(g.id); if (Partida.int) { this.para(g.id, { k: 'rd', e: Partida.int.foto(J.t) }); this.bolsa(J.atores.get(g.id)); } },
  volta() { if (this.papel !== 'dono') return; this.sala.fase = 'espera'; Partida.encerra(); this.todos({ k: 'p', f: 'parada', conta: 0 }); this.publica(); },
  tabela() { return { pl: Partida.placar, l: [...J.atores.values()].map(a => [a.id, a.nome, a.time, a.tipo === 'bot' ? 1 : 0, a.kills, a.mortes, a.assist, a.kit[0]]) }; },
  mandaQuadro() { this.tQ = agora(); this.todos({ k: 'q', q: this.tabela() }); },
  quadro(q) { const ids = new Set(q.l.map(x => x[0])); for (const id of [...J.atores.keys()]) if (!ids.has(id)) tiraAtor(id); for (const [id, nome, time, bot, k, m, s, kit] of q.l) { const a = J.atores.get(id) || novoAtor(id, nome, time, id === this.eu ? 'eu' : 'remoto'); a.nome = nome; a.time = time; a.bot = !!bot; a.kills = k; a.mortes = m; a.assist = s; if (id !== this.eu) a.kit[0] = kit; } Partida.placar = q.pl; E.emit('placar', Partida); },
  foto(o) { const p = this.pares.get(this.sala.dono) || this.semPar(this.sala.dono); if (o.t < (p.ult || 0)) return; p.ult = o.t; if (!Partida.int && Partida.fase !== o.f && o.f !== 'parada' && !(Partida.fase === 'fim')) { Partida.fase = o.f; E.emit('partida', { fase: o.f }); } if (!Partida.int && Math.abs(Partida.resta - o.r) > .7) Partida.resta = o.r; for (const e of o.a) { const a = J.atores.get(e[0]); if (!a) continue; if (a.tipo === 'eu') { const v = !!(e[6] & 1); if (v === a.vivo) { a.dif = 0; if (Math.abs(a.vida - e[8]) > 0 && J.t - a.tDano > .5) a.vida = e[8]; } else if ((a.dif = (a.dif || 0) + 1) > 22) { a.dif = 0; if (v) nasce(a, [e[1] / 100, e[2] / 100, e[3] / 100, e[4] / 1000]); else { a.vivo = false; a.tMorte = J.t; } } } else this.guarda(a, e, o.t); } },
  /* so o proprio jogador recebe o dinheiro e o que comprou */
  bolsa(a, m) { if (a && a.tipo === 'remoto' && !a.bot) this.para(a.id, { k: 'bo', g: a.grana, kit: a.kit, c: a.colete, cp: a.capacete, gr: typeof a.granadas === 'object' ? a.granadas : null, co: a.compras, m }); this.tQ = 0; },
  /* no meio da rodada: so dinheiro e colete. Kit e granadas nao vao, para nao devolver o que ele acabou de gastar */
  trocado(a) { if (a && a.tipo === 'remoto' && !a.bot) this.para(a.id, { k: 'bo', g: a.grana, c: a.colete, cp: a.capacete }); },
  semPar(id) { const p = { id, visto: agora(), buf: [], of: 1e9 }; this.pares.set(id, p); return p; },
  /* guarda a posicao que chegou, para mostrar um pouquinho atrasada e lisa */
  guarda(a, e, t) { const n = agora(), b = a.nb || (a.nb = { l: [], of: n - t, tr: .02 }), d = n - t; b.of = d < b.of ? d : b.of + (d - b.of) * .01; b.tr = mix(b.tr, d - b.of, .08); const u = b.l[b.l.length - 1]; if (u && t <= u.t) return; b.l.push({ t, x: e[1] / 100, y: e[2] / 100, z: e[3] / 100, w: e[4] / 1000, p: e[5] / 1000, f: e[6], a: KA[e[7]], v: e[8] }); if (b.l.length > 30) b.l.shift(); a.cru = e; },
  visual(o, id) { const a = J.atores.get(id); if (!a || a.tipo !== 'remoto') return; if (o.k === 't') { if (KA[o.a]) a.arma = KA[o.a]; a.tTiro = J.t; const y = a.yaw, p = a.pitch; atira(a, o.s, V(o.d[0], o.d[1], o.d[2]).divideScalar(1e4).normalize()); a.yaw = y; a.pitch = p; } else if (o.k === 'f') { a.arma = 'faca'; facada(a); } else if (o.k === 'g') lanca(a, { p: V(...o.p), v: V(...o.v), d: V(0, 0, -1), tipo: o.tp, t: o.tt }); else if (o.k === 'w') { if (o.r) E.emit('recarga', { a, arma: a.arma, dur: o.r, seca: o.s }); } },
  passo(dt) {
    if (!this.correio) return; const t = agora(), s = this.sala;
    if (this.papel === 'dono') { if (t - this.tS > 4) this.publica(); for (const g of [...s.gente]) if (g.id !== this.eu) { const p = this.pares.get(g.id); if (p && t - p.visto > 14) this.saiu(g.id); } }
    else { if (!s) { if (t - this.tEntrou > 9 && !this.avisou) { this.avisou = true; E.emit('aviso-sala', this.correio.ligado ? 'Não achei essa sala. Confira o código.' : 'Sem internet para achar a sala.'); } return; } if (!s.gente.some(g => g.id === this.eu) || (s.fase === 'jogo' && !J.eu)) this.oi(); if (t - (this.tPi || 0) > 2) { this.tPi = t; this.para(s.dono, { k: 'pi', t }, true); } const vivos = s.gente.filter(g => g.id !== s.dono), i = vivos.findIndex(g => g.id === this.eu); if (i >= 0 && t - this.visto > 6 + i * 2.5) this.assume(); }
    if (!s || s.fase !== 'jogo' || Partida.fase === 'parada') return;
    for (const a of J.atores.values()) if (a.tipo === 'remoto') this.mexe(a, dt, t);
    if (t - this.tE > 1 / (this.papel === 'dono' ? 15 : 20)) { this.tE = t; if (this.papel === 'dono') { this.todos({ k: 's', t, f: Partida.fase, r: Math.round(Partida.resta * 10) / 10, a: [...J.atores.values()].map(a => a.tipo === 'remoto' && a.cru ? [a.id, ...a.cru.slice(1, 6), (a.cru[6] & ~1) | (a.vivo ? 1 : 0), a.cru[7], Math.round(a.vida)] : estado(a)) }, true); if (t - this.tQ > 4) { this.mandaQuadro(); if (Partida.int) this.todos({ k: 'rd', e: Partida.int.foto(J.t) }); } } else if (J.eu) this.para(s.dono, { k: 'u', t, e: estado(J.eu) }, true); }
  },
  mexe(a, dt, t) {
    const b = a.nb; if (!b || !b.l.length || !a.vivo) return; const alvo = t - b.of - lim(.085 + b.tr * 1.6, .09, .4), l = b.l; let i = l.length - 1; while (i > 0 && l[i].t > alvo) i--; const p = l[i], q = l[i + 1]; let x, y, z, w, pt; if (q && p.t <= alvo) { const f = (alvo - p.t) / (q.t - p.t), sal = Math.hypot(q.x - p.x, q.z - p.z) > 4; const g = sal ? 1 : f; x = mix(p.x, q.x, g); y = mix(p.y, q.y, g); z = mix(p.z, q.z, g); w = p.w + ang(q.w - p.w) * f; pt = mix(p.p, q.p, f); } else { x = p.x; y = p.y; z = p.z; w = p.w; pt = p.p; } if (dt > 0) { const k = 1 - Math.exp(-14 * dt); a.vel.x = mix(a.vel.x, lim((x - a.pos.x) / dt, -8, 8), k); a.vel.z = mix(a.vel.z, lim((z - a.pos.z) / dt, -8, 8), k); a.vel.y = (y - a.pos.y) / dt; } a.pos.set(x, y, z); a.yaw = w; a.pitch = pt; const u = q && (alvo - p.t) / (q.t - p.t) > .5 ? q : p; a.agachado = !!(u.f & 2); a.ag += ((a.agachado ? 1 : 0) - a.ag) * Math.min(1, dt * 13); a.mirando = !!(u.f & 4); a.ads = lim(a.ads + (a.mirando ? dt : -dt) * 5, 0, 1); const ch = !!(u.f & 8); if (ch && !a.chao) E.emit('pouso', { a, forca: .4, mat: 'concreto' }); if (!ch && a.chao) E.emit('pulo', { a }); a.chao = ch; a.corre = !!(u.f & 32); a.silencio = !!(u.f & 128); a.estado = u.f & 16 ? 'recarregando' : 'pronta'; if (u.a && u.a !== a.arma) { a.arma = u.a; E.emit('troca', { a, arma: u.a }); } if (this.papel !== 'dono') a.vida = u.v; passos(a, dt);
  },
  assume() { const s = this.sala, velho = s.dono; this.papel = 'dono'; J.dono = true; s.ep++; s.dono = this.eu; s.gente = s.gente.filter(g => g.id !== velho); for (const p of this.pares.values()) p.pc?.close(); this.pares.clear(); for (const g of s.gente) if (g.id !== this.eu) this.semPar(g.id); this.publica(); if (s.fase === 'jogo') { tiraAtor(velho); for (const a of J.atores.values()) if (a.bot && a.tipo === 'remoto') { a.tipo = 'bot'; a.ia = null; if (!a.mun[a.arma]) a.mun[a.arma] = { pente: ARMAS[a.arma].pente, reserva: ARMAS[a.arma].reserva }; a.estado = 'pronta'; } for (const a of J.atores.values()) if (Partida.int && a.grana === undefined) { const v = a.vivo, k = a.kit; Partida.int.zera(a); if (v) a.kit = k; } Partida.completa(); this.mandaQuadro(); if (Partida.fase === 'fim') this.volta(); } E.emit('assumi', {}); },
  /* ---- chamado pelo combate ---- */
  tiro(a, s, d) { this.ev({ k: 't', s, a: KA.indexOf(a.arma), d: [d.x, d.y, d.z].map(v => Math.round(v * 1e4)) }, a); },
  evento(k, a, x) { this.ev(k === 'g' ? { k, p: x.p.toArray().map(v => +v.toFixed(2)), v: x.v.toArray().map(v => +v.toFixed(2)), tp: x.tipo, tt: x.t } : { k, ...x }, a); },
  ev(o, a) { if (!this.sala || a.tipo === 'remoto') return; if (this.papel === 'dono') this.todos({ ...o, id: a.id }); else this.para(this.sala.dono, o); },
  acerto(a, b, d, arma, parte, dir) { if (this.sala) this.para(this.sala.dono, { k: 'h', id: b.id, d: Math.round(d), arma, parte, dir: dir.toArray().map(v => +v.toFixed(2)) }); },
  kit(k) { const g = this.sala?.gente.find(x => x.id === this.eu); if (g) g.kit = k; if (this.papel === 'dono') this.publica(); else if (this.sala) this.para(this.sala.dono, { k: 'kit', a: k }); }
};
ligaRede(Rede);
const dono = () => Rede.papel === 'dono' && Rede.sala?.fase === 'jogo', ar = d => d && d.toArray().map(v => +v.toFixed(2));
E.on('dano', x => dono() && Rede.todos({ k: 'd', id: x.a.id, por: x.por?.id, d: x.dano, v: x.a.vida, arma: x.arma, parte: x.parte, dir: ar(x.dir) }));
E.on('morte', x => dono() && Rede.todos({ k: 'm', id: x.a.id, por: x.por?.id, ass: x.ass?.id, arma: x.arma, parte: x.parte, dir: ar(x.dir), pl: Partida.placar }));
E.on('renasce', x => dono() && (Partida.int?.rodada || Partida.fase === 'jogando') && Rede.todos({ k: 'r', id: x.a.id, s: [...x.a.pos.toArray(), x.a.yaw], kit: x.a.kit }));
E.on('partida', x => dono() && x.fase !== 'contagem' && x.fase !== 'parada' && Rede.todos({ k: 'p', f: x.fase, conta: Partida.conta, vence: Partida.vence ?? null }));
const rodada = () => dono() && Partida.int && Rede.todos({ k: 'rd', e: Partida.int.foto(J.t) });
E.on('rodada', d => { rodada(); if (dono() && d.fase !== 'acao') for (const a of J.atores.values()) Rede.bolsa(a); }); E.on('objetivo', rodada); E.on('compra', d => dono() && d.a.tipo === 'remoto' && Rede.bolsa(d.a, d.v == null ? 0 : d.v + 1)); E.on('morte', d => dono() && Partida.int && d.por && Rede.trocado(d.por)); E.on('dano', d => dono() && Partida.int && Rede.trocado(d.a));
E.on('pede-compra', d => Rede.papel === 'convidado' && Rede.sala && Rede.para(Rede.sala.dono, { k: 'co', i: d.i, d: d.devolve ? 1 : 0 }));
E.on('recarga', x => x.a.tipo !== 'remoto' && Rede.ev({ k: 'w', r: x.dur, s: x.seca }, x.a));
addEventListener('pagehide', () => { if (Rede.sala && !window.MZ_TESTE) { if (Rede.papel === 'dono') Rede.todos({ k: 'tchau' }); else Rede.para(Rede.sala.dono, { k: 'tchau' }); } });
