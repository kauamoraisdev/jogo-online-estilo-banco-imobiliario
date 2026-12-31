/* Eco do Duelo: depois do confronto, os ultimos 6 s da PROPRIA mira, com os tiros, os impactos, uma dica tirada dos dados e o botao de repetir. Dono: mz-bots.
   ===== CONTRATO (menu e HUD) =====
   Eco.ultimo        o confronto mais recente, ou null (nenhum, ou ainda travado).      Eco.lista   os ultimos 12, do mais novo para o mais velho ([] enquanto travado).
   Eco.livre         false durante partida online e Intervencao: a analise so aparece depois do fim da partida.      Eco.guardados   quantos esperam o fim (para escrever 'n duelos para rever').
   Eco.desenha(canvas, eco, t)   desenha o quadro no instante t (segundos, 0..eco.dur; sem t = o confronto inteiro). Use um canvas deitado, a partir de 300 x 150 px na tela.
   Eco.toca(canvas, eco, {vel = 1, repete = true, passo(t)})   roda o replay e devolve {para()}. Chame para() ao fechar a tela.
   Eco.repete(eco = Eco.ultimo)  abre o treino na mesma situacao: eu onde estava, o adversario da maquina onde EU o vi primeiro, mesmas armas. Encerra a partida atual. false = nao da (online, ou nunca vi o adversario): esconda o botao com Eco.podeRepetir(eco).
   Evento E 'eco' {eco, livre}  confronto gravado (eco = null se ainda travado)   ·   E 'eco-livre' {lista}  a partida acabou e a analise foi liberada.
   eco = { id, venceu, nome (do adversario), arma, armaDele, dist (m), visto (vi o adversario?), dur (s), dica (texto pronto), tipo (qual dica),
           tiros: [{t, x, y, esp, solto, vel, ads, acertou, parte, abriu, oculto, balas:[x, y, parte, ...]}],
           resumo: { tiros, acertos, cabeca, andando, abriram, reacao (s ate o 1o tiro, ou null), ate (s ate o 1o acerto, ou null) }, q (amostras, ver K), n }
     x, y = metros no plano do adversario: x para a direita, y acima dos pes dele. null = ele nao estava a vista.  parte: 0 errou, 1 corpo, 2 cabeca, 3 perna.
   ===== REGRA DE HONESTIDADE =====
   So entra a posicao do adversario nos instantes em que ele estava na minha tela sem parede, fumaca ou clarao na frente. Acerto em quem eu nao via vira 'oculto': conta, mas sem lugar. Quem me matou sem eu ver nao tem posicao, distancia nem arma aqui.
   Os numeros da dica saem dos mesmos dados do desenho. Grava num anel fixo: nada e criado por quadro. */
import { E, J, V, lim, ang } from './base.js';
import { ARMAS } from './config.js';
import { espalha, inimigo } from './atores.js';
import { Partida } from './partida.js';
import { Treino, vejo } from './treino.js';
/* ===== anel: 60 amostras por segundo ===== */
const DUR = 6, NQ = 368, F = 12, FA = 6, NA = 4, L = F + NA * FA, anel = new Float32Array(NQ * L), tq = new Float64Array(NQ);
const NT = 160, FT = 9, tiros = new Float32Array(NT * FT), tt = new Float64Array(NT), NB = 640, FB = 6, balas = new Float32Array(NB * FB);
let nq = 0, nt = 0, nb = 0, nEco = 0, tVazio = -99, lista = [], trava = false, tFimAnt = -99; const vis = [null, null, null, null]; let nv = 0;
const num = a => a.ecoN || (a.ecoN = ++nEco), P = { x: 0, y: 0 };
/* onde a linha (yaw, pitch) que sai do olho de a passa no plano do alvo b: x para a direita, y acima dos pes */
function plano(ex, ey, ez, yaw, pitch, bx, by, bz) { const hx = bx - ex, hz = bz - ez, d = Math.hypot(hx, hz), g = ang(yaw - Math.atan2(-hx, -hz)); if (d < .2 || Math.abs(g) > 1.3) { P.x = P.y = NaN; return d; } P.x = -Math.tan(g) * d; P.y = ey + Math.tan(pitch) * d / Math.cos(g) - by; return d; }
const alturaOlho = a => a.pos.y + 1.66 - .52 * a.ag;
/* amostras do confronto congelado: K = nomes dos campos de eco.q */
export const K = { t: 0, x: 1, y: 2, vis: 3, ag: 4, solto: 5, vel: 6, velDele: 7, ads: 8, dist: 9, n: 10 };
export const Eco = {
  K, get livre() { return !trava; }, get ultimo() { return trava ? null : lista[0] || null; }, get lista() { return trava ? [] : lista; }, get guardados() { return trava ? lista.length : 0; },
  /* chamado por passoBots a cada 1/60 s do relogio fixo (tambem no convidado) */
  passo() {
    const a = J.eu; if (!a || !a.vivo || Partida.fase !== 'jogando') { nv = 0; return; } const i = nq % NQ, o = i * L; tq[i] = J.t; anel[o] = a.yaw + a.recY; anel[o + 1] = a.pitch + a.recP; anel[o + 2] = a.pos.x; anel[o + 3] = a.pos.y; anel[o + 4] = a.pos.z; anel[o + 5] = a.ag; anel[o + 6] = a.solto; anel[o + 7] = Math.hypot(a.vel.x, a.vel.z); anel[o + 8] = a.ads; anel[o + 9] = espalha(a);
    nv = 0; for (const b of J.atores.values()) { if (nv >= NA) break; if (!inimigo(a, b) || !vejo(a, b)) continue; const p = o + F + nv * FA; anel[p] = num(b); anel[p + 1] = b.pos.x; anel[p + 2] = b.pos.y; anel[p + 3] = b.pos.z; anel[p + 4] = b.ag; anel[p + 5] = b.yaw; vis[nv++] = b; } for (let k = nv; k < NA; k++) anel[o + F + k * FA] = 0; nq++;
  },
  podeRepetir(u = this.ultimo) { return !!(u && u.visto && u.lugar && !J.online); },
  repete(u = this.ultimo) { if (!this.podeRepetir(u)) return false; const l = u.lugar; return Treino.exercicio('eco', { nivel: u.nivel, eco: { eu: l.eu, bot: l.bot, arma: u.arma, armaBot: u.armaDele } }); },
  desenha, toca
};
/* ===== o que acontece no meio ===== */
E.on('tiro', d => {
  const a = J.eu; if (d.a !== a || !a || !ARMAS[d.arma]?.pente) return; const i = nt % NT, o = i * FT, y = a.yaw + a.recY, p = a.pitch + a.recP, ey = alturaOlho(a); let b = null, m = 1.2; for (let k = 0; k < nv; k++) { const c = vis[k]; if (!c.vivo) continue; const g = Math.abs(ang(y - Math.atan2(a.pos.x - c.pos.x, a.pos.z - c.pos.z))); if (g < m) { m = g; b = c; } }
  tt[i] = J.t; tiros[o] = b ? num(b) : 0; if (b) plano(a.pos.x, ey, a.pos.z, y, p, b.pos.x, b.pos.y, b.pos.z); tiros[o + 1] = b ? P.x : NaN; tiros[o + 2] = b ? P.y : NaN; tiros[o + 3] = espalha(a); tiros[o + 4] = a.solto; tiros[o + 5] = Math.hypot(a.vel.x, a.vel.z); tiros[o + 6] = a.ads; tiros[o + 7] = nb; tiros[o + 8] = d.dirs.length;
  for (const dir of d.dirs) { const q = (nb++ % NB) * FB; let h = null; for (const x of d.hits) if (x.dir === dir && x.alvo && inimigo(a, x.alvo)) { h = x; break; } balas[q] = h ? num(h.alvo) : 0; balas[q + 1] = h ? (h.parte === 'cabeca' ? 2 : h.parte === 'perna' ? 3 : 1) : 0; balas[q + 2] = h && !vis.slice(0, nv).includes(h.alvo) ? 1 : 0; const c = h && !balas[q + 2] ? h.alvo : b; if (c) plano(a.pos.x, ey, a.pos.z, Math.atan2(-dir.x, -dir.z), Math.asin(lim(dir.y, -1, 1)), c.pos.x, c.pos.y, c.pos.z); balas[q + 3] = c ? P.x : NaN; balas[q + 4] = c ? P.y : NaN; } nt++;
});
E.on('vazio', d => { if (d.a === J.eu) tVazio = J.t; });
E.on('renasce', d => { if (d.a === J.eu) { nq = nt = nb = nv = 0; tFimAnt = -99; tVazio = -99; } });
E.on('partida', d => {
  if (d.fase === 'contagem') { trava = J.online || !!Partida.int; if (Partida.modo !== 'treino' || Partida.opcoes?.exercicio !== 'eco') lista = []; nq = nt = nb = nv = 0; tFimAnt = -99; }
  else if (d.fase === 'fim') { if (trava) { trava = false; if (lista.length) E.emit('eco-livre', { lista }); } } else if (d.fase === 'parada') trava = false;
});
E.on('morte', d => { const e = J.eu; if (!e || !d.por || d.por === d.a) return; const b = d.a === e ? d.por : d.por === e ? d.a : null; if (!b || !inimigo(e, b)) return; const u = congela(e, b, b === d.a); tFimAnt = J.t; if (!u) return; lista.unshift(u); if (lista.length > 12) lista.pop(); E.emit('eco', { eco: trava ? null : u, livre: !trava }); });
/* ===== congela: copia o trecho do anel que interessa e tira as contas ===== */
function congela(a, b, venceu) {
  const t1 = J.t, id = b.ecoN || 0, min = Math.max(t1 - DUR, tFimAnt), i0 = Math.max(0, nq - NQ + 1); let ini = nq, visto = false, prim = -1, ult = -1; for (let i = nq - 1; i >= i0 && tq[i % NQ] >= min; i--) { ini = i; if (id && acha(i, id) >= 0) { visto = true; prim = i; if (ult < 0) ult = i; } }
  /* tiros do trecho */
  const l = []; for (let k = Math.max(0, nt - NT); k < nt; k++) { const i = k % NT, o = i * FT; if (tt[i] < min) continue; const n = tiros[o + 8], s = tiros[o + 7]; if (nb - s > NB) continue; const T = { t: tt[i], x: nulo(tiros[o + 1]), y: nulo(tiros[o + 2]), esp: tiros[o + 3], solto: tiros[o + 4], vel: tiros[o + 5], ads: tiros[o + 6], acertou: false, parte: 0, abriu: false, oculto: false, balas: [], outro: tiros[o] !== id && tiros[o] !== 0 }; let des = 0;
    for (let g = 0; g < n; g++) { const q = ((s + g) % NB) * FB, meu = balas[q] === id, pt = meu ? balas[q + 1] : 0; if (balas[q] && !meu) T.outro = true; if (meu) { T.acertou = true; T.outro = false; if (balas[q + 2]) T.oculto = true; if (pt === 2 || !T.parte) T.parte = pt; } T.balas.push(meu && balas[q + 2] ? null : nulo(balas[q + 3]), meu && balas[q + 2] ? null : nulo(balas[q + 4]), pt); des = Math.max(des, Math.hypot(balas[q + 3] - tiros[o + 1], balas[q + 4] - tiros[o + 2]) || 0); } T.abriu = n === 1 && !T.acertou && T.solto > .1 && des > .12; if (!T.outro) l.push(T); }
  if (!visto && !l.length && venceu) return null; // granada em quem eu nao via: nao ha o que rever
  /* comeca 1 s antes de ver (ou do primeiro tiro) */
  const tIni = Math.min(prim >= 0 ? tq[prim % NQ] : t1, l.length ? l[0].t : t1), t0 = Math.max(min, Math.min(tIni - 1, t1 - 1.5)); while (ini < nq - 1 && tq[ini % NQ] < t0) ini++; const n = nq - ini, q = new Float32Array(Math.max(0, n) * K.n), z = tq[ini % NQ] || t1; let sd = 0, nd = 0, pv = -1, px = 0, pz = 0;
  for (let k = 0; k < n; k++) { const i = (ini + k) % NQ, o = i * L, w = k * K.n, p = id ? acha(ini + k, id) : -1; q[w] = tq[i] - z; q[w + 5] = anel[o + 6]; q[w + 6] = anel[o + 7]; q[w + 8] = anel[o + 8]; if (p < 0) { q[w + 1] = q[w + 2] = NaN; pv = -1; continue; } const bx = anel[p + 1], bz = anel[p + 3], dd = plano(anel[o + 2], anel[o + 3] + 1.66 - .52 * anel[o + 5], anel[o + 4], anel[o], anel[o + 1], bx, anel[p + 2], bz); q[w + 1] = P.x; q[w + 2] = P.y; q[w + 3] = 1; q[w + 4] = anel[p + 4]; q[w + 9] = dd; sd += dd; nd++; if (pv >= 0) { const v = Math.hypot(bx - px, bz - pz) * 60; q[w + 7] = q[pv + 7] + (v - q[pv + 7]) * .25; } pv = w; px = bx; pz = bz; }
  for (const T of l) T.t = Math.max(0, T.t - z); const pr = prim >= 0 ? tq[prim % NQ] - z : null, u = { id: ++nEco, venceu, nome: b.nome, arma: a.arma, armaDele: visto || venceu ? b.arma : null, dist: nd ? sd / nd : 0, visto, dur: Math.max(.5, t1 - z), nivel: b.nivel || Partida.nivel, tiros: l, q, n, tVi: pr, tVazio: tVazio >= z ? tVazio - z : null };
  if (visto) { const i = (Math.max(ini, prim - 60) % NQ) * L, p = acha(prim, id); u.lugar = { eu: [anel[i + 2], anel[i + 3], anel[i + 4], anel[i], lim(anel[i + 1], -1, 1)], bot: [anel[p + 1], anel[p + 2], anel[p + 3], anel[p + 5]] }; }
  const c = f => l.filter(f).length, t2 = pr === null ? null : l.find(T => T.t >= pr - .05), t3 = pr === null ? null : l.find(T => T.acertou && T.t >= pr - .05); u.resumo = { tiros: l.length, acertos: c(T => T.acertou), cabeca: c(T => T.parte === 2), andando: c(T => T.solto > .1), abriram: c(T => T.abriu), reacao: t2 ? Math.max(0, t2.t - pr) : null, ate: t3 ? Math.max(0, t3.t - pr) : null }; dica(u); return u;
}
const nulo = v => Number.isNaN(v) ? null : v;
function acha(i, id) { const o = (i % NQ) * L + F; for (let k = 0; k < NA; k++) if (anel[o + k * FA] === id) return o + k * FA; return -1; }
/* ===== dica: cada regra olha os dados e da uma nota; ganha a maior. Todo numero escrito e contado no trecho gravado ===== */
const virg = (v, c = 1) => v.toFixed(c).replace('.', ','), topo = ag => 1.85 - .5 * ag;
function dica(u) {
  const r = u.resumo, l = u.tiros, n = l.length, c = []; const d = (tipo, nota, texto) => c.push({ tipo, nota, texto }), ag = t => { let k = Math.min(u.n - 1, Math.round(t * 60)); return u.q[k * K.n + K.ag] || 0; }, precisa = n ? r.acertos / n : 0;
  if (!u.visto && !u.venceu) d('nao-viu', 100, 'Você caiu sem ver de onde veio o tiro. Antes de parar, encoste numa parede e olhe as entradas uma por uma.');
  if (u.visto && !n && !u.venceu) { const s = u.dur - u.tVi; d('nao-atirou', 90, s < .45 ? `Ele apareceu e em ${virg(s)} s você já tinha caído. Entre com a mira apontada para onde ele pode estar.` : `Você teve o adversário na tela por ${virg(s)} s e não atirou.`); }
  if (r.abriram >= 2 && r.abriram / n >= .3) d('andando', 40 + 50 * r.abriram / n, `Você atirou andando: ${r.abriram} de ${n} tiros abriram. Pare um instante antes.`);
  /* recuo: do 4o tiro de cada rajada em diante, quantos passaram por cima */
  let raj = 0, ant = -9, tarde = 0, cima = 0; for (const T of l) { raj = T.t - ant < .2 ? raj + 1 : 1; ant = T.t; if (raj < 4 || T.balas[1] === null) continue; tarde++; if (!T.acertou && T.balas[1] > topo(ag(T.t)) && Math.abs(T.balas[0]) < 1.2) cima++; } if (cima >= 2 && tarde >= 3 && cima / tarde >= .4) d('recuo', 45 + 40 * cima / tarde, `O recuo levou a mira para cima: do 4º tiro em diante, ${cima} de ${tarde} passaram por cima. Puxe a mira para baixo ou solte rajadas curtas.`);
  const quadril = l.filter(T => T.ads < .5), qa = quadril.filter(T => T.acertou).length; if (u.visto && u.dist > 13 && quadril.length >= 3 && qa / quadril.length < .4 && ARMAS[u.arma].miraFov && ARMAS[u.arma].tipo !== 'escopeta') d('sem-mira', 62, `Você atirou sem mirar a ${Math.round(u.dist)} m: ${qa} de ${quadril.length} acertaram. Nessa distância, mire antes.`);
  if (u.tVi !== null) { const w = Math.min(u.n - 1, Math.round(u.tVi * 60) + 1) * K.n, x = u.q[w + K.x], y = u.q[w + K.y], dd = u.q[w + K.dist] || 1, alto = topo(u.q[w + K.ag]) - .15; if (!Number.isNaN(y)) { const g = Math.round(Math.atan2(Math.abs(x), dd) * 57.3); if (alto - y > .7 && y > -3 && g < 40) d('mira-baixa', u.venceu ? 30 : 48 + Math.min(20, (alto - y) * 10), `Sua mira estava ${virg(alto - y)} m abaixo da cabeça quando ele apareceu. Ande com a mira na altura da cabeça.`); else if (g > 22 && !u.venceu) d('mira-longe', 50, `Ele apareceu a ${g}° da sua mira. Aponte para a entrada antes de passar por ela.`); } }
  if (r.reacao !== null && r.reacao > .7 && !u.venceu) d('demorou', 47 + Math.min(15, r.reacao * 8), `Você levou ${virg(r.reacao)} s para dar o primeiro tiro depois de ver o adversário.`);
  if (u.tVazio !== null && !u.venceu && l.length && u.dur - u.tVazio < 3) d('pente', 66, u.dist < 14 ? 'O pente acabou no meio da troca. De perto, puxar a pistola é mais rápido que recarregar.' : 'O pente acabou no meio da troca. Volte para trás da cobertura antes de recarregar.');
  const cego = l.filter(T => T.x === null && !T.acertou).length; if (cego >= 4 && cego / n >= .4 && u.visto) d('a-toa', 52, `${cego} de ${n} tiros saíram sem o adversário na sua tela. Guarde o pente para quando ele aparecer.`);
  let antes = 0; for (const T of l) { if (T.x === null || T.acertou || Math.abs(T.x) < .55) break; antes++; } if (antes >= 2) d('pressa', 44 + antes * 4, `Os ${antes} primeiros tiros saíram com a mira ainda ao lado dele. Espere a mira encostar para apertar.`);
  if (u.venceu && n && precisa >= .4) d('boa', 70, r.cabeca && n <= 3 ? `Boa! ${n === 1 ? 'Um tiro só, na cabeça' : r.acertos + ' de ' + n + ' tiros, com acerto na cabeça'}, a ${Math.round(u.dist)} m.` : `Boa! ${r.acertos} de ${n} ${n === 1 ? 'tiro' : 'tiros'} no alvo${n > 1 && r.andando <= n * .25 ? ', quase todos com você parado' : ''}.`);
  d('geral', 1, n ? `Você acertou ${r.acertos} de ${n} ${n === 1 ? 'tiro' : 'tiros'}${u.visto ? ` a ${Math.round(u.dist)} m` : ''}.${u.visto && !u.venceu ? ' Repita a situação e capriche nos dois primeiros.' : ''}` : 'Sem tiros seus neste confronto.');
  c.sort((x, y) => y.nota - x.nota); u.dica = c[0].texto; u.tipo = c[0].tipo;
}
/* ===== desenho: a esquerda o adversario e o caminho da mira sobre ele; a direita a linha do tempo (meu passo, o passo dele, tiros) ===== */
const COR = { fundo: '#0f191e', painel: '#142329', corpo: '#2b4048', borda: '#5d7a85', grade: '#22343b', caminho: '#189bc0', texto: '#e6ecec', fraco: '#93a5ab', acerto: '#c98f0c', erro: '#e6ecec' };
function desenha(cv, u, t) {
  const g = cv?.getContext?.('2d'); if (!g || !u) return false; const W = cv.clientWidth || cv.width, H = cv.clientHeight || cv.height, dpr = Math.min(3, globalThis.devicePixelRatio || 1); if (cv.clientWidth && (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr))) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const e = cv.width / W; g.setTransform(e, 0, 0, e, 0, 0); const todo = t === undefined || t === null, T = todo ? u.dur : lim(t, 0, u.dur), fs = lim(H / 17, 10, 14), fonte = p => `${p} ${fs}px ${cv.isConnected ? getComputedStyle(cv).fontFamily : 'system-ui, sans-serif'}`;
  g.fillStyle = COR.fundo; g.fillRect(0, 0, W, H); const pw = Math.min(W * .46, H * 1.05), q = u.q, N = K.n; g.textBaseline = 'alphabetic'; g.lineJoin = g.lineCap = 'round';
  /* painel da mira */
  g.save(); g.beginPath(); g.rect(0, 0, pw, H); g.clip(); g.fillStyle = COR.painel; g.fillRect(0, 0, pw, H);
  if (u.visto) {
    let mx = 1.15, my = 2.05; for (const s of u.tiros) for (let k = 0; k < s.balas.length; k += 3) if (s.balas[k] !== null) { mx = Math.max(mx, Math.min(2.4, Math.abs(s.balas[k]) + .2)); my = Math.max(my, Math.min(3.4, s.balas[k + 1] + .2)); } const base = fs + 14, esc = Math.min(pw / 2 / mx, (H - base - 6) / my), cx = pw / 2, chao = H - base, X = x => cx + x * esc, Y = y => chao - y * esc; let k1 = 0; while (k1 < u.n - 1 && q[(k1 + 1) * N] <= T) k1++; let kv = k1; while (kv > 0 && !q[kv * N + K.vis]) kv--; const ag = q[kv * N + K.ag], some = !q[k1 * N + K.vis] && !todo;
    g.strokeStyle = COR.grade; g.lineWidth = 1; g.beginPath(); g.moveTo(0, chao); g.lineTo(pw, chao); g.stroke(); g.fillStyle = COR.fraco; g.font = fonte(400); g.globalAlpha = some ? .4 : 1; silhueta(g, X, Y, esc, ag); g.globalAlpha = 1;
    /* caminho da mira: fraco inteiro, forte no ultimo segundo */
    const linha = (a, b, alfa, lw) => { g.globalAlpha = alfa; g.lineWidth = lw; g.strokeStyle = COR.caminho; g.beginPath(); let on = false; for (let k = a; k <= b; k++) { const w = k * N, x = q[w + 1], y = q[w + 2]; if (!q[w + 3] || Number.isNaN(x)) { on = false; continue; } on ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); on = true; } g.stroke(); g.globalAlpha = 1; }; linha(0, k1, todo ? .9 : .35, 2); if (!todo) linha(Math.max(0, k1 - 60), k1, 1, 2);
    for (const s of u.tiros) if (s.t <= T + 1e-3) for (let k = 0; k < s.balas.length; k += 3) if (s.balas[k] !== null) marca(g, lim(X(s.balas[k]), 6, pw - 6), lim(Y(s.balas[k + 1]), 6, H - 6), s.balas[k + 2], s.balas.length > 3 ? 2.6 : 4.2, COR.painel);
    const w = k1 * N; if (!todo && q[w + 3]) { const x = X(q[w + 1]), y = Y(q[w + 2]); g.strokeStyle = COR.texto; g.lineWidth = 1.5; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 4, y + b * 4); g.lineTo(x + a * 10, y + b * 10); } g.stroke(); }
    g.fillStyle = COR.fraco; g.textAlign = 'left'; g.fillText(some ? 'Fora da sua visão' : `${Math.round(q[kv * N + K.dist])} m`, 8, H - 8);
  } else { g.fillStyle = COR.fraco; g.font = fonte(400); g.textAlign = 'center'; g.fillText('Você não viu', pw / 2, H / 2 - 2); g.fillText('o adversário', pw / 2, H / 2 + fs + 2); } g.restore();
  /* linha do tempo */
  const x0 = pw + 14, x1 = W - 12, larg = x1 - x0, X = s => x0 + s / u.dur * larg, yT = fs * 2.6 + 8, h = Math.max(12, (H - yT - fs * 5.4 - 14) / 2), y1 = yT + fs + 8 + h, y2 = y1 + fs + 8 + h; g.font = fonte(400); g.textAlign = 'left';
  /* legenda */
  let lx = x0; for (const [p, s] of [[1, 'Acertou'], [0, 'Errou']]) { marca(g, lx + 5, fs * .65 + 4, p, 4.2, COR.fundo); g.fillStyle = COR.texto; g.fillText(s, lx + 14, fs + 4); lx += g.measureText(s).width + 28; } g.strokeStyle = COR.caminho; g.lineWidth = 2; if (lx + 60 + 14 < x1) { g.beginPath(); g.moveTo(lx, fs * .65 + 4); g.lineTo(lx + 12, fs * .65 + 4); g.stroke(); g.fillStyle = COR.texto; g.fillText('Mira', lx + 17, fs + 4); }
  g.strokeStyle = COR.grade; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, yT); g.lineTo(x1, yT); g.stroke(); for (const s of u.tiros) { g.globalAlpha = s.t <= T + 1e-3 ? 1 : .3; marca(g, X(s.t), yT, s.acertou ? s.parte || 1 : 0, 3.4, COR.fundo); } g.globalAlpha = 1;
  const faixa = (y, campo, nome, so) => { g.fillStyle = COR.fraco; g.fillText(nome, x0, y - h - 4); g.fillStyle = COR.corpo; g.strokeStyle = COR.borda; g.lineWidth = 1.5; let ini = -1; const fecha = b => { if (ini < 0) return; g.beginPath(); g.moveTo(X(q[ini * N]), y); for (let k = ini; k <= b; k++) g.lineTo(X(q[k * N]), y - Math.min(1, q[k * N + campo] / 5.3) * h); g.lineTo(X(q[b * N]), y); g.fill(); g.beginPath(); for (let k = ini; k <= b; k++) g[k === ini ? 'moveTo' : 'lineTo'](X(q[k * N]), y - Math.min(1, q[k * N + campo] / 5.3) * h); g.stroke(); ini = -1; }; for (let k = 0; k < u.n; k++) { const v = !so || q[k * N + K.vis]; if (v && ini < 0) ini = k; if (!v) fecha(k - 1); } fecha(u.n - 1); g.strokeStyle = COR.grade; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); };
  faixa(y1, K.vel, 'Você andando', false); faixa(y2, K.velDele, u.visto ? 'Ele andando (só quando você via)' : 'Ele: não visto', true);
  g.fillStyle = COR.fraco; g.textAlign = 'left'; g.fillText('0 s', x0, y2 + fs + 5); g.textAlign = 'right'; g.fillText(virg(u.dur) + ' s', x1, y2 + fs + 5); if (!todo) { g.strokeStyle = COR.texto; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(T), yT - 7); g.lineTo(X(T), y2); g.stroke(); } return true;
}
/* acerto = cheio amarelo (cabeca ganha um anel em volta); erro = anel vazio. A diferenca nunca e so a cor */
function marca(g, x, y, parte, r, fundo) { g.beginPath(); g.arc(x, y, r + 2, 0, 6.2832); g.fillStyle = fundo; g.fill(); g.beginPath(); g.arc(x, y, parte ? r : r - .6, 0, 6.2832); if (parte) { g.fillStyle = COR.acerto; g.fill(); if (parte === 2) { g.beginPath(); g.arc(x, y, r + 2.6, 0, 6.2832); g.strokeStyle = COR.acerto; g.lineWidth = 1.3; g.stroke(); } } else { g.strokeStyle = COR.erro; g.lineWidth = 1.5; g.stroke(); } }
/* corpo do tamanho das areas de acerto de verdade (atores.js: partes) */
function silhueta(g, X, Y, e, ag) { const c = (x, y, r) => { g.moveTo(X(x) + r * e, Y(y)); g.arc(X(x), Y(y), r * e, 0, 6.2832); }, tubo = (xa, ya, xb, yb, r) => { g.lineWidth = r * 2 * e; g.beginPath(); g.moveTo(X(xa), Y(ya)); g.lineTo(X(xb), Y(yb)); g.stroke(); }; g.strokeStyle = g.fillStyle = COR.corpo; for (const s of [-1, 1]) tubo(.11 * s, .92 - .42 * ag, .13 * s, .1, .1); tubo(0, 1 - .48 * ag, 0, 1.42 - .47 * ag, .205); g.beginPath(); c(0, 1.68 - .5 * ag, .125); g.fill(); }
function toca(cv, u, { vel = 1, repete = true, passo } = {}) { let id = 0, ini = 0, vivo = true; const f = n => { if (!vivo) return; if (!ini) ini = n; let t = (n - ini) / 1000 * vel; if (t > u.dur + .8) { if (repete) { ini = n; t = 0; } else { desenha(cv, u); vivo = false; return; } } t = Math.min(t, u.dur); desenha(cv, u, t); passo?.(t); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return { para() { vivo = false; cancelAnimationFrame(id); } }; }
